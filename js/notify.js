// ============================================================================
// js/notify.js — إشعارات الشارات (Badges) على بطاقات الأقسام (نسخة آمنة)
// لا تستخدم MutationObserver حتى لا تسبب حلقة لا نهائية.
// ============================================================================
(function () {
  "use strict";

  if (window.__NOTIFY_PRO_LOADED__) return;
  window.__NOTIFY_PRO_LOADED__ = true;
  if (!window.APP_CONFIG || !window.supabase) return;

  const cfg = window.APP_CONFIG;
  const sb = window.supabase.createClient(cfg.supabase.url, cfg.supabase.key);

  /* ===== Styles ===== */
  if (!document.getElementById("notify-pro-styles")) {
    const style = document.createElement("style");
    style.id = "notify-pro-styles";
    style.textContent = `
      .sec-card { position: relative; }
      .sec-badge {
        position: absolute; top: 8px; left: 8px;
        min-width: 20px; height: 20px; padding: 0 6px;
        border-radius: 999px; background: #ef4444; color: #fff;
        font-size: 11px; font-weight: 800;
        display: flex; align-items: center; justify-content: center;
        box-shadow: 0 2px 6px rgba(239,68,68,.45);
        z-index: 5; font-family: inherit;
      }
      .sec-badge.hidden { display: none !important; }
    `;
    document.head.appendChild(style);
  }

  let sectionsMap = {};
  let badgeCounts = { daily: 0, time_capsule: 0, surprise: 0 };
  let refreshTimer = null;
  let pollTimer = null;
  let channels = [];
  let currentUser = null;
  let isStarting = false;
  let applying = false;

  function pad2(n) { return String(n).padStart(2, "0"); }
  function todayLocal() {
    const n = new Date();
    return n.getFullYear() + "-" + pad2(n.getMonth() + 1) + "-" + pad2(n.getDate());
  }

  function showLocalToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(el._timer);
    el._timer = setTimeout(function () { el.classList.add("hidden"); }, 3200);
  }

  async function loadSectionsMap() {
    try {
      const results = await Promise.all([
        sb.from("sections").select("id,title_key"),
        sb.from("ui_strings").select("key,value").eq("locale", cfg.app.defaultLocale)
      ]);
      const strings = {};
      (results[1].data || []).forEach(function (r) { strings[r.key] = r.value; });
      const map = {};
      (results[0].data || []).forEach(function (s) {
        const title = strings[s.title_key] || s.id;
        map[title] = s.id;
      });
      sectionsMap = map;
    } catch (e) {
      console.warn("notify loadSectionsMap failed", e);
    }
  }

  async function refreshBadges() {
    if (!currentUser) return;

    let dailyCount = 0;
    try {
      const res = await sb
        .from("daily_messages")
        .select("id, recipient_id, author_id, scheduled_for, created_at, daily_message_reads(user_id)")
        .order("scheduled_for", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false });

      const rows = (res.data || []).filter(function (m) {
        if (!m.recipient_id) return true;
        return m.recipient_id === currentUser.id || m.author_id === currentUser.id;
      });

      const tk = todayLocal();
      const todays = rows.filter(function (m) {
        const sf = m.scheduled_for ? String(m.scheduled_for).slice(0, 10) : null;
        const ca = m.created_at ? String(m.created_at).slice(0, 10) : null;
        if (sf === tk) return true;
        if (!sf && ca === tk) return true;
        return false;
      });

      const firstToday = todays[0] || null;
      if (firstToday) {
        const reads = Array.isArray(firstToday.daily_message_reads) ? firstToday.daily_message_reads : [];
        const readByMe = reads.some(function (r) { return r.user_id === currentUser.id; });
        dailyCount = readByMe ? 0 : 1;
      }
    } catch (e) { console.warn("daily badge failed", e); }

    let capsuleCount = 0;
    try {
      const nowIso = new Date().toISOString();
      const res = await sb
        .from("time_capsules")
        .select("id")
        .eq("recipient_id", currentUser.id)
        .eq("is_opened", false)
        .lte("unlock_at", nowIso);
      capsuleCount = (res.data || []).length;
    } catch (e) { console.warn("capsule badge failed", e); }

    let surpriseCount = 0;
    try {
      const nowIso = new Date().toISOString();
      const res = await sb
        .from("surprises")
        .select("id")
        .eq("recipient_id", currentUser.id)
        .eq("is_opened", false)
        .lte("reveal_at", nowIso);
      surpriseCount = (res.data || []).length;
    } catch (e) { /* طبيعي إن لم يكن القسم جاهزاً */ }

    badgeCounts = { daily: dailyCount, time_capsule: capsuleCount, surprise: surpriseCount };
    applyBadges();

    const sessionKey = "notify_toast_" + currentUser.id;
    if (!sessionStorage.getItem(sessionKey) && (dailyCount > 0 || capsuleCount > 0 || surpriseCount > 0)) {
      sessionStorage.setItem(sessionKey, "1");
      const msgs = [];
      if (dailyCount > 0) msgs.push("💌 لديك رسالة يومية جديدة");
      if (capsuleCount > 0) msgs.push("⏳ لديك كبسولة جاهزة للفتح");
      if (surpriseCount > 0) msgs.push("🎁 لديك مفاجأة جاهزة");
      setTimeout(function () { showLocalToast(msgs.join(" • ")); }, 1200);
    }
  }

  function applyBadges() {
    if (applying) return;
    applying = true;
    try {
      const grid = document.getElementById("sectionsGrid");
      if (!grid) return;
      const cards = grid.querySelectorAll(".sec-card");
      cards.forEach(function (card) {
        const titleEl = card.querySelector(".sec-title");
        if (!titleEl) return;
        const title = titleEl.textContent.trim();
        const secId = sectionsMap[title];
        if (!secId) return;

        const count = badgeCounts[secId] || 0;
        let badge = card.querySelector(".sec-badge");
        if (!badge) {
          badge = document.createElement("span");
          badge.className = "sec-badge hidden";
          card.appendChild(badge);
        }
        const newText = count > 0 ? (count > 9 ? "9+" : String(count)) : "";
        if (badge.textContent !== newText) badge.textContent = newText;
        const shouldHide = count <= 0;
        if (badge.classList.contains("hidden") !== shouldHide) {
          badge.classList.toggle("hidden", shouldHide);
        }
      });
    } finally {
      applying = false;
    }
  }

  function scheduleRefresh() {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(async function () {
      await loadSectionsMap();
      await refreshBadges();
    }, 600);
  }

  function teardownRealtime() {
    channels.forEach(function (ch) { try { sb.removeChannel(ch); } catch (_) {} });
    channels = [];
  }

  function setupRealtime() {
    teardownRealtime();
    const ch = sb.channel("notify_pro_" + Date.now());
    ["daily_messages", "daily_message_reads", "time_capsules", "surprises"].forEach(function (tbl) {
      ch.on("postgres_changes", { event: "*", schema: "public", table: tbl }, function () {
        scheduleRefresh();
      });
    });
    ch.subscribe();
    channels = [ch];
  }

  function startPolling() {
    if (pollTimer) clearInterval(pollTimer);
    // فحص خفيف فقط لتطبيق الشارات على البطاقات (بدون استعلامات)
    pollTimer = setInterval(function () {
      if (currentUser) applyBadges();
    }, 1500);
  }
  function stopPolling() {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
  }

  async function startForUser(user) {
    if (isStarting) return;
    isStarting = true;
    try {
      currentUser = user;
      await loadSectionsMap();
      await refreshBadges();
      setupRealtime();
      startPolling();
    } finally {
      isStarting = false;
    }
  }

  function stop() {
    currentUser = null;
    teardownRealtime();
    stopPolling();
    badgeCounts = { daily: 0, time_capsule: 0, surprise: 0 };
    applyBadges();
  }

  sb.auth.onAuthStateChange(function (_ev, session) {
    if (session && session.user) {
      setTimeout(function () { startForUser(session.user); }, 100);
    } else {
      stop();
    }
  });

  window.addEventListener("focus", scheduleRefresh);
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") scheduleRefresh();
  });

  (async function boot() {
    try {
      const res = await sb.auth.getSession();
      const sess = res && res.data ? res.data.session : null;
      if (sess && sess.user) await startForUser(sess.user);
    } catch (_) {}
  })();
})();
