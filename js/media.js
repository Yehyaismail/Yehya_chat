(function () {
  "use strict";

  window.MediaPro = {
    cleanup() {},
    async render(container, ctx) {
      const { sb, state, toast } = ctx;
      const res = await sb.from("media").select("*").order("created_at", { ascending: false }).limit(30);
      const list = res.data || [];

      container.innerHTML = `
        <div class="panel">
          <h3>رفع وسائط (Cloudinary)</h3>
          <input type="file" id="mediaFile" class="input" accept="image/*,video/*,audio/*,.pdf">
          <div id="uploadProgress" style="font-size:12px;color:var(--color-text-muted);margin-bottom:8px;"></div>
          <button class="btn-primary" id="uploadBtn">رفع وحفظ في قاعدة البيانات</button>
        </div>
        <div class="panel">
          <h3>الوسائط المحفوظة (${list.length})</h3>
          <div class="grid-cards" id="mediaGrid"></div>
        </div>
      `;

      const grid = container.querySelector("#mediaGrid");
      if (!list.length) {
        grid.innerHTML = `<p style="font-size:13px;color:var(--color-text-muted);">لا توجد وسائط بعد.</p>`;
      } else {
        list.forEach((m) => {
          const card = document.createElement("div");
          card.className = "sec-card";
          const preview = m.resource_type === "image"
            ? `<img src="${m.url}" class="media-thumb" alt="">`
            : `<div class="sec-icon">${m.resource_type === "video" ? "🎬" : "📄"}</div>`;
          card.innerHTML = `
            ${preview}
            <div class="sec-title" style="font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${m.original_filename || m.cloudinary_public_id}</div>
            <div class="sec-meta">${m.size_bytes ? Math.round(m.size_bytes / 1024) + " KB" : m.resource_type}</div>
          `;
          grid.appendChild(card);
        });
      }

      container.querySelector("#uploadBtn").onclick = async () => {
        const fileInput = container.querySelector("#mediaFile");
        const progressEl = container.querySelector("#uploadProgress");
        const btn = container.querySelector("#uploadBtn");
        if (!fileInput.files.length) { toast("اختر ملفاً أولاً"); return; }
        btn.disabled = true;
        try {
          const uploaded = await window.CLCloud.uploadAuto(fileInput.files[0], (p) => {
            progressEl.textContent = `جاري الرفع... ${p}%`;
          });
          const { error } = await sb.from("media").insert({
            owner_id: state.user.id,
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
          toast("تم الرفع والحفظ بنجاح ✅");
          window.MediaPro.render(container, ctx);
        } catch (err) {
          toast("فشل الرفع: " + (err.message || err));
        } finally {
          btn.disabled = false;
        }
      };
    }
  };
})();
