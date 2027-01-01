// ============================================================================
// js/ourworld.js — لوحة عالمنا (Our World Dashboard ❤️)
// تجمع: عدّاد الخطوبة + رسالة اليوم + أقرب مناسبة + أحدث ذكرى + التنبيهات
// ============================================================================
(function () {
  "use strict";

  if (window.__OURWORLD_PRO_LOADED__) return;
  window.__OURWORLD_PRO_LOADED__ = true;
  if (!window.APP_CONFIG || !window.supabase) return;

  const cfg = window.APP_CONFIG;
  const sb = (window.ChatProSB || window.supabase.createClient(cfg.supabase.url, cfg.supabase.key));

  /* ===== Styles ===== */
  if (!document.getElementById("ourworld-pro-styles")) {
    const style = document.createElement("style");
    style.id = "ourworld-pro-styles";
    style.textContent = `
      .ow-wrap { display:flex; flex-direction:column; gap:14px; width:100%; min-width:0; }
      .ow-head { display:flex; align-items:center; justify-content:space-between; gap:10px; }
      .ow-head h2 { font-size:19px; font-weight:800; margin:0; color:var(--color-text); }
      .ow-refresh { width:auto; padding:8px 12px; font-size:12px; border-radius:10px; }

      .ow-hero {
        background: linear-gradient(135deg, #7c3aed 0%, #ec4899 100%);
        color: #fff; border-radius: 22px; padding: 20px;
        box-shadow: var(--shadow-lg); position: relative; overflow: hidden;
      }
      .ow-hero::after {
        content: "❤️"; position: absolute; bottom: -14px; left: -10px;
        font-size: 110px; opacity: 0.15; transform: rotate(-15deg);
      }
      .ow-hero-label { font-size: 12px; opacity: .9; font-weight: 700; }
      .ow-hero-days { font-size: 42px; font-weight: 800; line-height: 1; margin: 6px 0; }
      .ow-hero-unit { font-size: 14px; font-weight: 700; opacity: .95; }
      .ow-hero-breakdown { font-size: 12px; opacity: .9; margin-top: 6px; }
      .ow-hero-date { font-size: 11px; opacity: .85; margin-top: 2px; }

      .ow-stats { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 10px; }
      .ow-stat {
        background: var(--color-surface); border: 1px solid var(--color-border);
        border-radius: 16px; padding: 12px; box-shadow: var(--shadow-sm);
        display: flex; align-items: center; gap: 10px; min-width: 0;
      }
      .ow-stat-icon { font-size: 22px; flex-shrink: 0; }
      .ow-stat-val { font-size: 18px; font-weight: 800; line-height: 1.1; color: var(--color-text); }
      .ow-stat-lbl { font-size: 11px; color: var(--color-text-muted); }

      .ow-card {
        background: var(--color-surface); border: 1px solid var(--color-border);
        border-radius: 18px; padding: 14px; box-shadow: var(--shadow-sm);
        display: flex; flex-direction: column; gap: 8px;
      }
      .ow-card-title { font-size: 14px; font-weight: 800; margin: 0; color: var(--color-text); display: flex; align-items: center; gap: 6px; }
      .ow-card-empty { font-size: 12px; color: var(--color-text-muted); margin: 0; }
      .ow-card-btn {
        width: auto; padding: 8px 12px; border-radius: 10px; font-size: 12px;
        font-weight: 700; border: 1px solid var(--color-border);
        background: var(--color-surface-muted); color: var(--color-text);
        cursor: pointer; font-family: inherit; align-self: flex-start;
      }
      .ow-card-btn.primary { background: var(--color-brand-gradient); color: #fff; border: none; }

      .ow-daily-box {
        background: var(--color-surface-muted); border-right: 3px solid var(--color-brand-primary);
        border-radius: 10px; padding: 10px 12px; font-size: 14px;
        line-height: 1.7; color: var(--color-text); white-space: pre-wrap;
      }
      .ow-daily-meta { font-size: 11px; color: var(--color-text-muted); }

      .ow-alert {
        display: flex; align-items: center; justify-content: space-between; gap: 10px;
        padding: 12px 14px; border-radius: 16px;
        background: linear-gradient(90deg, #fef3c7, #fde68a);
        color: #92400e; font-size: 13px; font-weight: 700;
        border: 1px solid #fcd34d;
      }
      .ow-alert button {
        border: none; background: #fff; color: #92400e; border-radius: 10px;
        padding: 6px 10px; font-family: inherit; font-size: 11px; font-weight: 800;
        cursor: pointer; flex-shrink: 0;
      }

      .ow-memory-row { display: flex; align-items: center; gap: 12px; }
      .ow-memory-thumb {
        width: 64px; height: 64px; border-radius: 12px; object-fit: cover;
        background: var(--color-surface-muted); flex-shrink: 0; display: flex;
        align-items: center; justify-content: center; font-size: 24px; overflow: hidden;
      }
      .ow-memory-thumb img { width: 100%; height: 100%; object-fit: cover; }
      .ow-memory-info { min-width: 0; flex: 1; }
      .ow-memory-title { font-size: 13px; font-weight: 800; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .ow-memory-date { font-size: 11px; color: var(--color-text-muted); }

      .ow-event-title { font-size: 14px; font-weight: 800; }
      .ow-event-date { font-size: 12px; color: var(--color-text-muted); }
      .ow-event-count { font-size: 12px; font-weight: 800; color: var(--color-brand-primary); margin-top: 2px; }

      .ow-shortcuts { display: grid; grid-template-columns: repeat(3, minmax(0,1fr)); gap: 8px; }
      .ow-shortcut {
        background: var(--color-surface); border: 1px solid var(--color-border);
        border-radius: 14px; padding: 10px 6px; text-align: center;
        cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 4px;
        font-family: inherit; color: var(--color-text);
      }
      .ow-shortcut-icon { font-size: 20px; }
      .ow-shortcut-lbl { font-size: 11px; font-weight: 700; color: var(--color-text-muted); }
    `;
    document.head.appendChild(style);
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function toast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(el._timer);
    el._timer = setTimeout(function () { el.classList.add("hidden"); }, 2600);
  }
  function pad2(n) { return String(n).padStart(2, "0"); }
  function todayLocalKey() {
    const n = new Date();
    return n.getFullYear() + "-" + pad2(n.getMonth() + 1) + "-" + pad2(n.getDate());
  }
  function parseYMD(str) {
    if (!str) return null;
    const p = String(str).slice(0, 10).split("-").map(Number);
    if (p.length !== 3 || p.some(isNaN)) return null;
    return new Date(p[0], p[1] - 1, p[2]);
  }
  function todayMidnight() {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  }
  function diffDays(a, b) { return Math.round((b.getTime() - a.getTime()) / 86400000); }
  function diffYMD(from, to) {
    let y = to.getFullYear() - from.getFullYear();
    let m = to.getMonth() - from.getMonth();
    let d = to.getDate() - from.getDate();
    if (d < 0) { m--; const prev = new Date(to.getFullYear(), to.getMonth(), 0).getDate(); d += prev; }
    if (m < 0) { y--; m += 12; }
    return { years: y, months: m, days: d };
  }
  function fmtDate(dateStr) {
    if (!dateStr) return "";
    const d = new Date(dateStr + "T00:00:00");
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" });
  }
  function fmtShortDate(d) {
    return d.toLocaleDateString("ar-EG", { year: "numeric", month: "short", day: "numeric" });
  }

  let rootRef = null;
  let ctxRef = null;
  let data = {
    engagement: null,
    specialDates: [],
    todayDaily: null,
    latestMemories: [],
    readyCapsules: 0,
    readySurprises: 0,
    memoriesCount: 0,
    upcomingCount: 0
  };

  function currentUser() {
    return ctxRef && ctxRef.state && ctxRef.state.user ? ctxRef.state.user : null;
  }
  function isAdmin() {
    return !!(ctxRef && ctxRef.state && ctxRef.state.profile && ctxRef.state.profile.role === "admin");
  }
  function can(perm) {
    return !!(ctxRef && ctxRef.can && ctxRef.can(perm));
  }

  async function loadAll() {
    const uid = currentUser() ? currentUser().id : null;
    const tk = todayLocalKey();

    // 1) إعدادات (تاريخ الخطوبة)
    let engagementDate = null;
    try {
      const sRes = await sb.from("app_settings").select("key,value").eq("key", "engagement").maybeSingle();
      if (sRes.data && sRes.data.value && sRes.data.value.date) {
        engagementDate = parseYMD(sRes.data.value.date);
      }
    } catch (_) {}

    // 2) التواريخ الخاصة (أقرب مناسبة)
    let specialDates = [];
    try {
      const sdRes = await sb.rpc("get_special_dates_summary");
      specialDates = sdRes.data || [];
    } catch (_) {}

    const upcoming = specialDates
      .filter(function (d) { return Number(d.days_until) >= 0; })
      .sort(function (a, b) { return Number(a.days_until) - Number(b.days_until); });

    // 3) رسالة اليوم
    let todayDaily = null;
    try {
      const dRes = await sb
        .from("daily_messages")
        .select("*, daily_message_reads(user_id)")
        .order("scheduled_for", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false });
      const rows = (dRes.data || []).filter(function (m) {
        if (uid === "069e6836-c0c7-40c9-a22f-81299ee92b10") return true;
        if (m.recipient_id === uid || m.author_id === uid) return true;
        return !m.recipient_id && m.author_id === "069e6836-c0c7-40c9-a22f-81299ee92b10";
      });
      const todays = rows.filter(function (m) {
        const sf = m.scheduled_for ? String(m.scheduled_for).slice(0, 10) : null;
        const ca = m.created_at ? String(m.created_at).slice(0, 10) : null;
        return sf === tk || (!sf && ca === tk);
      });
      todayDaily = todays[0] || null;
    } catch (_) {}

    // 4) أحدث الذكريات + العدد الإجمالي
    let latestMemories = [];
    let memoriesCount = 0;
    try {
      const mRes = await sb
        .from("memories")
        .select("id, title, memory_date, cover_url, memory_media(media(url, resource_type))")
        .order("memory_date", { ascending: false })
        .limit(3);
      latestMemories = mRes.data || [];
      const cntRes = await sb.from("memories").select("id", { count: "exact", head: true });
      memoriesCount = cntRes.count || latestMemories.length;
    } catch (_) {}

    // 5) الكبسولات والمفاجآت الجاهزة
    let readyCapsules = 0;
    try {
      const nowIso = new Date().toISOString();
      const cRes = await sb
        .from("time_capsules")
        .select("id")
        .eq("recipient_id", uid)
        .eq("is_opened", false)
        .lte("unlock_at", nowIso);
      readyCapsules = (cRes.data || []).length;
    } catch (_) {}

    let readySurprises = 0;
    try {
      const nowIso = new Date().toISOString();
      const sRes = await sb
        .from("surprises")
        .select("id")
        .eq("recipient_id", uid)
        .eq("is_opened", false)
        .lte("reveal_at", nowIso);
      readySurprises = (sRes.data || []).length;
    } catch (_) {}

    data = {
      engagement: engagementDate,
      specialDates: specialDates,
      todayDaily: todayDaily,
      latestMemories: latestMemories,
      readyCapsules: readyCapsules,
      readySurprises: readySurprises,
      memoriesCount: memoriesCount,
      upcomingCount: upcoming.length
    };

    return { upcoming: upcoming };
  }

  function render(upcoming) {
    if (!rootRef) return;
    const eng = data.engagement;
    const today = todayMidnight();

    let heroHtml = "";
    if (eng) {
      const days = Math.max(0, diffDays(eng, today));
      const br = diffYMD(eng, today);
      heroHtml = `
        <div class="ow-hero">
          <div class="ow-hero-label">💞 معاً منذ</div>
          <div class="ow-hero-days">${days.toLocaleString("ar-EG")}</div>
          <div class="ow-hero-unit">يوم</div>
          <div class="ow-hero-breakdown">${br.years} سنة و ${br.months} شهر و ${br.days} يوم</div>
          <div class="ow-hero-date">منذ تاريخ الخطوبة: ${esc(fmtDate(String(eng.getFullYear()) + "-" + pad2(eng.getMonth() + 1) + "-" + pad2(eng.getDate())))}</div>
        </div>
      `;
    } else {
      heroHtml = `
        <div class="ow-hero">
          <div class="ow-hero-label">💞 عالمنا المشترك</div>
          <div class="ow-hero-days" style="font-size:24px;">مرحباً بكما 💗</div>
          <div class="ow-hero-breakdown">لم يتم تحديد تاريخ الخطوبة بعد — يمكن للمدير إضافته من قسم التواريخ الخاصة.</div>
        </div>
      `;
    }

    const nextEvent = upcoming && upcoming.length ? upcoming[0] : null;
    let nextEventHtml = "";
    if (nextEvent) {
      let cTxt = "";
      if (Number(nextEvent.days_until) === 0) cTxt = "🎉 اليوم!";
      else if (Number(nextEvent.days_until) === 1) cTxt = "غداً 🎉";
      else cTxt = "بعد " + nextEvent.days_until + " يوم";
      nextEventHtml = `
        <div class="ow-event-title">${esc(nextEvent.title)}</div>
        <div class="ow-event-date">📅 ${esc(fmtDate(String(nextEvent.next_occurrence || "").slice(0, 10)))}</div>
        <div class="ow-event-count">${esc(cTxt)}</div>
      `;
    } else {
      nextEventHtml = `<p class="ow-card-empty">لا توجد مناسبات قادمة حالياً.</p>`;
    }

    let dailyHtml = "";
    if (data.todayDaily) {
      const reads = Array.isArray(data.todayDaily.daily_message_reads) ? data.todayDaily.daily_message_reads : [];
      const uid = currentUser() ? currentUser().id : null;
      const readByMe = reads.some(function (r) { return r.user_id === uid; });
      dailyHtml = `
        <div class="ow-daily-box">${esc(data.todayDaily.content || "")}</div>
        <div class="ow-daily-meta">${readByMe ? "✅ مقروءة" : "🕒 جديدة"}</div>
      `;
    } else {
      dailyHtml = `<p class="ow-card-empty">لا توجد رسالة لليوم بعد 💌</p>`;
    }

    let memoryHtml = "";
    if (data.latestMemories.length) {
      const m = data.latestMemories[0];
      let thumbUrl = m.cover_url || null;
      if (!thumbUrl && Array.isArray(m.memory_media)) {
        const found = m.memory_media.find(function (x) { return x.media && x.media.resource_type === "image"; });
        if (found) thumbUrl = found.media.url;
      }
      memoryHtml = `
        <div class="ow-memory-row">
          <div class="ow-memory-thumb">${thumbUrl ? `<img src="${esc(thumbUrl)}" alt="">` : "📸"}</div>
          <div class="ow-memory-info">
            <div class="ow-memory-title">${esc(m.title || "ذكرى")}</div>
            <div class="ow-memory-date">📅 ${esc(fmtDate(m.memory_date))}</div>
          </div>
        </div>
      `;
    } else {
      memoryHtml = `<p class="ow-card-empty">لم تُضف ذكريات بعد 📸</p>`;
    }

    let alertsHtml = "";
    if (data.readyCapsules > 0) {
      alertsHtml += `
        <div class="ow-alert">
          <span>⏳ لديك ${data.readyCapsules} كبسولة زمنية جاهزة للفتح!</span>
          <button id="owOpenCapsule">فتح</button>
        </div>
      `;
    }
    if (data.readySurprises > 0) {
      alertsHtml += `
        <div class="ow-alert" style="background:linear-gradient(90deg,#fce7f3,#fbcfe8);color:#9d174d;border-color:#f9a8d4;">
          <span>🎁 لديك ${data.readySurprises} مفاجأة جاهزة!</span>
          <button id="owOpenSurprise">فتح</button>
        </div>
      `;
    }

    rootRef.innerHTML = `
      <div class="ow-wrap">
        <div class="ow-head">
          <h2>❤️ عالمنا</h2>
          <button class="btn-secondary ow-refresh" id="owRefreshBtn">🔄 تحديث</button>
        </div>

        ${heroHtml}

        ${alertsHtml ? `<div style="display:flex;flex-direction:column;gap:8px;">${alertsHtml}</div>` : ""}

        <div class="ow-stats">
          <div class="ow-stat">
            <div class="ow-stat-icon">📸</div>
            <div><div class="ow-stat-val">${data.memoriesCount}</div><div class="ow-stat-lbl">ذكرى</div></div>
          </div>
          <div class="ow-stat">
            <div class="ow-stat-icon">📅</div>
            <div><div class="ow-stat-val">${data.upcomingCount}</div><div class="ow-stat-lbl">مناسبة قادمة</div></div>
          </div>
        </div>

        <div class="ow-card">
          <h3 class="ow-card-title">💌 رسالة اليوم</h3>
          ${dailyHtml}
          <button class="ow-card-btn primary" id="owGoDaily">فتح الرسالة اليومية</button>
        </div>

        <div class="ow-card">
          <h3 class="ow-card-title">📅 أقرب مناسبة</h3>
          ${nextEventHtml}
          <button class="ow-card-btn" id="owGoSpecial">عرض التواريخ الخاصة</button>
        </div>

        <div class="ow-card">
          <h3 class="ow-card-title">📸 أحدث ذكرى</h3>
          ${memoryHtml}
          <button class="ow-card-btn" id="owGoMemories">عرض كل الذكريات</button>
        </div>

        <div class="ow-card">
          <h3 class="ow-card-title">⚡ اختصارات سريعة</h3>
          <div class="ow-shortcuts">
            <button class="ow-shortcut" data-shortcut="chat">
              <span class="ow-shortcut-icon">💬</span><span class="ow-shortcut-lbl">المحادثات</span>
            </button>
            <button class="ow-shortcut" data-shortcut="calendar">
              <span class="ow-shortcut-icon">📅</span><span class="ow-shortcut-lbl">التقويم</span>
            </button>
            <button class="ow-shortcut" data-shortcut="story">
              <span class="ow-shortcut-icon">📖</span><span class="ow-shortcut-lbl">قصتنا</span>
            </button>
            <button class="ow-shortcut" data-shortcut="future">
              <span class="ow-shortcut-icon">🌟</span><span class="ow-shortcut-lbl">مستقبلنا</span>
            </button>
            <button class="ow-shortcut" data-shortcut="shared">
              <span class="ow-shortcut-icon">📝</span><span class="ow-shortcut-lbl">مساحتنا</span>
            </button>
            <button class="ow-shortcut" data-shortcut="time_capsule">
              <span class="ow-shortcut-icon">⏳</span><span class="ow-shortcut-lbl">الكبسولة</span>
            </button>
            <button class="ow-shortcut" data-shortcut="surprise">
              <span class="ow-shortcut-icon">🎁</span><span class="ow-shortcut-lbl">المفاجآت</span>
            </button>
            <button class="ow-shortcut" data-shortcut="daily">
              <span class="ow-shortcut-icon">💌</span><span class="ow-shortcut-lbl">اليومية</span>
            </button>
            <button class="ow-shortcut" data-shortcut="home">
              <span class="ow-shortcut-icon">🏠</span><span class="ow-shortcut-lbl">الرئيسية</span>
            </button>
          </div>
        </div>
      </div>
    `;

    // ربط الأزرار
    rootRef.querySelector("#owRefreshBtn").onclick = function () { reloadAndRender(); };

    const goDaily = rootRef.querySelector("#owGoDaily");
    if (goDaily && window.DailyPro) {
      goDaily.onclick = function () { window.DailyPro.render(rootRef, ctxRef); };
    } else if (goDaily) {
      goDaily.style.display = "none";
    }

    const goSpecial = rootRef.querySelector("#owGoSpecial");
    if (goSpecial && window.SpecialDatesPro) {
      goSpecial.onclick = function () { window.SpecialDatesPro.render(rootRef, ctxRef); };
    } else if (goSpecial) {
      goSpecial.style.display = "none";
    }

    const goMemories = rootRef.querySelector("#owGoMemories");
    if (goMemories && window.MemoriesPro) {
      goMemories.onclick = function () { window.MemoriesPro.render(rootRef, ctxRef); };
    } else if (goMemories) {
      goMemories.style.display = "none";
    }

    const openCapsule = rootRef.querySelector("#owOpenCapsule");
    if (openCapsule && window.TimeCapsulePro) {
      openCapsule.onclick = function () { window.TimeCapsulePro.render(rootRef, ctxRef); };
    }
    const openSurprise = rootRef.querySelector("#owOpenSurprise");
    if (openSurprise && window.SurpriseBoxPro) {
      openSurprise.onclick = function () { window.SurpriseBoxPro.render(rootRef, ctxRef); };
    }

    // الاختصارات
    rootRef.querySelectorAll("[data-shortcut]").forEach(function (btn) {
      btn.onclick = function () {
        const key = btn.getAttribute("data-shortcut");
        if (key === "home") { if (ctxRef && ctxRef.switchView) ctxRef.switchView("home"); return; }
        if (key === "chat" && window.ChatPro) return window.ChatPro.render(rootRef, ctxRef);
        if (key === "memories" && window.MemoriesPro) return window.MemoriesPro.render(rootRef, ctxRef);
        if (key === "calendar" && window.CalendarPro) return window.CalendarPro.render(rootRef, ctxRef);
        if (key === "special_dates" && window.SpecialDatesPro) return window.SpecialDatesPro.render(rootRef, ctxRef);
        if (key === "story" && window.StoryPro) return window.StoryPro.render(rootRef, ctxRef);
        if (key === "future" && window.FuturePro) return window.FuturePro.render(rootRef, ctxRef);
        if (key === "daily" && window.DailyPro) return window.DailyPro.render(rootRef, ctxRef);
        if (key === "shared" && window.SharedPro) return window.SharedPro.render(rootRef, ctxRef);
        if (key === "time_capsule" && window.TimeCapsulePro) return window.TimeCapsulePro.render(rootRef, ctxRef);
        if (key === "surprise" && window.SurpriseBoxPro) return window.SurpriseBoxPro.render(rootRef, ctxRef);
      };
    });
  }

  async function reloadAndRender() {
    if (!rootRef) return;
    rootRef.innerHTML = `<div class="panel"><p>جاري تحديث عالمنا...</p></div>`;
    const res = await loadAll();
    render(res.upcoming);
  }

  window.OurWorldPro = {
    cleanup() {},
    async render(container, ctx) {
      rootRef = container;
      ctxRef = ctx;
      rootRef.innerHTML = `<div class="panel"><p>جاري تحميل عالمنا...</p></div>`;
      const res = await loadAll();
      render(res.upcoming);
    }
  };
})();
