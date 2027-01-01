// ============================================================================
// js/shared.js — المساحة المشتركة (Shared Space 📝) مع Realtime
// ============================================================================
(function () {
  "use strict";

  if (window.__SHARED_PRO_LOADED__) return;
  window.__SHARED_PRO_LOADED__ = true;
  if (!window.APP_CONFIG || !window.supabase) return;

  const cfg = window.APP_CONFIG;
  const sb = (window.ChatProSB || window.supabase.createClient(cfg.supabase.url, cfg.supabase.key));

  /* ===== Styles ===== */
  if (!document.getElementById("shared-pro-styles")) {
    const style = document.createElement("style");
    style.id = "shared-pro-styles";
    style.textContent = `
      .sh-wrap { display:flex; flex-direction:column; gap:14px; width:100%; min-width:0; }
      .sh-head { display:flex; align-items:center; justify-content:space-between; gap:10px; }
      .sh-head h2 { font-size:19px; font-weight:800; margin:0; color:var(--color-text); }
      .sh-add-btn { width:auto; padding:10px 14px; font-size:13px; border-radius:12px; }
      .sh-live-badge { display:inline-flex; align-items:center; gap:5px; background:#d1fae5; color:#065f46; padding:3px 10px; border-radius:999px; font-size:11px; font-weight:700; }
      .sh-live-badge i { width:7px; height:7px; border-radius:50%; background:#10b981; display:inline-block; animation: shPulse 1.5s infinite; }
      @keyframes shPulse { 0%,100%{opacity:1;} 50%{opacity:.3;} }

      .sh-tabs { display:flex; gap:8px; overflow-x:auto; padding-bottom:2px; }
      .sh-tab { padding:7px 13px; border-radius:999px; border:1px solid var(--color-border); background:var(--color-surface); font-family:inherit; font-size:12px; font-weight:700; color:var(--color-text-muted); cursor:pointer; white-space:nowrap; }
      .sh-tab.active { background:var(--color-brand-primary); color:#fff; border-color:transparent; }

      .sh-grid { display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:12px; }
      .sh-card { background:var(--color-surface); border:1px solid var(--color-border); border-radius:16px; padding:12px; box-shadow:var(--shadow-sm); cursor:pointer; display:flex; flex-direction:column; gap:6px; min-width:0; transition:transform .12s; }
      .sh-card:active { transform:scale(.99); }
      .sh-card-type { font-size:10px; font-weight:800; color:var(--color-brand-primary); }
      .sh-card-title { font-size:13px; font-weight:800; color:var(--color-text); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
      .sh-card-preview { font-size:11px; color:var(--color-text-muted); display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; min-height:28px; }
      .sh-card-meta { font-size:10px; color:var(--color-text-muted); display:flex; justify-content:space-between; align-items:center; gap:4px; }
      .sh-progress { height:5px; border-radius:999px; background:var(--color-border); overflow:hidden; margin-top:2px; }
      .sh-progress > i { display:block; height:100%; background:var(--color-brand-gradient); }

      .sh-empty { text-align:center; padding:26px 14px; color:var(--color-text-muted); font-size:13px; border:1px dashed var(--color-border); border-radius:16px; background:var(--color-surface); }

      .sh-modal-overlay { position:fixed; inset:0; background:rgba(15,23,42,.5); z-index:500; display:flex; align-items:flex-start; justify-content:center; padding:16px; overflow-y:auto; }
      .sh-modal { background:var(--color-surface); width:100%; max-width:500px; border-radius:20px; padding:16px; box-shadow:var(--shadow-lg); margin:auto; }
      .sh-modal h3 { font-size:17px; font-weight:800; margin:0 0 12px; }
      .sh-label { display:block; font-size:12px; font-weight:700; color:var(--color-text-muted); margin:10px 0 4px; }
      .sh-modal .input, .sh-modal select, .sh-modal textarea { width:100%; margin-bottom:4px; }
      .sh-modal textarea { min-height:110px; padding:10px 12px; border:1px solid var(--color-border); border-radius:8px; background:var(--color-surface-muted); font-family:inherit; font-size:14px; color:var(--color-text); resize:vertical; }
      .sh-modal-actions { display:flex; gap:8px; margin-top:14px; }
      .sh-modal-actions .btn-primary { flex:1; padding:12px; }
      .sh-modal-actions .btn-secondary { flex:1; }
      .sh-danger-btn { flex:1; background:var(--color-danger); color:#fff; border:none; border-radius:14px; font-family:inherit; font-weight:700; cursor:pointer; padding:12px; }

      /* Checklist */
      .sh-checklist { display:flex; flex-direction:column; gap:8px; margin-top:10px; }
      .sh-chk-item { display:flex; align-items:center; gap:10px; padding:10px 12px; border-radius:12px; background:var(--color-surface-muted); border:1px solid var(--color-border); }
      .sh-chk-item.checked { opacity:.65; }
      .sh-chk-item.checked .sh-chk-text { text-decoration:line-through; }
      .sh-chk-box { width:22px; height:22px; border-radius:6px; border:2px solid var(--color-brand-primary); background:#fff; cursor:pointer; flex-shrink:0; display:flex; align-items:center; justify-content:center; font-size:13px; color:var(--color-brand-primary); font-weight:900; }
      .sh-chk-box.on { background:var(--color-brand-primary); color:#fff; }
      .sh-chk-text { flex:1; font-size:13px; font-weight:600; color:var(--color-text); word-break:break-word; }
      .sh-chk-del { background:none; border:none; cursor:pointer; font-size:15px; padding:4px; opacity:.6; }
      .sh-chk-del:hover { opacity:1; }
      .sh-chk-add { display:flex; gap:6px; margin-top:8px; }
      .sh-chk-add input { flex:1; padding:10px 12px; border-radius:10px; border:1.5px solid var(--color-border); background:var(--color-surface); font-family:inherit; font-size:13px; outline:none; }
      .sh-chk-add input:focus { border-color:var(--color-brand-primary); }
      .sh-chk-add button { width:42px; height:42px; border-radius:10px; border:none; background:var(--color-brand-gradient); color:#fff; font-size:18px; cursor:pointer; flex-shrink:0; }

      .sh-history-list { display:flex; flex-direction:column; gap:6px; margin-top:12px; max-height:180px; overflow-y:auto; padding-right:4px; }
      .sh-history-item { font-size:11px; color:var(--color-text-muted); background:var(--color-surface-muted); padding:8px 10px; border-radius:8px; display:flex; justify-content:space-between; gap:8px; }
      .sh-history-item strong { color:var(--color-text); }

      .sh-content-view { font-size:14px; color:var(--color-text); white-space:pre-wrap; line-height:1.7; padding:10px 12px; background:var(--color-surface-muted); border-radius:10px; margin-top:6px; }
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
  function fmtDate(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleDateString("ar-EG", { month: "short", day: "numeric" }) + " • " +
      d.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
  }

  const NOTE_TYPES = {
    note:      { label: "ملاحظة",     icon: "📝", color: "#8b5cf6" },
    checklist: { label: "قائمة مهام", icon: "✅", color: "#10b981" },
    wishlist:  { label: "قائمة أمنيات", icon: "🌟", color: "#f59e0b" },
    idea:      { label: "فكرة",        icon: "💡", color: "#ec4899" }
  };

  const ACTION_LABELS = {
    create: "أضاف",
    update: "عدّل",
    delete: "حذف",
    checklist_add: "أضاف عنصراً",
    checklist_toggle: "حدّث حالة عنصر",
    checklist_delete: "حذف عنصراً"
  };

  let rootRef = null;
  let ctxRef = null;
  let notes = [];
  let checklistMap = {}; // noteId -> items[]
  let profilesMap = {};
  let filterType = "all";
  let searchQuery = "";
  let activeOverlay = null;
  let currentDetailNote = null;
  let realtimeChannel = null;
  let reloadTimer = null;

  function can(perm) {
    return !!(ctxRef && ctxRef.can && ctxRef.can(perm));
  }
  function currentUser() {
    return ctxRef && ctxRef.state && ctxRef.state.user ? ctxRef.state.user : null;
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

  async function loadNotes() {
    const res = await sb
      .from("shared_notes")
      .select("*")
      .order("updated_at", { ascending: false });

    if (res.error) {
      toast("خطأ في جلب المساحة: " + res.error.message);
      notes = [];
      return;
    }
    notes = res.data || [];

    // جلب عناصر القوائم لكل الملاحظات من نوع checklist
    const chkIds = notes.filter(function (n) { return n.note_type === "checklist"; }).map(function (n) { return n.id; });
    checklistMap = {};
    if (chkIds.length) {
      const chkRes = await sb
        .from("shared_checklist_items")
        .select("*")
        .in("note_id", chkIds)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });
      (chkRes.data || []).forEach(function (item) {
        if (!checklistMap[item.note_id]) checklistMap[item.note_id] = [];
        checklistMap[item.note_id].push(item);
      });
    }
  }

  function closeOverlay() {
    if (activeOverlay) { try { activeOverlay.remove(); } catch (_) {} activeOverlay = null; }
  }
  function unsubscribeRealtime() {
    if (realtimeChannel) { try { sb.removeChannel(realtimeChannel); } catch (_) {} realtimeChannel = null; }
  }
  function subscribeRealtime() {
    unsubscribeRealtime();
    realtimeChannel = sb.channel("shared_space_" + Date.now());
    realtimeChannel.on("postgres_changes", { event: "*", schema: "public", table: "shared_notes" }, function () {
      clearTimeout(reloadTimer);
      reloadTimer = setTimeout(async function () {
        await loadNotes();
        if (currentDetailNote) {
          // تحديث نافذة التفاصيل المفتوحة إن وُجدت
          const updated = notes.find(function (n) { return n.id === currentDetailNote.id; });
          if (updated) { currentDetailNote = updated; openDetail(updated); }
          else closeOverlay();
        } else {
          render();
        }
      }, 400);
    });
    realtimeChannel.on("postgres_changes", { event: "*", schema: "public", table: "shared_checklist_items" }, function () {
      clearTimeout(reloadTimer);
      reloadTimer = setTimeout(async function () {
        await loadNotes();
        if (currentDetailNote && currentDetailNote.note_type === "checklist") {
          const updated = notes.find(function (n) { return n.id === currentDetailNote.id; });
          if (updated) { currentDetailNote = updated; openDetail(updated); }
        }
      }, 400);
    });
    realtimeChannel.subscribe();
  }

  function render() {
    if (!rootRef) return;
    const canCreate = can("shared.create");

    rootRef.innerHTML = `
      <div class="sh-wrap">
        <div class="sh-head">
          <h2>📝 المساحة المشتركة <span class="sh-live-badge"><i></i> مباشر</span></h2>
          ${canCreate ? `<button class="btn-primary sh-add-btn" id="shAddBtn">+ جديد</button>` : ""}
        </div>

        <div class="sh-search" style="position:relative;">
          <input id="shSearchInput" type="text" placeholder="ابحث في الملاحظات..." value="${esc(searchQuery)}"
            style="width:100%; padding:11px 38px 11px 14px; border-radius:14px; border:1.5px solid var(--color-border); background:var(--color-surface); font-family:inherit; font-size:14px; outline:none;">
          <span style="position:absolute; right:12px; top:50%; transform:translateY(-50%); opacity:.6;">🔍</span>
        </div>

        <div class="sh-tabs">
          <button class="sh-tab ${filterType === "all" ? "active" : ""}" data-type="all">الكل</button>
          ${Object.keys(NOTE_TYPES).map(function (k) {
            return `<button class="sh-tab ${filterType === k ? "active" : ""}" data-type="${k}">${NOTE_TYPES[k].icon} ${NOTE_TYPES[k].label}</button>`;
          }).join("")}
        </div>

        <div id="shListArea"></div>
      </div>
    `;

    const addBtn = rootRef.querySelector("#shAddBtn");
    if (addBtn) addBtn.onclick = function () { openForm(null); };

    rootRef.querySelectorAll("[data-type]").forEach(function (b) {
      b.onclick = function () { filterType = b.getAttribute("data-type"); render(); };
    });

    const searchInp = rootRef.querySelector("#shSearchInput");
    searchInp.oninput = function () {
      searchQuery = searchInp.value;
      clearTimeout(searchInp._t);
      searchInp._t = setTimeout(function () { renderList(); }, 200);
    };

    renderList();
  }

  function getFilteredList() {
    let list = notes.slice();
    if (filterType !== "all") list = list.filter(function (n) { return n.note_type === filterType; });
    if (searchQuery) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(function (n) {
        return (n.title || "").toLowerCase().includes(q) || (n.content || "").toLowerCase().includes(q);
      });
    }
    return list;
  }

  function renderList() {
    const area = rootRef.querySelector("#shListArea");
    if (!area) return;
    const list = getFilteredList();

    if (!list.length) {
      area.innerHTML = `<div class="sh-empty">لا توجد ملاحظات بعد. اضغط "+ جديد" للبدء بمساحة مشتركة 💗</div>`;
      return;
    }

    const grid = document.createElement("div");
    grid.className = "sh-grid";

    list.forEach(function (n) {
      const meta = NOTE_TYPES[n.note_type] || NOTE_TYPES.note;
      const author = profilesMap[n.updated_by] || profilesMap[n.created_by];
      const authorName = (author && author.display_name) || "مستخدم";

      let preview = n.content || "";
      let progressHtml = "";
      let checklistInfo = "";

      if (n.note_type === "checklist") {
        const items = checklistMap[n.id] || [];
        const doneCount = items.filter(function (i) { return i.is_checked; }).length;
        const totalCount = items.length;
        const pct = totalCount ? Math.round(doneCount / totalCount * 100) : 0;
        checklistInfo = `<div class="sh-card-meta"><span>${doneCount}/${totalCount} منجز</span><span>${pct}%</span></div><div class="sh-progress"><i style="width:${pct}%"></i></div>`;
        preview = items.length ? items.slice(0, 3).map(function (i) { return (i.is_checked ? "✅" : "⬜") + " " + i.text; }).join(" · ") : "قائمة فارغة";
      }

      const card = document.createElement("div");
      card.className = "sh-card";
      card.innerHTML = `
        <div class="sh-card-type">${meta.icon} ${esc(meta.label)}</div>
        <div class="sh-card-title">${esc(n.title || "(بدون عنوان)")}</div>
        <div class="sh-card-preview">${esc(preview).slice(0, 140)}</div>
        ${checklistInfo}
        <div class="sh-card-meta"><span>✍️ ${esc(authorName)}</span><span>${fmtDate(n.updated_at)}</span></div>
      `;
      card.onclick = function () { openDetail(n); };
      grid.appendChild(card);
    });

    area.innerHTML = "";
    area.appendChild(grid);
  }

  function openDetail(n) {
    currentDetailNote = n;
    closeOverlay();
    const meta = NOTE_TYPES[n.note_type] || NOTE_TYPES.note;
    const canUpdate = can("shared.update");
    const canDelete = can("shared.delete");
    const isChecklist = n.note_type === "checklist";
    const items = checklistMap[n.id] || [];

    const overlay = document.createElement("div");
    overlay.className = "sh-modal-overlay";
    overlay.innerHTML = `
      <div class="sh-modal">
        <h3>${meta.icon} ${esc(n.title || "(بدون عنوان)")}</h3>
        <div style="font-size:11px;color:var(--color-text-muted);margin-bottom:8px;">
          ${esc(meta.label)} • آخر تحديث: ${fmtDate(n.updated_at)}
        </div>

        ${!isChecklist && n.content ? `<div class="sh-content-view">${esc(n.content)}</div>` : ""}

        ${isChecklist ? `
          <div class="sh-checklist" id="shChecklistArea"></div>
          ${canUpdate ? `
            <div class="sh-chk-add">
              <input type="text" id="shNewItemInput" placeholder="أضف عنصراً جديداً للقائمة...">
              <button id="shAddItemBtn">+</button>
            </div>
          ` : ""}
        ` : ""}

        <div class="sh-history-list" id="shHistoryList"></div>

        <div class="sh-modal-actions">
          ${canUpdate ? `<button class="btn-secondary" id="shEditBtn">✏️ تعديل</button>` : ""}
          ${canDelete ? `<button class="sh-danger-btn" id="shDelBtn">🗑️ حذف</button>` : ""}
          <button class="btn-secondary" id="shCloseBtn">إغلاق</button>
        </div>
      </div>
    `;
    overlay.onclick = function (e) { if (e.target === overlay) closeOverlay(); };
    overlay.querySelector("#shCloseBtn").onclick = function () { currentDetailNote = null; closeOverlay(); };

    const editBtn = overlay.querySelector("#shEditBtn");
    if (editBtn) editBtn.onclick = function () { closeOverlay(); openForm(n); };

    const delBtn = overlay.querySelector("#shDelBtn");
    if (delBtn) delBtn.onclick = async function () {
      if (!canDelete) return;
      if (!confirm("حذف هذه الملاحظة نهائياً؟")) return;
      await sb.from("shared_notes_history").insert({
        note_id: n.id, actor_id: currentUser().id, action: "delete",
        details: { title: n.title }
      });
      const { error } = await sb.from("shared_notes").delete().eq("id", n.id);
      if (error) { toast("خطأ: " + error.message); return; }
      currentDetailNote = null;
      closeOverlay();
      toast("تم حذف الملاحظة ✅");
      await loadNotes();
      render();
    };

    if (isChecklist) renderChecklist(overlay, n);
    loadHistory(overlay, n);

    document.body.appendChild(overlay);
    activeOverlay = overlay;
  }

  function renderChecklist(overlay, n) {
    const area = overlay.querySelector("#shChecklistArea");
    if (!area) return;
    const items = checklistMap[n.id] || [];
    const canUpdate = can("shared.update");

    if (!items.length) {
      area.innerHTML = `<div style="text-align:center;padding:14px;font-size:12px;color:var(--color-text-muted);">القائمة فارغة بعد.</div>`;
    } else {
      area.innerHTML = items.map(function (it) {
        return `
          <div class="sh-chk-item ${it.is_checked ? "checked" : ""}">
            <button class="sh-chk-box ${it.is_checked ? "on" : ""}" data-toggle="${esc(it.id)}">${it.is_checked ? "✓" : ""}</button>
            <div class="sh-chk-text">${esc(it.text)}</div>
            ${canUpdate ? `<button class="sh-chk-del" data-delitem="${esc(it.id)}">🗑️</button>` : ""}
          </div>
        `;
      }).join("");
    }

    area.querySelectorAll("[data-toggle]").forEach(function (b) {
      b.onclick = async function () {
        if (!canUpdate) return;
        const id = b.getAttribute("data-toggle");
        const item = items.find(function (x) { return x.id === id; });
        if (!item) return;
        const { error } = await sb.from("shared_checklist_items").update({ is_checked: !item.is_checked }).eq("id", id);
        if (error) { toast("خطأ: " + error.message); return; }
        await sb.from("shared_notes_history").insert({
          note_id: n.id, actor_id: currentUser().id, action: "checklist_toggle",
          details: { item_text: item.text, is_checked: !item.is_checked }
        });
      };
    });

    area.querySelectorAll("[data-delitem]").forEach(function (b) {
      b.onclick = async function () {
        if (!canUpdate) return;
        const id = b.getAttribute("data-delitem");
        const item = items.find(function (x) { return x.id === id; });
        const { error } = await sb.from("shared_checklist_items").delete().eq("id", id);
        if (error) { toast("خطأ: " + error.message); return; }
        await sb.from("shared_notes_history").insert({
          note_id: n.id, actor_id: currentUser().id, action: "checklist_delete",
          details: { item_text: item ? item.text : "" }
        });
      };
    });

    const addBtn = overlay.querySelector("#shAddItemBtn");
    const addInput = overlay.querySelector("#shNewItemInput");
    if (addBtn && addInput) {
      const addItem = async function () {
        const text = addInput.value.trim();
        if (!text) return;
        addInput.value = "";
        const currentItems = checklistMap[n.id] || [];
        const maxOrder = currentItems.reduce(function (mx, x) { return Math.max(mx, x.sort_order || 0); }, 0);
        const { error } = await sb.from("shared_checklist_items").insert({
          note_id: n.id, text: text, is_checked: false, sort_order: maxOrder + 10
        });
        if (error) { toast("خطأ: " + error.message); return; }
        await sb.from("shared_notes_history").insert({
          note_id: n.id, actor_id: currentUser().id, action: "checklist_add",
          details: { item_text: text }
        });
      };
      addBtn.onclick = addItem;
      addInput.onkeydown = function (e) { if (e.key === "Enter") { e.preventDefault(); addItem(); } };
    }
  }

  async function loadHistory(overlay, n) {
    const list = overlay.querySelector("#shHistoryList");
    if (!list) return;
    try {
      const res = await sb
        .from("shared_notes_history")
        .select("*")
        .eq("note_id", n.id)
        .order("created_at", { ascending: false })
        .limit(10);
      const rows = res.data || [];
      if (!rows.length) { list.innerHTML = ""; return; }
      list.innerHTML = `<div style="font-size:11px;font-weight:700;color:var(--color-text-muted);margin-bottom:2px;">📜 سجل التغييرات</div>` +
        rows.map(function (r) {
          const actor = profilesMap[r.actor_id];
          const actorName = (actor && actor.display_name) || "مستخدم";
          const actTxt = ACTION_LABELS[r.action] || r.action;
          const detailTxt = r.details && r.details.item_text ? " — " + r.details.item_text : "";
          return `<div class="sh-history-item"><strong>${esc(actorName)}</strong> ${esc(actTxt)}${esc(detailTxt)}<span>${fmtDate(r.created_at)}</span></div>`;
        }).join("");
    } catch (_) {}
  }

  function openForm(n) {
    const isEdit = !!n;
    if (isEdit && !can("shared.update")) { toast("التعديل غير مصرح"); return; }
    if (!isEdit && !can("shared.create")) { toast("الإضافة غير مصرح بها"); return; }

    closeOverlay();
    const m = n || { title: "", content: "", note_type: "note" };

    const overlay = document.createElement("div");
    overlay.className = "sh-modal-overlay";
    overlay.innerHTML = `
      <div class="sh-modal">
        <h3>${isEdit ? "✏️ تعديل" : "📝 إضافة جديد"}</h3>

        <label class="sh-label">النوع</label>
        <select class="input" id="shFormType">
          ${Object.keys(NOTE_TYPES).map(function (k) {
            return `<option value="${k}" ${m.note_type === k ? "selected" : ""}>${NOTE_TYPES[k].icon} ${NOTE_TYPES[k].label}</option>`;
          }).join("")}
        </select>

        <label class="sh-label">العنوان</label>
        <input class="input" id="shFormTitle" value="${esc(m.title || "")}" placeholder="مثال: أفكار هدايا 🌸">

        <div id="shContentWrap" style="${m.note_type === "checklist" ? "display:none;" : ""}">
          <label class="sh-label">المحتوى</label>
          <textarea id="shFormContent" placeholder="اكتب هنا...">${esc(m.content || "")}</textarea>
        </div>

        <div class="sh-modal-actions">
          <button class="btn-primary" id="shSaveBtn">${isEdit ? "حفظ التعديلات" : "حفظ"}</button>
          <button class="btn-secondary" id="shCancelBtn">إلغاء</button>
        </div>
      </div>
    `;

    overlay.onclick = function (e) { if (e.target === overlay) closeOverlay(); };
    overlay.querySelector("#shCancelBtn").onclick = closeOverlay;

    const typeSel = overlay.querySelector("#shFormType");
    const contentWrap = overlay.querySelector("#shContentWrap");
    typeSel.onchange = function () {
      contentWrap.style.display = typeSel.value === "checklist" ? "none" : "block";
    };

    const saveBtn = overlay.querySelector("#shSaveBtn");
    saveBtn.onclick = async function () {
      const note_type = typeSel.value;
      const title = overlay.querySelector("#shFormTitle").value.trim();
      const content = overlay.querySelector("#shFormContent").value.trim();

      if (!title && note_type !== "checklist") { toast("اكتب عنواناً أو محتوى"); return; }

      saveBtn.disabled = true;
      const oldTxt = saveBtn.textContent;
      saveBtn.textContent = "جاري الحفظ...";

      try {
        if (isEdit) {
          const { error } = await sb.from("shared_notes").update({
            note_type: note_type,
            title: title || null,
            content: note_type === "checklist" ? null : (content || null)
          }).eq("id", m.id);
          if (error) throw error;
          await sb.from("shared_notes_history").insert({
            note_id: m.id, actor_id: currentUser().id, action: "update",
            details: { title: title }
          });
        } else {
          const { data, error } = await sb.from("shared_notes").insert({
            note_type: note_type,
            title: title || null,
            content: note_type === "checklist" ? null : (content || null),
            created_by: currentUser().id,
            updated_by: currentUser().id
          }).select().single();
          if (error) throw error;
          await sb.from("shared_notes_history").insert({
            note_id: data.id, actor_id: currentUser().id, action: "create",
            details: { title: title }
          });
        }

        closeOverlay();
        toast(isEdit ? "تم حفظ التعديلات ✅" : "تمت الإضافة ✅");
        await loadNotes();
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

  window.SharedPro = {
    cleanup() {
      unsubscribeRealtime();
      closeOverlay();
      currentDetailNote = null;
    },
    async render(container, ctx) {
      rootRef = container;
      ctxRef = ctx;
      unsubscribeRealtime();
      closeOverlay();
      rootRef.innerHTML = `<div class="panel"><p>جاري تحميل المساحة المشتركة...</p></div>`;
      await loadProfiles();
      await loadNotes();
      render();
      subscribeRealtime();
    }
  };
})();
