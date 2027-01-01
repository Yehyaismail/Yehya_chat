// ============================================================================
// js/daily.js — قسم الرسالة اليومية (Daily Message 💌)
// ============================================================================
(function () {
  "use strict";

  if (window.__DAILY_PRO_LOADED__) return;
  window.__DAILY_PRO_LOADED__ = true;
  if (!window.APP_CONFIG || !window.supabase) return;

  const OWNER_ID = "069e6836-c0c7-40c9-a22f-81299ee92b10"; // يحيى: رسالة أي مستخدم تظهر له ولصاحبها فقط
  const cfg = window.APP_CONFIG;
  const sb = (window.ChatProSB || window.supabase.createClient(cfg.supabase.url, cfg.supabase.key));

  /* ===== Styles ===== */
  if (!document.getElementById("daily-pro-styles")) {
    const style = document.createElement("style");
    style.id = "daily-pro-styles";
    style.textContent = `
      .dl-wrap { display:flex; flex-direction:column; gap:14px; width:100%; min-width:0; }
      .dl-head { display:flex; align-items:center; justify-content:space-between; gap:10px; }
      .dl-head h2 { font-size:19px; font-weight:800; margin:0; color:var(--color-text); }
      .dl-add-btn { width:auto; padding:10px 14px; font-size:13px; border-radius:12px; }

      .dl-today-card {
        background: linear-gradient(135deg, #7c3aed 0%, #ec4899 100%);
        color: #fff; border-radius: 22px; padding: 22px; box-shadow: var(--shadow-lg);
        position: relative; overflow: hidden;
      }
      .dl-today-card::after {
        content: "💌"; position: absolute; bottom: -10px; left: -10px;
        font-size: 110px; opacity: 0.15; transform: rotate(-15deg);
      }
      .dl-today-label { font-size: 12px; opacity: .9; font-weight: 700; }
      .dl-today-date { font-size: 11px; opacity: .8; margin-top: 2px; }
      .dl-today-content {
        font-size: 17px; font-weight: 700; line-height: 1.8; margin: 14px 0 12px;
        white-space: pre-wrap; position: relative; z-index: 1;
      }
      .dl-today-footer { display: flex; justify-content: space-between; align-items: center; font-size: 11px; opacity: .9; position: relative; z-index: 1; }
      .dl-today-actions { display: flex; gap: 6px; margin-top: 12px; position: relative; z-index: 1; }
      .dl-mini-btn { background: rgba(255,255,255,.2); color: #fff; border: none; border-radius: 10px; padding: 6px 10px; font-family: inherit; font-size: 11px; font-weight: 700; cursor: pointer; }

      .dl-note { font-size: 11px; color: var(--color-text-muted); background: var(--color-surface-muted); border: 1px dashed var(--color-border); border-radius: 12px; padding: 8px 12px; text-align: center; }

      .dl-toolbar { display: flex; gap: 8px; flex-wrap: wrap; }
      .dl-tool { flex: 1; padding: 10px; border-radius: 12px; border: 1px solid var(--color-border); background: var(--color-surface); font-family: inherit; font-size: 12px; font-weight: 700; color: var(--color-text); cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; }
      .dl-tool.active { background: var(--color-brand-primary); color: #fff; border-color: transparent; }

      .dl-list { display: flex; flex-direction: column; gap: 10px; }
      .dl-item { background: var(--color-surface); border: 1px solid var(--color-border); border-radius: 16px; padding: 14px; box-shadow: var(--shadow-sm); position: relative; }
      .dl-item-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
      .dl-item-date { font-size: 11px; font-weight: 700; color: var(--color-brand-primary); }
      .dl-item-fav { background: none; border: none; cursor: pointer; font-size: 16px; padding: 2px; }
      .dl-item-content { font-size: 14px; color: var(--color-text); white-space: pre-wrap; line-height: 1.7; }
      .dl-item-foot { display: flex; justify-content: space-between; align-items: center; margin-top: 8px; font-size: 10px; color: var(--color-text-muted); }
      .dl-item-actions { display: flex; gap: 6px; }
      .dl-small-btn { border: 1px solid var(--color-border); background: var(--color-surface-muted); border-radius: 8px; padding: 4px 8px; font-family: inherit; font-size: 10px; font-weight: 700; cursor: pointer; color: var(--color-text); }
      .dl-small-btn.danger { background: #fee2e2; color: #991b1b; border-color: #fecaca; }
      .dl-badge-read { background: #d1fae5; color: #065f46; padding: 2px 7px; border-radius: 999px; font-size: 10px; font-weight: 700; }

      .dl-empty { text-align: center; padding: 24px 14px; color: var(--color-text-muted); font-size: 13px; border: 1px dashed var(--color-border); border-radius: 16px; background: var(--color-surface); }

      .dl-modal-overlay { position: fixed; inset: 0; background: rgba(15,23,42,.5); z-index: 500; display: flex; align-items: flex-start; justify-content: center; padding: 16px; overflow-y: auto; }
      .dl-modal { background: var(--color-surface); width: 100%; max-width: 460px; border-radius: 20px; padding: 16px; box-shadow: var(--shadow-lg); margin: auto; }
      .dl-modal h3 { font-size: 17px; font-weight: 800; margin: 0 0 12px; }
      .dl-label { display: block; font-size: 12px; font-weight: 700; color: var(--color-text-muted); margin: 10px 0 4px; }
      .dl-modal textarea { width: 100%; min-height: 110px; padding: 12px; border: 1px solid var(--color-border); border-radius: 10px; background: var(--color-surface-muted); font-family: inherit; font-size: 14px; color: var(--color-text); resize: vertical; }
      .dl-modal .input { width: 100%; margin-bottom: 4px; }
      .dl-modal-actions { display: flex; gap: 8px; margin-top: 14px; }
      .dl-modal-actions .btn-primary { flex: 1; padding: 12px; }
      .dl-modal-actions .btn-secondary { flex: 1; }
      .dl-random-box { background: var(--color-brand-gradient); color: #fff; border-radius: 18px; padding: 18px; margin-bottom: 12px; font-size: 15px; line-height: 1.8; white-space: pre-wrap; }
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
  function pad2(n) { return String(n).padStart(2, "0"); }
  function todayKey() {
    const n = new Date();
    return n.getFullYear() + "-" + pad2(n.getMonth() + 1) + "-" + pad2(n.getDate());
  }
  function fmtDateAr(dateStr) {
    if (!dateStr) return "";
    const d = new Date(dateStr + "T00:00:00");
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("ar-EG", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  }

  let rootRef = null;
  let ctxRef = null;
  let messages = [];
  let profilesMap = {};
  let filterMode = "all"; // all | favorites
  let activeOverlay = null;
  let realtimeChannel = null;
  let reloadTimer = null;

  function isAdmin() {
    return !!(ctxRef && ctxRef.state && ctxRef.state.profile && ctxRef.state.profile.role === "admin");
  }
  function can(perm) {
    return !!(ctxRef && ctxRef.can && ctxRef.can(perm));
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

  async function loadMessages() {
    const res = await sb
      .from("daily_messages")
      .select("*, daily_message_reads(user_id, read_at)")
      .order("scheduled_for", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false });

    if (res.error) {
      toast("خطأ في جلب الرسائل: " + res.error.message);
      messages = [];
      return;
    }

    const uid = ctxRef && ctxRef.state && ctxRef.state.user ? ctxRef.state.user.id : null;
    const admin = isAdmin();

    messages = (res.data || []).filter(function (m) {
      if (uid === OWNER_ID) return true; // يحيى وحده يرى الكل، لا أي مدير آخر
      if (m.author_id === uid || m.recipient_id === uid) return true;
      // بلا مستلم: إن كتبها يحيى فهي للجميع باختياره، وإن كتبها مستخدم فهي ليحيى وحده
      return !m.recipient_id && m.author_id === OWNER_ID;
    });
  }

  function closeOverlay() {
    if (activeOverlay) { try { activeOverlay.remove(); } catch (_) {} activeOverlay = null; }
  }
  function unsubscribeRealtime() {
    if (realtimeChannel) { try { sb.removeChannel(realtimeChannel); } catch (_) {} realtimeChannel = null; }
  }
  function subscribeRealtime() {
    unsubscribeRealtime();
    realtimeChannel = sb.channel("daily_messages_" + Date.now());
    realtimeChannel.on("postgres_changes", { event: "*", schema: "public", table: "daily_messages" }, function () {
      clearTimeout(reloadTimer);
      reloadTimer = setTimeout(async function () { await loadMessages(); render(); }, 400);
    });
    realtimeChannel.on("postgres_changes", { event: "*", schema: "public", table: "daily_message_reads" }, function () {
      clearTimeout(reloadTimer);
      reloadTimer = setTimeout(async function () { await loadMessages(); render(); }, 400);
    });
    realtimeChannel.subscribe();
  }

  function getTodayMessage() {
    const tk = todayKey();
    // رسالة اليوم المجدولة لتاريخ اليوم
    const todays = messages.filter(function (m) {
      return (m.scheduled_for && m.scheduled_for.slice(0, 10) === tk) || (!m.scheduled_for && m.created_at && m.created_at.slice(0, 10) === tk);
    });
    return todays.length ? todays[0] : null;
  }

  async function markAsRead(msgId) {
    try {
      await sb.rpc("mark_daily_read", { p_message_id: msgId });
    } catch (_) {}
  }

  function myId() {
    return ctxRef && ctxRef.state && ctxRef.state.user ? ctxRef.state.user.id : null;
  }
  // المستلم المقصود وحده تُحسب قراءته؛ فتح الكاتب/المدير للقسم لا يعني أن المستلم قرأ
  function isRecipient(m) {
    const uid = myId();
    if (!uid || m.author_id === uid) return false;
    if (m.recipient_id) return m.recipient_id === uid;
    // بلا مستلم من مستخدم = موجهة ليحيى وحده؛ وبلا مستلم من يحيى = للجميع
    return m.author_id === OWNER_ID ? true : uid === OWNER_ID;
  }
  function recipientHasRead(m) {
    const reads = Array.isArray(m.daily_message_reads) ? m.daily_message_reads : [];
    if (m.recipient_id) return reads.some(function (r) { return r.user_id === m.recipient_id; });
    if (m.author_id !== OWNER_ID) return reads.some(function (r) { return r.user_id === OWNER_ID; });
    return reads.some(function (r) { return r.user_id !== m.author_id; });
  }
  function hasReadByMe(m) {
    const uid = myId();
    if (!uid) return false;
    const reads = Array.isArray(m.daily_message_reads) ? m.daily_message_reads : [];
    return reads.some(function (r) { return r.user_id === uid; });
  }

  /* ===== Render ===== */
  function render() {
    if (!rootRef) return;
    const canCreate = can("daily.create");
    const todayMsg = getTodayMessage();

    rootRef.innerHTML = `
      <div class="dl-wrap">
        <div class="dl-head">
          <h2>💌 الرسالة اليومية</h2>
          ${canCreate ? `<button class="btn-primary dl-add-btn" id="dlAddBtn">+ رسالة جديدة</button>` : ""}
        </div>

        <div id="dlTodayArea"></div>

        <div class="dl-note">
          📬 إذا لم تفتح الموقع اليوم، سيصلك بريد إلكتروني يذكّرك بوجود رسالة جديدة ورابط الموقع.
        </div>

        <div class="dl-toolbar">
          <button class="dl-tool ${filterMode === "all" ? "active" : ""}" id="dlAllBtn">📚 كل الرسائل (${messages.length})</button>
          <button class="dl-tool ${filterMode === "favorites" ? "active" : ""}" id="dlFavBtn">⭐ المفضلة</button>
          <button class="dl-tool" id="dlRandomBtn">🎲 رسالة عشوائية</button>
        </div>

        <div id="dlListArea"></div>
      </div>
    `;

    const addBtn = rootRef.querySelector("#dlAddBtn");
    if (addBtn) addBtn.onclick = function () { openForm(null); };

    rootRef.querySelector("#dlAllBtn").onclick = function () { filterMode = "all"; render(); };
    rootRef.querySelector("#dlFavBtn").onclick = function () { filterMode = "favorites"; render(); };
    rootRef.querySelector("#dlRandomBtn").onclick = showRandomMessage;

    renderToday(todayMsg);
    renderList();
    markDueUnreadAsRead();
  }

  // فتح المستلم للقسم يعرض له الرسائل المستحقة (اليوم والأرشيف) فيُسجَّل أنه قرأها؛
  // رسائل المستقبل لا تُحسب، وفتح الكاتب/المدير لا يسجّل قراءة عن المستلم
  let markingDue = false;
  function markDueUnreadAsRead() {
    if (markingDue) return;
    const tk = todayKey();
    const due = messages.filter(function (m) {
      const day = m.scheduled_for ? String(m.scheduled_for).slice(0, 10)
        : (m.created_at ? String(m.created_at).slice(0, 10) : null);
      return day && day <= tk && isRecipient(m) && !hasReadByMe(m);
    });
    if (!due.length) return;
    markingDue = true;
    Promise.all(due.map(function (m) { return markAsRead(m.id); })).then(function () {
      due.forEach(function (m) {
        if (!Array.isArray(m.daily_message_reads)) m.daily_message_reads = [];
        if (!m.daily_message_reads.some(function (r) { return r.user_id === myId(); })) {
          m.daily_message_reads.push({ user_id: myId(), read_at: new Date().toISOString() });
        }
      });
      markingDue = false;
      if (window.NotifyPro && window.NotifyPro.refresh) window.NotifyPro.refresh();
    }).catch(function () { markingDue = false; });
  }

  function renderToday(msg) {
    const area = rootRef.querySelector("#dlTodayArea");
    if (!area) return;

    if (!msg) {
      area.innerHTML = `
        <div class="dl-empty" style="border-style:solid;background:var(--color-surface);">
          💌 لا توجد رسالة لليوم بعد.
          ${can("daily.create") ? `<br><button class="btn-primary" style="width:auto;margin-top:10px;padding:8px 14px;font-size:12px;" id="dlTodayAdd">+ كتابة رسالة اليوم</button>` : ""}
        </div>
      `;
      const b = area.querySelector("#dlTodayAdd");
      if (b) b.onclick = function () { openForm(null, true); };
      return;
    }

    const author = profilesMap[msg.author_id];
    const authorName = (author && author.display_name) || "الإدارة";
    const dateLabel = msg.scheduled_for ? fmtDateAr(msg.scheduled_for.slice(0, 10)) : fmtDateAr(msg.created_at.slice(0, 10));
    const mine = msg.author_id === myId();
    const read = mine ? recipientHasRead(msg) : hasReadByMe(msg);

    area.innerHTML = `
      <div class="dl-today-card">
        <div class="dl-today-label">💌 رسالة اليوم</div>
        <div class="dl-today-date">${esc(dateLabel)}</div>
        <div class="dl-today-content">${esc(msg.content)}</div>
        <div class="dl-today-footer">
          <span>✍️ من: ${esc(authorName)}</span>
          <span>${read ? "✅ تمت القراءة" : (mine ? "🕒 لم تُقرأ بعد" : "🕒 جديدة")}</span>
        </div>
        <div class="dl-today-actions">
          <button class="dl-mini-btn" id="dlTodayFav">${msg.is_favorite ? "⭐ مفضلة" : "☆ للمفضلة"}</button>
          ${(can("daily.update") || msg.author_id === (ctxRef.state.user && ctxRef.state.user.id)) ? `<button class="dl-mini-btn" id="dlTodayEdit">✏️ تعديل</button>` : ""}
          ${can("daily.delete") ? `<button class="dl-mini-btn" id="dlTodayDel">🗑️ حذف</button>` : ""}
        </div>
      </div>
    `;

    // تسجيل القراءة فقط عندما يفتح المستلم المقصود الرسالة، لا عند فتح كاتبها
    if (!read && isRecipient(msg)) {
      markAsRead(msg.id).then(function () {
        if (!Array.isArray(msg.daily_message_reads)) msg.daily_message_reads = [];
        if (!msg.daily_message_reads.some(function (r) { return r.user_id === myId(); })) {
          msg.daily_message_reads.push({ user_id: myId(), read_at: new Date().toISOString() });
        }
      });
    }

    area.querySelector("#dlTodayFav").onclick = function () { toggleFavorite(msg); };
    const editBtn = area.querySelector("#dlTodayEdit");
    if (editBtn) editBtn.onclick = function () { openForm(msg); };
    const delBtn = area.querySelector("#dlTodayDel");
    if (delBtn) delBtn.onclick = function () { deleteMessage(msg); };
  }

  function renderList() {
    const area = rootRef.querySelector("#dlListArea");
    if (!area) return;

    let list = messages.slice();
    if (filterMode === "favorites") list = list.filter(function (m) { return m.is_favorite; });

    const todayId = (getTodayMessage() || {}).id;
    list = list.filter(function (m) { return m.id !== todayId; });

    if (!list.length) {
      area.innerHTML = `<div class="dl-empty">لا توجد رسائل في الأرشيف بعد.</div>`;
      return;
    }

    const box = document.createElement("div");
    box.className = "dl-list";

    list.forEach(function (m) {
      const author = profilesMap[m.author_id];
      const authorName = (author && author.display_name) || "الإدارة";
      const dateStr = m.scheduled_for ? m.scheduled_for.slice(0, 10) : (m.created_at ? m.created_at.slice(0, 10) : "");
      const canEdit = can("daily.update") || m.author_id === (ctxRef.state.user && ctxRef.state.user.id);
      const canDel = can("daily.delete");
      const read = m.author_id === myId() ? recipientHasRead(m) : hasReadByMe(m);

      const item = document.createElement("div");
      item.className = "dl-item";
      item.innerHTML = `
        <div class="dl-item-head">
          <span class="dl-item-date">📅 ${esc(fmtDateAr(dateStr))}</span>
          <button class="dl-item-fav" data-fav="${esc(m.id)}" title="مفضلة">${m.is_favorite ? "⭐" : "☆"}</button>
        </div>
        <div class="dl-item-content">${esc(m.content)}</div>
        <div class="dl-item-foot">
          <span>✍️ ${esc(authorName)}${read ? ` • <span class="dl-badge-read">مقروءة</span>` : ""}</span>
          <div class="dl-item-actions">
            ${canEdit ? `<button class="dl-small-btn" data-edit="${esc(m.id)}">✏️</button>` : ""}
            ${canDel ? `<button class="dl-small-btn danger" data-del="${esc(m.id)}">🗑️</button>` : ""}
          </div>
        </div>
      `;
      box.appendChild(item);
    });

    area.innerHTML = "";
    area.appendChild(box);

    box.querySelectorAll("[data-fav]").forEach(function (b) {
      b.onclick = function () {
        const id = b.getAttribute("data-fav");
        const m = messages.find(function (x) { return x.id === id; });
        if (m) toggleFavorite(m);
      };
    });
    box.querySelectorAll("[data-edit]").forEach(function (b) {
      b.onclick = function () {
        const id = b.getAttribute("data-edit");
        const m = messages.find(function (x) { return x.id === id; });
        if (m) openForm(m);
      };
    });
    box.querySelectorAll("[data-del]").forEach(function (b) {
      b.onclick = function () {
        const id = b.getAttribute("data-del");
        const m = messages.find(function (x) { return x.id === id; });
        if (m) deleteMessage(m);
      };
    });
  }

  async function toggleFavorite(m) {
    if (!can("daily.update") && m.author_id !== (ctxRef.state.user && ctxRef.state.user.id)) {
      toast("التعديل للمدير فقط");
      return;
    }
    const newVal = !m.is_favorite;
    const { error } = await sb.from("daily_messages").update({ is_favorite: newVal }).eq("id", m.id);
    if (error) { toast("خطأ: " + error.message); return; }
    toast(newVal ? "أضيفت إلى المفضلة ⭐" : "أُزيلت من المفضلة");
    await loadMessages();
    render();
  }

  async function deleteMessage(m) {
    if (!can("daily.delete")) { toast("الحذف للمدير فقط"); return; }
    if (!confirm("حذف هذه الرسالة نهائياً؟")) return;
    const { error } = await sb.from("daily_messages").delete().eq("id", m.id);
    if (error) { toast("خطأ: " + error.message); return; }
    toast("تم حذف الرسالة ✅");
    await loadMessages();
    render();
  }

  function showRandomMessage() {
    const pool = messages.filter(function (m) { return m.content && m.content.trim(); });
    if (!pool.length) { toast("لا توجد رسائل بعد"); return; }
    const rnd = pool[Math.floor(Math.random() * pool.length)];
    const author = profilesMap[rnd.author_id];
    const authorName = (author && author.display_name) || "الإدارة";
    const dateStr = rnd.scheduled_for ? rnd.scheduled_for.slice(0, 10) : (rnd.created_at ? rnd.created_at.slice(0, 10) : "");

    closeOverlay();
    const overlay = document.createElement("div");
    overlay.className = "dl-modal-overlay";
    overlay.innerHTML = `
      <div class="dl-modal">
        <h3>🎲 رسالة عشوائية</h3>
        <div class="dl-random-box">${esc(rnd.content)}</div>
        <div style="font-size:11px;color:var(--color-text-muted);text-align:center;">✍️ ${esc(authorName)} • 📅 ${esc(fmtDateAr(dateStr))}</div>
        <div class="dl-modal-actions">
          <button class="btn-primary" id="dlRndAgain">🎲 أخرى</button>
          <button class="btn-secondary" id="dlRndClose">إغلاق</button>
        </div>
      </div>
    `;
    overlay.onclick = function (e) { if (e.target === overlay) closeOverlay(); };
    overlay.querySelector("#dlRndClose").onclick = closeOverlay;
    overlay.querySelector("#dlRndAgain").onclick = function () { closeOverlay(); showRandomMessage(); };
    document.body.appendChild(overlay);
    activeOverlay = overlay;
  }

  /* ===== Add/Edit Form ===== */
  function openForm(m, preselectToday) {
    const isEdit = !!m;
    if (isEdit && !can("daily.update") && m.author_id !== (ctxRef.state.user && ctxRef.state.user.id)) {
      toast("التعديل للمدير فقط"); return;
    }
    if (!isEdit && !can("daily.create")) { toast("الإضافة للمدير فقط"); return; }

    closeOverlay();
    const msg = m || {
      content: "",
      scheduled_for: preselectToday ? todayKey() : todayKey(),
      recipient_id: ""
    };

    const otherUsers = Object.values(profilesMap).filter(function (u) {
      return u.id !== (ctxRef.state.user && ctxRef.state.user.id);
    });

    const overlay = document.createElement("div");
    overlay.className = "dl-modal-overlay";
    overlay.innerHTML = `
      <div class="dl-modal">
        <h3>${isEdit ? "✏️ تعديل الرسالة" : "💌 رسالة جديدة"}</h3>

        <label class="dl-label">نص الرسالة *</label>
        <textarea id="dlContent" placeholder="اكتب رسالتك الجميلة هنا...">${esc(msg.content || "")}</textarea>

        <label class="dl-label">تاريخ الجدولة (ستظهر في هذا اليوم)</label>
        <input class="input" type="date" id="dlDate" value="${esc((msg.scheduled_for || todayKey()).slice(0, 10))}">

        <label class="dl-label">المستلم</label>
        ${(ctxRef.state.user && ctxRef.state.user.id === OWNER_ID) ? `
        <select class="input" id="dlRecipient">
          <option value="">للجميع (أي مستخدم يفتح الموقع)</option>
          ${otherUsers.map(function (u) {
            return `<option value="${esc(u.id)}" ${msg.recipient_id === u.id ? "selected" : ""}>${esc(u.display_name || "مستخدم")}</option>`;
          }).join("")}
        </select>` : `<div class="dl-note">🔒 رسالتك تظهر ليحيى ولك فقط، لا يراها أي مستخدم آخر</div>
        <input type="hidden" id="dlRecipient" value="${OWNER_ID}">`}

        <div class="dl-modal-actions">
          <button class="btn-primary" id="dlSave">${isEdit ? "حفظ التعديلات" : "حفظ الرسالة"}</button>
          <button class="btn-secondary" id="dlCancel">إلغاء</button>
        </div>
      </div>
    `;

    overlay.onclick = function (e) { if (e.target === overlay) closeOverlay(); };
    overlay.querySelector("#dlCancel").onclick = closeOverlay;

    const saveBtn = overlay.querySelector("#dlSave");
    saveBtn.onclick = async function () {
      const content = overlay.querySelector("#dlContent").value.trim();
      const scheduled_for = overlay.querySelector("#dlDate").value || null;
      const recipient_id = overlay.querySelector("#dlRecipient").value || null;

      if (!content) { toast("اكتب نص الرسالة"); return; }

      saveBtn.disabled = true;
      const oldTxt = saveBtn.textContent;
      saveBtn.textContent = "جاري الحفظ...";

      try {
        if (isEdit) {
          const res = await sb.from("daily_messages").update({
            content: content,
            scheduled_for: scheduled_for,
            recipient_id: recipient_id
          }).eq("id", msg.id);
          if (res.error) throw res.error;
        } else {
          const res = await sb.from("daily_messages").insert({
            content: content,
            author_id: ctxRef.state.user.id,
            recipient_id: recipient_id,
            scheduled_for: scheduled_for
          });
          if (res.error) throw res.error;
        }

        closeOverlay();
        toast(isEdit ? "تم حفظ التعديلات ✅" : "تمت إضافة الرسالة ✅");
        await loadMessages();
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

  window.DailyPro = {
    cleanup() {
      unsubscribeRealtime();
      closeOverlay();
    },
    async render(container, ctx) {
      rootRef = container;
      ctxRef = ctx;
      unsubscribeRealtime();
      closeOverlay();
      rootRef.innerHTML = `<div class="panel"><p>جاري تحميل الرسالة اليومية...</p></div>`;
      await loadProfiles();
      await loadMessages();
      render();
      subscribeRealtime();
    }
  };
})();
