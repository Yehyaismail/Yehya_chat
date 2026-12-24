// offline.js — تسجيل عامل الخدمة للعمل بغير إنترنت (قسم «دراستي» خصوصاً)
(function () {
  "use strict";
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("/sw.js").then(function (reg) {
      // عند وصول تحديث جديد للموقع: شريط صغير يطلب إعادة التحميل
      reg.addEventListener("updatefound", function () {
        const sw = reg.installing;
        if (!sw) return;
        sw.addEventListener("statechange", function () {
          if (sw.state === "installed" && navigator.serviceWorker.controller) {
            const bar = document.createElement("button");
            bar.textContent = "✨ وصل تحديث جديد للموقع — اضغط للتحديث";
            bar.style.cssText = "position:fixed;left:12px;right:12px;bottom:12px;z-index:10000;" +
              "padding:13px;border:none;border-radius:14px;font-family:inherit;font-weight:800;" +
              "background:var(--color-brand-gradient,#c084fc);color:#fff;box-shadow:0 8px 24px rgba(0,0,0,.25);cursor:pointer";
            bar.onclick = function () { window.location.reload(); };
            document.body.appendChild(bar);
            setTimeout(function () { bar.remove(); }, 15000);
          }
        });
      });
    }).catch(function () { /* المتصفح لا يدعم أو حُظر: يعمل الموقع طبيعياً بالنت */ });
  });
})();
