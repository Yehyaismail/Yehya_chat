(function () {
  "use strict";

  if (window.__STORY_PRO_LOADED__) return;
  window.__STORY_PRO_LOADED__ = true;
  if (!window.APP_CONFIG || !window.supabase) return;

  const cfg = window.APP_CONFIG;
  const sb = (window.ChatProSB || window.supabase.createClient(cfg.supabase.url, cfg.supabase.key));

  if (!document.getElementById("story-pro-styles")) {
    const style = document.createElement("style");
    style.id = "story-pro-styles";
    style.textContent = `
      .st-wrap { display:flex; flex-direction:column; gap:14px; width:100%; min-width:0; }
      .st-head { display:flex; align-items:center; justify-content:space-between; gap:10px; }
      .st-head h2 { font-size:19px; font-weight:800; margin:0; color:var(--color-text); }
      .st-add-btn { width:auto; padding:10px 14px; font-size:13px; border-radius:12px; }

      .st-timeline { position:relative; padding-right:22px; display:flex; flex-direction:column; gap:16px; }
      .st-timeline::before { content:""; position:absolute; top:8px; bottom:8px; right:7px; width:2px; background:var(--color-border); }
      .st-item { position:relative; background:var(--color-surface); border:1px solid var(--color-border); border-radius:18px; overflow:hidden; box-shadow:var(--shadow-sm); }
      .st-dot { position:absolute; top:20px; right:-20px; width:12px; height:12px; border-radius:50%; background:var(--color-brand-primary); border:2px solid #fff; z-index:2; }
      .st-cover { width:100%; height:170px; object-fit:cover; display:block; background:var(--color-surface-muted); cursor:pointer; }
      .st-cover-placeholder { width:100%; height:90px; background:var(--color-brand-gradient); display:flex; align-items:center; justify-content:center; color:#fff; font-size:32px; }
      .st-body { padding:14px; display:flex; flex-direction:column; gap:6px; }
      .st-date { font-size:11px; font-weight:700; color:var(--color-brand-primary); }
      .st-title { font-size:16px; font-weight:800; color:var(--color-text); }
      .st-desc { font-size:13px; color:var(--color-text-muted); white-space:pre-wrap; line-height:1.6; }
      .st-gallery { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:6px; margin-top:8px; }
      .st-gallery-item { border-radius:10px; overflow:hidden; background:var(--color-surface-muted); aspect-ratio:1/1; cursor:pointer; border:1px solid var(--color-border); }
      .st-gallery-item img, .st-gallery-item video { width:100%; height:100%; object-fit:cover; display:block; }
      .st-gallery-item .st-file { width:100%; height:100%; display:flex; align-items:center; justify-content:center; font-size:20px; text-decoration:none; color:var(--color-text); }
      .st-actions { display:flex; gap:8px; flex-wrap:wrap; margin-top:10px; padding-top:10px; border-top:1px solid var(--color-border); }
      .st-btn { padding:7px 11px; border-radius:10px; border:1px solid var(--color-border); background:var(--color-surface-muted); font-family:inherit; font-size:11px; font-weight:700; cursor:pointer; color:var(--color-text); }
      .st-btn.danger { background:#fee2e2; color:#991b1b; border-color:#fecaca; }
      .st-empty { text-align:center; padding:28px 14px; color:var(--color-text-muted); font-size:13px; border:1px dashed var(--color-border); border-radius:16px; background:var(--color-surface); }

      .st-modal-overlay { position:fixed; inset:0; background:rgba(15,23,42,.5); z-index:500; display:flex; align-items:flex-start; justify-content:center; padding:16px; overflow-y:auto; }
      .st-modal { background:var(--color-surface); width:100%; max-width:460px; border-radius:20px; padding:16px; box-shadow:var(--shadow-lg); margin:auto; }
      .st-modal h3 { font-size:17px; font-weight:800; margin:0 0 12px; }
      .st-label { display:block; font-size:12px; font-weight:700; color:var(--color-text-muted); margin:10px 0 4px; }
      .st-modal .input, .st-modal textarea { width:100%; margin-bottom:4px; }
      .st-modal textarea { min-height:90px; padding:10px 12px; border:1px solid var(--color-border); border-radius:8px; background:var(--color-surface-muted); font-family:inherit; font-size:14px; color:var(--color-text); resize:vertical; }
      .st-modal-actions { display:flex; gap:8px; margin-top:14px; }
      .st-modal-actions .btn-primary { flex:1; padding:12px; }
      .st-modal-actions .btn-secondary { flex:1; }
      .st-preview { display:flex; flex-direction:column; gap:5px; margin-top:6px; }
      .st-preview-item { font-size:11px; background:var(--color-surface-muted); padding:6px 10px; border-radius:8px; display:flex; justify-content:space-between; gap:8px; }
      .st-cover-preview { margin-top:6px; border-radius:10px; overflow:hidden; max-height:130px; }
      .st-cover-preview img { width:100%; height:130px; object-fit:cover; display:block; }

      .st-lightbox { position:fixed; inset:0; background:rgba(8,8,18,.92); z-index:600; display:flex; align-items:center; justify-content:center; padding:16px; }
      .st-lightbox img { max-width:100%; max-height:90vh; border-radius:12px; }
      .st-lightbox-close { position:absolute; top:16px; left:16px; width:40px; height:40px; border-radius:50%; border:none; background:#fff; font-size:18px; cursor:pointer; }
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
  function fmtDate(dateStr) {
    if (!dateStr) return "";
    const d = new Date(dateStr + "T00:00:00");
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" });
  }
  function fmtShort(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleDateString("ar-EG", { month: "short", day: "numeric" });
  }

  let rootRef = null;
  let ctxRef = null;
  let chapters = [];
  let activeOverlay = null;
  let realtimeChannel = null;
  let reloadTimer = null;

  function can(perm) {
    return !!(ctxRef && ctxRef.can && ctxRef.can(perm));
  }

  async function loadChapters() {
    const res = await sb
      .from("story_chapters")
      .select("*, story_chapter_media(id, sort_order, media(*))")
      .order("sort_order", { ascending: true })
      .order("chapter_date", { ascending: true });

    if (res.error) {
      toast("خطأ في جلب الفصول: " + res.error.message);
      chapters = [];
      return;
    }
    chapters = res.data || [];
  }

  function closeOverlay() {
    if (activeOverlay) { try { activeOverlay.remove(); } catch (_) {} activeOverlay = null; }
  }
  function unsubscribeRealtime() {
    if (realtimeChannel) { try { sb.removeChannel(realtimeChannel); } catch (_) {} realtimeChannel = null; }
  }
  function subscribeRealtime() {
    unsubscribeRealtime();
    realtimeChannel = sb.channel("story_chapters_" + Date.now());
    realtimeChannel.on("postgres_changes", { event: "*", schema: "public", table: "story_chapters" }, function () {
      clearTimeout(reloadTimer);
      reloadTimer = setTimeout(async function () { await loadChapters(); render(); }, 400);
    });
    realtimeChannel.subscribe();
  }

  function openLightbox(url) {
    const box = document.createElement("div");
    box.className = "st-lightbox";
    box.innerHTML = `<button class="st-lightbox-close">✕</button><img src="${esc(safeUrl(url))}" alt="">`;
    box.onclick = function (e) {
      if (e.target === box || e.target.classList.contains("st-lightbox-close")) box.remove();
    };
    document.body.appendChild(box);
  }

  function render() {
    if (!rootRef) return;
    const canCreate = can("story.create");
    const canUpdate = can("story.update");
    const canDelete = can("story.delete");

    rootRef.innerHTML = `
      <div class="st-wrap">
        <div class="st-head">
          <h2>📖 قصتنا</h2>
          ${canCreate ? `<button class="btn-primary st-add-btn" id="stAddBtn">+ إضافة فصل</button>` : ""}
        </div>
        <div id="stListArea"></div>
      </div>
    `;

    const addBtn = rootRef.querySelector("#stAddBtn");
    if (addBtn) addBtn.onclick = function () { openForm(null); };

    renderList(canUpdate, canDelete);
  }

  function renderList(canUpdate, canDelete) {
    const area = rootRef.querySelector("#stListArea");
    if (!area) return;

    if (!chapters.length) {
      area.innerHTML = `<div class="st-empty">لم تُضف فصول القصة بعد. ابدأ بإضافة أول فصل 📖</div>`;
      return;
    }

    area.innerHTML = `<div class="st-timeline" id="stTimeline"></div>`;
    const tl = area.querySelector("#stTimeline");

    chapters.forEach(function (ch, idx) {
      const mediaRows = Array.isArray(ch.story_chapter_media)
        ? ch.story_chapter_media.slice().sort(function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0); })
        : [];

      const item = document.createElement("div");
      item.className = "st-item";
      item.innerHTML = `
        <span class="st-dot"></span>
        ${ch.cover_url
          ? `<img src="${esc(safeUrl(ch.cover_url))}" class="st-cover" data-lightbox="${esc(safeUrl(ch.cover_url))}" alt="">`
          : `<div class="st-cover-placeholder">📖</div>`}
        <div class="st-body">
          ${ch.chapter_date ? `<div class="st-date">📅 ${esc(fmtDate(ch.chapter_date))}</div>` : ""}
          <div class="st-title">${esc(ch.title)}</div>
          ${ch.description ? `<div class="st-desc">${esc(ch.description)}</div>` : ""}

          ${mediaRows.length ? `
            <div class="st-gallery">
              ${mediaRows.map(function (row) {
                const m = row.media;
                if (!m) return "";
                if (m.resource_type === "image") {
                  return `<div class="st-gallery-item"><img src="${esc(safeUrl(m.url))}" data-lightbox="${esc(safeUrl(m.url))}" alt=""></div>`;
                }
                if (m.resource_type === "video") {
                  const isAudio = (m.mime || "").startsWith("audio/") || /\.(mp3|wav|m4a|webm|ogg)$/i.test(m.url);
                  if (isAudio) {
                    return `<div class="st-gallery-item"><a class="st-file" href="${esc(safeUrl(m.url))}" target="_blank" rel="noopener">🎵</a></div>`;
                  }
                  return `<div class="st-gallery-item"><video src="${esc(safeUrl(m.url))}" controls></video></div>`;
                }
                return `<div class="st-gallery-item"><a class="st-file" href="${esc(safeUrl(m.url))}" target="_blank" rel="noopener">📄</a></div>`;
              }).join("")}
            </div>
          ` : ""}

          ${(canUpdate || canDelete) ? `
            <div class="st-actions">
              ${canUpdate && idx > 0 ? `<button class="st-btn" data-up="${esc(ch.id)}">⬆️ لأعلى</button>` : ""}
              ${canUpdate && idx < chapters.length - 1 ? `<button class="st-btn" data-down="${esc(ch.id)}">⬇️ لأسفل</button>` : ""}
              ${canUpdate ? `<button class="st-btn" data-edit="${esc(ch.id)}">✏️ تعديل</button>` : ""}
              ${canDelete ? `<button class="st-btn danger" data-del="${esc(ch.id)}">🗑️ حذف</button>` : ""}
            </div>
          ` : ""}
        </div>
      `;
      tl.appendChild(item);
    });

    tl.querySelectorAll("[data-lightbox]").forEach(function (img) {
      img.onclick = function () { openLightbox(img.getAttribute("data-lightbox")); };
    });

    tl.querySelectorAll("[data-up]").forEach(function (btn) {
      btn.onclick = function () { moveChapter(btn.getAttribute("data-up"), -1); };
    });
    tl.querySelectorAll("[data-down]").forEach(function (btn) {
      btn.onclick = function () { moveChapter(btn.getAttribute("data-down"), 1); };
    });
    tl.querySelectorAll("[data-edit]").forEach(function (btn) {
      btn.onclick = function () {
        const id = btn.getAttribute("data-edit");
        const ch = chapters.find(function (x) { return x.id === id; });
        if (ch) openForm(ch);
      };
    });
    tl.querySelectorAll("[data-del]").forEach(function (btn) {
      btn.onclick = async function () {
        if (!canDelete) { toast("الحذف للمدير فقط"); return; }
        const id = btn.getAttribute("data-del");
        if (!confirm("حذف هذا الفصل نهائياً؟")) return;
        const { error } = await sb.from("story_chapters").delete().eq("id", id);
        if (error) { toast("خطأ: " + error.message); return; }
        toast("تم حذف الفصل ✅");
        await loadChapters();
        render();
      };
    });
  }

  async function moveChapter(id, direction) {
    if (!can("story.update")) { toast("الترتيب للمدير فقط"); return; }
    const idx = chapters.findIndex(function (c) { return c.id === id; });
    const swapIdx = idx + direction;
    if (idx < 0 || swapIdx < 0 || swapIdx >= chapters.length) return;

    const a = chapters[idx];
    const b = chapters[swapIdx];
    const orderA = typeof a.sort_order === "number" ? a.sort_order : idx * 10;
    const orderB = typeof b.sort_order === "number" ? b.sort_order : swapIdx * 10;
    const newA = orderB === orderA ? orderA + direction : orderB;
    const newB = orderB === orderA ? orderA : orderA;

    await sb.from("story_chapters").update({ sort_order: newA }).eq("id", a.id);
    await sb.from("story_chapters").update({ sort_order: newB }).eq("id", b.id);
    await loadChapters();
    render();
  }

  function openForm(ch) {
    const isEdit = !!ch;
    if (isEdit && !can("story.update")) { toast("التعديل للمدير فقط"); return; }
    if (!isEdit && !can("story.create")) { toast("الإضافة للمدير فقط"); return; }

    closeOverlay();
    const m = ch || {
      title: "",
      description: "",
      chapter_date: new Date().toISOString().slice(0, 10),
      cover_url: ""
    };

    let coverFile = null;
    let galleryFiles = [];

    const overlay = document.createElement("div");
    overlay.className = "st-modal-overlay";
    overlay.innerHTML = `
      <div class="st-modal">
        <h3>${isEdit ? "✏️ تعديل الفصل" : "📖 إضافة فصل جديد"}</h3>

        <label class="st-label">عنوان الفصل *</label>
        <input class="input" id="stTitle" value="${esc(m.title || "")}" placeholder="مثال: أول لقاء بيننا 💗">

        <label class="st-label">تاريخ الفصل</label>
        <input class="input" type="date" id="stDate" value="${esc((m.chapter_date || "").slice(0, 10))}">

        <label class="st-label">الوصف</label>
        <textarea id="stDesc" placeholder="اكتب تفاصيل هذا الفصل من قصتنا...">${esc(m.description || "")}</textarea>

        <label class="st-label">صورة الغلاف (اختياري)</label>
        <input type="file" class="input" id="stCover" accept="image/*">
        <div class="st-cover-preview" id="stCoverPreview">
          ${m.cover_url ? `<img src="${esc(safeUrl(m.cover_url))}" alt="">` : ""}
        </div>

        <label class="st-label">صور / فيديوهات إضافية (اختياري)</label>
        <input type="file" class="input" id="stGallery" multiple accept="image/*,video/*,audio/*,.pdf">
        <div class="st-preview" id="stGalleryPreview"></div>

        <div class="st-modal-actions">
          <button class="btn-primary" id="stSave">${isEdit ? "حفظ التعديلات" : "حفظ الفصل"}</button>
          <button class="btn-secondary" id="stCancel">إلغاء</button>
        </div>
      </div>
    `;

    overlay.onclick = function (e) { if (e.target === overlay) closeOverlay(); };
    overlay.querySelector("#stCancel").onclick = closeOverlay;

    const coverInput = overlay.querySelector("#stCover");
    const coverPreview = overlay.querySelector("#stCoverPreview");
    coverInput.onchange = function () {
      const f = coverInput.files && coverInput.files[0];
      coverFile = f || null;
      if (f) {
        const url = URL.createObjectURL(f);
        coverPreview.innerHTML = `<img src="${url}" alt="">`;
      }
    };

    const galleryInput = overlay.querySelector("#stGallery");
    const galleryPreview = overlay.querySelector("#stGalleryPreview");
    galleryInput.onchange = function () {
      galleryFiles = Array.from(galleryInput.files || []);
      if (!galleryFiles.length) { galleryPreview.innerHTML = ""; return; }
      galleryPreview.innerHTML = galleryFiles.map(function (f) {
        return `<div class="st-preview-item"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(f.name)}</span><span>${Math.round(f.size / 1024)} KB</span></div>`;
      }).join("");
    };

    const saveBtn = overlay.querySelector("#stSave");
    saveBtn.onclick = async function () {
      const title = overlay.querySelector("#stTitle").value.trim();
      const chapter_date = overlay.querySelector("#stDate").value || null;
      const description = overlay.querySelector("#stDesc").value.trim();

      if (!title) { toast("اكتب عنوان الفصل"); return; }

      saveBtn.disabled = true;
      const oldTxt = saveBtn.textContent;
      saveBtn.textContent = "جاري الحفظ...";

      try {
        let chapterId = isEdit ? ch.id : null;
        let cover_url = m.cover_url || null;

        // رفع صورة الغلاف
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

        if (!chapterId) {
          const maxOrder = chapters.reduce(function (mx, c) { return Math.max(mx, Number(c.sort_order || 0)); }, 0);
          const res = await sb.from("story_chapters").insert({
            title: title,
            description: description || null,
            chapter_date: chapter_date,
            cover_url: cover_url,
            sort_order: maxOrder + 10,
            created_by: ctxRef.state.user.id
          }).select().single();
          if (res.error) throw res.error;
          chapterId = res.data.id;
        } else {
          const res = await sb.from("story_chapters").update({
            title: title,
            description: description || null,
            chapter_date: chapter_date,
            cover_url: cover_url
          }).eq("id", chapterId);
          if (res.error) throw res.error;
        }

        // رفع الوسائط الإضافية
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

          const linkRes = await sb.from("story_chapter_media").insert({
            chapter_id: chapterId,
            media_id: medRes.data.id,
            sort_order: i
          });
          if (linkRes.error) throw linkRes.error;
        }

        closeOverlay();
        toast(isEdit ? "تم حفظ التعديلات ✅" : "تمت إضافة الفصل ✅");
        await loadChapters();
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

  window.StoryPro = {
    cleanup() {
      unsubscribeRealtime();
      closeOverlay();
    },
    async render(container, ctx) {
      rootRef = container;
      ctxRef = ctx;
      unsubscribeRealtime();
      closeOverlay();
      rootRef.innerHTML = `<div class="panel"><p>جاري تحميل قصتنا...</p></div>`;
      await loadChapters();
      render();
      subscribeRealtime();
    }
  };
})();
