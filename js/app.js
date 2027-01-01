// ============================================================================
// ملف app.js الرئيسي — ChatPro / Our World
// يحتوي على: التهيئة، الحالة العامة، تحميل البيانات الديناميكية،
// تسجيل الأجهزة، الصلاحيات، التنقل بين الأقسام، والمصادقة، والملف الشخصي،
// والروابط السريعة.
// ============================================================================

(function () {
  "use strict";

  window.__AUTH_BOUND__ = false;
  if (!window.APP_CONFIG || !window.supabase) return;

  // ==========================================================================
  // 1) التهيئة والحالة العامة (STATE)
  // ==========================================================================
  const cfg = window.APP_CONFIG;
  const sb = (window.ChatProSB || window.supabase.createClient(cfg.supabase.url, cfg.supabase.key));
  window.ChatProSB = sb; // عميل الجلسة الواحد لبقية الوحدات (الدعوات)

  const state = {
    user: null,
    profile: null,
    permissions: [],
    settings: {},
    strings: {},
    tokens: {},
    sections: [],
    currentView: "home",
    currentSection: null,
    enteredUserId: null,
    adminTab: "strings",
    entering: false,
    recoveryMode: false
  };

  // كشف العودة من رابط استعادة كلمة المرور (Supabase يضيف type=recovery)
  const recoveryParams = new URLSearchParams(
    (window.location.hash || "").replace(/^#/, "") + "&" + (window.location.search || "").replace(/^\?/, "")
  );
  if (recoveryParams.get("type") === "recovery") state.recoveryMode = true;
  // خطأ الاستعادة فقط إن كان الرابط رابط استعادة فعلاً؛ خطأ عودة Google ليس استعادة
  const _errCode = recoveryParams.get("error_code") || "";
  const recoveryError = (state.recoveryMode || /otp|recovery/i.test(_errCode))
    ? (recoveryParams.get("error_description") || recoveryParams.get("error")) : null;
  const oauthError = recoveryError ? null
    : (recoveryParams.get("error_description") || recoveryParams.get("error"));

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  // ==========================================================================
  // 2) أدوات واجهة المستخدم
  // ==========================================================================
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function safeUrl(u) {
    const s = String(u == null ? "" : u).trim();
    if (/^drive:[A-Za-z0-9_-]{10,}$/.test(s)) return s; // وسائط خاصة في Drive، تُوقَّع عند العرض
    try {
      const parsed = new URL(s);
      return parsed.protocol === "https:" ? parsed.href : "#";
    } catch (_) {
      return "#";
    }
  }

  function toast(msg) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(el._timer);
    el._timer = setTimeout(function () { el.classList.add("hidden"); }, 2600);
  }

  function showAuthMessage(msg, isSuccess) {
    const el = $("#authError");
    if (!el) return;
    if (!msg) {
      // لا تمسح رسالة خطأ ظهرت للتو (مثلاً عند وصول حدث جلسة متأخر)
      if (el._shownAt && Date.now() - el._shownAt < 4000 && el.textContent) return;
      el.classList.add("hidden"); return;
    }
    el._shownAt = Date.now();
    el.textContent = msg;
    el.classList.remove("hidden");
    el.style.background = isSuccess ? "#d1fae5" : "#fee2e2";
    el.style.color = isSuccess ? "#065f46" : "#991b1b";
  }

  function showAuthPanel(name) {
    showAuthMessage("");
    const l = $("#loginPanel"), s = $("#signupPanel"), f = $("#forgotPanel"), r = $("#resetPanel");
    if (l) l.classList.toggle("hidden", name !== "login");
    if (s) s.classList.toggle("hidden", name !== "signup");
    if (f) f.classList.toggle("hidden", name !== "forgot");
    if (r) r.classList.toggle("hidden", name !== "reset");
  }

  function openDrawer() {
    const d = $("#sideDrawer"), o = $("#drawerOverlay");
    if (d) { d.classList.add("open"); d.setAttribute("aria-hidden", "false"); }
    if (o) o.classList.remove("hidden");
  }

  function closeDrawer() {
    const d = $("#sideDrawer"), o = $("#drawerOverlay");
    if (d) { d.classList.remove("open"); d.setAttribute("aria-hidden", "true"); }
    if (o) o.classList.add("hidden");
  }

  // ==========================================================================
  // 3) الثيم والنصوص الديناميكية
  // ==========================================================================
  function tokenToCssVar(name) {
    return "--" + name.replace(/[._]/g, "-");
  }

  function applyTokens() {
    const root = document.documentElement;
    Object.entries(state.tokens).forEach(function (entry) {
      if (entry[1]) root.style.setProperty(tokenToCssVar(entry[0]), entry[1]);
    });
    const brand = state.settings.branding || {};
    if (brand.app_name) {
      if ($("#appName")) $("#appName").textContent = brand.app_name;
      if ($("#drawerAppName")) $("#drawerAppName").textContent = brand.app_name;
      document.title = brand.app_name + " — " + (brand.world_name || "Our World");
    }
    if (brand.tagline) {
      if ($("#authTagline")) $("#authTagline").textContent = brand.tagline;
      if ($("#appTagline")) $("#appTagline").textContent = brand.tagline;
      if ($("#drawerTagline")) $("#drawerTagline").textContent = brand.tagline;
    }
  }

  function applyStrings() {
    $$("[data-i18n]").forEach(function (el) {
      const key = el.getAttribute("data-i18n");
      if (state.strings[key]) el.textContent = state.strings[key];
    });
    $$("[data-i18n-placeholder]").forEach(function (el) {
      const key = el.getAttribute("data-i18n-placeholder");
      if (state.strings[key]) el.setAttribute("placeholder", state.strings[key]);
    });
  }

  // ==========================================================================
  // 4) تحميل البيانات الديناميكية
  // ==========================================================================
  let dynamicPromise=null;
  function loadDynamicData() {
    if (dynamicPromise) return dynamicPromise;
    dynamicPromise=loadDynamicDataOnce().finally(function(){dynamicPromise=null;});
    return dynamicPromise;
  }
  async function loadDynamicDataOnce() {
    // آخر نسخة محفوظة تظهر فوراً، ثم تُحدَّث من الشبكة بالخلفية
    try {
      const cached0 = JSON.parse(localStorage.getItem("chatpro_dyn_cache") || "null");
      if (cached0 && cached0.sections && cached0.sections.length) {
        state.settings = cached0.settings || {};
        state.strings = cached0.strings || {};
        state.tokens = cached0.tokens || {};
        state.sections = cached0.sections || [];
        applyTokens(); applyStrings();
      }
    } catch (_) {}
    try {
      const results = await Promise.all([
        sb.from("app_settings").select("key,value"),
        sb.from("ui_strings").select("key,value").eq("locale", cfg.app.defaultLocale),
        sb.from("theme_tokens").select("token_name,value"),
        sb.from("sections").select("*").order("sort_order", { ascending: true })
      ]);

      if (results.every(function (r) { return !r.data; })) throw new Error("offline");
      state.settings = {};
      (results[0].data || []).forEach(function (r) { state.settings[r.key] = r.value; });

      state.strings = {};
      (results[1].data || []).forEach(function (r) { state.strings[r.key] = r.value; });

      state.tokens = {};
      (results[2].data || []).forEach(function (r) { state.tokens[r.token_name] = r.value; });

      state.sections = results[3].data || [];
      if (!state.sections.some(function (s) { return s.id === "study"; })) {
        state.sections.push({ id: "study", title_key: "section.study", icon: "📚", is_enabled: true, is_visible: true, sort_order: 135 });
      }

      applyTokens();
      applyStrings();
      try {
        localStorage.setItem("chatpro_dyn_cache", JSON.stringify({
          settings: state.settings, strings: state.strings,
          tokens: state.tokens, sections: state.sections
        }));
      } catch (_) {}
    } catch (e) {
      // بغير نت: استعد آخر نسخة محفوظة حتى تظهر الأقسام ومنها «دراستي»
      try {
        const cached = JSON.parse(localStorage.getItem("chatpro_dyn_cache") || "null");
        if (cached) {
          state.settings = cached.settings || {};
          state.strings = cached.strings || {};
          state.tokens = cached.tokens || {};
          state.sections = cached.sections || [];
        }
      } catch (_) {}
      if (!state.sections.some(function (x) { return x.id === "study"; })) {
        state.sections.push({ id: "study", title_key: "section.study", icon: "📚", is_enabled: true, is_visible: true, sort_order: 135 });
      }
      applyTokens();
      applyStrings();
      console.error("loadDynamicData", e);
    }
  }

  // ==========================================================================
  // 5) تسجيل الجهاز والـ IP
  // ==========================================================================
  async function registerDevice() {
    if (!state.user) return;
    try {
      await sb.from("profiles").update({ last_seen_at: new Date().toISOString() }).eq("id", state.user.id);

      let ip = null;
      try {
        const r = await fetch("https://api.ipify.org?format=json");
        if (r.ok) { const j = await r.json(); ip = j.ip || null; }
      } catch (_) {}

      const ua = navigator.userAgent || "";
      let device = "desktop";
      if (/iPad|Tablet/i.test(ua)) device = "tablet";
      else if (/Mobi|Android|iPhone|iPod/i.test(ua)) device = "mobile";

      let browser = "Unknown";
      if (/Edg\//.test(ua)) browser = "Edge";
      else if (/OPR\//.test(ua)) browser = "Opera";
      else if (/Chrome\//.test(ua)) browser = "Chrome";
      else if (/Firefox\//.test(ua)) browser = "Firefox";
      else if (/Safari\//.test(ua)) browser = "Safari";

      let os = "Unknown";
      if (/Windows/.test(ua)) os = "Windows";
      else if (/Mac OS X/.test(ua)) os = "macOS";
      else if (/Android/.test(ua)) os = "Android";
      else if (/iPhone|iPad|iPod/.test(ua)) os = "iOS";
      else if (/Linux/.test(ua)) os = "Linux";

      await sb.rpc("register_device", {
        p_ip: ip, p_device_type: device, p_browser: browser, p_os: os, p_user_agent: ua
      });
    } catch (e) {
      console.warn("registerDevice failed", e);
    }
  }

  // ==========================================================================
  // 6) البروفايل والصلاحيات وفحص الحظر
  // ==========================================================================
  function withTimeout(promise, ms) {
    return Promise.race([promise, new Promise(function (_, reject) { setTimeout(function(){ reject(new Error("timeout")); }, ms); })]);
  }
  async function loadProfile() {
    if (!state.user) return false;
    try {
      const permPromise = sb.rpc("get_my_permissions").then(function (r) { return r; }, function () { return null; });
      let res = await withTimeout(sb.from("profiles").select("*").eq("id", state.user.id).maybeSingle(), 8000);
      if (res.error && !navigator.onLine) throw res.error;
      let data = res.data;

      if (!data) {
        const _md = state.user.user_metadata || {}; const metaName = _md.display_name || _md.full_name || _md.name || (state.user.email || "U").split("@")[0];
        const inserted = await sb.from("profiles")
          .insert({ id: state.user.id, display_name: metaName, role: "member" })
          .select()
          .maybeSingle();
        data = inserted.data || { id: state.user.id, display_name: metaName, role: "member" };
      }

      if (data.is_banned || data.is_deleted) {
        try { await sb.auth.signOut(); } catch (_) {}
        state.user = null;
        state.profile = null;
        state.permissions = [];
        showAuth();
        showAuthMessage("تم إيقاف حسابك أو حذفه من قبل الإدارة.");
        return false;
      }

      state.profile = data;
      try { localStorage.setItem("chatpro_profile_cache", JSON.stringify(data)); } catch (_) {}

      try {
        const permRes = await withTimeout(permPromise, 5000).catch(function(){ return null; });
        state.permissions = permRes && Array.isArray(permRes.data) ? permRes.data : [];
      } catch (_) {
        state.permissions = [];
      }

      if (data.role === "admin" && state.permissions.length === 0) state.permissions = ["*"];
      // صلاحيات فردية لمستخدم محدد (منح/سحب) فوق صلاحيات الدور، لجميع الأقسام
      state.permOverrides = { grant: [], revoke: [] };
      if (data.role !== "admin") {
        try {
          const ov = await withTimeout(sb.from("app_settings").select("value").eq("key", "user_permissions").maybeSingle(), 5000);
          const mine = ov && ov.data && ov.data.value && ov.data.value[state.user.id];
          if (mine) {
            state.permOverrides = { grant: mine.grant || [], revoke: mine.revoke || [] };
            state.permissions = state.permissions.filter(function (x) { return !state.permOverrides.revoke.includes(x); });
            state.permOverrides.grant.forEach(function (x) { if (!state.permissions.includes(x)) state.permissions.push(x); });
          }
        } catch (_) {}
      }

      const initial = (data.display_name || state.user.email || "U")[0].toUpperCase();

      // صورة الأعلى
      const av = $("#avatarCircle");
      if (av) {
        if (data.avatar_url) av.innerHTML = `<img src="${esc(safeUrl(data.avatar_url))}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`;
        else av.textContent = initial;
      }
      // صورة القائمة
      const dAv = $("#drawerAvatar");
      if (dAv) {
        if (data.avatar_url) dAv.innerHTML = `<img src="${esc(safeUrl(data.avatar_url))}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`;
        else dAv.textContent = initial;
      }
      // الاسم والدور
      if ($("#drawerUsername")) $("#drawerUsername").textContent = data.display_name || state.user.email;
      if ($("#drawerRole")) $("#drawerRole").textContent = data.role === "admin" ? "مدير النظام" : "عضو";
      // الحالة المزاجية (إن كان العنصر موجوداً)
      const dMood = $("#drawerMood");
      if (dMood) {
        if (data.mood_emoji || data.mood) {
          dMood.textContent = ((data.mood_emoji || "") + " " + (data.mood || "")).trim();
          dMood.style.display = "block";
        } else {
          dMood.style.display = "none";
        }
      }

      const isAdmin = data.role === "admin";
      $$(".admin-only").forEach(function (el) {
        el.classList.toggle("hidden", !isAdmin);
      });

      return true;
    } catch (e) {
      // بغير نت: ادخل بالملف المحفوظ محلياً (الدراسة تعمل، والبيانات الحية تنتظر النت)
      try {
        const cached = JSON.parse(localStorage.getItem("chatpro_profile_cache") || "null");
        if (cached && state.user && cached.id === state.user.id && !cached.is_banned && !cached.is_deleted) {
          state.profile = cached;
          state.permissions = cached.role === "admin" ? ["*"] : [];
          if ($("#drawerUsername")) $("#drawerUsername").textContent = cached.display_name || state.user.email;
          if ($("#drawerRole")) $("#drawerRole").textContent = cached.role === "admin" ? "مدير النظام" : "عضو";
          return true;
        }
      } catch (_) {}
      console.error("loadProfile", e);
      return false;
    }
  }

  // ==========================================================================
  // 7) أدوات مساعدة
  // ==========================================================================
  function sectionTitle(sec) { if (sec.id === "study") return state.strings[sec.title_key] || "دراستي"; return state.strings[sec.title_key] || sec.id; }

  function sectionAllowed(secId) {
    if (state.profile && state.profile.role === "admin") return true;
    const rev = (state.permOverrides && state.permOverrides.revoke) || [];
    return !rev.includes(secId + ".view") && !rev.includes(secId + ".*");
  }
  function can(perm) {
    if (state.profile && state.profile.role === "admin") return true;
    return (state.permissions || []).includes(perm) || (state.permissions || []).includes("*");
  }

  function getCtx() {
    return { sb, state, toast, switchView, loadDynamicData, applyTokens, applyStrings, can };
  }

  function cleanupModules() {
    const mainEl = $("#mainContent"), appEl = $("#appView");
    if (mainEl) mainEl.classList.remove("chat-active");
    if (appEl) appEl.classList.remove("chat-active");

    if (window.ChatPro && window.ChatPro.cleanup) window.ChatPro.cleanup();
    if (window.MemoriesPro && window.MemoriesPro.cleanup) window.MemoriesPro.cleanup();
    if (window.CalendarPro && window.CalendarPro.cleanup) window.CalendarPro.cleanup();
    if (window.SpecialDatesPro && window.SpecialDatesPro.cleanup) window.SpecialDatesPro.cleanup();
    if (window.StoryPro && window.StoryPro.cleanup) window.StoryPro.cleanup();
    if (window.FuturePro && window.FuturePro.cleanup) window.FuturePro.cleanup();
    if (window.DailyPro && window.DailyPro.cleanup) window.DailyPro.cleanup();
    if (window.SharedPro && window.SharedPro.cleanup) window.SharedPro.cleanup();
    if (window.TimeCapsulePro && window.TimeCapsulePro.cleanup) window.TimeCapsulePro.cleanup();
    if (window.SurpriseBoxPro && window.SurpriseBoxPro.cleanup) window.SurpriseBoxPro.cleanup();
    if (window.GuidePro && window.GuidePro.cleanup) window.GuidePro.cleanup();
    // ↓↓ تنظيف الروابط السريعة ↓↓
    if (window.QuickLinksPro && window.QuickLinksPro.cleanup) window.QuickLinksPro.cleanup();
    if (window.ProfilePro && window.ProfilePro.cleanup) window.ProfilePro.cleanup();
    if (window.StudyPro && window.StudyPro.cleanup) window.StudyPro.cleanup();
    if (window.AdminStatsPro && window.AdminStatsPro.cleanup) window.AdminStatsPro.cleanup();
  }


  // ==========================================================================
  // حفظ مكان المستخدم واستعادته (قسم/صفحة/تمرير) — لا عودة للرئيسية إلا باختياره
  // ==========================================================================
  const NAV_KEY = "chatpro_nav_v1";
  // غياب أكثر من دقيقتين: العودة للرئيسية عند الرجوع، مع بقاء موضع التوقف محفوظاً للاستئناف
  const ABSENT_LIMIT_MS = 2 * 60 * 1000;
  const LAST_ACTIVE_KEY = "chatpro_last_active_v1";
  const RETURN_HOME_KEY = "chatpro_return_home_v1";
  function markActive() { try { localStorage.setItem(LAST_ACTIVE_KEY, String(Date.now())); } catch (_) {} }
  function lastActiveAt(saved) {
    let t = 0;
    try { t = parseInt(localStorage.getItem(LAST_ACTIVE_KEY) || "0", 10) || 0; } catch (_) {}
    return Math.max(t, (saved && saved.ts) || 0);
  }
  function absentTooLong(saved) {
    const t = lastActiveAt(saved);
    return !!t && (Date.now() - t > ABSENT_LIMIT_MS);
  }
  function flagReturnHome() { try { localStorage.setItem(RETURN_HOME_KEY, String(Date.now())); } catch (_) {} }
  function navRead() {
    try { return JSON.parse(localStorage.getItem(NAV_KEY) || "null") || {}; } catch (_) { return {}; }
  }
  function navSave(patch) {
    try {
      const cur = navRead();
      const next = Object.assign({}, cur, patch, {
        uid: state.user ? state.user.id : cur.uid || null,
        scrollY: patch.scrollY != null ? patch.scrollY : Math.round(window.scrollY || 0),
        ts: Date.now()
      });
      localStorage.setItem(NAV_KEY, JSON.stringify(next));
      try { sessionStorage.setItem(NAV_KEY, JSON.stringify(next)); } catch (_) {}
    } catch (_) {}
  }
  function navHash(hash) {
    if (state.recoveryMode) return;
    try { window.history.replaceState(null, "", window.location.pathname + window.location.search + hash); } catch (_) {}
  }
  function navRestoreScroll(y) {
    if (!y) return;
    [60, 300, 800, 1600].forEach(function (ms) {
      setTimeout(function () { window.scrollTo(0, y); }, ms);
    });
  }
  let navScrollTimer = null;
  window.addEventListener("scroll", function () {
    if (!state.enteredUserId) return;
    clearTimeout(navScrollTimer);
    navScrollTimer = setTimeout(function () { navSave({}); }, 250);
  }, { passive: true });
  let hiddenAt = 0;
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") { hiddenAt = Date.now(); markActive(); navSave({}); return; }
    if (document.visibilityState === "visible") {
      const away = hiddenAt ? Date.now() - hiddenAt : 0;
      hiddenAt = 0;
      markActive();
      // رجع بعد غياب أكثر من دقيقتين وهو داخل الموقع: للرئيسية، وموضع دراستي محفوظ للاستئناف
      if (away > ABSENT_LIMIT_MS && state.enteredUserId) {
        flagReturnHome();
        if (state.currentView !== "home") switchView("home");
      }
    }
  });
  window.addEventListener("pagehide", function () { markActive(); navSave({}); });
  // نبضة أثناء الحضور حتى لا يُحسب وقت القراءة غياباً
  setInterval(function () { if (document.visibilityState === "visible" && state.enteredUserId) markActive(); }, 15000);
  ["pointerdown", "keydown", "touchstart"].forEach(function (ev) {
    window.addEventListener(ev, markActive, { passive: true });
  });
  window.__navSave = navSave;

  // ==========================================================================
  // 8) الصفحة الرئيسية
  // ==========================================================================
  function renderHome() {
    cleanupModules();
    const branding = state.settings.branding || {};
    const enabledSections = state.sections.filter(function (s) {
      return s.is_enabled && s.is_visible && sectionAllowed(s.id);
    });

    $("#mainContent").innerHTML = `
      <div class="hero-card">
        <h2>${esc(branding.world_name || "Our World")}</h2>
        <p>${esc(branding.tagline || "")}</p>
      </div>
      <div class="grid-cards" id="sectionsGrid"></div>
    `;

    const grid = $("#sectionsGrid");
    enabledSections.forEach(function (sec) {
      const card = document.createElement("div");
      card.className = "sec-card";
      card.innerHTML = `
        <div class="sec-icon">${esc(sec.icon || "📌")}</div>
        <div class="sec-title">${esc(sectionTitle(sec))}</div>
        <div class="sec-meta">اضغط للدخول</div>
      `;
      card.addEventListener("click", function () { openSection(sec); });
      grid.appendChild(card);
    });
  }

  // ==========================================================================
  // 9) توجيه الأقسام
  // ==========================================================================
  // دراستي (أكبر ملف) تُحمَّل عند الحاجة فقط، لا عند كل إقلاع
  let studyPromise = null;
  function loadStudy() {
    if (window.StudyPro) return Promise.resolve();
    if (!studyPromise) {
      studyPromise = new Promise(function (resolve, reject) {
        const sc = document.createElement("script");
        sc.src = "js/study.js?v=75";
        sc.onload = function () { resolve(); };
        sc.onerror = function () { studyPromise = null; reject(new Error("study load")); };
        document.head.appendChild(sc);
      });
    }
    return studyPromise;
  }
  // تجهيز دراستي بهدوء بعد استقرار الواجهة حتى يفتح فوراً عند الضغط
  function prefetchStudy() {
    const run = function () {
      if (window.StudyPro) return;
      try{const c=navigator.connection;if(c&&(c.saveData||/^(slow-2g|2g|3g)$/.test(c.effectiveType||"")))return;}catch(_){}
      const l = document.createElement("link");
      l.rel = "prefetch"; l.as = "script"; l.href = "js/study.js?v=75";
      document.head.appendChild(l);
    };
    if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 4000 });
    else setTimeout(run, 2500);
  }

  async function openSection(sec, opts) {
    if (!sectionAllowed(sec.id)) { toast("هذا القسم غير متاح لحسابك"); switchView("home"); return; }
    cleanupModules();
    state.currentSection = sec.id;
    state.currentView = "section";
    if (window.__activity) window.__activity.place(sec.id);
    if (!(opts && opts.keepHash)) navHash("#/section/" + encodeURIComponent(sec.id));
    navSave({ view: "section", section: sec.id });

    if (sec.id === "admin") { switchView("admin"); return; }
    if (sec.id === "chat" && window.ChatPro) { window.ChatPro.render($("#mainContent"), getCtx()); return; }
    if (sec.id === "memories" && window.MemoriesPro) { window.MemoriesPro.render($("#mainContent"), getCtx()); return; }
    if (sec.id === "calendar" && window.CalendarPro) { window.CalendarPro.render($("#mainContent"), getCtx()); return; }
    if (sec.id === "special_dates" && window.SpecialDatesPro) { window.SpecialDatesPro.render($("#mainContent"), getCtx()); return; }
    if (sec.id === "story" && window.StoryPro) { window.StoryPro.render($("#mainContent"), getCtx()); return; }
    if (sec.id === "future" && window.FuturePro) { window.FuturePro.render($("#mainContent"), getCtx()); return; }
    if (sec.id === "daily" && window.DailyPro) { window.DailyPro.render($("#mainContent"), getCtx()); return; }
    if (sec.id === "shared" && window.SharedPro) { window.SharedPro.render($("#mainContent"), getCtx()); return; }
    if (sec.id === "time_capsule" && window.TimeCapsulePro) { window.TimeCapsulePro.render($("#mainContent"), getCtx()); return; }
    if (sec.id === "surprise" && window.SurpriseBoxPro) { window.SurpriseBoxPro.render($("#mainContent"), getCtx()); return; }
    if (sec.id === "guide" && window.GuidePro) { window.GuidePro.render($("#mainContent"), getCtx()); return; }
    // ↓↓ قسم حساباتي وروابطي المضاف الآن ↓↓
    if (sec.id === "quick_links" && window.QuickLinksPro) { window.QuickLinksPro.render($("#mainContent"), getCtx()); return; }
    if (sec.id === "study") {
      if (window.StudyPro) { window.StudyPro.render($("#mainContent"), getCtx()); return; }
      $("#mainContent").innerHTML = '<div class="panel" style="text-align:center;padding:28px;">📚 جارٍ فتح دراستي…</div>';
      loadStudy().then(function () {
        if (state.currentSection === "study" && window.StudyPro) window.StudyPro.render($("#mainContent"), getCtx());
      }).catch(function () {
        if (state.currentSection === "study") $("#mainContent").innerHTML = '<div class="panel" style="text-align:center;padding:28px;">تعذّر فتح دراستي، تحقق من النت ثم أعد المحاولة.</div>';
      });
      return;
    }

    $("#mainContent").innerHTML = `
      <button class="btn-secondary" id="backHomeBtn">← رجوع</button>
      <div class="panel" style="margin-top:12px;">
        <h3>${esc(sec.icon || "")} ${esc(sectionTitle(sec))}</h3>
        <p style="font-size:13px;color:var(--color-text-muted);">هذا القسم قيد الإنشاء.</p>
      </div>
    `;
    const back = $("#backHomeBtn");
    if (back) back.onclick = function () { switchView("home"); };
  }

  // ==========================================================================
  // 10) التبديل بين الصفحات
  // ==========================================================================
  function switchView(view, opts) {
    closeDrawer();
    state.currentView = view;
    if (view !== "logout") {
      state.currentSection = null;
      if (window.__activity) window.__activity.place(view);
      if (!(opts && opts.keepHash)) navHash(view === "home" ? "#/home" : "#/view/" + encodeURIComponent(view));
      navSave({ view: view, section: null });
    }
    cleanupModules();

    $$(".drawer-item").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-nav") === view);
    });

    if (view === "home") renderHome();
    if (view === "media" && !sectionAllowed("media")) { toast("هذا القسم غير متاح لحسابك"); renderHome(); return; }
    if (view === "media" && window.MediaPro) window.MediaPro.render($("#mainContent"), getCtx());
    if (view === "stats" && window.AdminStatsPro) window.AdminStatsPro.render($("#mainContent"), getCtx());
    if (view === "admin" && window.AdminPro) window.AdminPro.render($("#mainContent"), getCtx());
    if (view === "profile" && window.ProfilePro) window.ProfilePro.render($("#mainContent"), getCtx());
    if (view === "logout") {
      state.enteredUserId = null;
      if (window.__activity) window.__activity.end();
      try { localStorage.removeItem(NAV_KEY); sessionStorage.removeItem(NAV_KEY); } catch (_) {}
      sb.auth.signOut();
    }
  }

  // ==========================================================================
  // 11) إظهار/إخفاء التطبيق
  // ==========================================================================

  // حساب جديد: محادثة مباشرة جاهزة مع يحيى (المدير) وحده عند أول دخول
  let welcomeConvDoneFor = null;
  async function ensureWelcomeConversation() {
    try {
      if (!state.user || !state.profile || state.profile.role === "admin") return;
      if (welcomeConvDoneFor === state.user.id) return;
      welcomeConvDoneFor = state.user.id;
      const convs = await sb.rpc("get_my_conversations");
      const list = (!convs.error && Array.isArray(convs.data)) ? convs.data : [];
      const profs = await sb.rpc("get_accessible_profiles");
      const people = (!profs.error && Array.isArray(profs.data)) ? profs.data : [];
      const admin = people.find(function (x) { return x.role === "admin"; }) ||
                    people.find(function (x) { return /yehya|يحيى/i.test(x.display_name || ""); });
      const has = !!admin && list.some(function (c) {
        return c.type === "direct" && c.other_user && c.other_user.id === admin.id;
      });
      if (!has) {
        const sess = await sb.auth.getSession();
        const tok = sess && sess.data && sess.data.session ? sess.data.session.access_token : "";
        let ok=false;
        try {
          const wr=await sb.rpc("ensure_welcome_conversation");
          ok=!wr.error&&!!wr.data;
        } catch(_){}
        try {
          const r=ok?{ok:true}:await fetch("https://yehya-chat.vercel.app/api/welcome",{method:"POST",
            headers:{Authorization:"Bearer "+tok,"Content-Type":"application/json"},body:"{}"});
          ok=r.ok;
        } catch(_){}
        if(!ok){
          const rpc=admin ? await sb.rpc("create_or_get_direct_conversation", { p_other_user: admin.id }) : {error:true};
          if(rpc.error) welcomeConvDoneFor=null;
        }
      }
    } catch (_) { welcomeConvDoneFor=null; /* لا تعطّل الدخول أبداً */ }
  }

  async function enterApp() {
    const uid = state.user ? state.user.id : null;
    // تحديث الجلسة عند العودة من تطبيق آخر لا يعيد المستخدم للرئيسية
    if (uid && state.enteredUserId === uid && !$("#appView").classList.contains("hidden")) return;
    if (state.entering) return;
    state.entering = true;
    state.enteredUserId = uid;
    if (window.__activity && state.user) window.__activity.start(state.user, state.profile);
    ensureWelcomeConversation();
    $("#authView").classList.add("hidden");
    $("#appView").classList.remove("hidden");
    // الاستعادة: رابط #/section/... أو #/study/... أولاً، ثم آخر مكان محفوظ
    const hash = window.location.hash || "";
    const saved = navRead();
    const sameUser = !saved.uid || !uid || saved.uid === uid;
    // غاب أكثر من دقيقتين: يبدأ من الرئيسية، و«أكمل من حيث توقفت» يبقى في دراستي
    if (sameUser && absentTooLong(saved)) {
      flagReturnHome();
      markActive();
      switchView("home");
      setTimeout(function () { state.entering = false; }, 500);
      return;
    }
    markActive();
    let restored = false;
    const secMatch = hash.match(/^#\/section\/([^/]+)/);
    const studyHash = hash.indexOf("#/study") === 0;
    const viewMatch = hash.match(/^#\/view\/([^/]+)/);
    const wantedSection = studyHash ? "study" : (secMatch ? decodeURIComponent(secMatch[1]) : (sameUser ? saved.section : null));
    if (wantedSection && state.sections.length) {
      const sec = state.sections.find(function (x) { return x.id === wantedSection && x.is_enabled && x.is_visible; });
      if (sec) { openSection(sec, { keepHash: !!hash }); restored = true; }
    }
    if (!restored) {
      const wantedView = viewMatch ? decodeURIComponent(viewMatch[1]) : (sameUser && saved.view && saved.view !== "section" ? saved.view : "home");
      switchView(["home", "media", "stats", "admin", "profile"].includes(wantedView) ? wantedView : "home", { keepHash: !!viewMatch });
    }
    if (sameUser && saved.scrollY) { navSave({ scrollY: saved.scrollY }); navRestoreScroll(saved.scrollY); }
    setTimeout(function () { state.entering = false; }, 500);
  }

  function showAuth() {
    closeDrawer();
    cleanupModules();
    $("#appView").classList.add("hidden");
    $("#authView").classList.remove("hidden");
    showAuthPanel(state.recoveryMode ? "reset" : "login");
  }

  // ==========================================================================
  // 12) أحداث الواجهة
  // ==========================================================================
  const openBtn = $("#openDrawerBtn");
  if (openBtn) openBtn.onclick = openDrawer;

  const closeBtn = $("#closeDrawerBtn");
  if (closeBtn) closeBtn.onclick = closeDrawer;

  const overlay = $("#drawerOverlay");
  if (overlay) overlay.onclick = closeDrawer;

  $$(".drawer-item").forEach(function (b) {
    b.onclick = function () { switchView(b.getAttribute("data-nav")); };
  });

  const togglePass = $("#togglePass");
  if (togglePass) {
    togglePass.onclick = function () {
      const inp = $("#passwordInput");
      if (inp) inp.type = inp.type === "password" ? "text" : "password";
    };
  }

  const showSignupLink = $("#showSignupLink");
  if (showSignupLink) showSignupLink.onclick = function (e) { e.preventDefault(); showAuthPanel("signup"); };

  const showForgotLink = $("#showForgotLink");
  if (showForgotLink) showForgotLink.onclick = function (e) { e.preventDefault(); showAuthPanel("forgot"); };

  const backToLoginLink1 = $("#backToLoginLink1");
  if (backToLoginLink1) backToLoginLink1.onclick = function (e) { e.preventDefault(); showAuthPanel("login"); };

  const backToLoginLink2 = $("#backToLoginLink2");
  if (backToLoginLink2) backToLoginLink2.onclick = function (e) { e.preventDefault(); showAuthPanel("login"); };

  const backToLoginLink3 = $("#backToLoginLink3");
  if (backToLoginLink3) backToLoginLink3.onclick = function (e) { e.preventDefault(); state.recoveryMode = false; showAuthPanel("login"); };

  // فتح الملف الشخصي عند الضغط على الصورة الرمزية أو كتلة المستخدم
  const avatarEl = $("#avatarCircle");
  if (avatarEl) {
    avatarEl.style.cursor = "pointer";
    avatarEl.onclick = function () { if (window.ProfilePro) switchView("profile"); };
  }
  const drawerUserBlock = document.querySelector(".drawer-user");
  if (drawerUserBlock) {
    drawerUserBlock.style.cursor = "pointer";
    drawerUserBlock.onclick = function () { if (window.ProfilePro) switchView("profile"); };
  }

  // ==========================================================================
  // 13) نماذج المصادقة
  // ==========================================================================

  // ترجمة أخطاء الدخول والتسجيل لرسائل عربية واضحة لأي مستخدم جديد
  function authErrorAr(err) {
    const m = String((err && err.message) || err || "");
    if (/invalid login credentials/i.test(m)) return "البريد أو كلمة المرور غير صحيحة. تأكد منهما، أو أنشئ حساباً جديداً إن لم يكن لديك حساب.";
    if (/already registered|already exists|user already/i.test(m)) return "هذا البريد مسجل مسبقاً. سجّل الدخول به، أو استخدم «نسيت كلمة المرور؟».";
    if (/signups not allowed|signup.*disabled/i.test(m)) return "إنشاء الحسابات مغلق مؤقتاً من الإدارة. تواصل مع يحيى لفتحه.";
    if (/password should be at least|weak password/i.test(m)) return "كلمة المرور يجب أن تكون 6 أحرف على الأقل.";
    if (/invalid email|unable to validate email/i.test(m)) return "صيغة البريد الإلكتروني غير صحيحة، تأكد منه.";
    if (/rate limit|too many/i.test(m)) return "محاولات كثيرة، انتظر دقيقة ثم حاول من جديد.";
    if (/failed to fetch|network|load failed/i.test(m)) return "تعذر الاتصال بالخادم. تأكد من النت، وافتح الموقع من هذا الرابط: https://yehya-chat.vercel.app";
    if (/email not confirmed/i.test(m)) return "حسابك يحتاج تأكيد البريد. افتح بريدك واضغط رابط التأكيد ثم سجل الدخول.";
    return m;
  }

  // حالة تحميل واضحة على زر الدخول/التسجيل حتى لا يبدو صامتاً
  function setBtnLoading(btn, loadingText) {
    if (!btn) return function () {};
    const original = btn.innerHTML;
    btn.disabled = true;
    btn.textContent = loadingText;
    return function () { btn.disabled = false; btn.innerHTML = original; };
  }
  // مهلة قصوى لطلبات الدخول: عند انقطاع النت تظهر رسالة بدل انتظار لا نهائي
  function withAuthTimeout(promise) {
    return Promise.race([
      promise,
      new Promise(function (_, reject) {
        setTimeout(function () { reject(new Error("network timeout")); }, 15000);
      })
    ]);
  }


  // المتابعة باستخدام حساب Google: رابط مباشر لصفحة Google
  // لا يعتمد على أي مكتبة أو كاش، فيعمل حتى لو تأخر تحديث التطبيق على الهاتف
  $$(".google-login-btn").forEach(function (btn) {
    btn.href = cfg.supabase.url + "/auth/v1/authorize?provider=google&redirect_to=" +
      encodeURIComponent(window.location.origin + "/");
    btn.onclick = function () { btn.textContent = "جارٍ الانتقال إلى Google… ⏳"; };
  });

  if (oauthError) {
    // إظهار سبب فشل عودة Google الحقيقي بدل رسالة عامة مضللة
    let reason = String(oauthError).replace(/\+/g, " ");
    try { reason = decodeURIComponent(reason); } catch (_) {}
    if (/unable to exchange|invalid_client|exchange external code/i.test(reason))
      showAuthMessage("رفض Google إكمال الدخول لأن سر العميل (Client Secret) في Supabase غير مطابق لسر Google. انسخه من جديد من Google Cloud ← Clients والصقه في Supabase ← Authentication ← Providers ← Google ثم احفظ، أو سجّل بالبريد الآن.");
    else if (/access_denied|cancel/i.test(reason))
      showAuthMessage("أُلغي الدخول بـGoogle أو رُفضت الموافقة. حاول من جديد واختر حسابك واضغط متابعة.");
    else if (/already.*exists|identity/i.test(reason))
      showAuthMessage("هذا البريد مسجل مسبقاً بطريقة أخرى. سجّل الدخول بالبريد وكلمة المرور.");
    else
      showAuthMessage("تعذّر إكمال الدخول بـGoogle: " + reason);
    try { window.history.replaceState(null, "", window.location.origin + "/"); } catch (_) {}
  }

  // حماية إضافية مجانية: كلمة مرور جديدة أقوى + تهدئة محاولات الدخول الفاشلة على الجهاز
  function validateNewPassword(pw) {
    if (!pw || pw.length < 8) throw new Error("كلمة المرور يجب أن تكون 8 أحرف على الأقل");
    if (!/[A-Za-z\u0600-\u06FF]/.test(pw) || !/[0-9]/.test(pw)) throw new Error("كلمة المرور يجب أن تجمع حرفاً ورقماً على الأقل");
    if (/^(password|12345678|qwerty123|abcd1234|11111111|00000000)$/i.test(pw)) throw new Error("كلمة المرور شائعة جداً، اختر غيرها");
  }
  function loginGuard() {
    try { return JSON.parse(localStorage.getItem("chatpro-login-guard") || "{}"); } catch (_) { return {}; }
  }
  function loginGuardWait() {
    var g = loginGuard(), wait = Math.ceil(((g.until || 0) - Date.now()) / 1000);
    if (wait > 0) throw new Error("محاولات كثيرة، انتظر " + wait + " ثانية ثم حاول من جديد");
  }
  function loginGuardFail() {
    var g = loginGuard(); g.fails = (g.fails || 0) + 1;
    if (g.fails >= 5) g.until = Date.now() + Math.min(60, 5 * Math.pow(2, g.fails - 5)) * 1000;
    try { localStorage.setItem("chatpro-login-guard", JSON.stringify(g)); } catch (_) {}
  }
  function loginGuardClear() { try { localStorage.removeItem("chatpro-login-guard"); } catch (_) {} }

  const loginForm = $("#loginForm");
  if (loginForm) {
    loginForm.onsubmit = async function (e) {
      e.preventDefault();
      showAuthMessage("");
      const done = setBtnLoading($("#loginBtn"), "جارٍ تسجيل الدخول… ⏳");
      const email = $("#emailInput").value.trim();
      const password = $("#passwordInput").value;

      try {
        loginGuardWait();
        const res = await withAuthTimeout(sb.auth.signInWithPassword({ email, password }));
        if (res.error) { loginGuardFail(); throw res.error; }
        loginGuardClear();
        state.user = res.data.user;
        const ok = await loadProfile();
        if (!ok) { showAuthMessage("تم الدخول لكن تعذر تحميل ملفك. أعد تحميل الصفحة وحاول من جديد."); return; }
        await enterApp();
        registerDevice();
      } catch (err) {
        showAuthMessage("فشل تسجيل الدخول: " + authErrorAr(err));
      } finally {
        done();
      }
    };
  }

  const signupForm = $("#signupForm");
  if (signupForm) {
    signupForm.onsubmit = async function (e) {
      e.preventDefault();
      showAuthMessage("");
      const done = setBtnLoading($("#signupBtn"), "جارٍ إنشاء الحساب… ⏳");

      const displayName = $("#signupName").value.trim();
      const email = $("#signupEmail").value.trim();
      const password = $("#signupPassword").value;
      const confirm = $("#signupConfirm").value;

      try {
        validateNewPassword(password);
        if (password !== confirm) throw new Error("كلمتا المرور غير متطابقتين");

        const res = await withAuthTimeout(sb.auth.signUp({
          email, password,
          options: { data: { display_name: displayName } }
        }));
        if (res.error) throw res.error;

        let session = res.data.session, user = res.data.user;
        if (user && Array.isArray(user.identities) && user.identities.length === 0) {
          throw new Error("User already registered");
        }

        if (!session) {
          const loginRes = await withAuthTimeout(sb.auth.signInWithPassword({ email, password }));
          if (loginRes.error) throw new Error("تم إنشاء الحساب، لكن الدخول التلقائي فشل: " + loginRes.error.message);
          session = loginRes.data.session;
          user = loginRes.data.user;
        }

        if (!session || !user) throw new Error("لم يتم إنشاء جلسة دخول. تأكد من إيقاف Confirm email في Supabase.");

        state.user = user;
        const ok = await loadProfile();
        if (!ok) { showAuthMessage("تم إنشاء الحساب لكن تعذر تحميل ملفك. أعد تحميل الصفحة وسجل الدخول."); return; }

        toast("تم إنشاء الحساب والدخول بنجاح 🎉");
        await enterApp();
        registerDevice();
      } catch (err) {
        showAuthMessage("فشل إنشاء الحساب: " + authErrorAr(err));
      } finally {
        done();
      }
    };
  }

  const forgotForm = $("#forgotForm");
  if (forgotForm) {
    forgotForm.onsubmit = async function (e) {
      e.preventDefault();
      showAuthMessage("");
      const done = setBtnLoading($("#forgotBtn"), "جارٍ الإرسال… ⏳");
      const email = $("#forgotEmail").value.trim();

      try {
        var lastReset = 0;
        try { lastReset = Number(localStorage.getItem("chatpro-reset-at") || 0); } catch (_) {}
        if (Date.now() - lastReset < 60000) throw new Error("انتظر دقيقة قبل طلب رابط جديد");
        try { localStorage.setItem("chatpro-reset-at", String(Date.now())); } catch (_) {}
        const res = await withAuthTimeout(sb.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + window.location.pathname }));
        if (res.error) throw res.error;
        showAuthMessage("إذا كان البريد مسجلاً، ستصلك رسالة لإعادة تعيين كلمة المرور.", true);
      } catch (err) {
        showAuthMessage("خطأ: " + authErrorAr(err));
      } finally {
        done();
      }
    };
  }

  const resetForm = $("#resetForm");
  if (resetForm) {
    resetForm.onsubmit = async function (e) {
      e.preventDefault();
      showAuthMessage("");
      const done = setBtnLoading($("#resetBtn"), "جارٍ الحفظ… ⏳");
      const password = $("#resetPassword").value;
      const confirm = $("#resetConfirm").value;

      try {
        validateNewPassword(password);
        if (password !== confirm) throw new Error("كلمتا المرور غير متطابقتين");

        const res = await withAuthTimeout(sb.auth.updateUser({ password }));
        if (res.error) throw res.error;

        state.recoveryMode = false;
        resetForm.reset();
        // تنظيف رابط الاستعادة من شريط العنوان
        try { window.history.replaceState(null, "", window.location.origin + window.location.pathname); } catch (_) {}
        await sb.auth.signOut();
        showAuthPanel("login");
        showAuthMessage("تم تغيير كلمة المرور بنجاح ✅ سجّل الدخول بكلمة المرور الجديدة.", true);
      } catch (err) {
        showAuthMessage("فشل تغيير كلمة المرور: " + (err.message || err) + " — قد يكون رابط الاستعادة منتهياً، اطلب رابطاً جديداً من «نسيت كلمة المرور؟»");
      } finally {
        done();
      }
    };
  }

  // ==========================================================================
  // 14) كشف دالة التنقل للأزرار العائمة (back-button.js)
  // ==========================================================================
  window.__appSwitchView = switchView;
  window.__appOpenSection = function (id) { openSection({ id: id }); };
  window.__appOpenChat = function (convId) {
    if (window.ChatPro && window.ChatPro.openById) window.ChatPro.openById(convId);
    openSection({ id: "chat" });
  };
  window.addEventListener("app:navigate-home", function () {
    switchView("home");
  });

  window.__AUTH_BOUND__ = true;

  // ==========================================================================
  // 15) مراقبة حالة الدخول وبدء التشغيل
  // ==========================================================================
  sb.auth.onAuthStateChange(function (event, session) {
    if (event === "PASSWORD_RECOVERY" || (state.recoveryMode && session && session.user)) {
      state.recoveryMode = true;
      if (session && session.user) state.user = session.user;
      setTimeout(function () { showAuth(); }, 0);
      return;
    }
    if (session && session.user) {
      const alreadyIn = state.enteredUserId === session.user.id && !$("#appView").classList.contains("hidden");
      state.user = session.user;
      if (alreadyIn) return; // TOKEN_REFRESHED/عودة للتطبيق: ابقَ في مكانك
      setTimeout(async function () {
        const ok = await loadProfile();
        if (!ok) return;
        await enterApp();
        registerDevice();
      }, 0);
    } else {
      state.enteredUserId = null;
      state.user = null;
      state.profile = null;
      state.permissions = [];
      setTimeout(function () { showAuth(); }, 0);
    }
  });

  // دخول احتياطي بغير إنترنت: من جلسة Supabase المحفوظة على الجهاز نفسه.
  // يفتح الواجهة وقسم «دراستي» فقط عملياً؛ أي بيانات حية تظل تحتاج النت والجلسة الصالحة.
  async function tryOfflineEnter() {
    if (navigator.onLine) return false;
    try {
      let storedUser = null;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.indexOf("sb-") === 0 && k.indexOf("-auth-token") > 0) {
          const v = JSON.parse(localStorage.getItem(k) || "null");
          const u = v && (v.user || (v.currentSession && v.currentSession.user));
          if (u && u.id) { storedUser = u; break; }
        }
      }
      if (!storedUser) return false;
      state.user = storedUser;
      const ok = await loadProfile();
      if (!ok) return false;
      await enterApp();
      if (state.currentView === "home" && !navRead().section) {
        const studySec = state.sections.find(function (x) { return x.id === "study"; });
        if (studySec) openSection(studySec);
      }
      return true;
    } catch (_) { return false; }
  }

  // أسماء الأقسام والنصوص من الإدارة تصل للمستخدم وهو داخل الموقع دون إعادة فتح
  let dynRefreshTimer = null;
  function refreshDynamicLive() {
    clearTimeout(dynRefreshTimer);
    dynRefreshTimer = setTimeout(async function () {
      const before = JSON.stringify([state.strings, state.sections, state.settings]);
      await loadDynamicData();
      if (JSON.stringify([state.strings, state.sections, state.settings]) === before) return;
      applyTokens(); applyStrings();
      if (state.currentView === "home" && state.user) renderHome();
    }, 400);
  }
  try {
    sb.channel("dynamic-names-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "ui_strings" }, refreshDynamicLive)
      .on("postgres_changes", { event: "*", schema: "public", table: "sections" }, refreshDynamicLive)
      .on("postgres_changes", { event: "*", schema: "public", table: "app_settings" }, refreshDynamicLive)
      .subscribe();
  } catch (_) {}
  setInterval(function () { if (!document.hidden && state.user) refreshDynamicLive(); }, 300000);
  let lastDynVisibility=0;
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && state.user && Date.now()-lastDynVisibility>120000) {
      lastDynVisibility=Date.now(); refreshDynamicLive();
    }
  });

  (async function boot() {
    const dynPromise = loadDynamicData();
    if (recoveryError && !state.recoveryMode) {
      showAuth();
      showAuthPanel("forgot");
      showAuthMessage("رابط الاستعادة غير صالح أو منتهي الصلاحية. أدخل بريدك لطلب رابط جديد.");
      return;
    }
    try {
      const res = await sb.auth.getSession();
      const sess = res && res.data ? res.data.session : null;
      if (state.recoveryMode) {
        if (sess && sess.user) state.user = sess.user;
        showAuth();
      } else if (sess && sess.user) {
        state.user = sess.user;
        const ok = await loadProfile();
        if (!state.sections.length) await Promise.race([dynPromise,new Promise(function(r){setTimeout(r,2500);})]);
        if (ok) { await enterApp(); registerDevice(); prefetchStudy(); }
      } else if (await tryOfflineEnter()) {
        // دخل بغير نت من الجلسة المحفوظة
      } else {
        await Promise.race([dynPromise,new Promise(function(r){setTimeout(r,2500);})]);
        showAuth();
      }
    } catch (_) {
      if (!(await tryOfflineEnter())) showAuth();
    }
  })();
})();
