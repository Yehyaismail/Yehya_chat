(function () {
  "use strict";

  window.__AUTH_BOUND__ = false;
  if (!window.APP_CONFIG || !window.supabase) return;

  const cfg = window.APP_CONFIG;
  const sb = window.supabase.createClient(cfg.supabase.url, cfg.supabase.key);

  const state = {
    user: null,
    profile: null,
    permissions: [],
    settings: {},
    strings: {},
    tokens: {},
    sections: [],
    currentView: "home",
    adminTab: "strings",
    entering: false
  };

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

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
      el.classList.add("hidden");
      return;
    }
    el.textContent = msg;
    el.classList.remove("hidden");
    el.style.background = isSuccess ? "#d1fae5" : "#fee2e2";
    el.style.color = isSuccess ? "#065f46" : "#991b1b";
  }

  function showAuthPanel(name) {
    showAuthMessage("");
    const l = $("#loginPanel"), s = $("#signupPanel"), f = $("#forgotPanel");
    if (l) l.classList.toggle("hidden", name !== "login");
    if (s) s.classList.toggle("hidden", name !== "signup");
    if (f) f.classList.toggle("hidden", name !== "forgot");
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

  function tokenToCssVar(name) {
    return "--" + name.replace(/[._]/g, "-");
  }

  function applyTokens() {
    const root = document.documentElement;
    Object.entries(state.tokens).forEach(function (entry) {
      const name = entry[0], value = entry[1];
      if (value) root.style.setProperty(tokenToCssVar(name), value);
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

  async function loadDynamicData() {
    try {
      const results = await Promise.all([
        sb.from("app_settings").select("key,value"),
        sb.from("ui_strings").select("key,value").eq("locale", cfg.app.defaultLocale),
        sb.from("theme_tokens").select("token_name,value"),
        sb.from("sections").select("*").order("sort_order", { ascending: true })
      ]);
      const settingsRes = results[0], stringsRes = results[1], tokensRes = results[2], sectionsRes = results[3];

      state.settings = {};
      (settingsRes.data || []).forEach(function (r) { state.settings[r.key] = r.value; });

      state.strings = {};
      (stringsRes.data || []).forEach(function (r) { state.strings[r.key] = r.value; });

      state.tokens = {};
      (tokensRes.data || []).forEach(function (r) { state.tokens[r.token_name] = r.value; });

      state.sections = sectionsRes.data || [];

      applyTokens();
      applyStrings();
    } catch (e) {
      console.error("loadDynamicData", e);
    }
  }

  async function registerDevice() {
    if (!state.user) return;
    try {
      await sb.from("profiles").update({ last_seen_at: new Date().toISOString() }).eq("id", state.user.id);

      let ip = null;
      try {
        const r = await fetch("https://api.ipify.org?format=json");
        if (r.ok) {
          const j = await r.json();
          ip = j.ip || null;
        }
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
        p_ip: ip,
        p_device_type: device,
        p_browser: browser,
        p_os: os,
        p_user_agent: ua
      });
    } catch (e) {
      console.warn("registerDevice failed", e);
    }
  }

  async function loadProfile() {
    if (!state.user) return false;
    try {
      let res = await sb.from("profiles").select("*").eq("id", state.user.id).maybeSingle();
      let data = res.data;

      if (!data) {
        const metaName = (state.user.user_metadata && state.user.user_metadata.display_name) || (state.user.email || "U").split("@")[0];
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

      try {
        const permRes = await sb.rpc("get_my_permissions");
        state.permissions = Array.isArray(permRes.data) ? permRes.data : [];
      } catch (_) {
        state.permissions = [];
      }

      if (data.role === "admin" && state.permissions.length === 0) {
        state.permissions = ["*"];
      }

      const initial = (data.display_name || state.user.email || "U")[0].toUpperCase();
      if ($("#avatarCircle")) $("#avatarCircle").textContent = initial;
      if ($("#drawerAvatar")) $("#drawerAvatar").textContent = initial;
      if ($("#drawerUsername")) $("#drawerUsername").textContent = data.display_name || state.user.email;
      if ($("#drawerRole")) $("#drawerRole").textContent = data.role === "admin" ? "مدير النظام" : "عضو";

      const isAdmin = data.role === "admin";
      $$(".admin-only").forEach(function (el) {
        el.classList.toggle("hidden", !isAdmin);
      });

      return true;
    } catch (e) {
      console.error("loadProfile", e);
      return false;
    }
  }

  function sectionTitle(sec) {
    return state.strings[sec.title_key] || sec.id;
  }

  function can(perm) {
    if (state.profile && state.profile.role === "admin") return true;
    return (state.permissions || []).includes(perm) || (state.permissions || []).includes("*");
  }

  function getCtx() {
    return {
      sb: sb,
      state: state,
      toast: toast,
      switchView: switchView,
      loadDynamicData: loadDynamicData,
      applyTokens: applyTokens,
      applyStrings: applyStrings,
      can: can
    };
  }

  function cleanupModules() {
    const mainEl = $("#mainContent");
    const appEl = $("#appView");
    if (mainEl) mainEl.classList.remove("chat-active");
    if (appEl) appEl.classList.remove("chat-active");

    if (window.ChatPro && window.ChatPro.cleanup) window.ChatPro.cleanup();
    if (window.MemoriesPro && window.MemoriesPro.cleanup) window.MemoriesPro.cleanup();
    if (window.CalendarPro && window.CalendarPro.cleanup) window.CalendarPro.cleanup();
    if (window.SpecialDatesPro && window.SpecialDatesPro.cleanup) window.SpecialDatesPro.cleanup();
    if (window.AdminStatsPro && window.AdminStatsPro.cleanup) window.AdminStatsPro.cleanup();
  }

  function renderHome() {
    cleanupModules();
    const branding = state.settings.branding || {};
    const enabledSections = state.sections.filter(function (s) { return s.is_enabled && s.is_visible; });

    $("#mainContent").innerHTML = `
      <div class="hero-card">
        <h2>${branding.world_name || "Our World"}</h2>
        <p>${branding.tagline || ""}</p>
      </div>
      <div class="grid-cards" id="sectionsGrid"></div>
    `;

    const grid = $("#sectionsGrid");
    enabledSections.forEach(function (sec) {
      const card = document.createElement("div");
      card.className = "sec-card";
      card.innerHTML = `
        <div class="sec-icon">${sec.icon || "📌"}</div>
        <div class="sec-title">${sectionTitle(sec)}</div>
        <div class="sec-meta">اضغط للدخول</div>
      `;
      card.addEventListener("click", function () { openSection(sec); });
      grid.appendChild(card);
    });
  }

  async function openSection(sec) {
    cleanupModules();

    if (sec.id === "admin") {
      switchView("admin");
      return;
    }

    if (sec.id === "chat" && window.ChatPro) {
      window.ChatPro.render($("#mainContent"), getCtx());
      return;
    }

    if (sec.id === "memories" && window.MemoriesPro) {
      window.MemoriesPro.render($("#mainContent"), getCtx());
      return;
    }

    if (sec.id === "calendar" && window.CalendarPro) {
      window.CalendarPro.render($("#mainContent"), getCtx());
      return;
    }

    if (sec.id === "special_dates" && window.SpecialDatesPro) {
      window.SpecialDatesPro.render($("#mainContent"), getCtx());
      return;
    }

    const tableMap = {
      story: "story_chapters",
      time_capsule: "time_capsules",
      surprise: "surprises",
      future: "future_goals",
      daily: "daily_messages",
      shared: "shared_notes"
    };
    const table = tableMap[sec.id];
    let rows = [];
    if (table) {
      const res = await sb.from(table).select("*").limit(20);
      if (!res.error && res.data) rows = res.data;
    }

    $("#mainContent").innerHTML = `
      <button class="btn-secondary" id="backHomeBtn">← رجوع</button>
      <div class="panel" style="margin-top:12px;">
        <h3>${sec.icon || ""} ${sectionTitle(sec)}</h3>
        <p style="font-size:13px;color:var(--color-text-muted);margin-bottom:10px;">
          متصل بقاعدة البيانات (${rows.length} عنصر).
        </p>
        <pre style="font-size:12px;overflow:auto;max-height:260px;background:var(--color-surface-muted);padding:10px;border-radius:8px;">${JSON.stringify(rows, null, 2)}</pre>
      </div>
    `;

    const back = $("#backHomeBtn");
    if (back) back.onclick = function () { switchView("home"); };
  }

  function switchView(view) {
    closeDrawer();
    state.currentView = view;
    cleanupModules();

    $$(".drawer-item").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-nav") === view);
    });

    if (view === "home") renderHome();
    if (view === "media" && window.MediaPro) window.MediaPro.render($("#mainContent"), getCtx());
    if (view === "stats" && window.AdminStatsPro) window.AdminStatsPro.render($("#mainContent"), getCtx());
    if (view === "admin" && window.AdminPro) window.AdminPro.render($("#mainContent"), getCtx());
    if (view === "logout") sb.auth.signOut();
  }

  async function enterApp() {
    if (state.entering) return;
    state.entering = true;
    $("#authView").classList.add("hidden");
    $("#appView").classList.remove("hidden");
    switchView("home");
    setTimeout(function () { state.entering = false; }, 500);
  }

  function showAuth() {
    closeDrawer();
    cleanupModules();
    $("#appView").classList.add("hidden");
    $("#authView").classList.remove("hidden");
    showAuthPanel("login");
  }

  // Drawer events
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

  const loginForm = $("#loginForm");
  if (loginForm) {
    loginForm.onsubmit = async function (e) {
      e.preventDefault();
      showAuthMessage("");
      const btn = $("#loginBtn");
      btn.disabled = true;
      const email = $("#emailInput").value.trim();
      const password = $("#passwordInput").value;

      try {
        const res = await sb.auth.signInWithPassword({ email: email, password: password });
        if (res.error) throw res.error;
        state.user = res.data.user;
        const ok = await loadProfile();
        if (!ok) return;
        await enterApp();
        registerDevice();
      } catch (err) {
        showAuthMessage("فشل تسجيل الدخول: " + (err.message || err));
      } finally {
        btn.disabled = false;
      }
    };
  }

  const signupForm = $("#signupForm");
  if (signupForm) {
    signupForm.onsubmit = async function (e) {
      e.preventDefault();
      showAuthMessage("");
      const btn = $("#signupBtn");
      btn.disabled = true;

      const displayName = $("#signupName").value.trim();
      const email = $("#signupEmail").value.trim();
      const password = $("#signupPassword").value;
      const confirm = $("#signupConfirm").value;

      try {
        if (password.length < 6) throw new Error("كلمة المرور يجب أن تكون 6 أحرف على الأقل");
        if (password !== confirm) throw new Error("كلمتا المرور غير متطابقتين");

        const res = await sb.auth.signUp({
          email: email,
          password: password,
          options: { data: { display_name: displayName } }
        });
        if (res.error) throw res.error;

        let session = res.data.session;
        let user = res.data.user;

        if (!session) {
          const loginRes = await sb.auth.signInWithPassword({ email: email, password: password });
          if (loginRes.error) {
            throw new Error("تم إنشاء الحساب، لكن الدخول التلقائي فشل: " + loginRes.error.message);
          }
          session = loginRes.data.session;
          user = loginRes.data.user;
        }

        if (!session || !user) {
          throw new Error("لم يتم إنشاء جلسة دخول. تأكد من إيقاف Confirm email في Supabase.");
        }

        state.user = user;
        const ok = await loadProfile();
        if (!ok) return;

        toast("تم إنشاء الحساب والدخول بنجاح 🎉");
        await enterApp();
        registerDevice();
      } catch (err) {
        showAuthMessage("فشل إنشاء الحساب: " + (err.message || err));
      } finally {
        btn.disabled = false;
      }
    };
  }

  const forgotForm = $("#forgotForm");
  if (forgotForm) {
    forgotForm.onsubmit = async function (e) {
      e.preventDefault();
      showAuthMessage("");
      const btn = $("#forgotBtn");
      btn.disabled = true;
      const email = $("#forgotEmail").value.trim();

      try {
        const res = await sb.auth.resetPasswordForEmail(email, { redirectTo: window.location.href });
        if (res.error) throw res.error;
        showAuthMessage("إذا كان البريد مسجلاً، ستصلك رسالة لإعادة تعيين كلمة المرور.", true);
      } catch (err) {
        showAuthMessage("خطأ: " + (err.message || err));
      } finally {
        btn.disabled = false;
      }
    };
  }

  window.__AUTH_BOUND__ = true;

  sb.auth.onAuthStateChange(function (_event, session) {
    if (session && session.user) {
      state.user = session.user;
      setTimeout(async function () {
        const ok = await loadProfile();
        if (!ok) return;
        await enterApp();
        registerDevice();
      }, 0);
    } else {
      state.user = null;
      state.profile = null;
      state.permissions = [];
      setTimeout(function () { showAuth(); }, 0);
    }
  });

  (async function boot() {
    await loadDynamicData();
    try {
      const res = await sb.auth.getSession();
      const sess = res && res.data ? res.data.session : null;
      if (sess && sess.user) {
        state.user = sess.user;
        const ok = await loadProfile();
        if (ok) {
          await enterApp();
          registerDevice();
        }
      } else {
        showAuth();
      }
    } catch (_) {
      showAuth();
    }
  })();
})();
