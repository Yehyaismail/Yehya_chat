// ============================================================================
// js/notify.js — إشعارات شاملة لكل الأقسام (شامل + Realtime)
// 🔴 أحمر = يحتاج إجراء (chat, daily, capsule, surprise)
// 🟠 برتقالي = معلومة (calendar, special_dates, memories, story, shared, future)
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
    const st = document.createElement("style");
    st.id = "notify-pro-styles";
    st.textContent = `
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
      .sec-badge.info {
        background: #f59e0b;
        box-shadow: 0 2px 6px rgba(245,158,11,.45);
      }
      .sec-badge.hidden { display: none !important; }
    `;
    document.head.appendChild(st);
  }

  /* ===== State ===== */
  let sectionsMap = {};
  let badgeCounts = {};
  let currentUser = null;
  let pollTimer = null;
  let refreshTimer = null;
  let sectionsLoaded = false;
  let refreshInFlight = false;
  let refreshQueued = false;
  let channels = [];

  const INFO_SECTIONS = ["calendar", "special_dates", "future", "memories", "story", "shared"];
  const SECTION_NAMES = {
    chat: "المحادثات", memories: "الذكريات", calendar: "التقويم",
    story: "قصتنا", special_dates: "التواريخ الخاصة",
    time_capsule: "الكبسولة الزمنية", surprise: "صندوق المفاجآت",
    future: "مستقبلنا", daily: "الرسالة اليومية", shared: "المساحة المشتركة"
  };

  /* ===== Helpers ===== */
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

  /* ===== Load section map ===== */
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
        map[strings[s.title_key] || s.id] = s.id;
      });
      sectionsMap = map;
      sectionsLoaded = true;
    } catch (_) {}
  }

  /* ===== Compute all badges ===== */
  async function computeBadges(user) {
    const tk = todayLocal();
    const now = new Date();
    const nowIso = now.toISOString();
    const today = now.toISOString().slice(0, 10);
    const later3 = new Date(now.getTime() + 3 * 86400000).toISOString().slice(0, 10);
    const later7 = new Date(now.getTime() + 7 * 86400000).toISOString().slice(0, 10);
    const since3 = new Date(now.getTime() - 3 * 86400000).toISOString();
    const since7 = new Date(now.getTime() - 7 * 86400000).toISOString();

    const results = await Promise.allSettled([
      sb.from("daily_messages")
        .select("id, recipient_id, author_id, scheduled_for, created_at, daily_message_reads(user_id)")
        .order("scheduled_for", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false })
        .limit(50),
      sb.from("time_capsules").select("id").eq("recipient_id", user.id).eq("is_opened", false).lte("unlock_at", nowIso),
      sb.from("surprises").select("id").eq("recipient_id", user.id).eq("is_opened", false).lte("reveal_at", nowIso),
      sb.rpc("get_my_conversations"),
      sb.from("calendar_events").select("id").gte("event_date", today).lte("event_date", later3),
      sb.rpc("get_special_dates_summary"),
      sb.from("memories").select("id, created_by").gte("created_at", since7),
      sb.from("story_chapters").select("id, created_by").gte("created_at", since7),
      sb.from("shared_notes").select("id, updated_by").gte("updated_at", since3),
      sb.from("future_goals").select("id").eq("is_done", false).gte("target_date", today).lte("target_date", later7),
      sb.from("future_goals").select("id").eq("is_done", true).gte("updated_at", since3)
    ]);

    const badges = {
      daily: 0, time_capsule: 0, surprise: 0,
      chat: 0, calendar: 0, special_dates: 0,
      memories: 0, story: 0, shared: 0, future: 0
    };

    if (results[0].status === "fulfilled" && !results[0].value.error) {
      const rows = (results[0].value.data || []).filter(function (m) {
        return !m.recipient_id || m.recipient_id === user.id || m.author_id === user.id;
      });
      const todays = rows.filter(function (m) {
        const sf = m.scheduled_for ? String(m.scheduled_for).slice(0, 10) : null;
        const ca = m.created_at ? String(m.created_at).slice(0, 10) : null;
        return sf === tk || (!sf && ca === tk);
      });
      for (let i = 0; i < todays.length; i++) {
        const m = todays[i];
        const reads = Array.isArray(m.daily_message_reads) ? m.daily_message_reads : [];
        if (!reads.some(function (r) { return r.user_id === user.id; })) {
          badges.daily = 1;
          break;
        }
      }
    }
    if (results[1].status === "fulfilled" && !results[1].value.error) {
      badges.time_capsule = (results[1].value.data || []).length;
    }
    if (results[2].status === "fulfilled" && !results[2].value.error) {
      badges.surprise = (results[2].value.data || []).length;
    }
    if (results[3].status === "fulfilled" && !results[3].value.error) {
      let total = 0;
      (results[3].value.data || []).forEach(function (c) { total += Number(c.unread_count || 0); });
      badges.chat = total;
    }
    if (results[4].status === "fulfilled" && !results[4].value.error) {
      badges.calendar = (results[4].value.data || []).length;
    }
    if (results[5].status === "fulfilled" && !results[5].value.error) {
      let cnt = 0;
      (results[5].value.data || []).forEach(function (d) {
        const until = Number(d.days_until);
        if (until >= 0 && until <= 7) cnt++;
      });
      badges.special_dates = cnt;
    }
    if (results[6].status === "fulfilled" && !results[6].value.error) {
      badges.memories = (results[6].value.data || []).filter(function (m) { return m.created_by !== user.id; }).length;
    }
    if (results[7].status === "fulfilled" && !results[7].value.error) {
      badges.story = (results[7].value.data || []).filter(function (s) { return s.created_by !== user.id; }).length;
    }
    if (results[8].status === "fulfilled" && !results[8].value.error) {
      badges.shared = (results[8].value.data || []).filter(function (n) { return n.updated_by !== user.id; }).length;
    }
    let fc = 0;
    if (results[9].status === "fulfilled" && !results[9].value.error) fc += (results[9].value.data || []).length;
    if (results[10].status === "fulfilled" && !results[10].value.error) fc += (results[10].value.data || []).length;
    badges.future = fc;

    return badges;
  }

  /* ===== Apply badges to DOM ===== */
  function applyBadges() {
    const grid = document.getElementById("sectionsGrid");
    if (!grid) return;
    grid.querySelectorAll(".sec-card").forEach(function (card) {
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
      badge.textContent = count > 0 ? (count > 9 ? "9+" : String(count)) : "";
      badge.classList.toggle("hidden", count <= 0);
      badge.classList.toggle("info", INFO_SECTIONS.indexOf(secId) !== -1);
      if (count > 0) {
        const name = SECTION_NAMES[secId] || secId;
        badge.title = name + ": " + count;
      } else {
        badge.removeAttribute("title");
      }
    });
  }

  /* ===== Refresh flow ===== */
  async function refreshBadges() {
    if (!currentUser) return;
    if (document.visibilityState === "hidden") { refreshQueued = true; return; }
    if (refreshInFlight) { refreshQueued = true; return; }
    refreshInFlight = true;
    try {
      if (!sectionsLoaded) await loadSectionsMap();
      const badges = await computeBadges(currentUser);
      badgeCounts = badges;
      applyBadges();
      maybeToastSummary(badges);
    } finally {
      refreshInFlight = false;
      if (refreshQueued) { refreshQueued = false; scheduleRefresh(); }
    }
  }

  function maybeToastSummary(badges) {
    if (!currentUser) return;
    const hash = Object.values(badges).join(",");
    const key = "notify_toast_" + currentUser.id;
    if (sessionStorage.getItem(key) === hash) return;
    sessionStorage.setItem(key, hash);

    const parts = [];
    if (badges.chat > 0) parts.push("💬 " + badges.chat + " رسالة");
    if (badges.daily > 0) parts.push("💌 رسالة يومية");
    if (badges.time_capsule > 0) parts.push("⏳ " + badges.time_capsule + " كبسولة");
    if (badges.surprise > 0) parts.push("🎁 " + badges.surprise + " مفاجأة");
    if (badges.calendar > 0) parts.push("📅 " + badges.calendar + " مناسبة");
    if (badges.special_dates > 0) parts.push("✨ " + badges.special_dates + " تاريخ");
    if (badges.memories > 0) parts.push("📸 " + badges.memories + " ذكرى");
    if (badges.story > 0) parts.push("📖 " + badges.story + " فصل");
    if (badges.shared > 0) parts.push("📝 " + badges.shared + " ملاحظة");
    if (badges.future > 0) parts.push("🌟 " + badges.future + " هدف");

    if (parts.length) {
      setTimeout(function () {
        showLocalToast("🔔 لديك: " + parts.slice(0, 4).join(" • ") + (parts.length > 4 ? " والمزيد" : ""));
      }, 1200);
    }
  }

  function scheduleRefresh() {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(refreshBadges, 1200);
  }

  /* ===== Realtime ===== */
  const REALTIME_TABLES = [
    "daily_messages", "daily_message_reads",
    "time_capsules", "surprises",
    "messages", "conversations", "conversation_members",
    "calendar_events", "special_dates",
    "memories", "story_chapters", "shared_notes", "future_goals"
  ];

  function setupRealtime() {
    teardownRealtime();
    const ch = sb.channel("notify_pro_" + Date.now());
    REALTIME_TABLES.forEach(function (tbl) {
      ch.on("postgres_changes", { event: "*", schema: "public", table: tbl }, scheduleRefresh);
    });
    ch.subscribe();
    channels = [ch];
  }

  function teardownRealtime() {
    channels.forEach(function (ch) { try { sb.removeChannel(ch); } catch (_) {} });
    channels = [];
  }

  /* ===== Polling + Start/Stop ===== */
  function startPolling() {
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(function () {
      if (currentUser && document.getElementById("sectionsGrid")) applyBadges();
    }, 5000);
  }
  function stopPolling() {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
  }

  async function startForUser(user) {
    if (currentUser && currentUser.id === user.id && channels.length) return;
    currentUser = user;
    await refreshBadges();
    setupRealtime();
    startPolling();
  }

  function stop() {
    currentUser = null;
    teardownRealtime();
    stopPolling();
    badgeCounts = {};
    applyBadges();
  }

  /* ===== Auth watcher ===== */
  sb.auth.onAuthStateChange(function (_ev, session) {
    if (session && session.user) {
      setTimeout(function () { startForUser(session.user); }, 150);
    } else {
      stop();
    }
  });

  /* ===== Extra refresh triggers ===== */
  window.addEventListener("focus", scheduleRefresh);
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") scheduleRefresh();
  });

  /* ===== Boot ===== */
  (async function boot() {
    try {
      const res = await sb.auth.getSession();
      const sess = res && res.data ? res.data.session : null;
      if (sess && sess.user) await startForUser(sess.user);
    } catch (_) {}
  })();
})();
