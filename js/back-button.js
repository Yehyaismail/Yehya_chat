// ============================================================================
// js/back-button.js — زرار «الرجوع للرئيسية» العائم
// يظهر تلقائياً في كل صفحة عدا الرئيسية، ويختفي في شاشة الدخول
// ============================================================================
(function () {
  "use strict";

  if (window.__BACK_BTN_LOADED__) return;
  window.__BACK_BTN_LOADED__ = true;

  // 1) أنماط الزر
  if (!document.getElementById("back-btn-styles")) {
    const style = document.createElement("style");
    style.id = "back-btn-styles";
    style.textContent = `
      .back-home-fab {
        position: fixed;
        bottom: calc(20px + env(safe-area-inset-bottom, 0px));
        right: 20px;
        z-index: 90;
        padding: 11px 16px;
        border-radius: 999px;
        border: none;
        background: linear-gradient(135deg, #8b5cf6, #7c3aed);
        color: #fff;
        font-size: 13px;
        font-weight: 800;
        cursor: pointer;
        box-shadow: 0 6px 20px rgba(124, 58, 237, 0.45);
        display: flex;
        align-items: center;
        gap: 6px;
        font-family: inherit;
        transition: transform .15s, opacity .2s;
        opacity: 0.95;
      }
      .back-home-fab:active { transform: scale(0.93); opacity: 1; }
      .back-home-fab.hidden { display: none !important; }
      .back-home-fab .arrow { font-size: 16px; font-weight: 900; }
    `;
    document.head.appendChild(style);
  }

  // 2) إنشاء الزر
  const btn = document.createElement("button");
  btn.id = "backHomeFab";
  btn.type = "button";
  btn.className = "back-home-fab hidden";
  btn.setAttribute("aria-label", "الرجوع للرئيسية");
  btn.innerHTML = `<span class="arrow">←</span><span>الرئيسية</span>`;
  btn.onclick = function () {
    const homeNav = document.querySelector('.drawer-item[data-nav="home"]');
    if (homeNav) homeNav.click();
  };
  document.body.appendChild(btn);

  // 3) إظهار/إخفاء الزر
  function updateBtn() {
    const isHome = !!document.querySelector("#mainContent .hero-card");
    const authView = document.getElementById("authView");
    const authHidden = authView && !authView.classList.contains("hidden");
    if (isHome || authHidden) btn.classList.add("hidden");
    else btn.classList.remove("hidden");
  }

  // 4) مراقبة تغييرات محتوى الصفحة
  const main = document.getElementById("mainContent");
  if (main) {
    const observer = new MutationObserver(updateBtn);
    observer.observe(main, { childList: true, subtree: true });
  }

  // 5) مراقبة تغيّر شاشة الدخول/التطبيق
  const authView = document.getElementById("authView");
  if (authView) {
    const authObs = new MutationObserver(updateBtn);
    authObs.observe(authView, { attributes: true, attributeFilter: ["class"] });
  }
  const appView = document.getElementById("appView");
  if (appView) {
    const appObs = new MutationObserver(updateBtn);
    appObs.observe(appView, { attributes: true, attributeFilter: ["class"] });
  }

  // 6) فحص أولي + احتياطي دوري
  updateBtn();
  setInterval(updateBtn, 1500);
})();
