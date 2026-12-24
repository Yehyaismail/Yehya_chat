window.CLCloud = {
  cloudName: window.APP_CONFIG.cloudinary.cloudName,
  uploadPreset: window.APP_CONFIG.cloudinary.uploadPreset,

  // التحقق من نوع الملف وحجمه قبل الرفع (حماية من الأنواع الخطرة والملفات الضخمة)
  validateFile(file) {
    if (!file) return "لم يتم اختيار ملف";
    const name = String(file.name || "").toLowerCase();
    const ext = name.includes(".") ? name.split(".").pop() : "";
    const blockedExt = ["html", "htm", "svg", "js", "mjs", "exe", "sh", "bat", "cmd", "php", "asp", "aspx", "jsp", "jar", "dll", "com", "msi", "ps1", "vbs", "wsf"];
    const blockedMime = ["text/html", "image/svg+xml", "text/javascript", "application/javascript", "application/x-msdownload", "application/x-sh"];
    if (blockedExt.includes(ext) || blockedMime.includes(String(file.type || "").toLowerCase())) {
      return "نوع الملف غير مسموح به لأسباب أمنية";
    }
    const isVideo = String(file.type || "").startsWith("video/");
    const maxBytes = (isVideo ? 50 : 10) * 1024 * 1024;
    if (file.size > maxBytes) {
      return isVideo ? "حجم الفيديو أكبر من الحد المسموح (50MB)" : "حجم الملف أكبر من الحد المسموح (10MB)";
    }
    return null;
  },

  async upload(file, resourceType = "image", onProgress = null) {
    const validationError = this.validateFile(file);
    if (validationError) throw new Error(validationError);
    const url = `https://api.cloudinary.com/v1_1/${this.cloudName}/${resourceType}/upload`;

    return new Promise((resolve, reject) => {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("upload_preset", this.uploadPreset);

      const xhr = new XMLHttpRequest();
      xhr.open("POST", url);

      if (onProgress) {
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
        };
      }

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          const data = JSON.parse(xhr.responseText);
          resolve({
            cloudinary_public_id: data.public_id,
            url: data.secure_url,
            resource_type: data.resource_type,
            size_bytes: data.bytes || null,
            width: data.width || null,
            height: data.height || null,
            duration_seconds: data.duration ? Math.round(data.duration) : null,
            mime: data.format ? `${data.resource_type}/${data.format}` : null,
            original_filename: data.original_filename || file.name,
            folder: data.folder || null
          });
        } else {
          reject(new Error(xhr.responseText || `Upload failed (${xhr.status})`));
        }
      };

      xhr.onerror = () => reject(new Error("Network error"));
      xhr.send(fd);
    });
  },

  detectResourceType(file) {
    if (!file) return "image";
    if (file.type.startsWith("image/")) return "image";
    if (file.type.startsWith("video/") || file.type.startsWith("audio/")) return "video";
    return "raw";
  },

  uploadAuto(file, onProgress) {
    return this.upload(file, this.detectResourceType(file), onProgress);
  }
};