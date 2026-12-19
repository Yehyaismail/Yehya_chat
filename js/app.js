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
    el._timer = setTimeout(() => el.classList.add("hidden"), 2600);
  }

  function showAuthMessage(msg, isSuccess) {
    const el = $("#authError");
    if (!el) return;
    if (!msg) { el.classList.add("hidden"); return; }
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
    Object.entries(state.tokens).forEach(([name, value]) => {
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
    $$("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (state.strings[key]) el.textContent = state.strings[key];
    });
    $$("[data-i18n-placeholder]").forEach((el) => {
      const key = el.getAttribute("data-i18n-placeholder");
      if (state.strings[key]) el.setAttribute("placeholder", state.strings[key]);
    });
  }

  async function loadDynamicData() {
    try {
      const [settingsRes, stringsRes, tokensRes, sectionsRes] = await Promise.all([
        sb.from("app_settings").select("key,value"),
        sb.from("ui_strings").select("key,value").eq("locale", cfg.app.defaultLocale),
        sb.from("theme_tokens").select("token_name,value"),
        sb.from("sections").select("*").order("sort_order", { ascending: true })
      ]);
      state.settings = {};
      (settingsRes.data || []).forEach((r) => { state.settings[r.key] = r.value; });
      state.strings = {};
      (stringsRes.data || []).forEach((r) => { state.strings[r.key] = r.value; });
      state.tokens = {};
      (tokensRes.data || []).forEach((r) => { state.tokens[r.token_name] = r.value; });
      state.sections = sectionsRes.data || [];
      applyTokens();
      applyStrings();
    } catch (e) {
      console.error("loadDynamicData", e);
    }
  }

  async function loadProfile() {
    if (!state.user) return;
    try {
      let { data } = await sb.from("profiles").select("*").eq("id", state.user.id).maybeSingle();
      if (!data) {
        const metaName = (state.user.user_metadata && state.user.user_metadata.display_name) || (state.user.email || "U").split("@")[0];
        const inserted = await sb.from("profiles").insert({ id: state.user.id, display_name: metaName, role: "member" }).select().maybeSingle();
        data = inserted.data || { id: state.user.id, display_name: metaName, role: "member" };
      }
      state.profile = data;

      // تحميل صلاحيات المستخدم الحالي
      try {
        const permRes = await sb.rpc("get_my_permissions");
        state.permissions = Array.isArray(permRes.data) ? permRes.data : [];
      } catch (_) {
        state.permissions = [];
      }
      if (data.role === "admin" && state.permissions.length === 0) {
        // للمدير: نعتبر كل الصلاحيات متاحة في الواجهة حتى لو لم تُحمّل
        state.permissions = ["*"];
      }

      const initial = (data.display_name || state.user.email || "U")[0].toUpperCase();
      if ($("#avatarCircle")) $("#avatarCircle").textContent = initial;
      if ($("#drawerAvatar")) $("#drawerAvatar").textContent = initial;
      if ($("#drawerUsername")) $("#drawerUsername").textContent = data.display_name || state.user.email;
      if ($("#drawerRole")) $("#drawerRole").textContent = data.role === "admin" ? "مدير النظام" : "عضو";

      const isAdmin = data.role === "admin";
      $$(".admin-only").forEach((el) => el.classList.toggle("hidden", !isAdmin));
    } catch (e) {
      console.error("loadProfile", e);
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
    return { sb, state, toast, switchView, loadDynamicData, applyTokens, applyStrings, can };
  }

  function renderHome() {
    const branding = state.settings.branding || {};
    const enabledSections = state.sections.filter((s) => s.is_enabled && s.is_visible);
    $("#mainContent").innerHTML = `
      <div class="hero-card">
        <h2>${branding.world_name || "Our World"}</h2>
        <p>${branding.tagline || ""}</p>
      </div>
      <div class="grid-cards" id="sectionsGrid"></div>
    `;
    const grid = $("#sectionsGrid");
    enabledSections.forEach((sec) => {
      const card = document.createElement("div");
      card.className = "sec-card";
      card.innerHTML = `
        <div class="sec-icon">${sec.icon || "📌"}</div>
        <div class="sec-title">${sectionTitle(sec)}</div>
        <div class="sec-meta">اضغط للدخول</div>
      `;
      card.addEventListener("click", () => openSection(sec));
      grid.appendChild(card);
    });
  }

  async function openSection(sec) {
    if (sec.id === "admin") { switchView("admin"); return; }
    if (sec.id === "chat" && window.ChatPro) { window.ChatPro.render($("#mainContent"), getCtx()); return; }
    if (sec.id === "memories" && window.MemoriesPro) { window.MemoriesPro.render($("#mainContent"), getCtx()); return; }

    const tableMap = {
      calendar: "calendar_events",
      story: "story_chapters",
      special_dates: "special_dates",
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
    if (back) back.onclick = () => switchView("home");
  }

  function switchView(view) {
    closeDrawer();
    state.currentView = view;
    const mainEl = $("#mainContent");
    const appEl = $("#appView");
    if (mainEl) mainEl.classList.remove("chat-active");
    if (appEl) appEl.classList.remove("chat-active");
    if (window.ChatPro && window.ChatPro.cleanup) window.ChatPro.cleanup();
    if (window.MemoriesPro && window.MemoriesPro.cleanup) window.MemoriesPro.cleanup();

    $$(".drawer-item").forEach((b) => b.classList.toggle("active", b.getAttribute("data-nav") === view));

    if (view === "home") renderHome();
    if (view === "media" && window.MediaPro) window.MediaPro.render($("#mainContent"), getCtx());
    if (view === "admin" && window.AdminPro) window.AdminPro.render($("#mainContent"), getCtx());
    if (view === "logout") sb.auth.signOut();
  }

  async function enterApp() {
    if (state.entering) return;
    state.entering = true;
    $("#authView").classList.add("hidden");
    $("#appView").classList.remove("hidden");
    switchView("home");
    setTimeout(() => { state.entering = false; }, 500);
  }

  function showAuth() {
    closeDrawer();
    $("#appView").classList.add("hidden");
    $("#authView").classList.remove("hidden");
    showAuthPanel("login");
  }

  const openBtn = $("#openDrawerBtn");
  if (openBtn) openBtn.onclick = openDrawer;
  const closeBtn = $("#closeDrawerBtn");
  if (closeBtn) closeBtn.onclick = closeDrawer;
  const overlay = $("#drawerOverlay");
  if (overlay) overlay.onclick = closeDrawer;

  $$(".drawer-item").forEach((b) => { b.onclick = () => switchView(b.getAttribute("data-nav")); });

  const togglePass = $("#togglePass");
  if (togglePass) {
    togglePass.onclick = () => {
      const inp = $("#passwordInput");
      if (inp) inp.type = inp.type === "password" ? "text" : "password";
    };
  }

  const loginForm = $("#loginForm");
  if (loginForm) {
    loginForm.onsubmit = async (e) => {
      e.preventDefault();
      showAuthMessage("");
      const btn = $("#loginBtn");
      btn.disabled = true;
      const email = $("#emailInput").value.trim();
      const password = $("#passwordInput").value;
      try {
        const { data, error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
        state.user = data.user;
        await loadProfile();
        await enterApp();
      } catch (err) {
        showAuthMessage("فشل تسجيل الدخول: " + (err.message || err));
      } finally {
        btn.disabled = false;
      }
    };
  }

  const signupForm = $("#signupForm");
  if (signupForm) {
    signupForm.onsubmit = async (e) => {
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
        const { data, error } = await sb.auth.signUp({ email, password, options: { data: { display_name: displayName } } });
        if (error) throw error;
        let session = data.session, user = data.user;
        if (!session) {
          const loginRes = await sb.auth.signInWithPassword({ email, password });
          if (loginRes.error) throw new Error("تم إنشاء الحساب، لكن الدخول التلقائي فشل: " + loginRes.error.message);
          session = loginRes.data.session; user = loginRes.data.user;
        }
        if (!session || !user) throw new Error("لم يتم إنشاء جلسة دخول.");
        state.user = user;
        await loadProfile();
        toast("تم إنشاء الحساب والدخول بنجاح 🎉");
        await enterApp();
      } catch (err) {
        showAuthMessage("فشل إنشاء الحساب: " + (err.message || err));
      } finally {
        btn.disabled = false;
      }
    };
  }

  const forgotForm = $("#forgotForm");
  if (forgotForm) {
    forgotForm.onsubmit = async (e) => {
      e.preventDefault();
      const btn = $("#forgotBtn");
      btn.disabled = true;
      const email = $("#forgotEmail").value.trim();
      try {
        const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: window.location.href });
        if (error) throw error;
        showAuthMessage("إذا كان البريد مسجلاً، ستصلك رسالة لإعادة تعيين كلمة المرور.", true);
      } catch (err) {
        showAuthMessage("خطأ: " + (err.message || err));
      } finally {
        btn.disabled = false;
      }
    };
  }

  window.__AUTH_BOUND__ = true;

  sb.auth.onAuthStateChange((_event, session) => {
    if (session && session.user) {
      state.user = session.user;
      setTimeout(async () => { await loadProfile(); await enterApp(); }, 0);
    } else {
      state.user = null; state.profile = null; state.permissions = [];
      setTimeout(() => showAuth(), 0);
    }
  });

  (async function boot() {
    await loadDynamicData();
    try {
      const { data } = await sb.auth.getSession();
      if (data && data.session && data.session.user) {
        state.user = data.session.user;
        await loadProfile();
        await enterApp();
      } else {
        showAuth();
      }
    } catch (_) {
      showAuth();
    }
  })();
})();
