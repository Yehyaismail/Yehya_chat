(function () {
  "use strict";

  if (window.__SPECIAL_DATES_LOADED__) return;
  window.__SPECIAL_DATES_LOADED__ = true;
  if (!window.APP_CONFIG || !window.supabase) return;

  const cfg = window.APP_CONFIG;
  const sb = (window.ChatProSB || window.supabase.createClient(cfg.supabase.url, cfg.supabase.key));

  if (!document.getElementById("special-dates-styles")) {
    const style = document.createElement("style");
    style.id = "special-dates-styles";
    style.textContent = `
      .sd-wrap { display:flex; flex-direction:column; gap:12px; width:100%; min-width:0; }
      .sd-head { display:flex; align-items:center; justify-content:space-between; gap:8px; }
      .sd-head h2 { font-size:19px; font-weight:800; margin:0; color:var(--color-text); }
      .sd-head-actions { display:flex; gap:6px; }
      .sd-add-btn { width:auto; padding:10px 14px; font-size:13px; border-radius:12px; }

      .sd-hero { background:var(--color-brand-gradient); color:#fff; border-radius:20px; padding:20px; box-shadow:var(--shadow-md); position:relative; }
      .sd-hero-label { font-size:12px; opacity:.9; }
      .sd-hero-days { font-size:44px; font-weight:800; line-height:1; margin:6px 0; }
      .sd-hero-unit { font-size:14px; font-weight:700; opacity:.95; }
      .sd-hero-sub { font-size:12px; opacity:.9; margin-top:6px; }
      .sd-hero-edit { position:absolute; top:10px; left:10px; background:rgba(255,255,255,.2); color:#fff; border:none; border-radius:10px; padding:6px 10px; font-family:inherit; font-size:11px; font-weight:700; cursor:pointer; }

      .sd-tabs { display:flex; gap:8px; overflow-x:auto; padding-bottom:2px; }
      .sd-tab { padding:7px 13px; border-radius:999px; border:1px solid var(--color-border); background:var(--color-surface); font-family:inherit; font-size:12px; font-weight:700; color:var(--color-text-muted); cursor:pointer; white-space:nowrap; }
      .sd-tab.active { background:var(--color-brand-primary); color:#fff; border-color:transparent; }

      .sd-grid { display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:10px; }
      .sd-card { min-width:0; background:var(--color-surface); border:1px solid var(--color-border); border-radius:18px; overflow:hidden; box-shadow:var(--shadow-sm); cursor:pointer; display:flex; flex-direction:column; transition:transform .12s; }
      .sd-card:active { transform:scale(.99); }
      .sd-card-media { width:100%; aspect-ratio:16/10; background:var(--color-surface-muted); display:flex; align-items:center; justify-content:center; font-size:38px; position:relative; overflow:hidden; }
      .sd-card-media img { width:100%; height:100%; object-fit:cover; display:block; }
      .sd-card-media .sd-emoji { font-size:44px; }
      .sd-card-rem { position:absolute; top:8px; right:8px; background:rgba(15,23,42,.65); color:#fff; font-size:10px; font-weight:700; padding:3px 8px; border-radius:999px; }
      .sd-card-body { padding:10px 12px 12px; display:flex; flex-direction:column; gap:4px; min-width:0; }
      .sd-card-title { font-size:13px; font-weight:800; color:var(--color-text); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
      .sd-card-date { font-size:11px; color:var(--color-text-muted); }
      .sd-card-countdown { font-size:11px; font-weight:800; color:var(--color-brand-primary); }
      .sd-card-years { font-size:10px; font-weight:700; color:#f59e0b; }

      .sd-empty { text-align:center; padding:24px 14px; color:var(--color-text-muted); font-size:13px; border:1px dashed var(--color-border); border-radius:16px; background:var(--color-surface); }

      .sd-modal-overlay { position:fixed; inset:0; background:rgba(15,23,42,.5); z-index:500; display:flex; align-items:flex-start; justify-content:center; padding:16px; overflow-y:auto; }
      .sd-modal { background:var(--color-surface); width:100%; max-width:460px; border-radius:20px; padding:16px; box-shadow:var(--shadow-lg); margin:auto; }
      .sd-modal h3 { font-size:17px; font-weight:800; margin:0 0 12px; }
      .sd-label { display:block; font-size:12px; font-weight:700; color:var(--color-text-muted); margin:10px 0 4px; }
      .sd-modal .input, .sd-modal select, .sd-modal textarea { margin-bottom:4px; width:100%; }
      .sd-modal textarea { min-height:70px; padding:10px 12px; border:1px solid var(--color-border); border-radius:8px; background:var(--color-surface-muted); font-family:inherit; font-size:14px; color:var(--color-text); resize:vertical; }
      .sd-row2 { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:10px; }
      .sd-check-row { display:flex; align-items:center; gap:8px; margin:10px 0; font-size:13px; font-weight:600; }
      .sd-check-row input { width:18px; height:18px; accent-color:var(--color-brand-primary); }
      .sd-modal-actions { display:flex; gap:8px; margin-top:14px; }
      .sd-modal-actions .btn-primary { flex:1; padding:12px; }
      .sd-modal-actions .btn-secondary { flex:1; }
      .sd-danger-btn { flex:1; background:var(--color-danger); color:#fff; border:none; border-radius:14px; font-family:inherit; font-weight:700; cursor:pointer; padding:12px; }
      .sd-photo-preview { margin-top:6px; max-height:120px; border-radius:10px; overflow:hidden; }
      .sd-photo-preview img { width:100%; height:120px; object-fit:cover; display:block; }
      .sd-small-note { font-size:11px; color:var(--color-text-muted); margin-top:6px; line-height:1.5; }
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
  function todayMidnight() { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
  function dateKey(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
  function parseYMD(str) {
    if (!str) return null;
    const p = String(str).slice(0, 10).split("-").map(Number);
    if (p.length !== 3 || p.some(isNaN)) return null;
    return new Date(p[0], p[1] - 1, p[2]);
  }
  function fmtLongDate(d) { return d.toLocaleDateString("ar-EG", { weekday: "long", year: "numeric", month: "long", day: "numeric" }); }
  function fmtShortDate(d) { return d.toLocaleDateString("ar-EG", { year: "numeric", month: "short", day: "numeric" }); }
  function daysBetween(a, b) { return Math.round((b - a) / 86400000); }
  function diffYMD(from, to) {
    let y = to.getFullYear() - from.getFullYear();
    let m = to.getMonth() - from.getMonth();
    let d = to.getDate() - from.getDate();
    if (d < 0) { m--; const prev = new Date(to.getFullYear(), to.getMonth(), 0).getDate(); d += prev; }
    if (m < 0) { y--; m += 12; }
    return { years: y, months: m, days: d };
  }

  const TYPE_META = {
    anniversary: { label: "ذكرى سنوية", icon: "💞", color: "#ec4899" },
    birthday:    { label: "عيد ميلاد",   icon: "🎂", color: "#f59e0b" },
    milestone:   { label: "إنجاز / محطة", icon: "🏆", color: "#10b981" },
    custom:      { label: "أخرى",         icon: "✨", color: "#7c3aed" }
  };
  const REMINDER_DAYS = [
    { value: 1, label: "قبل يوم" },
    { value: 2, label: "قبل يومين" },
    { value: 3, label: "قبل 3 أيام" },
    { value: 7, label: "قبل أسبوع" }
  ];

  let rootRef = null;
  let ctxData = { user: null, profile: null, permissions: [] };
  let settingsCache = {};
  let datesList = [];
  let filterType = "all";
  let realtimeChannel = null;
  let activeOverlay = null;
  let reloadTimer = null;
  let counterTimer = null;
  let renderedDayKey = "";

  async function loadContext() {
    try {
      const { data: sess } = await sb.auth.getSession();
      const u = sess && sess.session ? sess.session.user : null;
      ctxData.user = u;
      if (!u) return;
      const pRes = await sb.from("profiles").select("*").eq("id", u.id).maybeSingle();
      ctxData.profile = pRes.data || null;
      const permRes = await sb.rpc("get_my_permissions");
      ctxData.permissions = Array.isArray(permRes.data) ? permRes.data : [];
      if (ctxData.profile && ctxData.profile.role === "admin") ctxData.permissions = ["*"];
    } catch (_) {}
  }
  function isAdmin() { return !!(ctxData.profile && ctxData.profile.role === "admin"); }
  function can(perm) {
    if (isAdmin()) return true;
    return (ctxData.permissions || []).includes(perm) || (ctxData.permissions || []).includes("*");
  }

  async function loadSettings() {
    const res = await sb.from("app_settings").select("key,value").in("key", ["engagement", "notifications"]);
    settingsCache = {};
    (res.data || []).forEach(function (r) { settingsCache[r.key] = r.value || {}; });
  }
  function getEngagementDate() {
    const e = settingsCache.engagement || {};
    return e.date ? parseYMD(e.date) : null;
  }

  async function loadDates() {
    const res = await sb.rpc("get_special_dates_summary");
    if (res.error) {
      toast("خطأ في جلب التواريخ: " + res.error.message);
      datesList = [];
      return;
    }
    datesList = res.data || [];
  }

  function unsubscribeRealtime() {
    if (realtimeChannel) { try { sb.removeChannel(realtimeChannel); } catch (_) {} realtimeChannel = null; }
  }
  function subscribeRealtime() {
    unsubscribeRealtime();
    realtimeChannel = sb.channel("special_dates_" + Date.now());
    realtimeChannel.on("postgres_changes", { event: "*", schema: "public", table: "special_dates" }, function () {
      clearTimeout(reloadTimer);
      reloadTimer = setTimeout(async function () { await loadDates(); render(); }, 400);
    });
    realtimeChannel.subscribe();
  }

  function stopCounterTicker() {
    if (counterTimer) { clearInterval(counterTimer); counterTimer = null; }
  }
  function updateCounterDom() {
    const eng = getEngagementDate();
    const daysEl = document.getElementById("sdHeroDays");
    if (!eng || !daysEl) return;
    const today = todayMidnight();
    const total = daysBetween(eng, today);
    const br = diffYMD(eng, today);
    daysEl.textContent = total.toLocaleString("ar-EG");
    const brEl = document.getElementById("sdHeroBreakdown");
    if (brEl) brEl.textContent = br.years + " سنة و " + br.months + " شهر و " + br.days + " يوم";
    const sinceEl = document.getElementById("sdHeroSince");
    if (sinceEl) sinceEl.textContent = "منذ تاريخ الخطوبة: " + fmtShortDate(eng);
  }
  function startCounterTicker() {
    stopCounterTicker();
    counterTimer = setInterval(function () {
      if (!document.getElementById("sdHeroDays")) { stopCounterTicker(); return; }
      const nowKey = dateKey(new Date());
      if (nowKey !== renderedDayKey) {
        renderedDayKey = nowKey;
        loadDates().then(function () { render(); });
        return;
      }
      updateCounterDom();
    }, 30000);
  }

  function sortDates(list) {
    return list.slice().sort(function (a, b) {
      const aUp = a.days_until >= 0;
      const bUp = b.days_until >= 0;
      if (aUp && bUp) return a.days_until - b.days_until;
      if (!aUp && !bUp) return b.days_until - a.days_until;
      return aUp ? -1 : 1;
    });
  }

  function render() {
    if (!rootRef) return;
    const canCreate = can("special_dates.create");
    const engDate = getEngagementDate();
    let heroHtml = "";

    if (engDate) {
      heroHtml = `
        <div class="sd-hero">
          ${isAdmin() ? `<button class="sd-hero-edit" id="sdEditEng">✏️ تعديل</button>` : ""}
          <div class="sd-hero-label">💞 معاً منذ</div>
          <div class="sd-hero-days" id="sdHeroDays">0</div>
          <div class="sd-hero-unit">يوم</div>
          <div class="sd-hero-sub" id="sdHeroBreakdown"></div>
          <div class="sd-hero-sub" id="sdHeroSince"></div>
        </div>
      `;
    } else if (isAdmin()) {
      heroHtml = `
        <div class="sd-hero" style="text-align:center;">
          <div class="sd-hero-label">💞 عدّاد الأيام</div>
          <div class="sd-hero-sub" style="margin:8px 0 12px;">لم يتم تحديد تاريخ الخطوبة بعد</div>
          <button id="sdSetEngBtn" style="background:#fff;color:#7c3aed;border:none;border-radius:12px;padding:10px 16px;font-family:inherit;font-weight:800;cursor:pointer;">تحديد تاريخ الخطوبة</button>
        </div>
      `;
    } else {
      heroHtml = `<div class="sd-hero" style="text-align:center;"><div class="sd-hero-label">💞 معاً منذ</div><div class="sd-hero-sub">تاريخ الخطوبة غير محدد بعد</div></div>`;
    }

    const filtered = sortDates(datesList.filter(function (d) {
      if (filterType === "all") return true;
      return d.date_type === filterType;
    }));

    rootRef.innerHTML = `
      <div class="sd-wrap">
        <div class="sd-head">
          <h2>✨ التواريخ الخاصة</h2>
          <div class="sd-head-actions">
            ${isAdmin() ? `<button class="btn-secondary" id="sdNotifSettings" style="width:auto;padding:8px 12px;font-size:12px;">⚙️ التذكير</button>` : ""}
            ${canCreate ? `<button class="btn-primary sd-add-btn" id="sdAddBtn">+ تاريخ جديد</button>` : ""}
          </div>
        </div>

        ${heroHtml}

        <div class="sd-tabs">
          <button class="sd-tab ${filterType === "all" ? "active" : ""}" data-ftype="all">الكل</button>
          ${Object.keys(TYPE_META).map(function (k) {
            return `<button class="sd-tab ${filterType === k ? "active" : ""}" data-ftype="${k}">${TYPE_META[k].icon} ${TYPE_META[k].label}</button>`;
          }).join("")}
        </div>

        ${filtered.length ? `<div class="sd-grid" id="sdGrid"></div>` : `<div class="sd-empty">لا توجد تواريخ في هذا التصنيف بعد.</div>`}
      </div>
    `;

    const editEng = rootRef.querySelector("#sdEditEng");
    if (editEng) editEng.onclick = openEngagementModal;
    const setEng = rootRef.querySelector("#sdSetEngBtn");
    if (setEng) setEng.onclick = openEngagementModal;
    const notifBtn = rootRef.querySelector("#sdNotifSettings");
    if (notifBtn) notifBtn.onclick = openNotificationsModal;
    const addBtn = rootRef.querySelector("#sdAddBtn");
    if (addBtn) addBtn.onclick = function () { openForm(null); };

    rootRef.querySelectorAll("[data-ftype]").forEach(function (b) {
      b.onclick = function () { filterType = b.getAttribute("data-ftype"); render(); };
    });

    const grid = rootRef.querySelector("#sdGrid");
    if (grid) {
      filtered.forEach(function (d) {
        const meta = TYPE_META[d.date_type] || TYPE_META.custom;
        const orig = parseYMD(d.date);
        let countdownTxt = "";
        if (d.days_until > 1) countdownTxt = "بعد " + d.days_until + " يوم";
        else if (d.days_until === 1) countdownTxt = "غداً 🎉";
        else if (d.days_until === 0) countdownTxt = "اليوم 🎉";
        else countdownTxt = "مضى " + Math.abs(d.days_until) + " يوم";
        const yearsTxt = (d.years_since && d.years_since >= 1) ? "🎉 " + d.years_since + " سنة" : "";

        const card = document.createElement("div");
        card.className = "sd-card";
        card.innerHTML = `
          <div class="sd-card-media" style="${d.photo_url ? "" : "background:" + meta.color + "22;"}">
            ${d.photo_url ? `<img src="${esc(d.photo_url)}" alt="">` : `<span class="sd-emoji">${meta.icon}</span>`}
            ${d.reminder_enabled ? `<span class="sd-card-rem">🔔 ${d.reminder_days_before} يوم</span>` : ""}
          </div>
          <div class="sd-card-body">
            <div class="sd-card-title">${meta.icon} ${esc(d.title)}</div>
            <div class="sd-card-date">${orig ? esc(fmtShortDate(orig)) : ""}</div>
            <div class="sd-card-countdown">${esc(countdownTxt)}</div>
            ${yearsTxt ? `<div class="sd-card-years">${esc(yearsTxt)}</div>` : ""}
          </div>
        `;
        card.onclick = function () { openDetail(d); };
        grid.appendChild(card);
      });
    }

    updateCounterDom();
    startCounterTicker();
  }

  function closeOverlay() {
    if (activeOverlay) { try { activeOverlay.remove(); } catch (_) {} activeOverlay = null; }
  }

  function openEngagementModal() {
    if (!isAdmin()) { toast("للمدير فقط"); return; }
    closeOverlay();
    const cur = getEngagementDate();
    const val = cur ? dateKey(cur) : "";
    const overlay = document.createElement("div");
    overlay.className = "sd-modal-overlay";
    overlay.innerHTML = `
      <div class="sd-modal">
        <h3>💞 تاريخ الخطوبة</h3>
        <div class="sd-small-note">سيتم حساب عدد الأيام تلقائياً منذ هذا التاريخ، ويزداد العدّاد يوماً كل يوم.</div>
        <label class="sd-label">تاريخ الخطوبة</label>
        <input class="input" type="date" id="engDateInput" value="${esc(val)}">
        <div class="sd-modal-actions">
          <button class="btn-primary" id="engSave">حفظ</button>
          <button class="btn-secondary" id="engCancel">إلغاء</button>
        </div>
      </div>
    `;
    overlay.onclick = function (e) { if (e.target === overlay) closeOverlay(); };
    overlay.querySelector("#engCancel").onclick = closeOverlay;
    overlay.querySelector("#engSave").onclick = async function () {
      const v = overlay.querySelector("#engDateInput").value || null;
      const { error } = await sb.from("app_settings").upsert(
        { key: "engagement", value: { date: v } },
        { onConflict: "key" }
      );
      if (error) { toast("خطأ: " + error.message); return; }
      closeOverlay();
      toast(v ? "تم حفظ تاريخ الخطوبة ✅" : "تم مسح تاريخ الخطوبة");
      await loadSettings();
      render();
    };
    document.body.appendChild(overlay);
    activeOverlay = overlay;
  }

  function openNotificationsModal() {
    if (!isAdmin()) { toast("للمدير فقط"); return; }
    closeOverlay();
    const cfgNotif = settingsCache.notifications || {};
    const emails = Array.isArray(cfgNotif.email_to) ? cfgNotif.email_to.join(", ") : "";
    const enabled = cfgNotif.enabled !== false;

    const overlay = document.createElement("div");
    overlay.className = "sd-modal-overlay";
    overlay.innerHTML = `
      <div class="sd-modal">
        <h3>⚙️ إعدادات التذكير البريدي</h3>
        <div class="sd-small-note">
          التذكير يُرسل تلقائياً كل يوم عبر GitHub Actions قبل المناسبة بعدد الأيام المحدد في كل تاريخ.
          تأكد من إضافة الأسرار في مستودع GitHub: GMAIL_USER و GMAIL_APP_PASSWORD و SUPABASE_URL و SUPABASE_SERVICE_ROLE_KEY.
        </div>
        <label class="sd-check-row">
          <input type="checkbox" id="notifEnabled" ${enabled ? "checked" : ""}> تفعيل التذكير البريدي
        </label>
        <label class="sd-label">البريد الإلكتروني للمستلمين (افصل بينها بفاصلة)</label>
        <input class="input" id="notifEmails" value="${esc(emails)}" placeholder="example1@gmail.com, example2@gmail.com">
        <div class="sd-modal-actions">
          <button class="btn-primary" id="notifSave">حفظ</button>
          <button class="btn-secondary" id="notifCancel">إلغاء</button>
        </div>
      </div>
    `;
    overlay.onclick = function (e) { if (e.target === overlay) closeOverlay(); };
    overlay.querySelector("#notifCancel").onclick = closeOverlay;
    overlay.querySelector("#notifSave").onclick = async function () {
      const en = overlay.querySelector("#notifEnabled").checked;
      const list = overlay.querySelector("#notifEmails").value.split(/[,\n]/).map(function (s) { return s.trim(); }).filter(Boolean);
      const { error } = await sb.from("app_settings").upsert(
        { key: "notifications", value: { enabled: en, email_to: list } },
        { onConflict: "key" }
      );
      if (error) { toast("خطأ: " + error.message); return; }
      closeOverlay();
      toast("تم حفظ إعدادات التذكير ✅");
      await loadSettings();
    };
    document.body.appendChild(overlay);
    activeOverlay = overlay;
  }

  function openDetail(d) {
    closeOverlay();
    const meta = TYPE_META[d.date_type] || TYPE_META.custom;
    const orig = parseYMD(d.date);
    const next = parseYMD(d.next_occurrence);
    const canUpdate = can("special_dates.update");
    const canDelete = can("special_dates.delete");

    let untilTxt = "";
    if (d.days_until > 1) untilTxt = "بعد " + d.days_until + " يوم";
    else if (d.days_until === 1) untilTxt = "غداً 🎉";
    else if (d.days_until === 0) untilTxt = "اليوم 🎉";
    else untilTxt = "مضى " + Math.abs(d.days_until) + " يوم";

    const overlay = document.createElement("div");
    overlay.className = "sd-modal-overlay";
    overlay.innerHTML = `
      <div class="sd-modal">
        ${d.photo_url ? `<div class="sd-photo-preview"><img src="${esc(d.photo_url)}" alt=""></div>` : ""}
        <h3 style="margin-top:${d.photo_url ? "10px" : "0"};">${meta.icon} ${esc(d.title)}</h3>
        <div style="font-size:13px;color:var(--color-text-muted);display:flex;flex-direction:column;gap:6px;">
          <div>📅 التاريخ: ${orig ? esc(fmtLongDate(orig)) : esc(d.date)}</div>
          <div>🏷️ النوع: ${esc(meta.label)}${d.is_yearly ? " • 🔁 يتكرر سنوياً" : ""}</div>
          <div>⏳ الموعد القادم: ${next ? esc(fmtShortDate(next)) : "-"} (${esc(untilTxt)})</div>
          <div>💞 مضى منذ هذا التاريخ: ${d.days_since} يوم</div>
          ${d.years_since >= 1 ? `<div>🏆 سنوات: ${d.years_since}</div>` : ""}
          ${d.reminder_enabled ? `<div>🔔 تذكير بريدي قبل ${d.reminder_days_before} يوم</div>` : ""}
        </div>
        ${d.description ? `<p style="font-size:13px;margin-top:10px;white-space:pre-wrap;">${esc(d.description)}</p>` : ""}
        <div class="sd-modal-actions">
          ${canUpdate ? `<button class="btn-secondary" id="sdEdit">✏️ تعديل</button>` : ""}
          ${canDelete ? `<button class="sd-danger-btn" id="sdDelete">🗑️ حذف</button>` : ""}
          <button class="btn-secondary" id="sdClose">إغلاق</button>
        </div>
      </div>
    `;
    overlay.onclick = function (e) { if (e.target === overlay) closeOverlay(); };
    overlay.querySelector("#sdClose").onclick = closeOverlay;
    const editBtn = overlay.querySelector("#sdEdit");
    if (editBtn) editBtn.onclick = function () { closeOverlay(); openForm(d); };
    const delBtn = overlay.querySelector("#sdDelete");
    if (delBtn) delBtn.onclick = async function () {
      if (!confirm("حذف هذا التاريخ نهائياً؟")) return;
      const { error } = await sb.from("special_dates").delete().eq("id", d.id);
      if (error) { toast("خطأ: " + error.message); return; }
      closeOverlay();
      toast("تم حذف التاريخ ✅");
      await loadDates();
      render();
    };
    document.body.appendChild(overlay);
    activeOverlay = overlay;
  }

  function openForm(d) {
    const isEdit = !!d;
    if (isEdit && !can("special_dates.update")) { toast("التعديل للمدير فقط"); return; }
    if (!isEdit && !can("special_dates.create")) { toast("الإضافة للمدير فقط"); return; }

    closeOverlay();
    const m = d || {
      title: "",
      date: dateKey(todayMidnight()),
      date_type: "anniversary",
      is_yearly: true,
      description: "",
      photo_url: "",
      reminder_enabled: true,
      reminder_days_before: 1
    };
    let pendingFile = null;

    const overlay = document.createElement("div");
    overlay.className = "sd-modal-overlay";
    overlay.innerHTML = `
      <div class="sd-modal">
        <h3>${isEdit ? "✏️ تعديل التاريخ" : "✨ إضافة تاريخ خاص"}</h3>

        <label class="sd-label">العنوان *</label>
        <input class="input" id="sdTitle" value="${esc(m.title || "")}" placeholder="مثال: عيد ميلادها 🎂">

        <div class="sd-row2">
          <div>
            <label class="sd-label">التاريخ *</label>
            <input class="input" type="date" id="sdDate" value="${esc((m.date || "").slice(0, 10))}">
          </div>
          <div>
            <label class="sd-label">النوع</label>
            <select class="input" id="sdType">
              ${Object.keys(TYPE_META).map(function (k) {
                return `<option value="${k}" ${m.date_type === k ? "selected" : ""}>${TYPE_META[k].icon} ${TYPE_META[k].label}</option>`;
              }).join("")}
            </select>
          </div>
        </div>

        <label class="sd-check-row">
          <input type="checkbox" id="sdYearly" ${m.is_yearly ? "checked" : ""}> يتكرر سنوياً
        </label>

        <label class="sd-label">صورة (اختياري)</label>
        <input type="file" class="input" id="sdPhoto" accept="image/*">
        <div class="sd-photo-preview" id="sdPhotoPreview">
          ${m.photo_url ? `<img src="${esc(m.photo_url)}" alt="">` : ""}
        </div>

        <label class="sd-label">الوصف (اختياري)</label>
        <textarea id="sdDesc" placeholder="تفاصيل عن هذه المناسبة...">${esc(m.description || "")}</textarea>

        <label class="sd-check-row">
          <input type="checkbox" id="sdRemEnabled" ${m.reminder_enabled ? "checked" : ""}> تفعيل التذكير البريدي
        </label>

        <label class="sd-label">التذكير قبل</label>
        <select class="input" id="sdRemDays">
          ${REMINDER_DAYS.map(function (r) {
            return `<option value="${r.value}" ${Number(m.reminder_days_before) === r.value ? "selected" : ""}>${r.label}</option>`;
          }).join("")}
        </select>

        <div class="sd-modal-actions">
          <button class="btn-primary" id="sdSave">${isEdit ? "حفظ التعديلات" : "حفظ التاريخ"}</button>
          <button class="btn-secondary" id="sdCancel">إلغاء</button>
        </div>
      </div>
    `;
    overlay.onclick = function (e) { if (e.target === overlay) closeOverlay(); };
    overlay.querySelector("#sdCancel").onclick = closeOverlay;

    const typeSel = overlay.querySelector("#sdType");
    const yearlyChk = overlay.querySelector("#sdYearly");
    typeSel.onchange = function () {
      if (typeSel.value === "birthday" || typeSel.value === "anniversary") yearlyChk.checked = true;
    };

    const fileInput = overlay.querySelector("#sdPhoto");
    const preview = overlay.querySelector("#sdPhotoPreview");
    fileInput.onchange = function () {
      const f = fileInput.files && fileInput.files[0];
      pendingFile = f || null;
      if (f) {
        const url = URL.createObjectURL(f);
        preview.innerHTML = `<img src="${url}" alt="">`;
      }
    };

    const saveBtn = overlay.querySelector("#sdSave");
    saveBtn.onclick = async function () {
      const title = overlay.querySelector("#sdTitle").value.trim();
      const dateVal = overlay.querySelector("#sdDate").value;
      const date_type = typeSel.value;
      const is_yearly = yearlyChk.checked;
      const description = overlay.querySelector("#sdDesc").value.trim();
      const reminder_enabled = overlay.querySelector("#sdRemEnabled").checked;
      const reminder_days_before = Number(overlay.querySelector("#sdRemDays").value || 1);
      let photo_url = m.photo_url || null;

      if (!title) { toast("اكتب عنوان التاريخ"); return; }
      if (!dateVal) { toast("حدد التاريخ"); return; }

      saveBtn.disabled = true;
      const oldTxt = saveBtn.textContent;
      saveBtn.textContent = "جاري الحفظ...";

      try {
        if (pendingFile) {
          saveBtn.textContent = "جاري رفع الصورة...";
          const uploaded = await window.DriveMedia.uploadPrivateOrThrow(pendingFile);
          photo_url = uploaded.url;
          try {
            await sb.from("media").insert({
              message_id: null,
              owner_id: ctxData.user.id,
              cloudinary_public_id: uploaded.cloudinary_public_id,
              resource_type: uploaded.resource_type,
              url: uploaded.url,
              mime: uploaded.mime,
              size_bytes: uploaded.size_bytes,
              width: uploaded.width,
              height: uploaded.height,
              duration_seconds: uploaded.duration_seconds,
              original_filename: uploaded.original_filename,
              folder: uploaded.folder
            });
          } catch (_) {}
        }

        const payload = {
          title,
          date: dateVal,
          date_type,
          is_yearly,
          description: description || null,
          photo_url,
          reminder_enabled,
          reminder_days_before
        };

        let error;
        if (isEdit) {
          const res = await sb.from("special_dates").update(payload).eq("id", d.id);
          error = res.error;
        } else {
          const res = await sb.from("special_dates").insert({ ...payload, created_by: ctxData.user.id });
          error = res.error;
        }
        if (error) throw error;

        closeOverlay();
        toast(isEdit ? "تم حفظ التعديلات ✅" : "تمت إضافة التاريخ ✅");
        await loadDates();
        render();
      } catch (err) {
        toast("خطأ: " + (err.message || err));
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = oldTxt;
      }
    };

    document.body.appendChild(overlay);
    activeOverlay = overlay;
  }

  /* ===== Auto-hook into app.js cards & drawer ===== */
  document.addEventListener("click", function (e) {
    const card = e.target && e.target.closest ? e.target.closest(".sec-card") : null;
    if (card) {
      const title = (card.querySelector(".sec-title") || {}).textContent || "";
      const icon = (card.querySelector(".sec-icon") || {}).textContent || "";
      const isSpecial = icon.includes("✨") || title.includes("التواريخ الخاصة") || title.toLowerCase().includes("special");
      if (isSpecial) {
        e.preventDefault();
        e.stopImmediatePropagation();
        const main = document.getElementById("mainContent");
        if (main) window.SpecialDatesPro.render(main);
        return;
      } else {
        window.SpecialDatesPro.cleanup();
      }
    }
    const drawerItem = e.target && e.target.closest ? e.target.closest(".drawer-item") : null;
    if (drawerItem) window.SpecialDatesPro.cleanup();
  }, true);

  window.SpecialDatesPro = {
    cleanup() {
      unsubscribeRealtime();
      stopCounterTicker();
      closeOverlay();
    },
    async render(container) {
      rootRef = container;
      unsubscribeRealtime();
      stopCounterTicker();
      closeOverlay();
      rootRef.innerHTML = `<div class="panel"><p>جاري تحميل التواريخ الخاصة...</p></div>`;
      await loadContext();
      await Promise.all([loadSettings(), loadDates()]);
      renderedDayKey = dateKey(new Date());
      render();
      subscribeRealtime();
    }
  };
})();
