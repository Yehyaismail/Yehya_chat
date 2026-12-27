// media-fallback.js — تشغيل الوسائط عند جميع المستخدمين:
// 1) فيديوهات Cloudinary قد تكون HEVC (من الآيفون) لا تشتغل على أغلب
//    أجهزة أندرويد/المتصفحات، فنطلب نسخة MP4 H.264 تشتغل عند الكل،
//    مع صورة غلاف من أول الفيديو وتحميل خفيف حتى يضغط المستخدم تشغيل.
// 2) إن تعذّر الوصول إلى res.cloudinary.com مباشرة (حجب في شبكة الزائر)
//    نعيد طلب الصورة/الفيديو/الصوت عبر موقعنا نفسه /api/media.
(function () {
  "use strict";
  var PREFIX = "https://res.cloudinary.com/nvthoael/";

  function cloudinaryVideoParts(src) {
    if (!src || src.indexOf(PREFIX + "video/upload/") !== 0) return null;
    var rest = src.slice((PREFIX + "video/upload/").length);
    if (/^(f_|vc_|q_|so_|w_|c_)/.test(rest)) return null;
    return rest;
  }
  function playableVideoUrl(src) {
    var rest = cloudinaryVideoParts(src);
    if (!rest) return null;
    rest = rest.replace(/\.(mov|webm|mkv|avi|3gp|m4v|hevc)(\?.*)?$/i, ".mp4");
    return PREFIX + "video/upload/f_mp4,vc_h264,q_auto/" + rest;
  }
  function posterUrl(src) {
    var rest = cloudinaryVideoParts(src);
    if (!rest) return null;
    rest = rest.replace(/\.[a-z0-9]+(\?.*)?$/i, ".jpg");
    return PREFIX + "video/upload/so_1,f_jpg,w_640,c_limit/" + rest;
  }
  function playableAudioUrl(src) {
    var rest = cloudinaryVideoParts(src);
    if (!rest || !/\.(mp3|wav|m4a|ogg|aac|flac)(\?.*)?$/i.test(rest)) return null;
    rest = rest.replace(/\.[a-z0-9]+(\?.*)?$/i, ".mp3");
    return PREFIX + "video/upload/f_mp3/" + rest;
  }

  function fixMedia(el) {
    if (!el || el.dataset.mediaFixed) return;
    var src = el.getAttribute("src") || "";
    if (el.tagName === "VIDEO") {
      el.setAttribute("playsinline", "");
      el.setAttribute("webkit-playsinline", "");
      var url = playableVideoUrl(src);
      if (!url) return;
      el.dataset.mediaFixed = "1";
      el.dataset.originalSrc = src;
      if (!el.getAttribute("poster")) {
        var poster = posterUrl(src);
        if (poster) el.setAttribute("poster", poster);
      }
      el.setAttribute("playsinline", "");
      if (!el.hasAttribute("autoplay") && el.getAttribute("preload") !== "none") {
        el.setAttribute("preload", "metadata");
      }
      el.src = url;
    } else if (el.tagName === "AUDIO") {
      var aurl = playableAudioUrl(src);
      if (!aurl) return;
      el.dataset.mediaFixed = "1";
      el.dataset.originalSrc = src;
      el.src = aurl;
    }
  }
  function scan(root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll("video, audio").forEach(fixMedia);
  }
  scan(document);
  if (window.MutationObserver) {
    new MutationObserver(function (mutations) {
      mutations.forEach(function (m) {
        m.addedNodes.forEach(function (node) {
          if (node.nodeType !== 1) return;
          if (node.tagName === "VIDEO" || node.tagName === "AUDIO") fixMedia(node);
          scan(node);
        });
      });
    }).observe(document.documentElement, { childList: true, subtree: true });
  }

  document.addEventListener("error", function (e) {
    var el = e.target;
    if (!el || el.dataset.mediaRetry) return;
    if (el.tagName !== "IMG" && el.tagName !== "VIDEO" && el.tagName !== "AUDIO") return;
    var src = el.currentSrc || el.src || "";
    if (src.indexOf(PREFIX) !== 0) return;
    el.dataset.mediaRetry = "1";
    var wasPlaying = (el.tagName === "VIDEO" || el.tagName === "AUDIO") && !el.paused && !el.ended;
    var at = el.currentTime || 0;
    el.src = "/api/media?u=" + encodeURIComponent(src);
    if (el.tagName === "VIDEO" || el.tagName === "AUDIO") {
      el.load();
      if (at > 0) {
        el.addEventListener("loadedmetadata", function seek() {
          el.removeEventListener("loadedmetadata", seek);
          try { el.currentTime = at; } catch (_) {}
        });
      }
      if (wasPlaying) {
        var p = el.play();
        if (p && p.catch) p.catch(function () {});
      }
    }
  }, true);
})();
