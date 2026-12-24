// ============================================================================
// js/back-button.js — زر «الرجوع للرئيسية» العائم
// يختفي تلقائياً في الرئيسية، شاشة الدخول، وداخل غرف المحادثة
// ============================================================================
(function () {
  "use strict";

  if (window.__BACK_BTN_LOADED__) return;
  window.__BACK_BTN_LOADED__ = true;

  if (!document.getElementById("back-btn-styles")) {
    const style = document.createElement("style");
    style.id = "back-btn-styles";
    style.textContent = `
      .back-home-fab {
        position: fixed;
        bottom: calc(14px + env(safe-area-inset-bottom, 0px));
        right: 14px;
        z-index: 90;
        padding: 8px 12px;
        border-radius: 999px;
        border: none;
        background: linear-gradient(135deg, #8b5cf6, #7c3aed);
        color: #fff;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
        box-shadow: 0 6px 20px rgba(124, 58, 237, 0.45);
        display: flex;
        align-items: center;
        gap: 6px;
        font-family: inherit;
        transition: transform .15s, opacity .2s;
        opacity: 0.95;
        -webkit-tap-highlight-color: transparent;
      }
      .back-home-fab:active { transform: scale(0.93); opacity: 1; }
      .back-home-fab.hidden { display: none !important; }
      .back-home-fab .arrow { font-size: 16px; font-weight: 900; }
    `;
    document.head.appendChild(style);
  }

  const btn = document.createElement("button");
  btn.id = "backHomeFab";
  btn.type = "button";
  btn.className = "back-home-fab hidden";
  btn.setAttribute("aria-label", "الرجوع للرئيسية");
  btn.innerHTML = `<span class="arrow">←</span><span>الرئيسية</span>`;

  btn.onclick = function (e) {
    e.preventDefault();
    e.stopPropagation();
    if (typeof window.__appSwitchView === "function") {
      window.__appSwitchView("home");
      return;
    }
    try {
      window.dispatchEvent(new CustomEvent("app:navigate-home"));
    } catch (_) {}
  };

  document.body.appendChild(btn);

  function updateBtn() {
    const isHome = !!document.querySelector("#mainContent .hero-card");
    const authView = document.getElementById("authView");
    const authHidden = authView && !authView.classList.contains("hidden");
    // إخفاء الزر داخل غرف المحادثة (صندوق الإرسال لديه زر ← خاص به)
    const inChatRoom = !!document.querySelector("#mainContent.chat-active")
                    || !!document.querySelector(".chat-room");
    const inStudy = !!document.querySelector("#mainContent .st-wrap");
    if (isHome || authHidden || inChatRoom || inStudy) btn.classList.add("hidden");
    else btn.classList.remove("hidden");
  }

  const main = document.getElementById("mainContent");
  if (main) {
    const observer = new MutationObserver(updateBtn);
    observer.observe(main, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  }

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

  updateBtn();
  setInterval(updateBtn, 1200);
})();
