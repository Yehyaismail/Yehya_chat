// ============================================================================
// js/time_capsule.js — الكبسولة الزمنية (Time Capsule ⏳)
// المحتوى محمي في قاعدة البيانات (عمود content) ولا يُقرأ إلا عبر RPC.
// ============================================================================
(function () {
  "use strict";

  if (window.__TIME_CAPSULE_PRO_LOADED__) return;
  window.__TIME_CAPSULE_PRO_LOADED__ = true;
  if (!window.APP_CONFIG || !window.supabase) return;

  const cfg = window.APP_CONFIG;
  const sb = (window.ChatProSB || window.supabase.createClient(cfg.supabase.url, cfg.supabase.key));

  /* ===== Styles ===== */
  if (!document.getElementById("time-capsule-styles")) {
    const style = document.createElement("style");
    style.id = "time-capsule-styles";
    style.textContent = `
      .tc-wrap { display:flex; flex-direction:column; gap:14px; width:100%; min-width:0; }
      .tc-head { display:flex; align-items:center; justify-content:space-between; gap:10px; }
      .tc-head h2 { font-size:19px; font-weight:800; margin:0; color:var(--color-text); }
      .tc-add-btn { width:auto; padding:10px 14px; font-size:13px; border-radius:12px; }
      .tc-info { font-size:11px; color:var(--color-text-muted); background:var(--color-surface-muted); border:1px dashed var(--color-border); border-radius:12px; padding:8px 12px; text-align:center; line-height:1.6; }
      .tc-tabs { display:flex; gap:8px; overflow-x:auto; padding-bottom:2px; }
      .tc-tab { padding:7px 13px; border-radius:999px; border:1px solid var(--color-border); background:var(--color-surface); font-family:inherit; font-size:12px; font-weight:700; color:var(--color-text-muted); cursor:pointer; white-space:nowrap; }
      .tc-tab.active { background:var(--color-brand-primary); color:#fff; border-color:transparent; }

      .tc-grid { display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:12px; }
      .tc-card { background:var(--color-surface); border:1px solid var(--color-border); border-radius:18px; overflow:hidden; box-shadow:var(--shadow-sm); cursor:pointer; display:flex; flex-direction:column; transition:transform .12s; min-width:0; }
      .tc-card:active { transform:scale(.99); }
      .tc-cover { width:100%; aspect-ratio:16/9; display:flex; align-items:center; justify-content:center; font-size:40px; position:relative; }
      .tc-cover.locked { background: linear-gradient(135deg, #1e1b4b 0%, #4c1d95 100%); color:#fff; }
      .tc-cover.ready { background: linear-gradient(135deg, #f59e0b 0%, #ec4899 100%); color:#fff; }
      .tc-cover.opened { background: linear-gradient(135deg, #10b981 0%, #0ea5e9 100%); color:#fff; }
      .tc-cover-badge { position:absolute; top:8px; right:8px; background:rgba(255,255,255,.9); color:#1e1b4b; font-size:10px; font-weight:800; padding:3px 8px; border-radius:999px; }
      .tc-card-body { padding:10px 12px 12px; display:flex; flex-direction:column; gap:5px; min-width:0; }
      .tc-card-title { font-size:13px; font-weight:800; color:var(--color-text); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
      .tc-card-date { font-size:11px; color:var(--color-text-muted); }
      .tc-card-count { font-size:11px; font-weight:800; color:var(--color-brand-primary); }
      .tc-card-count.ready { color:#d97706; }
      .tc-card-count.opened { color:#059669; }

      .tc-empty { text-align:center; padding:26px 14px; color:var(--color-text-muted); font-size:13px; border:1px dashed var(--color-border); border-radius:16px; background:var(--color-surface); }

      .tc-modal-overlay { position:fixed; inset:0; background:rgba(15,23,42,.55); z-index:500; display:flex; align-items:flex-start; justify-content:center; padding:16px; overflow-y:auto; }
      .tc-modal { background:var(--color-surface); width:100%; max-width:480px; border-radius:20px; padding:16px; box-shadow:var(--shadow-lg); margin:auto; }
      .tc-modal h3 { font-size:17px; font-weight:800; margin:0 0 10px; }
      .tc-loading { text-align:center; padding:20px; color:var(--color-text-muted); font-size:13px; }

      .tc-locked-box { text-align:center; padding:22px 14px; border-radius:18px; background:linear-gradient(135deg,#1e1b4b,#4c1d95); color:#fff; margin-bottom:12px; }
      .tc-locked-box .lock-icon { font-size:46px; margin-bottom:8px; }
      .tc-locked-box .lock-title { font-size:15px; font-weight:800; margin-bottom:6px; }
      .tc-locked-box .lock-date { font-size:12px; opacity:.9; }
      .tc-locked-box .lock-count { font-size:13px; font-weight:800; margin-top:10px; background:rgba(255,255,255,.18); display:inline-block; padding:6px 14px; border-radius:999px; }

      .tc-content-box { background:var(--color-surface-muted); border:1px solid var(--color-border); border-radius:14px; padding:14px; font-size:14px; line-height:1.8; white-space:pre-wrap; color:var(--color-text); margin:10px 0; }
      .tc-meta { font-size:11px; color:var(--color-text-muted); display:flex; flex-direction:column; gap:4px; margin-top:8px; }
      .tc-gallery { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:6px; margin-top:10px; }
      .tc-gallery-item { border-radius:10px; overflow:hidden; background:var(--color-surface-muted); aspect-ratio:1/1; border:1px solid var(--color-border); }
      .tc-gallery-item img, .tc-gallery-item video { width:100%; height:100%; object-fit:cover; display:block; }
      .tc-gallery-item a { width:100%; height:100%; display:flex; align-items:center; justify-content:center; font-size:20px; text-decoration:none; }

      .tc-modal-actions { display:flex; gap:8px; margin-top:14px; flex-wrap:wrap; }
      .tc-modal-actions .btn-primary { flex:1; padding:12px; }
      .tc-modal-actions .btn-secondary { flex:1; }
      .tc-danger-btn { flex:1; background:var(--color-danger); color:#fff; border:none; border-radius:14px; font-family:inherit; font-weight:700; cursor:pointer; padding:12px; }

      .tc-form-label { display:block; font-size:12px; font-weight:700; color:var(--color-text-muted); margin:10px 0 4px; }
      .tc-modal .input, .tc-modal select, .tc-modal textarea { width:100%; margin-bottom:4px; }
      .tc-modal textarea { min-height:120px; padding:10px 12px; border:1px solid var(--color-border); border-radius:10px; background:var(--color-surface-muted); font-family:inherit; font-size:14px; color:var(--color-text); resize:vertical; }
      .tc-file-list { display:flex; flex-direction:column; gap:5px; margin-top:6px; }
      .tc-file-item { font-size:11px; background:var(--color-surface-muted); padding:6px 10px; border-radius:8px; display:flex; justify-content:space-between; gap:8px; align-items:center; }
      .tc-file-item button { border:none; background:#fee2e2; color:#991b1b; border-radius:8px; padding:3px 8px; font-size:10px; font-weight:700; cursor:pointer; }
      .tc-preview-item { font-size:11px; background:var(--color-surface-muted); padding:6px 10px; border-radius:8px; display:flex; justify-content:space-between; gap:8px; }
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

  /* ===== State ===== */
  let rootRef = null;
  let ctxRef = null;
  let capsules = [];
  let profilesMap = {};
  let filterMode = "all"; // all | locked | opened | mine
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

  async function loadCapsules() {
    // ملاحظة: لا نطلب عمود content إطلاقاً (محمي في قاعدة البيانات)
    const res = await sb
      .from("time_capsules")
      .select("id, title, unlock_at, recipient_id, created_by, is_opened, opened_at, created_at, updated_at")
      .order("unlock_at", { ascending: true });

    if (res.error) {
      toast("خطأ في جلب الكبسولات: " + res.error.message);
      capsules = [];
      return;
    }
    capsules = res.data || [];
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
    realtimeChannel = sb.channel("time_capsules_" + Date.now());
    realtimeChannel.on("postgres_changes", { event: "*", schema: "public", table: "time_capsules" }, function () {
      clearTimeout(reloadTimer);
      reloadTimer = setTimeout(async function () {
        await loadCapsules();
        if (openDetailId) {
          const cap = capsules.find(function (c) { return c.id === openDetailId; });
          if (cap) openDetail(cap);
          else closeOverlay();
        } else {
          render();
        }
      }, 400);
    });
    realtimeChannel.subscribe();
  }

  function stopTicker() {
    if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
  }

  function startTicker() {
    stopTicker();
    tickTimer = setInterval(function () {
      // تحديث العدادات في القائمة
      let anyReadyNow = false;
      document.querySelectorAll("[data-tc-count]").forEach(function (el) {
        const iso = el.getAttribute("data-tc-count");
        const txt = timeLeftText(iso);
        if (txt) {
          el.textContent = "🔒 " + txt;
        } else {
          anyReadyNow = true;
        }
      });
      // إذا حان موعد كبسولة → أعد التحميل
      if (anyReadyNow && !openDetailId) {
        loadCapsules().then(function () { render(); });
      }
      // تحديث عداد نافذة التفاصيل المفتوحة
      const dCount = document.getElementById("tcDetailCount");
      if (dCount) {
        const iso = dCount.getAttribute("data-unlock");
        const txt = timeLeftText(iso);
        if (txt) {
          dCount.textContent = txt;
        } else {
          // انفتحت الآن → أعد جلب المحتوى
          if (openDetailId) {
            const cap = capsules.find(function (c) { return c.id === openDetailId; });
            if (cap) openDetail(cap);
          }
        }
      }
    }, 30000);
  }

  /* ===== Render List ===== */
  function render() {
    if (!rootRef) return;
    const canCreate = can("time_capsule.create");

    rootRef.innerHTML = `
      <div class="tc-wrap">
        <div class="tc-head">
          <h2>⏳ الكبسولة الزمنية</h2>
          ${canCreate ? `<button class="btn-primary tc-add-btn" id="tcAddBtn">+ كبسولة جديدة</button>` : ""}
        </div>

        <div class="tc-info">
          💌 اكتب رسالة للمستقبل وحدّد موعد فتحها. لا يستطيع المستلم رؤية النص أو الوسائط قبل موعد الفتح (محمي في قاعدة البيانات نفسها).
        </div>

        <div class="tc-tabs">
          <button class="tc-tab ${filterMode === "all" ? "active" : ""}" data-tc-filter="all">الكل</button>
          <button class="tc-tab ${filterMode === "locked" ? "active" : ""}" data-tc-filter="locked">🔒 مقفلة</button>
          <button class="tc-tab ${filterMode === "opened" ? "active" : ""}" data-tc-filter="opened">💌 مفتوحة/جاهزة</button>
          <button class="tc-tab ${filterMode === "mine" ? "active" : ""}" data-tc-filter="mine">✍️ أنشأتها</button>
        </div>

        <div id="tcListArea"></div>
      </div>
    `;

    const addBtn = rootRef.querySelector("#tcAddBtn");
    if (addBtn) addBtn.onclick = function () { openForm(null); };

    rootRef.querySelectorAll("[data-tc-filter]").forEach(function (b) {
      b.onclick = function () { filterMode = b.getAttribute("data-tc-filter"); render(); };
    });

    renderList();
  }

  function getFilteredCapsules() {
    const uid = currentUser() ? currentUser().id : null;
    const list = capsules.slice();

    const sorted = list.sort(function (a, b) {
      const aLocked = new Date(a.unlock_at).getTime() > Date.now();
      const bLocked = new Date(b.unlock_at).getTime() > Date.now();
      if (aLocked && !bLocked) return -1;
      if (!aLocked && bLocked) return 1;
      return new Date(a.unlock_at) - new Date(b.unlock_at);
    });

    return sorted.filter(function (c) {
      const locked = new Date(c.unlock_at).getTime() > Date.now();
      if (filterMode === "locked") return locked;
      if (filterMode === "opened") return !locked;
      if (filterMode === "mine") return c.created_by === uid;
      return true;
    });
  }

  function renderList() {
    const area = rootRef.querySelector("#tcListArea");
    if (!area) return;
    const list = getFilteredCapsules();

    if (!list.length) {
      area.innerHTML = `<div class="tc-empty">لا توجد كبسولات في هذا التصنيف بعد.</div>`;
      return;
    }

    const grid = document.createElement("div");
    grid.className = "tc-grid";

    list.forEach(function (c) {
      const locked = new Date(c.unlock_at).getTime() > Date.now();
      const uid = currentUser() ? currentUser().id : null;
      const isMine = c.created_by === uid;
      const isForMe = c.recipient_id === uid && !isMine;
      const recipient = profilesMap[c.recipient_id];
      const recipientName = c.recipient_id
        ? ((recipient && recipient.display_name) || "مستخدم")
        : "شخصية";

      const coverClass = locked ? "locked" : (c.is_opened ? "opened" : "ready");
      const coverIcon = locked ? "🔒" : (c.is_opened ? "💌" : "✨");
      let badge = "";
      if (locked) badge = "مقفلة";
      else if (c.is_opened) badge = "فُتحت";
      else badge = isForMe ? "جاهزة للفتح" : "جاهزة";

      let countHtml = "";
      if (locked) {
        countHtml = `<div class="tc-card-count" data-tc-count="${esc(c.unlock_at)}">🔒 ${esc(timeLeftText(c.unlock_at) || "الآن")}</div>`;
      } else if (c.is_opened) {
        countHtml = `<div class="tc-card-count opened">✅ فُتحت في ${esc(fmtDate(c.opened_at || c.unlock_at))}</div>`;
      } else {
        countHtml = `<div class="tc-card-count ready">✨ ${isForMe ? "جاهزة للفتح الآن!" : "جاهزة"}</div>`;
      }

      const card = document.createElement("div");
      card.className = "tc-card";
      card.innerHTML = `
        <div class="tc-cover ${coverClass}">
          <span>${coverIcon}</span>
          <span class="tc-cover-badge">${badge}</span>
        </div>
        <div class="tc-card-body">
          <div class="tc-card-title">${esc(c.title || "كبسولة")}</div>
          <div class="tc-card-date">📅 تُفتح: ${esc(fmtDate(c.unlock_at))}</div>
          <div class="tc-card-date">👤 المستلم: ${esc(isMine ? recipientName : "أنت")}</div>
          ${countHtml}
        </div>
      `;
      card.onclick = function () { openDetail(c); };
      grid.appendChild(card);
    });

    area.innerHTML = "";
    area.appendChild(grid);
  }

  /* ===== Detail Modal ===== */
  async function openDetail(cap) {
    closeOverlay();
    openDetailId = cap.id;

    const overlay = document.createElement("div");
    overlay.className = "tc-modal-overlay";
    overlay.innerHTML = `<div class="tc-modal"><div class="tc-loading">جاري التحميل...</div></div>`;
    overlay.onclick = function (e) { if (e.target === overlay) closeOverlay(); };
    document.body.appendChild(overlay);
    activeOverlay = overlay;

    const rpcRes = await sb.rpc("get_time_capsule_content", { p_capsule_id: cap.id });
    const modal = overlay.querySelector(".tc-modal");
    if (rpcRes.error) {
      modal.innerHTML = `<h3>خطأ</h3><p style="font-size:13px;color:var(--color-danger);">${esc(rpcRes.error.message)}</p><div class="tc-modal-actions"><button class="btn-secondary" id="tcCloseErr">إغلاق</button></div>`;
      modal.querySelector("#tcCloseErr").onclick = closeOverlay;
      return;
    }

    const data = rpcRes.data || {};
    const status = data.status;
    const uid = currentUser() ? currentUser().id : null;
    const isCreator = cap.created_by === uid;
    const canUpdate = isCreator || isAdmin();
    const canDelete = isAdmin() || (isCreator && can("time_capsule.delete"));

    const recipient = profilesMap[cap.recipient_id];
    const recipientName = cap.recipient_id ? ((recipient && recipient.display_name) || "مستخدم") : "شخصية (لنفسي)";
    const creator = profilesMap[cap.created_by];
    const creatorName = (creator && creator.display_name) || "مستخدم";

    if (status === "locked") {
      // المستلم قبل موعد الفتح
      modal.innerHTML = `
        <h3>🔒 ${esc(cap.title || "كبسولة مقفلة")}</h3>
        <div class="tc-locked-box">
          <div class="lock-icon">🔒</div>
          <div class="lock-title">هذه الكبسولة مقفلة</div>
          <div class="lock-date">📅 تُفتح بتاريخ: ${esc(fmtDateTime(cap.unlock_at))}</div>
          <div class="lock-count" id="tcDetailCount" data-unlock="${esc(cap.unlock_at)}">${esc(timeLeftText(cap.unlock_at) || "الآن")}</div>
        </div>
        <p style="font-size:12px;color:var(--color-text-muted);text-align:center;">لا يمكن رؤية محتواها قبل موعد الفتح.</p>
        <div class="tc-modal-actions">
          <button class="btn-secondary" id="tcCloseBtn">إغلاق</button>
        </div>
      `;
      modal.querySelector("#tcCloseBtn").onclick = closeOverlay;
      return;
    }

    if (status === "forbidden" || status === "not_found") {
      modal.innerHTML = `
        <h3>غير مصرح</h3>
        <p style="font-size:13px;color:var(--color-text-muted);">لا يمكنك الوصول إلى هذه الكبسولة.</p>
        <div class="tc-modal-actions"><button class="btn-secondary" id="tcCloseBtn">إغلاق</button></div>
      `;
      modal.querySelector("#tcCloseBtn").onclick = closeOverlay;
      return;
    }

    // status === "ok" → لدينا المحتوى
    const content = data.content || "";

    // جلب الوسائط (السياسة تفلتر تلقائياً حسب الصلاحية)
    let mediaRows = [];
    try {
      const medRes = await sb
        .from("time_capsule_media")
        .select("media(id, url, resource_type, mime, original_filename)")
        .eq("capsule_id", cap.id);
      mediaRows = medRes.data || [];
    } catch (_) {}

    const isRecipient = cap.recipient_id === uid && !isCreator;
    const canOpenNow = isRecipient && new Date(cap.unlock_at).getTime() <= Date.now() && !cap.is_opened;

    let lockNotice = "";
    if (data.locked) {
      // المنشئ يرى نصه، لكن مع تنبيه أن الكبسولة مقفلة للمستلم
      lockNotice = `
        <div class="tc-info" style="margin-bottom:8px;">
          🔒 هذه الكبسولة مقفلة للمستلم حتى ${esc(fmtDateTime(cap.unlock_at))} — أنت (المنشئ) ترى النص للتعديل.
        </div>
      `;
    }

    const mediaHtml = mediaRows.length ? `
      <div class="tc-gallery">
        ${mediaRows.map(function (row) {
          const m = row.media;
          if (!m) return "";
          if (m.resource_type === "image") {
            return `<div class="tc-gallery-item"><img src="${esc(safeUrl(m.url))}" alt=""></div>`;
          }
          if (m.resource_type === "video") {
            const isAudio = (m.mime || "").startsWith("audio/") || /\.(mp3|wav|m4a|webm|ogg)$/i.test(m.url);
            if (isAudio) return `<div class="tc-gallery-item"><a href="${esc(safeUrl(m.url))}" target="_blank" rel="noopener">🎵</a></div>`;
            return `<div class="tc-gallery-item"><video src="${esc(safeUrl(m.url))}" controls></video></div>`;
          }
          return `<div class="tc-gallery-item"><a href="${esc(safeUrl(m.url))}" target="_blank" rel="noopener">📄</a></div>`;
        }).join("")}
      </div>
    ` : "";

    modal.innerHTML = `
      <h3>${cap.is_opened ? "💌" : "📜"} ${esc(cap.title || "كبسولة")}</h3>
      ${lockNotice}
      <div class="tc-content-box">${esc(content)}</div>
      ${mediaHtml}
      <div class="tc-meta">
        <div>📅 موعد الفتح: ${esc(fmtDateTime(cap.unlock_at))}</div>
        <div>👤 المستلم: ${esc(cap.recipient_id === uid ? "أنت" : recipientName)}</div>
        <div>✍️ المنشئ: ${esc(cap.created_by === uid ? "أنت" : creatorName)}</div>
        ${cap.is_opened && cap.opened_at ? `<div>✅ فُتحت في: ${esc(fmtDateTime(cap.opened_at))}</div>` : ""}
      </div>

      <div class="tc-modal-actions">
        ${canOpenNow ? `<button class="btn-primary" id="tcOpenBtn">🔓 فتح الكبسولة</button>` : ""}
        ${canUpdate ? `<button class="btn-secondary" id="tcEditBtn">✏️ تعديل</button>` : ""}
        ${canDelete ? `<button class="tc-danger-btn" id="tcDelBtn">🗑️ حذف</button>` : ""}
        <button class="btn-secondary" id="tcCloseBtn">إغلاق</button>
      </div>
    `;

    const openBtn = modal.querySelector("#tcOpenBtn");
    if (openBtn) {
      openBtn.onclick = async function () {
        openBtn.disabled = true;
        const r = await sb.rpc("open_time_capsule", { p_capsule_id: cap.id });
        if (r.error) {
          toast("خطأ: " + r.error.message);
          openBtn.disabled = false;
          return;
        }
        toast("تم فتح الكبسولة 💌");
        await loadCapsules();
        const fresh = capsules.find(function (x) { return x.id === cap.id; });
        if (fresh) openDetail(fresh);
        else { closeOverlay(); render(); }
      };
    }

    const editBtn = modal.querySelector("#tcEditBtn");
    if (editBtn) editBtn.onclick = function () { closeOverlay(); openForm(cap, content); };

    const delBtn = modal.querySelector("#tcDelBtn");
    if (delBtn) delBtn.onclick = async function () {
      if (!canDelete) return;
      if (!confirm("حذف هذه الكبسولة نهائياً؟ لا يمكن التراجع.")) return;
      const { error } = await sb.from("time_capsules").delete().eq("id", cap.id);
      if (error) { toast("خطأ: " + error.message); return; }
      closeOverlay();
      toast("تم حذف الكبسولة ✅");
      await loadCapsules();
      render();
    };

    modal.querySelector("#tcCloseBtn").onclick = closeOverlay;
  }

  /* ===== Add/Edit Form ===== */
  async function openForm(cap, existingContent) {
    const isEdit = !!cap;
    if (isEdit && !(isAdmin() || (cap.created_by === (currentUser() && currentUser().id) && can("time_capsule.update")))) {
      toast("التعديل غير مصرح"); return;
    }
    if (!isEdit && !can("time_capsule.create")) { toast("الإنشاء للمدير فقط"); return; }

    closeOverlay();

    // إذا تعديل ولم يُمرر المحتوى، اجلبه عبر RPC
    if (isEdit && typeof existingContent !== "string") {
      try {
        const r = await sb.rpc("get_time_capsule_content", { p_capsule_id: cap.id });
        if (r.data && r.data.status === "ok") existingContent = r.data.content || "";
        else existingContent = "";
      } catch (_) { existingContent = ""; }
    }

    const otherUsers = Object.values(profilesMap).filter(function (u) {
      return u.id !== (currentUser() && currentUser().id);
    });

    const defaultUnlock = toLocalInput(new Date(Date.now() + 7 * 86400000).toISOString());

    const overlay = document.createElement("div");
    overlay.className = "tc-modal-overlay";
    overlay.innerHTML = `
      <div class="tc-modal">
        <h3>${isEdit ? "✏️ تعديل الكبسولة" : "⏳ كبسولة زمنية جديدة"}</h3>

        <label class="tc-form-label">عنوان الكبسولة *</label>
        <input class="input" id="tcFormTitle" value="${esc(cap ? (cap.title || "") : "")}" placeholder="مثال: رسالة إلى حبنا بعد سنة 💗">

        <label class="tc-form-label">محتوى الرسالة *</label>
        <textarea id="tcFormContent" placeholder="اكتب رسالتك للمستقبل هنا...">${esc(isEdit ? (existingContent || "") : "")}</textarea>

        <label class="tc-form-label">موعد الفتح (تاريخ ووقت) *</label>
        <input class="input" type="datetime-local" id="tcFormUnlock" value="${esc(isEdit ? toLocalInput(cap.unlock_at) : defaultUnlock)}">

        <label class="tc-form-label">المستلم</label>
        <select class="input" id="tcFormRecipient">
          <option value="">لنفسي (كبسولة شخصية)</option>
          ${otherUsers.map(function (u) {
            const sel = (isEdit && cap.recipient_id === u.id) ? "selected" : "";
            return `<option value="${esc(u.id)}" ${sel}>${esc(u.display_name || "مستخدم")}</option>`;
          }).join("")}
        </select>

        ${!isEdit ? `
          <label class="tc-form-label">صور / فيديوهات (اختياري)</label>
          <input type="file" class="input" id="tcFormMedia" multiple accept="image/*,video/*,audio/*,.pdf">
          <div class="tc-file-list" id="tcMediaPreview"></div>
        ` : ``}

        <div class="tc-modal-actions">
          <button class="btn-primary" id="tcSaveBtn">${isEdit ? "حفظ التعديلات" : "ختم الكبسولة 🔒"}</button>
          <button class="btn-secondary" id="tcCancelBtn">إلغاء</button>
        </div>
      </div>
    `;

    overlay.onclick = function (e) { if (e.target === overlay) closeOverlay(); };
    overlay.querySelector("#tcCancelBtn").onclick = closeOverlay;

    let pendingFiles = [];
    const fileInput = overlay.querySelector("#tcFormMedia");
    if (fileInput) {
      const preview = overlay.querySelector("#tcMediaPreview");
      fileInput.onchange = function () {
        pendingFiles = Array.from(fileInput.files || []);
        if (!pendingFiles.length) { preview.innerHTML = ""; return; }
        preview.innerHTML = pendingFiles.map(function (f) {
          return `<div class="tc-preview-item"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(f.name)}</span><span>${Math.round(f.size / 1024)} KB</span></div>`;
        }).join("");
      };
    }

    const saveBtn = overlay.querySelector("#tcSaveBtn");
    saveBtn.onclick = async function () {
      const title = overlay.querySelector("#tcFormTitle").value.trim();
      const content = overlay.querySelector("#tcFormContent").value.trim();
      const unlockLocal = overlay.querySelector("#tcFormUnlock").value;
      const recipientId = overlay.querySelector("#tcFormRecipient").value || null;

      if (!title) { toast("اكتب عنوان الكبسولة"); return; }
      if (!content) { toast("اكتب محتوى الرسالة"); return; }
      if (!unlockLocal) { toast("حدد موعد الفتح"); return; }

      const unlockAt = new Date(unlockLocal);
      if (isNaN(unlockAt.getTime())) { toast("موعد الفتح غير صالح"); return; }

      saveBtn.disabled = true;
      const oldTxt = saveBtn.textContent;
      saveBtn.textContent = "جاري الحفظ...";

      try {
        let capsuleId = isEdit ? cap.id : null;

        if (!isEdit) {
          const ins = await sb.from("time_capsules").insert({
            title: title,
            content: content,
            unlock_at: unlockAt.toISOString(),
            recipient_id: recipientId,
            created_by: currentUser().id,
            is_opened: false
          }).select("id").single();
          if (ins.error) throw ins.error;
          capsuleId = ins.data.id;
        } else {
          // تحديث بدون select (لأن عمود content غير قابل للقراءة المباشرة)
          const upd = await sb.from("time_capsules").update({
            title: title,
            content: content,
            unlock_at: unlockAt.toISOString(),
            recipient_id: recipientId
          }).eq("id", capsuleId);
          if (upd.error) throw upd.error;
        }

        // رفع الوسائط الجديدة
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

          const linkRes = await sb.from("time_capsule_media").insert({
            capsule_id: capsuleId,
            media_id: medRes.data.id
          });
          if (linkRes.error) throw linkRes.error;
        }

        closeOverlay();
        toast(isEdit ? "تم حفظ التعديلات ✅" : "تم ختم الكبسولة بنجاح 🔒");
        await loadCapsules();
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

  /* ===== Public API ===== */
  window.TimeCapsulePro = {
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
      rootRef.innerHTML = `<div class="panel"><p>جاري تحميل الكبسولات...</p></div>`;
      await loadProfiles();
      await loadCapsules();
      render();
      subscribeRealtime();
      startTicker();
    }
  };
})();
