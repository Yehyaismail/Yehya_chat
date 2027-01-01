(function () {
  "use strict";

  if (document.getElementById("memories-styles")) return;

  const style = document.createElement("style");
  style.id = "memories-styles";
  style.textContent = `
    .mem-wrap { display: flex; flex-direction: column; gap: 12px; width: 100%; min-width: 0; overflow-x: hidden; }
    .mem-header-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
    .mem-header-row h2 { font-size: 18px; font-weight: 800; color: var(--color-text); margin: 0; }
    .mem-add-btn { width: auto; padding: 10px 14px; font-size: 13px; border-radius: 12px; }
    .mem-toolbar { display: flex; gap: 8px; flex-wrap: wrap; }
    .mem-search { position: relative; flex: 1; min-width: 140px; }
    .mem-search input { width: 100%; padding: 10px 36px 10px 12px; border-radius: 14px; border: 1.5px solid var(--color-border); background: var(--color-surface); font-family: inherit; font-size: 14px; outline: none; }
    .mem-search input:focus { border-color: var(--color-brand-primary); }
    .mem-search .s-icon { position: absolute; right: 12px; top: 50%; transform: translateY(-50%); opacity: .6; font-size: 14px; }
    .mem-view-toggle { display: flex; gap: 6px; }
    .mem-view-btn { padding: 10px 12px; border-radius: 12px; border: 1px solid var(--color-border); background: var(--color-surface); font-family: inherit; font-size: 13px; font-weight: 700; color: var(--color-text-muted); cursor: pointer; }
    .mem-view-btn.active { background: var(--color-brand-primary); color: #fff; border-color: transparent; }
    .mem-tabs { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 2px; }
    .mem-tab { padding: 7px 13px; border-radius: 999px; border: 1px solid var(--color-border); background: var(--color-surface); font-family: inherit; font-size: 12px; font-weight: 700; color: var(--color-text-muted); cursor: pointer; white-space: nowrap; }
    .mem-tab.active { background: var(--color-brand-gradient); color: #fff; border-color: transparent; box-shadow: var(--shadow-sm); }

    .mem-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
    .mem-card { min-width: 0; background: var(--color-surface); border: 1px solid var(--color-border); border-radius: 18px; overflow: hidden; box-shadow: var(--shadow-sm); cursor: pointer; display: flex; flex-direction: column; transition: transform .12s; }
    .mem-card:active { transform: scale(.99); }
    .mem-card-media { position: relative; width: 100%; aspect-ratio: 1 / 1; background: var(--color-surface-muted); overflow: hidden; }
    .mem-card-media img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .mem-card-media .mem-no-img { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; font-size: 34px; }
    .mem-fav-btn { position: absolute; top: 8px; left: 8px; width: 32px; height: 32px; border-radius: 50%; border: none; background: rgba(255,255,255,0.92); cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 15px; box-shadow: var(--shadow-sm); }
    .mem-fav-static { position: absolute; top: 8px; left: 8px; width: 32px; height: 32px; border-radius: 50%; background: rgba(255,255,255,0.85); display: flex; align-items: center; justify-content: center; font-size: 14px; }
    .mem-card-body { padding: 10px 12px 12px; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
    .mem-card-title { font-size: 13px; font-weight: 800; color: var(--color-text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .mem-card-date { font-size: 11px; color: var(--color-text-muted); }
    .mem-card-cat { font-size: 10px; color: var(--color-brand-primary); font-weight: 700; }

    .mem-timeline { display: flex; flex-direction: column; gap: 12px; position: relative; padding-right: 18px; }
    .mem-timeline::before { content: ""; position: absolute; top: 6px; bottom: 6px; right: 6px; width: 2px; background: var(--color-border); }
    .mem-tl-item { position: relative; background: var(--color-surface); border: 1px solid var(--color-border); border-radius: 16px; padding: 12px; box-shadow: var(--shadow-sm); cursor: pointer; display: flex; gap: 12px; align-items: center; min-width: 0; }
    .mem-tl-dot { position: absolute; right: -16px; top: 18px; width: 10px; height: 10px; border-radius: 50%; background: var(--color-brand-primary); border: 2px solid #fff; }
    .mem-tl-thumb { width: 64px; height: 64px; border-radius: 12px; object-fit: cover; background: var(--color-surface-muted); flex-shrink: 0; display: flex; align-items: center; justify-content: center; font-size: 24px; overflow: hidden; }
    .mem-tl-thumb img { width: 100%; height: 100%; object-fit: cover; }

    .mem-form-card { background: var(--color-surface); border: 1px solid var(--color-border); border-radius: 18px; padding: 16px; box-shadow: var(--shadow-sm); }
    .mem-form-card h3 { font-size: 17px; font-weight: 800; margin-bottom: 12px; }
    .mem-label { display: block; font-size: 12px; font-weight: 700; color: var(--color-text-muted); margin-bottom: 4px; margin-top: 10px; }
    .mem-form-card .input, .mem-form-card select, .mem-form-card textarea { margin-bottom: 4px; }
    .mem-form-card textarea { width: 100%; min-height: 84px; padding: 10px 12px; border: 1px solid var(--color-border); border-radius: var(--radius-sm); background: var(--color-surface-muted); font-family: inherit; font-size: 14px; color: var(--color-text); resize: vertical; }
    .mem-form-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 10px; }
    .mem-check-row { display: flex; align-items: center; gap: 8px; margin: 12px 0; font-size: 14px; font-weight: 600; }
    .mem-check-row input { width: 18px; height: 18px; accent-color: var(--color-brand-primary); }
    .mem-file-preview { display: flex; flex-direction: column; gap: 6px; margin-top: 6px; }
    .mem-file-item { font-size: 12px; background: var(--color-surface-muted); padding: 6px 10px; border-radius: 8px; display: flex; justify-content: space-between; gap: 8px; }
    .mem-form-actions { display: flex; gap: 8px; margin-top: 14px; }
    .mem-form-actions .btn-primary { flex: 1; padding: 12px; }
    .mem-upload-note { font-size: 12px; color: var(--color-text-muted); margin-top: 6px; }

    .mem-detail-cover { width: 100%; max-height: 280px; object-fit: cover; border-radius: 18px; margin-bottom: 12px; background: var(--color-surface-muted); }
    .mem-detail-card { background: var(--color-surface); border: 1px solid var(--color-border); border-radius: 18px; padding: 16px; box-shadow: var(--shadow-sm); margin-bottom: 12px; }
    .mem-detail-title { font-size: 20px; font-weight: 800; margin-bottom: 6px; }
    .mem-detail-meta { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; font-size: 12px; color: var(--color-text-muted); }
    .mem-chip { background: var(--color-surface-muted); padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; color: var(--color-brand-primary); }
    .mem-detail-desc { font-size: 14px; color: var(--color-text); white-space: pre-wrap; line-height: 1.7; }
    .mem-gallery { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
    .mem-gallery-item { border-radius: 14px; overflow: hidden; background: var(--color-surface-muted); border: 1px solid var(--color-border); }
    .mem-gallery-item img, .mem-gallery-item video { width: 100%; height: 160px; object-fit: cover; display: block; cursor: pointer; }
    .mem-gallery-item audio { width: 100%; padding: 8px; }
    .mem-gallery-file { padding: 14px; font-size: 13px; display: flex; align-items: center; gap: 8px; color: var(--color-text); text-decoration: none; }
    .mem-detail-actions { display: flex; gap: 8px; margin-top: 12px; }
    .mem-detail-actions .btn-secondary { flex: 1; }
    .mem-detail-actions .btn-danger { flex: 1; background: var(--color-danger); color: #fff; border: none; border-radius: var(--radius-md); font-family: inherit; font-weight: 700; cursor: pointer; }

    .mem-lightbox { position: fixed; inset: 0; background: rgba(10, 10, 20, 0.9); z-index: 400; display: flex; align-items: center; justify-content: center; padding: 20px; }
    .mem-lightbox img { max-width: 100%; max-height: 90vh; border-radius: 12px; }
    .mem-lightbox-close { position: absolute; top: 16px; left: 16px; width: 40px; height: 40px; border-radius: 50%; border: none; background: #fff; font-size: 18px; cursor: pointer; }
  `;
  document.head.appendChild(style);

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

  function fmtDate(dateStr) {
    if (!dateStr) return "";
    const d = new Date(dateStr + "T00:00:00");
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" });
  }

  const CATEGORIES = ["ذكرى رومانسية", "سفر", "مناسبة خاصة", "لقاء", "هدية", "لحظة يومية", "أخرى"];

  let ctxRef = null;
  let rootRef = null;
  let memoriesList = [];
  let viewMode = "grid";
  let filterTab = "all";
  let categoryFilter = "";
  let searchQuery = "";
  let pendingFiles = [];
  let editingMemory = null;
  let currentDetail = null;

  function isAdmin() {
    return !!(ctxRef && ctxRef.state && ctxRef.state.profile && ctxRef.state.profile.role === "admin");
  }
  function can(perm) {
    if (isAdmin()) return true;
    const perms = (ctxRef && ctxRef.state && ctxRef.state.permissions) || [];
    return perms.includes(perm);
  }

  function getFirstImageUrl(mem) {
    if (mem.cover_url) return mem.cover_url;
    const mm = Array.isArray(mem.memory_media) ? mem.memory_media : [];
    const found = mm.find((x) => x.media && x.media.resource_type === "image" && x.media.url);
    if (found) return found.media.url;
    // ذكرى فيديو فقط: الغلاف مصغّرة الفيديو الموقّعة (drive-media يوقّع img كمصغّرة)
    const vid = mm.find((x) => x.media && x.media.url &&
      ((x.media.mime || "").startsWith("video/") ||
       (x.media.resource_type === "video" && !(x.media.mime || "").startsWith("audio/"))));
    return vid ? vid.media.url : null;
  }
  function countVideos(mem) {
    const mm = Array.isArray(mem.memory_media) ? mem.memory_media : [];
    return mm.filter((x) => x.media && x.media.resource_type === "video").length;
  }
  function countImages(mem) {
    const mm = Array.isArray(mem.memory_media) ? mem.memory_media : [];
    return mm.filter((x) => x.media && x.media.resource_type === "image").length;
  }

  async function loadMemories() {
    const { data, error } = await ctxRef.sb
      .from("memories")
      .select("*, memory_media(sort_order, media(*)), memory_tags(tag)")
      .order("memory_date", { ascending: false });

    if (error) {
      ctxRef.toast("خطأ في جلب الذكريات: " + error.message);
      memoriesList = [];
      return;
    }
    memoriesList = data || [];
  }

  function getFilteredList() {
    let list = memoriesList.slice();
    if (filterTab === "favorites") list = list.filter((m) => m.is_favorite);
    if (filterTab === "images") list = list.filter((m) => countImages(m) > 0);
    if (filterTab === "videos") list = list.filter((m) => countVideos(m) > 0);
    if (categoryFilter) list = list.filter((m) => (m.category || "") === categoryFilter);
    if (searchQuery) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter((m) => {
        const title = (m.title || "").toLowerCase();
        const desc = (m.description || "").toLowerCase();
        const loc = (m.location || "").toLowerCase();
        const tags = (m.memory_tags || []).map((t) => (t.tag || "").toLowerCase()).join(" ");
        return title.includes(q) || desc.includes(q) || loc.includes(q) || tags.includes(q);
      });
    }
    return list;
  }

  function renderList() {
    const canCreate = can("memories.create");

    rootRef.innerHTML = `
      <div class="mem-wrap">
        <div class="mem-header-row">
          <h2>📸 ذكرياتنا</h2>
          ${canCreate ? `<button class="btn-primary mem-add-btn" id="memAddBtn">+ إضافة ذكرى</button>` : ""}
        </div>

        <div class="mem-toolbar">
          <div class="mem-search">
            <input id="memSearchInput" type="text" placeholder="ابحث في الذكريات..." value="${esc(searchQuery)}">
            <span class="s-icon">🔍</span>
          </div>
          <div class="mem-view-toggle">
            <button class="mem-view-btn ${viewMode === "grid" ? "active" : ""}" data-view="grid" title="شبكة">⊞</button>
            <button class="mem-view-btn ${viewMode === "timeline" ? "active" : ""}" data-view="timeline" title="خط زمني">☰</button>
          </div>
        </div>

        <div class="mem-tabs">
          <button class="mem-tab ${filterTab === "all" ? "active" : ""}" data-tab="all">جميع الذكريات</button>
          <button class="mem-tab ${filterTab === "images" ? "active" : ""}" data-tab="images">الصور</button>
          <button class="mem-tab ${filterTab === "videos" ? "active" : ""}" data-tab="videos">الفيديوهات</button>
          <button class="mem-tab ${filterTab === "favorites" ? "active" : ""}" data-tab="favorites">المفضلة ❤️</button>
        </div>

        <div class="mem-tabs">
          <button class="mem-tab ${categoryFilter === "" ? "active" : ""}" data-cat="">كل التصنيفات</button>
          ${CATEGORIES.map((c) => `<button class="mem-tab ${categoryFilter === c ? "active" : ""}" data-cat="${esc(c)}">${esc(c)}</button>`).join("")}
        </div>

        <div id="memListArea"></div>
      </div>
    `;

    const addBtn = rootRef.querySelector("#memAddBtn");
    if (addBtn) {
      addBtn.onclick = () => {
        editingMemory = null;
        pendingFiles = [];
        renderForm();
      };
    }

    const searchInp = rootRef.querySelector("#memSearchInput");
    searchInp.oninput = () => {
      searchQuery = searchInp.value;
      clearTimeout(searchInp._t);
      searchInp._t = setTimeout(() => renderListBody(), 200);
    };

    rootRef.querySelectorAll(".mem-view-btn").forEach((b) => {
      b.onclick = () => {
        viewMode = b.getAttribute("data-view");
        renderList();
      };
    });
    rootRef.querySelectorAll(".mem-tab[data-tab]").forEach((b) => {
      b.onclick = () => { filterTab = b.getAttribute("data-tab"); renderList(); };
    });
    rootRef.querySelectorAll(".mem-tab[data-cat]").forEach((b) => {
      b.onclick = () => { categoryFilter = b.getAttribute("data-cat"); renderList(); };
    });

    renderListBody();
  }

  function renderListBody() {
    const area = rootRef.querySelector("#memListArea");
    if (!area) return;
    const list = getFilteredList();
    const canCreate = can("memories.create");
    const canUpdate = can("memories.update");

    if (!list.length) {
      area.innerHTML = `
        <div class="panel" style="text-align:center;padding:28px 16px;">
          <div style="font-size:34px;margin-bottom:8px;">📷</div>
          <p style="font-size:14px;color:var(--color-text-muted);margin:0;">لا توجد ذكريات تطابق البحث بعد.</p>
          ${canCreate ? `<button class="btn-primary" style="margin-top:14px;width:auto;padding:10px 18px;" id="emptyAddBtn">+ إضافة أول ذكرى</button>` : ""}
        </div>
      `;
      const b = area.querySelector("#emptyAddBtn");
      if (b) b.onclick = () => { editingMemory = null; pendingFiles = []; renderForm(); };
      return;
    }

    if (viewMode === "grid") {
      area.innerHTML = `<div class="mem-grid" id="memGrid"></div>`;
      const grid = area.querySelector("#memGrid");
      list.forEach((mem) => {
        const imgUrl = getFirstImageUrl(mem);
        const card = document.createElement("div");
        card.className = "mem-card";
        card.innerHTML = `
          <div class="mem-card-media">
            ${imgUrl ? `<img src="${esc(imgUrl)}" alt="">` : `<div class="mem-no-img">📸</div>`}
            ${canUpdate ? `<button class="mem-fav-btn" data-fav="${esc(mem.id)}" title="مفضلة">${mem.is_favorite ? "❤️" : "🤍"}</button>` : (mem.is_favorite ? `<span class="mem-fav-static">❤️</span>` : "")}
          </div>
          <div class="mem-card-body">
            <div class="mem-card-title">${esc(mem.title)}</div>
            <div class="mem-card-date">${esc(fmtDate(mem.memory_date))}</div>
            ${mem.category ? `<div class="mem-card-cat">${esc(mem.category)}</div>` : ""}
          </div>
        `;
        card.onclick = (e) => {
          if (e.target && e.target.closest && e.target.closest(".mem-fav-btn")) return;
          openDetail(mem);
        };
        grid.appendChild(card);
      });
      grid.querySelectorAll(".mem-fav-btn").forEach((btn) => {
        btn.onclick = async (e) => {
          e.stopPropagation();
          await toggleFavorite(btn.getAttribute("data-fav"));
        };
      });
    } else {
      area.innerHTML = `<div class="mem-timeline" id="memTimeline"></div>`;
      const tl = area.querySelector("#memTimeline");
      list.forEach((mem) => {
        const imgUrl = getFirstImageUrl(mem);
        const item = document.createElement("div");
        item.className = "mem-tl-item";
        item.innerHTML = `
          <span class="mem-tl-dot"></span>
          <div class="mem-tl-thumb">${imgUrl ? `<img src="${esc(imgUrl)}" alt="">` : "📸"}</div>
          <div style="flex:1;min-width:0;">
            <div style="font-size:14px;font-weight:800;">${esc(mem.title)}</div>
            <div style="font-size:11px;color:var(--color-text-muted);">${esc(fmtDate(mem.memory_date))}${mem.location ? " • " + esc(mem.location) : ""}</div>
            ${mem.description ? `<div style="font-size:12px;color:var(--color-text-muted);margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(mem.description)}</div>` : ""}
          </div>
          ${canUpdate ? `<button class="mem-fav-btn" style="position:static;" data-fav="${esc(mem.id)}">${mem.is_favorite ? "❤️" : "🤍"}</button>` : (mem.is_favorite ? `<span style="font-size:15px;">❤️</span>` : "")}
        `;
        item.onclick = (e) => {
          if (e.target && e.target.closest && e.target.closest(".mem-fav-btn")) return;
          openDetail(mem);
        };
        tl.appendChild(item);
      });
      tl.querySelectorAll(".mem-fav-btn").forEach((btn) => {
        btn.onclick = async (e) => {
          e.stopPropagation();
          await toggleFavorite(btn.getAttribute("data-fav"));
        };
      });
    }
  }

  async function toggleFavorite(memId) {
    if (!can("memories.update")) {
      ctxRef.toast("التعديل متاح للمدير فقط");
      return;
    }
    const mem = memoriesList.find((m) => m.id === memId);
    if (!mem) return;
    const newVal = !mem.is_favorite;
    const { error } = await ctxRef.sb.from("memories").update({ is_favorite: newVal }).eq("id", memId);
    if (error) { ctxRef.toast("خطأ: " + error.message); return; }
    mem.is_favorite = newVal;
    renderListBody();
    ctxRef.toast(newVal ? "أضيفت إلى المفضلة ❤️" : "أُزيلت من المفضلة");
  }

  function openLightbox(url) {
    const box = document.createElement("div");
    box.className = "mem-lightbox";
    box.innerHTML = `<button class="mem-lightbox-close">✕</button><img src="${esc(safeUrl(url))}" alt="">`;
    box.onclick = (e) => { if (e.target === box || e.target.classList.contains("mem-lightbox-close")) box.remove(); };
    document.body.appendChild(box);
  }

  function openDetail(mem) {
    currentDetail = mem;
    const mm = (mem.memory_media || []).slice().sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
    const cover = getFirstImageUrl(mem);
    const canUpdate = can("memories.update");
    const canDelete = can("memories.delete");

    rootRef.innerHTML = `
      <div class="mem-wrap">
        <div style="display:flex;align-items:center;justify-content:space-between;">
          <button class="btn-secondary" id="memBackBtn">← رجوع للذكريات</button>
          ${canUpdate ? `<button class="mem-fav-btn" style="position:static;" id="detailFavBtn">${mem.is_favorite ? "❤️" : "🤍"}</button>` : ""}
        </div>

        ${cover ? `<img src="${esc(cover)}" class="mem-detail-cover" alt="">` : ""}

        <div class="mem-detail-card">
          <div class="mem-detail-title">${esc(mem.title)}</div>
          <div class="mem-detail-meta">
            <span>📅 ${esc(fmtDate(mem.memory_date))}</span>
            ${mem.location ? `<span>📍 ${esc(mem.location)}</span>` : ""}
            ${mem.category ? `<span class="mem-chip">${esc(mem.category)}</span>` : ""}
          </div>
          ${mem.description ? `<div class="mem-detail-desc">${esc(mem.description)}</div>` : ""}
          ${(mem.memory_tags && mem.memory_tags.length) ? `
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;">
              ${mem.memory_tags.map((t) => `<span class="mem-chip">#${esc(t.tag)}</span>`).join("")}
            </div>
          ` : ""}
          ${(canUpdate || canDelete) ? `
            <div class="mem-detail-actions">
              ${canUpdate ? `<button class="btn-secondary" id="memEditBtn">✏️ تعديل</button>` : ""}
              ${canDelete ? `<button class="btn-danger" id="memDeleteBtn">🗑️ حذف</button>` : ""}
            </div>
          ` : ""}
        </div>

        ${mm.length ? `
          <div class="mem-detail-card">
            <h3 style="font-size:15px;margin-bottom:10px;">الوسائط (${mm.length})</h3>
            <div class="mem-gallery">
              ${mm.map((x) => {
                const m = x.media;
                if (!m) return "";
                if (m.resource_type === "image") {
                  return `<div class="mem-gallery-item"><img src="${esc(safeUrl(m.url))}" data-full="${esc(safeUrl(m.url))}" alt=""></div>`;
                }
                if (m.resource_type === "video") {
                  const isAudio = (m.mime || "").startsWith("audio/") || /\.(mp3|wav|m4a|webm|ogg)$/i.test(m.url);
                  if (isAudio) {
                    return `<div class="mem-gallery-item"><audio controls src="${esc(safeUrl(m.url))}"></audio></div>`;
                  }
                  return `<div class="mem-gallery-item"><video src="${esc(safeUrl(m.url))}" controls></video></div>`;
                }
                return `<div class="mem-gallery-item"><a href="${esc(safeUrl(m.url))}" target="_blank" rel="noopener" class="mem-gallery-file">📄 ${esc(m.original_filename || "ملف")}</a></div>`;
              }).join("")}
            </div>
          </div>
        ` : ""}
      </div>
    `;

    rootRef.querySelector("#memBackBtn").onclick = () => renderList();

    const favBtn = rootRef.querySelector("#detailFavBtn");
    if (favBtn) {
      favBtn.onclick = async () => {
        await toggleFavorite(mem.id);
        const fresh = memoriesList.find((m) => m.id === mem.id) || mem;
        openDetail(fresh);
      };
    }

    const editBtn = rootRef.querySelector("#memEditBtn");
    if (editBtn) {
      editBtn.onclick = () => {
        editingMemory = mem;
        pendingFiles = [];
        renderForm();
      };
    }

    const delBtn = rootRef.querySelector("#memDeleteBtn");
    if (delBtn) {
      delBtn.onclick = async () => {
        if (!can("memories.delete")) { ctxRef.toast("الحذف للمدير فقط"); return; }
        if (!confirm("هل تريد حذف هذه الذكرى نهائياً؟")) return;
        const { error } = await ctxRef.sb.from("memories").delete().eq("id", mem.id);
        if (error) { ctxRef.toast("خطأ: " + error.message); return; }
        ctxRef.toast("تم حذف الذكرى");
        await loadMemories();
        renderList();
      };
    }

    rootRef.querySelectorAll("[data-full]").forEach((img) => {
      img.onclick = () => openLightbox(img.getAttribute("data-full"));
    });
  }

  function renderForm() {
    const isEdit = !!editingMemory;
    if (isEdit && !can("memories.update")) { ctxRef.toast("التعديل للمدير فقط"); return; }
    if (!isEdit && !can("memories.create")) { ctxRef.toast("الإضافة للمدير فقط"); return; }

    const m = editingMemory || {
      title: "",
      description: "",
      memory_date: new Date().toISOString().slice(0, 10),
      location: "",
      category: "",
      is_favorite: false
    };
    const existingTags = isEdit && Array.isArray(m.memory_tags) ? m.memory_tags.map((t) => t.tag).join(", ") : "";

    rootRef.innerHTML = `
      <div class="mem-wrap">
        <button class="btn-secondary" id="formBackBtn" style="width:fit-content;">← رجوع</button>
        <div class="mem-form-card">
          <h3>${isEdit ? "✏️ تعديل الذكرى" : "📸 إضافة ذكرى جديدة"}</h3>

          <label class="mem-label">العنوان *</label>
          <input class="input" id="memTitle" value="${esc(m.title || "")}" placeholder="مثال: أول لقاء لنا 💗">

          <div class="mem-form-row">
            <div>
              <label class="mem-label">التاريخ *</label>
              <input class="input" id="memDate" type="date" value="${esc((m.memory_date || "").slice(0, 10))}">
            </div>
            <div>
              <label class="mem-label">التصنيف</label>
              <select class="input" id="memCategory">
                <option value="">بدون تصنيف</option>
                ${CATEGORIES.map((c) => `<option value="${esc(c)}" ${m.category === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
              </select>
            </div>
          </div>

          <label class="mem-label">المكان (اختياري)</label>
          <input class="input" id="memLocation" value="${esc(m.location || "")}" placeholder="مثال: مطعم في وسط المدينة">

          <label class="mem-label">الوصف</label>
          <textarea id="memDescription" placeholder="اكتب تفاصيل هذه اللحظة الجميلة...">${esc(m.description || "")}</textarea>

          <label class="mem-label">الوسوم (افصل بينها بفاصلة)</label>
          <input class="input" id="memTags" value="${esc(existingTags)}" placeholder="رومانسي, أول لقاء, شتاء">

          <label class="mem-check-row">
            <input type="checkbox" id="memFav" ${m.is_favorite ? "checked" : ""}>
            إضافة إلى المفضلة ❤️
          </label>

          <label class="mem-label">صور / فيديوهات / ملفات (اختياري)</label>
          <input type="file" id="memFiles" class="input" multiple accept="image/*,video/*,audio/*,.pdf">
          <div class="mem-upload-note">سيتم رفع الملفات تلقائياً إلى Cloudinary عند الحفظ.</div>
          <div class="mem-file-preview" id="memFilePreview"></div>

          <div class="mem-form-actions">
            <button class="btn-primary" id="memSaveBtn">${isEdit ? "حفظ التعديلات" : "حفظ الذكرى"}</button>
            <button class="btn-secondary" id="memCancelBtn">إلغاء</button>
          </div>
        </div>
      </div>
    `;

    rootRef.querySelector("#formBackBtn").onclick = () => {
      if (isEdit && currentDetail) openDetail(currentDetail);
      else renderList();
    };
    rootRef.querySelector("#memCancelBtn").onclick = () => {
      if (isEdit && currentDetail) openDetail(currentDetail);
      else renderList();
    };

    const fileInput = rootRef.querySelector("#memFiles");
    const preview = rootRef.querySelector("#memFilePreview");
    fileInput.onchange = () => {
      pendingFiles = Array.from(fileInput.files || []);
      if (!pendingFiles.length) { preview.innerHTML = ""; return; }
      preview.innerHTML = pendingFiles.map((f) => `
        <div class="mem-file-item">
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(f.name)}</span>
          <span>${Math.round(f.size / 1024)} KB</span>
        </div>
      `).join("");
    };

    const saveBtn = rootRef.querySelector("#memSaveBtn");
    saveBtn.onclick = async () => {
      const title = rootRef.querySelector("#memTitle").value.trim();
      const memory_date = rootRef.querySelector("#memDate").value;
      const category = rootRef.querySelector("#memCategory").value;
      const location = rootRef.querySelector("#memLocation").value.trim();
      const description = rootRef.querySelector("#memDescription").value.trim();
      const tagsRaw = rootRef.querySelector("#memTags").value.trim();
      const is_favorite = rootRef.querySelector("#memFav").checked;

      if (!title) { ctxRef.toast("اكتب عنوان الذكرى"); return; }
      if (!memory_date) { ctxRef.toast("حدد تاريخ الذكرى"); return; }

      saveBtn.disabled = true;
      const oldText = saveBtn.textContent;
      saveBtn.textContent = "جاري الحفظ...";

      try {
        let memoryId = editingMemory ? editingMemory.id : null;
        let firstUploadedImage = null;

        if (!memoryId) {
          const { data, error } = await ctxRef.sb
            .from("memories")
            .insert({
              title,
              description: description || null,
              memory_date,
              location: location || null,
              category: category || null,
              is_favorite,
              created_by: ctxRef.state.user.id
            })
            .select()
            .single();
          if (error) throw error;
          memoryId = data.id;
        } else {
          const { error } = await ctxRef.sb
            .from("memories")
            .update({
              title,
              description: description || null,
              memory_date,
              location: location || null,
              category: category || null,
              is_favorite
            })
            .eq("id", memoryId);
          if (error) throw error;
        }

        const existingOrderBase = editingMemory && Array.isArray(editingMemory.memory_media) ? editingMemory.memory_media.length : 0;
        for (let i = 0; i < pendingFiles.length; i++) {
          const file = pendingFiles[i];
          saveBtn.textContent = `جاري رفع (${i + 1}/${pendingFiles.length})...`;
          const uploaded = await window.DriveMedia.uploadPrivateOrThrow(file);

          if (uploaded.resource_type === "image" && !firstUploadedImage) {
            firstUploadedImage = uploaded.url;
          }

          const { data: mediaRow, error: medErr } = await ctxRef.sb
            .from("media")
            .insert({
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
            })
            .select()
            .single();
          if (medErr) throw medErr;

          const { error: mmErr } = await ctxRef.sb.from("memory_media").insert({
            memory_id: memoryId,
            media_id: mediaRow.id,
            sort_order: existingOrderBase + i
          });
          if (mmErr) throw mmErr;
        }

        if (firstUploadedImage) {
          await ctxRef.sb.from("memories").update({ cover_url: firstUploadedImage }).eq("id", memoryId);
        }

        await ctxRef.sb.from("memory_tags").delete().eq("memory_id", memoryId);
        const tags = tagsRaw.split(",").map((t) => t.trim()).filter(Boolean);
        if (tags.length) {
          const rows = tags.map((tag) => ({ memory_id: memoryId, tag }));
          const { error: tagErr } = await ctxRef.sb.from("memory_tags").insert(rows);
          if (tagErr) throw tagErr;
        }

        ctxRef.toast(isEdit ? "تم حفظ التعديلات ✅" : "تمت إضافة الذكرى ✅");
        await loadMemories();
        const fresh = memoriesList.find((x) => x.id === memoryId);
        if (fresh) openDetail(fresh);
        else renderList();
      } catch (err) {
        console.error(err);
        ctxRef.toast("خطأ: " + (err.message || err));
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = oldText;
      }
    };
  }

  window.MemoriesPro = {
    cleanup() {},
    async render(container, ctx) {
      rootRef = container;
      ctxRef = ctx;
      rootRef.innerHTML = `<div class="panel"><p>جاري تحميل الذكريات...</p></div>`;
      await loadMemories();
      renderList();
    }
  };
})();
