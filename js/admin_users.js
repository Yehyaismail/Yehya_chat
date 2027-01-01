// ============================================================================
// js/admin_users.js — إدارة المستخدمين + إعدادات البريد اليدوية
// ============================================================================
(function () {
  "use strict";

  if (window.__ADMIN_USERS_LOADED__) return;
  window.__ADMIN_USERS_LOADED__ = true;
  if (!window.APP_CONFIG || !window.supabase) return;

  const cfg = window.APP_CONFIG;
  const sb = (window.ChatProSB || window.supabase.createClient(cfg.supabase.url, cfg.supabase.key));

  if (!document.getElementById("admin-users-styles")) {
    const style = document.createElement("style");
    style.id = "admin-users-styles";
    style.textContent = `
      .au-wrap { display:flex; flex-direction:column; gap:12px; width:100%; min-width:0; }
      .au-section { background:var(--color-surface); border:1px solid var(--color-border); border-radius:16px; padding:14px; box-shadow:var(--shadow-sm); }
      .au-section h3 { font-size:15px; font-weight:800; margin:0 0 10px; color:var(--color-text); display:flex; align-items:center; gap:6px; }
      .au-user-card { border:1px solid var(--color-border); border-radius:12px; padding:12px; margin-bottom:10px; background:var(--color-surface-muted); }
      .au-user-top { display:flex; align-items:center; gap:10px; margin-bottom:8px; }
      .au-avatar { width:42px; height:42px; border-radius:50%; background:var(--color-brand-gradient); color:#fff; display:flex; align-items:center; justify-content:center; font-weight:800; font-size:15px; flex-shrink:0; }
      .au-name { font-size:14px; font-weight:800; display:flex; align-items:center; gap:6px; flex-wrap:wrap; }
      .au-email { font-size:11px; color:var(--color-text-muted); word-break:break-all; }
      .au-badge { display:inline-block; font-size:10px; font-weight:700; padding:2px 8px; border-radius:999px; }
      .au-badge.admin { background:#ede9fe; color:#5b21b6; }
      .au-badge.member { background:#dbeafe; color:#1e40af; }
      .au-badge.guest { background:#f3f4f6; color:#6b7280; }
      .au-badge.banned { background:#fee2e2; color:#991b1b; }
      .au-badge.ok { background:#d1fae5; color:#065f46; }
      .au-user-meta { font-size:11px; color:var(--color-text-muted); margin-bottom:8px; line-height:1.6; }
      .au-actions { display:flex; gap:6px; flex-wrap:wrap; }
      .au-btn { padding:7px 10px; border-radius:9px; border:1px solid var(--color-border); background:var(--color-surface); font-family:inherit; font-size:11px; font-weight:700; cursor:pointer; color:var(--color-text); }
      .au-btn.primary { background:var(--color-brand-gradient); color:#fff; border:none; }
      .au-btn.danger { background:#fee2e2; color:#991b1b; border-color:#fecaca; }
      .au-field { margin-bottom:8px; }
      .au-field label { display:block; font-size:11px; font-weight:700; color:var(--color-text-muted); margin-bottom:3px; }
      .au-field input, .au-field textarea { width:100%; padding:9px 12px; border:1.5px solid var(--color-border); border-radius:10px; background:var(--color-surface); font-family:inherit; font-size:13px; color:var(--color-text); outline:none; }
      .au-field textarea { min-height:80px; resize:vertical; }
      .au-log-row { display:flex; justify-content:space-between; gap:8px; padding:6px 0; font-size:11px; border-bottom:1px solid var(--color-border); }
      .au-log-row:last-child { border-bottom:none; }
      .au-log-kind { font-weight:800; color:var(--color-brand-primary); }
      .au-info { background:#fef3c7; color:#92400e; border:1px solid #fde68a; border-radius:10px; padding:8px 12px; font-size:11px; font-weight:600; margin-bottom:10px; line-height:1.6; }
      .au-modal-overlay { position:fixed; inset:0; background:rgba(15,23,42,.5); z-index:500; display:flex; align-items:flex-start; justify-content:center; padding:16px; overflow-y:auto; }
      .au-modal { background:var(--color-surface); width:100%; max-width:440px; border-radius:20px; padding:16px; box-shadow:var(--shadow-lg); margin:auto; }
      .au-modal h3 { font-size:17px; font-weight:800; margin:0 0 12px; }
      .au-modal-actions { display:flex; gap:8px; margin-top:14px; }
      .au-modal-actions .btn-primary { flex:1; padding:11px; }
      .au-modal-actions .btn-secondary { flex:1; }
    `;
    document.head.appendChild(style);
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function toast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(el._timer);
    el._timer = setTimeout(function () { el.classList.add("hidden"); }, 2600);
  }
  function fmtDateTime(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("ar-EG", { year: "numeric", month: "short", day: "numeric" }) + " " +
      d.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
  }
  function fmtBytes(b) {
    b = Number(b || 0);
    if (b < 1024) return b + " B";
    if (b < 1024 * 1024) return (b / 1024).toFixed(1) + " KB";
    if (b < 1024 * 1024 * 1024) return (b / (1024 * 1024)).toFixed(1) + " MB";
    return (b / (1024 * 1024 * 1024)).toFixed(2) + " GB";
  }
  function closeOverlay() {
    const ov = document.querySelector(".au-modal-overlay");
    if (ov) ov.remove();
  }

  let rootRef = null;
  let ctxRef = null;
  let users = [];
  let notificationSettings = {};
  let notificationLog = [];

  function currentUserId() {
    return ctxRef && ctxRef.state && ctxRef.state.user ? ctxRef.state.user.id : null;
  }

  async function loadAll() {
    try { const r = await sb.rpc("admin_users_list"); users = r.data || []; } catch (_) { users = []; }
    try {
      const r = await sb.from("app_settings").select("key,value").eq("key", "notifications").maybeSingle();
      notificationSettings = (r.data && r.data.value) || {};
    } catch (_) { notificationSettings = {}; }
    try {
      const r = await sb.from("notification_log").select("*").order("sent_at", { ascending: false }).limit(15);
      notificationLog = r.data || [];
    } catch (_) { notificationLog = []; }
  }

  async function renderAll() {
    if (!rootRef) return;
    rootRef.innerHTML = `<div class="panel"><p>جاري التحميل...</p></div>`;
    await loadAll();
    renderUI();
  }

  function renderUI() {
    const uid = currentUserId();
    const emailTo = Array.isArray(notificationSettings.email_to) ? notificationSettings.email_to : [];
    const enabled = notificationSettings.enabled !== false;

    rootRef.innerHTML = `
      <div class="au-wrap">
        <div class="au-section">
          <h3>📧 إشعارات البريد (يدوي)</h3>
          <div class="au-info">
            <strong>⚠️ مهم:</strong> الإشعارات تُرسل فقط إلى القائمة أدناه — وليس إلى بريد المستخدمين المسجلين. هذا يضمن وصولها دائمًا حتى لو أدخل المستخدمون بريدًا وهميًا.
            <br>⏰ تُرسل تلقائيًا كل يوم الساعة 9 صباحًا بتوقيت السعودية.
          </div>
          <div class="au-field">
            <label>قائمة المستلمين (بريد في كل سطر أو مفصولة بفاصلة)</label>
            <textarea id="auEmails">${esc(emailTo.join("\n"))}</textarea>
          </div>
          <div class="au-field" style="display:flex;align-items:center;gap:8px;">
            <input type="checkbox" id="auEnabled" ${enabled ? "checked" : ""} style="width:18px;height:18px;accent-color:var(--color-brand-primary);">
            <label for="auEnabled" style="margin:0;cursor:pointer;">تفعيل الإرسال التلقائي</label>
          </div>
          <button class="au-btn primary" id="auSaveEmail">💾 حفظ إعدادات البريد</button>
        </div>

        <div class="au-section">
          <h3>📜 آخر الإشعارات المُرسلة</h3>
          ${notificationLog.length ? notificationLog.map(function (l) {
            const kindTxt = l.event_kind === "special_date" ? "🎂 مناسبة" : (l.event_kind === "daily_message" ? "💌 رسالة يومية" : l.event_kind);
            const statusBadge = l.status === "sent" ? '<span class="au-badge ok">أُرسلت</span>' : `<span class="au-badge banned">${esc(l.status)}</span>`;
            return `<div class="au-log-row">
              <div><span class="au-log-kind">${esc(kindTxt)}</span> → ${esc(l.recipient || "—")}</div>
              <div>${statusBadge} ${fmtDateTime(l.sent_at)}</div>
            </div>`;
          }).join("") : `<p style="font-size:12px;color:var(--color-text-muted);margin:0;">لم يُرسل أي إشعار بعد. جرّب تشغيل الـ Workflow يدويًا من GitHub Actions.</p>`}
        </div>

        <div class="au-section">
          <h3>👥 المستخدمون (${users.length})</h3>
          <div id="auUsersList"></div>
        </div>
      </div>
    `;

    rootRef.querySelector("#auSaveEmail").onclick = async function () {
      const raw = rootRef.querySelector("#auEmails").value;
      const list = raw.split(/[\n,]/).map(function (s) { return s.trim(); }).filter(Boolean);
      const enabled = rootRef.querySelector("#auEnabled").checked;
      const { error } = await sb.from("app_settings").upsert(
        { key: "notifications", value: { enabled: enabled, email_to: list } },
        { onConflict: "key" }
      );
      if (error) { toast("خطأ: " + error.message); return; }
      notificationSettings = { enabled: enabled, email_to: list };
      toast("تم حفظ إعدادات البريد ✅");
    };

    const listEl = rootRef.querySelector("#auUsersList");
    if (!users.length) {
      listEl.innerHTML = `<p style="font-size:12px;color:var(--color-text-muted);">لا يوجد مستخدمون.</p>`;
    } else {
      users.forEach(function (u) {
        const isSelf = u.id === uid;
        const initial = (u.display_name || u.email || "U")[0].toUpperCase();
        const roleBadge = u.role === "admin" ? '<span class="au-badge admin">مدير</span>'
                        : u.role === "guest" ? '<span class="au-badge guest">زائر</span>'
                        : '<span class="au-badge member">عضو</span>';
        const statusBadges = [];
        if (u.is_banned) statusBadges.push('<span class="au-badge banned">محظور</span>');
        if (u.is_deleted) statusBadges.push('<span class="au-badge banned">محذوف</span>');

        const card = document.createElement("div");
        card.className = "au-user-card";
        card.innerHTML = `
          <div class="au-user-top">
            <div class="au-avatar">${esc(initial)}</div>
            <div style="flex:1;min-width:0;">
              <div class="au-name">${esc(u.display_name || "بدون اسم")} ${roleBadge} ${statusBadges.join(" ")}${isSelf ? ' <span class="au-badge ok">(أنت)</span>' : ""}</div>
              <div class="au-email">${esc(u.email || "لا يوجد بريد")}</div>
            </div>
          </div>
          <div class="au-user-meta">
            📅 انضم: ${fmtDateTime(u.created_at)}<br>
            🕒 آخر ظهور: ${fmtDateTime(u.last_seen_at)}<br>
            🌐 IP: ${esc(u.last_ip || "—")} • 📱 ${esc(u.last_device || "—")} • 🧭 ${esc(u.last_browser || "—")} • 💻 ${esc(u.last_os || "—")}<br>
            📨 ${u.messages_count || 0} رسالة • 📎 ${u.media_count || 0} ملف (${fmtBytes(u.media_bytes || 0)}) • 💻 ${u.devices_count || 0} جهاز
          </div>
          <div class="au-actions">
            <button class="au-btn" data-act="edit" data-uid="${esc(u.id)}">✏️ تعديل</button>
            <button class="au-btn" data-act="pass" data-uid="${esc(u.id)}">🔑 كلمة المرور</button>
            <button class="au-btn" data-act="email" data-uid="${esc(u.id)}">📧 البريد</button>
            ${!isSelf ? `<button class="au-btn ${u.is_banned ? "" : "danger"}" data-act="ban" data-uid="${esc(u.id)}" data-banned="${u.is_banned ? "1" : "0"}">${u.is_banned ? "✅ إلغاء الحظر" : "🚫 حظر"}</button>` : ""}
            ${!isSelf ? `<button class="au-btn danger" data-act="del" data-uid="${esc(u.id)}">🗑️ حذف</button>` : ""}
          </div>
        `;
        listEl.appendChild(card);
      });

      listEl.querySelectorAll("[data-act]").forEach(function (btn) {
        btn.onclick = async function () {
          const act = btn.getAttribute("data-act");
          const targetUid = btn.getAttribute("data-uid");
          const user = users.find(function (x) { return x.id === targetUid; });
          if (!user) return;

          if (act === "edit") openEditModal(user);
          else if (act === "pass") openPasswordModal(user);
          else if (act === "email") openEmailModal(user);
          else if (act === "ban") {
            const newBanned = btn.getAttribute("data-banned") !== "1";
            const r = await sb.rpc("admin_set_user_banned", { p_user_id: targetUid, p_banned: newBanned });
            if (r.error) { toast("خطأ: " + r.error.message); return; }
            toast(newBanned ? "تم الحظر ✅" : "تم إلغاء الحظر ✅");
            renderAll();
          } else if (act === "del") {
            if (!confirm("حذف هذا المستخدم نهائياً؟")) return;
            const r = await sb.rpc("admin_delete_user", { p_user_id: targetUid });
            if (r.error) { toast("خطأ: " + r.error.message); return; }
            toast("تم الحذف ✅");
            renderAll();
          }
        };
      });
    }
  }

  /* ===== Modals ===== */
  function openEditModal(user) {
    closeOverlay();
    const overlay = document.createElement("div");
    overlay.className = "au-modal-overlay";
    overlay.innerHTML = `
      <div class="au-modal">
        <h3>✏️ تعديل المستخدم</h3>
        <div class="au-field">
          <label>الاسم الظاهر</label>
          <input type="text" id="edName" value="${esc(user.display_name || "")}">
        </div>
        <div class="au-field">
          <label>الدور</label>
          <select id="edRole" style="width:100%;padding:9px 12px;border:1.5px solid var(--color-border);border-radius:10px;background:var(--color-surface);font-family:inherit;font-size:13px;">
            <option value="admin" ${user.role === "admin" ? "selected" : ""}>مدير</option>
            <option value="member" ${user.role === "member" ? "selected" : ""}>عضو</option>
            <option value="guest" ${user.role === "guest" ? "selected" : ""}>زائر (عرض فقط)</option>
          </select>
        </div>
        <div class="au-modal-actions">
          <button class="btn-primary" id="edSave">💾 حفظ</button>
          <button class="btn-secondary" id="edCancel">إلغاء</button>
        </div>
      </div>
    `;
    overlay.onclick = function (e) { if (e.target === overlay) closeOverlay(); };
    overlay.querySelector("#edCancel").onclick = closeOverlay;
    overlay.querySelector("#edSave").onclick = async function () {
      const name = overlay.querySelector("#edName").value.trim();
      const role = overlay.querySelector("#edRole").value;
      const r = await sb.rpc("admin_update_user_profile", {
        p_user_id: user.id, p_display_name: name, p_role: role
      });
      if (r.error) { toast("خطأ: " + r.error.message); return; }
      toast("تم التحديث ✅");
      closeOverlay();
      renderAll();
    };
    document.body.appendChild(overlay);
  }

  function openPasswordModal(user) {
    closeOverlay();
    const overlay = document.createElement("div");
    overlay.className = "au-modal-overlay";
    overlay.innerHTML = `
      <div class="au-modal">
        <h3>🔑 إعادة تعيين كلمة المرور</h3>
        <div class="au-info">
          <strong>ملاحظة أمنية:</strong> كلمة المرور الحالية مشفّرة ولا يمكن استعراضها. يمكنك تعيين كلمة مرور جديدة، وسيدخل بها المستخدم فورًا.
          <br><strong>${esc(user.display_name || user.email)}</strong>
        </div>
        <div class="au-field">
          <label>كلمة المرور الجديدة (6 أحرف على الأقل)</label>
          <input type="text" id="pwNew" placeholder="أدخل كلمة مرور جديدة">
        </div>
        <div class="au-field">
          <label>تأكيد كلمة المرور</label>
          <input type="text" id="pwConfirm" placeholder="أعد كتابة كلمة المرور">
        </div>
        <div class="au-modal-actions">
          <button class="btn-primary" id="pwSave">🔑 تعيين</button>
          <button class="btn-secondary" id="pwCancel">إلغاء</button>
        </div>
      </div>
    `;
    overlay.onclick = function (e) { if (e.target === overlay) closeOverlay(); };
    overlay.querySelector("#pwCancel").onclick = closeOverlay;
    overlay.querySelector("#pwSave").onclick = async function () {
      const pw1 = overlay.querySelector("#pwNew").value;
      const pw2 = overlay.querySelector("#pwConfirm").value;
      if (pw1.length < 6) { toast("كلمة المرور 6 أحرف على الأقل"); return; }
      if (pw1 !== pw2) { toast("كلمتا المرور غير متطابقتين"); return; }
      const r = await sb.rpc("admin_reset_user_password", { p_user_id: user.id, p_new_password: pw1 });
      if (r.error) { toast("خطأ: " + r.error.message); return; }
      toast("تم تعيين كلمة المرور الجديدة ✅");
      closeOverlay();
    };
    document.body.appendChild(overlay);
  }

  function openEmailModal(user) {
    closeOverlay();
    const overlay = document.createElement("div");
    overlay.className = "au-modal-overlay";
    overlay.innerHTML = `
      <div class="au-modal">
        <h3>📧 تغيير بريد المستخدم</h3>
        <div class="au-info">
          البريد الحالي: <strong>${esc(user.email || "—")}</strong>
          <br>بعد التغيير، سيدخل المستخدم بالبريد الجديد مباشرة.
        </div>
        <div class="au-field">
          <label>البريد الجديد</label>
          <input type="email" id="emNew" value="${esc(user.email || "")}" placeholder="user@example.com">
        </div>
        <div class="au-modal-actions">
          <button class="btn-primary" id="emSave">💾 حفظ</button>
          <button class="btn-secondary" id="emCancel">إلغاء</button>
        </div>
      </div>
    `;
    overlay.onclick = function (e) { if (e.target === overlay) closeOverlay(); };
    overlay.querySelector("#emCancel").onclick = closeOverlay;
    overlay.querySelector("#emSave").onclick = async function () {
      const email = overlay.querySelector("#emNew").value.trim();
      if (!email || email.indexOf("@") === -1) { toast("أدخل بريدًا صحيحًا"); return; }
      const r = await sb.rpc("admin_update_user_email", { p_user_id: user.id, p_new_email: email });
      if (r.error) { toast("خطأ: " + r.error.message); return; }
      toast("تم تحديث البريد ✅");
      closeOverlay();
      renderAll();
    };
    document.body.appendChild(overlay);
  }

  window.AdminUsersPro = {
    cleanup() { closeOverlay(); },
    async render(container, ctx) {
      rootRef = container;
      ctxRef = ctx;
      closeOverlay();
      await renderAll();
    }
  };
})();
