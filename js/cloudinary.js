window.CLCloud = {
  cloudName: window.APP_CONFIG.cloudinary.cloudName,
  uploadPreset: window.APP_CONFIG.cloudinary.uploadPreset,

  async upload(file, resourceType = "image", onProgress = null) {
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