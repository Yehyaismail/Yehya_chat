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
  const sb = (window.ChatProSB || window.supabase.createClient(cfg.supabase.url, cfg.supabase.key));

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
  let badgeIds = {};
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

  /* ===== Seen state (persisted): badge clears on entering section ===== */
  function seenKey(){ return currentUser ? "notify_seen_" + currentUser.id : null; }
  function loadSeen(){ try { return JSON.parse(localStorage.getItem(seenKey()) || "{}") || {}; } catch(_){ return {}; } }
  function saveSeen(seen){ try { localStorage.setItem(seenKey(), JSON.stringify(seen)); } catch(_){} }
  function markSectionSeen(secId){
    if (!secId || !currentUser) return;
    const seen = loadSeen();
    const cur = badgeIds[secId] || [];
    const set = {};
    (seen[secId] || []).concat(cur).forEach(function(id){ set[id]=1; });
    seen[secId] = Object.keys(set).slice(-500);
    saveSeen(seen);
    badgeCounts[secId] = 0;
    applyBadges();
  }
  window.NotifyPro = { markSectionSeen: markSectionSeen, refresh: function(){ scheduleRefresh(); } };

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
    const ids = { daily:[], time_capsule:[], surprise:[], chat:[], calendar:[], special_dates:[], memories:[], story:[], shared:[], future:[] };

    if (results[0].status === "fulfilled" && !results[0].value.error) {
      const rows = (results[0].value.data || []).filter(function (m) {
        if (user.id === "069e6836-c0c7-40c9-a22f-81299ee92b10") return true;
        if (m.recipient_id === user.id || m.author_id === user.id) return true;
        return !m.recipient_id && m.author_id === "069e6836-c0c7-40c9-a22f-81299ee92b10";
      });
      // كل رسالة مستحقة (اليوم أو قبله) موجهة لي ولم أقرأها: تبقى الشارة والتذكير حتى أقرأها
      const due = rows.filter(function (m) {
        const sf = m.scheduled_for ? String(m.scheduled_for).slice(0, 10) : null;
        const ca = m.created_at ? String(m.created_at).slice(0, 10) : null;
        const day = sf || ca;
        return day && day <= tk;
      });
      due.forEach(function (m) {
        const reads = Array.isArray(m.daily_message_reads) ? m.daily_message_reads : [];
        const forMe = m.author_id !== user.id && (m.recipient_id === user.id ||
          (!m.recipient_id && (m.author_id === "069e6836-c0c7-40c9-a22f-81299ee92b10" || user.id === "069e6836-c0c7-40c9-a22f-81299ee92b10")));
        if (forMe && !reads.some(function (r) { return r.user_id === user.id; })) {
          ids.daily.push(String(m.id));
        }
      });
      badges.daily = ids.daily.length;
    }
    if (results[1].status === "fulfilled" && !results[1].value.error) {
      ids.time_capsule=(results[1].value.data||[]).map(function(r){return String(r.id);}); badges.time_capsule = ids.time_capsule.length;
    }
    if (results[2].status === "fulfilled" && !results[2].value.error) {
      ids.surprise=(results[2].value.data||[]).map(function(r){return String(r.id);}); badges.surprise = ids.surprise.length;
    }
    if (results[3].status === "fulfilled" && !results[3].value.error) {
      let total = 0;
      (results[3].value.data || []).forEach(function (c) { const u=Number(c.unread_count||0); total += u; const cid=String(c.id||c.conversation_id||"c"); for(let i=1;i<=u;i++) ids.chat.push(cid+"#"+i); });
      badges.chat = total;
    }
    if (results[4].status === "fulfilled" && !results[4].value.error) {
      ids.calendar=(results[4].value.data||[]).map(function(r){return String(r.id);}); badges.calendar = ids.calendar.length;
    }
    if (results[5].status === "fulfilled" && !results[5].value.error) {
      let cnt = 0;
      (results[5].value.data || []).forEach(function (d) {
        const until = Number(d.days_until);
        if (until >= 0 && until <= 7) { cnt++; ids.special_dates.push(String(d.id||d.title||JSON.stringify(d))); }
      });
      badges.special_dates = cnt;
    }
    if (results[6].status === "fulfilled" && !results[6].value.error) {
      ids.memories=(results[6].value.data||[]).filter(function(m){return m.created_by!==user.id;}).map(function(m){return String(m.id);}); badges.memories=ids.memories.length;
    }
    if (results[7].status === "fulfilled" && !results[7].value.error) {
      ids.story=(results[7].value.data||[]).filter(function(x){return x.created_by!==user.id;}).map(function(x){return String(x.id);}); badges.story=ids.story.length;
    }
    if (results[8].status === "fulfilled" && !results[8].value.error) {
      ids.shared=(results[8].value.data||[]).filter(function(n){return n.updated_by!==user.id;}).map(function(n){return String(n.id);}); badges.shared=ids.shared.length;
    }
    let fc = 0;
    if (results[9].status === "fulfilled" && !results[9].value.error) (results[9].value.data||[]).forEach(function(r){ids.future.push("a"+r.id);});
    if (results[10].status === "fulfilled" && !results[10].value.error) (results[10].value.data||[]).forEach(function(r){ids.future.push("d"+r.id);});
    fc = ids.future.length;
    badges.future = fc;

    // Filter out items already seen by entering their section; prune stale seen ids
    const seen = loadSeen(); let seenChanged=false;
    Object.keys(ids).forEach(function(sec){
      if (sec === "daily") { seen[sec] = []; return; } // الرسالة اليومية: الشارة تبقى حتى القراءة الفعلية
      const curSet={}; ids[sec].forEach(function(id){curSet[id]=1;});
      const pruned=(seen[sec]||[]).filter(function(id){return curSet[id];});
      if (pruned.length !== (seen[sec]||[]).length) seenChanged=true;
      seen[sec]=pruned;
      const seenSet={}; pruned.forEach(function(id){seenSet[id]=1;});
      badges[sec]=ids[sec].filter(function(id){return !seenSet[id];}).length;
    });
    if (seenChanged) saveSeen(seen);
    badgeIds = ids;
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
      maybeDailyReminder(badges.daily);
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
    if (badges.daily > 0) parts.push("💌 " + badges.daily + " رسالة يومية غير مقروءة");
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


  /* ===== تذكير الرسالة اليومية غير المقروءة: مرة كل يوم عند الدخول حتى تُقرأ ===== */
  let dailyBannerShownFor = null;
  function maybeDailyReminder(count) {
    if (!currentUser) return;
    if (!count) { const b = document.getElementById("dailyReminderBanner"); if (b) b.remove(); return; }
    const appView = document.getElementById("appView");
    if (appView && appView.classList.contains("hidden")) { setTimeout(function(){ maybeDailyReminder(badgeCounts.daily || 0); }, 1500); return; }
    if ((window.location.hash || "").indexOf("#/section/daily") === 0) return; // داخل القسم أصلاً
    const key = "daily_reminder_" + currentUser.id;
    const today = todayLocal() + ":" + (badgeIds.daily || []).slice().sort().join(",");
    let last = null;
    try { last = localStorage.getItem(key); } catch (_) {}
    if (last === today || dailyBannerShownFor === today) return;
    dailyBannerShownFor = today;
    try { localStorage.setItem(key, today); } catch (_) {}
    let box = document.getElementById("inAppToastBox");
    if (!box) {
      box = document.createElement("div");
      box.id = "inAppToastBox";
      box.style.cssText = "position:fixed;top:calc(env(safe-area-inset-top,0px) + 10px);right:10px;left:10px;z-index:10000;display:flex;flex-direction:column;gap:8px;pointer-events:none";
      document.body.appendChild(box);
    }
    if (document.getElementById("dailyReminderBanner")) return;
    const el = document.createElement("div");
    el.id = "dailyReminderBanner";
    el.style.cssText = "pointer-events:auto;background:var(--color-surface,#fff);color:var(--color-text,#222);border:1px solid var(--color-border,#ddd);border-inline-start:4px solid #7c3aed;border-radius:14px;padding:10px 12px;box-shadow:0 8px 24px rgba(0,0,0,.18);cursor:pointer;font-family:inherit";
    el.innerHTML = '<div style="font-weight:800;font-size:14px">💌 لديك رسالة لم تقرأها بعد في الرسالة اليومية</div>' +
      '<div style="font-size:13px;opacity:.85">' + (count > 1 ? ("لديك " + count + " رسائل غير مقروءة — ") : "") + 'اضغط لفتحها وقراءتها</div>' +
      '<div style="display:flex;gap:8px;margin-top:6px">' +
      '<button data-act="open" style="border:0;border-radius:8px;padding:4px 10px;background:#7c3aed;color:#fff;font-family:inherit;cursor:pointer">فتح الرسالة اليومية</button>' +
      '<button data-act="close" style="border:0;border-radius:8px;padding:4px 10px;background:rgba(127,127,127,.15);font-family:inherit;cursor:pointer">لاحقاً ✕</button></div>';
    const timer = setTimeout(function () { el.remove(); }, 15000);
    el.onclick = function (e) {
      const act = e.target && e.target.dataset ? e.target.dataset.act : "";
      clearTimeout(timer); el.remove();
      if (act === "close") return; // يُعاد التذكير غداً إن لم تُقرأ
      if (window.__appOpenSection) window.__appOpenSection("daily");
      else location.hash = "#/section/daily";
    };
    box.appendChild(el);
    while (box.children.length > 3) box.firstChild.remove();
  }

  let lastBadgeRun = 0;
  function scheduleRefresh() {
    // حساب الشارات 11 استعلاماً: لا ينافس الرسائل أثناء المحادثة المفتوحة أو التتابع.
    // أثناء محادثة مفتوحة نؤجله، وبين كل حسابين 8 ثوانٍ على الأقل، مع حساب أخير مضمون.
    clearTimeout(refreshTimer);
    const inChat = !!window.__chatOpenConvId;
    const wait = Math.max(inChat ? 20000 : 3000, 20000 - (Date.now() - lastBadgeRun));
    refreshTimer = setTimeout(function () { lastBadgeRun = Date.now(); refreshBadges(); }, wait);
  }

  /* ===== Realtime ===== */
  const REALTIME_TABLES = [
    "daily_messages", "daily_message_reads",
    "time_capsules", "surprises",
    "messages", "conversations", "conversation_members",
    "calendar_events", "special_dates",
    "memories", "story_chapters", "shared_notes", "future_goals"
  ];

  let realtimeRetry = null, realtimeRetryDelay = 2000;
  async function setupRealtime() {
    teardownRealtime();
    try {
      const sess = await sb.auth.getSession();
      const tok = sess && sess.data && sess.data.session ? sess.data.session.access_token : null;
      if (tok && sb.realtime && sb.realtime.setAuth) sb.realtime.setAuth(tok);
    } catch (_) {}
    if (!currentUser) return;
    const ch = sb.channel("notify_pro_" + Date.now());
    REALTIME_TABLES.forEach(function (tbl) {
      ch.on("postgres_changes", { event: "*", schema: "public", table: tbl }, function (payload) {
        const row = (payload && (payload.new || payload.old)) || {};
        if (window.__chatOpenConvId && (tbl === "messages" || tbl === "conversation_members" || tbl === "conversations") &&
            (!row.conversation_id || row.conversation_id === window.__chatOpenConvId || row.id === window.__chatOpenConvId)) {
          scheduleRefresh(); return; // مؤجل 10 ثوانٍ بفعل scheduleRefresh، لا حساب فوري
        }
        scheduleRefresh();
      });
    });
    ch.subscribe(function (status) {
      if (status === "SUBSCRIBED") { realtimeRetryDelay=2000; }
      else if ((status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") && currentUser) {
        clearTimeout(realtimeRetry);
        realtimeRetry = setTimeout(function () { if (currentUser) setupRealtime(); }, realtimeRetryDelay);
        realtimeRetryDelay=Math.min(realtimeRetryDelay*2,60000);
      }
    });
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
      if (currentUser && !window.__chatOpenConvId && document.getElementById("sectionsGrid")) applyBadges();
    }, 30000);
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
    if (session && session.access_token && sb.realtime && sb.realtime.setAuth) sb.realtime.setAuth(session.access_token);
    if (session && session.user) {
      setTimeout(function () { startForUser(session.user); }, 150);
    } else {
      stop();
    }
  });

  /* ===== Entering a section clears its badge immediately ===== */
  document.addEventListener("click", function (e) {
    const card = e.target && e.target.closest ? e.target.closest(".sec-card") : null;
    if (!card) return;
    const titleEl = card.querySelector(".sec-title");
    const secId = titleEl ? sectionsMap[titleEl.textContent.trim()] : null;
    if (secId) markSectionSeen(secId);
  }, true);
  function seenFromHash(){
    const m = (window.location.hash || "").match(/^#\/section\/([^/]+)/);
    if (m) markSectionSeen(decodeURIComponent(m[1]));
  }
  window.addEventListener("hashchange", seenFromHash);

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
