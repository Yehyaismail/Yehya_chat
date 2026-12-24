// ============================================================================
// auth-guard.js — حارس شاشة الدخول
// إن فشل تحميل أي ملف لازم للدخول (شبكة ضعيفة/محجوبة في جوال آخر) لا يبقى
// الزر صامتاً: نمنع إرسال النموذج الافتراضي ونظهر رسالة عربية واضحة مع
// زر إعادة تحميل. عند نجاح التحميل يربط app.js النماذج ويصمت الحارس.
// ============================================================================
(function () {
  "use strict";
  var MSG = "تعذر تحميل ملفات تسجيل الدخول. تأكد من اتصال النت ثم أعد تحميل الصفحة، أو افتح الموقع من هذا الرابط: https://yehya-chat.vercel.app";

  function showGuardMessage() {
    var el = document.querySelector("#authError");
    if (!el) return;
    el.textContent = MSG;
    el.classList.remove("hidden");
    el.style.background = "#fee2e2";
    el.style.color = "#991b1b";
    if (!document.querySelector("#authReloadBtn")) {
      var b = document.createElement("button");
      b.id = "authReloadBtn";
      b.type = "button";
      b.textContent = "🔄 إعادة تحميل الصفحة";
      b.style.cssText = "display:block;margin:10px auto 0;padding:10px 22px;border:0;border-radius:12px;background:#991b1b;color:#fff;font-weight:700;cursor:pointer;font-family:inherit;";
      b.onclick = function () { window.location.reload(); };
      el.appendChild(b);
    }
    try { el.scrollIntoView({ block: "center" }); } catch (_) {}
  }

  ["loginForm", "signupForm", "forgotForm", "resetForm"].forEach(function (id) {
    var form = document.getElementById(id);
    if (!form) return;
    form.addEventListener("submit", function (e) {
      if (window.__AUTH_BOUND__) return; // app.js جاهز ويتولى الأمر
      e.preventDefault();
      showGuardMessage();
    }, true);
  });

  // إن مر وقت كافٍ ولم تُربط النماذج، أظهر الرسالة دون انتظار ضغط الزر
  setTimeout(function () {
    if (!window.__AUTH_BOUND__) showGuardMessage();
  }, 10000);
})();
