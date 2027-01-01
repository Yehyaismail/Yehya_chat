// ============================================================================
// js/quick_links.js — حساباتي وروابطي (لوحة الروابط السريعة)
// ============================================================================
(function () {
  "use strict";
  if (window.__QUICK_LINKS_LOADED__) return;
  window.__QUICK_LINKS_LOADED__ = true;
  if (!window.APP_CONFIG || !window.supabase) return;

  const cfg = window.APP_CONFIG;
  const sb = (window.ChatProSB || window.supabase.createClient(cfg.supabase.url, cfg.supabase.key));

  if (!document.getElementById("ql-styles")) {
    const style = document.createElement("style");
    style.id = "ql-styles";
    style.textContent = `
      .ql-wrap { display:flex; flex-direction:column; gap:14px; width:100%; min-width:0; }
      .ql-head { display:flex; align-items:center; justify-content:space-between; gap:10px; }
      .ql-head h2 { font-size:19px; font-weight:800; margin:0; color:var(--color-text); }
      .ql-add-btn { width:auto; padding:10px 14px; font-size:13px; border-radius:12px; }

      .ql-intro { background:linear-gradient(135deg,#7c3aed,#ec4899); color:#fff; padding:16px; border-radius:16px; box-shadow:var(--shadow-md); }
      .ql-intro h3 { margin:0 0 4px; font-size:16px; font-weight:800; }
      .ql-intro p { margin:0; font-size:12px; opacity:.92; line-height:1.6; }

      .ql-tabs { display:flex; gap:8px; overflow-x:auto; padding-bottom:4px; }
      .ql-tab { padding:7px 14px; border-radius:999px; border:1px solid var(--color-border); background:var(--color-surface); font-family:inherit; font-size:12px; font-weight:700; color:var(--color-text-muted); cursor:pointer; white-space:nowrap; }
      .ql-tab.active { background:var(--color-brand-primary); color:#fff; border-color:transparent; }

      .ql-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; }
      .ql-card { background:var(--color-surface); border:1px solid var(--color-border); border-radius:16px; padding:14px 12px; box-shadow:var(--shadow-sm); cursor:pointer; display:flex; flex-direction:column; align-items:center; text-align:center; gap:6px; transition:transform .12s, box-shadow .15s; position:relative; }
      .ql-card:active { transform:scale(.97); }
      .ql-card:hover { box-shadow:var(--shadow-md); }
      .ql-card-icon { width:52px; height:52px; border-radius:14px; display:flex; align-items:center; justify-content:center; font-size:26px; background:var(--color-surface-muted); }
      .ql-card-title { font-size:13px; font-weight:800; color:var(--color-text); line-height:1.3; }
      .ql-card-desc { font-size:10px; color:var(--color-text-muted); line-height:1.4; }
      .ql-card-open { font-size:10px; font-weight:800; color:var(--color-brand-primary); margin-top:2px; }
      .ql-card-admin-badge { position:absolute; top:6px; right:6px; background:#fee2e2; color:#991b1b; font-size:9px; font-weight:800; padding:2px 6px; border-radius:999px; }
      .ql-card-actions { position:absolute; top:6px; left:6px; display:flex; gap:3px; }
      .ql-mini-btn { width:24px; height:24px; border-radius:8px; border:1px solid var(--color-border); background:var(--color-surface); font-size:11px; cursor:pointer; display:flex; align-items:center; justify-content:center; }
      .ql-mini-btn.danger { background:#fee2e2; border-color:#fecaca; color:#991b1b; }

      .ql-empty { text-align:center; padding:24px; color:var(--color-text-muted); font-size:13px; border:1px dashed var(--color-border); border-radius:16px; background:var(--color-surface); }

      .ql-modal-overlay { position:fixed; inset:0; background:rgba(15,23,42,.55); z-index:500; display:flex; align-items:flex-start; justify-content:center; padding:16px; overflow-y:auto; }
      .ql-modal { background:var(--color-surface); width:100%; max-width:460px; border-radius:20px; padding:16px; box-shadow:var(--shadow-lg); margin:auto; }
      .ql-modal h3 { font-size:17px; font-weight:800; margin:0 0 12px; }
      .ql-field { margin-bottom:10px; }
      .ql-field label { display:block; font-size:12px; font-weight:700; color:var(--color-text-muted); margin-bottom:4px; }
      .ql-field input, .ql-field select, .ql-field textarea { width:100%; padding:10px 12px; border:1.5px solid var(--color-border); border-radius:10px; background:var(--color-surface); font-family:inherit; font-size:13px; color:var(--color-text); outline:none; }
      .ql-field textarea { min-height:60px; resize:vertical; }
      .ql-check-row { display:flex; align-items:center; gap:8px; font-size:13px; font-weight:600; margin-bottom:10px; }
      .ql-check-row input { width:18px; height:18px; accent-color:var(--color-brand-primary); }
      .ql-modal-actions { display:flex; gap:8px; margin-top:14px; }
      .ql-modal-actions .btn-primary { flex:1; padding:12px; }
      .ql-modal-actions .btn-secondary { flex:1; }
    `;
    document.head.appendChild(style);
  }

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
  function closeOverlay() {
    const ov = document.querySelector(".ql-modal-overlay");
    if (ov) ov.remove();
  }
  function isAdmin() {
    return !!(ctxRef && ctxRef.state && ctxRef.state.profile && ctxRef.state.profile.role === "admin");
  }

  const CATEGORIES = {
    admin: { label: "🎛️ لوحات التحكم", icon: "🎛️" },
    site: { label: "🌐 الموقع", icon: "🌐" },
    email: { label: "📧 البريد", icon: "📧" },
    services: { label: "☁️ الخدمات", icon: "☁️" }
  };

  let rootRef = null;
  let ctxRef = null;
  let items = [];
  let filterCat = "all";
  let channel = null;
  let reloadTimer = null;

  async function loadItems() {
    const { data, error } = await sb.from("quick_links").select("*").order("sort_order", { ascending: true });
    if (error) { toast("خطأ: " + error.message); items = []; return; }
    items = data || [];
  }

  function unsubscribe() { if (channel) { try { sb.removeChannel(channel); } catch (_) {} channel = null; } }
  function subscribe() {
    unsubscribe();
    channel = sb.channel("quick_links_" + Date.now());
    channel.on("postgres_changes", { event: "*", schema: "public", table: "quick_links" }, function () {
      clearTimeout(reloadTimer);
      reloadTimer = setTimeout(async function () { await loadItems(); renderUI(); }, 400);
    });
    channel.subscribe();
  }

  function renderUI() {
    const admin = isAdmin();
    const cats = Array.from(new Set(items.map(function (i) { return i.category || "admin"; })));

    rootRef.innerHTML = `
      <div class="ql-wrap">
        <div class="ql-head">
          <h2>🔗 حساباتي وروابطي</h2>
          ${admin ? `<button class="btn-primary ql-add-btn" id="qlAddBtn">+ رابط جديد</button>` : ""}
        </div>

        <div class="ql-intro">
          <h3>كل روابطك المهمة بمكان واحد ✨</h3>
          <p>اضغط على أي بطاقة لفتح الرابط في نافذة جديدة.</p>
        </div>

        <div class="ql-tabs">
          <button class="ql-tab ${filterCat === "all" ? "active" : ""}" data-qlcat="all">الكل (${items.length})</button>
          ${cats.map(function (k) {
            const c = CATEGORIES[k] || { label: k };
            const count = items.filter(function (i) { return (i.category || "admin") === k; }).length;
            return `<button class="ql-tab ${filterCat === k ? "active" : ""}" data-qlcat="${esc(k)}">${esc(c.label)} (${count})</button>`;
          }).join("")}
        </div>

        <div id="qlListArea"></div>
      </div>
    `;

    const addBtn = rootRef.querySelector("#qlAddBtn");
    if (addBtn) addBtn.onclick = function () { openForm(null); };

    rootRef.querySelectorAll("[data-qlcat]").forEach(function (b) {
      b.onclick = function () { filterCat = b.getAttribute("data-qlcat"); renderUI(); };
    });

    renderList();
  }

  function renderList() {
    const area = rootRef.querySelector("#qlListArea");
    if (!area) return;
    const admin = isAdmin();
    const list = items.filter(function (i) {
      if (filterCat !== "all" && (i.category || "admin") !== filterCat) return false;
      if (i.is_admin_only && !admin) return false;
      return true;
    });

    if (!list.length) {
      area.innerHTML = `<div class="ql-empty">لا توجد روابط في هذا التصنيف بعد.</div>`;
      return;
    }

    const grid = document.createElement("div");
    grid.className = "ql-grid";

    list.forEach(function (it) {
      const cat = CATEGORIES[it.category] || CATEGORIES.admin;
      const card = document.createElement("div");
      card.className = "ql-card";
      card.innerHTML = `
        ${it.is_admin_only ? `<span class="ql-card-admin-badge">🔒</span>` : ""}
        ${admin ? `<div class="ql-card-actions">
          <button class="ql-mini-btn" data-edit="${esc(it.id)}" title="تعديل">✏️</button>
          <button class="ql-mini-btn danger" data-del="${esc(it.id)}" title="حذف">🗑️</button>
        </div>` : ""}
        <div class="ql-card-icon">${esc(it.icon || "🔗")}</div>
        <div class="ql-card-title">${esc(it.title)}</div>
        ${it.description ? `<div class="ql-card-desc">${esc(it.description)}</div>` : ""}
        <div class="ql-card-open">فتح ↗</div>
      `;
      card.onclick = function (e) {
        if (e.target && e.target.closest && e.target.closest("[data-edit],[data-del]")) return;
        window.open(safeUrl(it.url), "_blank", "noopener");
      };
      grid.appendChild(card);
    });

    area.innerHTML = "";
    area.appendChild(grid);

    if (admin) {
      grid.querySelectorAll("[data-edit]").forEach(function (b) {
        b.onclick = function (e) {
          e.stopPropagation();
          const id = b.getAttribute("data-edit");
          const it = items.find(function (x) { return x.id === id; });
          if (it) openForm(it);
        };
      });
      grid.querySelectorAll("[data-del]").forEach(function (b) {
        b.onclick = async function (e) {
          e.stopPropagation();
          const id = b.getAttribute("data-del");
          if (!confirm("حذف هذا الرابط؟")) return;
          const { error } = await sb.from("quick_links").delete().eq("id", id);
          if (error) { toast("خطأ: " + error.message); return; }
          toast("تم الحذف ✅");
          await loadItems();
          renderUI();
        };
      });
    }
  }

  function openForm(it) {
    if (!isAdmin()) { toast("للمدير فقط"); return; }
    closeOverlay();
    const isEdit = !!it;
    const m = it || { title: "", url: "", icon: "🔗", category: "admin", description: "", is_admin_only: false };

    const overlay = document.createElement("div");
    overlay.className = "ql-modal-overlay";
    overlay.innerHTML = `
      <div class="ql-modal">
        <h3>${isEdit ? "✏️ تعديل الرابط" : "🔗 رابط جديد"}</h3>

        <div class="ql-field">
          <label>العنوان *</label>
          <input type="text" id="qlFormTitle" value="${esc(m.title)}" placeholder="مثال: Supabase Dashboard">
        </div>

        <div class="ql-field">
          <label>الرابط (URL) *</label>
          <input type="url" id="qlFormUrl" value="${esc(m.url)}" placeholder="https://...">
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div class="ql-field">
            <label>الأيقونة (إيموجي)</label>
            <input type="text" id="qlFormIcon" value="${esc(m.icon)}" maxlength="4">
          </div>
          <div class="ql-field">
            <label>التصنيف</label>
            <select id="qlFormCat">
              ${Object.keys(CATEGORIES).map(function (k) {
                return `<option value="${k}" ${m.category === k ? "selected" : ""}>${CATEGORIES[k].label}</option>`;
              }).join("")}
            </select>
          </div>
        </div>

        <div class="ql-field">
          <label>وصف مختصر (اختياري)</label>
          <textarea id="qlFormDesc" placeholder="ما هو هذا الرابط؟">${esc(m.description || "")}</textarea>
        </div>

        <label class="ql-check-row">
          <input type="checkbox" id="qlFormAdminOnly" ${m.is_admin_only ? "checked" : ""}>
          🔒 للمدير فقط (لا يراه المستخدم العادي)
        </label>

        <div class="ql-modal-actions">
          <button class="btn-primary" id="qlSaveBtn">${isEdit ? "💾 حفظ" : "➕ إضافة"}</button>
          <button class="btn-secondary" id="qlCancelBtn">إلغاء</button>
        </div>
      </div>
    `;
    overlay.onclick = function (e) { if (e.target === overlay) closeOverlay(); };
    overlay.querySelector("#qlCancelBtn").onclick = closeOverlay;

    const saveBtn = overlay.querySelector("#qlSaveBtn");
    saveBtn.onclick = async function () {
      const title = overlay.querySelector("#qlFormTitle").value.trim();
      const url = overlay.querySelector("#qlFormUrl").value.trim();
      const icon = overlay.querySelector("#qlFormIcon").value.trim() || "🔗";
      const category = overlay.querySelector("#qlFormCat").value;
      const description = overlay.querySelector("#qlFormDesc").value.trim();
      const is_admin_only = overlay.querySelector("#qlFormAdminOnly").checked;

      if (!title) { toast("اكتب عنواناً"); return; }
      if (!url) { toast("اكتب رابطاً"); return; }
      if (!/^https?:\/\//i.test(url)) { toast("الرابط يجب أن يبدأ بـ http:// أو https://"); return; }

      saveBtn.disabled = true;
      const oldTxt = saveBtn.textContent;
      saveBtn.textContent = "جاري الحفظ...";

      try {
        const payload = { title, url, icon, category, description: description || null, is_admin_only };
        let res;
        if (isEdit) {
          res = await sb.from("quick_links").update(payload).eq("id", it.id);
        } else {
          const maxOrd = items.reduce(function (mx, i) { return Math.max(mx, Number(i.sort_order || 0)); }, 0);
          res = await sb.from("quick_links").insert({
            ...payload,
            sort_order: maxOrd + 10,
            created_by: ctxRef.state.user.id
          });
        }
        if (res.error) throw res.error;
        closeOverlay();
        toast(isEdit ? "تم الحفظ ✅" : "تمت الإضافة ✅");
        await loadItems();
        renderUI();
      } catch (err) {
        toast("خطأ: " + (err.message || err));
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = oldTxt;
      }
    };

    document.body.appendChild(overlay);
  }

  window.QuickLinksPro = {
    cleanup() { unsubscribe(); closeOverlay(); },
    async render(container, ctx) {
      rootRef = container;
      ctxRef = ctx;
      unsubscribe();
      closeOverlay();
      filterCat = "all";
      rootRef.innerHTML = `<div class="panel"><p>جاري تحميل الروابط...</p></div>`;
      await loadItems();
      renderUI();
      subscribe();
    }
  };
})();
