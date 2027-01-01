// ============================================================================
// js/guide.js — دليل الاستخدام (Guide 📖)
// ============================================================================
(function () {
  "use strict";

  if (window.__GUIDE_PRO_LOADED__) return;
  window.__GUIDE_PRO_LOADED__ = true;
  if (!window.APP_CONFIG || !window.supabase) return;

  const cfg = window.APP_CONFIG;
  const sb = (window.ChatProSB || window.supabase.createClient(cfg.supabase.url, cfg.supabase.key));

  /* ===== Styles ===== */
  if (!document.getElementById("guide-pro-styles")) {
    const style = document.createElement("style");
    style.id = "guide-pro-styles";
    style.textContent = `
      .gd-wrap { display:flex; flex-direction:column; gap:12px; width:100%; min-width:0; }
      .gd-head { display:flex; align-items:center; justify-content:space-between; gap:8px; }
      .gd-head h2 { font-size:19px; font-weight:800; margin:0; color:var(--color-text); }
      .gd-add-btn { width:auto; padding:10px 14px; font-size:13px; border-radius:12px; }
      .gd-intro { background:var(--color-brand-gradient); color:#fff; padding:16px; border-radius:18px; box-shadow:var(--shadow-md); }
      .gd-intro h3 { margin:0 0 4px; font-size:17px; font-weight:800; }
      .gd-intro p { margin:0; font-size:12px; opacity:.92; line-height:1.6; }
      .gd-search { position:relative; }
      .gd-search input { width:100%; padding:12px 40px 12px 14px; border-radius:14px; border:1.5px solid var(--color-border); background:var(--color-surface); font-family:inherit; font-size:14px; outline:none; color:var(--color-text); }
      .gd-search input:focus { border-color:var(--color-brand-primary); }
      .gd-search .icon { position:absolute; right:12px; top:50%; transform:translateY(-50%); opacity:.6; }
      .gd-tabs { display:flex; gap:8px; overflow-x:auto; padding-bottom:4px; }
      .gd-tab { padding:7px 14px; border-radius:999px; border:1px solid var(--color-border); background:var(--color-surface); font-family:inherit; font-size:12px; font-weight:700; color:var(--color-text-muted); cursor:pointer; white-space:nowrap; }
      .gd-tab.active { background:var(--color-brand-primary); color:#fff; border-color:transparent; }
      .gd-list { display:flex; flex-direction:column; gap:12px; }
      .gd-card { background:var(--color-surface); border:1px solid var(--color-border); border-radius:16px; box-shadow:var(--shadow-sm); overflow:hidden; }
      .gd-card-head { display:flex; align-items:center; gap:12px; padding:14px; cursor:pointer; }
      .gd-icon { width:48px; height:48px; border-radius:14px; background:var(--color-surface-muted); display:flex; align-items:center; justify-content:center; font-size:24px; flex-shrink:0; }
      .gd-info { flex:1; min-width:0; }
      .gd-title { font-size:14px; font-weight:800; margin-bottom:2px; color:var(--color-text); }
      .gd-desc { font-size:11px; color:var(--color-text-muted); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
      .gd-arrow { font-size:18px; color:var(--color-text-muted); transition:transform .2s; }
      .gd-card.open .gd-arrow { transform:rotate(-90deg); }
      .gd-body { max-height:0; overflow:hidden; transition:max-height .3s ease; }
      .gd-card.open .gd-body { max-height:2500px; }
      .gd-inner { padding:14px; border-top:1px solid var(--color-border); }
      .gd-mock { background:var(--color-surface-muted); border-radius:12px; padding:12px; display:flex; justify-content:center; margin-bottom:12px; border:1px dashed var(--color-border); }
      .gd-mock img, .gd-mock svg { max-width:100%; border-radius:10px; display:block; }
      .gd-steps-title { font-size:13px; font-weight:800; margin-bottom:8px; color:var(--color-brand-primary); }
      .gd-steps { list-style:none; display:flex; flex-direction:column; gap:8px; margin:0 0 10px 0; padding:0; }
      .gd-steps li { display:flex; align-items:flex-start; gap:10px; font-size:12px; line-height:1.6; color:var(--color-text); }
      .gd-steps li .num { width:22px; height:22px; border-radius:50%; background:var(--color-brand-primary); color:#fff; font-size:11px; font-weight:800; display:flex; align-items:center; justify-content:center; flex-shrink:0; margin-top:1px; }
      .gd-tip { background:#fef3c7; color:#92400e; border-radius:10px; padding:10px 12px; font-size:11px; font-weight:600; margin-top:8px; line-height:1.6; }
      .gd-empty { text-align:center; padding:24px; color:var(--color-text-muted); font-size:13px; border:1px dashed var(--color-border); border-radius:16px; background:var(--color-surface); }
      .gd-actions { display:flex; gap:8px; margin-top:12px; padding-top:10px; border-top:1px dashed var(--color-border); }
      .gd-small-btn { padding:7px 12px; border-radius:10px; border:1px solid var(--color-border); background:var(--color-surface-muted); font-family:inherit; font-size:11px; font-weight:700; cursor:pointer; color:var(--color-text); }
      .gd-small-btn.danger { background:#fee2e2; color:#991b1b; border-color:#fecaca; }

      .gd-modal-overlay { position:fixed; inset:0; background:rgba(15,23,42,.5); z-index:500; display:flex; align-items:flex-start; justify-content:center; padding:16px; overflow-y:auto; }
      .gd-modal { background:var(--color-surface); width:100%; max-width:480px; border-radius:20px; padding:16px; box-shadow:var(--shadow-lg); margin:auto; }
      .gd-modal h3 { font-size:17px; font-weight:800; margin:0 0 12px; }
      .gd-label { display:block; font-size:12px; font-weight:700; color:var(--color-text-muted); margin:10px 0 4px; }
      .gd-modal .input, .gd-modal select, .gd-modal textarea { width:100%; margin-bottom:4px; }
      .gd-modal textarea { min-height:90px; padding:10px 12px; border:1px solid var(--color-border); border-radius:8px; background:var(--color-surface-muted); font-family:inherit; font-size:14px; color:var(--color-text); resize:vertical; }
      .gd-row2 { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:10px; }
      .gd-modal-actions { display:flex; gap:8px; margin-top:14px; }
      .gd-modal-actions .btn-primary { flex:1; padding:12px; }
      .gd-modal-actions .btn-secondary { flex:1; }
      .gd-img-preview { margin-top:6px; border-radius:10px; overflow:hidden; max-height:140px; }
      .gd-img-preview img { width:100%; height:140px; object-fit:cover; display:block; }
    `;
    document.head.appendChild(style);
  }

  /* ===== Helpers ===== */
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

  const SECTION_LABELS = {
    intro: "🚀 البداية", chat: "💬 المحادثات", memories: "📸 الذكريات",
    calendar: "📅 التقويم", special_dates: "✨ التواريخ", story: "📖 قصتنا",
    future: "🌟 مستقبلنا", daily: "💌 اليومية", shared: "📝 المساحة",
    time_capsule: "⏳ الكبسولة", surprise: "🎁 المفاجآت", admin: "⚙️ الإدارة"
  };

  function svgMock(key) {
    const svgs = {
      intro: `<svg width="220" height="140" viewBox="0 0 220 140"><rect width="220" height="140" rx="12" fill="#faf7ff"/><rect x="14" y="14" width="192" height="42" rx="12" fill="url(#gA)"/><defs><linearGradient id="gA" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8b5cf6"/><stop offset="1" stop-color="#7c3aed"/></linearGradient></defs><text x="190" y="40" font-size="12" fill="#fff" text-anchor="end" font-family="Cairo">Our World</text><rect x="14" y="66" width="90" height="58" rx="10" fill="#fff" stroke="#ede9fe"/><text x="59" y="99" font-size="20" text-anchor="middle">💬</text><rect x="116" y="66" width="90" height="58" rx="10" fill="#fff" stroke="#ede9fe"/><text x="161" y="99" font-size="20" text-anchor="middle">📸</text></svg>`,
      chat: `<svg width="220" height="140" viewBox="0 0 220 140"><rect width="220" height="140" rx="12" fill="#faf7ff"/><circle cx="24" cy="26" r="12" fill="#8b5cf6"/><rect x="42" y="18" width="80" height="8" rx="4" fill="#1e1b4b" opacity=".8"/><rect x="20" y="56" width="120" height="26" rx="13" fill="#fff" stroke="#ede9fe"/><text x="30" y="73" font-size="10" fill="#1e1b4b" font-family="Cairo">مرحباً يا قلبي 💗</text><rect x="80" y="90" width="120" height="26" rx="13" fill="url(#gA)"/><text x="90" y="107" font-size="10" fill="#fff" font-family="Cairo">أهلاً بك 💕</text></svg>`,
      memories: `<svg width="220" height="140" viewBox="0 0 220 140"><rect width="220" height="140" rx="12" fill="#faf7ff"/><rect x="14" y="14" width="90" height="60" rx="10" fill="#ec4899" opacity=".85"/><rect x="116" y="14" width="90" height="60" rx="10" fill="#8b5cf6" opacity=".85"/><rect x="14" y="82" width="90" height="44" rx="10" fill="#f59e0b" opacity=".85"/><rect x="116" y="82" width="90" height="44" rx="10" fill="#10b981" opacity=".85"/></svg>`,
      calendar: `<svg width="220" height="140" viewBox="0 0 220 140"><rect width="220" height="140" rx="12" fill="#faf7ff"/><rect x="14" y="14" width="192" height="24" rx="8" fill="#7c3aed"/><text x="110" y="31" font-size="11" fill="#fff" text-anchor="middle" font-family="Cairo">ديسمبر 2026</text><g fill="#ede9fe">${Array.from({length:21},(_,i)=>`<rect x="${16+(i%7)*27}" y="${46+Math.floor(i/7)*22}" width="20" height="16" rx="4"/>`).join("")}</g><rect x="16" y="68" width="20" height="16" rx="4" fill="#7c3aed"/></svg>`,
      special_dates: `<svg width="220" height="140" viewBox="0 0 220 140"><rect width="220" height="140" rx="12" fill="#faf7ff"/><rect x="14" y="14" width="192" height="60" rx="14" fill="url(#gB)"/><defs><linearGradient id="gB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b5cf6"/><stop offset="1" stop-color="#ec4899"/></linearGradient></defs><text x="190" y="34" font-size="9" fill="#fff" text-anchor="end" font-family="Cairo">💞 معاً منذ</text><text x="190" y="60" font-size="22" fill="#fff" text-anchor="end" font-weight="800" font-family="Cairo">380</text><text x="190" y="70" font-size="9" fill="#fff" text-anchor="end" font-family="Cairo">يوم</text><rect x="14" y="82" width="92" height="46" rx="10" fill="#fff" stroke="#ede9fe"/><text x="60" y="102" font-size="10" text-anchor="middle" font-family="Cairo" fill="#1e1b4b">🎂 عيد ميلاد</text><rect x="114" y="82" width="92" height="46" rx="10" fill="#fff" stroke="#ede9fe"/><text x="160" y="102" font-size="10" text-anchor="middle" font-family="Cairo" fill="#1e1b4b">💞 ذكرى</text></svg>`,
      story: `<svg width="220" height="140" viewBox="0 0 220 140"><rect width="220" height="140" rx="12" fill="#faf7ff"/><rect x="14" y="14" width="192" height="30" rx="10" fill="#8b5cf6" opacity=".9"/><text x="190" y="34" font-size="11" fill="#fff" text-anchor="end" font-family="Cairo">الفصل الأول</text><rect x="14" y="52" width="192" height="30" rx="10" fill="#ec4899" opacity=".85"/><text x="190" y="72" font-size="11" fill="#fff" text-anchor="end" font-family="Cairo">الفصل الثاني</text><rect x="14" y="90" width="192" height="30" rx="10" fill="#f59e0b" opacity=".85"/><text x="190" y="110" font-size="11" fill="#fff" text-anchor="end" font-family="Cairo">الفصل الثالث</text></svg>`,
      future: `<svg width="220" height="140" viewBox="0 0 220 140"><rect width="220" height="140" rx="12" fill="#faf7ff"/><rect x="14" y="14" width="92" height="56" rx="10" fill="#fff" stroke="#ede9fe"/><text x="60" y="42" font-size="11" text-anchor="middle" font-family="Cairo" fill="#1e1b4b">🌠 حلم</text><rect x="22" y="54" width="76" height="6" rx="3" fill="#ede9fe"/><rect x="22" y="54" width="46" height="6" rx="3" fill="#8b5cf6"/><rect x="114" y="14" width="92" height="56" rx="10" fill="#fff" stroke="#ede9fe"/><text x="160" y="42" font-size="11" text-anchor="middle" font-family="Cairo" fill="#1e1b4b">🎯 هدف</text><rect x="122" y="54" width="76" height="6" rx="3" fill="#ede9fe"/><rect x="122" y="54" width="30" height="6" rx="3" fill="#ec4899"/><rect x="14" y="78" width="192" height="46" rx="10" fill="#fff" stroke="#ede9fe"/><text x="190" y="106" font-size="11" text-anchor="end" font-family="Cairo" fill="#1e1b4b">📍 مكان نزوره</text></svg>`,
      daily: `<svg width="220" height="140" viewBox="0 0 220 140"><rect width="220" height="140" rx="12" fill="#faf7ff"/><rect x="20" y="20" width="180" height="100" rx="16" fill="url(#gC)"/><defs><linearGradient id="gC" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c3aed"/><stop offset="1" stop-color="#ec4899"/></linearGradient></defs><text x="190" y="44" font-size="11" fill="#fff" text-anchor="end" font-family="Cairo">💌 رسالة اليوم</text><text x="190" y="76" font-size="15" fill="#fff" text-anchor="end" font-weight="700" font-family="Cairo">صباح الخير يا قلبي</text><text x="190" y="100" font-size="10" fill="#fff" text-anchor="end" opacity=".85" font-family="Cairo">✍️ من: الإدارة</text></svg>`,
      shared: `<svg width="220" height="140" viewBox="0 0 220 140"><rect width="220" height="140" rx="12" fill="#faf7ff"/><rect x="14" y="14" width="192" height="40" rx="10" fill="#fff" stroke="#ede9fe"/><circle cx="34" cy="34" r="8" fill="#8b5cf6"/><text x="26" y="38" font-size="9" fill="#fff" text-anchor="middle">✓</text><text x="50" y="38" font-size="11" font-family="Cairo" fill="#1e1b4b">حجز القاعة</text><rect x="14" y="60" width="192" height="40" rx="10" fill="#fff" stroke="#ede9fe"/><circle cx="34" cy="80" r="8" fill="#ede9fe"/><text x="50" y="84" font-size="11" font-family="Cairo" fill="#1e1b4b">اختيار الدعوات</text><rect x="14" y="106" width="192" height="24" rx="10" fill="#f9f5ff"/><text x="190" y="122" font-size="10" text-anchor="end" font-family="Cairo" fill="#6b7280">+ إضافة عنصر...</text></svg>`,
      time_capsule: `<svg width="220" height="140" viewBox="0 0 220 140"><rect width="220" height="140" rx="12" fill="#faf7ff"/><rect x="14" y="14" width="192" height="60" rx="14" fill="#1e1b4b"/><text x="110" y="42" font-size="26" text-anchor="middle">🔒</text><text x="110" y="66" font-size="11" fill="#fff" text-anchor="middle" font-family="Cairo">هذه الكبسولة مقفلة</text><rect x="40" y="84" width="140" height="22" rx="11" fill="#fef3c7"/><text x="110" y="99" font-size="10" text-anchor="middle" font-family="Cairo" fill="#92400e">بعد 42 يوم</text><text x="110" y="126" font-size="10" fill="#6b7280" text-anchor="middle" font-family="Cairo">📅 تُفتح: 2027</text></svg>`,
      surprise: `<svg width="220" height="140" viewBox="0 0 220 140"><rect width="220" height="140" rx="12" fill="#faf7ff"/><rect x="20" y="20" width="180" height="100" rx="16" fill="url(#gD)"/><defs><linearGradient id="gD" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f59e0b"/><stop offset="1" stop-color="#ec4899"/></linearGradient></defs><text x="110" y="78" font-size="44" text-anchor="middle">🎁</text><text x="110" y="104" font-size="11" fill="#fff" text-anchor="middle" font-family="Cairo">مفاجأة جديدة!</text></svg>`,
      admin: `<svg width="220" height="140" viewBox="0 0 220 140"><rect width="220" height="140" rx="12" fill="#faf7ff"/><rect x="14" y="14" width="192" height="28" rx="10" fill="#7c3aed"/><text x="190" y="33" font-size="11" fill="#fff" text-anchor="end" font-family="Cairo">⚙️ لوحة الإدارة</text><rect x="14" y="50" width="92" height="34" rx="8" fill="#fff" stroke="#ede9fe"/><text x="60" y="71" font-size="10" text-anchor="middle" font-family="Cairo" fill="#1e1b4b">النصوص</text><rect x="114" y="50" width="92" height="34" rx="8" fill="#fff" stroke="#ede9fe"/><text x="160" y="71" font-size="10" text-anchor="middle" font-family="Cairo" fill="#1e1b4b">الألوان</text><rect x="14" y="92" width="92" height="34" rx="8" fill="#fff" stroke="#ede9fe"/><text x="60" y="113" font-size="10" text-anchor="middle" font-family="Cairo" fill="#1e1b4b">الأقسام</text><rect x="114" y="92" width="92" height="34" rx="8" fill="#fff" stroke="#ede9fe"/><text x="160" y="113" font-size="10" text-anchor="middle" font-family="Cairo" fill="#1e1b4b">الصلاحيات</text></svg>`
    };
    return svgs[key] || `<svg width="220" height="140" viewBox="0 0 220 140"><rect width="220" height="140" rx="12" fill="#faf7ff"/><text x="110" y="78" font-size="40" text-anchor="middle">📖</text></svg>`;
  }

  /* ===== State ===== */
  let rootRef = null;
  let ctxRef = null;
  let items = [];
  let filterKey = "all";
  let searchQuery = "";
  let openIds = new Set();
  let channel = null;
  let reloadTimer = null;
  let activeOverlay = null;

  function currentUser() {
    return ctxRef && ctxRef.state && ctxRef.state.user ? ctxRef.state.user : null;
  }
  function canEdit() {
    if (!ctxRef) return false;
    if (ctxRef.state.profile && ctxRef.state.profile.role === "admin") return true;
    if (ctxRef.can) return ctxRef.can("guide.create") || ctxRef.can("guide.update");
    return false;
  }

  async function loadItems() {
    const res = await sb.from("guide_items").select("*").order("sort_order", { ascending: true });
    if (res.error) {
      toast("خطأ في تحميل الدليل: " + res.error.message);
      items = [];
      return;
    }
    items = res.data || [];
  }

  function closeOverlay() {
    if (activeOverlay) { try { activeOverlay.remove(); } catch (_) {} activeOverlay = null; }
  }
  function unsubscribe() {
    if (channel) { try { sb.removeChannel(channel); } catch (_) {} channel = null; }
  }
  function subscribe() {
    unsubscribe();
    channel = sb.channel("guide_items_" + Date.now());
    channel.on("postgres_changes", { event: "*", schema: "public", table: "guide_items" }, function () {
      clearTimeout(reloadTimer);
      reloadTimer = setTimeout(async function () { await loadItems(); renderList(); }, 400);
    });
    channel.subscribe();
  }

  function getFiltered() {
    let list = items.slice();
    if (filterKey !== "all") list = list.filter(function (i) { return i.section_key === filterKey; });
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(function (i) {
        const steps = Array.isArray(i.steps) ? i.steps.join(" ") : "";
        return (i.title || "").toLowerCase().includes(q) ||
               (i.description || "").toLowerCase().includes(q) ||
               steps.toLowerCase().includes(q) ||
               (i.tip || "").toLowerCase().includes(q);
      });
    }
    return list;
  }

  function render() {
    if (!rootRef) return;
    const edit = canEdit();

    const keysSet = new Set();
    items.forEach(function (i) { keysSet.add(i.section_key || "intro"); });
    const keys = Array.from(keysSet);

    rootRef.innerHTML = `
      <div class="gd-wrap">
        <div class="gd-head">
          <h2>📖 دليل الاستخدام</h2>
          ${edit ? `<button class="btn-primary gd-add-btn" id="gdAddBtn">+ إضافة</button>` : ""}
        </div>

        <div class="gd-intro">
          <h3>مرحباً بك في دليل ChatPro 💗</h3>
          <p>هنا تجد شرحاً مصوراً لكل قسم: فائدته، وكيفية استخدامه خطوة بخطوة. اضغط أي بطاقة لقراءة تفاصيلها.</p>
        </div>

        <div class="gd-search">
          <input type="text" id="gdSearch" placeholder="ابحث في الدليل..." value="${esc(searchQuery)}">
          <span class="icon">🔍</span>
        </div>

        <div class="gd-tabs">
          <button class="gd-tab ${filterKey === "all" ? "active" : ""}" data-gk="all">الكل</button>
          ${keys.map(function (k) {
            return `<button class="gd-tab ${filterKey === k ? "active" : ""}" data-gk="${esc(k)}">${esc(SECTION_LABELS[k] || k)}</button>`;
          }).join("")}
        </div>

        <div class="gd-list" id="gdList"></div>
      </div>
    `;

    const addBtn = rootRef.querySelector("#gdAddBtn");
    if (addBtn) addBtn.onclick = function () { openForm(null); };

    rootRef.querySelectorAll("[data-gk]").forEach(function (b) {
      b.onclick = function () { filterKey = b.getAttribute("data-gk"); render(); };
    });

    const searchInp = rootRef.querySelector("#gdSearch");
    searchInp.oninput = function () {
      searchQuery = searchInp.value;
      clearTimeout(searchInp._t);
      searchInp._t = setTimeout(renderList, 200);
    };

    renderList();
  }

  function renderList() {
    const list = rootRef.querySelector("#gdList");
    if (!list) return;
    const filtered = getFiltered();
    const edit = canEdit();

    if (!filtered.length) {
      list.innerHTML = `<div class="gd-empty">لا توجد بطاقات مطابقة في الدليل.</div>`;
      return;
    }

    if (openIds.size === 0 && filtered[0]) openIds.add(filtered[0].id);

    list.innerHTML = "";
    filtered.forEach(function (it) {
      const isOpen = openIds.has(it.id);
      const steps = Array.isArray(it.steps) ? it.steps : [];
      const card = document.createElement("div");
      card.className = "gd-card" + (isOpen ? " open" : "");
      card.innerHTML = `
        <div class="gd-card-head" data-toggle="${esc(it.id)}">
          <div class="gd-icon">${esc(it.icon || "📖")}</div>
          <div class="gd-info">
            <div class="gd-title">${esc(it.title)}</div>
            <div class="gd-desc">${esc(it.description || "")}</div>
          </div>
          <span class="gd-arrow">▾</span>
        </div>
        <div class="gd-body">
          <div class="gd-inner">
            <div class="gd-mock">${it.image_url ? `<img src="${esc(it.image_url)}" alt="">` : svgMock(it.section_key || "intro")}</div>
            ${steps.length ? `
              <div class="gd-steps-title">✨ كيف تستخدمه:</div>
              <ul class="gd-steps">
                ${steps.map(function (s, idx) {
                  return `<li><span class="num">${idx + 1}</span> ${esc(s)}</li>`;
                }).join("")}
              </ul>
            ` : ""}
            ${it.tip ? `<div class="gd-tip"><strong>💡 نصيحة:</strong> ${esc(it.tip)}</div>` : ""}
            ${edit ? `
              <div class="gd-actions">
                <button class="gd-small-btn" data-edit="${esc(it.id)}">✏️ تعديل</button>
                <button class="gd-small-btn danger" data-del="${esc(it.id)}">🗑️ حذف</button>
              </div>
            ` : ""}
          </div>
        </div>
      `;
      list.appendChild(card);
    });

    list.querySelectorAll("[data-toggle]").forEach(function (h) {
      h.onclick = function (e) {
        if (e.target && e.target.closest && e.target.closest("[data-edit],[data-del]")) return;
        const id = h.getAttribute("data-toggle");
        if (openIds.has(id)) openIds.delete(id); else openIds.add(id);
        renderList();
      };
    });

    if (edit) {
      list.querySelectorAll("[data-edit]").forEach(function (b) {
        b.onclick = function (e) {
          e.stopPropagation();
          const id = b.getAttribute("data-edit");
          const it = items.find(function (x) { return x.id === id; });
          if (it) openForm(it);
        };
      });
      list.querySelectorAll("[data-del]").forEach(function (b) {
        b.onclick = async function (e) {
          e.stopPropagation();
          const id = b.getAttribute("data-del");
          if (!confirm("حذف هذه البطاقة من الدليل؟")) return;
          const { error } = await sb.from("guide_items").delete().eq("id", id);
          if (error) { toast("خطأ: " + error.message); return; }
          toast("تم حذف البطاقة ✅");
          await loadItems();
          renderList();
        };
      });
    }
  }

  function openForm(it) {
    if (!canEdit()) { toast("للمدير فقط"); return; }
    closeOverlay();
    const isEdit = !!it;
    const m = it || {
      section_key: "intro", icon: "📖", title: "", description: "",
      steps: [], tip: "", image_url: ""
    };
    const stepsText = Array.isArray(m.steps) ? m.steps.join("\n") : "";
    let pendingFile = null;

    const overlay = document.createElement("div");
    overlay.className = "gd-modal-overlay";
    overlay.innerHTML = `
      <div class="gd-modal">
        <h3>${isEdit ? "✏️ تعديل بطاقة" : "📖 إضافة بطاقة"}</h3>

        <div class="gd-row2">
          <div>
            <label class="gd-label">القسم</label>
            <select class="input" id="gdFormKey">
              ${Object.keys(SECTION_LABELS).map(function (k) {
                return `<option value="${k}" ${m.section_key === k ? "selected" : ""}>${SECTION_LABELS[k]}</option>`;
              }).join("")}
            </select>
          </div>
          <div>
            <label class="gd-label">الأيقونة (إيموجي)</label>
            <input class="input" id="gdFormIcon" value="${esc(m.icon || "📖")}" maxlength="4">
          </div>
        </div>

        <label class="gd-label">العنوان *</label>
        <input class="input" id="gdFormTitle" value="${esc(m.title || "")}" placeholder="مثال: الذكريات">

        <label class="gd-label">الوصف المختصر</label>
        <input class="input" id="gdFormDesc" value="${esc(m.description || "")}" placeholder="جملة قصيرة توضح فائدة القسم">

        <label class="gd-label">الخطوات (كل خطوة في سطر)</label>
        <textarea id="gdFormSteps" placeholder="اضغط بطاقة الذكريات...\nاضغط + إضافة ذكرى...">${esc(stepsText)}</textarea>

        <label class="gd-label">نصيحة (اختياري)</label>
        <input class="input" id="gdFormTip" value="${esc(m.tip || "")}" placeholder="نصيحة مفيدة تظهر في مربع أصفر">

        <label class="gd-label">صورة توضيحية (اختياري — وإلا تظهر رسمة تلقائية)</label>
        <input type="file" class="input" id="gdFormImage" accept="image/*">
        <div class="gd-img-preview" id="gdImgPreview">${m.image_url ? `<img src="${esc(m.image_url)}" alt="">` : ""}</div>

        <div class="gd-modal-actions">
          <button class="btn-primary" id="gdSaveBtn">${isEdit ? "حفظ التعديلات" : "حفظ"}</button>
          <button class="btn-secondary" id="gdCancelBtn">إلغاء</button>
        </div>
      </div>
    `;

    overlay.onclick = function (e) { if (e.target === overlay) closeOverlay(); };
    overlay.querySelector("#gdCancelBtn").onclick = closeOverlay;

    const imgInput = overlay.querySelector("#gdFormImage");
    const imgPreview = overlay.querySelector("#gdImgPreview");
    imgInput.onchange = function () {
      const f = imgInput.files && imgInput.files[0];
      pendingFile = f || null;
      if (f) imgPreview.innerHTML = `<img src="${URL.createObjectURL(f)}" alt="">`;
    };

    const saveBtn = overlay.querySelector("#gdSaveBtn");
    saveBtn.onclick = async function () {
      const section_key = overlay.querySelector("#gdFormKey").value;
      const icon = overlay.querySelector("#gdFormIcon").value.trim() || "📖";
      const title = overlay.querySelector("#gdFormTitle").value.trim();
      const description = overlay.querySelector("#gdFormDesc").value.trim();
      const stepsRaw = overlay.querySelector("#gdFormSteps").value;
      const tip = overlay.querySelector("#gdFormTip").value.trim();
      let image_url = m.image_url || null;

      if (!title) { toast("اكتب عنوان البطاقة"); return; }

      const steps = stepsRaw.split("\n").map(function (s) { return s.trim(); }).filter(Boolean);

      saveBtn.disabled = true;
      const oldTxt = saveBtn.textContent;
      saveBtn.textContent = "جاري الحفظ...";

      try {
        if (pendingFile) {
          saveBtn.textContent = "جاري رفع الصورة...";
          const uploaded = await window.CLCloud.uploadAuto(pendingFile);
          image_url = uploaded.url;
          try {
            await sb.from("media").insert({
              message_id: null,
              owner_id: currentUser().id,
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
          section_key: section_key,
          icon: icon,
          title: title,
          description: description || null,
          steps: steps,
          tip: tip || null,
          image_url: image_url
        };

        if (isEdit) {
          const res = await sb.from("guide_items").update(payload).eq("id", it.id);
          if (res.error) throw res.error;
        } else {
          const maxOrder = items.reduce(function (mx, i) { return Math.max(mx, Number(i.sort_order || 0)); }, 0);
          const res = await sb.from("guide_items").insert({
            ...payload,
            sort_order: maxOrder + 10,
            created_by: currentUser().id
          });
          if (res.error) throw res.error;
        }

        closeOverlay();
        toast(isEdit ? "تم حفظ التعديلات ✅" : "تمت إضافة البطاقة ✅");
        await loadItems();
        renderList();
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

  window.GuidePro = {
    cleanup() {
      unsubscribe();
      closeOverlay();
    },
    async render(container, ctx) {
      rootRef = container;
      ctxRef = ctx;
      unsubscribe();
      closeOverlay();
      openIds = new Set();
      filterKey = "all";
      searchQuery = "";
      rootRef.innerHTML = `<div class="panel"><p>جاري تحميل الدليل...</p></div>`;
      await loadItems();
      render();
      subscribe();
    }
  };
})();
