// SAFE MODE app.js — للاختبار فقط
(function () {
  "use strict";
  console.log("[APP] started");

  if (!window.APP_CONFIG) { console.error("[APP] APP_CONFIG missing"); return; }
  if (!window.supabase) { console.error("[APP] supabase missing"); return; }

  var cfg = window.APP_CONFIG;
  var sb = window.supabase.createClient(cfg.supabase.url, cfg.supabase.key);

  function showMsg(msg, ok) {
    var el = document.getElementById("authError");
    if (!el) { alert(msg); return; }
    el.textContent = msg;
    el.classList.remove("hidden");
    el.style.background = ok ? "#d1fae5" : "#fee2e2";
    el.style.color = ok ? "#065f46" : "#991b1b";
  }

  var lf = document.getElementById("loginForm");
  if (lf) {
    lf.addEventListener("submit", async function (e) {
      e.preventDefault();
      var email = document.getElementById("emailInput").value.trim();
      var password = document.getElementById("passwordInput").value;
      showMsg("جاري تسجيل الدخول...", true);
      try {
        var res = await sb.auth.signInWithPassword({ email: email, password: password });
        if (res.error) { showMsg("فشل: " + res.error.message); return; }
        showMsg("تم الدخول بنجاح! جاري التحميل...", true);
        setTimeout(function () { location.reload(); }, 900);
      } catch (err) {
        showMsg("فشل: " + err.message);
      }
    });
  } else {
    console.error("[APP] loginForm not found");
  }

  sb.auth.getSession().then(function (res) {
    if (res.data && res.data.session) {
      var av = document.getElementById("authView");
      var ap = document.getElementById("appView");
      if (av) av.classList.add("hidden");
      if (ap) ap.classList.remove("hidden");
      var main = document.getElementById("mainContent");
      if (main) main.innerHTML = "<div class='panel'><h3>مرحباً!</h3><p>الدخول يعمل ✅</p><p>النسخة الآمنة تعمل — المشكلة كانت في النسخة الكبيرة من app.js.</p></div>";
    }
  });

  console.log("[APP] ready");
})();
