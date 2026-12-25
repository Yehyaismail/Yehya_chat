// media-fallback.js — إن تعذّر تحميل صورة من Cloudinary مباشرة
// (حجب أو تعثر في شبكة الزائر) نعيد طلبها عبر موقعنا نفسه /api/media.
(function () {
  "use strict";
  document.addEventListener("error", function (e) {
    const el = e.target;
    if (!el || el.tagName !== "IMG" || el.dataset.mediaRetry) return;
    const src = el.currentSrc || el.src || "";
    if (src.indexOf("https://res.cloudinary.com/nvthoael/") !== 0) return;
    el.dataset.mediaRetry = "1";
    el.src = "/api/media?u=" + encodeURIComponent(src);
  }, true);
})();
