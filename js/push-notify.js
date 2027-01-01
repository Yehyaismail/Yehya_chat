// ============================================================================
// js/push-notify.js — إشعارات مجانية للمدير: تيليجرام + إشعارات الموقع نفسه
// عند دخول أي مستخدم (غير المدير) أو إرساله رسالة يصل المدير إشعار فوري.
// الإعداد من زر «🔔 الإشعارات» في القائمة الجانبية (للمدير فقط).
// ============================================================================
(function () {
  "use strict";
  if (window.__PUSH_NOTIFY_LOADED__) return;
  window.__PUSH_NOTIFY_LOADED__ = true;
  if (!window.APP_CONFIG || !window.supabase) return;
  const cfg = window.APP_CONFIG;
  const sb = (window.ChatProSB || window.supabase.createClient(cfg.supabase.url, cfg.supabase.key));
  let myRole = null, entryPinged = false, myUserId = null;
  const ASSISTANT_ID = "62ffab46-079c-446f-936d-b5da3789e3b5"; // لا إشعار بدخوله فقط

  function b64u(buf) {
    const bytes = new Uint8Array(buf); let s = "";
    for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function b64uBytes(str) {
    str = String(str).replace(/-/g, "+").replace(/_/g, "/");
    while (str.length % 4) str += "=";
    const bin = atob(str), out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  async function token() {
    try {
      const { data } = await sb.auth.getSession();
      return data && data.session ? data.session.access_token : "";
    } catch (_) { return ""; }
  }
  async function api(path, body) {
    const t = await token();
    if (!t) throw new Error("سجّل الدخول أولاً");
    const r = await fetch(path, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.assign({ token: t }, body || {}))
    });
    const data = await r.json().catch(function () { return {}; });
    if (!r.ok) throw new Error(data.error || ("خطأ " + r.status));
    return data;
  }

  // إشعار المدير عند دخولي / إرسالي رسالة (الخادم يتحقق ويمنع التكرار)
  async function ping(type) {
    try {
      if (myRole === "admin") return;
      if (type === "entry" && myUserId === ASSISTANT_ID) return;
      await api("/api/notify", { type: type });
    } catch (_) { /* صامت: الإشعار لا يعطّل الموقع أبداً */ }
  }
  window.NotifyPro = Object.assign({}, window.NotifyPro || {}, { ping: ping });

  let initDoneFor = null;
  async function initRoleAndEntry(userId) {
    if (initDoneFor === userId) return;
    initDoneFor = userId;
    myUserId = userId;
    try {
      const { data } = await sb.from("profiles").select("role").eq("id", userId).maybeSingle();
      myRole = data ? data.role : null;
    } catch (_) {}
    if (myRole === "admin") { showAdminButton(); return; }
    showUserPushButton();
    if (!entryPinged && !sessionStorage.getItem("chatpro_entry_pinged")) {
      entryPinged = true;
      try { sessionStorage.setItem("chatpro_entry_pinged", "1"); } catch (_) {}
      ping("entry");
    }
  }

  // ===== إشعار داخلي داخل الموقع عند وصول رسالة (للمدير والمستخدمين) =====
  let meId = null, msgChannel = null;
  const memberCache = {};   // convId -> وقت التأكد من العضوية
  const senderCache = {};   // senderId -> {name, blocked}
  const mutedConvs = function () {
    try { return JSON.parse(localStorage.getItem("chatpro_muted_convs") || "[]"); } catch (_) { return []; }
  };
  function showToast(title, bodyText, convId) {
    let box = document.getElementById("inAppToastBox");
    if (!box) {
      box = document.createElement("div");
      box.id = "inAppToastBox";
      box.style.cssText = "position:fixed;top:calc(env(safe-area-inset-top,0px) + 10px);right:10px;left:10px;z-index:10000;display:flex;flex-direction:column;gap:8px;pointer-events:none";
      document.body.appendChild(box);
    }
    const el = document.createElement("div");
    el.style.cssText = "pointer-events:auto;background:var(--color-surface,#fff);color:var(--color-text,#222);border:1px solid var(--color-border,#ddd);border-inline-start:4px solid #7c3aed;border-radius:14px;padding:10px 12px;box-shadow:0 8px 24px rgba(0,0,0,.18);cursor:pointer;font-family:inherit;animation:none";
    el.innerHTML = '<div style="font-weight:800;font-size:14px"></div>' +
      '<div style="font-size:13px;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"></div>' +
      '<div style="display:flex;gap:8px;margin-top:6px">' +
      '<button data-act="open" style="border:0;border-radius:8px;padding:4px 10px;background:#7c3aed;color:#fff;font-family:inherit;cursor:pointer">فتح المحادثة</button>' +
      '<button data-act="mute" style="border:0;border-radius:8px;padding:4px 10px;background:rgba(127,127,127,.15);font-family:inherit;cursor:pointer">🔕 كتم هذه المحادثة</button>' +
      '<button data-act="close" style="border:0;border-radius:8px;padding:4px 10px;background:none;font-family:inherit;cursor:pointer">✕</button></div>';
    el.children[0].textContent = title;
    el.children[1].textContent = bodyText;
    const dismiss = function () { el.remove(); };
    const timer = setTimeout(dismiss, 8000);
    el.onclick = function (e) {
      const act = e.target && e.target.dataset ? e.target.dataset.act : "";
      clearTimeout(timer);
      if (act === "mute") {
        const list = mutedConvs();
        if (!list.includes(convId)) list.push(convId);
        try { localStorage.setItem("chatpro_muted_convs", JSON.stringify(list)); } catch (_) {}
        dismiss(); return;
      }
      if (act === "close") { dismiss(); return; }
      dismiss();
      if (window.__appOpenChat) window.__appOpenChat(convId);
    };
    box.appendChild(el);
    while (box.children.length > 3) box.firstChild.remove();
  }
  async function onNewMessage(row) {
    try {
      if (!row || !meId || row.sender_id === meId) return;               // رسائلي أنا
      if (window.__chatOpenConvId && window.__chatOpenConvId === row.conversation_id) return; // المحادثة المفتوحة
      if (mutedConvs().includes(row.conversation_id)) return;            // مكتومة
      // تأكد أني عضو في المحادثة وأن المرسل غير محظور/محذوف (بالتوازي ومع تخزين مؤقت)
      const memberKnown = memberCache[row.conversation_id] && (Date.now() - memberCache[row.conversation_id] < 300000);
      const senderKnown = senderCache[row.sender_id];
      const jobs = [];
      if (!memberKnown) jobs.push(sb.from("conversation_members").select("conversation_id")
        .eq("conversation_id", row.conversation_id).eq("user_id", meId).maybeSingle());
      if (!senderKnown) jobs.push(sb.from("profiles").select("display_name,is_banned,is_deleted")
        .eq("id", row.sender_id).maybeSingle());
      const res = await Promise.all(jobs);
      let idx = 0;
      if (!memberKnown) {
        const mem = res[idx++];
        if (mem.error || !mem.data) return;
        memberCache[row.conversation_id] = Date.now();
      }
      let senderName = "مستخدم";
      if (senderKnown) {
        if (senderKnown.blocked) return;
        senderName = senderKnown.name;
      } else {
        const prof = res[idx];
        if (prof && prof.data) {
          const blocked = !!(prof.data.is_banned || prof.data.is_deleted);
          senderCache[row.sender_id] = { name: prof.data.display_name || senderName, blocked: blocked };
          if (blocked) return;
          senderName = senderCache[row.sender_id].name;
        }
      }
      const preview = row.body ? String(row.body).slice(0, 90) : "📎 مرفق";
      showToast("💬 رسالة جديدة من " + senderName, preview, row.conversation_id);
    } catch (_) {}
  }

  // ===== إشعار داخل التطبيق عند إضافة شيء في أي قسم =====
  const SECTION_TABLES = {
    memories:{sec:"memories",icon:"📸",name:"الذكريات",item:"ذكرى جديدة"},
    story_chapters:{sec:"story",icon:"📖",name:"قصتنا",item:"فصل جديد"},
    special_dates:{sec:"special_dates",icon:"✨",name:"تواريخنا",item:"تاريخ جديد"},
    surprises:{sec:"surprise",icon:"🎁",name:"صندوق المفاجآت",item:"مفاجأة جديدة",lock:"reveal_at"},
    time_capsules:{sec:"time_capsule",icon:"⏳",name:"الكبسولة الزمنية",item:"كبسولة جديدة",lock:"unlock_at"},
    daily_messages:{sec:"daily",icon:"💌",name:"الرسالة اليومية",item:"رسالة يومية جديدة",lockDate:"scheduled_for"},
    future_goals:{sec:"future",icon:"🌟",name:"مستقبلنا",item:"هدف جديد"},
    shared_notes:{sec:"shared",icon:"📝",name:"المساحة المشتركة",item:"ملاحظة جديدة"},
    calendar_events:{sec:"calendar",icon:"📅",name:"التقويم",item:"موعد جديد"},
    guide_items:{sec:"guide",icon:"🧭",name:"الدليل",item:"بطاقة جديدة"},
    quick_links:{sec:"quick_links",icon:"🔗",name:"روابطي",item:"رابط جديد"}
  };
  function creatorOf(row){ return row.created_by || row.author_id || row.owner_id || row.updated_by || null; }
  function isLocked(cfg,row){
    if (cfg.lock && row[cfg.lock]) return new Date(row[cfg.lock]).getTime() > Date.now();
    if (cfg.lockDate && row[cfg.lockDate]) return String(row[cfg.lockDate]).slice(0,10) > new Date().toISOString().slice(0,10);
    return false;
  }
  function showSectionToast(title, bodyText, secId){
    let box=document.getElementById("inAppToastBox");
    if(!box){box=document.createElement("div");box.id="inAppToastBox";box.style.cssText="position:fixed;top:calc(env(safe-area-inset-top,0px) + 10px);right:10px;left:10px;z-index:10000;display:flex;flex-direction:column;gap:8px;pointer-events:none";document.body.appendChild(box);}
    const el=document.createElement("div");
    el.style.cssText="pointer-events:auto;background:var(--color-surface,#fff);color:var(--color-text,#222);border:1px solid var(--color-border,#ddd);border-inline-start:4px solid #7c3aed;border-radius:14px;padding:10px 12px;box-shadow:0 8px 24px rgba(0,0,0,.18);cursor:pointer;font-family:inherit";
    el.innerHTML='<div style="font-weight:800;font-size:14px"></div><div style="font-size:13px;opacity:.85"></div>';
    el.children[0].textContent=title; el.children[1].textContent=bodyText;
    const timer=setTimeout(function(){el.remove();},9000);
    el.onclick=function(){clearTimeout(timer);el.remove();location.hash="#/section/"+encodeURIComponent(secId);};
    box.appendChild(el); while(box.children.length>3)box.firstChild.remove();
  }
  async function onSectionInsert(table,row){
    try{
      if(!row||!meId)return;
      const cfg=SECTION_TABLES[table]; if(!cfg)return;
      const creator=creatorOf(row);
      if(creator===meId){ // أنا المُضيف: اطلب من الخادم إشعار دفع للمستلم/المشتركين
        api("/api/notify",{type:"section_add",table:table,id:String(row.id)}).catch(function(){});
        return;
      }
      if(row.recipient_id && row.recipient_id!==meId) return; // موجّه لغيري: لا علم لي به
      // رسالة يومية بلا مستلم من مستخدم: ليحيى وحده، لا إشعار لغيره
      if(table==="daily_messages" && !row.recipient_id && creator!=="069e6836-c0c7-40c9-a22f-81299ee92b10" && meId!=="069e6836-c0c7-40c9-a22f-81299ee92b10") return;
      if(row.is_admin_only && myRole!=="admin") return;
      let name="مستخدم";
      if(creator){
        if(senderCache[creator]) name=senderCache[creator].name;
        else{
          const pr=await sb.from("profiles").select("display_name").eq("id",creator).maybeSingle();
          if(pr.data&&pr.data.display_name)name=pr.data.display_name;
          senderCache[creator]={name:name,blocked:false};
        }
      }
      if(isLocked(cfg,row)){
        showSectionToast(cfg.icon+" شيء جديد بانتظارك في "+cfg.name,
          "أضاف "+name+" "+cfg.item+" 🔒 لم يحن وقتها بعد… تحمّس للانتظار ✨",cfg.sec);
      }else{
        const t=row.title?(" «"+String(row.title).slice(0,60)+"»"):"";
        showSectionToast(cfg.icon+" "+cfg.item+" في "+cfg.name,
          "أضاف "+name+t+" — اضغط لمشاهدتها",cfg.sec);
      }
      if(window.NotifyPro&&window.NotifyPro.refresh)window.NotifyPro.refresh();
    }catch(_){}
  }
  // زر تفعيل إشعارات الدفع لغير المدير
  function showUserPushButton(){
    if(document.getElementById("userPushBtn")||document.getElementById("notifyAdminBtn"))return;
    const nav=document.querySelector(".drawer-nav"); if(!nav)return;
    const btn=document.createElement("button");btn.className="drawer-item";btn.id="userPushBtn";
    btn.innerHTML="🔔 تفعيل إشعارات الموقع";
    btn.onclick=async function(){
      try{
        if(!("serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window))
          throw new Error("ثبّت الموقع على الشاشة الرئيسية وافتحه من الأيقونة أولاً");
        const st=await api("/api/notify",{type:"push_status"});
        if(!st.vapid_public)throw new Error("الإشعارات غير مهيأة بعد");
        const perm=await Notification.requestPermission();
        if(perm!=="granted")throw new Error("لم تسمح بالإشعارات");
        const reg=await navigator.serviceWorker.ready;
        const sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64uBytes(st.vapid_public)});
        await api("/api/notify",{type:"save_push",subscription:sub.toJSON()});
        btn.innerHTML="🔔 إشعارات الموقع مفعّلة ✅";
      }catch(e){alert(e.message||e);}
    };
    const logout=nav.querySelector('[data-nav="logout"]');
    if(logout)nav.insertBefore(btn,logout);else nav.appendChild(btn);
  }
  function startInternalNotifications(userId) {
    if (meId === userId && msgChannel) return;
    meId = userId;
    if (msgChannel) { try { sb.removeChannel(msgChannel); } catch (_) {} }
    msgChannel = sb.channel("inapp_msg_notify_" + userId);
    msgChannel.on("postgres_changes",
      { event: "INSERT", schema: "public", table: "messages" },
      function (payload) { onNewMessage(payload && payload.new); });
    Object.keys(SECTION_TABLES).forEach(function(tbl){
      msgChannel.on("postgres_changes",{event:"INSERT",schema:"public",table:tbl},
        function(payload){onSectionInsert(tbl,payload&&payload.new);});
    });
    msgChannel.subscribe();
  }
  sb.auth.onAuthStateChange(function (_event, session) {
    if (session && session.user) { initRoleAndEntry(session.user.id); startInternalNotifications(session.user.id); }
  });
  sb.auth.getSession().then(function (res) {
    const s = res && res.data ? res.data.session : null;
    if (s && s.user) { initRoleAndEntry(s.user.id); startInternalNotifications(s.user.id); }
  }).catch(function () {});

  // ===== واجهة الإعداد للمدير =====
  function showAdminButton() {
    if (document.getElementById("notifyAdminBtn")) return;
    const nav = document.querySelector(".drawer-nav");
    if (!nav) return;
    const btn = document.createElement("button");
    btn.className = "drawer-item";
    btn.id = "notifyAdminBtn";
    btn.innerHTML = "🔔 الإشعارات";
    btn.onclick = openPanel;
    const logout = nav.querySelector('[data-nav="logout"]');
    if (logout) nav.insertBefore(btn, logout); else nav.appendChild(btn);
  }

  function line(ok, text) {
    return '<div style="display:flex;gap:8px;align-items:center;margin:6px 0">' +
      '<span>' + (ok ? "✅" : "⬜") + '</span><span>' + text + "</span></div>";
  }

  async function openPanel() {
    var _sd=document.getElementById("sideDrawer"); if(_sd)_sd.classList.remove("open");
    var _do=document.getElementById("drawerOverlay"); if(_do)_do.classList.add("hidden");
    let ov = document.getElementById("notifyPanelOverlay");
    if (ov) ov.remove();
    ov = document.createElement("div");
    ov.id = "notifyPanelOverlay";
    ov.style.cssText = "position:fixed;top:0;right:0;bottom:0;left:0;background:rgba(0,0,0,.45);z-index:9999;display:flex;align-items:flex-end;justify-content:center";
    ov.innerHTML =
      '<div style="background:var(--color-surface,#fff);color:var(--color-text,#222);width:100%;max-width:520px;max-height:88vh;overflow:auto;border-radius:18px 18px 0 0;padding:18px;font-family:inherit">' +
      '<div style="display:flex;justify-content:space-between;align-items:center">' +
      '<h3 style="margin:0">🔔 إشعارات دخول ورسائل موقعك</h3>' +
      '<button id="npClose" style="border:0;background:none;font-size:20px;cursor:pointer">✕</button></div>' +
      '<div id="npBody" style="margin-top:10px;line-height:1.9">جارٍ فحص الحالة…</div></div>';
    document.body.appendChild(ov);
    ov.querySelector("#npClose").onclick = function () { ov.remove(); };
    ov.addEventListener("click", function (e) { if (e.target === ov) ov.remove(); });
    await renderPanel(ov);
  }

  async function renderPanel(ov) {
    const body = ov.querySelector("#npBody");
    let st;
    try { st = await api("/api/notify-admin", { action: "status" }); }
    catch (e) { body.textContent = "تعذّر فحص الحالة: " + e.message; return; }
    const standalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
    const pushSupported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    body.innerHTML =
      "<h4 style='margin:8px 0 2px'>📱 إشعارات الموقع نفسه</h4>" +
      line(!!st.vapid_public, "مفتاح الإشعارات مولّد") +
      line(st.vapid_secret, "السر VAPID_PRIVATE_KEY مضاف في Cloudflare") +
      line(standalone, "الموقع مثبّت على الشاشة الرئيسية" + (standalone ? "" : " (على آيفون: شارك ← إضافة إلى الشاشة الرئيسية، ثم افتحه من الأيقونة)")) +
      line(st.push_subscriptions > 0, "هذا الجهاز/أجهزة مشتركة: " + st.push_subscriptions) +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0">' +
      '<button class="btn-primary" id="npGenKey">' + (st.vapid_public ? "1️⃣ إعادة توليد مفتاح جديد" : "1️⃣ توليد مفتاح الإشعارات") + '</button>' +
      '<button class="btn-primary" id="npSubscribe" ' + (pushSupported ? "" : "disabled") + '>تفعيل إشعارات هذا الجهاز</button>' +
      "</div><div id='npKeyBox'></div>" +
      (pushSupported ? "" : "<div>⚠️ هذا المتصفح لا يدعم إشعارات الويب هنا؛ ثبّت الموقع على الشاشة الرئيسية وافتحه من الأيقونة.</div>") +
      "<h4 style='margin:14px 0 2px'>✈️ إشعارات تيليجرام</h4>" +
      line(st.telegram_token, "السر TELEGRAM_BOT_TOKEN مضاف في Cloudflare") +
      line(st.telegram_chat, "محادثتك مع البوت مربوطة") +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0">' +
      '<button class="btn-primary" id="npDiscover">ربط محادثتي مع البوت</button></div>' +
      "<div id='npChats'></div>" +
      "<div style='font-size:13px;opacity:.85'>إنشاء البوت: افتح تيليجرام وابحث عن <b>@BotFather</b> ← أرسل <b>/newbot</b> ← اختر اسماً واسم مستخدم ينتهي بـ bot ← انسخ التوكن والصقه سراً في Cloudflare باسم <b>TELEGRAM_BOT_TOKEN</b> (لا ترسله في المحادثة). ثم افتح بوتك وأرسل له أي رسالة، وارجع هنا واضغط «ربط محادثتي».</div>" +
      '<div style="margin-top:14px"><button class="btn-primary" id="npTest">🔔 إرسال إشعار تجريبي</button> <span id="npMsg"></span></div>';

    const msg = function (t) { const m = ov.querySelector("#npMsg"); if (m) m.textContent = t; };
    const genBtn = ov.querySelector("#npGenKey");
    if (genBtn) genBtn.onclick = async function () {
      const keyBox = ov.querySelector("#npKeyBox");
      genBtn.disabled = true;
      keyBox.innerHTML = "<div style='margin:6px 0'>⏳ جارٍ توليد المفتاح…</div>";
      try {
        if (!window.crypto || !crypto.subtle) throw new Error("متصفحك لا يدعم توليد المفاتيح هنا؛ افتح الموقع من رابطه https في متصفح الهاتف");
        const pair = await crypto.subtle.generateKey(
          { name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
        const pub = await crypto.subtle.exportKey("raw", pair.publicKey);
        const jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
        if (!jwk.d) throw new Error("لم يُولَّد السر؛ أعد المحاولة");
        await api("/api/notify-admin", { action: "save-vapid-public", vapid_public: b64u(pub) });
        st.vapid_public = b64u(pub);
        keyBox.innerHTML =
          "<div style='background:rgba(124,58,237,.08);border-radius:12px;padding:10px'>" +
          "✅ <b>تم توليد المفتاح وحفظه.</b> انسخ هذا السر الآن (يظهر مرة واحدة) والصقه في Cloudflare ← Workers ← yehya-chat ← Settings ← Variables and Secrets ← Add ← Secret، الاسم <b>VAPID_PRIVATE_KEY</b>، ثم Deploy. لا ترسله في المحادثة:" +
          "<textarea id='npSecret' readonly rows='2' style='width:100%;margin-top:6px;direction:ltr'>" + jwk.d + "</textarea>" +
          "<button class='btn-primary' id='npCopySecret' style='margin-top:6px'>📋 نسخ السر</button> <span id='npCopyMsg'></span></div>";
        const copyBtn = keyBox.querySelector("#npCopySecret");
        copyBtn.onclick = async function () {
          const ta = keyBox.querySelector("#npSecret");
          const cm = keyBox.querySelector("#npCopyMsg");
          try { await navigator.clipboard.writeText(ta.value); cm.textContent = "تم النسخ ✅"; }
          catch (_) {
            ta.focus(); ta.select();
            try { document.execCommand("copy"); cm.textContent = "تم النسخ ✅"; }
            catch (__) { cm.textContent = "حدّد النص وانسخه يدوياً"; }
          }
        };
        keyBox.scrollIntoView({ behavior: "smooth", block: "center" });
        msg("تم توليد المفتاح ✅ انسخ السر وأضفه في Cloudflare");
      } catch (e) {
        keyBox.innerHTML = "<div style='color:#c0392b;margin:6px 0'>⚠️ تعذّر التوليد: " + e.message + "</div>";
        msg("خطأ: " + e.message);
      } finally { genBtn.disabled = false; }
    };
    ov.querySelector("#npSubscribe").onclick = async function () {
      try {
        if (!st.vapid_public) { msg("ولّد المفتاح أولاً"); return; }
        if (!st.vapid_secret) { msg("أضف السر في Cloudflare أولاً ثم أعد فتح هذه اللوحة"); return; }
        const perm = await Notification.requestPermission();
        if (perm !== "granted") { msg("لم تسمح بالإشعارات"); return; }
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true, applicationServerKey: b64uBytes(st.vapid_public)
        });
        const res = await api("/api/notify-admin",
          { action: "save-subscription", subscription: sub.toJSON() });
        msg("تم تفعيل إشعارات هذا الجهاز ✅ (" + res.subscriptions + ")");
        renderPanel(ov);
      } catch (e) { msg("خطأ: " + e.message); }
    };
    ov.querySelector("#npDiscover").onclick = async function () {
      try {
        const res = await api("/api/notify-admin", { action: "discover-telegram" });
        const box = ov.querySelector("#npChats");
        if (!res.chats.length) {
          box.textContent = "لا محادثات بعد: افتح بوتك في تيليجرام وأرسل له أي رسالة ثم أعد المحاولة.";
          return;
        }
        box.innerHTML = res.chats.map(function (c) {
          return '<button class="btn-primary" data-chat="' + c.id + '" style="margin:4px">' +
            "ربط محادثة " + (c.name || c.id) + "</button>";
        }).join("");
        box.querySelectorAll("[data-chat]").forEach(function (b) {
          b.onclick = async function () {
            await api("/api/notify-admin", { action: "save-chat-id", chat_id: b.dataset.chat });
            msg("تم ربط تيليجرام ✅");
            renderPanel(ov);
          };
        });
      } catch (e) { msg("خطأ: " + e.message); }
    };
    ov.querySelector("#npTest").onclick = async function () {
      try {
        msg("جارٍ الإرسال…");
        const res = await api("/api/notify-admin", { action: "test" });
        msg("تيليجرام: " + (res.telegram.ok ? "✅" : "⬜ " + (res.telegram.why || "")) +
            " | إشعارات الموقع: " + (res.push.ok ? "✅" : "⬜ " + (res.push.why || "")));
      } catch (e) { msg("خطأ: " + e.message); }
    };
  }
})();
