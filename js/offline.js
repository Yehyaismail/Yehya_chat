// offline.js — تسجيل عامل الخدمة للعمل بغير إنترنت (قسم «دراستي» خصوصاً)
// مع فحص تحديث فعّال حتى تصل الإصلاحات لهاتف الطالب دون انتظار طويل.
(function () {
  "use strict";
  if (!("serviceWorker" in navigator)) return;
  function showUpdateBar(reg) {
    if (document.getElementById("stUpdateBar")) return;
    const bar = document.createElement("button");
    bar.id = "stUpdateBar";
    bar.textContent = "✨ وصل تحديث جديد للموقع — اضغط للتحديث";
    bar.style.cssText = "position:fixed;left:12px;right:12px;bottom:12px;z-index:10000;" +
      "padding:13px;border:none;border-radius:14px;font-family:inherit;font-weight:800;" +
      "background:var(--color-brand-gradient,#c084fc);color:#fff;box-shadow:0 8px 24px rgba(0,0,0,.25);cursor:pointer";
    bar.onclick = function () {
      if (reg.waiting) reg.waiting.postMessage("SKIP_WAITING");
      window.location.reload();
    };
    document.body.appendChild(bar);
    // لا يختفي بسرعة: يبقى حتى يضغطه الطالب أو يعيد فتح الموقع
    setTimeout(function () { bar.remove(); }, 120000);
  }
  // تسجيل فوري وفحص تحديث عند كل دخول/عودة، دون انتظار اكتمال تحميل الصفحة
  if (navigator.serviceWorker.addEventListener) {
    navigator.serviceWorker.addEventListener("message", function (e) {
      if (e.data === "UPDATE_AVAILABLE") {
        navigator.serviceWorker.getRegistration().then(function (reg) {
          if (reg) showUpdateBar(reg);
        }).catch(function () {});
      }
    });
  }
  (function registerNow() {
    navigator.serviceWorker.register("/sw.js").then(function (reg) {
      // فحص تحديث الآن وكلما عاد الطالب للموقع
      reg.update().catch(function () {});
      document.addEventListener("visibilitychange", function () {
        if (document.visibilityState === "visible") reg.update().catch(function () {});
      });
      window.addEventListener("pageshow", function () { reg.update().catch(function () {}); });
      if (reg.waiting && navigator.serviceWorker.controller) showUpdateBar(reg);
      reg.addEventListener("updatefound", function () {
        const sw = reg.installing;
        if (!sw) return;
        sw.addEventListener("statechange", function () {
          if (sw.state === "installed" && navigator.serviceWorker.controller) showUpdateBar(reg);
        });
      });
    }).catch(function () { /* المتصفح لا يدعم أو حُظر: يعمل الموقع طبيعياً بالنت */ });
  })();
})();
