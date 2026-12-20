// ============================================================================
// ملف app.js الرئيسي — ChatPro / Our World
// يحتوي على: تهيئة Supabase، الحالة العامة، تحميل البيانات الديناميكية،
// تسجيل الأجهزة، الصلاحيات، التنقل بين الأقسام، والمصادقة (دخول/تسجيل/خروج).
// ============================================================================

(function () {
  "use strict";

  // منع ربط الأحداث مرتين
  window.__AUTH_BOUND__ = false;
  if (!window.APP_CONFIG || !window.supabase) return;

  // ==========================================================================
  // 1) التهيئة والحالة العامة (STATE)
  // ==========================================================================
  const cfg = window.APP_CONFIG;
  const sb = window.supabase.createClient(cfg.supabase.url, cfg.supabase.key);

  const state = {
    user: null,          // مستخدم Supabase الحالي
    profile: null,       // صف البروفايل (الاسم، الدور، الحظر...)
    permissions: [],     // الصلاحيات القادمة من get_my_permissions()
    settings: {},        // جدول app_settings
    strings: {},         // جدول ui_strings (النصوص)
    tokens: {},          // جدول theme_tokens (الألوان/الثيم)
    sections: [],        // جدول sections (الأقسام)
    currentView: "home",
    adminTab: "strings",
    entering: false
  };

  // أدوات اختيار العناصر
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  // ==========================================================================
  // 2) أدوات واجهة المستخدم (إشعارات، رسائل، القائمة الجانبية)
  // ==========================================================================

  // إشعار سريع أسفل الشاشة
  function toast(msg) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(el._timer);
    el._timer = setTimeout(function () {
      el.classList.add("hidden");
    }, 2600);
  }

  // رسالة الخطأ/النجاح في شاشة الدخول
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

  // التبديل بين شاشات: تسجيل الدخول / إنشاء حساب / نسيت كلمة المرور
  function showAuthPanel(name) {
    showAuthMessage("");
    const l = $("#loginPanel");
    const s = $("#signupPanel");
    const f = $("#forgotPanel");
    if (l) l.classList.toggle("hidden", name !== "login");
    if (s) s.classList.toggle("hidden", name !== "signup");
    if (f) f.classList.toggle("hidden", name !== "forgot");
  }

  // فتح القائمة الجانبية
  function openDrawer() {
    const d = $("#sideDrawer");
    const o = $("#drawerOverlay");
    if (d) {
      d.classList.add("open");
      d.setAttribute("aria-hidden", "false");
    }
    if (o) o.classList.remove("hidden");
  }

  // إغلاق القائمة الجانبية
  function closeDrawer() {
    const d = $("#sideDrawer");
    const o = $("#drawerOverlay");
    if (d) {
      d.classList.remove("open");
      d.setAttribute("aria-hidden", "true");
    }
    if (o) o.classList.add("hidden");
  }

  // ==========================================================================
  // 3) الثيم والنصوص الديناميكية (theme_tokens / ui_strings)
  // ==========================================================================

  function tokenToCssVar(name) {
    // مثال: color.brand_primary -> --color-brand-primary
    return "--" + name.replace(/[._]/g, "-");
  }

  // تطبيق الألوان والهوية
  function applyTokens() {
    const root = document.documentElement;
    Object.entries(state.tokens).forEach(function (entry) {
      const name = entry[0];
      const value = entry[1];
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

  // تطبيق النصوص (data-i18n)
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
  // 4) تحميل البيانات الديناميكية من Supabase
  // ==========================================================================
  async function loadDynamicData() {
    try {
      const results = await Promise.all([
        sb.from("app_settings").select("key,value"),
        sb.from("ui_strings").select("key,value").eq("locale", cfg.app.defaultLocale),
        sb.from("theme_tokens").select("token_name,value"),
        sb.from("sections").select("*").order("sort_order", { ascending: true })
      ]);

      const settingsRes = results[0];
      const stringsRes = results[1];
      const tokensRes = results[2];
      const sectionsRes = results[3];

      state.settings = {};
      (settingsRes.data || []).forEach(function (r) {
        state.settings[r.key] = r.value;
      });

      state.strings = {};
      (stringsRes.data || []).forEach(function (r) {
        state.strings[r.key] = r.value;
      });

      state.tokens = {};
      (tokensRes.data || []).forEach(function (r) {
        state.tokens[r.token_name] = r.value;
      });

      state.sections = sectionsRes.data || [];

      applyTokens();
      applyStrings();
    } catch (e) {
      console.error("loadDynamicData", e);
    }
  }

  // ==========================================================================
  // 5) تسجيل جهاز المستخدم و IP (يظهر في الإحصائيات للمدير)
  // ==========================================================================
  async function registerDevice() {
    if (!state.user) return;
    try {
      // تحديث آخر ظهور
      await sb
        .from("profiles")
        .update({ last_seen_at: new Date().toISOString() })
        .eq("id", state.user.id);

      // جلب IP العام
      let ip = null;
      try {
        const r = await fetch("https://api.ipify.org?format=json");
        if (r.ok) {
          const j = await r.json();
          ip = j.ip || null;
        }
      } catch (_) {}

      // تحليل نوع الجهاز والمتصفح والنظام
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

  // ==========================================================================
  // 6) تحميل البروفايل والصلاحيات + فحص الحظر/الحذف
  // ==========================================================================
  async function loadProfile() {
    if (!state.user) return false;
    try {
      let res = await sb.from("profiles").select("*").eq("id", state.user.id).maybeSingle();
      let data = res.data;

      // إذا لم يوجد بروفايل، أنشئه تلقائياً
      if (!data) {
        const metaName =
          (state.user.user_metadata && state.user.user_metadata.display_name) ||
          (state.user.email || "U").split("@")[0];
        const inserted = await sb
          .from("profiles")
          .insert({ id: state.user.id, display_name: metaName, role: "member" })
          .select()
          .maybeSingle();
        data = inserted.data || { id: state.user.id, display_name: metaName, role: "member" };
      }

      // إذا كان محظوراً أو محذوفاً → اخرجه فوراً
      if (data.is_banned || data.is_deleted) {
        try {
          await sb.auth.signOut();
        } catch (_) {}
        state.user = null;
        state.profile = null;
        state.permissions = [];
        showAuth();
        showAuthMessage("تم إيقاف حسابك أو حذفه من قبل الإدارة.");
        return false;
      }

      state.profile = data;

      // جلب الصلاحيات
      try {
        const permRes = await sb.rpc("get_my_permissions");
        state.permissions = Array.isArray(permRes.data) ? permRes.data : [];
      } catch (_) {
        state.permissions = [];
      }

      // المدير يملك كل الصلاحيات
      if (data.role === "admin" && state.permissions.length === 0) {
        state.permissions = ["*"];
      }

      // تحديث بيانات القائمة الجانبية
      const initial = (data.display_name || state.user.email || "U")[0].toUpperCase();
      if ($("#avatarCircle")) $("#avatarCircle").textContent = initial;
      if ($("#drawerAvatar")) $("#drawerAvatar").textContent = initial;
      if ($("#drawerUsername")) $("#drawerUsername").textContent = data.display_name || state.user.email;
      if ($("#drawerRole")) $("#drawerRole").textContent = data.role === "admin" ? "مدير النظام" : "عضو";

      // إظهار/إخفاء الأزرار الخاصة بالمدير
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

  // ==========================================================================
  // 7) أدوات مساعدة عامة (العنوان، الصلاحيات، تمرير السياق للأقسام)
  // ==========================================================================
  function sectionTitle(sec) {
    return state.strings[sec.title_key] || sec.id;
  }

  function can(perm) {
    if (state.profile && state.profile.role === "admin") return true;
    return (state.permissions || []).includes(perm) || (state.permissions || []).includes("*");
  }

  // هذا الكائن يُمرّر لكل الأقسام (chat.js / memories.js ...)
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

  // تنظيف الأقسام قبل الانتقال لقسم آخر (إلغاء Realtime وإغلاق النوافذ)
  function cleanupModules() {
    const mainEl = $("#mainContent");
    const appEl = $("#appView");
    if (mainEl) mainEl.classList.remove("chat-active");
    if (appEl) appEl.classList.remove("chat-active");

    // المحادثات
    if (window.ChatPro && window.ChatPro.cleanup) window.ChatPro.cleanup();
    // الذكريات
    if (window.MemoriesPro && window.MemoriesPro.cleanup) window.MemoriesPro.cleanup();
    // التقويم
    if (window.CalendarPro && window.CalendarPro.cleanup) window.CalendarPro.cleanup();
    // التواريخ الخاصة
    if (window.SpecialDatesPro && window.SpecialDatesPro.cleanup) window.SpecialDatesPro.cleanup();
    // قصتنا
    if (window.StoryPro && window.StoryPro.cleanup) window.StoryPro.cleanup();
    // الإحصائيات
    if (window.AdminStatsPro && window.AdminStatsPro.cleanup) window.AdminStatsPro.cleanup();
  }

  // ==========================================================================
  // 8) الصفحة الرئيسية وعرض بطاقات الأقسام
  // ==========================================================================
  function renderHome() {
    cleanupModules();
    const branding = state.settings.branding || {};
    const enabledSections = state.sections.filter(function (s) {
      return s.is_enabled && s.is_visible;
    });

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
      card.addEventListener("click", function () {
        openSection(sec);
      });
      grid.appendChild(card);
    });
  }

  // ==========================================================================
  // 9) توجيه الأقسام (فتح القسم المناسب عند الضغط على بطاقته)
  //    ↓↓↓ أضف هنا أي قسم جديد مستقبلاً ↓↓↓
  // ==========================================================================
  async function openSection(sec) {
    cleanupModules();

    // قسم لوحة الإدارة
    if (sec.id === "admin") {
      switchView("admin");
      return;
    }

    // قسم المحادثات (ChatPro)
    if (sec.id === "chat" && window.ChatPro) {
      window.ChatPro.render($("#mainContent"), getCtx());
      return;
    }

    // قسم الذكريات (Memories)
    if (sec.id === "memories" && window.MemoriesPro) {
      window.MemoriesPro.render($("#mainContent"), getCtx());
      return;
    }

    // قسم التقويم (Calendar)
    if (sec.id === "calendar" && window.CalendarPro) {
      window.CalendarPro.render($("#mainContent"), getCtx());
      return;
    }

    // قسم التواريخ الخاصة (Special Dates)
    if (sec.id === "special_dates" && window.SpecialDatesPro) {
      window.SpecialDatesPro.render($("#mainContent"), getCtx());
      return;
    }

    // قسم قصتنا (Our Story)
    if (sec.id === "story" && window.StoryPro) {
      window.StoryPro.render($("#mainContent"), getCtx());
      return;
    }

    // الأقسام المتبقية (سيتم استبدالها بواجهات كاملة لاحقاً)
    const tableMap = {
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
    if (back) back.onclick = function () {
      switchView("home");
    };
  }

  // ==========================================================================
  // 10) التبديل بين الصفحات الرئيسية (الرئيسية / الوسائط / الإحصائيات / الإدارة / الخروج)
  // ==========================================================================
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

  // ==========================================================================
  // 11) إظهار/إخفاء التطبيق وشاشة الدخول
  // ==========================================================================
  async function enterApp() {
    if (state.entering) return;
    state.entering = true;
    $("#authView").classList.add("hidden");
    $("#appView").classList.remove("hidden");
    switchView("home");
    setTimeout(function () {
      state.entering = false;
    }, 500);
  }

  function showAuth() {
    closeDrawer();
    cleanupModules();
    $("#appView").classList.add("hidden");
    $("#authView").classList.remove("hidden");
    showAuthPanel("login");
  }

  // ==========================================================================
  // 12) أحداث الواجهة (القائمة الجانبية + أزرار شاشة الدخول)
  // ==========================================================================
  const openBtn = $("#openDrawerBtn");
  if (openBtn) openBtn.onclick = openDrawer;

  const closeBtn = $("#closeDrawerBtn");
  if (closeBtn) closeBtn.onclick = closeDrawer;

  const overlay = $("#drawerOverlay");
  if (overlay) overlay.onclick = closeDrawer;

  $$(".drawer-item").forEach(function (b) {
    b.onclick = function () {
      switchView(b.getAttribute("data-nav"));
    };
  });

  // إظهار/إخفاء كلمة المرور
  const togglePass = $("#togglePass");
  if (togglePass) {
    togglePass.onclick = function () {
      const inp = $("#passwordInput");
      if (inp) inp.type = inp.type === "password" ? "text" : "password";
    };
  }

  // روابط شاشة الدخول
  const showSignupLink = $("#showSignupLink");
  if (showSignupLink)
    showSignupLink.onclick = function (e) {
      e.preventDefault();
      showAuthPanel("signup");
    };

  const showForgotLink = $("#showForgotLink");
  if (showForgotLink)
    showForgotLink.onclick = function (e) {
      e.preventDefault();
      showAuthPanel("forgot");
    };

  const backToLoginLink1 = $("#backToLoginLink1");
  if (backToLoginLink1)
    backToLoginLink1.onclick = function (e) {
      e.preventDefault();
      showAuthPanel("login");
    };

  const backToLoginLink2 = $("#backToLoginLink2");
  if (backToLoginLink2)
    backToLoginLink2.onclick = function (e) {
      e.preventDefault();
      showAuthPanel("login");
    };

  // ==========================================================================
  // 13) نماذج المصادقة (دخول / تسجيل / استعادة كلمة المرور)
  // ==========================================================================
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

        // إذا لم تُرجع Supabase جلسة فورية، نسجل الدخول مباشرة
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

  // ==========================================================================
  // 14) مراقبة حالة الدخول (Auth State) وبدء التشغيل (BOOT)
  // ==========================================================================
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
      setTimeout(function () {
        showAuth();
      }, 0);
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
