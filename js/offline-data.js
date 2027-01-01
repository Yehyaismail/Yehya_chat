// offline-data.js — العمل بغير نت لبقية الأقسام والمحادثات كما في «دراستي»
// - قراءات قاعدة البيانات (GET ودوال القراءة): تُحفظ آخر نسخة على الجهاز
//   وتُعرض بغير نت، فتفتح الأقسام والمحادثات كما كانت بالنت.
// - الكتابات (رسائل، ذكريات، أحداث...): بغير نت تُحفظ في طابور على الجهاز
//   وتُرسل تلقائياً عند عودة النت، دون أن يضيع شيء.
// - الجلسة: بغير نت تبقى مسجلاً من جلستك المحفوظة على الجهاز.
// يُحمَّل قبل بقية الوحدات ليغلّف fetch قبل أي طلب.
(function () {
  "use strict";
  if (window.__OFFLINE_DATA__) return;
  window.__OFFLINE_DATA__ = true;
  var nativeFetch = window.fetch.bind(window);
  var CACHE_KEY = "chatpro_offline_data_v1";
  var QUEUE_KEY = "chatpro_offline_queue_v1";
  var MAX_ENTRY = 400000;      // لا نحفظ رداً واحداً أكبر من ~400KB
  var MAX_TOTAL = 3500000;     // سقف مجموع المحفوظ على الجهاز

  // ===== وضع النت الضعيف: كشف تلقائي + تخفيف =====
  var slowUntil = 0, wasSlow = false;
  function connSlow() {
    try {
      var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      if (!c) return false;
      if (c.saveData) return true;
      if (/^(slow-2g|2g|3g)$/.test(c.effectiveType || "")) return true;
      if (c.downlink && c.downlink < 1.5) return true;
      if (c.rtt && c.rtt > 400) return true;
    } catch (_) {}
    return false;
  }
  function isSlow() { return !navigator.onLine || connSlow() || Date.now() < slowUntil; }
  function noteSlow(ms) { // طلب بطيء/فاشل: فعّل وضع التوفير دقيقتين
    if (ms > 3500) slowUntil = Date.now() + 120000;
    checkSlowBanner();
  }
  window.ChatProNet = { slow: isSlow, noteSlow: noteSlow };
  function checkSlowBanner() { wasSlow = isSlow() && navigator.onLine; }
  try {
    var _c = navigator.connection;
    if (_c && _c.addEventListener) _c.addEventListener("change", checkSlowBanner);
  } catch (_) {}
  setInterval(checkSlowBanner, 20000);

  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (_) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } }
  function currentUserId() {
    try {
      var stores=[localStorage,sessionStorage];
      for(var j=0;j<stores.length;j++) for(var i=0;i<stores[j].length;i++){
        var k=stores[j].key(i);
        if(k&&k.indexOf("-auth-token")>0){
          var v=JSON.parse(stores[j].getItem(k)||"null");
          var sess=v&&v.access_token?v:(v&&v.currentSession);
          if(sess&&sess.user&&sess.user.id)return sess.user.id;
        }
      }
    } catch(_){}
    return "";
  }
  var _cacheMem = null, _queueMem = null, _cacheSaveTimer = null;
  function cacheAll() { if (!_cacheMem) _cacheMem = lsGet(CACHE_KEY, {}); return _cacheMem; }
  function queueAll() { if (!_queueMem) _queueMem = lsGet(QUEUE_KEY, []); return _queueMem; }
  function queueSave(q) { _queueMem = q; lsSet(QUEUE_KEY, q); }
  function cacheSaveSoon() {
    // كتابة الكاش كله (حتى 3.5MB) كانت متزامنة مع كل قراءة فتجمّد الواجهة أثناء التتابع.
    // الآن تُجمَّع وتُكتب مرة واحدة في وقت خامل.
    if (_cacheSaveTimer) return;
    var run = function () { _cacheSaveTimer = null; if (_cacheMem) lsSet(CACHE_KEY, _cacheMem); };
    _cacheSaveTimer = setTimeout(function () {
      if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 3000 }); else run();
    }, 2000);
  }
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 0x3 | 0x8)).toString(16);
    });
  }
  function isSupabase(u) { return /\.supabase\.co$/.test(u.hostname); }
  function jsonResponse(obj, status) {
    return new Response(JSON.stringify(obj), { status: status || 200, headers: { "Content-Type": "application/json" } });
  }

  function fetchTimeout(url, init, ms) {
    var ctrl = null, timer = null, opts = Object.assign({}, init || {});
    try { ctrl = new AbortController(); var orig=opts.signal;
      if(orig){ if(orig.aborted) ctrl.abort(); else if(orig.addEventListener) orig.addEventListener("abort",function(){try{ctrl.abort();}catch(_){}},{once:true}); }
      opts.signal = ctrl.signal; timer = setTimeout(function(){ try{ctrl.abort();}catch(_){} }, ms||12000); } catch(_){}
    return nativeFetch(url, opts).then(function(r){ if(timer)clearTimeout(timer); return r; }, function(e){ if(timer)clearTimeout(timer); throw e; });
  }
  function saveCache(key, text) {
    if (!text || text.length > MAX_ENTRY) return;
    var all = cacheAll();
    all[key] = { t: Date.now(), body: text };
    var total = 0, keys = Object.keys(all).sort(function (a, b) { return all[a].t - all[b].t; });
    keys.forEach(function (k) { total += (all[k].body || "").length; });
    while (total > MAX_TOTAL && keys.length > 1) { var old = keys.shift(); total -= (all[old].body || "").length; delete all[old]; }
    _cacheMem = all;
    cacheSaveSoon();
  }

  // دمج الكتابات المعلّقة في قراءة محفوظة حتى تظهر بغير نت بعد إعادة الفتح
  function mergeQueued(key, text) {
    try {
      var data = JSON.parse(text);
      if (!Array.isArray(data)) return text;
      var q = queueAll(), changed = false;
      q.forEach(function (item) {
        if (item.method !== "POST") return;
        if (item.owner_id && currentUserId() && item.owner_id !== currentUserId()) return;
        var table = (item.url.match(/\/rest\/v1\/([^?/]+)/) || [])[1];
        if (!table || key.indexOf("/rest/v1/" + table + "?") < 0) return;
        var rows = JSON.parse(item.body || "null");
        (Array.isArray(rows) ? rows : [rows]).forEach(function (row) {
          if (!row || typeof row !== "object") return;
          if (row.conversation_id && key.indexOf("conversation_id=eq." + row.conversation_id) < 0 &&
              key.indexOf("conversation_id=in.") < 0) return;
          var exists = data.some(function (d) { return d && row.id && d.id === row.id; });
          if (!exists) { data.push(row); changed = true; }
        });
      });
      return changed ? JSON.stringify(data) : text;
    } catch (_) { return text; }
  }

  function cachedResponse(key) {
    var hit = cacheAll()[key];
    if (!hit) return null;
    return new Response(mergeQueued(key, hit.body), { status: 200, headers: { "Content-Type": "application/json", "X-ChatPro-Offline": "1" } });
  }

  function headersObj(h) {
    var out = {};
    try { new Headers(h || {}).forEach(function (v, k) { out[k] = v; }); } catch (_) {}
    return out;
  }
  // حدّث رمز الدخول في الطلبات المعلّقة من الجلسة الحالية قبل الإرسال
  function freshAuth(headers) {
    try {
      var best = null, bestExp = -1;
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf("-auth-token") > 0) {
          var s = JSON.parse(localStorage.getItem(k) || "null");
          var sess = s && s.access_token ? s : (s && s.currentSession);
          var tok = sess && sess.access_token;
          var exp = sess && sess.expires_at ? sess.expires_at : 0;
          if (tok && exp >= bestExp) { best = tok; bestExp = exp; }
        }
      }
      if (best) headers["authorization"] = "Bearer " + best;
    } catch (_) {}
    return headers;
  }
  function isMsgInsert(item) {
    return item && item.method === "POST" && /\/rest\/v1\/messages(\?|$)/.test(item.url || "");
  }
  function pendingMsgCount() {
    var uid=currentUserId();
    return queueAll().filter(isMsgInsert).reduce(function(n,item){
      if(item.owner_id&&uid&&item.owner_id!==uid)return n;
      try{var rows=JSON.parse(item.body||"null");return n+(Array.isArray(rows)?rows.length:1);}catch(_){return n+1;}
    },0);
  }
  // إسقاط رسائل معلّقة حُذفت من الخادم حتى لا تُعاد إرسالها ولا تبقى في العدّاد
  function dropQueuedMessages(ids) {
    if (!ids || !ids.length) return 0;
    var set = {}; ids.forEach(function (id) { set[String(id)] = 1; });
    var q = queueAll(), before = q.length;
    q = q.filter(function (item) {
      if (!isMsgInsert(item)) return true;
      try {
        var rows = JSON.parse(item.body || "null");
        return !(Array.isArray(rows) ? rows : [rows]).some(function (r) { return r && set[String(r.id)]; });
      } catch (_) { return true; }
    });
    if (q.length !== before) { queueSave(q); updateBanner(); }
    return before - q.length;
  }
  // تنظيف طابور قديم: حذف/تعديل/تعليم قراءة ليست «رسائل معلّقة» ولا يجب أن تعلّق العدّاد
  (function pruneQueue() {
    try {
      var seen = {}, q = queueAll().filter(function (item) {
        if (!item || item.method !== "POST" || /\/rest\/v1\/rpc\//.test(item.url || "")) return false;
        if (isMsgInsert(item)) {
          if (item.t && Date.now() - item.t > 30 * 24 * 3600 * 1000) return false; // معلّقة قديمة جداً: لا تُحيي محادثة نُظّفت
          try {
            var rows = JSON.parse(item.body || "null");
            var id = (Array.isArray(rows) ? rows[0] : rows) || {};
            if (id.id) { if (seen[id.id]) return false; seen[id.id] = 1; }
          } catch (_) {}
        }
        return true;
      });
      queueSave(q);
    } catch (_) {}
  })();
  function storedSession() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf("-auth-token") > 0) {
          var s = JSON.parse(localStorage.getItem(k) || "null");
          if (s && s.access_token) return s;
          if (s && s.currentSession) return s.currentSession;
        }
      }
    } catch (_) {}
    return null;
  }

  var flushing = false, flushDelay = 5000, flushTimer = null;
  function scheduleFlush() {
    clearTimeout(flushTimer);
    // أول محاولة بعد ثانية ونصف فقط؛ التراجع التدريجي يبدأ من فشل الإفراغ نفسه
    // (كان تأخير متراكم حتى 60 ثانية يبقي «معلّقة» رغم عودة النت)
    flushTimer = setTimeout(function () { flushQueue(); }, Math.min(flushDelay, 1500));
    flushDelay = Math.min(Math.max(flushDelay, 3000) * 2, 60000);
  }
  function flushQueue() {
    if (flushing || !navigator.onLine) return Promise.resolve(0);
    var q = queueAll();
    if (!q.length) { updateBanner(); return Promise.resolve(0); }
    flushing = true;
    var sent = 0, tried = {};
    function next() {
      var cur = queueAll();
      if (!cur.length) { flushing = false; updateBanner(); return Promise.resolve(sent); }
      var idx = -1;
      var uid=currentUserId();
      for (var i = 0; i < cur.length; i++) { if(cur[i].owner_id&&uid&&cur[i].owner_id!==uid) continue; var key = cur[i].t + "|" + cur[i].url + "|" + (cur[i].body || ""); if (!tried[key]) { idx = i; tried[key] = 1; break; } }
      if (idx < 0) { flushing = false; updateBanner(); return Promise.resolve(sent); }
      var item = cur[idx];
      var _t0 = Date.now();
        return fetchTimeout(item.url, { method: item.method, headers: freshAuth(Object.assign({}, item.headers)), body: item.body }, 12000)
        .then(function (res) {
          var rest = queueAll();
          var at = rest.findIndex(function (x) { return x.t === item.t && x.url === item.url && x.body === item.body; });
          if (res.ok || res.status === 409 || (res.status >= 400 && res.status < 500 && res.status !== 401 && res.status !== 429)) {
            if (at >= 0) rest.splice(at, 1);
            queueSave(rest); sent++; flushDelay = 5000; updateBanner();
            return next();
          }
          // عنصر عالق لا يوقف بقية الطابور: يُنقل للنهاية وتُرسل الرسائل التي بعده
          if (at >= 0) { var it = rest.splice(at, 1)[0]; it.attempts = (it.attempts || 0) + 1; if (isMsgInsert(it) || it.attempts < 3) rest.push(it); queueSave(rest); }
          noteSlow(9999); updateBanner();
          return next();
        })
        .catch(function () {
          var rest = queueAll();
          var at = rest.findIndex(function (x) { return x.t === item.t && x.url === item.url && x.body === item.body; });
          if (at >= 0) { var it = rest.splice(at, 1)[0]; it.attempts = (it.attempts || 0) + 1; rest.push(it); queueSave(rest); }
          noteSlow(9999); updateBanner();
          return next();
        });
    }
    return next().catch(function(){ flushing=false; updateBanner(); scheduleFlush(); return sent; });
  }
  window.ChatProOffline = { flush: flushQueue, pending: pendingMsgCount, dropMessages: dropQueuedMessages };

  // ===== شريط حالة النت =====
  var banner = null, bannerTimer = null;
  function ensureBanner() {
    if (banner || !document.body) return banner;
    banner = document.createElement("div");
    banner.id = "offlineBanner";
    banner.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:10001;text-align:center;" +
      "padding:8px 12px;font-family:inherit;font-size:13px;font-weight:700;color:#fff;" +
      "background:#b45309;box-shadow:0 2px 10px rgba(0,0,0,.2);display:none";
    document.body.appendChild(banner);
    return banner;
  }
  function updateBanner() {
    var b = ensureBanner(); if (!b) return;
    var n = pendingMsgCount();
    clearTimeout(bannerTimer);
    if (!navigator.onLine) {
      b.textContent = "📴 بغير نت — تعرض آخر نسخة محفوظة على جهازك" +
        (n ? "، و" + n + " بانتظار الإرسال عند عودة النت" : "، ورسائلك تُرسل عند عودة النت");
      b.style.background = "#b45309"; b.style.display = "block";
    } else if (n) {
      b.textContent = "⏳ عاد النت — جارٍ إرسال " + n + " معلّقة…";
      b.style.background = "#0369a1"; b.style.display = "block";
    } else if (b.style.display === "block") {
      b.textContent = "✅ عاد النت وتمت المزامنة";
      b.style.background = "#15803d";
      bannerTimer = setTimeout(function () { b.style.display = "none"; }, 3000);
    }
  }
  window.addEventListener("offline", updateBanner);
  window.addEventListener("online", function () { updateBanner(); flushQueue(); });
  document.addEventListener("DOMContentLoaded", function () { updateBanner(); flushQueue(); });
  setInterval(function () { if (navigator.onLine && queueAll().length && !flushing) flushQueue(); }, 20000);

  var bgRefresh = {};
  var READ_RPC = { get_accessible_profiles: 1, get_my_conversations: 1, get_my_permissions: 1, get_special_dates_summary: 1 };
  var QUEUE_RPC = { mark_conversation_read: 1 };

  window.fetch = function (input, init) {
    var urlStr = typeof input === "string" ? input : (input && input.url) || "";
    var method = ((init && init.method) || (input && input.method) || "GET").toUpperCase();
    var url;
    try { url = new URL(urlStr, window.location.href); } catch (_) { return nativeFetch(input, init); }
    if (!isSupabase(url)) return nativeFetch(input, init);

    // الجلسة بغير نت: ابقَ مسجلاً من الجلسة المحفوظة
    if (url.pathname.indexOf("/auth/v1/") === 0) {
      if (navigator.onLine) return fetchTimeout(url.href, init, 15000);
      var s = storedSession();
      if (s && /\/auth\/v1\/token/.test(url.pathname)) {
        return Promise.resolve(jsonResponse({
          access_token: s.access_token, refresh_token: s.refresh_token,
          token_type: "bearer", expires_in: 3600,
          expires_at: Math.floor(Date.now() / 1000) + 3600, user: s.user
        }));
      }
      if (s && s.user && /\/auth\/v1\/user/.test(url.pathname) && method === "GET") {
        return Promise.resolve(jsonResponse(s.user));
      }
      return nativeFetch(input, init);
    }

    if (url.pathname.indexOf("/rest/v1/") !== 0) return nativeFetch(input, init);
    var rpc = (url.pathname.match(/\/rest\/v1\/rpc\/([^/]+)/) || [])[1];
    var body = init && typeof init.body === "string" ? init.body : null;

    // قراءة: شبكة أولاً واحفظ آخر نسخة، وبغير نت اعرض المحفوظة
    if (method === "GET" || (rpc && READ_RPC[rpc])) {
      var key = (currentUserId()||"anon") + " " + method + " " + url.href + (body ? " " + body : "");
      if (!navigator.onLine) {
        var hit = cachedResponse(key);
        if (hit) return Promise.resolve(hit);
      }
      // نت ضعيف: اعرض المحفوظة فوراً للأقسام، لكن المحادثات شبكة أولاً حتى لا تظهر نسخة قديمة
      var chatCritical = /\/rest\/v1\/(messages|conversation_members|message_hides|message_reactions)(\?|$)/.test(url.pathname + url.search) ||
        /\/rpc\/(get_my_conversations|get_accessible_profiles|mark_conversation_read)$/.test(url.pathname);
      if (isSlow() && !chatCritical) {
        var hitS = cachedResponse(key);
        if (hitS) {
          var nowS = Date.now();
          if (!bgRefresh[key] || nowS - bgRefresh[key] > 20000) {
            bgRefresh[key] = nowS;
            nativeFetch(input, init).then(function (res) {
              if (res.ok) res.clone().text().then(function (t) { saveCache(key, t); }).catch(function () {});
            }).catch(function () { noteSlow(9999); });
          }
          return Promise.resolve(hitS);
        }
      }
      var _rt0 = Date.now();
      var _netReq = fetchTimeout(url.href, init, chatCritical ? 6000 : 15000);
      if (chatCritical) {
        _netReq = Promise.race([_netReq, new Promise(function (_, rej) {
          setTimeout(function () { rej(new Error("chat_timeout")); }, 6000);
        })]);
      }
      return _netReq.then(function (res) {
        noteSlow(Date.now() - _rt0);
        if (res.ok) { try { res.clone().text().then(function (t) { saveCache(key, t); }).catch(function () {}); } catch (_) {} }
        return res; // لا ننتظر قراءة النص وحفظ الكاش قبل تسليم الرد
      }).catch(function (err) {
        noteSlow(9999);
        var hit2 = cachedResponse(key);
        if (hit2) { updateBanner(); return hit2; }
        throw err;
      });
    }

    // كتابة: بالنت طبيعية، وبغير نت أو عند فشل الشبكة تُحفظ في الطابور
    var queueable = !rpc && method === "POST"; // الحذف/التعديل/تعليم القراءة لا تدخل طابور «الإرسال المعلّق» أبداً
    function queueIt() {
      var sendBody = body, echo = null;
      if (method === "POST" && body && !rpc) {
        try {
          var rows = JSON.parse(body);
          var table = (url.pathname.match(/\/rest\/v1\/([^/]+)/) || [])[1];
          (Array.isArray(rows) ? rows : [rows]).forEach(function (row) {
            if (row && typeof row === "object") {
              if (table === "messages" && !row.id) row.id = uuid();
              if (!row.created_at) row.created_at = new Date().toISOString();
            }
          });
          sendBody = JSON.stringify(rows);
          echo = rows;
        } catch (_) {}
      }
      var q = queueAll();
      var dup = sendBody && q.some(function (x) { return x.url === url.href && x.body === sendBody; });
      if (!dup) q.push({ url: url.href, method: method, headers: headersObj(init && init.headers), body: sendBody, t: Date.now(), owner_id: currentUserId() || null });
      queueSave(q);
      updateBanner();
      var prefer = headersObj(init && init.headers)["prefer"] || "";
      if (echo !== null && prefer.indexOf("return=representation") >= 0) return jsonResponse(echo, 201);
      return new Response(null, { status: 201 });
    }
    if (!navigator.onLine && queueable) return Promise.resolve(queueIt());
    // رسالة: ثبّت معرّفها قبل الإرسال حتى لا تتكرر عند إعادة المحاولة
    var sendInit = init;
    if (queueable && method === "POST" && body && !rpc &&
        /\/rest\/v1\/messages$/.test(url.pathname)) {
      try {
        var rows0 = JSON.parse(body);
        (Array.isArray(rows0) ? rows0 : [rows0]).forEach(function (r) {
          if (r && !r.id) r.id = uuid();
          if (r && !r.created_at) r.created_at = new Date().toISOString();
        });
        body = JSON.stringify(rows0);
        sendInit = Object.assign({}, init, { body: body });
      } catch (_) {}
    }
    var _wt0 = Date.now();
    var req = fetchTimeout(url.href, sendInit, 12000).then(function (res) {
      noteSlow(Date.now() - _wt0); return res;
    });
    if (!queueable) return req;
    // نت ضعيف: لا تنتظر طويلاً؛ علّقها في الطابور وتُرسل تلقائياً
    var isMsg = /\/rest\/v1\/messages$/.test(url.pathname);
    var limit = isMsg ? (isSlow() ? 5000 : 7000) : 12000;
    return Promise.race([
      req,
      new Promise(function (resolve) { setTimeout(function () { resolve("__timeout__"); }, limit); })
    ]).then(function (res) {
      if (res === "__timeout__") {
        noteSlow(9999); var qd = queueIt(); scheduleFlush();
        // إن وصل الطلب الأصلي لاحقاً، احذف نسخته المعلّقة حتى لا يبقى العدّاد ولا تتكرر
        req.then(function (r) {
          if (r && (r.ok || r.status === 409)) {
            try {
              var rows = JSON.parse(body || "null");
              dropQueuedMessages((Array.isArray(rows) ? rows : [rows]).map(function (x) { return x && x.id; }).filter(Boolean));
            } catch (_) {}
          }
        }).catch(function () {});
        return qd;
      }
      return res;
    }).catch(function (err) {
      noteSlow(9999);
      var qd2 = queueIt(); scheduleFlush(); return qd2;
    });
  };
})();
