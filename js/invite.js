// js/invite.js — 📧 دعوة إلى التطبيق بالبريد، المُرسل ChatPro نفسه (للمدير فقط)
(function () {
  "use strict";
  if (window.__INVITE_LOADED__) return;
  window.__INVITE_LOADED__ = true;
  if (!window.APP_CONFIG || !window.supabase) return;
  var cfg = window.APP_CONFIG;
  // عميل الجلسة الرئيسي نفسه الذي سجّل به المدير دخوله (يعرّضه app.js).
  // إنشاء عميل ثانٍ على مفتاح التخزين نفسه يسبّب سباق تحديث رمز
  // التحديث الدوّار بين الوحدات فيُرفض الرمز بـ«غير مصرّح» رغم أن
  // الواجهة مسجّلة الدخول. الاحتياطي لا يحفظ ولا يحدّث تلقائياً.
  var sb = window.ChatProSB || window.supabase.createClient(cfg.supabase.url, cfg.supabase.key,
    { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } });
  function storedSession() {
    // مفتاح جلسة هذا المشروع حرفياً، وأحدث جلسة إن وُجدت مفاتيح قديمة
    try {
      var ref = new URL(cfg.supabase.url).hostname.split(".")[0];
      var exact = "sb-" + ref + "-auth-token";
      var best = null;
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!k || (k !== exact && !/^sb-[a-z0-9]+-auth-token$/.test(k))) continue;
        var v = JSON.parse(localStorage.getItem(k) || "null");
        var s = v && (v.access_token ? v : (v.currentSession || v.session));
        if (s && s.access_token && (!best || (s.expires_at || 0) > (best.expires_at || 0))) best = s;
      }
      return best;
    } catch (_) { return null; }
  }
  function freshEnough(s) {
    return !!(s && s.access_token && (!s.expires_at || s.expires_at * 1000 > Date.now() + 300000));
  }
  var tokenPromise = null;
  function token(forceRefresh, previous) {
    if (tokenPromise) return tokenPromise;
    tokenPromise = (async function () {
      try {
        var stored = storedSession();
        if (!forceRefresh && freshEnough(stored)) return stored.access_token;
        if (forceRefresh && stored && previous && stored.access_token !== previous &&
            freshEnough(stored)) return stored.access_token;
        var r = forceRefresh ? await sb.auth.refreshSession() : await sb.auth.getSession();
        var sess = r && r.data && r.data.session;
        if (sess && sess.access_token && (!previous || sess.access_token !== previous || !forceRefresh))
          return sess.access_token;
        stored = storedSession();
        if (stored && stored.access_token !== previous) return stored.access_token;
        return sess && sess.access_token ? sess.access_token : (stored ? stored.access_token : "");
      } catch (_) {
        var s = storedSession();
        return s ? s.access_token : "";
      } finally { tokenPromise = null; }
    })();
    return tokenPromise;
  }
  var apiQueue = Promise.resolve();
  function api(body) {
    // طلبات اللوحة متسلسلة: لا تحديثات رمز متزامنة تتصارع
    var run = apiQueue.then(async function () {
      var lastError = null;
      for (var attempt = 0; attempt < 3; attempt++) {
        var t = await token(attempt > 0, attempt > 0 ? lastError : null);
        if (!t) throw new Error("سجّل الدخول أولاً");
        var r = await fetch("/api/invite", { method: "POST",
          headers: { "Content-Type": "application/json", "Authorization": "Bearer " + t },
          body: JSON.stringify(Object.assign({ token: t }, body || {})) });
        var d = await r.json().catch(function () { return {}; });
        if (r.ok) return d;
        if (r.status !== 401 || attempt === 2) throw new Error((d.error || ("خطأ " + r.status)) + (d.code ? " (" + d.code + ")" : ""));
        lastError = t;
      }
    });
    apiQueue = run.catch(function () {});
    return run;
  }
  function showButton() {
    if (document.getElementById("inviteBtn")) return;
    var nav = document.querySelector(".drawer-nav"); if (!nav) return;
    var btn = document.createElement("button");
    btn.className = "drawer-item"; btn.id = "inviteBtn";
    btn.innerHTML = "📧 دعوة إلى التطبيق";
    btn.onclick = openPanel;
    var logout = nav.querySelector('[data-nav="logout"]');
    if (logout) nav.insertBefore(btn, logout); else nav.appendChild(btn);
  }
  async function maybeShow(userId) {
    try {
      var r = await sb.from("profiles").select("role").eq("id", userId).maybeSingle();
      if (r.data && r.data.role === "admin") showButton();
    } catch (_) {}
  }
  sb.auth.onAuthStateChange(function (_e, session) { if (session && session.user) maybeShow(session.user.id); });
  sb.auth.getSession().then(function (res) {
    var s = res && res.data ? res.data.session : null;
    if (s && s.user) maybeShow(s.user.id);
  }).catch(function () {});
  var inputStyle = "width:100%;padding:10px;border:1px solid var(--color-border,#ddd);border-radius:10px;font-family:inherit;margin:4px 0 10px;box-sizing:border-box;background:var(--color-surface,#fff);color:var(--color-text,#222)";
  async function openPanel() {
    var sd = document.getElementById("sideDrawer"); if (sd) sd.classList.remove("open");
    var ov = document.getElementById("inviteOverlay"); if (ov) ov.remove();
    ov = document.createElement("div"); ov.id = "inviteOverlay";
    ov.style.cssText = "position:fixed;top:0;right:0;bottom:0;left:0;background:rgba(0,0,0,.45);z-index:9999;display:flex;align-items:flex-end;justify-content:center";
    ov.innerHTML = '<div style="background:var(--color-surface,#fff);color:var(--color-text,#222);width:100%;max-width:520px;max-height:88vh;overflow:auto;border-radius:18px 18px 0 0;padding:18px;font-family:inherit">' +
      '<div style="display:flex;justify-content:space-between;align-items:center"><h3 style="margin:0">📧 دعوة إلى التطبيق</h3>' +
      '<button id="invClose" style="border:0;background:none;font-size:20px;cursor:pointer">✕</button></div>' +
      '<p style="opacity:.85;line-height:1.8;margin:8px 0">تُرسل الدعوة من التطبيق نفسه باسم <b>ChatPro</b>، وفيها رابط الموقع للتسجيل.</p>' +
      '<div id="invStatus" style="margin:0 0 12px">جارٍ فحص إعداد البريد…</div>' +
      '<label style="display:block;font-weight:700">بريد المدعو *</label><input id="invEmail" type="email" dir="ltr" placeholder="name@example.com" style="' + inputStyle + '">' +
      '<label style="display:block;font-weight:700">اسم المدعو (اختياري)</label><input id="invName" type="text" placeholder="الاسم" style="' + inputStyle + '">' +
      '<label style="display:block;font-weight:700">رسالتك الخاصة (اختيارية)</label><textarea id="invMsg" rows="3" placeholder="اكتب رسالتك وستظهر بارزة في الإيميل، أو اتركها فارغة لنص دعوة جاهز…" style="' + inputStyle + '"></textarea>' +
      '<button class="btn-primary" id="invSend" style="width:100%;padding:13px;font-size:16px">📩 إرسال الدعوة</button>' +
      '<div id="invOut" style="margin-top:10px;line-height:1.8;text-align:center"></div>' +
      '<hr style="margin:18px 0;border:0;border-top:1px solid var(--color-border,#eee)">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><h4 style="margin:0">📊 حالة الدعوات</h4>' +
      '<span style="display:flex;gap:6px">' +
      '<button id="invLogBtn" style="border:1px solid var(--color-border,#ddd);background:none;border-radius:999px;padding:5px 12px;cursor:pointer;font-family:inherit">🔄 تحديث</button>' +
      '<button id="invClearLog" style="border:1px solid var(--color-border,#ddd);background:none;border-radius:999px;padding:5px 12px;cursor:pointer;font-family:inherit">🧹 تنظيف سجل الإرسال</button></span></div>' +
      '<p style="opacity:.85;line-height:1.8;margin:6px 0">هنا ترى كل دعوة: متى أُرسلت، وهل قُرئت، وهل ضغط المدعو الرابط ودخل. إشعار القراءة يصلك بعد تأكيد الفتح، لا من فحص خوادم البريد الآلي.</p>' +
      '<div id="invLog">جارٍ جلب حالة الدعوات…</div>' +
      '<p style="opacity:.7;font-size:12px;line-height:1.8;margin:6px 0">ملاحظة صادقة: خوادم البريد تفحص الصور آلياً، لذلك لا تُحسب قراءة إلا بفتح مؤكد أو ضغط الرابط، وهو التأكيد الأقوى.</p>' +
      '<hr style="margin:18px 0;border:0;border-top:1px solid var(--color-border,#eee)">' +
      '<div style="display:flex;justify-content:space-between;align-items:center"><h4 style="margin:0">📬 ردود الدعوات</h4>' +
      '<button id="invRepliesBtn" style="border:1px solid var(--color-border,#ddd);background:none;border-radius:999px;padding:5px 12px;cursor:pointer;font-family:inherit">🔄 تحديث</button></div>' +
      '<p style="opacity:.85;line-height:1.8;margin:6px 0">من يرد على إيميل الدعوة يصل رده هنا إليك داخل التطبيق.</p>' +
      '<div id="invReplies">جارٍ جلب الردود…</div></div>';
    document.body.appendChild(ov);
    ov.querySelector("#invClose").onclick = function () { ov.remove(); };
    ov.addEventListener("click", function (e) { if (e.target === ov) ov.remove(); });
    var status = ov.querySelector("#invStatus");
    try {
      var st = await api({ action: "status" });
      status.innerHTML = st.gmail_configured ? "✅ بريد التطبيق مهيأ للإرسال"
        : "⬜ يلزم مرة واحدة: أضف سرّي <b>GMAIL_USER</b> و<b>GMAIL_APP_PASSWORD</b> في Cloudflare ← yehya-chat ← Settings ← Variables and Secrets (نفس قيم GitHub)، ثم Deploy.";
    } catch (e) { status.textContent = "تعذّر فحص الحالة: " + e.message; }
    function esc(x){return String(x==null?"":x).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
    async function loadReplies(){
      var box=ov.querySelector("#invReplies"); if(!box) return;
      box.textContent="جارٍ جلب الردود…";
      try{
        var d=await api({action:"replies"});
        if(d.why==="no_gmail_secrets"){ box.textContent="⬜ يلزم إضافة سرّي بريد التطبيق في Cloudflare أولاً لتصل الردود هنا."; return; }
        if(!d.items||!d.items.length){ box.textContent="لا ردود بعد."; return; }
        box.innerHTML=d.items.map(function(r){
          return '<div style="border:1px solid var(--color-border,#eee);border-radius:12px;padding:10px;margin:8px 0">' +
            '<b>'+esc(r.from)+'</b><div style="opacity:.7;font-size:12px">'+esc(r.date)+'</div>' +
            '<div style="white-space:pre-wrap;line-height:1.8;margin-top:6px">'+esc(r.text||r.subject)+'</div></div>';
        }).join("");
      }catch(e){ box.textContent="تعذّر جلب الردود: "+e.message; }
    }
    ov.querySelector("#invRepliesBtn").onclick=loadReplies;
    loadReplies();
    function fmtTime(iso){
      if(!iso) return "";
      try{ return new Intl.DateTimeFormat("ar-SA",{timeZone:"Asia/Riyadh",day:"numeric",month:"short",hour:"numeric",minute:"2-digit"}).format(new Date(iso)); }
      catch(_){ return iso; }
    }
    async function loadLog(){
      var box=ov.querySelector("#invLog"); if(!box) return;
      try{
        var d=await api({action:"log"});
        if(!d.items||!d.items.length){ box.textContent="لا دعوات مرسلة بعد من هنا."; return; }
        box.innerHTML=d.items.map(function(it){
          var st=it.clicked_at?"🌐 ضغط الرابط ودخل":(it.opened_at?"👀 فُتحت وقُرئت":((it.delivered_at||it.pixel_at)?"📩 وصلت، بانتظار القراءة":"📤 أُرسلت، بانتظار الوصول"));
          var chk='<span style="letter-spacing:1px;background:var(--color-brand-primary,#7c3aed);color:#fff;border-radius:999px;padding:3px 10px;display:inline-block">'+
            '<span style="color:#fff;font-weight:900">✓</span> أُرسلت&nbsp;&nbsp;'+
            ((it.delivered_at||it.pixel_at||it.opened_at||it.clicked_at)?'<span style="color:#fff;font-weight:900">✓✓</span> وصلت':'<span style="color:#fff;opacity:.45">✓✓ وصلت</span>')+'&nbsp;&nbsp;'+
            ((it.opened_at||it.clicked_at)?'<span style="color:#fff;font-weight:900">✓✓</span> قرئت':'<span style="color:#fff;opacity:.45">✓✓ قرئت</span>')+'</span>';
          return '<div style="border:1px solid var(--color-border,#eee);border-radius:12px;padding:10px;margin:8px 0">' +
            '<b>'+esc(it.name||it.to)+'</b>'+(it.name?' <span style="opacity:.7" dir="ltr">'+esc(it.to)+'</span>':"")+
            '<div style="margin-top:4px">'+st+'</div>' +
            '<div style="margin-top:2px;font-size:13px">'+chk+'</div>' +
            '<div style="opacity:.75;font-size:12px;line-height:1.9">📤 أُرسلت: '+esc(fmtTime(it.sent_at))+
            ((it.delivered_at||it.pixel_at)?'<br>📩 وصلت: '+esc(fmtTime(it.delivered_at||it.pixel_at)):"")+
            (it.opened_at?'<br>👀 أول فتح: '+esc(fmtTime(it.opened_at))+(it.opens>1?" ("+it.opens+" مرات)":""):"")+
            (it.clicked_at?'<br>🌐 أول دخول من الرابط: '+esc(fmtTime(it.clicked_at))+(it.clicks>1?" ("+it.clicks+" مرات)":""):"")+
            '</div></div>';
        }).join("");
      }catch(e){ box.textContent="تعذّر جلب حالة الدعوات: "+e.message; }
    }
    ov.querySelector("#invLogBtn").onclick=loadLog;
    ov.querySelector("#invClearLog").onclick=async function(){
      if(!confirm("تنظيف سجل الإرسال كله؟ ستختفي حالات الدعوات السابقة من هنا.")) return;
      var box=ov.querySelector("#invLog");
      try{ await api({action:"clear-log"}); box.textContent="لا دعوات مرسلة بعد من هنا."; }
      catch(e){ box.textContent="تعذّر تنظيف السجل: "+e.message; }
    };
    loadLog();
    var logTimer=setInterval(function(){
      if(!document.body.contains(ov)){ clearInterval(logTimer); return; }
      loadLog();
    },15000);
    // إلغاء الإرسال: تُؤجَّل الدعوة 10 ثوانٍ قبل إرسالها فعلياً،
    // مع شريط عائم فيه عدّ تنازلي وزر إلغاء يبقى ظاهراً حتى لو
    // أُغلقت اللوحة. الإلغاء يوقف الإيميل تماماً ويبقي الحقول كما هي.
    var pendingInvite = null;
    function cancelPending(showMsg) {
      if (!pendingInvite) return;
      clearInterval(pendingInvite.timer);
      if (pendingInvite.toast) pendingInvite.toast.remove();
      pendingInvite = null;
      var btn = ov.querySelector("#invSend");
      if (btn) btn.disabled = false;
      if (showMsg) {
        var out = ov.querySelector("#invOut");
        if (out) out.textContent = "تم إلغاء الإرسال ↩️ لم تُرسل الدعوة، وبياناتك كما هي لتعديلها";
      }
    }
    async function actuallySend(payload) {
      var out = ov.querySelector("#invOut"), btn = ov.querySelector("#invSend");
      if (btn) btn.disabled = true;
      if (out) out.textContent = "جارٍ إرسال الدعوة…";
      try {
        await api(payload);
        if (out) out.textContent = "تم إرسال الدعوة من ChatPro ✅ وستظهر حالتها في 📊 حالة الدعوات";
        ["#invEmail", "#invName", "#invMsg"].forEach(function (sel) {
          var el = ov.querySelector(sel); if (el) el.value = "";
        });
        loadLog();
      } catch (e) { if (out) out.textContent = "خطأ: " + e.message; }
      finally { if (btn) btn.disabled = false; }
    }
    ov.querySelector("#invSend").onclick = function () {
      var out = ov.querySelector("#invOut"), btn = ov.querySelector("#invSend");
      var email = ov.querySelector("#invEmail").value.trim();
      if (!email) { out.textContent = "اكتب بريد المدعو أولاً"; return; }
      if (pendingInvite) return;
      var payload = { email: email, name: ov.querySelector("#invName").value.trim(),
                      message: ov.querySelector("#invMsg").value.trim() };
      var left = 10;
      btn.disabled = true;
      out.textContent = "ستُرسل الدعوة بعد " + left + " ثوانٍ… يمكنك إلغاؤها إن أخطأت في البريد";
      var toast = document.createElement("div");
      toast.style.cssText = "position:fixed;bottom:18px;right:50%;transform:translateX(50%);z-index:10000;background:#2b2140;color:#fff;border-radius:999px;padding:10px 14px;display:flex;align-items:center;gap:10px;font-family:inherit;box-shadow:0 8px 24px rgba(0,0,0,.35);max-width:92vw";
      toast.innerHTML = '<span id="invUndoText">📩 تُرسل الدعوة بعد ' + left + '…</span>' +
        '<button id="invUndoBtn" style="border:0;background:#fff;color:#6d28d9;border-radius:999px;padding:7px 16px;font-weight:800;cursor:pointer;font-family:inherit">↩️ إلغاء الإرسال</button>' +
        '<button id="invNowBtn" style="border:1px solid rgba(255,255,255,.5);background:none;color:#fff;border-radius:999px;padding:7px 12px;cursor:pointer;font-family:inherit">إرسال الآن</button>';
      document.body.appendChild(toast);
      pendingInvite = { toast: toast, timer: null };
      toast.querySelector("#invUndoBtn").onclick = function () { cancelPending(true); };
      toast.querySelector("#invNowBtn").onclick = function () {
        var p = pendingInvite; if (!p) return;
        clearInterval(p.timer); toast.remove(); pendingInvite = null;
        actuallySend(payload);
      };
      pendingInvite.timer = setInterval(function () {
        left--;
        if (left <= 0) {
          clearInterval(pendingInvite.timer);
          toast.remove(); pendingInvite = null;
          actuallySend(payload);
          return;
        }
        var t = toast.querySelector("#invUndoText");
        if (t) t.textContent = "📩 تُرسل الدعوة بعد " + left + "…";
        var o = ov.querySelector("#invOut");
        if (o && document.body.contains(ov)) o.textContent = "ستُرسل الدعوة بعد " + left + " ثوانٍ… يمكنك إلغاؤها إن أخطأت في البريد";
      }, 1000);
    };
  }
})();
