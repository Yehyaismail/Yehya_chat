(function () {
  "use strict";

  if (document.getElementById("media-clean-styles")) return;
  const style = document.createElement("style");
  style.id = "media-clean-styles";
  style.textContent = `
    .m-page { display: flex; flex-direction: column; gap: 14px; width: 100%; min-width: 0; }
    .m-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .m-head h2 { font-size: 19px; font-weight: 800; margin: 0; }
    .m-count { background: var(--color-surface-muted); border: 1px solid var(--color-border); padding: 3px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; color: var(--color-brand-primary); }

    .m-upload-card { background: var(--color-surface); border: 1px solid var(--color-border); border-radius: 18px; padding: 16px; box-shadow: var(--shadow-sm); display: flex; flex-direction: column; gap: 10px; }
    .m-upload-title { font-size: 15px; font-weight: 800; margin: 0; color: var(--color-text); }
    .m-pick-row { display: flex; align-items: center; gap: 10px; }
    .m-pick-btn { display: inline-flex; align-items: center; gap: 8px; padding: 11px 16px; border-radius: 12px; background: var(--color-surface-muted); border: 1.5px dashed var(--color-brand-primary); color: var(--color-brand-primary); font-family: inherit; font-weight: 700; font-size: 13px; cursor: pointer; flex-shrink: 0; }
    .m-file-chosen { flex: 1; min-width: 0; font-size: 12px; color: var(--color-text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; direction: ltr; text-align: right; }
    .m-upload-btn { width: 100%; padding: 13px; border: none; border-radius: 14px; background: var(--color-brand-gradient); color: #fff; font-family: inherit; font-weight: 800; font-size: 14px; cursor: pointer; box-shadow: var(--shadow-sm); }
    .m-upload-btn:disabled { opacity: .55; cursor: not-allowed; }
    .m-progress { height: 6px; background: var(--color-border); border-radius: 999px; overflow: hidden; display: none; }
    .m-progress > i { display: block; height: 100%; width: 0; background: var(--color-brand-primary); transition: width .2s; }

    .m-tabs { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 2px; }
    .m-tab { padding: 8px 14px; border-radius: 999px; border: 1px solid var(--color-border); background: var(--color-surface); font-family: inherit; font-size: 12px; font-weight: 700; color: var(--color-text-muted); cursor: pointer; white-space: nowrap; }
    .m-tab.active { background: var(--color-brand-primary); color: #fff; border-color: transparent; }

    .m-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; width: 100%; }
    .m-card { min-width: 0; background: var(--color-surface); border: 1px solid var(--color-border); border-radius: 16px; overflow: hidden; box-shadow: var(--shadow-sm); display: flex; flex-direction: column; }
    .m-thumb { position: relative; width: 100%; aspect-ratio: 1 / 1; background: #f1effa; overflow: hidden; display: flex; align-items: center; justify-content: center; cursor: pointer; }
    .m-thumb img, .m-thumb video { width: 100%; height: 100%; object-fit: cover; display: block; }
    .m-thumb-icon { font-size: 38px; opacity: .75; }
    .m-play-badge { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; }
    .m-play-badge i { width: 52px; height: 52px; border-radius: 50%; background: rgba(15,23,42,.62); color: #fff; font-style: normal; font-size: 20px; display: flex; align-items: center; justify-content: center; padding-inline-start: 3px; }
    .m-type-badge { position: absolute; top: 8px; right: 8px; background: rgba(15, 23, 42, 0.72); color: #fff; font-size: 10px; font-weight: 700; padding: 3px 8px; border-radius: 999px; -webkit-backdrop-filter: blur(4px); backdrop-filter: blur(4px); }
    .m-del-btn { position: absolute; top: 8px; left: 8px; width: 30px; height: 30px; border-radius: 50%; border: none; background: rgba(255, 255, 255, 0.92); color: #b91c1c; font-size: 14px; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: var(--shadow-sm); }

    .m-info { padding: 9px 10px 10px; min-width: 0; }
    .m-name { font-size: 12px; font-weight: 700; color: var(--color-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; direction: ltr; text-align: right; }
    .m-meta { font-size: 10px; color: var(--color-text-muted); margin-top: 3px; display: flex; justify-content: space-between; gap: 6px; }

    .m-empty { text-align: center; padding: 28px 14px; color: var(--color-text-muted); font-size: 13px; background: var(--color-surface); border: 1px dashed var(--color-border); border-radius: 16px; }

    /* Lightbox */
    .m-lightbox { position: fixed; inset: 0; background: rgba(8, 8, 18, 0.92); z-index: 500; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 16px; }
    .m-lightbox-media { max-width: 100%; max-height: 78vh; border-radius: 12px; }
    .m-lightbox-bar { position: fixed; top: 14px; left: 14px; right: 14px; display: flex; justify-content: space-between; align-items: center; gap: 10px; }
    .m-lightbox-btn { background: rgba(255,255,255,0.92); color: #1e1b4b; border: none; border-radius: 12px; padding: 8px 12px; font-family: inherit; font-weight: 700; font-size: 13px; cursor: pointer; text-decoration: none; }
  `;
  document.head.appendChild(style);

  let rootRef = null;
  let ctxRef = null;
  let activeTab = "all";
  let selectedFile = null;

  function isAdmin() {
    return !!(ctxRef && ctxRef.state && ctxRef.state.profile && ctxRef.state.profile.role === "admin");
  }
  function hasPerm(perm) {
    if (isAdmin()) return true;
    const perms = (ctxRef && ctxRef.state && ctxRef.state.permissions) || [];
    return perms.includes(perm);
  }
  function canUpload() {
    return isAdmin() || hasPerm("chat.media") || hasPerm("memories.create") || hasPerm("story.create") || hasPerm("future.create");
  }
  function canDeleteMedia() {
    return isAdmin();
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


  // فيديو الوسائط يُشغَّل داخل الموقع نفسه: نسخة MP4 H.264 تشتغل عند الكل
  // (الأصل قد يكون HEVC من الآيفون) + غلاف من الفيديو، دون أي نافذة خارجية.
  function cloudVideoRest(u) {
    const prefix = "https://res.cloudinary.com/nvthoael/video/upload/";
    const url = safeUrl(u);
    if (url.indexOf(prefix) !== 0) return null;
    const rest = url.slice(prefix.length);
    return /^(f_|vc_|q_|so_|w_|c_)/.test(rest) ? null : rest;
  }
  function playableVideoUrl(u) {
    const rest = cloudVideoRest(u);
    if (!rest) return safeUrl(u);
    return "https://res.cloudinary.com/nvthoael/video/upload/f_mp4,vc_h264,q_auto/" +
      rest.replace(/\.(mov|webm|mkv|avi|3gp|m4v|hevc)(\?.*)?$/i, ".mp4");
  }
  function videoPosterUrl(u) {
    // فيديو Drive الخاص: الغلاف مصغّرة Drive الموقّعة (drive-media يوقّعها عند العرض)
    if (/^drive:[A-Za-z0-9_-]{10,}$/.test(String(u || ""))) return safeUrl(u);
    const rest = cloudVideoRest(u);
    if (!rest) return "";
    return "https://res.cloudinary.com/nvthoael/video/upload/so_1,f_jpg,w_640,c_limit/" +
      rest.replace(/\.[a-z0-9]+(\?.*)?$/i, ".jpg");
  }
  function isAudio(m) {
    return /^audio\//.test(m.mime || "") || /\.(mp3|wav|m4a|ogg|aac|flac)(\?|$)/i.test(m.url || "");
  }

  function fmtSize(bytes) {
    if (!bytes) return "";
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  }

  function fmtDate(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    return d.toLocaleDateString("ar-EG", { month: "short", day: "numeric" });
  }

  function cleanName(m) {
    if (m.original_filename) return m.original_filename;
    if (m.cloudinary_public_id) {
      const parts = String(m.cloudinary_public_id).split("/");
      return parts[parts.length - 1];
    }
    return "ملف";
  }

  function openLightbox(m) {
    const box = document.createElement("div");
    box.className = "m-lightbox";
    let mediaHtml = "";
    if (m.resource_type === "image") {
      mediaHtml = `<img src="${esc(safeUrl(m.url))}" class="m-lightbox-media" alt="">`;
    } else if (m.resource_type === "video" && isAudio(m)) {
      mediaHtml = `<audio src="${esc(safeUrl(m.url))}" controls class="m-lightbox-media" style="width:min(92vw,480px)"></audio>`;
    } else if (m.resource_type === "video") {
      const poster = videoPosterUrl(m.url);
      mediaHtml = `<video src="${esc(playableVideoUrl(m.url))}"${poster ? ` poster="${esc(poster)}"` : ""} controls playsinline webkit-playsinline preload="metadata" class="m-lightbox-media"></video>`;
    } else {
      mediaHtml = `<div style="color:#fff;font-size:16px;">لا تتوفر معاينة لهذا الملف</div>`;
    }
    box.innerHTML = `
      <div class="m-lightbox-bar">
        <button class="m-lightbox-btn" id="lbClose">✕ إغلاق</button>
      </div>
      ${mediaHtml}
    `;
    box.onclick = (e) => { if (e.target === box || e.target.id === "lbClose") box.remove(); };
    document.body.appendChild(box);
    const player = box.querySelector("video, audio");
    if (player) { const pr = player.play(); if (pr && pr.catch) pr.catch(() => {}); }
  }

  async function fetchMediaList() {
    const res = await ctxRef.sb
      .from("media")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    return res.data || [];
  }

  function renderUI(list) {
    const filtered = list.filter((m) => {
      if (activeTab === "image") return m.resource_type === "image";
      if (activeTab === "video") return m.resource_type === "video";
      if (activeTab === "raw") return m.resource_type === "raw";
      return true;
    });

    rootRef.innerHTML = `
      <div class="m-page">
        <div class="m-head">
          <h2>🖼️ مكتبة الوسائط</h2>
          <span class="m-count">${list.length} ملف</span>
        </div>

        ${canUpload() ? `
          <div class="m-upload-card">
            <h3 class="m-upload-title">رفع ملف جديد إلى مكتبتك الخاصة</h3>
            <input type="file" id="mFileInput" style="display:none" accept="image/*,video/*,audio/*,.pdf">
            <div class="m-pick-row">
              <button class="m-pick-btn" id="mPickBtn">📎 اختر ملفاً</button>
              <div class="m-file-chosen" id="mFileChosen">لم يتم اختيار ملف بعد</div>
            </div>
            <div class="m-progress" id="mProgress"><i id="mProgressBar"></i></div>
            <button class="m-upload-btn" id="mUploadBtn">رفع وحفظ في المكتبة</button>
          </div>
        ` : `
          <div class="panel" style="padding:12px;font-size:12px;color:var(--color-text-muted);margin:0;">
            رفع الوسائط متاح للمدير فقط (أو لمن يمنحه صلاحية).
          </div>
        `}

        <div class="m-tabs">
          <button class="m-tab ${activeTab === "all" ? "active" : ""}" data-mtab="all">الكل</button>
          <button class="m-tab ${activeTab === "image" ? "active" : ""}" data-mtab="image">الصور</button>
          <button class="m-tab ${activeTab === "video" ? "active" : ""}" data-mtab="video">الفيديو والصوت</button>
          <button class="m-tab ${activeTab === "raw" ? "active" : ""}" data-mtab="raw">الملفات</button>
        </div>

        ${filtered.length ? `<div class="m-grid" id="mGrid"></div>` : `<div class="m-empty">لا توجد ملفات في هذا التصنيف بعد.</div>`}
      </div>
    `;

    rootRef.querySelectorAll("[data-mtab]").forEach((b) => {
      b.onclick = () => {
        activeTab = b.getAttribute("data-mtab");
        renderUI(list);
      };
    });

    if (canUpload()) {
      const fileInput = rootRef.querySelector("#mFileInput");
      const pickBtn = rootRef.querySelector("#mPickBtn");
      const chosen = rootRef.querySelector("#mFileChosen");
      const uploadBtn = rootRef.querySelector("#mUploadBtn");
      const progress = rootRef.querySelector("#mProgress");
      const progressBar = rootRef.querySelector("#mProgressBar");

      pickBtn.onclick = () => fileInput.click();
      fileInput.onchange = () => {
        selectedFile = (fileInput.files && fileInput.files[0]) || null;
        if (selectedFile) {
          chosen.textContent = `${selectedFile.name} (${fmtSize(selectedFile.size)})`;
        } else {
          chosen.textContent = "لم يتم اختيار ملف بعد";
        }
      };

      uploadBtn.onclick = async () => {
        if (!selectedFile) { ctxRef.toast("اختر ملفاً أولاً"); return; }
        uploadBtn.disabled = true;
        progress.style.display = "block";
        progressBar.style.width = "0%";
        try {
          const uploaded = await window.DriveMedia.uploadPrivateOrThrow(selectedFile, (p) => {
            progressBar.style.width = p + "%";
          });
          const { error } = await ctxRef.sb.from("media").insert({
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
          if (error) throw error;
          ctxRef.toast("تم رفع الملف بنجاح ✅");
          selectedFile = null;
          const fresh = await fetchMediaList();
          renderUI(fresh);
        } catch (err) {
          ctxRef.toast("فشل الرفع: " + (err.message || err));
          uploadBtn.disabled = false;
          progress.style.display = "none";
        }
      };
    }

    const grid = rootRef.querySelector("#mGrid");
    if (grid) {
      filtered.forEach((m) => {
        const card = document.createElement("div");
        card.className = "m-card";
        const isImg = m.resource_type === "image";
        const isVid = m.resource_type === "video";

        let thumbInner = `<div class="m-thumb-icon">📄</div>`;
        if (isImg) {
          thumbInner = `<img src="${esc(safeUrl(m.url))}" alt="" loading="lazy">`;
        } else if (isVid && isAudio(m)) {
          thumbInner = `<div class="m-thumb-icon">🎵</div>`;
        } else if (isVid) {
          const poster = videoPosterUrl(m.url);
          thumbInner = (poster ? `<img src="${esc(poster)}" alt="" loading="lazy">` : `<div class="m-thumb-icon">🎬</div>`) +
            `<span class="m-play-badge"><i>▶</i></span>`;
        }

        const badge = isImg ? "صورة" : (isVid ? "فيديو/صوت" : "ملف");

        card.innerHTML = `
          <div class="m-thumb" data-open="${esc(m.id)}">
            ${thumbInner}
            <span class="m-type-badge">${badge}</span>
            ${canDeleteMedia() ? `<button class="m-del-btn" data-del="${esc(m.id)}" title="حذف">🗑️</button>` : ""}
          </div>
          <div class="m-info">
            <div class="m-name" title="${esc(cleanName(m))}">${esc(cleanName(m))}</div>
            <div class="m-meta">
              <span>${esc(fmtSize(m.size_bytes))}</span>
              <span>${esc(fmtDate(m.created_at))}</span>
            </div>
          </div>
        `;
        grid.appendChild(card);
      });

      grid.querySelectorAll("[data-open]").forEach((el) => {
        el.onclick = (e) => {
          if (e.target && e.target.closest && e.target.closest("[data-del]")) return;
          const id = el.getAttribute("data-open");
          const m = filtered.find((x) => x.id === id);
          if (m) openLightbox(m);
        };
      });

      grid.querySelectorAll("[data-del]").forEach((btn) => {
        btn.onclick = async (e) => {
          e.stopPropagation();
          if (!canDeleteMedia()) { ctxRef.toast("الحذف للمدير فقط"); return; }
          if (!confirm("حذف هذا الملف من المكتبة؟")) return;
          const id = btn.getAttribute("data-del");
          const { error } = await ctxRef.sb.from("media").delete().eq("id", id);
          if (error) { ctxRef.toast("خطأ: " + error.message); return; }
          ctxRef.toast("تم حذف الملف");
          const fresh = await fetchMediaList();
          renderUI(fresh);
        };
      });
    }
  }

  window.MediaPro = {
    cleanup() {},
    async render(container, ctx) {
      rootRef = container;
      ctxRef = ctx;
      rootRef.innerHTML = `<div class="panel"><p>جاري تحميل الوسائط...</p></div>`;
      const list = await fetchMediaList();
      renderUI(list);
    }
  };
})();
