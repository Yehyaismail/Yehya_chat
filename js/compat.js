// compat.js — توافق جميع المتصفحات: سفاري، كروم، فايرفوكس، إيدج، سامسونج، والمتصفحات داخل التطبيقات
// يُحمَّل أولاً قبل بقية الملفات. لا يغيّر التصميم؛ يضيف بدائل فقط عند غياب الميزة.
(function () {
  "use strict";

  // ---- بدائل دوال حديثة قد تغيب في متصفحات قديمة ----
  if (!Promise.allSettled) Promise.allSettled = function (ps) {
    return Promise.all([].slice.call(ps).map(function (p) {
      return Promise.resolve(p).then(
        function (v) { return { status: "fulfilled", value: v }; },
        function (r) { return { status: "rejected", reason: r }; });
    }));
  };
  if (!Promise.prototype.finally) Promise.prototype.finally = function (cb) {
    var P = this.constructor;
    return this.then(function (v) { return P.resolve(cb()).then(function () { return v; }); },
                     function (e) { return P.resolve(cb()).then(function () { throw e; }); });
  };
  if (!String.prototype.replaceAll) String.prototype.replaceAll = function (a, b) {
    return a instanceof RegExp ? this.replace(a, b) : this.split(a).join(b);
  };
  if (!Array.prototype.at) Array.prototype.at = function (n) { return this[n < 0 ? this.length + n : n]; };
  if (!String.prototype.at) String.prototype.at = function (n) { return this[n < 0 ? this.length + n : n]; };
  if (!Object.hasOwn) Object.hasOwn = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  if (!Object.fromEntries) Object.fromEntries = function (es) {
    var o = {}; es.forEach(function (e) { o[e[0]] = e[1]; }); return o;
  };
  if (!Array.prototype.flat) Array.prototype.flat = function (d) {
    d = d === undefined ? 1 : d;
    return d > 0 ? this.reduce(function (a, v) {
      return a.concat(Array.isArray(v) ? v.flat(d - 1) : v);
    }, []) : this.slice();
  };
  if (!Array.prototype.flatMap) Array.prototype.flatMap = function (fn, t) {
    return this.map(fn, t).flat();
  };
  if (window.Element && !Element.prototype.remove) Element.prototype.remove = function () {
    if (this.parentNode) this.parentNode.removeChild(this);
  };
  if (!window.AbortController) { // متصفحات قديمة جداً: بديل شكلي حتى لا يتعطل الطلب
    window.AbortController = function () { this.signal = {}; };
    window.AbortController.prototype.abort = function () {};
  }

  // ---- تخزين آمن: بعض المتصفحات داخل التطبيقات أو الوضع الخاص ترمي خطأ عند لمس localStorage ----
  function storageWorks(name) {
    try {
      var s = window[name], k = "__cp_test__";
      s.setItem(k, "1"); s.removeItem(k); return true;
    } catch (e) { return false; }
  }
  function memoryStorage() {
    var m = {};
    return {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null; },
      setItem: function (k, v) { m[k] = String(v); },
      removeItem: function (k) { delete m[k]; },
      clear: function () { m = {}; },
      key: function (i) { return Object.keys(m)[i] || null; },
      get length() { return Object.keys(m).length; }
    };
  }
  ["localStorage", "sessionStorage"].forEach(function (name) {
    if (!storageWorks(name)) {
      try { Object.defineProperty(window, name, { value: memoryStorage(), configurable: true }); } catch (e) {}
    }
  });

  // ---- نسخ نص يعمل حتى دون Clipboard API (متصفحات داخل التطبيقات) ----
  window.cpCopyText = function (text) {
    function legacy() {
      try {
        var ta = document.createElement("textarea");
        ta.value = text; ta.setAttribute("readonly", "");
        ta.style.cssText = "position:fixed;top:-9999px;opacity:0";
        document.body.appendChild(ta); ta.select();
        ta.setSelectionRange(0, ta.value.length);
        var ok = document.execCommand("copy");
        ta.remove(); return ok;
      } catch (e) { return false; }
    }
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, legacy);
    }
    return Promise.resolve(legacy());
  };

  // ---- كشف المتصفح داخل تطبيق (واتساب/فيسبوك/إنستغرام/تيليجرام) ----
  var ua = navigator.userAgent || "";
  var inApp = /FBAN|FBAV|Instagram|WhatsApp|Telegram|Line\/|MicroMessenger|Snapchat|TikTok/i.test(ua);
  window.cpInAppBrowser = inApp;
  if (inApp) document.documentElement.classList.add("cp-inapp");

  function showInAppBar() {
    if (!inApp || !document.body) return;
    try { if (sessionStorage.getItem("cp_inapp_bar")) return; } catch (e) {}
    var bar = document.createElement("div");
    bar.setAttribute("dir", "rtl");
    bar.style.cssText = "position:fixed;left:10px;right:10px;bottom:10px;z-index:10001;background:#1f2430;color:#fff;" +
      "border-radius:14px;padding:10px 12px;font-size:13px;line-height:1.6;display:flex;gap:8px;align-items:center;" +
      "box-shadow:0 8px 24px rgba(0,0,0,.3);font-family:inherit";
    var txt = document.createElement("span");
    txt.style.flex = "1";
    txt.textContent = "أنت داخل متصفح تطبيق؛ للعمل الكامل (إشعارات، كاميرا، بغير نت) افتح الرابط في متصفح هاتفك.";
    var copy = document.createElement("button");
    copy.textContent = "نسخ الرابط";
    copy.style.cssText = "border:none;border-radius:10px;padding:8px 10px;font-weight:800;background:#c084fc;color:#fff;font-family:inherit;cursor:pointer";
    copy.onclick = function () {
      window.cpCopyText(location.href).then(function () { copy.textContent = "تم النسخ ✓"; });
    };
    var close = document.createElement("button");
    close.textContent = "✕";
    close.setAttribute("aria-label", "إغلاق");
    close.style.cssText = "border:none;background:transparent;color:#fff;font-size:15px;cursor:pointer;font-family:inherit";
    close.onclick = function () {
      try { sessionStorage.setItem("cp_inapp_bar", "1"); } catch (e) {}
      bar.remove();
    };
    bar.appendChild(txt); bar.appendChild(copy); bar.appendChild(close);
    document.body.appendChild(bar);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", showInAppBar);
  else showInAppBar();
})();
