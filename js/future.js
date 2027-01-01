// ============================================================================
// js/future.js — قسم مستقبلنا (Our Future 🌟)
// ============================================================================
(function () {
  "use strict";

  if (window.__FUTURE_PRO_LOADED__) return;
  window.__FUTURE_PRO_LOADED__ = true;
  if (!window.APP_CONFIG || !window.supabase) return;

  const cfg = window.APP_CONFIG;
  const sb = (window.ChatProSB || window.supabase.createClient(cfg.supabase.url, cfg.supabase.key));

  /* ===== Styles ===== */
  if (!document.getElementById("future-pro-styles")) {
    const style = document.createElement("style");
    style.id = "future-pro-styles";
    style.textContent = `
      .ft-wrap { display:flex; flex-direction:column; gap:14px; width:100%; min-width:0; }
      .ft-head { display:flex; align-items:center; justify-content:space-between; gap:10px; }
      .ft-head h2 { font-size:19px; font-weight:800; margin:0; color:var(--color-text); }
      .ft-add-btn { width:auto; padding:10px 14px; font-size:13px; border-radius:12px; }

      .ft-summary { background:var(--color-brand-gradient); color:#fff; border-radius:20px; padding:18px; box-shadow:var(--shadow-md); display:flex; justify-content:space-between; align-items:center; gap:12px; }
      .ft-summary-num { font-size:26px; font-weight:800; line-height:1.1; }
      .ft-summary-lbl { font-size:11px; opacity:.9; }
      .ft-summary-box { text-align:center; flex:1; }

      .ft-tabs { display:flex; gap:8px; overflow-x:auto; padding-bottom:2px; }
      .ft-tab { padding:7px 13px; border-radius:999px; border:1px solid var(--color-border); background:var(--color-surface); font-family:inherit; font-size:12px; font-weight:700; color:var(--color-text-muted); cursor:pointer; white-space:nowrap; }
      .ft-tab.active { background:var(--color-brand-primary); color:#fff; border-color:transparent; }

      .ft-grid { display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:12px; }
      .ft-card { background:var(--color-surface); border:1px solid var(--color-border); border-radius:18px; overflow:hidden; box-shadow:var(--shadow-sm); cursor:pointer; display:flex; flex-direction:column; transition:transform .12s; min-width:0; }
      .ft-card:active { transform:scale(.99); }
      .ft-card-cover { width:100%; aspect-ratio:16/10; background:var(--color-surface-muted); display:flex; align-items:center; justify-content:center; font-size:36px; overflow:hidden; position:relative; }
      .ft-card-cover img { width:100%; height:100%; object-fit:cover; display:block; }
      .ft-done-badge { position:absolute; top:8px; right:8px; background:#10b981; color:#fff; font-size:10px; font-weight:800; padding:3px 8px; border-radius:999px; }
      .ft-card-body { padding:10px 12px 12px; display:flex; flex-direction:column; gap:5px; min-width:0; }
      .ft-card-cat { font-size:10px; font-weight:800; color:var(--color-brand-primary); }
      .ft-card-title { font-size:13px; font-weight:800; color:var(--color-text); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
      .ft-card-date { font-size:10px; color:var(--color-text-muted); }
      .ft-bar { height:7px; border-radius:999px; background:var(--color-border); overflow:hidden; margin-top:2px; }
      .ft-bar > i { display:block; height:100%; background:var(--color-brand-gradient); }
      .ft-bar-txt { font-size:10px; font-weight:700; color:var(--color-text-muted); text-align:left; }

      .ft-empty { text-align:center; padding:26px 14px; color:var(--color-text-muted); font-size:13px; border:1px dashed var(--color-border); border-radius:16px; background:var(--color-surface); }

      .ft-modal-overlay { position:fixed; inset:0; background:rgba(15,23,42,.5); z-index:500; display:flex; align-items:flex-start; justify-content:center; padding:16px; overflow-y:auto; }
      .ft-modal { background:var(--color-surface); width:100%; max-width:460px; border-radius:20px; padding:16px; box-shadow:var(--shadow-lg); margin:auto; }
      .ft-modal h3 { font-size:17px; font-weight:800; margin:0 0 12px; }
      .ft-label { display:block; font-size:12px; font-weight:700; color:var(--color-text-muted); margin:10px 0 4px; }
      .ft-modal .input, .ft-modal select, .ft-modal textarea { width:100%; margin-bottom:4px; }
      .ft-modal textarea { min-height:76px; padding:10px 12px; border:1px solid var(--color-border); border-radius:8px; background:var(--color-surface-muted); font-family:inherit; font-size:14px; color:var(--color-text); resize:vertical; }
      .ft-row2 { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:10px; }
      .ft-check-row { display:flex; align-items:center; gap:8px; margin:10px 0; font-size:13px; font-weight:600; }
      .ft-check-row input { width:18px; height:18px; accent-color:var(--color-brand-primary); }
      .ft-modal-actions { display:flex; gap:8px; margin-top:14px; }
      .ft-modal-actions .btn-primary { flex:1; padding:12px; }
      .ft-modal-actions .btn-secondary { flex:1; }
      .ft-danger-btn { flex:1; background:var(--color-danger); color:#fff; border:none; border-radius:14px; font-family:inherit; font-weight:700; cursor:pointer; padding:12px; }
      .ft-range-val { font-size:12px; font-weight:800; color:var(--color-brand-primary); text-align:left; }
      .ft-cover-preview { margin-top:6px; border-radius:10px; overflow:hidden; max-height:120px; }
      .ft-cover-preview img { width:100%; height:120px; object-fit:cover; display:block; }
      .ft-preview { display:flex; flex-direction:column; gap:5px; margin-top:6px; }
      .ft-preview-item { font-size:11px; background:var(--color-surface-muted); padding:6px 10px; border-radius:8px; display:flex; justify-content:space-between; gap:8px; }
      .ft-gallery { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:6px; margin-top:8px; }
      .ft-gallery-item { border-radius:10px; overflow:hidden; background:var(--color-surface-muted); aspect-ratio:1/1; cursor:pointer; border:1px solid var(--color-border); }
      .ft-gallery-item img, .ft-gallery-item video { width:100%; height:100%; object-fit:cover; display:block; }
      .ft-gallery-item .ft-file { width:100%; height:100%; display:flex; align-items:center; justify-content:center; font-size:20px; text-decoration:none; color:var(--color-text); }
      .ft-detail-desc { font-size:13px; color:var(--color-text); white-space:pre-wrap; line-height:1.7; margin-top:8px; }
      .ft-lightbox { position:fixed; inset:0; background:rgba(8,8,18,.92); z-index:600; display:flex; align-items:center; justify-content:center; padding:16px; }
      .ft-lightbox img { max-width:100%; max-height:90vh; border-radius:12px; }
      .ft-lightbox-close { position:absolute; top:16px; left:16px; width:40px; height:40px; border-radius:50%; border:none; background:#fff; font-size:18px; cursor:pointer; }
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
  function fmtDate(dateStr) {
    if (!dateStr) return "";
    const d = new Date(dateStr + "T00:00:00");
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("ar-EG", { year: "numeric", month: "short", day: "numeric" });
  }
  function daysUntil(dateStr) {
    if (!dateStr) return null;
    const d = new Date(dateStr + "T00:00:00");
    if (isNaN(d.getTime())) return null;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((d.getTime() - today.getTime()) / 86400000);
  }

  const CATEGORIES = {
    dream: { label: "حلم", icon: "🌠", color: "#8b5cf6" },
    goal:  { label: "هدف", icon: "🎯", color: "#ec4899" },
    plan:  { label: "خطة", icon: "🗺️", color: "#0ea5e9" },
    wish:  { label: "أمنية", icon: "✨", color: "#f59e0b" },
    place: { label: "مكان نريد زيارته", icon: "📍", color: "#10b981" }
  };

  let rootRef = null;
  let ctxRef = null;
  let goals = [];
  let activeCat = "all";
  let activeOverlay = null;
  let realtimeChannel = null;
  let reloadTimer = null;

  function can(perm) {
    return !!(ctxRef && ctxRef.can && ctxRef.can(perm));
  }

  async function loadGoals() {
    const res = await sb
      .from("future_goals")
      .select("*, future_goal_media(media(*))")
      .order("is_done", { ascending: true })
      .order("target_date", { ascending: true, nullsFirst: false });

    if (res.error) {
      toast("خطأ في جلب مستقبلنا: " + res.error.message);
      goals = [];
      return;
    }
    goals = res.data || [];
  }

  function closeOverlay() {
    if (activeOverlay) { try { activeOverlay.remove(); } catch (_) {} activeOverlay = null; }
  }
  function unsubscribeRealtime() {
    if (realtimeChannel) { try { sb.removeChannel(realtimeChannel); } catch (_) {} realtimeChannel = null; }
  }
  function subscribeRealtime() {
    unsubscribeRealtime();
    realtimeChannel = sb.channel("future_goals_" + Date.now());
    realtimeChannel.on("postgres_changes", { event: "*", schema: "public", table: "future_goals" }, function () {
      clearTimeout(reloadTimer);
      reloadTimer = setTimeout(async function () { await loadGoals(); render(); }, 400);
    });
    realtimeChannel.subscribe();
  }

  function openLightbox(url) {
    const box = document.createElement("div");
    box.className = "ft-lightbox";
    box.innerHTML = `<button class="ft-lightbox-close">✕</button><img src="${esc(safeUrl(url))}" alt="">`;
    box.onclick = function (e) {
      if (e.target === box || e.target.classList.contains("ft-lightbox-close")) box.remove();
    };
    document.body.appendChild(box);
  }

  /* ===== Render Main ===== */
  function render() {
    if (!rootRef) return;
    const canCreate = can("future.create");

    const total = goals.length;
    const done = goals.filter(function (g) { return g.is_done; }).length;
    const avgProgress = total
      ? Math.round(goals.reduce(function (sum, g) { return sum + Number(g.progress || 0); }, 0) / total)
      : 0;

    rootRef.innerHTML = `
      <div class="ft-wrap">
        <div class="ft-head">
          <h2>🌟 مستقبلنا</h2>
          ${canCreate ? `<button class="btn-primary ft-add-btn" id="ftAddBtn">+ إضافة جديد</button>` : ""}
        </div>

        <div class="ft-summary">
          <div class="ft-summary-box">
            <div class="ft-summary-num">${total}</div>
            <div class="ft-summary-lbl">إجمالي الأحلام والأهداف</div>
          </div>
          <div class="ft-summary-box">
            <div class="ft-summary-num">${done}</div>
            <div class="ft-summary-lbl">تم إنجازها</div>
          </div>
          <div class="ft-summary-box">
            <div class="ft-summary-num">${avgProgress}%</div>
            <div class="ft-summary-lbl">متوسط التقدّم</div>
          </div>
        </div>

        <div class="ft-tabs">
          <button class="ft-tab ${activeCat === "all" ? "active" : ""}" data-cat="all">الكل</button>
          ${Object.keys(CATEGORIES).map(function (k) {
            return `<button class="ft-tab ${activeCat === k ? "active" : ""}" data-cat="${k}">${CATEGORIES[k].icon} ${CATEGORIES[k].label}</button>`;
          }).join("")}
        </div>

        <div id="ftListArea"></div>
      </div>
    `;

    const addBtn = rootRef.querySelector("#ftAddBtn");
    if (addBtn) addBtn.onclick = function () { openForm(null); };

    rootRef.querySelectorAll("[data-cat]").forEach(function (b) {
      b.onclick = function () { activeCat = b.getAttribute("data-cat"); render(); };
    });

    renderList(can("future.update"), can("future.delete"));
  }

  function renderList(canUpdate, canDelete) {
    const area = rootRef.querySelector("#ftListArea");
    if (!area) return;

    const filtered = goals.filter(function (g) {
      return activeCat === "all" ? true : g.category === activeCat;
    });

    if (!filtered.length) {
      area.innerHTML = `<div class="ft-empty">لا توجد أهداف أو أحلام في هذا التصنيف بعد.</div>`;
      return;
    }

    const grid = document.createElement("div");
    grid.className = "ft-grid";

    filtered.forEach(function (g) {
      const meta = CATEGORIES[g.category] || CATEGORIES.goal;
      const progress = g.is_done ? 100 : Number(g.progress || 0);
      const diff = daysUntil(g.target_date);
      let dateTxt = "";
      if (g.target_date) {
        if (g.is_done) dateTxt = "✅ تم الإنجاز";
        else if (diff > 0) dateTxt = `⏳ متبقي ${diff} يوم`;
        else if (diff === 0) dateTxt = "🎯 الموعد اليوم";
        else dateTxt = `⏰ فات الموعد بـ ${Math.abs(diff)} يوم`;
      }

      const card = document.createElement("div");
      card.className = "ft-card";
      card.innerHTML = `
        <div class="ft-card-cover" style="${g.cover_url ? "" : "background:" + meta.color + "22;"}">
          ${g.cover_url ? `<img src="${esc(safeUrl(g.cover_url))}" alt="">` : `<span>${meta.icon}</span>`}
          ${g.is_done ? `<span class="ft-done-badge">تم ✅</span>` : ""}
        </div>
        <div class="ft-card-body">
          <div class="ft-card-cat">${meta.icon} ${esc(meta.label)}</div>
          <div class="ft-card-title">${esc(g.title)}</div>
          ${g.target_date ? `<div class="ft-card-date">📅 ${esc(fmtDate(g.target_date))}</div>` : ""}
          <div class="ft-bar"><i style="width:${progress}%"></i></div>
          <div class="ft-bar-txt">${progress}%${dateTxt ? " • " + esc(dateTxt) : ""}</div>
        </div>
      `;
      card.onclick = function () { openDetail(g); };
      grid.appendChild(card);
    });

    area.innerHTML = "";
    area.appendChild(grid);
  }

  /* ===== Detail Modal ===== */
  function openDetail(g) {
    closeOverlay();
    const meta = CATEGORIES[g.category] || CATEGORIES.goal;
    const progress = g.is_done ? 100 : Number(g.progress || 0);
    const canUpdate = can("future.update");
    const canDelete = can("future.delete");
    const mediaRows = Array.isArray(g.future_goal_media) ? g.future_goal_media : [];

    const overlay = document.createElement("div");
    overlay.className = "ft-modal-overlay";
    overlay.innerHTML = `
      <div class="ft-modal">
        ${g.cover_url ? `<div class="ft-cover-preview"><img src="${esc(safeUrl(g.cover_url))}" alt=""></div>` : ""}
        <h3 style="margin-top:10px;">${meta.icon} ${esc(g.title)}</h3>
        <div style="font-size:12px;color:var(--color-text-muted);display:flex;flex-direction:column;gap:5px;">
          <div>🏷️ التصنيف: ${esc(meta.label)}</div>
          ${g.target_date ? `<div>📅 التاريخ المستهدف: ${esc(fmtDate(g.target_date))}</div>` : ""}
          <div>📊 التقدّم: <strong>${progress}%</strong>${g.is_done ? " (تم الإنجاز ✅)" : ""}</div>
        </div>
        <div class="ft-bar" style="margin-top:8px;"><i style="width:${progress}%"></i></div>
        ${g.description ? `<div class="ft-detail-desc">${esc(g.description)}</div>` : ""}

        ${mediaRows.length ? `
          <div class="ft-gallery">
            ${mediaRows.map(function (row) {
              const m = row.media;
              if (!m) return "";
              if (m.resource_type === "image") {
                return `<div class="ft-gallery-item"><img src="${esc(safeUrl(m.url))}" data-lightbox="${esc(safeUrl(m.url))}" alt=""></div>`;
              }
              if (m.resource_type === "video") {
                const isAudio = (m.mime || "").startsWith("audio/") || /\.(mp3|wav|m4a|webm|ogg)$/i.test(m.url);
                if (isAudio) return `<div class="ft-gallery-item"><a class="ft-file" href="${esc(safeUrl(m.url))}" target="_blank" rel="noopener">🎵</a></div>`;
                return `<div class="ft-gallery-item"><video src="${esc(safeUrl(m.url))}" controls></video></div>`;
              }
              return `<div class="ft-gallery-item"><a class="ft-file" href="${esc(safeUrl(m.url))}" target="_blank" rel="noopener">📄</a></div>`;
            }).join("")}
          </div>
        ` : ""}

        <div class="ft-modal-actions">
          ${canUpdate ? `<button class="btn-secondary" id="ftEditBtn">✏️ تعديل</button>` : ""}
          ${canDelete ? `<button class="ft-danger-btn" id="ftDelBtn">🗑️ حذف</button>` : ""}
          <button class="btn-secondary" id="ftCloseBtn">إغلاق</button>
        </div>
      </div>
    `;
    overlay.onclick = function (e) { if (e.target === overlay) closeOverlay(); };
    overlay.querySelector("#ftCloseBtn").onclick = closeOverlay;

    overlay.querySelectorAll("[data-lightbox]").forEach(function (img) {
      img.onclick = function () { openLightbox(img.getAttribute("data-lightbox")); };
    });

    const editBtn = overlay.querySelector("#ftEditBtn");
    if (editBtn) editBtn.onclick = function () { closeOverlay(); openForm(g); };

    const delBtn = overlay.querySelector("#ftDelBtn");
    if (delBtn) delBtn.onclick = async function () {
      if (!canDelete) return;
      if (!confirm("حذف هذا الهدف نهائياً؟")) return;
      const { error } = await sb.from("future_goals").delete().eq("id", g.id);
      if (error) { toast("خطأ: " + error.message); return; }
      closeOverlay();
      toast("تم حذف الهدف ✅");
      await loadGoals();
      render();
    };

    document.body.appendChild(overlay);
    activeOverlay = overlay;
  }

  /* ===== Add/Edit Form ===== */
  function openForm(g) {
    const isEdit = !!g;
    if (isEdit && !can("future.update")) { toast("التعديل للمدير فقط"); return; }
    if (!isEdit && !can("future.create")) { toast("الإضافة للمدير فقط"); return; }

    closeOverlay();
    const m = g || {
      title: "",
      description: "",
      category: "goal",
      target_date: "",
      progress: 0,
      is_done: false,
      cover_url: ""
    };

    let coverFile = null;
    let galleryFiles = [];

    const overlay = document.createElement("div");
    overlay.className = "ft-modal-overlay";
    overlay.innerHTML = `
      <div class="ft-modal">
        <h3>${isEdit ? "✏️ تعديل الهدف" : "🌟 إضافة حلم / هدف جديد"}</h3>

        <label class="ft-label">العنوان *</label>
        <input class="input" id="ftTitle" value="${esc(m.title || "")}" placeholder="مثال: نزور اليونان معاً 🇬🇷">

        <div class="ft-row2">
          <div>
            <label class="ft-label">التصنيف</label>
            <select class="input" id="ftCategory">
              ${Object.keys(CATEGORIES).map(function (k) {
                return `<option value="${k}" ${m.category === k ? "selected" : ""}>${CATEGORIES[k].icon} ${CATEGORIES[k].label}</option>`;
              }).join("")}
            </select>
          </div>
          <div>
            <label class="ft-label">التاريخ المستهدف</label>
            <input class="input" type="date" id="ftDate" value="${esc((m.target_date || "").slice(0, 10))}">
          </div>
        </div>

        <label class="ft-label">الوصف</label>
        <textarea id="ftDesc" placeholder="تفاصيل الحلم أو الخطة...">${esc(m.description || "")}</textarea>

        <label class="ft-label">نسبة التقدّم (<span class="ft-range-val" id="ftRangeVal">${Number(m.progress || 0)}%</span>)</label>
        <input type="range" id="ftProgress" min="0" max="100" step="5" value="${Number(m.progress || 0)}" style="width:100%; accent-color:var(--color-brand-primary);">

        <label class="ft-check-row">
          <input type="checkbox" id="ftDone" ${m.is_done ? "checked" : ""}> تم الإنجاز ✅
        </label>

        <label class="ft-label">صورة الغلاف (اختياري)</label>
        <input type="file" class="input" id="ftCover" accept="image/*">
        <div class="ft-cover-preview" id="ftCoverPreview">
          ${m.cover_url ? `<img src="${esc(safeUrl(m.cover_url))}" alt="">` : ""}
        </div>

        <label class="ft-label">صور / فيديوهات إضافية (اختياري)</label>
        <input type="file" class="input" id="ftGallery" multiple accept="image/*,video/*,audio/*,.pdf">
        <div class="ft-preview" id="ftGalleryPreview"></div>

        <div class="ft-modal-actions">
          <button class="btn-primary" id="ftSave">${isEdit ? "حفظ التعديلات" : "حفظ الهدف"}</button>
          <button class="btn-secondary" id="ftCancel">إلغاء</button>
        </div>
      </div>
    `;

    overlay.onclick = function (e) { if (e.target === overlay) closeOverlay(); };
    overlay.querySelector("#ftCancel").onclick = closeOverlay;

    const range = overlay.querySelector("#ftProgress");
    const rangeVal = overlay.querySelector("#ftRangeVal");
    const doneChk = overlay.querySelector("#ftDone");

    range.oninput = function () {
      rangeVal.textContent = range.value + "%";
      if (Number(range.value) >= 100) doneChk.checked = true;
    };
    doneChk.onchange = function () {
      if (doneChk.checked) {
        range.value = 100;
        rangeVal.textContent = "100%";
      }
    };

    const coverInput = overlay.querySelector("#ftCover");
    const coverPreview = overlay.querySelector("#ftCoverPreview");
    coverInput.onchange = function () {
      const f = coverInput.files && coverInput.files[0];
      coverFile = f || null;
      if (f) coverPreview.innerHTML = `<img src="${URL.createObjectURL(f)}" alt="">`;
    };

    const galleryInput = overlay.querySelector("#ftGallery");
    const galleryPreview = overlay.querySelector("#ftGalleryPreview");
    galleryInput.onchange = function () {
      galleryFiles = Array.from(galleryInput.files || []);
      if (!galleryFiles.length) { galleryPreview.innerHTML = ""; return; }
      galleryPreview.innerHTML = galleryFiles.map(function (f) {
        return `<div class="ft-preview-item"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(f.name)}</span><span>${Math.round(f.size / 1024)} KB</span></div>`;
      }).join("");
    };

    const saveBtn = overlay.querySelector("#ftSave");
    saveBtn.onclick = async function () {
      const title = overlay.querySelector("#ftTitle").value.trim();
      const category = overlay.querySelector("#ftCategory").value;
      const target_date = overlay.querySelector("#ftDate").value || null;
      const description = overlay.querySelector("#ftDesc").value.trim();
      const is_done = doneChk.checked;
      const progress = is_done ? 100 : Number(range.value || 0);
      let cover_url = m.cover_url || null;

      if (!title) { toast("اكتب عنوان الهدف"); return; }

      saveBtn.disabled = true;
      const oldTxt = saveBtn.textContent;
      saveBtn.textContent = "جاري الحفظ...";

      try {
        if (coverFile) {
          saveBtn.textContent = "جاري رفع الغلاف...";
          const uploaded = await window.DriveMedia.uploadPrivateOrThrow(coverFile);
          cover_url = uploaded.url;
          await sb.from("media").insert({
            message_id: null,
            owner_id: ctxRef.state.user.id,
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
        }

        let goalId = isEdit ? g.id : null;

        if (!goalId) {
          const res = await sb.from("future_goals").insert({
            title: title,
            description: description || null,
            category: category,
            target_date: target_date,
            progress: progress,
            is_done: is_done,
            cover_url: cover_url,
            created_by: ctxRef.state.user.id
          }).select().single();
          if (res.error) throw res.error;
          goalId = res.data.id;
        } else {
          const res = await sb.from("future_goals").update({
            title: title,
            description: description || null,
            category: category,
            target_date: target_date,
            progress: progress,
            is_done: is_done,
            cover_url: cover_url
          }).eq("id", goalId);
          if (res.error) throw res.error;
        }

        for (let i = 0; i < galleryFiles.length; i++) {
          const file = galleryFiles[i];
          saveBtn.textContent = `جاري رفع (${i + 1}/${galleryFiles.length})...`;
          const uploaded = await window.DriveMedia.uploadPrivateOrThrow(file);

          const medRes = await sb.from("media").insert({
            message_id: null,
            owner_id: ctxRef.state.user.id,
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
          }).select().single();
          if (medRes.error) throw medRes.error;

          const linkRes = await sb.from("future_goal_media").insert({
            goal_id: goalId,
            media_id: medRes.data.id
          });
          if (linkRes.error) throw linkRes.error;
        }

        closeOverlay();
        toast(isEdit ? "تم حفظ التعديلات ✅" : "تمت إضافة الهدف ✅");
        await loadGoals();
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

  window.FuturePro = {
    cleanup() {
      unsubscribeRealtime();
      closeOverlay();
    },
    async render(container, ctx) {
      rootRef = container;
      ctxRef = ctx;
      unsubscribeRealtime();
      closeOverlay();
      rootRef.innerHTML = `<div class="panel"><p>جاري تحميل مستقبلنا...</p></div>`;
      await loadGoals();
      render();
      subscribeRealtime();
    }
  };
})();
