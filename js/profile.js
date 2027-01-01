// ============================================================================
// js/profile.js — الملف الشخصي (صورة، غلاف، خلفية محادثة، حالة مزاجية، وصف)
// ============================================================================
(function () {
  "use strict";
  if (window.__PROFILE_PRO_LOADED__) return;
  window.__PROFILE_PRO_LOADED__ = true;
  if (!window.APP_CONFIG || !window.supabase) return;

  const cfg = window.APP_CONFIG;
  const sb = (window.ChatProSB || window.supabase.createClient(cfg.supabase.url, cfg.supabase.key));

  if (!document.getElementById("profile-pro-styles")) {
    const style = document.createElement("style");
    style.id = "profile-pro-styles";
    style.textContent = `
      .pr-wrap { display:flex; flex-direction:column; gap:14px; width:100%; min-width:0; }
      .pr-cover { width:100%; height:170px; border-radius:18px; background:linear-gradient(135deg,#7c3aed,#ec4899); position:relative; overflow:hidden; background-size:cover; background-position:center; box-shadow:var(--shadow-md); }
      .pr-cover-ph { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; color:#fff; font-size:12px; opacity:.9; font-weight:600; text-align:center; padding:20px; }
      .pr-cover-edit { position:absolute; bottom:10px; left:10px; width:38px; height:38px; border-radius:50%; border:none; background:rgba(255,255,255,.92); cursor:pointer; font-size:16px; box-shadow:var(--shadow-sm); display:flex; align-items:center; justify-content:center; }
      .pr-header { display:flex; align-items:flex-start; gap:14px; margin-top:-46px; padding:0 14px; position:relative; z-index:2; }
      .pr-avatar { width:88px; height:88px; border-radius:50%; background:var(--color-brand-gradient); color:#fff; display:flex; align-items:center; justify-content:center; font-weight:800; font-size:30px; border:4px solid var(--color-bg); background-size:cover; background-position:center; flex-shrink:0; box-shadow:var(--shadow-md); cursor:pointer; }
      .pr-info { flex:1; min-width:0; padding-top:50px; }
      .pr-name { font-size:18px; font-weight:800; color:var(--color-text); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
      .pr-role { font-size:11px; color:var(--color-text-muted); margin-top:2px; }
      .pr-mood-line { font-size:13px; font-weight:700; color:var(--color-brand-primary); margin-top:4px; }
      .pr-bio { background:var(--color-surface); border:1px solid var(--color-border); border-radius:14px; padding:12px; font-size:13px; color:var(--color-text); white-space:pre-wrap; line-height:1.7; box-shadow:var(--shadow-sm); }
      .pr-bio-empty { color:var(--color-text-muted); font-style:italic; }
      .pr-actions { display:flex; gap:8px; }
      .pr-edit-btn { flex:1; padding:12px; font-size:14px; border-radius:12px; }
      .pr-stats { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; }
      .pr-stat { background:var(--color-surface); border:1px solid var(--color-border); border-radius:14px; padding:14px; text-align:center; box-shadow:var(--shadow-sm); }
      .pr-stat-val { font-size:18px; font-weight:800; color:var(--color-text); }
      .pr-stat-lbl { font-size:11px; color:var(--color-text-muted); margin-top:2px; }
      .pr-modal-overlay { position:fixed; inset:0; background:rgba(15,23,42,.55); z-index:500; display:flex; align-items:flex-start; justify-content:center; padding:16px; overflow-y:auto; }
      .pr-modal { background:var(--color-surface); width:100%; max-width:460px; border-radius:20px; padding:16px; box-shadow:var(--shadow-lg); margin:auto; }
      .pr-modal h3 { font-size:17px; font-weight:800; margin:0 0 12px; }
      .pr-field { margin-bottom:12px; }
      .pr-field label { display:block; font-size:12px; font-weight:700; color:var(--color-text-muted); margin-bottom:4px; }
      .pr-field input[type="text"], .pr-field textarea { width:100%; padding:10px 12px; border:1.5px solid var(--color-border); border-radius:10px; background:var(--color-surface); font-family:inherit; font-size:13px; color:var(--color-text); outline:none; }
      .pr-field textarea { min-height:70px; resize:vertical; }
      .pr-field input[type="file"] { width:100%; padding:8px; border:1.5px dashed var(--color-border); border-radius:10px; background:var(--color-surface); font-family:inherit; font-size:12px; }
      .pr-preview { margin-top:6px; border-radius:12px; overflow:hidden; max-height:120px; }
      .pr-preview img { width:100%; height:120px; object-fit:cover; display:block; }
      .pr-preview-avatar { margin-top:6px; border-radius:50%; overflow:hidden; width:80px; height:80px; }
      .pr-preview-avatar img { width:100%; height:100%; object-fit:cover; display:block; }
      .pr-remove-img { margin-top: 6px; display: inline-flex; align-items: center; gap: 4px; padding: 6px 10px; border-radius: 8px; border: 1px solid #fecaca; background: #fee2e2; color: #991b1b; font-family: inherit; font-size: 11px; font-weight: 700; cursor: pointer; }
      .pr-mood-grid { display:grid; grid-template-columns:repeat(8,1fr); gap:6px; margin-bottom:6px; }
      .pr-mood-opt { padding:5px 2px; border:1.5px solid var(--color-border); border-radius:10px; background:var(--color-surface); font-size:17px; cursor:pointer; text-align:center; transition:border-color .15s; }
      .pr-mood-opt.selected { border-color:var(--color-brand-primary); background:var(--color-brand-primary); color:#fff; }
      .pr-modal-actions { display:flex; gap:8px; margin-top:14px; }
      .pr-modal-actions .btn-primary { flex:1; padding:12px; }
      .pr-modal-actions .btn-secondary { flex:1; }
    `;
    document.head.appendChild(style);
  }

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
  function toast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(el._timer);
    el._timer = setTimeout(function () { el.classList.add("hidden"); }, 2600);
  }
  function fmtBytes(b) {
    b = Number(b || 0);
    if (b < 1024) return b + " B";
    if (b < 1024 * 1024) return (b / 1024).toFixed(1) + " KB";
    if (b < 1024 * 1024 * 1024) return (b / (1024 * 1024)).toFixed(1) + " MB";
    return (b / (1024 * 1024 * 1024)).toFixed(2) + " GB";
  }
  function closeOverlay() {
    const ov = document.querySelector(".pr-modal-overlay");
    if (ov) ov.remove();
  }

  const MOOD_EMOJIS = ["😊","😍","🥰","😎","🤔","😴","😢","😡","🥳","💪","😋","🤗","🤩","😌","🌸","💗"];

  let rootRef = null;
  let ctxRef = null;
  let currentProfile = null;

  async function loadMyProfile() {
    const uid = ctxRef.state.user.id;
    const { data, error } = await sb.from("profiles").select("*").eq("id", uid).maybeSingle();
    if (error) { toast("خطأ: " + error.message); return null; }
    currentProfile = data;
    return data;
  }

  async function loadStats() {
    const uid = ctxRef.state.user.id;
    const [msgRes, memRes, mediaRes, devRes] = await Promise.all([
      sb.from("messages").select("id", { count: "exact", head: true }).eq("sender_id", uid),
      sb.from("memories").select("id", { count: "exact", head: true }).eq("created_by", uid),
      sb.from("media").select("size_bytes").eq("owner_id", uid),
      sb.from("user_devices").select("id", { count: "exact", head: true }).eq("user_id", uid)
    ]);
    const rows = mediaRes.data || [];
    return {
      messages: msgRes.count || 0,
      memories: memRes.count || 0,
      mediaCount: rows.length,
      mediaBytes: rows.reduce(function (s, m) { return s + Number(m.size_bytes || 0); }, 0),
      devices: devRes.count || 0
    };
  }

  async function renderAll() {
    if (!rootRef) return;
    rootRef.innerHTML = `<div class="panel"><p>جاري تحميل الملف الشخصي...</p></div>`;
    const p = await loadMyProfile();
    if (!p) { rootRef.innerHTML = `<div class="panel"><h3>خطأ</h3><p>تعذّر جلب البيانات.</p></div>`; return; }
    const stats = await loadStats();
    renderUI(p, stats);
  }

  function renderUI(p, stats) {
    const initial = (p.display_name || p.username || ctxRef.state.user.email || "U")[0].toUpperCase();
    const cover = p.cover_url || null;
    const avatar = p.avatar_url || null;
    const moodEmoji = p.mood_emoji || "";
    const moodText = p.mood || "";
    const bio = p.bio || "";
    const displayName = p.display_name || "بدون اسم";
    const roleLabel = p.role === "admin" ? "مدير النظام" : (p.role === "guest" ? "زائر" : "عضو");

    rootRef.innerHTML = `
      <div class="pr-wrap">
        <div class="pr-cover" style="${cover ? `background-image:url('${esc(safeUrl(cover))}');` : ''}">
          ${!cover ? '<div class="pr-cover-ph">📷 اضغط على الكاميرا لإضافة غلاف لملفك</div>' : ''}
          <button class="pr-cover-edit" id="prEditCoverBtn" title="تعديل الغلاف">📷</button>
        </div>

        <div class="pr-header">
          <div class="pr-avatar" id="prAvatarBox" style="${avatar ? `background-image:url('${esc(safeUrl(avatar))}');` : ''}">
            ${avatar ? '' : esc(initial)}
          </div>
          <div class="pr-info">
            <div class="pr-name">${esc(displayName)}</div>
            <div class="pr-role">${esc(roleLabel)}</div>
            ${(moodEmoji || moodText) ? `<div class="pr-mood-line">${esc(moodEmoji)} ${esc(moodText)}</div>` : ''}
          </div>
        </div>

        ${bio
          ? `<div class="pr-bio">${esc(bio)}</div>`
          : `<div class="pr-bio pr-bio-empty">لا يوجد وصف شخصي بعد — اضغط تعديل لإضافة وصف.</div>`}

        <div class="pr-actions">
          <button class="btn-primary pr-edit-btn" id="prEditBtn">✏️ تعديل الملف الشخصي</button>
        </div>

        <div class="pr-stats">
          <div class="pr-stat"><div class="pr-stat-val">${stats.messages}</div><div class="pr-stat-lbl">رسالة أرسلتها</div></div>
          <div class="pr-stat"><div class="pr-stat-val">${stats.memories}</div><div class="pr-stat-lbl">ذكرى أضفتها</div></div>
          <div class="pr-stat"><div class="pr-stat-val">${stats.mediaCount}</div><div class="pr-stat-lbl">ملف وسائط</div></div>
          <div class="pr-stat"><div class="pr-stat-val">${fmtBytes(stats.mediaBytes)}</div><div class="pr-stat-lbl">حجم الوسائط</div></div>
        </div>
      </div>
    `;

    const editBtn = rootRef.querySelector("#prEditBtn");
    if (editBtn) editBtn.onclick = function () { openEditModal(p); };
    const coverBtn = rootRef.querySelector("#prEditCoverBtn");
    if (coverBtn) coverBtn.onclick = function () { openEditModal(p); };
    const avatarBox = rootRef.querySelector("#prAvatarBox");
    if (avatarBox) avatarBox.onclick = function () { openEditModal(p); };
  }

  function openEditModal(p) {
    closeOverlay();
    const overlay = document.createElement("div");
    overlay.className = "pr-modal-overlay";
    overlay.innerHTML = `
      <div class="pr-modal">
        <h3>✏️ تعديل الملف الشخصي</h3>

        <div class="pr-field">
          <label>الاسم الظاهر</label>
          <input type="text" id="prEdName" value="${esc(p.display_name || "")}" placeholder="اسمك الظاهر">
        </div>

        <div class="pr-field">
          <label>📝 وصف شخصي (نبذة عنك)</label>
          <textarea id="prEdBio" placeholder="اكتب شيئاً جميلاً عن نفسك...">${esc(p.bio || "")}</textarea>
        </div>

        <div class="pr-field">
          <label>😊 الحالة المزاجية</label>
          <div class="pr-mood-grid" id="prMoodGrid">
            ${MOOD_EMOJIS.map(function (e) {
              return `<button type="button" class="pr-mood-opt ${p.mood_emoji === e ? "selected" : ""}" data-emoji="${e}">${e}</button>`;
            }).join("")}
          </div>
          <input type="text" id="prEdMoodEmoji" value="${esc(p.mood_emoji || "")}" placeholder="أو الصق إيموجي مخصص (اختياري)" maxlength="8">
          <input type="text" id="prEdMoodText" value="${esc(p.mood || "")}" placeholder="مثال: سعيد، مشغول، بحبك..." maxlength="50" style="margin-top:6px;">
        </div>

        <div class="pr-field">
          <label>🖼️ الصورة الرمزية</label>
          <input type="file" id="prEdAvatar" accept="image/*">
          <div class="pr-preview-avatar" id="prAvatarPreview">
            ${p.avatar_url ? `<img src="${esc(safeUrl(p.avatar_url))}" alt="">` : ""}
          </div>
          <button type="button" class="pr-remove-img" id="prRemoveAvatar" style="${p.avatar_url ? '' : 'display:none;'}">🗑️ إزالة الصورة الرمزية</button>
        </div>

        <div class="pr-field">
          <label>🎨 صورة الغلاف</label>
          <input type="file" id="prEdCover" accept="image/*">
          <div class="pr-preview" id="prCoverPreview">
            ${p.cover_url ? `<img src="${esc(safeUrl(p.cover_url))}" alt="">` : ""}
          </div>
          <button type="button" class="pr-remove-img" id="prRemoveCover" style="${p.cover_url ? '' : 'display:none;'}">🗑️ إزالة الغلاف</button>
        </div>

        <div class="pr-field">
          <label>💬 خلفية المحادثات (تظهر في كل محادثاتك)</label>
          <input type="file" id="prEdChatBg" accept="image/*">
          <div class="pr-preview" id="prChatBgPreview">
            ${p.chat_bg_url ? `<img src="${esc(safeUrl(p.chat_bg_url))}" alt="">` : ""}
          </div>
          <button type="button" class="pr-remove-img" id="prRemoveChatBg" style="${p.chat_bg_url ? '' : 'display:none;'}">🗑️ إزالة خلفية المحادثة</button>
        </div>

        <div class="pr-modal-actions">
          <button class="btn-primary" id="prEdSave">💾 حفظ</button>
          <button class="btn-secondary" id="prEdCancel">إلغاء</button>
        </div>
      </div>
    `;
    overlay.onclick = function (e) { if (e.target === overlay) closeOverlay(); };
    overlay.querySelector("#prEdCancel").onclick = closeOverlay;

    overlay.querySelectorAll(".pr-mood-opt").forEach(function (b) {
      b.onclick = function () {
        const em = b.getAttribute("data-emoji");
        overlay.querySelectorAll(".pr-mood-opt").forEach(function (x) { x.classList.remove("selected"); });
        b.classList.add("selected");
        overlay.querySelector("#prEdMoodEmoji").value = em;
      };
    });

    let avatarFile = null, coverFile = null, chatBgFile = null;
    let removeAvatar = false, removeCover = false, removeChatBg = false;
    const maxSize = 10 * 1024 * 1024;

    function clearPreview(previewId) {
      const el = overlay.querySelector("#" + previewId);
      if (el) el.innerHTML = "";
    }

    const avatarInput = overlay.querySelector("#prEdAvatar");
    avatarInput.onchange = function () {
      const f = avatarInput.files && avatarInput.files[0];
      if (!f) { avatarFile = null; return; }
      if (f.size > maxSize) { toast("الصورة كبيرة جداً (الحد 10 ميجا)"); avatarInput.value = ""; return; }
      avatarFile = f; removeAvatar = false;
      overlay.querySelector("#prAvatarPreview").innerHTML = `<img src="${URL.createObjectURL(f)}" alt="">`;
      overlay.querySelector("#prRemoveAvatar").style.display = "inline-flex";
    };
    overlay.querySelector("#prRemoveAvatar").onclick = function () {
      avatarFile = null; removeAvatar = true;
      avatarInput.value = "";
      clearPreview("prAvatarPreview");
      overlay.querySelector("#prRemoveAvatar").style.display = "none";
    };

    const coverInput = overlay.querySelector("#prEdCover");
    coverInput.onchange = function () {
      const f = coverInput.files && coverInput.files[0];
      if (!f) { coverFile = null; return; }
      if (f.size > maxSize) { toast("الصورة كبيرة جداً (الحد 10 ميجا)"); coverInput.value = ""; return; }
      coverFile = f; removeCover = false;
      overlay.querySelector("#prCoverPreview").innerHTML = `<img src="${URL.createObjectURL(f)}" alt="">`;
      overlay.querySelector("#prRemoveCover").style.display = "inline-flex";
    };
    overlay.querySelector("#prRemoveCover").onclick = function () {
      coverFile = null; removeCover = true;
      coverInput.value = "";
      clearPreview("prCoverPreview");
      overlay.querySelector("#prRemoveCover").style.display = "none";
    };

    const chatBgInput = overlay.querySelector("#prEdChatBg");
    chatBgInput.onchange = function () {
      const f = chatBgInput.files && chatBgInput.files[0];
      if (!f) { chatBgFile = null; return; }
      if (f.size > maxSize) { toast("الصورة كبيرة جداً (الحد 10 ميجا)"); chatBgInput.value = ""; return; }
      chatBgFile = f; removeChatBg = false;
      overlay.querySelector("#prChatBgPreview").innerHTML = `<img src="${URL.createObjectURL(f)}" alt="">`;
      overlay.querySelector("#prRemoveChatBg").style.display = "inline-flex";
    };
    overlay.querySelector("#prRemoveChatBg").onclick = function () {
      chatBgFile = null; removeChatBg = true;
      chatBgInput.value = "";
      clearPreview("prChatBgPreview");
      overlay.querySelector("#prRemoveChatBg").style.display = "none";
    };

    const saveBtn = overlay.querySelector("#prEdSave");
    saveBtn.onclick = async function () {
      saveBtn.disabled = true;
      const oldTxt = saveBtn.textContent;
      try {
        const display_name = overlay.querySelector("#prEdName").value.trim();
        const bio = overlay.querySelector("#prEdBio").value.trim();
        const mood = overlay.querySelector("#prEdMoodText").value.trim();
        const mood_emoji = overlay.querySelector("#prEdMoodEmoji").value.trim();

        let avatar_url = p.avatar_url || null;
        let cover_url = p.cover_url || null;
        let chat_bg_url = p.chat_bg_url || null;

        if (removeAvatar) avatar_url = null;
        if (removeCover) cover_url = null;
        if (removeChatBg) chat_bg_url = null;

        if (avatarFile) {
          saveBtn.textContent = "جاري رفع الصورة الرمزية...";
          const u = await window.CLCloud.uploadAuto(avatarFile);
          avatar_url = u.url;
        }
        if (coverFile) {
          saveBtn.textContent = "جاري رفع الغلاف...";
          const u = await window.CLCloud.uploadAuto(coverFile);
          cover_url = u.url;
        }
        if (chatBgFile) {
          saveBtn.textContent = "جاري رفع خلفية المحادثة...";
          const u = await window.CLCloud.uploadAuto(chatBgFile);
          chat_bg_url = u.url;
        }

        saveBtn.textContent = "جاري الحفظ...";
        const { error } = await sb.from("profiles").update({
          display_name: display_name || null,
          bio: bio || null,
          mood: mood || null,
          mood_emoji: mood_emoji || null,
          avatar_url: avatar_url,
          cover_url: cover_url,
          chat_bg_url: chat_bg_url
        }).eq("id", ctxRef.state.user.id);

        if (error) throw error;

        closeOverlay();
        toast("تم حفظ الملف الشخصي ✅");

        await refreshUIAfterSave({
          display_name: display_name || null,
          bio: bio || null,
          mood: mood || null,
          mood_emoji: mood_emoji || null,
          avatar_url: avatar_url,
          cover_url: cover_url,
          chat_bg_url: chat_bg_url
        });
      } catch (err) {
        toast("خطأ: " + (err.message || err));
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = oldTxt;
      }
    };

    document.body.appendChild(overlay);
  }

  async function refreshUIAfterSave(updated) {
    if (ctxRef && ctxRef.state && ctxRef.state.profile) {
      ctxRef.state.profile = Object.assign({}, ctxRef.state.profile, updated);
    }
    const dName = document.getElementById("drawerUsername");
    if (dName) dName.textContent = updated.display_name || ctxRef.state.user.email;
    const dAv = document.getElementById("drawerAvatar");
    if (dAv) {
      if (updated.avatar_url) {
        dAv.innerHTML = `<img src="${esc(safeUrl(updated.avatar_url))}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`;
      } else {
        dAv.textContent = (updated.display_name || "U")[0].toUpperCase();
      }
    }
    const dMood = document.getElementById("drawerMood");
    if (dMood) {
      if (updated.mood_emoji || updated.mood) {
        dMood.textContent = ((updated.mood_emoji || "") + " " + (updated.mood || "")).trim();
        dMood.style.display = "block";
      } else {
        dMood.style.display = "none";
      }
    }
    const av = document.getElementById("avatarCircle");
    if (av) {
      if (updated.avatar_url) {
        av.innerHTML = `<img src="${esc(safeUrl(updated.avatar_url))}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`;
      } else {
        av.textContent = (updated.display_name || "U")[0].toUpperCase();
      }
    }
    await renderAll();
  }

  window.ProfilePro = {
    cleanup() { closeOverlay(); },
    async render(container, ctx) {
      rootRef = container;
      ctxRef = ctx;
      closeOverlay();
      await renderAll();
    }
  };
})();
