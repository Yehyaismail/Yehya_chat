// ============================================================================
// js/chat.js — المحادثات (حذف لدي/للجميع + تحديد متعدد + خلفية + حالة مزاجية)
// ============================================================================
(function () {
  "use strict";

  if (document.getElementById("chatpro-styles")) return;

  // صورة رمزية لا تُحمّل (شبكة تحجب مصدرها): تُزال فيظهر الحرف الأول خلفها
  document.addEventListener("error", function (e) {
    const t = e.target;
    if (t && t.tagName === "IMG" && t.closest && t.closest(".chat-avatar")) t.remove();
  }, true);

  const style = document.createElement("style");
  style.id = "chatpro-styles";
  style.textContent = `
    .chat-wrap { display:flex; flex-direction:column; gap:12px; }
    .chat-top-actions { display:flex; gap:8px; flex-wrap:wrap; }
    .chat-top-actions .btn-primary { width:auto; flex:1; padding:10px 12px; font-size:13px; }
    .chat-search-box { position:relative; }
    .chat-search-box input { width:100%; padding:12px 38px 12px 14px; border-radius:14px; border:1.5px solid var(--color-border); background:var(--color-surface); font-family:inherit; font-size:14px; outline:none; }
    .chat-search-box input:focus { border-color:var(--color-brand-primary); }
    .chat-search-box .s-icon { position:absolute; right:12px; top:50%; transform:translateY(-50%); opacity:.6; font-size:14px; }
    .chat-tabs { display:flex; gap:8px; }
    .chat-tab { flex:1; padding:8px 6px; border-radius:12px; border:1px solid var(--color-border); background:var(--color-surface); font-family:inherit; font-size:12px; font-weight:700; color:var(--color-text-muted); cursor:pointer; }
    .chat-tab.active { background:var(--color-brand-gradient); color:#fff; border-color:transparent; box-shadow:var(--shadow-sm); }
    .chat-conv-list { display:flex; flex-direction:column; gap:8px; }
    .chat-conv-item { display:flex; align-items:center; gap:12px; padding:12px; background:var(--color-surface); border:1px solid var(--color-border); border-radius:16px; cursor:pointer; box-shadow:var(--shadow-sm); transition:transform .12s; }
    .chat-conv-item:active { transform:scale(.99); }
    .chat-avatar { position:relative; width:46px; height:46px; border-radius:50%; background:var(--color-brand-gradient); color:#fff; display:flex; align-items:center; justify-content:center; font-weight:800; font-size:17px; flex-shrink:0; overflow:hidden; background-size:cover; background-position:center; }
    .chat-avatar img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }
    .chat-conv-info { flex:1; min-width:0; }
    .chat-conv-title { font-size:14px; font-weight:700; display:flex; align-items:center; gap:5px; }
    .chat-conv-preview.typing { color:#059669; font-weight:800; }
    .chat-conv-preview { font-size:12px; color:var(--color-text-muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:2px; }
    .chat-conv-meta { display:flex; flex-direction:column; align-items:flex-end; gap:5px; flex-shrink:0; }
    .chat-conv-time { font-size:10px; color:var(--color-text-muted); }
    .chat-badge { background:var(--color-brand-primary); color:#fff; font-size:10px; font-weight:800; min-width:19px; height:19px; border-radius:999px; display:flex; align-items:center; justify-content:center; padding:0 5px; }
    .chat-conv-menu-btn { background:transparent; border:none; cursor:pointer; font-size:16px; color:var(--color-text-muted); padding:2px 4px; line-height:1; }
    .chat-conv-menu-btn:hover { color:var(--color-text); }

    #appView.chat-active { height:100vh; height:100dvh; overflow:hidden; padding-bottom:0; }
    #mainContent.chat-active { flex:1; min-height:0; height:auto; max-height:none; overflow:hidden; padding:8px 10px 8px; display:flex; flex-direction:column; }
    .chat-room { display:flex; flex-direction:column; height:100%; min-height:0; width:100%; }
    .chat-room-header { display:flex; align-items:center; gap:6px; padding:6px 8px; background:var(--color-surface); border:1px solid var(--color-border); border-radius:14px; margin-bottom:6px; flex-shrink:0; box-shadow:var(--shadow-sm); }
    .chat-back { background:none; border:none; width:30px;height:30px;font-size:17px; cursor:pointer; color:var(--color-text); padding:0;flex-shrink:0;border-radius:50%; }
    .chat-room-title { font-size:14px; font-weight:800; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; line-height:1.25; }
    .chat-room-sub { font-size:10px; color:var(--color-success); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; line-height:1.25; }
    .chat-select-btn { background:transparent; border:1px solid var(--color-border); border-radius:50%; width:30px;height:30px;padding:0; font-family:inherit; font-size:13px; color:var(--color-text); cursor:pointer;flex-shrink:0;display:flex;align-items:center;justify-content:center; }
    .chat-select-btn.active { background:var(--color-brand-primary); color:#fff; border-color:transparent; }
    .chat-messages { flex:1; min-height:0; overflow-y:auto; padding:10px 4px; display:flex; flex-direction:column; gap:10px; -webkit-overflow-scrolling:touch; }
    .chat-msg-row { content-visibility:auto; contain-intrinsic-size:auto 64px; display:flex; flex-direction:column; align-self:flex-start; max-width:86%; position:relative; }
    .chat-msg-row.me { align-self:flex-end; align-items:flex-end; }
    .chat-sender-name { font-size:10px; color:var(--color-text-muted); margin-bottom:3px; padding:0 4px; }
    .chat-bubble { padding:10px 13px; border-radius:18px 18px 18px 4px; background:var(--color-surface); border:1px solid var(--color-border); box-shadow:var(--shadow-sm); font-size:14px; word-break:break-word; position:relative; cursor:pointer; }
    .chat-msg-row.me .chat-bubble { background:var(--color-brand-gradient); color:#fff; border:none; border-radius:18px 18px 4px 18px; }
    .chat-reply-quote { font-size:11px; padding:5px 8px; border-right:3px solid var(--color-brand-primary); background:rgba(124,58,237,.08); border-radius:6px; margin-bottom:6px; opacity:.85; }
    .chat-msg-row.me .chat-reply-quote { border-right-color:#fff; background:rgba(255,255,255,.18); }
    .chat-bubble-meta { font-size:10px; opacity:.85; text-align:left; margin-top:4px; }
    .chat-msg-row.me .chat-bubble-meta { color:#fff; opacity:1; }
    .chat-ticks { color:#fff; font-weight:900; letter-spacing:-2px; margin-inline-start:5px; text-shadow:0 1px 2px rgba(0,0,0,.25); }
    .chat-ticks.pending { opacity:.65; letter-spacing:0; }
    .chat-bubble.deleted { opacity:.65; font-style:italic; }
    .chat-media-img, .chat-media-video { max-width:230px; max-height:240px; border-radius:12px; margin-bottom:6px; display:block; }
    .chat-media-img, .sbx-gallery-item img, .tc-gallery-item img, .mem-detail-cover, .ft-cover-preview img, .sd-photo-preview img, .gd-mock img { cursor:zoom-in; }
    .chat-img-lightbox { position:fixed; inset:0; background:rgba(8,8,18,.94); z-index:900; display:flex; align-items:center; justify-content:center; padding:16px; overflow:auto; touch-action:pinch-zoom; }
    .chat-img-lightbox img { max-width:100%; max-height:92dvh; border-radius:12px; object-fit:contain; transition:transform .2s ease; }
    .chat-img-lightbox img.zoomed { transform:scale(2); cursor:zoom-out; }
    .chat-img-lightbox-close { position:fixed; top:calc(14px + env(safe-area-inset-top)); inset-inline-start:14px; z-index:901; background:rgba(255,255,255,.94); color:#1e1b4b; border:none; border-radius:12px; padding:9px 13px; font-family:inherit; font-weight:800; font-size:13px; cursor:pointer; }
    .chat-media-audio { width:220px; margin-bottom:6px; }
    .voice-note { display:flex; align-items:center; gap:8px; min-width:min(250px,68vw); direction:ltr; padding:2px 0 4px; }
    .voice-play { width:38px;height:38px;border-radius:50%;border:none;background:#7c3aed;color:#fff;font-size:15px;cursor:pointer;flex-shrink:0;display:flex;align-items:center;justify-content:center; }
    .chat-msg-row.me .voice-play { background:#fff;color:#6d28d9; }
    .voice-wave { flex:1;display:flex;align-items:center;gap:2px;height:34px;cursor:pointer;min-width:90px; }
    .voice-wave i { flex:1;min-width:2px;border-radius:99px;background:rgba(124,58,237,.28); }
    .chat-msg-row.me .voice-wave i { background:rgba(255,255,255,.38); }
    .voice-wave i.on { background:#7c3aed; }
    .chat-msg-row.me .voice-wave i.on { background:#fff; }
    .voice-time { font-size:11px;font-weight:800;min-width:34px;text-align:center;direction:ltr; }
    .voice-speed { border:1px solid rgba(124,58,237,.35);background:rgba(255,255,255,.75);color:#6d28d9;border-radius:99px;padding:2px 6px;font-size:10px;font-weight:900;cursor:pointer; }
    .chat-mic-btn.recording { background:#dc2626;color:#fff;border-color:#dc2626;animation:voicePulse 1s infinite; }
    @keyframes voicePulse { 50% { transform:scale(1.08); } }
    .voice-rec-bar { display:flex;align-items:center;gap:8px; }
    .voice-rec-dot { width:11px;height:11px;border-radius:50%;background:#dc2626;animation:voicePulse 1s infinite;flex-shrink:0; }
    .voice-rec-wave { flex:1;display:flex;align-items:center;gap:2px;height:34px;direction:ltr;overflow:hidden; }
    .voice-rec-wave i { flex:1;min-width:2px;border-radius:99px;background:#7c3aed;transition:height .08s; }
    .voice-rec-time { font-weight:900;font-size:13px;direction:ltr;min-width:42px;text-align:center; }
    .voice-rec-btn { border:none;border-radius:12px;padding:9px 11px;font-family:inherit;font-weight:900;cursor:pointer;font-size:12px; }
    .voice-rec-cancel { background:#fee2e2;color:#991b1b; }
    .voice-rec-send { background:var(--color-brand-gradient);color:#fff; }
    .chat-call-btn { width:30px;height:30px;border-radius:50%;border:1px solid var(--color-border);background:var(--color-surface-muted);cursor:pointer;font-size:13px;flex-shrink:0;display:flex;align-items:center;justify-content:center;padding:0; } .chat-head-actions{display:flex;align-items:center;gap:4px;flex-shrink:0;}
    .call-overlay { position:fixed;inset:0;z-index:1200;background:linear-gradient(160deg,#1e1b4b,#4c1d95);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center; }
    .call-avatar { width:96px;height:96px;border-radius:50%;background:rgba(255,255,255,.16);border:2px solid rgba(255,255,255,.35);display:flex;align-items:center;justify-content:center;font-size:40px;font-weight:900; }
    .call-name { font-size:24px;font-weight:900; }
    .call-status { opacity:.88;font-size:14px; }
    .call-remote-video { position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#111; }
    .call-local-video { position:absolute;top:calc(16px + env(safe-area-inset-top));inset-inline-end:16px;width:104px;height:140px;object-fit:cover;border-radius:16px;border:2px solid rgba(255,255,255,.7);z-index:2;background:#222; }
    .call-ui { position:relative;z-index:3;display:flex;flex-direction:column;align-items:center;gap:14px; }
    .call-actions { display:flex;gap:14px;align-items:center;justify-content:center;flex-wrap:wrap; }
    .call-action { width:58px;height:58px;border-radius:50%;border:none;background:rgba(255,255,255,.18);color:#fff;font-size:23px;cursor:pointer; }
    .call-action.accept { background:#16a34a; } .call-action.end { background:#dc2626; }
    .call-action.off { background:#fff;color:#4c1d95; }
    .chat-media-file { display:inline-flex; align-items:center; gap:6px; color:inherit; text-decoration:underline; font-size:12px; margin-bottom:6px; }
    .chat-reactions { display:flex; gap:4px; flex-wrap:wrap; margin-top:4px; }
    .chat-react-pill { background:var(--color-surface); border:1px solid var(--color-border); border-radius:999px; padding:2px 8px; font-size:12px; cursor:pointer; }
    .chat-msg-row.me .chat-react-pill { background:rgba(255,255,255,.9); color:#1e1b4b; }
    .chat-react-rain { position:fixed; top:0; right:0; bottom:0; left:0; pointer-events:none; z-index:700; overflow:hidden; }
    .chat-react-rain i { position:absolute; top:-48px; font-style:normal; line-height:1; opacity:0; animation:chatReactFall 2.8s ease-in forwards; will-change:transform,opacity; }
    @keyframes chatReactFall {
      0% { transform:translate3d(0,-20px,0) rotate(0deg) scale(.7); opacity:0; }
      12% { opacity:1; }
      55% { transform:translate3d(var(--sway,20px),55vh,0) rotate(200deg) scale(1.05); opacity:1; }
      100% { transform:translate3d(calc(var(--sway,20px) * -1),108vh,0) rotate(420deg) scale(.95); opacity:0; }
    }
    @media (prefers-reduced-motion: reduce) { .chat-react-rain i { animation-duration:.01s; } }

    .chat-msg-row.selecting { padding-right:34px; }
    .chat-msg-row.me.selecting { padding-right:0; padding-left:34px; }
    .chat-chk { position:absolute; top:16px; right:6px; width:24px; height:24px; border-radius:8px; border:2px solid var(--color-brand-primary); background:#fff; cursor:pointer; display:flex; align-items:center; justify-content:center; font-size:13px; font-weight:900; color:var(--color-brand-primary); z-index:3; }
    .chat-msg-row.me .chat-chk { right:auto; left:6px; }
    .chat-chk.on { background:var(--color-brand-primary); color:#fff; }
    .chat-msg-row.selected .chat-bubble { box-shadow:0 0 0 2px var(--color-brand-primary), var(--shadow-sm); }
    .chat-selection-bar { flex-shrink:0; background:var(--color-surface); border:1.5px solid var(--color-brand-primary); border-radius:14px; padding:8px 10px; margin-top:6px; display:flex; align-items:center; gap:6px; flex-wrap:wrap; box-shadow:0 -4px 18px rgba(124,58,237,.12); }
    .chat-selection-count { font-size:12px; font-weight:800; color:var(--color-brand-primary); margin-right:auto; }
    .chat-sel-btn { border:1px solid var(--color-border); background:var(--color-surface-muted); border-radius:10px; padding:7px 10px; font-family:inherit; font-size:11px; font-weight:700; cursor:pointer; color:var(--color-text); }
    .chat-sel-btn.primary { background:var(--color-brand-primary); color:#fff; border-color:transparent; }
    .chat-sel-btn.danger { background:#fee2e2; color:#991b1b; border-color:#fecaca; }
    .chat-sel-btn:disabled { opacity:.5; cursor:not-allowed; }

    .chat-composer-wrap { flex-shrink:0; background:var(--color-surface); border:1.5px solid var(--color-brand-primary); border-radius:18px; padding:8px; box-shadow:0 -4px 18px rgba(124,58,237,.12); margin-top:6px; margin-bottom:4px; }
    .chat-banner { display:flex; align-items:center; justify-content:space-between; background:var(--color-surface-muted); padding:6px 10px; border-radius:10px; font-size:12px; margin-bottom:6px; }
    .chat-banner button { background:none; border:none; cursor:pointer; font-weight:700; color:var(--color-danger); }
    .chat-composer { display:flex; align-items:flex-end; gap:6px; }
    .chat-composer textarea { flex:1; border:1.5px solid var(--color-border); background:#fff; border-radius:14px; padding:11px 12px; font-family:inherit; font-size:15px; line-height:1.45; outline:none; color:var(--color-text); min-width:0; resize:none; max-height:132px; overflow-y:auto; }
    .chat-composer textarea:focus { border-color:var(--color-brand-primary); }
    .chat-icon-btn { width:40px; height:40px; border-radius:50%; border:1px solid var(--color-border); background:var(--color-surface-muted); cursor:pointer; font-size:18px; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
    .chat-send-btn { width:42px; height:42px; border-radius:50%; border:none; background:var(--color-brand-gradient); color:#fff; cursor:pointer; font-size:17px; display:flex; align-items:center; justify-content:center; flex-shrink:0; box-shadow:var(--shadow-sm); }
    .chat-send-btn:disabled { opacity:.55; }

    .chat-overlay { position:fixed; inset:0; background:rgba(15,23,42,.45); z-index:190; display:flex; align-items:flex-end; justify-content:center; }
    .chat-sheet { background:var(--color-surface); width:100%; max-width:480px; border-radius:20px 20px 0 0; padding:16px; display:flex; flex-direction:column; gap:10px; }
    .chat-sheet h4 { font-size:14px; margin-bottom:4px; text-align:center; color:var(--color-text-muted); }
    .chat-sheet-btn { width:100%; padding:12px; border:none; border-radius:12px; background:var(--color-surface-muted); font-family:inherit; font-size:14px; font-weight:700; cursor:pointer; color:var(--color-text); text-align:center; }
    .chat-sheet-btn.danger { background:#fee2e2; color:#991b1b; }
    .chat-sheet-btn.red { background:#dc2626; color:#fff; }
    .chat-emoji-row { display:flex; justify-content:space-around; padding:6px 0; }
    .chat-emoji-choice { font-size:24px; background:none; border:none; cursor:pointer; padding:6px; }
    .chat-picker-panel { background:var(--color-surface); border:1px solid var(--color-border); border-radius:16px; padding:12px; display:flex; flex-direction:column; gap:8px; }
    .chat-user-option { display:flex; align-items:center; gap:10px; padding:8px; border-radius:12px; background:var(--color-surface-muted); cursor:pointer; }
    .chat-user-option.selected { outline:2px solid var(--color-brand-primary); }
  `;
  document.head.appendChild(style);

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function safeUrl(u) {
    const s = String(u == null ? "" : u).trim();
    if (/^drive:[A-Za-z0-9_-]{10,}$/.test(s)) return s; // وسائط خاصة في Drive، تُوقَّع عند العرض
    try {
      const parsed = new URL(s);
      return parsed.protocol === "https:" ? parsed.href : "#";
    } catch (_) {
      return "#";
    }
  }
  // عارض صور داخل الواجهة نفسها لكل الأسطح: لا تبويب ولا صفحة خارجية
  function openImageLightbox(url) {
    const src = String(url || "");
    if (!src || (safeUrl(src) === "#" && !src.startsWith("blob:"))) return;
    const old = document.querySelector(".chat-img-lightbox");
    if (old) old.remove();
    const box = document.createElement("div");
    box.className = "chat-img-lightbox";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", "عرض الصورة");
    box.innerHTML = `<button type="button" class="chat-img-lightbox-close" aria-label="إغلاق الصورة">✕ إغلاق</button><img src="${esc(src)}" alt="">`;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function close() {
      document.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = prevOverflow;
      box.remove();
    }
    function onKey(e) { if (e.key === "Escape") { e.preventDefault(); close(); } }
    box.onclick = function (e) {
      if (e.target === box || e.target.closest(".chat-img-lightbox-close")) close();
    };
    const img = box.querySelector("img");
    img.ondblclick = function (e) { e.preventDefault(); img.classList.toggle("zoomed"); };
    document.addEventListener("keydown", onKey, true);
    document.body.appendChild(box);
    box.querySelector(".chat-img-lightbox-close").focus();
  }
  window.ChatProOpenImage = openImageLightbox;
  document.addEventListener("click", function (e) {
    const img = e.target && e.target.closest ? e.target.closest(
      "img.chat-media-img, .sbx-gallery-item img, .tc-gallery-item img, img.mem-detail-cover, .ft-cover-preview img, .sd-photo-preview img, .gd-mock img, a[target='_blank'] > img"
    ) : null;
    if (!img || img.hasAttribute("data-lightbox") || img.hasAttribute("data-full")) return;
    if (img.closest(".chat-img-lightbox, .m-lightbox, .mem-lightbox, .st-lightbox, .ft-lightbox")) return;
    if (img.closest(".chat-msg-row.selecting")) return; // وضع التحديد للحذف أولاً
    e.preventDefault();
    e.stopPropagation();
    openImageLightbox(img.getAttribute("data-chat-image") || img.currentSrc || img.src);
  }, true);

  function fmtTime(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    const now = new Date();
    const t = d.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
    if (d.toDateString() === now.toDateString()) return t;
    return d.toLocaleDateString("ar-EG", { month: "short", day: "numeric" }) + " " + t;
  }
  function isRecent(iso, seconds) {
    if (!iso) return false;
    return (Date.now() - new Date(iso).getTime()) < seconds * 1000;
  }

  let ctxRef = null;
  let rootRef = null;
  let profilesMap = {};
  let conversations = [];
  let currentConvId = null;
  let pendingConvId = null;
  let messages = [];
  const MSG_PAGE = 40;
  let hasOlderMessages = false, loadingOlder = false;
  let activeChannel = null;
  let replyTo = null;
  let editingMsg = null;
  let typingTimer = null;
  let lastTypingSent = 0;
  let selectionMode = false;
  let selectedMsgs = new Set();
  let refreshTimer = null;
  let refreshInFlight = false;
  let refreshQueued = false;
  let markReadTimer = null;
  let tempSeq = 0;
  let pollTimer = null;
  let memberReadAt = {}; // user_id -> last_read_at للمحادثة الحالية
  let resubTimer = null;
  let allMsgMeta = {}; // id -> sender_id لكل رسائل المحادثة (للتحديد الكامل لا المحمّلة فقط)
  let allMetaLoaded = false;
  let listSyncTimer = null, listTab = "all", listSearch = "", listSig = "";
  let domAppendQueue = [], domFlushScheduled = false, notifyPingTimer = null;
  const sendChains = {}; // conversation_id -> Promise (إرسال متسلسل يحفظ الترتيب في الكلام السريع)
  function newMsgId(){ try{ return crypto.randomUUID(); }catch(_){ return "tmp-"+Date.now()+"-"+(++tempSeq); } }
  let lastNotifyPingAt = 0;
  // إشعار البوت فوري مع أول رسالة (لا انتظار 10 ثوانٍ)؛ الخادم يمنع تكراره 20 ثانية،
  // فنكتفي بطلب واحد في النافذة نفسها حتى لا نثقل الإرسال السريع.
  function pingNotifySoon(){
    const now = Date.now();
    if (now - lastNotifyPingAt < 20000) return;
    lastNotifyPingAt = now;
    if (window.NotifyPro) window.NotifyPro.ping("message");
  }

  function isAdminUser() {
    return !!(ctxRef && ctxRef.state && ctxRef.state.profile && ctxRef.state.profile.role === "admin");
  }
  function currentUserId() {
    return ctxRef && ctxRef.state && ctxRef.state.user ? ctxRef.state.user.id : null;
  }
  function stopListSync() { if (listSyncTimer) { clearInterval(listSyncTimer); listSyncTimer = null; } }
  function cleanupChatUI() {
    if (typeof cancelVoiceRecording === 'function') cancelVoiceRecording(true);
    stopPolling();
    stopListSync();
    unsubscribeChannel();
    selectionMode = false;
    selectedMsgs.clear();
    const main = document.getElementById("mainContent");
    const app = document.querySelector(".app-wrap") || document.getElementById("appView");
    if (main) main.classList.remove("chat-active");
    if (app) app.classList.remove("chat-active");
  }
  function fitChatHeight() {}

  function chatListCacheKey(){ return "chatpro_chatlist_" + (currentUserId() || "anon"); }
  function readChatListCache(){
    try { const v = JSON.parse(localStorage.getItem(chatListCacheKey()) || "null");
      if (v && Array.isArray(v.conversations)) { conversations = v.conversations;
        if (v.profiles) profilesMap = v.profiles; return true; } } catch (_) {}
    return false;
  }
  function writeChatListCache(){
    try { localStorage.setItem(chatListCacheKey(), JSON.stringify(
      { conversations: conversations, profiles: profilesMap })); } catch (_) {}
  }
  async function loadProfiles() {
    try {
      const { data, error } = await withTimeout(ctxRef.sb.rpc("get_accessible_profiles"), 6000);
      if (error) {
        const me = ctxRef.state.profile;
        if (me) profilesMap[me.id] = me;
        return;
      }
      const next = {};
      (data || []).forEach(function (p) { next[p.id] = p; });
      if (Object.keys(next).length) profilesMap = next;
    } catch (_) {
      const me = ctxRef.state.profile;
      if (me && !profilesMap[me.id]) profilesMap[me.id] = me;
    }
  }

  // محادثة يتيمة: مباشرة بلا طرف آخر وبلا أي رسالة (بقايا حساب محذوف غالباً)
  function isOrphanConv(conv) {
    return !!(conv && conv.type === "direct" && !getOtherUser(conv) && !conv.last_message);
  }
  const orphanCleanupTried = new Set();
  async function cleanupOrphanConvs(list) {
    // تنظيف صامت للمدير فقط، مرة واحدة لكل محادثة في الجلسة، وبتحقق من الحذف فعلياً
    if (!isAdminUser()) return;
    for (const conv of list) {
      const id = conv.conversation_id || conv.id;
      if (!id || orphanCleanupTried.has(id)) continue;
      orphanCleanupTried.add(id);
      try {
        const { data, error } = await ctxRef.sb.from("conversations").delete().eq("id", id).select("id");
        if (!error && data && data.length) console.info("[ChatPro] orphan conversation cleaned:", id);
      } catch (_) {}
    }
  }
  async function loadConversations() {
    let data, error;
    try { ({ data, error } = await withTimeout(ctxRef.sb.rpc("get_my_conversations"), 6000)); }
    catch (e) { error = e; }
    if (error) {
      // مسار احتياطي: أبقِ آخر قائمة معروفة بدل فراغ/تعليق، وحدّث لاحقاً بصمت
      if (!conversations.length) ctxRef.toast("خطأ في جلب المحادثات: " + (error.message || error));
      return;
    }
    conversations = data || [];
    writeChatListCache();
    const orphans = conversations.filter(isOrphanConv);
    if (orphans.length) cleanupOrphanConvs(orphans);
  }

  function getOtherUser(conv) {
    if (!conv || conv.type !== "direct") return null;
    if (conv.other_user && conv.other_user.id) return conv.other_user;
    return null;
  }
  function convTitle(conv) {
    if (conv.type === "group") return conv.title || "مجموعة";
    const o = getOtherUser(conv);
    return (o && o.display_name) || (conv.last_message ? "محادثة خاصة" : "محادثة فارغة — بدون طرف آخر");
  }
  function convInitial(conv) {
    const t = convTitle(conv).trim();
    return t ? t[0].toUpperCase() : "💬";
  }
  function renderAvatarHtml(conv) {
    const o = getOtherUser(conv);
    const img = (u) => `${esc(convInitial(conv))}<img src="${esc(safeUrl(u))}" alt="">`;
    if (o && o.avatar_url) return img(o.avatar_url);
    if (conv.avatar_url) return img(conv.avatar_url);
    return esc(convInitial(conv));
  }
  function unsubscribeChannel() {
    if (activeChannel && ctxRef && ctxRef.sb) {
      ctxRef.sb.removeChannel(activeChannel);
      activeChannel = null;
    }
  }
  // «جاري الكتابة…» كواتساب: قناة ثابتة لكل محادثة تعمل في القائمة وداخل المحادثة
  const typingChannels = {}; // convId -> channel
  const typingState = {}; // convId -> {user_id,name,timer}
  function typingLabel(convId) {
    const t = typingState[convId]; if (!t) return null;
    const conv = conversations.find(function (c) { return c.conversation_id === convId; });
    if (conv && conv.type === "group" && t.name) return t.name + " يكتب…";
    return "جاري الكتابة…";
  }
  function paintTyping(convId) {
    const label = typingLabel(convId);
    document.querySelectorAll('[data-conv-preview="' + convId + '"]').forEach(function (el) {
      if (label) { el.textContent = label; el.classList.add("typing"); }
      else {
        el.classList.remove("typing");
        const conv = conversations.find(function (c) { return c.conversation_id === convId; });
        el.textContent = conv && conv.last_message ? (conv.last_message.body || "📎 مرفق") : "ابدأ المحادثة...";
      }
    });
    if (currentConvId === convId) updateRoomSub();
  }
  function setTyping(convId, payload) {
    if (!payload || payload.user_id === currentUserId()) return;
    const prev = typingState[convId];
    if (prev) clearTimeout(prev.timer);
    typingState[convId] = { user_id: payload.user_id, name: payload.name || "",
      timer: setTimeout(function () { delete typingState[convId]; paintTyping(convId); }, 3500) };
    paintTyping(convId);
  }
  function clearTyping(convId, userId) {
    const t = typingState[convId];
    if (!t || (userId && t.user_id !== userId)) return;
    clearTimeout(t.timer); delete typingState[convId]; paintTyping(convId);
  }
  function ensureTypingChannel(convId) {
    if (!convId || !ctxRef || !ctxRef.sb || typingChannels[convId]) return typingChannels[convId];
    const ch = ctxRef.sb.channel("chat_typing_" + convId, { config: { broadcast: { self: false } } });
    ch.on("broadcast", { event: "typing" }, function (p) { setTyping(convId, p && p.payload); });
    ch.on("broadcast", { event: "typing_stop" }, function (p) { clearTyping(convId, p && p.payload && p.payload.user_id); });
    // قراءة فورية: المستلم يبثّ لحظة قراءته فتتحول ✓✓ عند المرسل بلا انتظار قاعدة البيانات،
    // وتبقى last_read_at في القاعدة هي المرجع عند الفتح/الاستطلاع.
    ch.on("broadcast", { event: "read" }, function (p) {
      const d = p && p.payload;
      if (!d || !d.user_id || d.user_id === currentUserId() || currentConvId !== convId) return;
      if (!memberReadAt[d.user_id] || String(d.at) > String(memberReadAt[d.user_id])) {
        memberReadAt[d.user_id] = d.at; updateTicksDom();
      }
    });
    ch.subscribe();
    typingChannels[convId] = ch;
    const keys = Object.keys(typingChannels);
    if (keys.length > 8) keys.filter(function(k){ return k !== convId && k !== currentConvId; })
      .slice(0, keys.length - 8).forEach(function(k){
        try { ctxRef.sb.removeChannel(typingChannels[k]); } catch (_) {} delete typingChannels[k]; });
    return ch;
  }
  function sendTyping(convId, stop) {
    const ch = ensureTypingChannel(convId); if (!ch) return;
    const me = ctxRef.state.profile || {};
    try { ch.send({ type: "broadcast", event: stop ? "typing_stop" : "typing",
      payload: { user_id: currentUserId(), name: me.display_name || "" } }); } catch (_) {}
  }
  let lastTouchAt = 0;
  async function touchLastSeen() {
    if (!ctxRef || !ctxRef.state.user) return;
    var _now = Date.now();
    if (_now - lastTouchAt < (window.ChatProNet && ChatProNet.slow() ? 120000 : 60000)) return;
    lastTouchAt = _now;
    try {
      await ctxRef.sb.from("profiles").update({ last_seen_at: new Date().toISOString() }).eq("id", ctxRef.state.user.id);
    } catch (_) {}
  }


  /* ================= تصدير المحادثة قبل الحذف ================= */
  async function fetchAllMessages(convId){
    const all=[]; let from=0; const PAGE=1000;
    for(;;){
      const {data,error}=await ctxRef.sb.from("messages").select("*, message_reactions(*), media(*)")
        .eq("conversation_id",convId).order("created_at",{ascending:true}).range(from,from+PAGE-1);
      if(error) throw error;
      all.push.apply(all,data||[]);
      if(!data||data.length<PAGE) break;
      from+=PAGE;
    }
    return all;
  }
  function buildExportHtml(conv,msgs){
    const byId={}; msgs.forEach(function(m){byId[m.id]=m;});
    const title=conv?convTitle(conv):"محادثة";
    const senders={};
    msgs.forEach(function(m){ const n=(profilesMap[m.sender_id]&&profilesMap[m.sender_id].display_name)||(m.sender_id===currentUserId()?"أنت":"مستخدم"); senders[n]=1; });
    function linkify(t){ return esc(t).replace(/(https:\/\/[^\s<]+)/g,'<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>'); }
    let lastDay="",lastSender="",rows="";
    msgs.forEach(function(m){
      const d=new Date(m.created_at);
      const dayKey=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
      const day=d.toLocaleDateString("ar-EG",{weekday:"long",year:"numeric",month:"long",day:"numeric"});
      if(dayKey!==lastDay){ lastDay=dayKey; lastSender=""; rows+='<div class="day"><span>'+esc(day)+' • '+esc(dayKey)+'</span></div>'; }
      const sender=(profilesMap[m.sender_id]&&profilesMap[m.sender_id].display_name)||(m.sender_id===currentUserId()?"أنت":"مستخدم");
      const mine=m.sender_id===currentUserId();
      const grouped=(m.sender_id===lastSender); lastSender=m.sender_id;
      let media="";
      (m.media||[]).forEach(function(md){
        const u=safeUrl(md.url); if(!u||u==="#") return;
        const open='<a class="open" href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">فتح الوسائط ↗</a>';
        if(md.resource_type==="image") media+='<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer"><img src="'+esc(u)+'" alt="'+esc(md.original_filename||"صورة")+'" loading="lazy"></a>'+open;
        else if((md.mime||"").indexOf("audio/")===0) media+='<audio controls preload="metadata" src="'+esc(u)+'"></audio>'+open;
        else if(md.resource_type==="video") media+='<video controls playsinline preload="metadata" src="'+esc(u)+'"></video>'+open;
        else media+='<a class="file" href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">📄 '+esc(md.original_filename||"ملف مرفق")+' ↗</a>';
      });
      const reply=m.reply_to_id&&byId[m.reply_to_id]?'<div class="reply">↩ '+esc(String(byId[m.reply_to_id].body||"📎 مرفق").slice(0,120))+'</div>':"";
      const reacts=(m.message_reactions||[]).map(function(r){return r.emoji;}).join(" ");
      const meta='<span class="meta">'+esc(d.toLocaleTimeString("ar-EG",{hour:"2-digit",minute:"2-digit"}))+(m.edited_at?" • معدّل":"")+(reacts?" • "+esc(reacts):"")+'</span>';
      const body=m.deleted_at?'<span class="body deleted">🚫 تم حذف هذه الرسالة</span>':(m.body?'<span class="body">'+linkify(m.body)+'</span>':"");
      rows+='<div class="row '+(mine?"me":"other")+(grouped?" grouped":" first")+'"><div class="bubble">'
        +(grouped?"":'<div class="who">'+esc(sender)+'</div>')
        +reply+media+body+meta+'</div></div>';
    });
    if(!msgs.length) rows='<div class="empty">لا توجد رسائل في هذه المحادثة بعد.</div>';
    const exportedAt=new Date();
    const range=msgs.length?("من "+new Date(msgs[0].created_at).toLocaleDateString("ar-EG")+" إلى "+new Date(msgs[msgs.length-1].created_at).toLocaleDateString("ar-EG")):"—";
    const css=''
      +'@page{size:A4 portrait;margin:9mm}'
      +'*{box-sizing:border-box}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}'
      +'body{font-family:system-ui,"Segoe UI",Tahoma,Arial,sans-serif;background:#e9e4f7;background-image:radial-gradient(#d9cffb 1px,transparent 1px);background-size:22px 22px;color:#241b3a;margin:0;padding:16px 10px 28px;font-size:13px}'
      +'.wrap{max-width:840px;margin:0 auto;background:#fbfaff;border:1.5px solid #c9b8f5;outline:1px solid #e6defc;outline-offset:3px;border-radius:16px;padding:14px 16px 10px;box-shadow:0 8px 30px rgba(91,33,182,.16)}'
      +'header{display:flex;align-items:center;justify-content:space-between;gap:12px;background:linear-gradient(135deg,#7c3aed,#5b21b6);color:#fff;border-radius:12px;padding:10px 14px;margin-bottom:6px}'
      +'h1{margin:0;font-size:17px;line-height:1.45}.brand{font-size:11px;opacity:.9;margin-top:2px}'
      +'.stats{display:flex;flex-wrap:wrap;gap:5px;justify-content:flex-end}.chip{background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.35);border-radius:999px;padding:2px 9px;font-size:11px;white-space:nowrap}'
      +'.day{display:flex;align-items:center;gap:10px;text-align:center;margin:12px 0 7px;break-after:avoid}.day:before,.day:after{content:"";flex:1;border-top:1px solid #ddd0fb}.day span{background:#ede7ff;color:#5b21b6;border:1px solid #d6c8ff;border-radius:999px;padding:2px 12px;font-size:11.5px;font-weight:800}'
      +'.row{display:flex;margin:2px 0;break-inside:avoid}.row.first{margin-top:7px}.row.other{justify-content:flex-start}.row.me{justify-content:flex-end}'
      +'.bubble{background:#fff;border:1px solid #e7e0fb;border-radius:13px 13px 13px 4px;padding:4px 9px 5px;max-width:min(70%,520px);box-shadow:0 1px 3px rgba(60,30,120,.08);overflow-wrap:anywhere}'
      +'.row.grouped.other .bubble{border-radius:13px}.row.grouped.me .bubble{border-radius:13px}'
      +'.row.me .bubble{background:linear-gradient(135deg,#8b5cf6,#6d28d9);color:#fff;border-color:#6d28d9;border-radius:13px 13px 4px 13px}'
      +'.who{font-size:10.5px;font-weight:800;color:#7c3aed;line-height:1.5}.row.me .who{color:#e9e2ff}'
      +'.body{white-space:pre-wrap;word-break:break-word;line-height:1.55;font-size:13px}.body a{color:#6d28d9;word-break:break-all}.row.me .body a{color:#fff;text-decoration:underline}.deleted{opacity:.75;font-style:italic}'
      +'.meta{display:inline-block;font-size:9.5px;opacity:.75;margin-inline-start:8px;white-space:nowrap;vertical-align:baseline}'
      +'.reply{background:rgba(124,58,237,.10);border-inline-start:3px solid #7c3aed;border-radius:7px;padding:2px 7px;font-size:11px;margin:2px 0 3px;line-height:1.5}.row.me .reply{background:rgba(255,255,255,.18);border-inline-start-color:#fff}'
      +'img,video{max-width:min(320px,100%);max-height:240px;border-radius:10px;display:block;margin:3px 0}audio{width:min(280px,100%);display:block;margin:3px 0}'
      +'.open,.file{display:inline-block;font-size:11px;font-weight:700;margin:1px 0 2px;color:#6d28d9}.row.me .open,.row.me .file{color:#fff}'
      +'.empty{text-align:center;color:#7c7396;padding:28px 10px}footer{text-align:center;color:#958bab;font-size:10.5px;margin-top:14px;border-top:1px solid #e9e2fb;padding-top:7px}'
      +'@media(max-width:560px){body{padding:8px 5px 18px}.wrap{padding:10px 9px 8px;border-radius:12px}.bubble{max-width:84%}h1{font-size:15px}header{flex-direction:column;align-items:flex-start}.stats{justify-content:flex-start}}'
      +'@media print{body{background:#fff;padding:0;font-size:10.5px}.wrap{max-width:none;border:1.2px solid #b9a3ef;outline-offset:2px;border-radius:8px;padding:9px 11px 6px;box-shadow:none}'
      +'header{padding:7px 11px;border-radius:8px}h1{font-size:14px}.chip{font-size:9.5px;padding:1px 7px}'
      +'.day{margin:9px 0 5px}.day span{font-size:10px;padding:1px 10px}.row{margin:1.5px 0}.row.first{margin-top:5px}'
      +'.bubble{padding:2.5px 8px 3px;max-width:72%;box-shadow:none}.body{font-size:10.5px;line-height:1.45}.who{font-size:9.5px}.meta{font-size:8.5px}'
      +'img,video{max-height:52mm;max-width:72mm}.reply{font-size:9.5px}footer{margin-top:9px}}';
    return '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
      +'<title>محادثة '+esc(title)+' — ChatPro</title><style>'+css+'</style></head><body><div class="wrap">'
      +'<header><div><h1>💬 محادثة '+esc(title)+'</h1><div class="brand">ChatPro — Our World Together 💜</div></div>'
      +'<div class="stats"><span class="chip">'+msgs.length+' رسالة</span><span class="chip">'+esc(Object.keys(senders).join("، ")||"—")+'</span>'
      +'<span class="chip">'+esc(range)+'</span><span class="chip">التصدير: '+esc(exportedAt.toLocaleDateString("ar-EG"))+'</span></div></header>'
      +rows+'<footer>نسخة مصدّرة من ChatPro — الوسائط والروابط تفتح من مصدرها الأصلي</footer></div></body></html>';
  }
  async function exportConversation(convId,mode){
    const conv=conversations.find(function(c){return c.conversation_id===convId||c.id===convId;});
    ctxRef.toast("جارٍ تجهيز ملف المحادثة…");
    const msgs=await fetchAllMessages(convId);
    const html=buildExportHtml(conv,msgs);
    const stamp=new Date().toISOString().slice(0,10);
    const cleanTitle=String(conv?convTitle(conv):"محادثة").replace(/[\\/:*?"<>|]/g,"-").replace(/\s+/g,"-").replace(/^-+|-+$/g,"")||"محادثة";
    const name="محادثة-"+cleanTitle+"-"+stamp+".html";
    const blob=new Blob([html],{type:"text/html;charset=utf-8"});
    if(mode==="drive"){
      const file=new File([blob],name,{type:"text/html"});
      if(navigator.canShare&&navigator.canShare({files:[file]})){
        await navigator.share({files:[file],title:name,text:"اختر Google Drive لحفظ نسخة المحادثة"});
        ctxRef.toast("اختر Google Drive من قائمة المشاركة لحفظ النسخة ☁️");
        return msgs.length;
      }
      ctxRef.toast("المشاركة المباشرة غير متاحة هنا — نزّلت الملف، ارفعه إلى Google Drive من تطبيق Drive");
    }
    if(mode==="pdf"){
      const url=URL.createObjectURL(blob); const w=window.open(url,"_blank");
      if(w){ w.onload=function(){ setTimeout(function(){ w.print(); },600); }; ctxRef.toast("اختر «حفظ كـ PDF» من نافذة الطباعة 🖨️"); return msgs.length; }
      ctxRef.toast("حُجب فتح النافذة — نزّلت الملف بدلاً من ذلك");
    }
    const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
    ctxRef.toast("تم تصدير المحادثة: "+msgs.length+" رسالة ✅");
    return msgs.length;
  }

  /* ================= حذف المحادثة ================= */
  async function deleteConversation(convId, forAll) {
    if (forAll) {
      if (confirm("قبل الحذف: هل تريد تصدير نسخة منظمة من المحادثة أولاً؟ (موافق = تصدير، إلغاء = متابعة دون تصدير)")) {
        try { await exportConversation(convId,"download"); } catch(e){ ctxRef.toast("تعذّر التصدير: "+(e.message||e)); return; }
      }
      if (!confirm("حذف المحادثة نهائياً من قاعدة البيانات (للجميع)؟ سيتم حذف كل الرسائل ولا يمكن التراجع.")) return;
      const { data, error } = await ctxRef.sb.from("conversations").delete().eq("id", convId).select("id");
      if (error) { ctxRef.toast("خطأ: " + error.message); return; }
      if (!data || !data.length) { ctxRef.toast("⚠️ لم تُحذف المحادثة فعلياً — الصلاحيات منعت الحذف. أخبر المدير."); return; }
      ctxRef.toast("تم حذف المحادثة للجميع ✅");
    } else {
      if (!confirm("إخفاء هذه المحادثة عنك فقط؟")) return;
      const { error } = await ctxRef.sb.from("conversation_members")
        .update({ is_hidden: true })
        .eq("conversation_id", convId).eq("user_id", currentUserId());
      if (error) { ctxRef.toast("خطأ: " + error.message); return; }
      ctxRef.toast("تم إخفاء المحادثة عنك ✅");
    }
    await loadConversations();
    renderListView("all", "", false, false);
  }

  /* حذف المحادثة ومستخدمها نهائياً — للمدير فقط، بتأكيد قوي وخيار تصدير أولاً.
     الترتيب مقصود: المحادثة أولاً (حتى لا تبقى يتيمة)، ثم حساب المستخدم عبر
     دالة الخادم admin_delete_user نفسها المستخدمة في لوحة إدارة المستخدمين. */
  async function deleteConversationAndUser(conv) {
    if (!isAdminUser()) { ctxRef.toast("⛔ هذا الخيار للمدير فقط"); return; }
    const other = getOtherUser(conv);
    if (!other || !other.id) { ctxRef.toast("لا يوجد مستخدم آخر في هذه المحادثة"); return; }
    if (other.id === currentUserId()) { ctxRef.toast("⛔ لا يمكنك حذف حسابك بهذا الخيار"); return; }
    const otherProfile = profilesMap[other.id] || other;
    if (otherProfile.role === "admin") { ctxRef.toast("⛔ لا يمكن حذف حساب مدير آخر من هنا"); return; }
    const convId = conv.conversation_id || conv.id;
    const name = other.display_name || convTitle(conv);
    if (confirm("قبل الحذف النهائي: هل تريد تصدير نسخة منظمة من محادثة «" + name + "» أولاً؟\n(موافق = تصدير ثم متابعة، إلغاء = متابعة دون تصدير)")) {
      try { await exportConversation(convId, "download"); }
      catch (e) { ctxRef.toast("تعذّر التصدير، أُلغي الحذف: " + (e.message || e)); return; }
    }
    const typed = prompt("⚠️ حذف نهائي لا يمكن التراجع عنه:\n• محادثة «" + name + "» وكل رسائلها\n• حساب المستخدم «" + name + "» نفسه\n\nللتأكيد اكتب اسم المستخدم تماماً كما هو:\n" + name);
    if (typed === null) return;
    if (typed.trim() !== String(name).trim()) { ctxRef.toast("الاسم غير مطابق — أُلغي الحذف ✅"); return; }
    if (!confirm("تأكيد أخير: حذف محادثة وحساب «" + name + "» نهائياً الآن؟")) return;
    const del = await ctxRef.sb.from("conversations").delete().eq("id", convId).select("id");
    if (del.error) { ctxRef.toast("خطأ في حذف المحادثة: " + del.error.message); return; }
    if (!del.data || !del.data.length) { ctxRef.toast("⚠️ لم تُحذف المحادثة فعلياً (صلاحيات) — لم يُحذف المستخدم."); return; }
    const r = await ctxRef.sb.rpc("admin_delete_user", { p_user_id: other.id });
    if (r.error) {
      ctxRef.toast("حُذفت المحادثة ✅ لكن تعذّر حذف حساب «" + name + "»: " + r.error.message + " — احذفه من إدارة المستخدمين.");
    } else {
      ctxRef.toast("تم حذف محادثة وحساب «" + name + "» نهائياً ✅");
    }
    await loadProfiles();
    await loadConversations();
    renderListView("all", "", false, false);
  }

  function openConvMenu(conv) {
    const overlay = document.createElement("div");
    overlay.className = "chat-overlay";
    const uid = currentUserId();
    const isCreator = conv.created_by === uid;
    const showAll = isAdminUser() || isCreator;
    const orphan = isOrphanConv(conv);
    const otherUser = getOtherUser(conv);
    const canDelUser = isAdminUser() && conv.type === "direct" && otherUser && otherUser.id !== uid &&
      ((profilesMap[otherUser.id] || otherUser).role !== "admin");

    overlay.innerHTML = `
      <div class="chat-sheet">
        <h4>${esc(convTitle(conv))}</h4>
        <button class="chat-sheet-btn" id="cmExport">📤 تصدير المحادثة (ملف منظم)</button>
        <button class="chat-sheet-btn" id="cmDrive">☁️ حفظ نسخة في Google Drive</button>
        <button class="chat-sheet-btn" id="cmPdf">🖨️ تصدير PDF</button>
        <button class="chat-sheet-btn danger" id="cmHide">🙈 حذف لدي (إخفاء فقط)</button>
        ${showAll ? `<button class="chat-sheet-btn red" id="cmDelAll">🗑️ حذف للجميع (نهائي)</button>` : ""}
        ${orphan && !showAll ? `<button class="chat-sheet-btn red" id="cmDelOrphan">🗑️ حذف هذه المحادثة الفارغة نهائياً</button>` : ""}
        ${canDelUser ? `<button class="chat-sheet-btn red" id="cmDelUser" style="background:#7f1d1d;">☠️ حذف المحادثة والمستخدم نهائياً (مدير فقط)</button>` : ""}
        <button class="chat-sheet-btn" id="cmCancel">إلغاء</button>
      </div>
    `;
    const convId = conv.conversation_id || conv.id;
    [["#cmExport","download"],["#cmDrive","drive"],["#cmPdf","pdf"]].forEach(function(pair){
      overlay.querySelector(pair[0]).onclick = async function(){ overlay.remove(); try{ await exportConversation(convId,pair[1]); }catch(e){ if(e&&e.name!=="AbortError") ctxRef.toast("تعذّر التصدير: "+(e.message||e)); } };
    });
    overlay.onclick = function (e) { if (e.target === overlay) overlay.remove(); };
    overlay.querySelector("#cmCancel").onclick = function () { overlay.remove(); };
    overlay.querySelector("#cmHide").onclick = async function () {
      overlay.remove();
      await deleteConversation(convId, false);
    };
    const allBtn = overlay.querySelector("#cmDelAll");
    if (allBtn) allBtn.onclick = async function () {
      overlay.remove();
      await deleteConversation(convId, true);
    };
    const orphanBtn = overlay.querySelector("#cmDelOrphan");
    if (orphanBtn) orphanBtn.onclick = async function () {
      overlay.remove();
      await deleteConversation(convId, true);
    };
    const delUserBtn = overlay.querySelector("#cmDelUser");
    if (delUserBtn) delUserBtn.onclick = async function () {
      overlay.remove();
      await deleteConversationAndUser(conv);
    };
    document.body.appendChild(overlay);
  }

  /* ================= قائمة المحادثات ================= */
  function renderListView(filterTab, searchQuery, showDirectPicker, showGroupPicker) {
    listTab = filterTab || "all"; listSearch = searchQuery || "";
    cleanupChatUI();
    currentConvId = null;
    window.__chatOpenConvId = null;
    messages = [];
    replyTo = null;
    editingMsg = null;

    const admin = isAdminUser();
    const tab = filterTab || "all";
    const q = (searchQuery || "").trim().toLowerCase();

    let list = conversations.slice();
    if (tab === "direct") list = list.filter(function (c) { return c.type === "direct"; });
    if (tab === "group") list = list.filter(function (c) { return c.type === "group"; });
    if (q) {
      list = list.filter(function (c) {
        const title = convTitle(c).toLowerCase();
        const lm = (c.last_message && c.last_message.body) ? String(c.last_message.body).toLowerCase() : "";
        return title.includes(q) || lm.includes(q);
      });
    }

    rootRef.innerHTML = `
      <div class="chat-wrap">
        ${admin ? `
          <div class="chat-top-actions">
            <button class="btn-primary" id="btnNewDirect">+ محادثة جديدة</button>
            <button class="btn-secondary" id="btnNewGroup">+ مجموعة</button>
          </div>
        ` : `
          <div class="panel" style="padding:12px;">
            <p style="font-size:12px;color:var(--color-text-muted);margin:0;">
              محادثتك مع يحيى جاهزة هنا، راسله مباشرة 💬
            </p>
          </div>
        `}
        <div class="chat-search-box">
          <input id="chatSearchInput" type="text" placeholder="إبحث في المحادثات..." value="${esc(searchQuery || "")}">
          <span class="s-icon">🔍</span>
        </div>
        <div class="chat-tabs">
          <button class="chat-tab ${tab === "all" ? "active" : ""}" data-tab="all">الجميع</button>
          <button class="chat-tab ${tab === "direct" ? "active" : ""}" data-tab="direct">مباشرة</button>
          <button class="chat-tab ${tab === "group" ? "active" : ""}" data-tab="group">المجموعات</button>
        </div>
        <div id="chatPickerArea"></div>
        <div class="chat-conv-list" id="chatConvList"></div>
      </div>
    `;

    conversations.slice(0, 60).forEach(function (c) { ensureTypingChannel(c.conversation_id); ensureCallChannel(c.conversation_id); });
    const pickerArea = rootRef.querySelector("#chatPickerArea");
    const convList = rootRef.querySelector("#chatConvList");
    const otherUsers = Object.values(profilesMap).filter(function (u) { return u.id !== currentUserId(); });

    if (admin && showDirectPicker) {
      pickerArea.innerHTML = `
        <div class="chat-picker-panel">
          <strong style="font-size:13px;">اختر مستخدماً لبدء محادثة:</strong>
          ${otherUsers.length ? otherUsers.map(function (u) {
            return `<div class="chat-user-option" data-direct-user="${esc(u.id)}">
              <div class="chat-avatar" style="width:36px;height:36px;font-size:14px;">${esc((u.display_name || "U")[0].toUpperCase())}</div>
              <div style="flex:1;font-size:13px;font-weight:700;">${esc(u.display_name || "مستخدم")}</div>
            </div>`;
          }).join("") : `<p style="font-size:12px;color:var(--color-text-muted);">لا يوجد مستخدمون آخرون بعد.</p>`}
          <button class="btn-secondary" id="cancelPicker">إلغاء</button>
        </div>
      `;
      pickerArea.querySelector("#cancelPicker").onclick = function () { renderListView(tab, searchQuery, false, false); };
      pickerArea.querySelectorAll("[data-direct-user]").forEach(function (el) {
        el.onclick = async function () {
          const otherId = el.getAttribute("data-direct-user");
          const { data, error } = await ctxRef.sb.rpc("create_or_get_direct_conversation", { p_other_user: otherId });
          if (error) { ctxRef.toast("خطأ: " + error.message); return; }
          await loadConversations();
          openConversation(data);
        };
      });
    }

    if (admin && showGroupPicker) {
      pickerArea.innerHTML = `
        <div class="chat-picker-panel">
          <strong style="font-size:13px;">إنشاء مجموعة جديدة:</strong>
          <input class="input" id="newGroupTitle" placeholder="اسم المجموعة">
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${otherUsers.length ? otherUsers.map(function (u) {
              return `<label class="chat-user-option" style="cursor:pointer;">
                <input type="checkbox" value="${esc(u.id)}" class="grp-member-chk">
                <span style="font-size:13px;font-weight:700;">${esc(u.display_name || "مستخدم")}</span>
              </label>`;
            }).join("") : `<p style="font-size:12px;color:var(--color-text-muted);">أضف مستخدمين أولاً.</p>`}
          </div>
          <div style="display:flex;gap:8px;">
            <button class="btn-primary" id="confirmNewGroup">إنشاء</button>
            <button class="btn-secondary" id="cancelGroup">إلغاء</button>
          </div>
        </div>
      `;
      pickerArea.querySelector("#cancelGroup").onclick = function () { renderListView(tab, searchQuery, false, false); };
      pickerArea.querySelector("#confirmNewGroup").onclick = async function () {
        const title = pickerArea.querySelector("#newGroupTitle").value.trim();
        if (!title) { ctxRef.toast("اكتب اسم المجموعة"); return; }
        const ids = Array.from(pickerArea.querySelectorAll(".grp-member-chk:checked")).map(function (c) { return c.value; });
        const { data, error } = await ctxRef.sb.rpc("create_group_conversation", { p_title: title, p_member_ids: ids });
        if (error) { ctxRef.toast("خطأ: " + error.message); return; }
        await loadConversations();
        openConversation(data);
      };
    }

    if (!list.length) {
      convList.innerHTML = `<div class="panel" style="text-align:center;"><p style="font-size:13px;color:var(--color-text-muted);">لا توجد محادثات بعد.</p></div>`;
    } else {
      list.forEach(function (conv) {
        const o = getOtherUser(conv);
        const online = o && isRecent(o.last_seen_at, 90);
        let preview = "ابدأ المحادثة...";
        if (conv.last_message) preview = conv.last_message.body ? conv.last_message.body : "📎 مرفق";
        const orphanConv = isOrphanConv(conv);
        if (orphanConv) preview = "فارغة وبدون طرف آخر — احذفها من 🗑️";

        const item = document.createElement("div");
        item.className = "chat-conv-item";
        item.innerHTML = `
          <div class="chat-avatar">${renderAvatarHtml(conv)}</div>
          <div class="chat-conv-info">
            <div class="chat-conv-title">${esc(convTitle(conv))}${conv.is_pinned ? " 📌" : ""}${online ? ' <span style="width:8px;height:8px;background:#10b981;border-radius:50%;display:inline-block;"></span>' : ""}</div>
            <div class="chat-conv-preview${typingLabel(conv.conversation_id) ? " typing" : ""}" data-conv-preview="${esc(conv.conversation_id)}">${esc(typingLabel(conv.conversation_id) || preview)}</div>
          </div>
          <div class="chat-conv-meta">
            <span class="chat-conv-time">${conv.last_message ? fmtTime(conv.last_message.created_at) : ""}</span>
            ${conv.unread_count > 0 ? `<span class="chat-badge">${conv.unread_count}</span>` : ""}
            ${orphanConv ? `<button class="chat-conv-menu-btn" data-orphan-del="${esc(conv.conversation_id)}" title="حذف المحادثة الفارغة نهائياً" style="color:#dc2626;">🗑️</button>` : ""}
            <button class="chat-conv-menu-btn" data-conv-menu="${esc(conv.conversation_id)}" title="خيارات">⋮</button>
          </div>
        `;
        item.onclick = function (e) {
          if (e.target && e.target.closest && e.target.closest(".chat-conv-menu-btn")) return;
          if (orphanConv) { openConvMenu(conv); return; }
          openConversation(conv.conversation_id);
        };
        convList.appendChild(item);
      });

      convList.querySelectorAll("[data-orphan-del]").forEach(function (btn) {
        btn.onclick = async function (e) {
          e.stopPropagation();
          const id = btn.getAttribute("data-orphan-del");
          if (!confirm("حذف هذه المحادثة الفارغة (بدون طرف آخر وبدون رسائل) نهائياً؟")) return;
          const { data, error } = await ctxRef.sb.from("conversations").delete().eq("id", id).select("id");
          if (error) { ctxRef.toast("خطأ: " + error.message); return; }
          if (!data || !data.length) { ctxRef.toast("⚠️ لم تُحذف فعلياً — الصلاحيات منعت الحذف."); return; }
          ctxRef.toast("تم حذف المحادثة الفارغة ✅");
          await loadConversations();
          renderListView(tab, searchQuery, false, false);
        };
      });
      convList.querySelectorAll("[data-conv-menu]").forEach(function (btn) {
        btn.onclick = function (e) {
          e.stopPropagation();
          const id = btn.getAttribute("data-conv-menu");
          const conv = conversations.find(function (c) { return c.conversation_id === id; });
          if (conv) openConvMenu(conv);
        };
      });
    }

    if (admin) {
      const btnNewDirect = rootRef.querySelector("#btnNewDirect");
      const btnNewGroup = rootRef.querySelector("#btnNewGroup");
      if (btnNewDirect) btnNewDirect.onclick = function () { renderListView(tab, searchQuery, true, false); };
      if (btnNewGroup) btnNewGroup.onclick = function () { renderListView(tab, searchQuery, false, true); };
    }

    rootRef.querySelectorAll(".chat-tab").forEach(function (b) {
      b.onclick = function () { renderListView(b.getAttribute("data-tab"), searchQuery, false, false); };
    });

    const searchInput = rootRef.querySelector("#chatSearchInput");
    searchInput.oninput = function () {
      clearTimeout(searchInput._t);
      searchInput._t = setTimeout(function () {
        renderListView(tab, searchInput.value, false, false);
      }, 250);
    };
    // مزامنة قائمة المحادثات لحظياً دون خروج ورجوع
    listSig = JSON.stringify(conversations.map(function (c) { return [c.conversation_id, c.unread_count || 0, c.last_message && c.last_message.id, c.last_message && c.last_message.created_at]; }));
    stopListSync();
    listSyncTimer = setInterval(async function () {
      if (currentConvId || document.hidden || !rootRef || !rootRef.querySelector("#chatSearchInput")) return;
      if (document.activeElement === rootRef.querySelector("#chatSearchInput")) return;
      await loadConversations();
      const sig = JSON.stringify(conversations.map(function (c) { return [c.conversation_id, c.unread_count || 0, c.last_message && c.last_message.id, c.last_message && c.last_message.created_at]; }));
      if (sig !== listSig && !currentConvId) renderListView(listTab, listSearch, false, false);
    }, 15000);
  }

  /* ================= الرسائل ================= */
  // نسخة محفوظة لآخر رسائل كل محادثة: تظهر فوراً عند الفتح ثم تُحدَّث من الشبكة
  function msgCacheKey(convId){ return "chatpro_msgs_" + convId; }
  function readMsgCache(convId){
    try { const v = JSON.parse(localStorage.getItem(msgCacheKey(convId)) || "null");
      return Array.isArray(v) && v.length ? v : null; } catch (_) { return null; }
  }
  function writeMsgCache(convId, list){
    try {
      const slim = list.filter(function(m){return !m._pending && !m._failed;}).slice(-MSG_PAGE)
        .map(function(m){ return {id:m.id,conversation_id:m.conversation_id,sender_id:m.sender_id,body:m.body,
          reply_to_id:m.reply_to_id,created_at:m.created_at,edited_at:m.edited_at,deleted_at:m.deleted_at,
          message_reactions:m.message_reactions||[],media:m.media||[]}; });
      if (slim.length) localStorage.setItem(msgCacheKey(convId), JSON.stringify(slim));
    } catch (_) {}
  }
  function withTimeout(promise, ms){
    return Promise.race([promise, new Promise(function(_, rej){
      setTimeout(function(){ rej(new Error("timeout")); }, ms); })]);
  }
  async function loadMessages(convId, beforeIso, keepOlderState) {
    let lastErr = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        let q = ctxRef.sb.from("messages").select("*, message_reactions(*), media(*)")
          .eq("conversation_id", convId).order("created_at", { ascending: false }).limit(MSG_PAGE);
        if (beforeIso) q = q.lt("created_at", beforeIso);
        const { data, error } = await withTimeout(q, attempt ? 9000 : 6000);
        if (error) throw error;
        if (!keepOlderState) hasOlderMessages = (data || []).length >= MSG_PAGE;
        const list = (data || []).slice().reverse();
        if (!beforeIso) writeMsgCache(convId, list);
        return list;
      } catch (e) {
        lastErr = e;
        if (attempt === 0) await new Promise(function(r){ setTimeout(r, 600); });
      }
    }
    console.warn("loadMessages failed", lastErr && lastErr.message);
    return null;
  }
  async function fetchAllMessageMeta(convId) {
    const meta = {}; let from = 0; const PAGE = 1000;
    for (;;) {
      const { data, error } = await ctxRef.sb.from("messages").select("id,sender_id")
        .eq("conversation_id", convId).order("created_at", { ascending: true }).range(from, from + PAGE - 1);
      if (error) throw error;
      (data || []).forEach(function (r) { meta[r.id] = r.sender_id; });
      if (!data || data.length < PAGE) break;
      from += PAGE;
    }
    return meta;
  }
  async function loadOlderMessages(box) {
    if (!hasOlderMessages || loadingOlder || !currentConvId || !messages.length) return;
    const oldest = messages.find(function(m){ return !m._pending && m.created_at; });
    if (!oldest) return;
    loadingOlder = true;
    const convId = currentConvId;
    const prevH = box.scrollHeight, prevTop = box.scrollTop;
    const older = await loadMessages(convId, oldest.created_at);
    loadingOlder = false;
    if (!older || convId !== currentConvId || !older.length) return;
    const known = {}; messages.forEach(function(m){ known[m.id]=true; });
    const fresh = older.filter(function(m){ return !known[m.id]; });
    if (!fresh.length) { hasOlderMessages=false; return; }
    messages = fresh.concat(messages);
    const frag = document.createDocumentFragment();
    fresh.forEach(function(m){ frag.appendChild(buildMessageRow(m)); });
    box.insertBefore(frag, box.firstChild);
    box.scrollTop = prevTop + (box.scrollHeight - prevH);
  }

  function findReplyTarget(msg) {
    if (!msg.reply_to_id) return null;
    return messages.find(function (m) { return m.id === msg.reply_to_id; }) || null;
  }

  function renderMessagesInto(container) {
    const nearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 160;
    const prevScroll = container.scrollTop;
    const hadContent = container.children.length > 0;
    container.innerHTML = "";
    if (!messages.length) {
      container.innerHTML = `<p style="text-align:center;font-size:12px;color:var(--color-text-muted);padding:20px;">لا توجد رسائل بعد. أرسل أول رسالة 💗</p>`;
      return;
    }

    const frag = document.createDocumentFragment();
    messages.forEach(function (msg) { frag.appendChild(buildMessageRow(msg)); });
    container.appendChild(frag);
    if (!hadContent || nearBottom) container.scrollTop = container.scrollHeight;
    else container.scrollTop = prevScroll;
  }


  function msgReadByOthers(msg) {
    if (!msg || msg._pending || !msg.created_at) return false;
    const uid = currentUserId();
    const others = Object.keys(memberReadAt).filter(function (id) { return id !== uid; });
    if (!others.length) return false;
    const t = new Date(msg.created_at).getTime();
    return others.every(function (id) { const r = memberReadAt[id]; return r && new Date(r).getTime() >= t; });
  }
  function updateTicksDom() {
    const box = msgBoxEl(); if (!box) return;
    const byId = {}; messages.forEach(function (m) { byId[m.id] = m; });
    box.querySelectorAll("[data-msg-row] .chat-ticks").forEach(function (el) {
      const row = el.closest("[data-msg-row]"); const msg = row && byId[row.dataset.msgRow];
      if (!msg || msg.sender_id !== currentUserId()) return;
      const read = msgReadByOthers(msg);
      const txt = read ? "✓✓" : "✓";
      if (el.textContent !== txt) el.textContent = txt;
      el.title = msg._pending ? "جارٍ الإرسال" : (read ? "قرأها المستلم" : "أُرسلت");
      el.classList.toggle("pending", !!msg._pending);
    });
  }
  async function loadMemberReads(convId) {
    try {
      const { data, error } = await ctxRef.sb.from("conversation_members")
        .select("user_id,last_read_at").eq("conversation_id", convId);
      if (error || !data || currentConvId !== convId) return;
      const next = {};
      data.forEach(function (m) { next[m.user_id] = m.last_read_at; });
      if (JSON.stringify(next) === JSON.stringify(memberReadAt)) return;
      memberReadAt = next;
      updateTicksDom();
    } catch (_) {}
  }
  function buildMessageRow(msg) {
      const uid = currentUserId();
      const isMe = msg.sender_id === uid;
      const isSelected = selectedMsgs.has(msg.id);
      const row = document.createElement("div");
      row.className = "chat-msg-row " + (isMe ? "me" : "") + (selectionMode ? " selecting" : "") + (isSelected ? " selected" : "");

      const sender = profilesMap[msg.sender_id];
      const senderName = (sender && sender.display_name) || (isMe ? "أنت" : "مستخدم");

      let inner = "";
      if (msg.deleted_at) {
        inner = `<div class="chat-bubble deleted">🚫 تم حذف هذه الرسالة</div>`;
      } else {
        let replyHtml = "";
        const target = findReplyTarget(msg);
        if (target) {
          const tTxt = target.deleted_at ? "رسالة محذوفة" : (target.body || "📎 مرفق");
          replyHtml = `<div class="chat-reply-quote">↩ ${esc(String(tTxt).slice(0, 80))}</div>`;
        }
        let mediaHtml = "";
        if (Array.isArray(msg.media) && msg.media.length) {
          msg.media.forEach(function (m) {
            if (m.resource_type === "image") {
              mediaHtml += `<img loading="lazy" decoding="async" src="${esc(safeUrl(m.url))}" data-chat-image="${esc(safeUrl(m.url))}" class="chat-media-img" alt="" role="button" aria-label="افتح الصورة">`;
            } else if (m.resource_type === "video") {
              const isAudio = (m.mime || "").startsWith("audio/") || /\.(mp3|wav|m4a|webm|ogg)$/i.test(m.url);
              if (isAudio) mediaHtml += voiceNoteHtml(m, msg);
              else mediaHtml += `<video preload="metadata" src="${esc(safeUrl(m.url))}" controls playsinline webkit-playsinline class="chat-media-video"></video>`;
            } else {
              mediaHtml += `<a href="${esc(safeUrl(m.url))}" target="_blank" rel="noopener" class="chat-media-file">📄 ${esc(m.original_filename || "ملف")}</a>`;
            }
          });
        }
        const bodyHtml = (msg.body && msg.body !== "🎤 رسالة صوتية") ? `<div>${esc(msg.body)}</div>` : "";
        const editedMark = (msg.edited_at ? " • معدّل" : "") + (msg._pending ? " • جارٍ الإرسال…" : "") + (msg._failed ? " • ⚠️ لم تُرسل — اضغط لإعادة المحاولة" : "");
        const isRead = isMe && msgReadByOthers(msg);
        const ticksHtml = isMe ? `<span class="chat-ticks${msg._pending ? " pending" : ""}" title="${msg._pending ? "جارٍ الإرسال" : (isRead ? "قرأها المستلم" : "أُرسلت")}">${isRead ? "✓✓" : "✓"}</span>` : "";
        inner = `<div class="chat-bubble" data-msg-id="${esc(msg.id)}">${replyHtml}${mediaHtml}${bodyHtml}<div class="chat-bubble-meta">${fmtTime(msg.created_at)}${editedMark}${ticksHtml}</div></div>`;
      }

      const reactions = Array.isArray(msg.message_reactions) ? msg.message_reactions : [];
      const grouped = {};
      reactions.forEach(function (r) { grouped[r.emoji] = (grouped[r.emoji] || 0) + 1; });
      const rKeys = Object.keys(grouped);
      let reactionsHtml = "";
      if (rKeys.length) {
        reactionsHtml = `<div class="chat-reactions">${rKeys.map(function (em) {
          return `<button class="chat-react-pill" data-react-msg="${esc(msg.id)}" data-emoji="${esc(em)}">${esc(em)} ${grouped[em]}</button>`;
        }).join("")}</div>`;
      }

      row.innerHTML = `
        ${selectionMode ? `<button class="chat-chk ${isSelected ? "on" : ""}" data-chk="${esc(msg.id)}">${isSelected ? "✓" : ""}</button>` : ""}
        ${!isMe ? `<div class="chat-sender-name">${esc(senderName)}</div>` : ""}
        ${inner}
        ${reactionsHtml}
      `;

      const bubble = row.querySelector(".chat-bubble");
      if (bubble) {
        bubble.onclick = function () {
          if (selectionMode) { toggleMsgSelection(msg.id); return; }
          if (msg._failed) { msg._failed=false; msg._pending=true; replaceMessageRow(msg); if (msg._voiceBlob) sendVoiceTemp(msg); else enqueueTextSend(msg); return; }
          openMessageSheet(msg);
        };
      }
      row.querySelectorAll(".voice-note").forEach(function (el) { bindVoiceNote(el); });
      const chk = row.querySelector("[data-chk]");
      if (chk) chk.onclick = function (e) { e.stopPropagation(); toggleMsgSelection(msg.id); };

      row.querySelectorAll(".chat-react-pill").forEach(function (btn) {
        btn.onclick = async function (e) {
          e.stopPropagation();
          if (selectionMode) return;
          await toggleReaction(msg, btn.getAttribute("data-emoji"));
        };
      });

      row.dataset.msgRow = msg.id;
      return row;
  }
  function msgBoxEl(){ return rootRef && rootRef.querySelector("#chatMessagesBox"); }
  function flushDomAppends(){
    domFlushScheduled=false;
    const box=msgBoxEl(); if(!box||!domAppendQueue.length){domAppendQueue=[];return;}
    const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 220;
    const mine = domAppendQueue.some(function(m){return m.sender_id===currentUserId();});
    const frag=document.createDocumentFragment();
    domAppendQueue.forEach(function(m){ if(!box.querySelector('[data-msg-row="'+CSS.escape(String(m.id))+'"]')) frag.appendChild(buildMessageRow(m)); });
    domAppendQueue=[];
    const empty=box.querySelector("p"); if(empty&&frag.children.length) empty.remove();
    box.appendChild(frag);
    if(nearBottom||mine) box.scrollTop=box.scrollHeight;
  }
  function appendMessageRow(msg){
    if(!msgBoxEl()) return;
    if(domAppendQueue.some(function(m){return m.id===msg.id;})) return;
    domAppendQueue.push(msg);
    if(!domFlushScheduled){ domFlushScheduled=true; requestAnimationFrame(flushDomAppends);
      setTimeout(function(){ if(domFlushScheduled) flushDomAppends(); }, 350); }
  }
  function replaceMessageRow(msg, oldId){
    flushDomAppends();
    const box = msgBoxEl(); if(!box) return;
    const old = box.querySelector('[data-msg-row="' + CSS.escape(String(oldId||msg.id)) + '"]');
    if (old) old.replaceWith(buildMessageRow(msg)); else appendMessageRow(msg);
  }
  function removeMessageRow(id){
    domAppendQueue=domAppendQueue.filter(function(m){return m.id!==id;});
    const box = msgBoxEl(); if(!box) return;
    const old = box.querySelector('[data-msg-row="' + CSS.escape(String(id)) + '"]');
    if (old) old.remove();
  }
  // تأكيد رسالة مؤقتة في موضعها نفسه — لا حذف وإلحاق بآخر المحادثة (كان يبدّل الترتيب ويعلّق عند التتابع)
  function confirmPendingInPlace(tempId, saved){
    const ti=messages.findIndex(function(m){return m.id===tempId;});
    if(ti<0){ if(!messages.some(function(m){return m.id===saved.id;})){ const nm=Object.assign({},saved,{message_reactions:[],media:saved.media||[]}); messages.push(nm); appendMessageRow(nm);} return; }
    const dup=messages.findIndex(function(m,i){return i!==ti&&m.id===saved.id;});
    if(dup>=0){ messages.splice(ti,1); removeMessageRow(tempId); return; }
    messages[ti]=Object.assign({},saved,{message_reactions:messages[ti].message_reactions||[],media:saved.media||messages[ti].media||[]});
    // تحديث خفيف في الموضع: لا إعادة بناء للفقاعة عند كل تأكيد في التتابع
    flushDomAppends();
    const box=msgBoxEl(); const row=box&&box.querySelector('[data-msg-row="'+CSS.escape(String(tempId))+'"]');
    if(row){ row.dataset.msgRow=messages[ti].id; const meta=row.querySelector(".chat-bubble-meta");
      if(meta){ const read=msgReadByOthers(messages[ti]);
        meta.innerHTML=esc(fmtTime(messages[ti].created_at))+(messages[ti].edited_at?" • معدّل":"")+
          '<span class="chat-ticks" title="'+(read?"قرأها المستلم":"أُرسلت")+'">'+(read?"✓✓":"✓")+"</span>"; }
      const bubble=row.querySelector(".chat-bubble"); if(bubble) bubble.dataset.msgId=messages[ti].id;
    } else replaceMessageRow(messages[ti], tempId);
  }

  function toggleMsgSelection(id) {
    if (selectedMsgs.has(id)) selectedMsgs.delete(id);
    else selectedMsgs.add(id);
    updateSelectionBar();
    const box = msgBoxEl();
    const row = box && box.querySelector('[data-msg-row="' + CSS.escape(String(id)) + '"]');
    if (row) { row.classList.toggle("selected", selectedMsgs.has(id)); const c=row.querySelector("[data-chk]"); if(c){c.classList.toggle("on",selectedMsgs.has(id)); c.textContent=selectedMsgs.has(id)?"✓":"";} }
  }

  function updateSelectionBar() {
    const bar = rootRef.querySelector("#chatSelectionBar");
    if (!bar) return;
    const cnt = selectedMsgs.size;
    bar.querySelector("#selCount").textContent = cnt + " محدد";
    const hideBtn = bar.querySelector("#selHideBtn");
    const delBtn = bar.querySelector("#selDelBtn");
    if (hideBtn) hideBtn.disabled = cnt === 0;
    if (delBtn) delBtn.disabled = cnt === 0;
  }

  function enterSelectionMode() {
    selectionMode = true;
    selectedMsgs.clear();
    const box = rootRef.querySelector("#chatMessagesBox");
    if (box) renderMessagesInto(box);
    showSelectionBar();
    const selBtn = rootRef.querySelector("#chatSelectBtn");
    if (selBtn) { selBtn.textContent = "✕ إلغاء"; selBtn.classList.add("active"); }
    const composer = rootRef.querySelector("#chatComposerWrap");
    if (composer) composer.style.display = "none";
  }

  function exitSelectionMode() {
    selectionMode = false;
    selectedMsgs.clear();
    const box = rootRef.querySelector("#chatMessagesBox");
    if (box) renderMessagesInto(box);
    hideSelectionBar();
    const selBtn = rootRef.querySelector("#chatSelectBtn");
    if (selBtn) { selBtn.textContent = "☑️ تحديد"; selBtn.classList.remove("active"); }
    const composer = rootRef.querySelector("#chatComposerWrap");
    if (composer) composer.style.display = "block";
  }

  function showSelectionBar() {
    let bar = rootRef.querySelector("#chatSelectionBar");
    if (bar) return;
    const wrap = rootRef.querySelector(".chat-room");
    if (!wrap) return;
    bar = document.createElement("div");
    bar.id = "chatSelectionBar";
    bar.className = "chat-selection-bar";
    bar.innerHTML = `
      <span class="chat-selection-count" id="selCount">0 محدد</span>
      <button class="chat-sel-btn" id="selAllBtn">تحديد الكل</button>
      <button class="chat-sel-btn" id="selExportBtn">📤 تصدير قبل الحذف</button>
      <button class="chat-sel-btn danger" id="selHideBtn" disabled>🙈 حذف لدي</button>
      <button class="chat-sel-btn primary" id="selDelBtn" disabled>🗑️ حذف للجميع</button>
    `;
    wrap.appendChild(bar);
    bar.querySelector("#selAllBtn").onclick = async function () {
      const btn = bar.querySelector("#selAllBtn");
      try {
        if (!allMetaLoaded) {
          btn.disabled = true; btn.textContent = "جارٍ تحديد الكل…";
          allMsgMeta = await fetchAllMessageMeta(currentConvId); allMetaLoaded = true;
        }
        const allIds = Object.keys(allMsgMeta);
        if (selectedMsgs.size >= allIds.length && allIds.length) selectedMsgs.clear();
        else allIds.forEach(function (id) { selectedMsgs.add(id); });
      } catch (e) { ctxRef.toast("خطأ في تحديد الكل: " + (e.message || e)); }
      btn.disabled = false; btn.textContent = "تحديد الكل";
      updateSelectionBar();
      const box = rootRef.querySelector("#chatMessagesBox");
      if (box) box.querySelectorAll("[data-msg-row]").forEach(function (row) {
        const id = row.getAttribute("data-msg-row"); const on = selectedMsgs.has(id);
        row.classList.toggle("selected", on);
        const c = row.querySelector("[data-chk]"); if (c) { c.classList.toggle("on", on); c.textContent = on ? "✓" : ""; }
      });
    };
    bar.querySelector("#selExportBtn").onclick = async function () {
      try { await exportConversation(currentConvId, "download"); } catch(e){ ctxRef.toast("تعذّر التصدير: "+(e.message||e)); }
    };
    bar.querySelector("#selHideBtn").onclick = async function () {
      if (!selectedMsgs.size) return;
      if (!confirm(`إخفاء ${selectedMsgs.size} رسالة عنك فقط؟`)) return;
      const ids = Array.from(selectedMsgs); const uid = currentUserId(); let done = 0;
      for (let i = 0; i < ids.length; i += 200) {
        const chunk = ids.slice(i, i + 200);
        const rows = chunk.map(function (id) { return { message_id: id, user_id: uid }; });
        const { error } = await ctxRef.sb.from("message_hides").insert(rows);
        if (error && /duplicate|23505/.test(error.message || "")) {
          for (const r of rows) await ctxRef.sb.from("message_hides").insert(r); // تجاهل المكرر صفاً صفاً
        } else if (error) { ctxRef.toast("خطأ: " + error.message); break; }
        done += chunk.length;
      }
      if (window.ChatProOffline) ChatProOffline.dropMessages(ids);
      ctxRef.toast("تم حذف " + done + " رسالة عنك ✅");
      messages = messages.filter(function (m) { return ids.indexOf(m.id) === -1; });
      ids.forEach(function (id) { delete allMsgMeta[id]; });
      exitSelectionMode(); refreshMessages();
    };
    bar.querySelector("#selDelBtn").onclick = async function () {
      if (!selectedMsgs.size) return;
      const uid = currentUserId(); const admin = isAdminUser();
      try { if (!allMetaLoaded) { allMsgMeta = await fetchAllMessageMeta(currentConvId); allMetaLoaded = true; } } catch (_) {}
      const ids = Array.from(selectedMsgs).filter(function (id) {
        const sender = allMsgMeta[id] || (messages.find(function (m) { return m.id === id; }) || {}).sender_id;
        return admin || sender === uid;
      });
      const skipped = selectedMsgs.size - ids.length;
      if (!ids.length) { ctxRef.toast("لا يمكنك حذف رسائل الآخرين للجميع"); return; }
      if (!confirm(`حذف ${ids.length} رسالة نهائياً من قاعدة البيانات للجميع؟`)) return;
      let done = 0;
      for (let i = 0; i < ids.length; i += 100) {
        const chunk = ids.slice(i, i + 100);
        const { error } = await ctxRef.sb.from("messages").delete().in("id", chunk);
        if (error) { ctxRef.toast("خطأ: " + error.message); break; }
        done += chunk.length;
      }
      if (window.ChatProOffline) ChatProOffline.dropMessages(ids);
      ctxRef.toast("تم حذف " + done + " رسالة للجميع ✅" + (skipped ? " (بقيت " + skipped + " من رسائل الآخرين)" : ""));
      messages = messages.filter(function (m) { return ids.indexOf(m.id) === -1; });
      ids.forEach(function (id) { delete allMsgMeta[id]; });
      exitSelectionMode(); refreshMessages();
    };
    updateSelectionBar();
  }

  function hideSelectionBar() {
    const bar = rootRef.querySelector("#chatSelectionBar");
    if (bar) bar.remove();
  }

  /* ================= Message actions ================= */
  async function deleteMessageForMe(msg) {
    const uid = currentUserId();
    const { error } = await ctxRef.sb.from("message_hides").insert({ message_id: msg.id, user_id: uid });
    if (error && !error.message.includes("duplicate")) {
      ctxRef.toast("خطأ: " + error.message);
      return;
    }
    ctxRef.toast("تم حذف الرسالة عنك ✅");
    messages = messages.filter(function (m) { return m.id !== msg.id; });
    renderFromMemory();
  }
  async function deleteMessageForAll(msg) {
    const uid = currentUserId();
    const admin = isAdminUser();
    if (!admin && msg.sender_id !== uid) {
      ctxRef.toast("لا يمكنك حذف رسالة الآخرين للجميع");
      return;
    }
    if (!confirm("حذف هذه الرسالة نهائياً من قاعدة البيانات للجميع؟")) return;
    const { error } = await ctxRef.sb.from("messages").delete().eq("id", msg.id);
    if (error) { ctxRef.toast("خطأ: " + error.message); return; }
    ctxRef.toast("تم حذف الرسالة للجميع ✅");
    messages = messages.filter(function (m) { return m.id !== msg.id; });
    renderFromMemory();
  }

  function openMessageSheet(msg) {
    if (msg.deleted_at) return;
    const overlay = document.createElement("div");
    overlay.className = "chat-overlay";
    const isMe = msg.sender_id === currentUserId();
    const admin = isAdminUser();
    const canAll = isMe || admin;

    overlay.innerHTML = `
      <div class="chat-sheet">
        <h4>خيارات الرسالة</h4>
        <div class="chat-emoji-row">
          ${["❤️","😂","😮","👍","🥺"].map(function (em) { return `<button class="chat-emoji-choice" data-em="${em}">${em}</button>`; }).join("")}
        </div>
        <button class="chat-sheet-btn" id="sheetReply">↩ رد</button>
        ${isMe ? `<button class="chat-sheet-btn" id="sheetEdit">✏️ تعديل</button>` : ""}
        <button class="chat-sheet-btn danger" id="sheetHide">🙈 حذف لدي (يخفي عنك فقط)</button>
        ${canAll ? `<button class="chat-sheet-btn red" id="sheetDeleteAll">🗑️ حذف للجميع (نهائي)</button>` : ""}
        <button class="chat-sheet-btn" id="sheetClose">إلغاء</button>
      </div>
    `;
    overlay.onclick = function (e) { if (e.target === overlay) overlay.remove(); };
    overlay.querySelector("#sheetClose").onclick = function () { overlay.remove(); };
    overlay.querySelectorAll(".chat-emoji-choice").forEach(function (btn) {
      btn.onclick = async function () {
        const em = btn.getAttribute("data-em");
        overlay.remove();
        await toggleReaction(msg, em);
      };
    });
    overlay.querySelector("#sheetReply").onclick = function () {
      replyTo = msg; editingMsg = null; overlay.remove();
      renderComposerBanner();
      const inp = rootRef.querySelector("#chatTextInput"); if (inp) inp.focus();
    };
    const editBtn = overlay.querySelector("#sheetEdit");
    if (editBtn) editBtn.onclick = function () {
      editingMsg = msg; replyTo = null; overlay.remove();
      renderComposerBanner();
      const inp = rootRef.querySelector("#chatTextInput");
      if (inp) { inp.value = msg.body || ""; inp.focus(); }
    };
    overlay.querySelector("#sheetHide").onclick = async function () {
      overlay.remove();
      await deleteMessageForMe(msg);
    };
    const delAllBtn = overlay.querySelector("#sheetDeleteAll");
    if (delAllBtn) delAllBtn.onclick = async function () {
      overlay.remove();
      await deleteMessageForAll(msg);
    };
    document.body.appendChild(overlay);
  }

  function celebrateReaction(emoji) {
    if (emoji !== "❤️" && emoji !== "😂") return;
    const old = document.querySelector(".chat-react-rain");
    if (old) old.remove();
    const box = document.createElement("div");
    box.className = "chat-react-rain";
    box.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 14; i++) {
      const p = document.createElement("i");
      p.textContent = emoji;
      p.style.left = (Math.random() * 96) + "%";
      p.style.fontSize = (14 + Math.random() * 12) + "px";
      p.style.animationDelay = (Math.random() * 0.35) + "s";
      p.style.animationDuration = (1.6 + Math.random() * 0.6) + "s";
      p.style.setProperty("--sway", ((Math.random() * 40) - 20) + "px");
      box.appendChild(p);
    }
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, 2600);
  }

  async function toggleReaction(msg, emoji) {
    const uid = currentUserId();
    const mine = (msg.message_reactions || []).find(function (r) { return r.user_id === uid && r.emoji === emoji; });
    msg.message_reactions = Array.isArray(msg.message_reactions) ? msg.message_reactions : [];
    if (mine) {
      msg.message_reactions = msg.message_reactions.filter(function (r) { return !(r.user_id === uid && r.emoji === emoji); });
      replaceMessageRow(msg);
      await ctxRef.sb.from("message_reactions").delete().eq("message_id", msg.id).eq("user_id", uid).eq("emoji", emoji);
    } else {
      celebrateReaction(emoji);
      msg.message_reactions.push({ message_id: msg.id, user_id: uid, emoji: emoji });
      replaceMessageRow(msg);
      await ctxRef.sb.from("message_reactions").insert({ message_id: msg.id, user_id: uid, emoji: emoji });
    }
  }

  function renderComposerBanner() {
    const banner = rootRef.querySelector("#chatComposerBanner");
    if (!banner) return;
    if (editingMsg) {
      banner.innerHTML = `<span>✏️ تعديل الرسالة</span><button id="cancelBanner">إلغاء</button>`;
      banner.style.display = "flex";
      banner.querySelector("#cancelBanner").onclick = function () {
        editingMsg = null;
        const inp = rootRef.querySelector("#chatTextInput"); if (inp) { inp.value = ""; inp.style.height = "auto"; }
        renderComposerBanner();
      };
      return;
    }
    if (replyTo) {
      const txt = replyTo.body ? replyTo.body.slice(0, 60) : "📎 مرفق";
      banner.innerHTML = `<span>↩ رد على: ${esc(txt)}</span><button id="cancelBanner">إلغاء</button>`;
      banner.style.display = "flex";
      banner.querySelector("#cancelBanner").onclick = function () { replyTo = null; renderComposerBanner(); };
      return;
    }
    banner.style.display = "none";
    banner.innerHTML = "";
  }

  let lastMarkReadAt = 0, markReadPending = false;
  function doMarkRead(convId) {
    lastMarkReadAt = Date.now(); markReadPending = false;
    // بثّ فوري للمرسل + حفظ في القاعدة بالتوازي
    try {
      const ch = ensureTypingChannel(convId);
      if (ch) ch.send({ type: "broadcast", event: "read",
        payload: { user_id: currentUserId(), at: new Date().toISOString() } });
    } catch (_) {}
    ctxRef.sb.rpc("mark_conversation_read", { p_conversation_id: convId }).then(function () {}, function () {});
  }
  function scheduleMarkRead() {
    if (!currentConvId || document.hidden) return;
    const convId = currentConvId;
    const since = Date.now() - lastMarkReadAt;
    if (since >= 800) { doMarkRead(convId); return; } // أول قراءة فورية بلا تأخير
    if (markReadPending) return; // رسائل متلاحقة: تحديث واحد لاحق يكفي
    markReadPending = true;
    clearTimeout(markReadTimer);
    markReadTimer = setTimeout(function () {
      if (currentConvId === convId && !document.hidden) doMarkRead(convId);
      else markReadPending = false;
    }, 800 - since);
  }
  function renderFromMemory() {
    const box = rootRef && rootRef.querySelector("#chatMessagesBox");
    if (box) renderMessagesInto(box);
  }
  async function refreshMessages() {
    if (!currentConvId) return;
    if (refreshInFlight) { refreshQueued = true; return; }
    refreshInFlight = true;
    try {
      const convId = currentConvId;
      const fresh = await loadMessages(convId, null, messages.length > MSG_PAGE);
      if (!fresh || convId !== currentConvId) return;
      const freshIds = {}; fresh.forEach(function(m){ freshIds[m.id]=true; });
      // رسالة مؤقتة وصلت نسختها المؤكدة في الجلب: لا نُبقي الاثنتين (كان يكرّر ويفرض إعادة رسم كاملة)
      const freshPool = fresh.slice();
      const pending = messages.filter(function (m) {
        if(!m._pending && !m._failed) return false;
        if(freshIds[m.id]) return false;
        const ci=freshPool.findIndex(function(f){ return f.sender_id===m.sender_id && (f.body||null)===(m.body||null) && (f.reply_to_id||null)===(m.reply_to_id||null); });
        if(ci>=0){ freshPool.splice(ci,1); return false; }
        return true;
      });
      const olderKept = messages.filter(function(m){ return !m._pending && !m._failed && !freshIds[m.id] && fresh.length && m.created_at < fresh[0].created_at; });
      const merged = olderKept.concat(fresh, pending).sort(function(a,b){ return String(a.created_at).localeCompare(String(b.created_at)); });
      const sig1 = function(m){ return m.id+"|"+(m.edited_at||"")+"|"+(m.deleted_at||"")+"|"+((m.message_reactions||[]).length)+"|"+((m.media||[]).length)+"|"+(m._pending?1:0)+"|"+(m.body||""); };
      const oldList = messages, oldById={}; oldList.forEach(function(m){oldById[m.id]=m;});
      const mergedIds={}; merged.forEach(function(m){mergedIds[m.id]=true;});
      messages = merged;
      writeMsgCache(convId, merged);
      const sameOrder = merged.length===oldList.length && merged.every(function(m,i){return oldList[i].id===m.id;});
      const appendedOnly = merged.length>oldList.length && oldList.every(function(m,i){return merged[i]&&merged[i].id===m.id;});
      const removedOnly = merged.length<oldList.length && merged.every(function(m,i){return oldById[m.id];}) && merged.every(function(m){return true;});
      if (sameOrder) { merged.forEach(function(m){ if(sig1(m)!==sig1(oldById[m.id])) replaceMessageRow(m); }); }
      else if (appendedOnly) { merged.slice(oldList.length).forEach(appendMessageRow); }
      else if (removedOnly && merged.every(function(m,i){return oldList.indexOf(oldById[m.id])>=i;})) {
        oldList.forEach(function(m){ if(!mergedIds[m.id]) removeMessageRow(m.id); });
        merged.forEach(function(m){ if(sig1(m)!==sig1(oldById[m.id])) replaceMessageRow(m); });
      }
      else renderFromMemory();
    } finally {
      refreshInFlight = false;
      if (refreshQueued) { refreshQueued = false; refreshMessages(); }
    }
  }
  function scheduleRefresh() {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(refreshMessages, window.ChatProNet && ChatProNet.slow() ? 1500 : 350);
  }
  // مزامنة تزايدية: نطبّق حدث Realtime نفسه دون إعادة تحميل كل الرسائل
  function applyRealtimeMessage(payload) {
    if (!payload) return;
    const type = payload.eventType;
    if (type === "INSERT" && payload.new) {
      const row = payload.new;
      if (window.ChatProOffline) ChatProOffline.dropMessages([row.id]); // وصلت فعلاً: لا تبقَ معلّقة
      allMsgMeta[row.id] = row.sender_id;
      const exist = messages.find(function (m) { return m.id === row.id; });
      if (exist) { if(exist._pending) confirmPendingInPlace(row.id, row); return; }
      // رسالتي المؤقتة: أكّدها في موضعها نفسه دون نقلها لآخر المحادثة
      const ti = messages.findIndex(function (m) {
        return m._pending && m.sender_id === row.sender_id && (m.body || null) === (row.body || null) && (m.reply_to_id||null)===(row.reply_to_id||null);
      });
      if (ti >= 0) confirmPendingInPlace(messages[ti].id, row);
      else { const nm=Object.assign({}, row, { message_reactions: [], media: [] });
        let idx=messages.findIndex(function(m){return String(m.created_at)>String(nm.created_at);});
        if(idx<0){ messages.push(nm); appendMessageRow(nm); }
        else { const nextId=messages[idx].id; messages.splice(idx,0,nm); flushDomAppends(); const box=msgBoxEl(); const nextEl=box&&box.querySelector('[data-msg-row="'+CSS.escape(String(nextId))+'"]'); if(nextEl) nextEl.before(buildMessageRow(nm)); else appendMessageRow(nm); }
      }
      if (row.sender_id !== currentUserId()) scheduleMarkRead();
      // إن كانت فيها مرفقات، حدّث بهدوء لاحقاً لجلبها
      if (!row.body) scheduleRefresh();
    } else if (type === "UPDATE" && payload.new) {
      const i = messages.findIndex(function (m) { return m.id === payload.new.id; });
      if (i >= 0) {
        messages[i] = Object.assign({}, messages[i], payload.new);
        replaceMessageRow(messages[i]);
      }
    } else if (type === "DELETE" && payload.old) {
      if (window.ChatProOffline) ChatProOffline.dropMessages([payload.old.id]); // حُذفت: لا تُعاد إرسالها من الطابور
      delete allMsgMeta[payload.old.id]; selectedMsgs.delete(payload.old.id);
      const before = messages.length;
      messages = messages.filter(function (m) { return m.id !== payload.old.id; });
      if (messages.length !== before) removeMessageRow(payload.old.id);
    }
  }


  // شبكة أمان: إن انقطع Realtime لأي سبب، نجلب الجديد كل ثوانٍ دون خروج من المحادثة
  function stopPolling() { if (pollTimer) { clearInterval(pollTimer); pollTimer = null; } if (resubTimer) { clearTimeout(resubTimer); resubTimer = null; } }
  function startPolling(convId) {
    stopPolling();
    const tick = async function () {
      if (currentConvId !== convId || document.hidden) return;
      try {
        const { data, error } = await ctxRef.sb.from("messages").select("id,edited_at,deleted_at")
          .eq("conversation_id", convId).order("created_at", { ascending: false }).limit(MSG_PAGE);
        if (error || !data || currentConvId !== convId) return;
        const tail = messages.filter(function (m) { return !m._pending; }).slice(-MSG_PAGE);
        const sig = function (list) { return list.map(function (m) { return m.id + "|" + (m.edited_at || "") + "|" + (m.deleted_at || ""); }).join(","); };
        loadMemberReads(convId); // بديل إن صمتت قناة الأعضاء: ✓✓ تتحدث بالاستطلاع أيضاً
        if (sig(data.slice().reverse()) !== sig(tail)) { refreshMessages(); scheduleMarkRead(); }
      } catch (_) {}
    };
    pollTimer = setInterval(tick, window.ChatProNet && ChatProNet.slow() ? 25000 : 12000);
    // مراقب قناة صامتة: إن ماتت القناة دون حدث خطأ (تعليق iOS) أعد الاشتراك
    let lastWatch = 0;
    const watch = setInterval(function () {
      if (currentConvId !== convId) { clearInterval(watch); return; }
      if (document.hidden) return;
      const st = activeChannel && activeChannel.state;
      if (st && st !== "joined" && Date.now() - lastWatch > 20000) {
        lastWatch = Date.now(); subscribeRealtime(convId);
      }
    }, 10000);
  }
  let lastResumeAt = 0;
  function resumeChat() {
    if (!currentConvId || Date.now() - lastResumeAt < 5000) return;
    lastResumeAt = Date.now();
    refreshMessages(); loadMemberReads(currentConvId);
    const st = activeChannel && activeChannel.state;
    if (!activeChannel || (st && st !== "joined")) subscribeRealtime(currentConvId);
    if (window.ChatProOffline) ChatProOffline.flush();
  }
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") resumeChat();
  });
  window.addEventListener("pageshow", resumeChat);
  window.addEventListener("focus", resumeChat);
  window.addEventListener("online", function () {
    if (currentConvId) { refreshMessages(); subscribeRealtime(currentConvId); }
    if (window.ChatProOffline) ChatProOffline.flush();
  });

  async function subscribeRealtime(convId) {
    unsubscribeChannel();
    try {
      const sess = await withTimeout(ctxRef.sb.auth.getSession(), 3000).catch(function(){ return null; });
      const tok = sess && sess.data && sess.data.session ? sess.data.session.access_token : null;
      if (tok && ctxRef.sb.realtime && ctxRef.sb.realtime.setAuth) ctxRef.sb.realtime.setAuth(tok);
    } catch (_) {}
    if (currentConvId !== convId) return;
    const ch = ctxRef.sb.channel("chat_room_" + convId + "_" + Date.now(), { config: { broadcast: { self: false } } });
    ch.on("postgres_changes", { event: "*", schema: "public", table: "messages", filter: "conversation_id=eq." + convId }, function (payload) { applyRealtimeMessage(payload); });
    ch.on("postgres_changes", { event: "*", schema: "public", table: "message_reactions" }, function (payload) {
      const r = (payload && (payload.new || payload.old)) || {};
      const m = messages.find(function (x) { return x.id === r.message_id; });
      if (!m) return; // تفاعل في محادثة أخرى: لا تحديث كامل هنا
      m.message_reactions = Array.isArray(m.message_reactions) ? m.message_reactions : [];
      if (payload.eventType === "INSERT" && !m.message_reactions.some(function(x){return x.user_id===r.user_id&&x.emoji===r.emoji;}))
        m.message_reactions.push(r);
      else if (payload.eventType === "DELETE")
        m.message_reactions = m.message_reactions.filter(function(x){return !(x.user_id===r.user_id&&x.emoji===r.emoji);});
      else return;
      replaceMessageRow(m);
    });
    ch.on("postgres_changes", { event: "UPDATE", schema: "public", table: "conversation_members", filter: "conversation_id=eq." + convId }, function (payload) {
      const r = payload && payload.new;
      if (r && r.user_id && memberReadAt[r.user_id] !== r.last_read_at) { memberReadAt[r.user_id] = r.last_read_at; updateTicksDom(); }
    });
    ch.on("postgres_changes", { event: "*", schema: "public", table: "message_hides", filter: "user_id=eq." + currentUserId() }, function (payload) {
      const r = (payload && (payload.new || payload.old)) || {};
      if (r.message_id && messages.some(function (x) { return x.id === r.message_id; })) scheduleRefresh();
    });
    const _conv0=conversations.find(function(c){return c.conversation_id===convId;});
    const _other0=_conv0&&getOtherUser(_conv0);
    ch.on("postgres_changes", { event: "*", schema: "public", table: "profiles", filter: _other0 ? "id=eq."+_other0.id : undefined }, function (payload) {
      const conv = conversations.find(function (c) { return c.conversation_id === convId; });
      const other = conv && getOtherUser(conv);
      if (!payload || !payload.new || !other || payload.new.id !== other.id) return;
      profilesMap[payload.new.id] = Object.assign({}, profilesMap[payload.new.id], payload.new);
      if (conv.other_user) conv.other_user = Object.assign({}, conv.other_user, payload.new);
      updateRoomSub();
    });
    ensureTypingChannel(convId);
    ch.subscribe(function (status) {
      if (status === "SUBSCRIBED") { window.__chatResubDelay=2000; refreshMessages(); loadMemberReads(convId); }
      else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
        if (currentConvId === convId) {
          clearTimeout(resubTimer);
          resubTimer = setTimeout(function () { if (currentConvId === convId) subscribeRealtime(convId); }, window.__chatResubDelay||2000);
          window.__chatResubDelay=Math.min((window.__chatResubDelay||2000)*2,60000);
        }
      }
    });
    activeChannel = ch;
  }

  /* ================= الحالة المزاجية وحالة الاتصال ================= */
  function updateRoomSub() {
    const conv = conversations.find(function (c) { return c.conversation_id === currentConvId; });
    const sub = rootRef.querySelector("#chatRoomSub");
    if (!conv || !sub) return;
    const tLabel = typingLabel(currentConvId);
    if (tLabel) { sub.textContent = tLabel; sub.style.color = "#059669"; sub.style.fontWeight = "800"; return; }
    sub.style.fontWeight = "";

    if (conv.type === "group") {
      sub.textContent = "مجموعة";
      sub.style.color = "var(--color-text-muted)";
      return;
    }

    const o = getOtherUser(conv);
    const pOther = o ? profilesMap[o.id] : null;
    const parts = [];

    // الحالة المزاجية للطرف الآخر
    if (pOther && (pOther.mood_emoji || pOther.mood)) {
      const moodTxt = ((pOther.mood_emoji || "") + " " + (pOther.mood || "")).trim();
      if (moodTxt) parts.push(moodTxt);
    }

    // حالة الاتصال
    if (o && isRecent(o.last_seen_at, 90)) {
      parts.push("متصل الآن ●");
    } else if (o && o.last_seen_at) {
      parts.push("آخر ظهور: " + fmtTime(o.last_seen_at));
    }

    sub.textContent = parts.join(" • ");
    sub.style.color = (o && isRecent(o.last_seen_at, 90)) ? "var(--color-success)" : "var(--color-text-muted)";
  }

  // إرسال نصي متسلسل لكل محادثة: تظهر الرسائل فوراً، وتُحفظ واحدة تلو الأخرى بنفس الترتيب
  // (واتساب يعتمد اتصالاً دائماً وطابوراً محلياً؛ هنا Realtime + هذا الطابور). إعادة محاولة دون إسقاط بقية المعلّقة.
  // إرسال مجمّع: أول رسالة تخرج فوراً، وما يتراكم أثناء رحلتها يُرسل دفعة واحدة
  // في طلب واحد بدل طلب لكل رسالة — هذا أكبر تخفيف لزمن التتابع السريع.
  function enqueueTextSend(temp){
    const convId=temp.conversation_id;
    const q=sendChains[convId]||(sendChains[convId]={active:false,items:[]});
    q.items.push(temp);
    if(q.active) return;
    q.active=true;
    (async function pump(){
      while(q.items.length){
        const batch=q.items.splice(0,20);
        let done=false;
        for(let attempt=0; attempt<3 && !done; attempt++){
          try{
            const rows=batch.map(function(t){return {id:t.id,conversation_id:convId,sender_id:t.sender_id,body:t.body,reply_to_id:t.reply_to_id,created_at:t.created_at};});
            const { data: saved, error } = await ctxRef.sb.from("messages").insert(rows).select();
            if(error) throw error;
            const byId={}; (saved||[]).forEach(function(r){byId[r.id]=r;});
            batch.forEach(function(t){
              const sv=byId[t.id]||t;
              if(currentConvId===convId) confirmPendingInPlace(t.id, sv);
              else { const i=messages.findIndex(function(m){return m.id===t.id;}); if(i>=0) messages[i]=Object.assign({},sv,{message_reactions:[],media:[]}); }
            });
            pingNotifySoon(); done=true;
          }catch(err){
            if(err && (err.code==="23505" || /duplicate|already exists/i.test(err.message||""))){
              batch.forEach(function(t){ t._pending=false; if(currentConvId===convId) replaceMessageRow(t); });
              pingNotifySoon(); done=true;
            } else if(attempt<2) await new Promise(function(r){setTimeout(r,900*(attempt+1));});
            else batch.forEach(function(t){ t._pending=false; t._failed=true; if(currentConvId===convId) replaceMessageRow(t); });
          }
        }
        if(!done) ctxRef.toast("تعذّر إرسال رسالة — اضغط عليها لإعادة المحاولة");
      }
      q.active=false;
    })();
  }
  async function sendMessage(text, file) {
    if (!currentConvId) return;
    const body = (text || "").trim();
    if (!file && !body && !editingMsg) return;
    sendTyping(currentConvId, true); lastTypingSent = 0;
    const inp = rootRef.querySelector("#chatTextInput");
    try {
      if (editingMsg) {
        if (!body) { ctxRef.toast("لا يمكن ترك الرسالة فارغة"); return; }
        const target = editingMsg;
        editingMsg = null;
        if (inp) inp.value = "";
        renderComposerBanner();
        const i = messages.findIndex(function (m) { return m.id === target.id; });
        if (i >= 0) { messages[i].body = body; messages[i].edited_at = new Date().toISOString(); replaceMessageRow(messages[i]); }
        const { error } = await ctxRef.sb.from("messages").update({ body: body, edited_at: new Date().toISOString() }).eq("id", target.id);
        if (error) throw error;
        return;
      }
      if (file) {
        ctxRef.toast("جاري رفع المرفق...");
        if (inp) inp.value = "";
        const replyId = replyTo ? replyTo.id : null;
        replyTo = null; renderComposerBanner();
        const uploaded = await window.DriveMedia.uploadPrivateOrThrow(file);
        const { data: msg, error: msgErr } = await ctxRef.sb.from("messages").insert({
          conversation_id: currentConvId, sender_id: currentUserId(), body: body || null,
          reply_to_id: replyId
        }).select().single();
        if (msgErr) throw msgErr;
        const mediaRow = {
          message_id: msg.id, owner_id: currentUserId(),
          cloudinary_public_id: uploaded.cloudinary_public_id, resource_type: uploaded.resource_type,
          url: uploaded.url, mime: uploaded.mime, size_bytes: uploaded.size_bytes,
          width: uploaded.width, height: uploaded.height, duration_seconds: uploaded.duration_seconds,
          original_filename: uploaded.original_filename, folder: uploaded.folder
        };
        const { error: medErr } = await ctxRef.sb.from("media").insert(mediaRow);
        if (medErr) throw medErr;
        if (!messages.some(function (m) { return m.id === msg.id; })) {
          const nm2=Object.assign({}, msg, { message_reactions: [], media: [mediaRow] }); messages.push(nm2); appendMessageRow(nm2);
        }
        ctxRef.toast("تم إرسال المرفق ✅");
        pingNotifySoon();
        return;
      }
      // إرسال فوري: تظهر الرسالة مباشرة وتُحفظ في الخلفية
      const replyId = replyTo ? replyTo.id : null;
      replyTo = null;
      if (inp) inp.value = "";
      renderComposerBanner();
      const temp = {
        id: newMsgId(),
        conversation_id: currentConvId, sender_id: currentUserId(), body: body,
        reply_to_id: replyId, created_at: new Date().toISOString(),
        message_reactions: [], media: [], _pending: true
      };
      messages.push(temp);
      appendMessageRow(temp);
      enqueueTextSend(temp); // لا انتظار: الكتابة التالية فوراً حتى في الكلام السريع
    } catch (err) {
      console.error(err);
      // لا نمسّ بقية الرسائل المعلّقة أبداً (كان خطأ واحد يمسحها كلها ويعلّق المحادثة)
      ctxRef.toast("خطأ: " + (err.message || err));
    }
  }


  /* ================= الرسائل الصوتية ================= */
  function fmtDur(sec){ sec=Math.max(0,Math.round(Number(sec)||0)); return Math.floor(sec/60)+":"+String(sec%60).padStart(2,"0"); }
  function voiceBars(seed,n){ let h=0; const str=String(seed||"voice"); for(let i=0;i<str.length;i++) h=(h*31+str.charCodeAt(i))>>>0;
    let out=""; for(let i=0;i<(n||28);i++){ h=(h*1103515245+12345)>>>0; const v=18+((h>>8)%72); out+='<i style="height:'+v+'%"></i>'; } return out; }
  function voiceNoteHtml(m,msg){
    const src=String(m.url||"").startsWith("blob:")?m.url:safeUrl(m.url);
    const dur=m.duration_seconds||0;
    return '<div class="voice-note" data-voice data-duration="'+esc(dur)+'">'
      +'<button type="button" class="voice-play" aria-label="تشغيل الرسالة الصوتية">▶</button>'
      +'<div class="voice-wave" role="slider" aria-label="موضع التشغيل">'+voiceBars((msg&&msg.id)||src,28)+'</div>'
      +'<span class="voice-time">'+fmtDur(dur)+'</span>'
      +'<button type="button" class="voice-speed" aria-label="سرعة التشغيل">1×</button>'
      +'<audio preload="metadata" src="'+esc(src)+'" style="display:none"></audio></div>';
  }
  function bindVoiceNote(el){
    const audio=el.querySelector("audio"), play=el.querySelector(".voice-play"), wave=el.querySelector(".voice-wave"),
      time=el.querySelector(".voice-time"), speed=el.querySelector(".voice-speed"), bars=Array.from(wave.querySelectorAll("i"));
    let dur=Number(el.dataset.duration)||0;
    function paint(){ const d=(isFinite(audio.duration)&&audio.duration>0)?audio.duration:dur;
      const cur=audio.currentTime||0; const ratio=d?Math.min(1,cur/d):0;
      bars.forEach(function(b,i){ b.classList.toggle("on", i/bars.length<=ratio); });
      time.textContent=fmtDur(audio.paused&&cur===0?d:cur); play.textContent=audio.paused?"▶":"⏸"; }
    audio.addEventListener("loadedmetadata",function(){ if(isFinite(audio.duration)&&audio.duration>0) dur=audio.duration; paint(); });
    audio.addEventListener("timeupdate",paint); audio.addEventListener("play",paint);
    audio.addEventListener("pause",paint); audio.addEventListener("ended",function(){ audio.currentTime=0; paint(); });
    play.onclick=function(e){ e.stopPropagation();
      document.querySelectorAll(".voice-note audio").forEach(function(a){ if(a!==audio&&!a.paused) a.pause(); });
      if(audio.paused) audio.play().catch(function(){ ctxRef&&ctxRef.toast("تعذّر تشغيل الصوت — تحقق من النت"); }); else audio.pause(); };
    wave.onclick=function(e){ e.stopPropagation(); const r=wave.getBoundingClientRect(); const ratio=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width));
      const d=(isFinite(audio.duration)&&audio.duration>0)?audio.duration:dur; if(d){ audio.currentTime=ratio*d; paint(); } };
    speed.onclick=function(e){ e.stopPropagation(); const rates=[1,1.5,2]; const i=rates.indexOf(audio.playbackRate);
      audio.playbackRate=rates[(i+1)%rates.length]; speed.textContent=String(audio.playbackRate).replace(".5",".5")+"×"; };
    paint();
  }
  let voiceRec=null;
  function stopVoiceTracks(){ if(voiceRec){ try{voiceRec.stream&&voiceRec.stream.getTracks().forEach(function(t){t.stop();});}catch(_){}
    try{voiceRec.audioCtx&&voiceRec.audioCtx.close();}catch(_){} clearInterval(voiceRec.timer); cancelAnimationFrame(voiceRec.raf); } }
  function cancelVoiceRecording(silent){ if(!voiceRec) return; const r=voiceRec; r.cancelled=true; stopVoiceTracks();
    try{ if(r.recorder&&r.recorder.state!=="inactive") r.recorder.stop(); }catch(_){}
    voiceRec=null; restoreComposer(); if(!silent&&ctxRef) ctxRef.toast("أُلغي التسجيل"); }
  function restoreComposer(){ const bar=rootRef&&rootRef.querySelector("#voiceRecBar"); const comp=rootRef&&rootRef.querySelector("#chatComposerRow");
    if(bar) bar.remove(); if(comp) comp.style.display=""; }
  async function startVoiceRecording(){
    if(voiceRec) return;
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||typeof MediaRecorder==="undefined"){
      ctxRef.toast("التسجيل الصوتي غير مدعوم في هذا المتصفح — افتح الرابط في Safari أو Chrome"); return; }
    let stream;
    try{ stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}}); }
    catch(err){ ctxRef.toast(err&&err.name==="NotAllowedError"?"لم يُسمح بالميكروفون — اسمح به من إعدادات المتصفح ثم حاول":"تعذّر فتح الميكروفون"); return; }
    const candidates=["audio/mp4","audio/webm;codecs=opus","audio/webm","audio/ogg;codecs=opus","audio/ogg"];
    const mime=candidates.find(function(c){ try{return MediaRecorder.isTypeSupported(c);}catch(_){return false;} })||"";
    let recorder; try{ recorder=new MediaRecorder(stream,mime?{mimeType:mime,audioBitsPerSecond:32000}:{audioBitsPerSecond:32000}); }
    catch(_){ recorder=new MediaRecorder(stream); }
    const wrap=rootRef.querySelector("#chatComposerWrap"), comp=rootRef.querySelector("#chatComposerRow");
    if(!wrap||!comp){ stream.getTracks().forEach(function(t){t.stop();}); return; }
    comp.style.display="none";
    const bar=document.createElement("div"); bar.id="voiceRecBar"; bar.className="voice-rec-bar";
    bar.innerHTML='<span class="voice-rec-dot"></span><div class="voice-rec-wave">'+voiceBars("rec",24)+'</div>'
      +'<span class="voice-rec-time" id="voiceRecTime">0:00</span>'
      +'<button type="button" class="voice-rec-btn voice-rec-cancel" id="voiceCancelBtn">🗑 إلغاء</button>'
      +'<button type="button" class="voice-rec-btn voice-rec-send" id="voiceSendBtn">إرسال ➤</button>';
    wrap.appendChild(bar);
    const started=Date.now(); const chunks=[];
    voiceRec={stream:stream,recorder:recorder,chunks:chunks,started:started,mime:recorder.mimeType||mime||"audio/webm",cancelled:false,send:false};
    recorder.ondataavailable=function(e){ if(e.data&&e.data.size) chunks.push(e.data); };
    recorder.onstop=function(){ const r=voiceRec; const dur=Math.max(1,Math.round((Date.now()-started)/1000));
      stopVoiceTracks(); voiceRec=null; restoreComposer();
      if(!r||r.cancelled||!r.send) return;
      const blob=new Blob(chunks,{type:r.mime}); if(blob.size<800){ ctxRef.toast("التسجيل قصير جداً"); return; }
      queueVoiceMessage(blob,dur,r.mime); };
    bar.querySelector("#voiceCancelBtn").onclick=function(){ cancelVoiceRecording(false); };
    bar.querySelector("#voiceSendBtn").onclick=function(){ if(voiceRec){ voiceRec.send=true; try{recorder.stop();}catch(_){} } };
    const timeEl=bar.querySelector("#voiceRecTime");
    voiceRec.timer=setInterval(function(){ const sec=Math.floor((Date.now()-started)/1000); timeEl.textContent=fmtDur(sec);
      if(sec>=300&&voiceRec){ voiceRec.send=true; try{recorder.stop();}catch(_){} } },250);
    try{ const AC=window.AudioContext||window.webkitAudioContext; if(AC){ const ac=new AC(); voiceRec.audioCtx=ac;
      const src=ac.createMediaStreamSource(stream), an=ac.createAnalyser(); an.fftSize=256; src.connect(an);
      const data=new Uint8Array(an.frequencyBinCount), bars=Array.from(bar.querySelectorAll(".voice-rec-wave i"));
      const draw=function(){ if(!voiceRec) return; an.getByteFrequencyData(data);
        bars.forEach(function(b,i){ const v=data[Math.floor(i/bars.length*data.length*0.7)]||0; b.style.height=(14+v/255*86)+"%"; });
        voiceRec.raf=requestAnimationFrame(draw); }; draw(); } }catch(_){}
    recorder.start(250);
    if(navigator.vibrate) navigator.vibrate(30);
  }
  function queueVoiceMessage(blob,dur,mime){
    const replyId=replyTo?replyTo.id:null; replyTo=null; renderComposerBanner();
    const temp={id:newMsgId(),conversation_id:currentConvId,sender_id:currentUserId(),body:"🎤 رسالة صوتية",
      reply_to_id:replyId,created_at:new Date().toISOString(),message_reactions:[],
      media:[{resource_type:"video",mime:mime,url:URL.createObjectURL(blob),duration_seconds:dur,original_filename:"voice"}],
      _pending:true,_voiceBlob:blob,_voiceDur:dur,_voiceMime:mime};
    messages.push(temp); appendMessageRow(temp); sendVoiceTemp(temp);
  }
  async function sendVoiceTemp(temp){
    const convId=temp.conversation_id;
    try{
      const ext=temp._voiceMime.indexOf("mp4")>=0?"m4a":(temp._voiceMime.indexOf("ogg")>=0?"ogg":"webm");
      const file=new File([temp._voiceBlob],"voice-"+Date.now()+"."+ext,{type:temp._voiceMime});
      const uploaded=await window.DriveMedia.uploadPrivateOrThrow(file);
      const {data:msg,error:msgErr}=await ctxRef.sb.from("messages").insert({id:temp.id,
        conversation_id:convId,sender_id:temp.sender_id,body:"🎤 رسالة صوتية",reply_to_id:temp.reply_to_id,
        created_at:temp.created_at}).select().single();
      if(msgErr) throw msgErr;
      // نسخة m4a من Cloudinary تشتغل على آيفون وأندرويد مهما كانت صيغة التسجيل
      const playUrl=String(uploaded.url||"").indexOf("drive:")===0?uploaded.url:String(uploaded.url||"").replace("/video/upload/","/video/upload/f_m4a/").replace(/\.[a-z0-9]+(\?.*)?$/i,".m4a");
      const mediaRow={message_id:msg.id,owner_id:temp.sender_id,cloudinary_public_id:uploaded.cloudinary_public_id,
        resource_type:uploaded.resource_type,url:playUrl,mime:String(uploaded.url||"").indexOf("drive:")===0?(uploaded.mime||temp._voiceMime||"audio/mp4"):"audio/mp4",size_bytes:uploaded.size_bytes,
        width:null,height:null,duration_seconds:uploaded.duration_seconds||temp._voiceDur,
        original_filename:file.name,folder:uploaded.folder};
      const {error:medErr}=await ctxRef.sb.from("media").insert(mediaRow); if(medErr) throw medErr;
      const saved=Object.assign({},msg,{message_reactions:[],media:[mediaRow]});
      const i=messages.findIndex(function(m){return m.id===temp.id;}); if(i>=0) messages[i]=saved;
      if(currentConvId===convId) replaceMessageRow(saved,temp.id);
      pingNotifySoon();
    }catch(err){ console.error(err); temp._pending=false; temp._failed=true;
      if(currentConvId===convId) replaceMessageRow(temp);
      ctxRef.toast("تعذّر إرسال الصوت — اضغط الرسالة لإعادة المحاولة"); }
  }

  /* ================= مكالمات صوت وفيديو WebRTC ================= */
  const callChannels={}; let callState=null, callMe=null, callInitStarted=false;
  function callSb(){ return (ctxRef&&ctxRef.sb)||window.ChatProSB||null; }
  function callToast(t){ if(ctxRef&&ctxRef.toast) ctxRef.toast(t); else { const d=document.createElement("div");
    d.textContent=t; d.style.cssText="position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#1e1b4b;color:#fff;padding:11px 18px;border-radius:14px;z-index:1300;font-weight:800;font-family:inherit";
    document.body.appendChild(d); setTimeout(function(){d.remove();},3500); } }
  function ensureCallChannel(convId){ const sb=callSb(); if(!sb||!convId||callChannels[convId]) return callChannels[convId];
    const ch=sb.channel("chat_call_"+convId,{config:{broadcast:{self:false}}});
    ch.on("broadcast",{event:"call"},function(p){ handleCallSignal(convId,p&&p.payload); });
    ch.subscribe(function(status){ if(status==="CHANNEL_ERROR"||status==="TIMED_OUT"||status==="CLOSED"){
      if(callChannels[convId]===ch) delete callChannels[convId]; } });
    callChannels[convId]=ch; return ch; }
  function sendCallSignal(convId,payload){ const ch=ensureCallChannel(convId); if(!ch) return;
    try{ ch.send({type:"broadcast",event:"call",payload:payload}); }catch(_){} }
  async function initCallListener(){ if(callInitStarted) return; callInitStarted=true;
    const tick=async function(){ try{ const sb=window.ChatProSB; if(!sb) return;
      const {data}=await sb.auth.getSession(); const user=data&&data.session&&data.session.user; if(!user) return;
      callMe=user.id;
      const {data:convs}=await sb.rpc("get_my_conversations");
      (convs||[]).forEach(function(c){ ensureCallChannel(c.conversation_id||c.id); });
    }catch(_){} };
    tick();
    // Retry quickly until the listener is actually subscribed (the first
    // tick can run before the session/client exists, which made incoming
    // calls ring nowhere for up to a minute), then refresh once a minute.
    let ticks=0;
    setInterval(function(){ ticks++;
      if(!callMe||!Object.keys(callChannels).length||ticks%4===0) tick();
    },15000); }
  function callOverlay(){ let el=document.getElementById("callOverlay"); if(el) return el;
    el=document.createElement("div"); el.id="callOverlay"; el.className="call-overlay"; document.body.appendChild(el); return el; }
  function paintCall(){ if(!callState) return; const el=callOverlay(); const c=callState;
    const secs=c.connectedAt?Math.floor((Date.now()-c.connectedAt)/1000):0;
    // Build the overlay ONCE per call. Rebuilding it every second (timer)
    // destroyed the remote media element and cut the incoming audio, and
    // audio calls had no playback element at all, so they were silent.
    if(el.dataset.callId!==c.callId){
      el.dataset.callId=c.callId;
      el.innerHTML=(c.kind==="video"
          ?'<video class="call-remote-video" id="callRemoteVideo" autoplay playsinline></video><video class="call-local-video" id="callLocalVideo" autoplay playsinline muted></video>'
          :'<audio id="callRemoteAudio" autoplay playsinline></audio>')
        +'<div class="call-ui">'+(c.kind==="video"?"":'<div class="call-avatar">'+esc((c.peerName||"؟").trim()[0]||"؟")+'</div>')
        +'<div class="call-name">'+esc(c.peerName||"مكالمة")+'</div>'
        +'<div class="call-status" id="callStatus"></div>'
        +'<div class="call-actions">'
        +'<button class="call-action accept" id="callAccept" aria-label="رد" style="display:none">📞</button>'
        +'<button class="call-action" id="callMute" aria-label="كتم">🎙️</button>'
        +(c.kind==="video"?'<button class="call-action" id="callCam" aria-label="الكاميرا">🎥</button>':"")
        +'<button class="call-action end" id="callEnd" aria-label="إنهاء">📞</button></div></div>';
      el.querySelector("#callAccept").onclick=acceptCall;
      el.querySelector("#callEnd").onclick=function(){ endCall(true); };
      el.querySelector("#callMute").onclick=function(){ c.muted=!c.muted;
        if(c.localStream) c.localStream.getAudioTracks().forEach(function(t){t.enabled=!c.muted;}); paintCall(); };
      const cam=el.querySelector("#callCam");
      if(cam) cam.onclick=function(){ c.camOff=!c.camOff;
        if(c.localStream) c.localStream.getVideoTracks().forEach(function(t){t.enabled=!c.camOff;}); paintCall(); };
      // If the browser blocks autoplay, the first tap anywhere retries it.
      el.addEventListener("click",function(){ playRemoteMedia(); });
    }
    const st=el.querySelector("#callStatus");
    if(st) st.textContent=c.status+(c.connectedAt?" • "+fmtDur(secs):"");
    const acc=el.querySelector("#callAccept");
    if(acc) acc.style.display=(c.incoming&&!c.accepted)?"":"none";
    const mute=el.querySelector("#callMute");
    if(mute) mute.className="call-action"+(c.muted?" off":"");
    const cam2=el.querySelector("#callCam");
    if(cam2) cam2.className="call-action"+(c.camOff?" off":"");
    const lv=el.querySelector("#callLocalVideo");
    if(lv&&c.localStream&&lv.srcObject!==c.localStream){ lv.srcObject=c.localStream; lv.play&&lv.play().catch(function(){}); }
    playRemoteMedia();
  }
  function playRemoteMedia(){ const c=callState; if(!c||!c.remoteStream) return;
    const el=document.getElementById("callOverlay"); if(!el) return;
    const rv=el.querySelector("#callRemoteVideo")||el.querySelector("#callRemoteAudio");
    if(!rv) return;
    if(rv.srcObject!==c.remoteStream) rv.srcObject=c.remoteStream;
    rv.muted=false; rv.volume=1;
    if(rv.paused){ const pr=rv.play&&rv.play(); if(pr&&pr.catch) pr.catch(function(){}); }
  }
  let iceCache=null;
  async function fetchIceServers(){
    const fallback=[{urls:"stun:stun.cloudflare.com:3478"},{urls:"stun:stun.l.google.com:19302"}];
    if(iceCache&&Date.now()-iceCache.at<3000000) return iceCache.servers;
    try{
      const sb=callSb(); const {data}=await sb.auth.getSession();
      const token=data&&data.session&&data.session.access_token; if(!token) return fallback;
      const ctl=new AbortController(); const to=setTimeout(function(){ctl.abort();},4000);
      const r=await fetch("/api/turn",{method:"POST",signal:ctl.signal,
        headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},
        body:JSON.stringify({token:token})});
      clearTimeout(to);
      if(!r.ok) return fallback;
      const d=await r.json();
      if(!d||!Array.isArray(d.iceServers)||!d.iceServers.length) return fallback;
      iceCache={at:Date.now(),servers:d.iceServers}; return d.iceServers;
    }catch(_){ return fallback; }
  }
  function newPeer(iceServers){ const pc=new RTCPeerConnection({iceServers:iceServers&&iceServers.length?iceServers:[
      {urls:"stun:stun.cloudflare.com:3478"},{urls:"stun:stun.l.google.com:19302"}]});
    pc.onicecandidate=function(e){ if(e.candidate&&callState) sendCallSignal(callState.convId,
      {type:"ice",callId:callState.callId,from:callMe,to:callState.peerId,candidate:e.candidate.toJSON()}); };
    pc.ontrack=function(e){ if(!callState) return;
      if(!callState.remoteStream) callState.remoteStream=new MediaStream();
      if(!callState.remoteStream.getTracks().some(function(t){return t.id===e.track.id;}))
        callState.remoteStream.addTrack(e.track);
      e.track.onunmute=function(){ playRemoteMedia(); };
      if(!callState.connectedAt){ callState.connectedAt=Date.now(); callState.status="متصل"; startCallTimer(); } paintCall(); };
    pc.onconnectionstatechange=function(){ if(!callState) return;
      if(pc.connectionState==="connected"&&!callState.connectedAt){ callState.connectedAt=Date.now(); callState.status="متصل"; startCallTimer(); paintCall(); }
      if(pc.connectionState==="failed"){ callToast("تعذّر اتصال المكالمة على هذه الشبكة"); endCall(true); }
      if(pc.connectionState==="disconnected") callState.status="جارٍ إعادة الاتصال…",paintCall(); };
    return pc; }
  function startCallTimer(){ if(callState&&!callState.timer) callState.timer=setInterval(paintCall,1000); }
  async function getCallMedia(kind){ return navigator.mediaDevices.getUserMedia(
    kind==="video"?{audio:{echoCancellation:true,noiseSuppression:true},video:{facingMode:"user"}}
                  :{audio:{echoCancellation:true,noiseSuppression:true}}); }
  async function startCall(kind){ const conv=conversations.find(function(c){return c.conversation_id===currentConvId;});
    const other=conv&&getOtherUser(conv); if(!other){ callToast("المكالمات للمحادثات الفردية حالياً"); return; }
    if(callState){ callToast("أنت في مكالمة الآن"); return; }
    if(!navigator.mediaDevices||!window.RTCPeerConnection){ callToast("المكالمات غير مدعومة في هذا المتصفح"); return; }
    callMe=currentUserId();
    callState={callId:newMsgId(),convId:currentConvId,peerId:other.id,peerName:other.display_name||convTitle(conv),
      kind:kind,status:"جارٍ الاتصال…",incoming:false,accepted:true,iceQueue:[]};
    paintCall();
    let iceServers=null;
    try{ const both=await Promise.all([getCallMedia(kind),fetchIceServers()]);
      callState.localStream=both[0]; iceServers=both[1]; }
    catch(err){ callToast(err&&err.name==="NotAllowedError"?"اسمح بالميكروفون"+(kind==="video"?" والكاميرا":"")+" لبدء المكالمة":"تعذّر فتح الميكروفون"); cleanupCall(); return; }
    if(!callState) return;
    callState.pc=newPeer(iceServers); callState.localStream.getTracks().forEach(function(t){callState.pc.addTrack(t,callState.localStream);});
    paintCall();
    const offer=await callState.pc.createOffer(); await callState.pc.setLocalDescription(offer);
    const me=(ctxRef.state.profile||{}).display_name||"";
    sendCallSignal(currentConvId,{type:"offer",callId:callState.callId,from:callMe,to:other.id,name:me,kind:kind,sdp:offer});
    callState.timeout=setTimeout(function(){ if(callState&&!callState.connectedAt){ logCallMessage("📞 مكالمة لم يُرد عليها"); endCall(true); } },45000);
  }
  async function acceptCall(){ const c=callState; if(!c||!c.offer||c.accepted) return; c.accepted=true; c.status="جارٍ الاتصال…"; paintCall();
    let iceServers=null;
    try{ const both=await Promise.all([getCallMedia(c.kind),fetchIceServers()]);
      c.localStream=both[0]; iceServers=both[1]; }
    catch(err){ callToast("اسمح بالميكروفون"+(c.kind==="video"?" والكاميرا":"")+" للرد"); endCall(true); return; }
    if(callState!==c) return;
    c.pc=newPeer(iceServers); c.localStream.getTracks().forEach(function(t){c.pc.addTrack(t,c.localStream);});
    await c.pc.setRemoteDescription(c.offer);
    for(const cand of c.iceQueue){ try{await c.pc.addIceCandidate(cand);}catch(_){} } c.iceQueue=[];
    const ans=await c.pc.createAnswer(); await c.pc.setLocalDescription(ans); paintCall();
    sendCallSignal(c.convId,{type:"answer",callId:c.callId,from:callMe,to:c.peerId,sdp:ans}); }
  async function handleCallSignal(convId,p){ if(!p||!callMe||p.from===callMe||p.to!==callMe) return;
    if(p.type==="offer"){ if(callState){ sendCallSignal(convId,{type:"busy",callId:p.callId,from:callMe,to:p.from}); return; }
      callState={callId:p.callId,convId:convId,peerId:p.from,peerName:p.name||"مكالمة واردة",kind:p.kind||"audio",
        status:(p.kind==="video"?"مكالمة فيديو واردة…":"مكالمة صوتية واردة…"),incoming:true,accepted:false,offer:p.sdp,iceQueue:[]};
      paintCall(); if(navigator.vibrate) navigator.vibrate([300,150,300,150,300]);
      callState.timeout=setTimeout(function(){ if(callState&&callState.callId===p.callId&&!callState.accepted) cleanupCall(); },45000);
      return; }
    if(!callState||p.callId!==callState.callId) return;
    if(p.type==="answer"&&callState.pc){ await callState.pc.setRemoteDescription(p.sdp);
      for(const cand of callState.iceQueue){ try{await callState.pc.addIceCandidate(cand);}catch(_){} } callState.iceQueue=[]; }
    else if(p.type==="ice"){ if(callState.pc&&callState.pc.remoteDescription){ try{await callState.pc.addIceCandidate(p.candidate);}catch(_){} }
      else callState.iceQueue.push(p.candidate); }
    else if(p.type==="reject"){ callToast("رُفضت المكالمة"); logCallMessage("📞 مكالمة مرفوضة"); cleanupCall(); }
    else if(p.type==="busy"){ callToast("الطرف الآخر مشغول بمكالمة"); cleanupCall(); }
    else if(p.type==="end"){ callToast("انتهت المكالمة"); cleanupCall(); } }
  function logCallMessage(text){ try{ const sb=callSb(); if(!sb||!callState) return;
    sb.from("messages").insert({conversation_id:callState.convId,sender_id:callMe,body:text}).then(function(){},function(){}); }catch(_){} }
  function cleanupCall(){ const c=callState; callState=null;
    if(c){ clearTimeout(c.timeout); clearInterval(c.timer);
      try{c.localStream&&c.localStream.getTracks().forEach(function(t){t.stop();});}catch(_){}
      try{c.pc&&c.pc.close();}catch(_){} }
    const el=document.getElementById("callOverlay"); if(el) el.remove(); }
  function endCall(notify){ const c=callState; if(!c) return;
    if(c.incoming&&!c.accepted){ sendCallSignal(c.convId,{type:"reject",callId:c.callId,from:callMe,to:c.peerId}); }
    else if(notify){ sendCallSignal(c.convId,{type:"end",callId:c.callId,from:callMe,to:c.peerId});
      if(!c.incoming&&c.connectedAt) logCallMessage((c.kind==="video"?"🎥 مكالمة فيديو":"📞 مكالمة صوتية")+" • "+fmtDur((Date.now()-c.connectedAt)/1000)); }
    cleanupCall(); }

  async function openConversation(convId) {
    stopListSync();
    allMsgMeta = {}; allMetaLoaded = false;
    currentConvId = convId;
    window.__chatOpenConvId = convId;
    selectionMode = false;
    selectedMsgs.clear();
    messages = []; memberReadAt = {}; hasOlderMessages = false; loadingOlder = false;
    touchLastSeen();
    scheduleMarkRead();
    const conv = conversations.find(function (c) { return c.conversation_id === convId; });

    const mainEl = document.getElementById("mainContent");
    const appEl = document.querySelector(".app-wrap") || document.getElementById("appView");
    if (mainEl) mainEl.classList.add("chat-active");
    if (appEl) appEl.classList.add("chat-active");

    rootRef.innerHTML = `
      <div class="chat-room">
        <div class="chat-room-header">
          <button class="chat-back" id="chatBackBtn">←</button>
          <div class="chat-avatar" style="width:34px;height:34px;font-size:13px;flex-shrink:0;">${conv ? renderAvatarHtml(conv) : "💬"}</div>
          <div style="flex:1;min-width:0;">
            <div class="chat-room-title">${esc(conv ? convTitle(conv) : "محادثة")}</div>
            <div class="chat-room-sub" id="chatRoomSub"></div>
          </div>
          <div class="chat-head-actions"><button class="chat-call-btn" id="chatAudioCallBtn" title="مكالمة صوتية" aria-label="مكالمة صوتية">📞</button><button class="chat-call-btn" id="chatVideoCallBtn" title="مكالمة فيديو" aria-label="مكالمة فيديو">🎥</button><button class="chat-select-btn" id="chatSelectBtn" title="تحديد رسائل" aria-label="تحديد رسائل">☑️</button></div>
        </div>
        <div class="chat-messages" id="chatMessagesBox"></div>
        <div class="chat-composer-wrap" id="chatComposerWrap">
          <div class="chat-banner" id="chatComposerBanner" style="display:none;"></div>
          <div class="chat-composer" id="chatComposerRow">
            <input type="file" id="chatFileInput" style="display:none;" accept="image/*,video/*,audio/*,.pdf">
            <button class="chat-icon-btn" id="chatAttachBtn" title="إرفاق">📎</button>
            <button class="chat-icon-btn chat-mic-btn" id="chatMicBtn" title="تسجيل صوتي" aria-label="تسجيل رسالة صوتية">🎙️</button>
            <textarea id="chatTextInput" rows="1" placeholder="اكتب رسالتك هنا..."></textarea>
            <button class="chat-send-btn" id="chatSendBtn" title="إرسال">➤</button>
          </div>
        </div>
      </div>
    `;

    rootRef.querySelector("#chatBackBtn").onclick = function () {
      cleanupChatUI();
      renderListView("all", "", false, false);
      loadConversations().then(function () {
        if (!currentConvId) renderListView("all", "", false, false);
      });
    };
    rootRef.querySelector("#chatSelectBtn").onclick = function () {
      if (selectionMode) exitSelectionMode(); else enterSelectionMode();
    };

    const msgBox = rootRef.querySelector("#chatMessagesBox");
    let scrollTick = false;
    msgBox.onscroll = function(){ if(scrollTick) return; scrollTick=true; requestAnimationFrame(function(){ scrollTick=false; if(msgBox.scrollTop < 240) loadOlderMessages(msgBox); }); };
    msgBox.innerHTML = `<p style="text-align:center;font-size:12px;color:var(--color-text-muted);padding:20px;">جاري تحميل الرسائل…</p>`;
    updateRoomSub();

    // تطبيق خلفية المحادثة من ملفك الشخصي
    try {
      const mp = ctxRef.state.profile;
      if (mp && mp.chat_bg_url) {
        msgBox.style.backgroundImage = 'linear-gradient(rgba(250,247,255,0.82), rgba(250,247,255,0.82)), url("' + mp.chat_bg_url + '")';
        msgBox.style.backgroundSize = "cover";
        msgBox.style.backgroundPosition = "center";
        msgBox.style.backgroundRepeat = "no-repeat";
        msgBox.style.borderRadius = "12px";
      }
    } catch (_) {}

    const textInput = rootRef.querySelector("#chatTextInput");
    const sendBtn = rootRef.querySelector("#chatSendBtn");
    const attachBtn = rootRef.querySelector("#chatAttachBtn");
    const fileInput = rootRef.querySelector("#chatFileInput");

    sendBtn.onclick = function () { sendMessage(textInput.value, null); };
    // Enter / زر النزول لسطر جديد فقط — الإرسال بزر الإرسال وحده
    function growInput() { textInput.style.height = "auto"; textInput.style.height = Math.min(textInput.scrollHeight, 132) + "px"; }
    textInput.oninput = function () {
      growInput();
      const now = Date.now();
      if (now - lastTypingSent > (window.ChatProNet && ChatProNet.slow() ? 4000 : 2000)) {
        lastTypingSent = now;
        sendTyping(currentConvId, false);
      }
    };
    attachBtn.onclick = function () { fileInput.click(); };
    const micBtn = rootRef.querySelector("#chatMicBtn");
    if (micBtn) micBtn.onclick = function () { startVoiceRecording(); };
    const acBtn = rootRef.querySelector("#chatAudioCallBtn");
    if (acBtn) acBtn.onclick = function () { startCall("audio"); };
    const vcBtn = rootRef.querySelector("#chatVideoCallBtn");
    if (vcBtn) vcBtn.onclick = function () { startCall("video"); };
    ensureCallChannel(convId);
    fileInput.onchange = async function () {
      if (!fileInput.files || !fileInput.files.length) return;
      const file = fileInput.files[0];
      fileInput.value = "";
      await sendMessage(textInput.value, file);
    };
    subscribeRealtime(convId);
    startPolling(convId);
    loadMemberReads(convId); // بالخلفية: لا يحجب عرض الرسائل أبداً
    const cached = readMsgCache(convId);
    if (cached) { messages = cached; renderMessagesInto(msgBox); } // فوري من الجهاز
    const initial = await loadMessages(convId);
    if (currentConvId !== convId) return;
    if (initial) {
      const ids={}; initial.forEach(function(m){ids[m.id]=true;});
      messages = initial.concat(messages.filter(function(m){return !ids[m.id] && (m._pending || (initial.length && m.created_at>=initial[0].created_at));}));
      renderMessagesInto(msgBox);
    } else if (!cached) {
      msgBox.innerHTML = `<div style="text-align:center;padding:28px 16px;color:var(--color-text-muted)">
        <p style="font-size:14px;margin:0 0 12px">تعذّر تحميل الرسائل — تحقق من النت</p>
        <button id="chatRetryLoad" style="border:0;border-radius:10px;padding:9px 22px;background:#7c3aed;color:#fff;font-family:inherit;font-weight:800;cursor:pointer">🔄 إعادة المحاولة</button></div>`;
      const rb = msgBox.querySelector("#chatRetryLoad");
      if (rb) rb.onclick = function(){ openConversation(convId); };
    }
  }

  window.addEventListener("resize", fitChatHeight);

  initCallListener();
  window.ChatPro = {
    cleanup() { cleanupChatUI(); window.__chatOpenConvId = null; },
    openById(convId) {
      if (rootRef && ctxRef && conversations.some(function (c) { return c.conversation_id === convId; })) {
        openConversation(convId);
      } else { pendingConvId = convId; }
    },
    async render(container, ctx) {
      rootRef = container; ctxRef = ctx;
      touchLastSeen();
      const hadCache = readChatListCache();
      if (hadCache) renderListView("all", "", false, false); // فوري من الجهاز
      else rootRef.innerHTML = `<div class="panel"><p>جاري تحميل المحادثات...</p></div>`;
      await Promise.all([loadProfiles(), loadConversations()]);
      writeChatListCache();
      if (!currentConvId) renderListView("all", "", false, false);
      if (pendingConvId) { const pc = pendingConvId; pendingConvId = null; openConversation(pc); }
    }
  };
})();
