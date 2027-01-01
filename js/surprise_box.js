// ============================================================================
// js/surprise_box.js — صندوق المفاجآت (Surprise Box 🎁)
// المحتوى محمي في قاعدة البيانات (عمود content) ولا يُقرأ إلا عبر RPC.
// ============================================================================
(function () {
  "use strict";

  if (window.__SURPRISE_PRO_LOADED__) return;
  window.__SURPRISE_PRO_LOADED__ = true;
  if (!window.APP_CONFIG || !window.supabase) return;

  const cfg = window.APP_CONFIG;
  const sb = (window.ChatProSB || window.supabase.createClient(cfg.supabase.url, cfg.supabase.key));

  /* ===== Styles ===== */
  if (!document.getElementById("surprise-pro-styles")) {
    const style = document.createElement("style");
    style.id = "surprise-pro-styles";
    style.textContent = `
      .sbx-wrap { display:flex; flex-direction:column; gap:14px; width:100%; min-width:0; }
      .sbx-head { display:flex; align-items:center; justify-content:space-between; gap:10px; }
      .sbx-head h2 { font-size:19px; font-weight:800; margin:0; color:var(--color-text); }
      .sbx-add-btn { width:auto; padding:10px 14px; font-size:13px; border-radius:12px; }
      .sbx-info { font-size:11px; color:var(--color-text-muted); background:var(--color-surface-muted); border:1px dashed var(--color-border); border-radius:12px; padding:8px 12px; text-align:center; line-height:1.6; }
      .sbx-tabs { display:flex; gap:8px; overflow-x:auto; padding-bottom:2px; }
      .sbx-tab { padding:7px 13px; border-radius:999px; border:1px solid var(--color-border); background:var(--color-surface); font-family:inherit; font-size:12px; font-weight:700; color:var(--color-text-muted); cursor:pointer; white-space:nowrap; }
      .sbx-tab.active { background:var(--color-brand-primary); color:#fff; border-color:transparent; }

      .sbx-grid { display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:12px; }
      .sbx-card { background:var(--color-surface); border:1px solid var(--color-border); border-radius:18px; overflow:hidden; box-shadow:var(--shadow-sm); cursor:pointer; display:flex; flex-direction:column; transition:transform .12s; min-width:0; }
      .sbx-card:active { transform:scale(.98); }
      .sbx-cover { width:100%; aspect-ratio:16/10; display:flex; align-items:center; justify-content:center; position:relative; overflow:hidden; }
      .sbx-cover.locked { background:linear-gradient(135deg, #1e1b4b 0%, #6b21a8 100%); color:#fff; }
      .sbx-cover.ready { background:linear-gradient(135deg, #f59e0b 0%, #ec4899 100%); color:#fff; animation:sbxPulse 1.8s ease-in-out infinite; }
      .sbx-cover.opened { background:linear-gradient(135deg, #10b981 0%, #0ea5e9 100%); color:#fff; }
      @keyframes sbxPulse { 0%,100%{box-shadow:0 0 0 0 rgba(236,72,153,.5);} 50%{box-shadow:0 0 0 12px rgba(236,72,153,0);} }
      .sbx-gift { font-size:52px; filter:drop-shadow(0 4px 8px rgba(0,0,0,.25)); }
      .sbx-cover.ready .sbx-gift { animation:sbxShake 1.5s ease-in-out infinite; }
      @keyframes sbxShake { 0%,100%{transform:rotate(-4deg) scale(1);} 50%{transform:rotate(4deg) scale(1.08);} }
      .sbx-cover-badge { position:absolute; top:8px; right:8px; background:rgba(255,255,255,.92); color:#1e1b4b; font-size:10px; font-weight:800; padding:3px 8px; border-radius:999px; }
      .sbx-card-body { padding:10px 12px 12px; display:flex; flex-direction:column; gap:5px; min-width:0; }
      .sbx-card-title { font-size:13px; font-weight:800; color:var(--color-text); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
      .sbx-card-date { font-size:11px; color:var(--color-text-muted); }
      .sbx-card-count { font-size:11px; font-weight:800; color:var(--color-brand-primary); }
      .sbx-card-count.ready { color:#d97706; }
      .sbx-card-count.opened { color:#059669; }

      .sbx-empty { text-align:center; padding:26px 14px; color:var(--color-text-muted); font-size:13px; border:1px dashed var(--color-border); border-radius:16px; background:var(--color-surface); }

      .sbx-modal-overlay { position:fixed; inset:0; background:rgba(15,23,42,.55); z-index:500; display:flex; align-items:flex-start; justify-content:center; padding:16px; overflow-y:auto; }
      .sbx-modal { background:var(--color-surface); width:100%; max-width:480px; border-radius:20px; padding:16px; box-shadow:var(--shadow-lg); margin:auto; }
      .sbx-modal h3 { font-size:17px; font-weight:800; margin:0 0 10px; }
      .sbx-loading { text-align:center; padding:20px; color:var(--color-text-muted); font-size:13px; }

      .sbx-locked-box { text-align:center; padding:24px 14px; border-radius:18px; background:linear-gradient(135deg,#1e1b4b,#6b21a8); color:#fff; margin-bottom:12px; }
      .sbx-locked-box .lock-icon { font-size:56px; margin-bottom:10px; display:inline-block; }
      .sbx-locked-box .lock-title { font-size:15px; font-weight:800; margin-bottom:6px; }
      .sbx-locked-box .lock-date { font-size:12px; opacity:.9; }
      .sbx-locked-box .lock-count { font-size:13px; font-weight:800; margin-top:10px; background:rgba(255,255,255,.2); display:inline-block; padding:6px 14px; border-radius:999px; }

      .sbx-content-box { background:var(--color-surface-muted); border:1px solid var(--color-border); border-radius:14px; padding:14px; font-size:14px; line-height:1.8; white-space:pre-wrap; color:var(--color-text); margin:10px 0; }
      .sbx-meta { font-size:11px; color:var(--color-text-muted); display:flex; flex-direction:column; gap:4px; margin-top:8px; }
      .sbx-gallery { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:6px; margin-top:10px; }
      .sbx-gallery-item { border-radius:10px; overflow:hidden; background:var(--color-surface-muted); aspect-ratio:1/1; border:1px solid var(--color-border); }
      .sbx-gallery-item img, .sbx-gallery-item video { width:100%; height:100%; object-fit:cover; display:block; }
      .sbx-gallery-item a { width:100%; height:100%; display:flex; align-items:center; justify-content:center; font-size:20px; text-decoration:none; }

      .sbx-modal-actions { display:flex; gap:8px; margin-top:14px; flex-wrap:wrap; }
      .sbx-modal-actions .btn-primary { flex:1; padding:12px; }
      .sbx-modal-actions .btn-secondary { flex:1; }
      .sbx-danger-btn { flex:1; background:var(--color-danger); color:#fff; border:none; border-radius:14px; font-family:inherit; font-weight:700; cursor:pointer; padding:12px; }

      .sbx-form-label { display:block; font-size:12px; font-weight:700; color:var(--color-text-muted); margin:10px 0 4px; }
      .sbx-modal .input, .sbx-modal select, .sbx-modal textarea { width:100%; margin-bottom:4px; }
      .sbx-modal textarea { min-height:110px; padding:10px 12px; border:1px solid var(--color-border); border-radius:10px; background:var(--color-surface-muted); font-family:inherit; font-size:14px; color:var(--color-text); resize:vertical; }
      .sbx-file-list { display:flex; flex-direction:column; gap:5px; margin-top:6px; }
      .sbx-preview-item { font-size:11px; background:var(--color-surface-muted); padding:6px 10px; border-radius:8px; display:flex; justify-content:space-between; gap:8px; }

      /* Confetti */
      .sbx-confetti { position:fixed; inset:0; pointer-events:none; z-index:600; overflow:hidden; }
      .sbx-confetti i { position:absolute; width:10px; height:10px; opacity:0; animation:sbxFall 2.6s ease-in forwards; }
      @keyframes sbxFall {
        0% { transform: translateY(-20px) rotate(0); opacity:1; }
        100% { transform: translateY(100vh) rotate(720deg); opacity:0; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ===== Helpers ===== */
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
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(el._timer);
    el._timer = setTimeout(function () { el.classList.add("hidden"); }, 2600);
  }
  function fmtDate(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" });
  }
  function fmtDateTime(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleDateString("ar-EG", { year: "numeric", month: "short", day: "numeric" }) + " — " +
      d.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
  }
  function toLocalInput(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    const pad = function (n) { return String(n).padStart(2, "0"); };
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + "T" + pad(d.getHours()) + ":" + pad(d.getMinutes());
  }
  function timeLeftText(iso) {
    const ms = new Date(iso).getTime() - Date.now();
    if (ms <= 0) return null;
    const days = Math.floor(ms / 86400000);
    const hours = Math.floor((ms % 86400000) / 3600000);
    const mins = Math.floor((ms % 3600000) / 60000);
    if (days > 0) return "بعد " + days + " يوم و " + hours + " ساعة";
    if (hours > 0) return "بعد " + hours + " ساعة و " + mins + " دقيقة";
    return "بعد " + mins + " دقيقة";
  }
  function fireConfetti() {
    const box = document.createElement("div");
    box.className = "sbx-confetti";
    const colors = ["#7c3aed", "#ec4899", "#f59e0b", "#10b981", "#0ea5e9"];
    for (let i = 0; i < 40; i++) {
      const p = document.createElement("i");
      p.style.left = (Math.random() * 100) + "%";
      p.style.background = colors[Math.floor(Math.random() * colors.length)];
      p.style.animationDelay = (Math.random() * 0.5) + "s";
      p.style.borderRadius = Math.random() > 0.5 ? "50%" : "2px";
      box.appendChild(p);
    }
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, 3200);
  }

  /* ===== State ===== */
  let rootRef = null;
  let ctxRef = null;
  let surprises = [];
  let profilesMap = {};
  let filterMode = "all";
  let activeOverlay = null;
  let realtimeChannel = null;
  let reloadTimer = null;
  let tickTimer = null;
  let openDetailId = null;

  function currentUser() {
    return ctxRef && ctxRef.state && ctxRef.state.user ? ctxRef.state.user : null;
  }
  function can(perm) {
    return !!(ctxRef && ctxRef.can && ctxRef.can(perm));
  }
  function isAdmin() {
    return !!(ctxRef && ctxRef.state && ctxRef.state.profile && ctxRef.state.profile.role === "admin");
  }

  async function loadProfiles() {
    profilesMap = {};
    try {
      const res = await sb.rpc("get_accessible_profiles");
      (res.data || []).forEach(function (p) { profilesMap[p.id] = p; });
    } catch (_) {}
    if (ctxRef && ctxRef.state && ctxRef.state.profile) {
      profilesMap[ctxRef.state.profile.id] = ctxRef.state.profile;
    }
  }

  async function loadSurprises() {
    const res = await sb
      .from("surprises")
      .select("id, title, reveal_at, recipient_id, created_by, is_opened, opened_at, created_at, updated_at")
      .order("reveal_at", { ascending: true });

    if (res.error) {
      toast("خطأ في جلب المفاجآت: " + res.error.message);
      surprises = [];
      return;
    }
    surprises = res.data || [];
  }

  function closeOverlay() {
    if (activeOverlay) { try { activeOverlay.remove(); } catch (_) {} activeOverlay = null; }
    openDetailId = null;
  }
  function unsubscribeRealtime() {
    if (realtimeChannel) { try { sb.removeChannel(realtimeChannel); } catch (_) {} realtimeChannel = null; }
  }
  function subscribeRealtime() {
    unsubscribeRealtime();
    realtimeChannel = sb.channel("surprises_" + Date.now());
    realtimeChannel.on("postgres_changes", { event: "*", schema: "public", table: "surprises" }, function () {
      clearTimeout(reloadTimer);
      reloadTimer = setTimeout(async function () {
        await loadSurprises();
        if (openDetailId) {
          const s = surprises.find(function (c) { return c.id === openDetailId; });
          if (s) openDetail(s);
          else closeOverlay();
        } else {
          render();
        }
      }, 400);
    });
    realtimeChannel.subscribe();
  }
  function stopTicker() { if (tickTimer) { clearInterval(tickTimer); tickTimer = null; } }
  function startTicker() {
    stopTicker();
    tickTimer = setInterval(function () {
      let anyReadyNow = false;
      document.querySelectorAll("[data-sbx-count]").forEach(function (el) {
        const iso = el.getAttribute("data-sbx-count");
        const txt = timeLeftText(iso);
        if (txt) el.textContent = "🔒 " + txt;
        else anyReadyNow = true;
      });
      if (anyReadyNow && !openDetailId) {
        loadSurprises().then(function () { render(); });
      }
      const dCount = document.getElementById("sbxDetailCount");
      if (dCount) {
        const iso = dCount.getAttribute("data-reveal");
        const txt = timeLeftText(iso);
        if (txt) dCount.textContent = txt;
        else if (openDetailId) {
          const s = surprises.find(function (c) { return c.id === openDetailId; });
          if (s) openDetail(s);
        }
      }
    }, 30000);
  }

  function render() {
    if (!rootRef) return;
    const canCreate = can("surprise.create");

    rootRef.innerHTML = `
      <div class="sbx-wrap">
        <div class="sbx-head">
          <h2>🎁 صندوق المفاجآت</h2>
          ${canCreate ? `<button class="btn-primary sbx-add-btn" id="sbxAddBtn">+ مفاجأة جديدة</button>` : ""}
        </div>

        <div class="sbx-info">
          🎁 جهّز مفاجأة (رسالة/قسيمة/صورة/فيديو) وحدّد موعد ظهورها. لا يستطيع المستلم رؤية المحتوى قبل موعد الظهور (محمي في قاعدة البيانات).
        </div>

        <div class="sbx-tabs">
          <button class="sbx-tab ${filterMode === "all" ? "active" : ""}" data-sbx-filter="all">الكل</button>
          <button class="sbx-tab ${filterMode === "locked" ? "active" : ""}" data-sbx-filter="locked">🔒 مقفلة</button>
          <button class="sbx-tab ${filterMode === "ready" ? "active" : ""}" data-sbx-filter="ready">🎉 جاهزة</button>
          <button class="sbx-tab ${filterMode === "opened" ? "active" : ""}" data-sbx-filter="opened">✅ فُتحت</button>
          <button class="sbx-tab ${filterMode === "mine" ? "active" : ""}" data-sbx-filter="mine">✍️ أنشأتها</button>
        </div>

        <div id="sbxListArea"></div>
      </div>
    `;

    const addBtn = rootRef.querySelector("#sbxAddBtn");
    if (addBtn) addBtn.onclick = function () { openForm(null); };

    rootRef.querySelectorAll("[data-sbx-filter]").forEach(function (b) {
      b.onclick = function () { filterMode = b.getAttribute("data-sbx-filter"); render(); };
    });

    renderList();
  }

  function getFilteredSurprises() {
    const uid = currentUser() ? currentUser().id : null;
    const list = surprises.slice();

    const sorted = list.sort(function (a, b) {
      const aLocked = new Date(a.reveal_at).getTime() > Date.now();
      const bLocked = new Date(b.reveal_at).getTime() > Date.now();
      if (aLocked && !bLocked) return -1;
      if (!aLocked && bLocked) return 1;
      return new Date(a.reveal_at) - new Date(b.reveal_at);
    });

    return sorted.filter(function (c) {
      const locked = new Date(c.reveal_at).getTime() > Date.now();
      if (filterMode === "locked") return locked;
      if (filterMode === "ready") return !locked && !c.is_opened;
      if (filterMode === "opened") return c.is_opened;
      if (filterMode === "mine") return c.created_by === uid;
      return true;
    });
  }

  function renderList() {
    const area = rootRef.querySelector("#sbxListArea");
    if (!area) return;
    const list = getFilteredSurprises();

    if (!list.length) {
      area.innerHTML = `<div class="sbx-empty">لا توجد مفاجآت في هذا التصنيف بعد.</div>`;
      return;
    }

    const grid = document.createElement("div");
    grid.className = "sbx-grid";

    list.forEach(function (c) {
      const locked = new Date(c.reveal_at).getTime() > Date.now();
      const uid = currentUser() ? currentUser().id : null;
      const isMine = c.created_by === uid;
      const isForMe = c.recipient_id === uid && !isMine;
      const recipient = profilesMap[c.recipient_id];
      const recipientName = c.recipient_id
        ? ((recipient && recipient.display_name) || "مستخدم")
        : "محدد لاحقاً";

      let coverClass, coverIcon, badge;
      if (locked) {
        coverClass = "locked"; coverIcon = "🎁"; badge = "مقفلة";
      } else if (c.is_opened) {
        coverClass = "opened"; coverIcon = "🎉"; badge = "فُتحت";
      } else {
        coverClass = "ready"; coverIcon = "🎁"; badge = isForMe ? "جاهزة!" : "جاهزة";
      }

      let countHtml = "";
      if (locked) {
        countHtml = `<div class="sbx-card-count" data-sbx-count="${esc(c.reveal_at)}">🔒 ${esc(timeLeftText(c.reveal_at) || "الآن")}</div>`;
      } else if (c.is_opened) {
        countHtml = `<div class="sbx-card-count opened">✅ فُتحت ${esc(fmtDate(c.opened_at || c.reveal_at))}</div>`;
      } else {
        countHtml = `<div class="sbx-card-count ready">✨ ${isForMe ? "اضغط للفتح!" : "جاهزة"}</div>`;
      }

      const card = document.createElement("div");
      card.className = "sbx-card";
      card.innerHTML = `
        <div class="sbx-cover ${coverClass}">
          <span class="sbx-gift">${coverIcon}</span>
          <span class="sbx-cover-badge">${badge}</span>
        </div>
        <div class="sbx-card-body">
          <div class="sbx-card-title">${esc(c.title || "مفاجأة")}</div>
          <div class="sbx-card-date">📅 الموعد: ${esc(fmtDate(c.reveal_at))}</div>
          <div class="sbx-card-date">👤 المستلم: ${esc(isMine ? recipientName : "أنت")}</div>
          ${countHtml}
        </div>
      `;
      card.onclick = function () { openDetail(c); };
      grid.appendChild(card);
    });

    area.innerHTML = "";
    area.appendChild(grid);
  }

  async function openDetail(cap) {
    closeOverlay();
    openDetailId = cap.id;

    const overlay = document.createElement("div");
    overlay.className = "sbx-modal-overlay";
    overlay.innerHTML = `<div class="sbx-modal"><div class="sbx-loading">جاري التحميل...</div></div>`;
    overlay.onclick = function (e) { if (e.target === overlay) closeOverlay(); };
    document.body.appendChild(overlay);
    activeOverlay = overlay;

    const rpcRes = await sb.rpc("get_surprise_content", { p_surprise_id: cap.id });
    const modal = overlay.querySelector(".sbx-modal");
    if (rpcRes.error) {
      modal.innerHTML = `<h3>خطأ</h3><p style="font-size:13px;color:var(--color-danger);">${esc(rpcRes.error.message)}</p><div class="sbx-modal-actions"><button class="btn-secondary" id="sbxCloseErr">إغلاق</button></div>`;
      modal.querySelector("#sbxCloseErr").onclick = closeOverlay;
      return;
    }

    const data = rpcRes.data || {};
    const status = data.status;
    const uid = currentUser() ? currentUser().id : null;
    const isCreator = cap.created_by === uid;
    const canUpdate = isCreator || isAdmin();
    const canDelete = isAdmin() || (isCreator && can("surprise.delete"));

    const recipient = profilesMap[cap.recipient_id];
    const recipientName = cap.recipient_id ? ((recipient && recipient.display_name) || "مستخدم") : "محدد لاحقاً";
    const creator = profilesMap[cap.created_by];
    const creatorName = (creator && creator.display_name) || "مستخدم";

    if (status === "locked") {
      modal.innerHTML = `
        <h3>🔒 ${esc(cap.title || "مفاجأة مقفلة")}</h3>
        <div class="sbx-locked-box">
          <span class="lock-icon">🎁</span>
          <div class="lock-title">هذه المفاجأة مقفلة</div>
          <div class="lock-date">📅 ستظهر بتاريخ: ${esc(fmtDateTime(cap.reveal_at))}</div>
          <div class="lock-count" id="sbxDetailCount" data-reveal="${esc(cap.reveal_at)}">${esc(timeLeftText(cap.reveal_at) || "الآن")}</div>
        </div>
        <p style="font-size:12px;color:var(--color-text-muted);text-align:center;">لا يمكن رؤية المحتوى قبل موعد الظهور.</p>
        <div class="sbx-modal-actions">
          <button class="btn-secondary" id="sbxCloseBtn">إغلاق</button>
        </div>
      `;
      modal.querySelector("#sbxCloseBtn").onclick = closeOverlay;
      return;
    }

    if (status === "forbidden" || status === "not_found") {
      modal.innerHTML = `
        <h3>غير مصرح</h3>
        <p style="font-size:13px;color:var(--color-text-muted);">لا يمكنك الوصول إلى هذه المفاجأة.</p>
        <div class="sbx-modal-actions"><button class="btn-secondary" id="sbxCloseBtn">إغلاق</button></div>
      `;
      modal.querySelector("#sbxCloseBtn").onclick = closeOverlay;
      return;
    }

    const content = data.content || "";

    let mediaRows = [];
    try {
      const medRes = await sb
        .from("surprise_media")
        .select("media(id, url, resource_type, mime, original_filename)")
        .eq("surprise_id", cap.id);
      mediaRows = medRes.data || [];
    } catch (_) {}

    const isRecipient = cap.recipient_id === uid && !isCreator;
    const canOpenNow = isRecipient && new Date(cap.reveal_at).getTime() <= Date.now() && !cap.is_opened;

    let lockNotice = "";
    if (data.locked) {
      lockNotice = `
        <div class="sbx-info" style="margin-bottom:8px;">
          🔒 هذه المفاجأة مقفلة للمستلم حتى ${esc(fmtDateTime(cap.reveal_at))} — أنت (المنشئ) ترى المحتوى للتعديل.
        </div>
      `;
    }

    const mediaHtml = mediaRows.length ? `
      <div class="sbx-gallery">
        ${mediaRows.map(function (row) {
          const m = row.media;
          if (!m) return "";
          if (m.resource_type === "image") {
            return `<div class="sbx-gallery-item"><img src="${esc(safeUrl(m.url))}" alt=""></div>`;
          }
          if (m.resource_type === "video") {
            const isAudio = (m.mime || "").startsWith("audio/") || /\.(mp3|wav|m4a|webm|ogg)$/i.test(m.url);
            if (isAudio) return `<div class="sbx-gallery-item"><a href="${esc(safeUrl(m.url))}" target="_blank" rel="noopener">🎵</a></div>`;
            return `<div class="sbx-gallery-item"><video src="${esc(safeUrl(m.url))}" controls></video></div>`;
          }
          return `<div class="sbx-gallery-item"><a href="${esc(safeUrl(m.url))}" target="_blank" rel="noopener">📄</a></div>`;
        }).join("")}
      </div>
    ` : "";

    modal.innerHTML = `
      <h3>${cap.is_opened ? "🎉" : "🎁"} ${esc(cap.title || "مفاجأة")}</h3>
      ${lockNotice}
      <div class="sbx-content-box">${esc(content)}</div>
      ${mediaHtml}
      <div class="sbx-meta">
        <div>📅 موعد الظهور: ${esc(fmtDateTime(cap.reveal_at))}</div>
        <div>👤 المستلم: ${esc(cap.recipient_id === uid ? "أنت" : recipientName)}</div>
        <div>✍️ المنشئ: ${esc(cap.created_by === uid ? "أنت" : creatorName)}</div>
        ${cap.is_opened && cap.opened_at ? `<div>✅ فُتحت في: ${esc(fmtDateTime(cap.opened_at))}</div>` : ""}
      </div>

      <div class="sbx-modal-actions">
        ${canOpenNow ? `<button class="btn-primary" id="sbxOpenBtn">🎉 افتح المفاجأة</button>` : ""}
        ${canUpdate ? `<button class="btn-secondary" id="sbxEditBtn">✏️ تعديل</button>` : ""}
        ${canDelete ? `<button class="sbx-danger-btn" id="sbxDelBtn">🗑️ حذف</button>` : ""}
        <button class="btn-secondary" id="sbxCloseBtn">إغلاق</button>
      </div>
    `;

    const openBtn = modal.querySelector("#sbxOpenBtn");
    if (openBtn) {
      openBtn.onclick = async function () {
        openBtn.disabled = true;
        const r = await sb.rpc("open_surprise", { p_surprise_id: cap.id });
        if (r.error) {
          toast("خطأ: " + r.error.message);
          openBtn.disabled = false;
          return;
        }
        fireConfetti();
        toast("🎉 استمتع بالمفاجأة!");
        await loadSurprises();
        const fresh = surprises.find(function (x) { return x.id === cap.id; });
        if (fresh) openDetail(fresh);
        else { closeOverlay(); render(); }
      };
    }

    const editBtn = modal.querySelector("#sbxEditBtn");
    if (editBtn) editBtn.onclick = function () { closeOverlay(); openForm(cap, content); };

    const delBtn = modal.querySelector("#sbxDelBtn");
    if (delBtn) delBtn.onclick = async function () {
      if (!canDelete) return;
      if (!confirm("حذف هذه المفاجأة نهائياً؟")) return;
      const { error } = await sb.from("surprises").delete().eq("id", cap.id);
      if (error) { toast("خطأ: " + error.message); return; }
      closeOverlay();
      toast("تم حذف المفاجأة ✅");
      await loadSurprises();
      render();
    };

    modal.querySelector("#sbxCloseBtn").onclick = closeOverlay;
  }

  async function openForm(cap, existingContent) {
    const isEdit = !!cap;
    if (isEdit && !(isAdmin() || (cap.created_by === (currentUser() && currentUser().id) && can("surprise.update")))) {
      toast("التعديل غير مصرح"); return;
    }
    if (!isEdit && !can("surprise.create")) { toast("الإنشاء للمدير فقط"); return; }

    closeOverlay();

    if (isEdit && typeof existingContent !== "string") {
      try {
        const r = await sb.rpc("get_surprise_content", { p_surprise_id: cap.id });
        if (r.data && r.data.status === "ok") existingContent = r.data.content || "";
        else existingContent = "";
      } catch (_) { existingContent = ""; }
    }

    const otherUsers = Object.values(profilesMap).filter(function (u) {
      return u.id !== (currentUser() && currentUser().id);
    });

    const defaultReveal = toLocalInput(new Date(Date.now() + 1 * 86400000).toISOString());

    const overlay = document.createElement("div");
    overlay.className = "sbx-modal-overlay";
    overlay.innerHTML = `
      <div class="sbx-modal">
        <h3>${isEdit ? "✏️ تعديل المفاجأة" : "🎁 مفاجأة جديدة"}</h3>

        <label class="sbx-form-label">العنوان *</label>
        <input class="input" id="sbxFormTitle" value="${esc(cap ? (cap.title || "") : "")}" placeholder="مثال: مفاجأة نهاية الأسبوع 🎉">

        <label class="sbx-form-label">المحتوى * (رسالة، قسيمة، دعوة...)</label>
        <textarea id="sbxFormContent" placeholder="مثال: قسيمة عشاء في مطعمك المفضل — على حسابي الليلة!">${esc(isEdit ? (existingContent || "") : "")}</textarea>

        <label class="sbx-form-label">موعد الظهور (تاريخ ووقت) *</label>
        <input class="input" type="datetime-local" id="sbxFormReveal" value="${esc(isEdit ? toLocalInput(cap.reveal_at) : defaultReveal)}">

        <label class="sbx-form-label">المستلم</label>
        <select class="input" id="sbxFormRecipient">
          <option value="">اختر المستلم</option>
          ${otherUsers.map(function (u) {
            const sel = (isEdit && cap.recipient_id === u.id) ? "selected" : "";
            return `<option value="${esc(u.id)}" ${sel}>${esc(u.display_name || "مستخدم")}</option>`;
          }).join("")}
        </select>

        ${!isEdit ? `
          <label class="sbx-form-label">صور / فيديوهات / هدية (اختياري)</label>
          <input type="file" class="input" id="sbxFormMedia" multiple accept="image/*,video/*,audio/*,.pdf">
          <div class="sbx-file-list" id="sbxMediaPreview"></div>
        ` : ``}

        <div class="sbx-modal-actions">
          <button class="btn-primary" id="sbxSaveBtn">${isEdit ? "حفظ التعديلات" : "حفظ المفاجأة 🎁"}</button>
          <button class="btn-secondary" id="sbxCancelBtn">إلغاء</button>
        </div>
      </div>
    `;

    overlay.onclick = function (e) { if (e.target === overlay) closeOverlay(); };
    overlay.querySelector("#sbxCancelBtn").onclick = closeOverlay;

    let pendingFiles = [];
    const fileInput = overlay.querySelector("#sbxFormMedia");
    if (fileInput) {
      const preview = overlay.querySelector("#sbxMediaPreview");
      fileInput.onchange = function () {
        pendingFiles = Array.from(fileInput.files || []);
        if (!pendingFiles.length) { preview.innerHTML = ""; return; }
        preview.innerHTML = pendingFiles.map(function (f) {
          return `<div class="sbx-preview-item"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(f.name)}</span><span>${Math.round(f.size / 1024)} KB</span></div>`;
        }).join("");
      };
    }

    const saveBtn = overlay.querySelector("#sbxSaveBtn");
    saveBtn.onclick = async function () {
      const title = overlay.querySelector("#sbxFormTitle").value.trim();
      const content = overlay.querySelector("#sbxFormContent").value.trim();
      const revealLocal = overlay.querySelector("#sbxFormReveal").value;
      const recipientId = overlay.querySelector("#sbxFormRecipient").value || null;

      if (!title) { toast("اكتب عنوان المفاجأة"); return; }
      if (!content) { toast("اكتب محتوى المفاجأة"); return; }
      if (!revealLocal) { toast("حدد موعد الظهور"); return; }
      if (!isEdit && !recipientId) { toast("اختر المستلم"); return; }

      const revealAt = new Date(revealLocal);
      if (isNaN(revealAt.getTime())) { toast("موعد الظهور غير صالح"); return; }

      saveBtn.disabled = true;
      const oldTxt = saveBtn.textContent;
      saveBtn.textContent = "جاري الحفظ...";

      try {
        let surpriseId = isEdit ? cap.id : null;

        if (!isEdit) {
          const ins = await sb.from("surprises").insert({
            title: title,
            content: content,
            reveal_at: revealAt.toISOString(),
            recipient_id: recipientId,
            created_by: currentUser().id,
            is_opened: false
          }).select("id").single();
          if (ins.error) throw ins.error;
          surpriseId = ins.data.id;
        } else {
          const upd = await sb.from("surprises").update({
            title: title,
            content: content,
            reveal_at: revealAt.toISOString(),
            recipient_id: recipientId
          }).eq("id", surpriseId);
          if (upd.error) throw upd.error;
        }

        for (let i = 0; i < pendingFiles.length; i++) {
          const file = pendingFiles[i];
          saveBtn.textContent = `جاري رفع (${i + 1}/${pendingFiles.length})...`;
          const uploaded = await window.DriveMedia.uploadPrivateOrThrow(file);

          const medRes = await sb.from("media").insert({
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
          }).select("id").single();
          if (medRes.error) throw medRes.error;

          const linkRes = await sb.from("surprise_media").insert({
            surprise_id: surpriseId,
            media_id: medRes.data.id
          });
          if (linkRes.error) throw linkRes.error;
        }

        closeOverlay();
        toast(isEdit ? "تم حفظ التعديلات ✅" : "تمت إضافة المفاجأة 🎁");
        await loadSurprises();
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

  window.SurpriseBoxPro = {
    cleanup() {
      unsubscribeRealtime();
      stopTicker();
      closeOverlay();
    },
    async render(container, ctx) {
      rootRef = container;
      ctxRef = ctx;
      unsubscribeRealtime();
      stopTicker();
      closeOverlay();
      rootRef.innerHTML = `<div class="panel"><p>جاري تحميل المفاجآت...</p></div>`;
      await loadProfiles();
      await loadSurprises();
      render();
      subscribeRealtime();
      startTicker();
    }
  };
})();
