// js/diag.js — تشخيص مشكلة الدخول
(function () {
  "use strict";

  window.addEventListener("error", function (e) {
    var d = document.getElementById("diagErr");
    if (!d) {
      d = document.createElement("div");
      d.id = "diagErr";
      d.style.cssText = "position:fixed;top:0;left:0;right:0;background:#b91c1c;color:#fff;font:11px monospace;padding:6px;z-index:999999;direction:ltr;word-break:break-all;";
      document.body.appendChild(d);
    }
    d.textContent += " | " + (e.message || "?") + " @ " + (e.filename || "?") + ":" + (e.lineno || "?");
  });

  setTimeout(function () {
    var out = document.getElementById("diagOut");
    if (!out) {
      out = document.createElement("div");
      out.id = "diagOut";
      out.style.cssText = "position:fixed;bottom:0;left:0;right:0;background:#111;color:#0f0;font:11px monospace;padding:6px;z-index:999999;direction:ltr;text-align:center;white-space:pre-wrap;word-break:break-all;";
      document.body.appendChild(out);
    }
    var lf = document.getElementById("loginForm");
    var info = "sb=" + typeof window.supabase + " | cfg=" + typeof window.APP_CONFIG + " | bound=" + window.__AUTH_BOUND__ + " | form=" + (lf ? "ok" : "NO") + " | onsubmit=" + (lf && lf.onsubmit ? "SET" : "NULL");
    out.textContent = info;
  }, 2500);
})();
