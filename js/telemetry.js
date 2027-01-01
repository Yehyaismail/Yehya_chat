// js/telemetry.js — سجلّ نشاط الجلسات (أقسام ومدد فقط، بلا محتوى رسائل)
// الواجهة لا تظهر في أي قائمة؛ تُفتح لحساب المالك وحده بضغط اسم التطبيق
// خمس مرات بسرعة، والخادم يتحقق من هوية المالك قبل إرجاع أي بيانات.
(function () {
  "use strict";
  if (window.__TELEMETRY_LOADED__) return;
  window.__TELEMETRY_LOADED__ = true;

  var OWNER_ID = "069e6836-c0c7-40c9-a22f-81299ee92b10";
  var PLACES = {
    home: "🏠 الرئيسية", chat: "💬 المحادثات", memories: "📸 الذكريات",
    calendar: "📅 التقويم", special_dates: "✨ تواريخنا", story: "📖 قصتنا",
    future: "🌟 مستقبلنا", daily: "💌 الرسالة اليومية", shared: "📝 المساحة المشتركة",
    time_capsule: "⏳ الكبسولة الزمنية", surprise: "🎁 صندوق المفاجآت",
    guide: "🧭 الدليل", quick_links: "🔗 حساباتي وروابطي", study: "📚 دراستي",
    media: "🖼️ الوسائط", profile: "👤 الملف الشخصي", admin: "⚙️ الإدارة",
    stats: "📊 الإحصائيات", ourworld: "🌍 عالمنا"
  };
  var SUBJECTS = {
    math: "الرياضيات", physics: "الفيزياء", chemistry: "الكيمياء", biology: "الأحياء",
    arabic: "العربية", english: "الإنجليزي", quran: "القرآن والإسلامية"
  };

  var cur = null;       // الجلسة الحالية
  var heartbeat = null;
  var sending = false;

  function nowIso() { return new Date().toISOString(); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>\"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function sessionId() {
    try {
      var id = sessionStorage.getItem("chatpro_tlm_sid");
      if (!id) {
        id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
          : "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
        sessionStorage.setItem("chatpro_tlm_sid", id);
      }
      return id;
    } catch (_) { return "s" + Date.now().toString(36); }
  }
  function deviceInfo() {
    var ua = navigator.userAgent || "";
    var device = /iPad|Tablet/i.test(ua) ? "تابلت" : /Mobi|Android|iPhone|iPod/i.test(ua) ? "جوال" : "كمبيوتر";
    var browser = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera"
      : /CriOS|Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox"
      : /Safari\//.test(ua) ? "Safari" : "متصفح";
    var os = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android"
      : /iPhone|iPad|iPod/.test(ua) ? "iOS" : /Mac OS X/.test(ua) ? "macOS"
      : /Linux/.test(ua) ? "Linux" : "";
    return device + " • " + browser + (os ? " • " + os : "");
  }

  function closeSegment(at) {
    if (!cur || !cur.segments.length) return;
    var last = cur.segments[cur.segments.length - 1];
    if (!last.to) last.to = at || nowIso();
  }
  function place(id, label) {
    if (!cur || !id) return;
    var name = label || PLACES[id] || id;
    var last = cur.segments[cur.segments.length - 1];
    if (last && !last.to && last.place === name) return;
    closeSegment();
    cur.segments.push({ place: name, from: nowIso(), to: null });
    if (cur.segments.length > 200) cur.segments = cur.segments.slice(-200);
    cur.last_at = nowIso();
    send(false);
  }

  function snapshot(ended) {
    if (!cur) return null;
    var segs = cur.segments.map(function (s) {
      return { place: s.place, from: s.from, to: s.to || cur.last_at };
    });
    return {
      session_id: cur.session_id, started_at: cur.started_at,
      last_at: cur.last_at, ended_at: ended ? nowIso() : cur.ended_at,
      device: cur.device, segments: segs
    };
  }

  async function token() {
    try {
      var sb = window.ChatProSB;
      if (!sb) return "";
      var r = await sb.auth.getSession();
      return (r && r.data && r.data.session && r.data.session.access_token) || "";
    } catch (_) { return ""; }
  }

  async function api(body, keepalive) {
    var t = await token();
    if (!t) return null;
    var r = await fetch("/api/activity", {
      method: "POST", keepalive: !!keepalive,
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + t },
      body: JSON.stringify(Object.assign({ token: t }, body))
    });
    return r;
  }

  function queueOffline(snap) {
    try {
      var q = JSON.parse(localStorage.getItem("chatpro_tlm_queue") || "[]");
      q = q.filter(function (x) { return x.session_id !== snap.session_id; });
      q.push(snap);
      localStorage.setItem("chatpro_tlm_queue", JSON.stringify(q.slice(-10)));
    } catch (_) {}
  }
  async function flushQueue() {
    try {
      var q = JSON.parse(localStorage.getItem("chatpro_tlm_queue") || "[]");
      if (!q.length) return;
      for (var i = 0; i < q.length; i++) {
        var r = await api({ action: "track", session: q[i] }, false);
        if (!r || !r.ok) return;
      }
      localStorage.removeItem("chatpro_tlm_queue");
    } catch (_) {}
  }

  async function send(ended, keepalive) {
    if (!cur || sending) return;
    cur.last_at = nowIso();
    if (ended) { closeSegment(); cur.ended_at = nowIso(); }
    var snap = snapshot(ended);
    sending = true;
    try {
      var r = await api({ action: "track", session: snap }, keepalive);
      if (!r || !r.ok) queueOffline(snap);
    } catch (_) { queueOffline(snap); }
    sending = false;
  }

  function start(user, profile) {
    if (!user || !user.id) return;
    if (cur && cur.user_id === user.id && !cur.ended_at) return;
    cur = {
      user_id: user.id, session_id: sessionId(), started_at: nowIso(),
      last_at: nowIso(), ended_at: null, device: deviceInfo(), segments: []
    };
    cur.segments.push({ place: PLACES.home, from: nowIso(), to: null });
    flushQueue();
    send(false);
    clearInterval(heartbeat);
    heartbeat = setInterval(function () {
      if (document.visibilityState === "visible") send(false);
    }, 120000);
  }
  function end() {
    if (!cur) return;
    send(true, true);
    clearInterval(heartbeat);
    var done = cur; cur = null;
    try { sessionStorage.removeItem("chatpro_tlm_sid"); } catch (_) {}
    return done;
  }

  document.addEventListener("visibilitychange", function () {
    if (!cur) return;
    if (document.visibilityState === "hidden") { closeSegment(); send(false, true); }
    else {
      var last = cur.segments[cur.segments.length - 1];
      if (last && last.to) cur.segments.push({ place: last.place, from: nowIso(), to: null });
      cur.last_at = nowIso(); send(false);
    }
  });
  window.addEventListener("pagehide", function () { if (cur) send(true, true); });
  window.addEventListener("online", flushQueue);

  // تفاصيل دراستي من الرابط: مادة/درس/تبويب/صفحة
  window.addEventListener("hashchange", function () {
    if (!cur) return;
    var h = window.location.hash || "";
    if (h.indexOf("#/study") !== 0) return;
    var parts = h.replace(/^#\//, "").split("/").map(function (x) {
      try { return decodeURIComponent(x); } catch (_) { return x; }
    });
    var label = "📚 دراستي";
    if (parts[1] === "book" && parts[2]) label += " • كتاب " + parts[2] + (parts[3] ? " • صفحة " + parts[3] : "");
    else if (parts[1]) {
      label += " • " + (SUBJECTS[parts[1]] || parts[1]);
      if (parts[2]) label += " • درس " + parts[2];
      if (parts[3]) label += " • " + parts[3];
      if (parts[4]) label += " • صفحة " + parts[4];
    }
    place("study-detail", label);
  });

  window.__activity = { start: start, place: place, end: end };

  /* ===== واجهة المالك السرية ===== */
  function fmtTime(iso) {
    if (!iso) return "—";
    try {
      return new Intl.DateTimeFormat("ar-SA", {
        timeZone: "Asia/Riyadh", weekday: "short", day: "numeric", month: "short",
        hour: "numeric", minute: "2-digit"
      }).format(new Date(iso));
    } catch (_) { return iso; }
  }
  function fmtDur(ms) {
    if (!(ms > 0)) return "أقل من دقيقة";
    var s = Math.round(ms / 1000);
    if (s < 60) return s + " ثانية";
    var m = Math.floor(s / 60);
    if (m < 60) return m + " دقيقة" + (s % 60 ? " و" + (s % 60) + " ثانية" : "");
    var h = Math.floor(m / 60);
    return h + " ساعة و" + (m % 60) + " دقيقة";
  }

  var panelState = { sessions: [], filter: "", showMine: false };

  function renderPanel() {
    var box = document.getElementById("tlmBody");
    if (!box) return;
    var now = Date.now();
    var list = panelState.sessions.filter(function (s) {
      if (!panelState.showMine && s.user_id === OWNER_ID) return false;
      if (panelState.filter && s.user_id !== panelState.filter) return false;
      return true;
    });
    var users = {};
    panelState.sessions.forEach(function (s) { users[s.user_id] = s.name || "مستخدم"; });
    var sel = document.getElementById("tlmFilter");
    if (sel) {
      var curVal = panelState.filter;
      sel.innerHTML = '<option value="">كل المستخدمين</option>' + Object.keys(users).map(function (id) {
        return '<option value="' + esc(id) + '"' + (id === curVal ? " selected" : "") + ">" + esc(users[id]) + "</option>";
      }).join("");
    }
    if (!list.length) {
      box.innerHTML = '<div style="text-align:center;padding:28px;color:#6b7280;">لا نشاط مسجل بعد. يبدأ التسجيل من أول دخول بعد هذا التحديث.</div>';
      return;
    }
    box.innerHTML = list.map(function (s) {
      var lastMs = Date.parse(s.last_at || s.started_at) || 0;
      var online = !s.ended_at && now - lastMs < 90000;
      var total = Math.max(0, (Date.parse(s.ended_at || s.last_at) || lastMs) - (Date.parse(s.started_at) || lastMs));
      var segs = (s.segments || []).map(function (g) {
        var d = Math.max(0, (Date.parse(g.to || s.last_at) || 0) - (Date.parse(g.from) || 0));
        return '<div style="display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px dashed #eee;">' +
          "<span>" + esc(g.place) + '<br><small style="color:#9ca3af;">' + esc(fmtTime(g.from)) + "</small></span>" +
          '<b style="white-space:nowrap;">' + esc(fmtDur(d)) + "</b></div>";
      }).join("");
      return '<div style="background:#fff;border:1px solid #e9e4f5;border-radius:14px;padding:14px;margin-bottom:12px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
        "<b>" + esc(s.name || "مستخدم") + "</b>" +
        '<span style="font-size:12px;padding:3px 10px;border-radius:999px;background:' +
        (online ? "#d1fae5;color:#065f46" : "#f3f4f6;color:#6b7280") + ';">' +
        (online ? "🟢 داخل الآن" : "⚪ خرج") + "</span></div>" +
        '<div style="font-size:13px;color:#4b5563;margin-top:6px;line-height:1.9;">' +
        "دخل: " + esc(fmtTime(s.started_at)) + "<br>" +
        (s.ended_at ? "خرج: " + esc(fmtTime(s.ended_at))
          : online ? "ما زال داخلاً، آخر نشاط: " + esc(fmtTime(s.last_at))
          : "آخر ظهور: " + esc(fmtTime(s.last_at)) + " (خرج أو انقطع النت)") + "<br>" +
        "مدة الجلسة: <b>" + esc(fmtDur(total)) + "</b>" +
        (s.device ? "<br>" + esc(s.device) : "") + "</div>" +
        '<div style="margin-top:8px;font-size:13px;">' + segs + "</div></div>";
    }).join("");
  }

  async function loadPanel() {
    var box = document.getElementById("tlmBody");
    if (box) box.innerHTML = '<div style="text-align:center;padding:28px;">جارٍ التحميل…</div>';
    try {
      var r = await api({ action: "list" }, false);
      var d = r ? await r.json().catch(function () { return null; }) : null;
      if (!r || !r.ok || !d || !d.ok) throw new Error("denied");
      panelState.sessions = d.sessions || [];
      renderPanel();
    } catch (_) {
      if (box) box.innerHTML = '<div style="text-align:center;padding:28px;color:#991b1b;">تعذر جلب السجل. تأكد من النت ثم حدّث.</div>';
    }
  }

  function openPanel() {
    if (document.getElementById("tlmPanel")) { loadPanel(); return; }
    var wrap = document.createElement("div");
    wrap.id = "tlmPanel";
    wrap.style.cssText = "position:fixed;inset:0;z-index:9999;background:#f6f3fc;overflow:auto;padding:16px;font-family:inherit;";
    wrap.innerHTML =
      '<div style="max-width:640px;margin:0 auto;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px;">' +
      '<h2 style="margin:0;font-size:19px;">👁️ مراقبة النشاط</h2>' +
      '<button id="tlmClose" style="border:0;background:#7c3aed;color:#fff;border-radius:10px;padding:8px 16px;font-family:inherit;cursor:pointer;">إغلاق</button></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">' +
      '<select id="tlmFilter" style="flex:1;min-width:150px;padding:9px;border-radius:10px;border:1px solid #ddd;font-family:inherit;"></select>' +
      '<button id="tlmRefresh" style="border:1px solid #ddd;background:#fff;border-radius:10px;padding:9px 14px;font-family:inherit;cursor:pointer;">🔄 تحديث</button>' +
      '<label style="display:flex;align-items:center;gap:5px;font-size:13px;"><input type="checkbox" id="tlmMine"> نشاطي أنا</label>' +
      '<button id="tlmClear" style="border:1px solid #fecaca;background:#fff;color:#991b1b;border-radius:10px;padding:9px 14px;font-family:inherit;cursor:pointer;">🧹 مسح السجل</button></div>' +
      '<div id="tlmBody"></div></div>';
    document.body.appendChild(wrap);
    document.getElementById("tlmClose").onclick = function () { wrap.remove(); };
    document.getElementById("tlmRefresh").onclick = loadPanel;
    document.getElementById("tlmFilter").onchange = function (e) { panelState.filter = e.target.value; renderPanel(); };
    document.getElementById("tlmMine").onchange = function (e) { panelState.showMine = e.target.checked; renderPanel(); };
    document.getElementById("tlmClear").onclick = async function () {
      if (!confirm("مسح سجل النشاط كاملاً؟")) return;
      await api({ action: "clear" }, false).catch(function () {});
      panelState.sessions = []; renderPanel();
    };
    loadPanel();
  }

  // الفتح السري: خمس ضغطات سريعة على اسم التطبيق، لحساب المالك وحده
  var taps = [];
  function secretTap() {
    if (!cur || cur.user_id !== OWNER_ID) return;
    var now = Date.now();
    taps = taps.filter(function (t) { return now - t < 2500; });
    taps.push(now);
    if (taps.length >= 5) { taps = []; openPanel(); }
  }
  function bindSecret() {
    ["appName", "drawerAppName"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el && !el.__tlmBound) { el.__tlmBound = true; el.addEventListener("click", secretTap); }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bindSecret);
  else bindSecret();
  var bindTimer=setInterval(function(){
    bindSecret();
    var a=document.getElementById("appName"),b=document.getElementById("drawerAppName");
    if(a&&b&&a.__tlmBound&&b.__tlmBound)clearInterval(bindTimer);
  },3000);
})();
