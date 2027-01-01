(function () {
  "use strict";
  if (document.getElementById("admin-stats-styles")) return;

  const style = document.createElement("style");
  style.id = "admin-stats-styles";
  style.textContent = `
    .as-wrap { display:flex; flex-direction:column; gap:12px; width:100%; min-width:0; }
    .as-head h2 { font-size:19px; font-weight:800; margin:0; }
    .as-tabs { display:flex; gap:8px; overflow-x:auto; padding-bottom:4px; }
    .as-tab { padding:8px 14px; border-radius:999px; border:1px solid var(--color-border); background:var(--color-surface); font-family:inherit; font-size:12px; font-weight:700; color:var(--color-text-muted); cursor:pointer; white-space:nowrap; }
    .as-tab.active { background:var(--color-brand-primary); color:#fff; border-color:transparent; }
    .as-grid { display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:10px; }
    .as-stat { background:var(--color-surface); border:1px solid var(--color-border); border-radius:16px; padding:14px; box-shadow:var(--shadow-sm); }
    .as-stat-val { font-size:22px; font-weight:800; color:var(--color-text); line-height:1.2; }
    .as-stat-label { font-size:11px; color:var(--color-text-muted); margin-top:4px; }
    .as-stat-icon { font-size:18px; margin-bottom:6px; }
    .as-panel { background:var(--color-surface); border:1px solid var(--color-border); border-radius:16px; padding:14px; box-shadow:var(--shadow-sm); }
    .as-panel h3 { font-size:15px; font-weight:800; margin:0 0 10px; }
    .as-bar { height:10px; background:var(--color-border); border-radius:999px; overflow:hidden; margin:8px 0; }
    .as-bar > i { display:block; height:100%; background:var(--color-brand-gradient); }
    .as-user-card { border:1px solid var(--color-border); border-radius:14px; padding:12px; margin-bottom:10px; background:var(--color-surface); }
    .as-user-top { display:flex; align-items:center; gap:10px; }
    .as-avatar { width:40px; height:40px; border-radius:50%; background:var(--color-brand-gradient); color:#fff; display:flex; align-items:center; justify-content:center; font-weight:800; flex-shrink:0; }
    .as-user-name { font-size:14px; font-weight:800; }
    .as-user-sub { font-size:11px; color:var(--color-text-muted); word-break:break-all; }
    .as-badge { display:inline-block; font-size:10px; font-weight:700; padding:2px 8px; border-radius:999px; background:var(--color-surface-muted); color:var(--color-text-muted); }
    .as-badge.admin { background:#ede9fe; color:#5b21b6; }
    .as-badge.banned { background:#fee2e2; color:#991b1b; }
    .as-badge.ok { background:#d1fae5; color:#065f46; }
    .as-user-actions { display:flex; gap:6px; flex-wrap:wrap; margin-top:10px; }
    .as-btn { padding:7px 10px; border-radius:10px; border:1px solid var(--color-border); background:var(--color-surface-muted); font-family:inherit; font-size:11px; font-weight:700; cursor:pointer; color:var(--color-text); }
    .as-btn.danger { background:#fee2e2; color:#991b1b; border-color:#fecaca; }
    .as-btn:disabled { opacity:.5; cursor:not-allowed; }
    .as-device-info { margin-top:8px; font-size:11px; color:var(--color-text-muted); display:flex; flex-direction:column; gap:2px; background:var(--color-surface-muted); padding:8px; border-radius:10px; }
    .as-conv-item { display:flex; align-items:center; gap:10px; padding:10px; border:1px solid var(--color-border); border-radius:14px; background:var(--color-surface); margin-bottom:8px; }
    .as-conv-info { flex:1; min-width:0; }
    .as-conv-title { font-size:13px; font-weight:800; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .as-conv-meta { font-size:11px; color:var(--color-text-muted); }
    .as-chart-card { background:var(--color-surface); border:1px solid var(--color-border); border-radius:16px; padding:14px; box-shadow:var(--shadow-sm); margin-bottom:12px; }
    .as-chart-card h3 { font-size:14px; margin:0 0 10px; }
    .as-chart-wrap { position:relative; height:220px; width:100%; }
    .as-chart-wrap canvas { max-width:100%; }
    .as-empty { text-align:center; padding:24px; color:var(--color-text-muted); font-size:13px; border:1px dashed var(--color-border); border-radius:14px; background:var(--color-surface); }
    .as-row { display:flex; gap:8px; align-items:center; flex-wrap:wrap; }
    .as-search { flex:1; min-width:150px; }
    .as-search input { width:100%; padding:10px 12px; border-radius:12px; border:1.5px solid var(--color-border); background:var(--color-surface); font-family:inherit; font-size:13px; outline:none; }
    .as-check { width:18px; height:18px; accent-color:var(--color-brand-primary); }
  `;
  document.head.appendChild(style);

  let rootRef = null, ctxRef = null;
  let activeTab = "overview";
  let charts = [];
  let usersCache = [];
  let conversationsCache = [];
  let selectedConvs = new Set();
  let userSearch = "";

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
  function fmtBytes(b) {
    b = Number(b || 0);
    if (b < 1024) return b + " B";
    if (b < 1024 * 1024) return (b / 1024).toFixed(1) + " KB";
    if (b < 1024 * 1024 * 1024) return (b / (1024 * 1024)).toFixed(1) + " MB";
    return (b / (1024 * 1024 * 1024)).toFixed(2) + " GB";
  }
  function fmtDateTime(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleDateString("ar-EG", { year: "numeric", month: "short", day: "numeric" }) + " " +
      d.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
  }
  function destroyCharts() {
    charts.forEach(c => { try { c.destroy(); } catch (_) {} });
    charts = [];
  }

  async function loadOverview() {
    const res = await ctxRef.sb.rpc("admin_get_stats");
    return res.data || {};
  }
  async function loadUsers() {
    const res = await ctxRef.sb.rpc("admin_users_list");
    usersCache = res.data || [];
  }
  async function loadConversations() {
    const res = await ctxRef.sb
      .from("conversations")
      .select("*, conversation_members(count), messages(count)")
      .order("updated_at", { ascending: false });
    conversationsCache = res.data || [];
  }

  function render(container, ctx) {
    rootRef = container;
    ctxRef = ctx;
    destroyCharts();
    container.innerHTML = `
      <div class="as-wrap">
        <div class="as-head"><h2>📊 الإحصائيات والتقارير</h2></div>
        <div class="as-tabs">
          <button class="as-tab ${activeTab === "overview" ? "active" : ""}" data-tab="overview">نظرة عامة</button>
          <button class="as-tab ${activeTab === "users" ? "active" : ""}" data-tab="users">المستخدمون</button>
          <button class="as-tab ${activeTab === "conversations" ? "active" : ""}" data-tab="conversations">المحادثات والرسائل</button>
          <button class="as-tab ${activeTab === "reports" ? "active" : ""}" data-tab="reports">التقارير والرسوم</button>
        </div>
        <div id="asBody"><div class="as-empty">جاري التحميل...</div></div>
      </div>
    `;
    container.querySelectorAll(".as-tab").forEach(b => {
      b.onclick = () => { activeTab = b.getAttribute("data-tab"); render(container, ctx); };
    });
    renderBody();
  }

  async function renderBody() {
    const body = rootRef.querySelector("#asBody");
    if (!body) return;
    destroyCharts();
    body.innerHTML = `<div class="as-empty">جاري التحميل...</div>`;

    if (activeTab === "overview") await renderOverview(body);
    else if (activeTab === "users") await renderUsers(body);
    else if (activeTab === "conversations") await renderConversations(body);
    else if (activeTab === "reports") await renderReports(body);
  }

  async function renderOverview(body) {
    const s = await loadOverview();
    const quotaMb = Number(ctxRef.state.settings.storage_quota_mb || 25000);
    const usedBytes = Number(s.media_bytes_total || 0);
    const quotaBytes = quotaMb * 1024 * 1024;
    const remainingBytes = Math.max(0, quotaBytes - usedBytes);
    const pct = quotaBytes > 0 ? Math.min(100, Math.round(usedBytes / quotaBytes * 100)) : 0;

    body.innerHTML = `
      <div class="as-grid">
        <div class="as-stat"><div class="as-stat-icon">👥</div><div class="as-stat-val">${s.users_total || 0}</div><div class="as-stat-label">إجمالي المستخدمين</div></div>
        <div class="as-stat"><div class="as-stat-icon">🟢</div><div class="as-stat-val">${s.users_online || 0}</div><div class="as-stat-label">متصل الآن</div></div>
        <div class="as-stat"><div class="as-stat-icon">🚫</div><div class="as-stat-val">${s.users_banned || 0}</div><div class="as-stat-label">محظورون</div></div>
        <div class="as-stat"><div class="as-stat-icon">🆕</div><div class="as-stat-val">${s.users_today || 0}</div><div class="as-stat-label">مستخدمون اليوم</div></div>
        <div class="as-stat"><div class="as-stat-icon">💬</div><div class="as-stat-val">${s.messages_total || 0}</div><div class="as-stat-label">إجمالي الرسائل</div></div>
        <div class="as-stat"><div class="as-stat-icon">📨</div><div class="as-stat-val">${s.messages_today || 0}</div><div class="as-stat-label">رسائل اليوم</div></div>
        <div class="as-stat"><div class="as-stat-icon">🗂️</div><div class="as-stat-val">${s.conversations_total || 0}</div><div class="as-stat-label">المحادثات (${s.conversations_direct || 0} فردية / ${s.conversations_group || 0} مجموعة)</div></div>
        <div class="as-stat"><div class="as-stat-icon">📎</div><div class="as-stat-val">${s.media_total || 0}</div><div class="as-stat-label">ملفات الوسائط</div></div>
      </div>

      <div class="as-panel" style="margin-top:12px;">
        <h3>💾 مساحة التخزين (Cloudinary)</h3>
        <div style="font-size:12px;color:var(--color-text-muted);display:flex;justify-content:space-between;">
          <span>المستخدم: ${fmtBytes(usedBytes)}</span>
          <span>المتبقي: ${fmtBytes(remainingBytes)} من ${fmtBytes(quotaBytes)}</span>
        </div>
        <div class="as-bar"><i style="width:${pct}%"></i></div>
        <div style="font-size:11px;color:var(--color-text-muted);text-align:center;">${pct}% مستخدم</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;font-size:11px;">
          <span class="as-badge ok">صور: ${fmtBytes(s.media_bytes_images || 0)}</span>
          <span class="as-badge admin">فيديو: ${fmtBytes(s.media_bytes_videos || 0)}</span>
          <span class="as-badge">ملفات: ${fmtBytes(s.media_bytes_raw || 0)}</span>
        </div>
      </div>

      <div class="as-panel" style="margin-top:12px;">
        <h3>📌 ملخصات أخرى</h3>
        <div style="font-size:13px;display:flex;flex-direction:column;gap:6px;">
          <div>الذكريات المحفوظة: <strong>${s.memories_total || 0}</strong></div>
          <div>الأجهزة المسجلة: <strong>${s.devices_total || 0}</strong></div>
          <div>الرسائل المحذوفة: <strong>${s.messages_deleted || 0}</strong></div>
        </div>
      </div>
    `;
  }

  async function renderUsers(body) {
    if (!usersCache.length) await loadUsers();
    const filtered = usersCache.filter(u => {
      if (!userSearch) return true;
      const q = userSearch.toLowerCase();
      return (u.display_name || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q) ||
        (u.username || "").toLowerCase().includes(q) ||
        (u.id || "").toLowerCase().includes(q);
    });

    body.innerHTML = `
      <div class="as-panel">
        <div class="as-row">
          <div class="as-search"><input id="asUserSearch" placeholder="ابحث بالاسم أو البريد أو المعرف..." value="${esc(userSearch)}"></div>
          <button class="as-btn" id="asUsersRefresh">🔄 تحديث</button>
        </div>
      </div>
      <div id="asUsersList" style="margin-top:10px;"></div>
    `;
    const searchInp = body.querySelector("#asUserSearch");
    searchInp.oninput = () => {
      userSearch = searchInp.value;
      renderUsersList(filtered);
    };
    body.querySelector("#asUsersRefresh").onclick = async () => {
      usersCache = [];
      await loadUsers();
      renderBody();
    };
    renderUsersList(filtered);
  }

  function renderUsersList(list) {
    const container = rootRef.querySelector("#asUsersList");
    if (!container) return;
    if (!list.length) {
      container.innerHTML = `<div class="as-empty">لا يوجد مستخدمون مطابقون.</div>`;
      return;
    }
    container.innerHTML = "";
    list.forEach(u => {
      const card = document.createElement("div");
      card.className = "as-user-card";
      const initial = (u.display_name || u.email || "U")[0].toUpperCase();
      const badges = [];
      if (u.role === "admin") badges.push(`<span class="as-badge admin">مدير</span>`);
      else if (u.role === "guest") badges.push(`<span class="as-badge">زائر</span>`);
      else badges.push(`<span class="as-badge">عضو</span>`);
      if (u.is_banned) badges.push(`<span class="as-badge banned">محظور</span>`);
      if (u.is_deleted) badges.push(`<span class="as-badge banned">محذوف</span>`);

      card.innerHTML = `
        <div class="as-user-top">
          <div class="as-avatar">${esc(initial)}</div>
          <div style="flex:1;min-width:0;">
            <div class="as-user-name">${esc(u.display_name || u.username || "مستخدم")} ${badges.join(" ")}</div>
            <div class="as-user-sub">${esc(u.email || "")}</div>
          </div>
        </div>
        <div class="as-device-info">
          <div>📨 الرسائل: <strong>${u.messages_count || 0}</strong> • 📎 الملفات: <strong>${u.media_count || 0}</strong> (${fmtBytes(u.media_bytes || 0)})</div>
          <div>🌐 IP: <strong>${esc(u.last_ip || "غير متوفر")}</strong></div>
          <div>📱 الجهاز: <strong>${esc(u.last_device || "-")}</strong> • المتصفح: <strong>${esc(u.last_browser || "-")}</strong> • النظام: <strong>${esc(u.last_os || "-")}</strong></div>
          <div>🕒 آخر ظهور: <strong>${u.last_seen_at ? fmtDateTime(u.last_seen_at) : "غير متوفر"}</strong> • عدد الأجهزة: <strong>${u.devices_count || 0}</strong></div>
        </div>
        <div class="as-user-actions">
          <button class="as-btn" data-edit="${esc(u.id)}">✏️ تعديل</button>
          <button class="as-btn ${u.is_banned ? "" : "danger"}" data-ban="${esc(u.id)}" data-banned="${u.is_banned ? "1" : "0"}">${u.is_banned ? "✅ إلغاء الحظر" : "🚫 حظر"}</button>
          <button class="as-btn danger" data-del="${esc(u.id)}" ${u.id === ctxRef.state.user.id ? "disabled" : ""}>🗑️ حذف</button>
        </div>
      `;
      container.appendChild(card);
    });

    container.querySelectorAll("[data-edit]").forEach(btn => {
      btn.onclick = async () => {
        const id = btn.getAttribute("data-edit");
        const u = usersCache.find(x => x.id === id);
        if (!u) return;
        const name = prompt("الاسم الظاهر:", u.display_name || "");
        if (name === null) return;
        const role = prompt("الدور (admin / member / guest):", u.role || "member");
        if (role === null) return;
        if (!["admin", "member", "guest"].includes(role)) { ctxRef.toast("دور غير صالح"); return; }
        const { error } = await ctxRef.sb.from("profiles").update({ display_name: name.trim(), role }).eq("id", id);
        if (error) { ctxRef.toast("خطأ: " + error.message); return; }
        ctxRef.toast("تم تحديث بيانات المستخدم ✅");
        u.display_name = name.trim();
        u.role = role;
        renderBody();
      };
    });

    container.querySelectorAll("[data-ban]").forEach(btn => {
      btn.onclick = async () => {
        const id = btn.getAttribute("data-ban");
        const isBanned = btn.getAttribute("data-banned") === "1";
        if (!confirm(isBanned ? "إلغاء حظر هذا المستخدم؟" : "حظر هذا المستخدم؟")) return;
        const { error } = await ctxRef.sb.from("profiles").update({ is_banned: !isBanned }).eq("id", id);
        if (error) { ctxRef.toast("خطأ: " + error.message); return; }
        ctxRef.toast(isBanned ? "تم إلغاء الحظر" : "تم الحظر");
        const u = usersCache.find(x => x.id === id);
        if (u) u.is_banned = !isBanned;
        renderBody();
      };
    });

    container.querySelectorAll("[data-del]").forEach(btn => {
      btn.onclick = async () => {
        const id = btn.getAttribute("data-del");
        if (id === ctxRef.state.user.id) { ctxRef.toast("لا يمكنك حذف حسابك"); return; }
        if (!confirm("حذف هذا المستخدم نهائياً؟ سيتم حذف بياناته من قاعدة البيانات إن أمكن.")) return;
        const res = await ctxRef.sb.rpc("admin_delete_user", { p_user_id: id });
        if (res.error) { ctxRef.toast("خطأ: " + res.error.message); return; }
        const status = res.data && res.data.status;
        ctxRef.toast(status === "deleted" ? "تم حذف المستخدم نهائياً ✅" : "تم حذف بيانات المستخدم (مع الاحتفاظ بحساب الدخول)");
        usersCache = [];
        await loadUsers();
        renderBody();
      };
    });
  }

  async function renderConversations(body) {
    if (!conversationsCache.length) await loadConversations();
    selectedConvs = new Set();

    body.innerHTML = `
      <div class="as-panel">
        <div class="as-row" style="justify-content:space-between;">
          <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;">
            <input type="checkbox" class="as-check" id="asSelectAll"> تحديد الكل
          </label>
          <button class="as-btn" id="asConvRefresh">🔄 تحديث</button>
        </div>
        <div class="as-row" style="margin-top:10px;">
          <button class="as-btn" id="asDelMineBulk">🙈 حذف لدي (للمحدد)</button>
          <button class="as-btn danger" id="asDelAllBulk">🗑️ حذف للجميع من قاعدة البيانات</button>
        </div>
      </div>
      <div id="asConvList" style="margin-top:10px;"></div>
    `;

    const listEl = body.querySelector("#asConvList");
    if (!conversationsCache.length) {
      listEl.innerHTML = `<div class="as-empty">لا توجد محادثات.</div>`;
    } else {
      conversationsCache.forEach(c => {
        const membersCount = Array.isArray(c.conversation_members) && c.conversation_members[0] ? c.conversation_members[0].count : 0;
        const msgsCount = Array.isArray(c.messages) && c.messages[0] ? c.messages[0].count : 0;
        const item = document.createElement("div");
        item.className = "as-conv-item";
        item.innerHTML = `
          <input type="checkbox" class="as-check as-conv-chk" data-conv="${esc(c.id)}">
          <div class="as-conv-info">
            <div class="as-conv-title">${esc(c.title || (c.type === "group" ? "مجموعة" : "محادثة خاصة"))} <span class="as-badge">${c.type === "group" ? "مجموعة" : "فردية"}</span></div>
            <div class="as-conv-meta">💬 ${msgsCount} رسالة • 👥 ${membersCount} عضو • 🕒 ${fmtDateTime(c.updated_at)}</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:4px;">
            <button class="as-btn" data-print="${esc(c.id)}">🖨️ PDF</button>
            <button class="as-btn" data-mine="${esc(c.id)}">🙈 حذف لدي</button>
            <button class="as-btn danger" data-all="${esc(c.id)}">🗑️ للجميع</button>
          </div>
        `;
        listEl.appendChild(item);
      });
    }

    const selectAll = body.querySelector("#asSelectAll");
    const updateSelectAllState = () => {
      const chks = listEl.querySelectorAll(".as-conv-chk");
      if (!chks.length) { selectAll.checked = false; return; }
      selectAll.checked = Array.from(chks).every(c => c.checked);
    };
    selectAll.onchange = () => {
      listEl.querySelectorAll(".as-conv-chk").forEach(c => { c.checked = selectAll.checked; });
      selectedConvs = new Set(Array.from(listEl.querySelectorAll(".as-conv-chk:checked")).map(c => c.getAttribute("data-conv")));
    };
    listEl.querySelectorAll(".as-conv-chk").forEach(chk => {
      chk.onchange = () => {
        selectedConvs = new Set(Array.from(listEl.querySelectorAll(".as-conv-chk:checked")).map(c => c.getAttribute("data-conv")));
        updateSelectAllState();
      };
    });

    body.querySelector("#asConvRefresh").onclick = async () => {
      conversationsCache = [];
      await loadConversations();
      renderBody();
    };

    body.querySelector("#asDelMineBulk").onclick = async () => {
      if (!selectedConvs.size) { ctxRef.toast("اختر محادثة واحدة على الأقل"); return; }
      if (!confirm(`إخفاء ${selectedConvs.size} محادثة من قائمتك؟`)) return;
      for (const id of selectedConvs) {
        await ctxRef.sb.from("conversation_members").update({ is_hidden: true }).eq("conversation_id", id).eq("user_id", ctxRef.state.user.id);
      }
      ctxRef.toast("تم إخفاء المحادثات المحددة لدي ✅");
      conversationsCache = [];
      await loadConversations();
      renderBody();
    };

    body.querySelector("#asDelAllBulk").onclick = async () => {
      if (!selectedConvs.size) { ctxRef.toast("اختر محادثة واحدة على الأقل"); return; }
      if (!confirm(`حذف ${selectedConvs.size} محادثة نهائياً من قاعدة البيانات (مع كل رسائلها)؟`)) return;
      for (const id of selectedConvs) {
        const { error } = await ctxRef.sb.from("conversations").delete().eq("id", id);
        if (error) { ctxRef.toast("خطأ: " + error.message); return; }
      }
      ctxRef.toast("تم حذف المحادثات نهائياً ✅");
      conversationsCache = [];
      await loadConversations();
      renderBody();
    };

    listEl.querySelectorAll("[data-print]").forEach(btn => {
      btn.onclick = () => printConversation(btn.getAttribute("data-print"));
    });
    listEl.querySelectorAll("[data-mine]").forEach(btn => {
      btn.onclick = async () => {
        const id = btn.getAttribute("data-mine");
        if (!confirm("إخفاء هذه المحادثة من قائمتك؟")) return;
        await ctxRef.sb.from("conversation_members").update({ is_hidden: true }).eq("conversation_id", id).eq("user_id", ctxRef.state.user.id);
        ctxRef.toast("تم إخفاء المحادثة لدي ✅");
        conversationsCache = [];
        await loadConversations();
        renderBody();
      };
    });
    listEl.querySelectorAll("[data-all]").forEach(btn => {
      btn.onclick = async () => {
        const id = btn.getAttribute("data-all");
        if (!confirm("حذف المحادثة نهائياً من قاعدة البيانات مع جميع رسائلها؟")) return;
        const { error } = await ctxRef.sb.from("conversations").delete().eq("id", id);
        if (error) { ctxRef.toast("خطأ: " + error.message); return; }
        ctxRef.toast("تم حذف المحادثة نهائياً ✅");
        conversationsCache = [];
        await loadConversations();
        renderBody();
      };
    });
  }

  async function printConversation(convId) {
    const { sb, toast } = ctxRef;
    const conv = conversationsCache.find(c => c.id === convId);
    const msgRes = await sb.from("messages")
      .select("id, body, sender_id, created_at, deleted_at, media(*)")
      .eq("conversation_id", convId)
      .order("created_at", { ascending: true });
    const msgs = msgRes.data || [];
    const senderIds = Array.from(new Set(msgs.map(m => m.sender_id)));
    let nameMap = {};
    if (senderIds.length) {
      const pRes = await sb.from("profiles").select("id, display_name").in("id", senderIds);
      (pRes.data || []).forEach(p => { nameMap[p.id] = p.display_name || "مستخدم"; });
    }
    const title = conv ? (conv.type === "group" ? (conv.title || "مجموعة") : "محادثة خاصة") : "محادثة";
    let rowsHtml = "";
    let lastDate = "";
    msgs.forEach(m => {
      if (m.deleted_at) return;
      const d = new Date(m.created_at);
      const dayStr = d.toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" });
      if (dayStr !== lastDate) { rowsHtml += `<div class="day-sep">${dayStr}</div>`; lastDate = dayStr; }
      const time = d.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
      const sender = nameMap[m.sender_id] || "مستخدم";
      let mediaHtml = "";
      if (Array.isArray(m.media)) {
        m.media.forEach(me => {
          if (me.resource_type === "image") mediaHtml += `<div><img src="${esc(safeUrl(me.url))}" style="max-width:240px;border-radius:8px;margin-top:6px;"></div>`;
          else if (me.resource_type === "video") mediaHtml += `<div><a href="${esc(safeUrl(me.url))}">🎬 فيديو/صوت: ${esc(me.original_filename || "ملف")}</a></div>`;
          else mediaHtml += `<div><a href="${esc(safeUrl(me.url))}">📄 ${esc(me.original_filename || "ملف")}</a></div>`;
        });
      }
      rowsHtml += `<div class="msg"><div class="meta"><strong>${esc(sender)}</strong> <span>${time}</span></div><div class="body">${m.body ? esc(m.body) : ""}</div>${mediaHtml}</div>`;
    });
    const html = `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>${esc(title)}</title>
    <style>body{font-family:'Segoe UI',Tahoma,sans-serif;padding:20px;color:#111;} h1{font-size:18px;} .day-sep{margin:18px 0 8px;font-weight:700;color:#555;border-bottom:1px solid #ddd;padding-bottom:4px;} .msg{margin:8px 0;padding:8px 10px;background:#f7f7fb;border-radius:8px;} .meta{font-size:11px;color:#666;margin-bottom:3px;} .body{font-size:13px;white-space:pre-wrap;} a{color:#6d28d9;} img{max-width:100%;}</style>
    </head><body><h1>${esc(title)} — تصدير المحادثة</h1>${rowsHtml || "<p>لا توجد رسائل.</p>"}</body></html>`;
    const w = window.open("", "_blank");
    if (!w) { toast("يرجى السماح بالنوافذ المنبثقة"); return; }
    w.document.open();
    w.document.write(html);
    w.document.close();
    setTimeout(() => { w.focus(); w.print(); }, 500);
  }

  async function renderReports(body) {
    const { sb } = ctxRef;
    body.innerHTML = `
      <div class="as-chart-card">
        <h3>📈 الرسائل اليومية (آخر 14 يوماً)</h3>
        <div class="as-chart-wrap"><canvas id="chartMessages"></canvas></div>
      </div>
      <div class="as-chart-card">
        <h3>👤 تسجيلات المستخدمين الجدد (آخر 14 يوماً)</h3>
        <div class="as-chart-wrap"><canvas id="chartUsers"></canvas></div>
      </div>
      <div class="as-chart-card">
        <h3>💾 توزيع التخزين حسب النوع</h3>
        <div class="as-chart-wrap"><canvas id="chartStorageType"></canvas></div>
      </div>
      <div class="as-chart-card">
        <h3>🏆 أعلى المستخدمين استهلاكاً للتخزين</h3>
        <div class="as-chart-wrap"><canvas id="chartStorageUsers"></canvas></div>
      </div>
    `;

    const [statsRes, dailyMsgRes, dailyUsersRes, storageRes] = await Promise.all([
      sb.rpc("admin_get_stats"),
      sb.rpc("admin_daily_messages", { p_days: 14 }),
      sb.rpc("admin_daily_users", { p_days: 14 }),
      sb.rpc("admin_storage_by_user")
    ]);

    const stats = statsRes.data || {};
    const dailyMsg = dailyMsgRes.data || [];
    const dailyUsers = dailyUsersRes.data || [];
    const storageUsers = storageRes.data || [];

    if (!window.Chart) {
      try {
        await new Promise(function(resolve,reject){
          const sc=document.createElement("script");
          sc.src="https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js";
          sc.onload=resolve; sc.onerror=reject; document.head.appendChild(sc);
        });
      } catch (_) {}
    }
    if (!window.Chart) {
      body.innerHTML += `<div class="as-empty">تعذر تحميل مكتبة الرسوم البيانية (Chart.js).</div>`;
      return;
    }

    const commonOpts = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { font: { size: 10 } }, grid: { display: false } },
        y: { beginAtZero: true, ticks: { precision: 0, font: { size: 10 } } }
      }
    };

    charts.push(new Chart(body.querySelector("#chartMessages"), {
      type: "line",
      data: {
        labels: dailyMsg.map(d => d.day),
        datasets: [{
          label: "رسائل",
          data: dailyMsg.map(d => Number(d.total)),
          borderColor: "#7c3aed",
          backgroundColor: "rgba(124,58,237,0.15)",
          fill: true,
          tension: 0.35,
          pointRadius: 3
        }]
      },
      options: commonOpts
    }));

    charts.push(new Chart(body.querySelector("#chartUsers"), {
      type: "bar",
      data: {
        labels: dailyUsers.map(d => d.day),
        datasets: [{
          label: "مستخدمون",
          data: dailyUsers.map(d => Number(d.total)),
          backgroundColor: "#ec4899",
          borderRadius: 6
        }]
      },
      options: commonOpts
    }));

    charts.push(new Chart(body.querySelector("#chartStorageType"), {
      type: "doughnut",
      data: {
        labels: ["صور", "فيديو", "ملفات"],
        datasets: [{
          data: [Number(stats.media_bytes_images || 0), Number(stats.media_bytes_videos || 0), Number(stats.media_bytes_raw || 0)],
          backgroundColor: ["#7c3aed", "#ec4899", "#f59e0b"]
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: "bottom", labels: { font: { size: 10 } } } }
      }
    }));

    const top5 = storageUsers.slice(0, 5);
    charts.push(new Chart(body.querySelector("#chartStorageUsers"), {
      type: "bar",
      data: {
        labels: top5.map(u => (u.display_name || "مستخدم").slice(0, 12)),
        datasets: [{
          label: "بايت",
          data: top5.map(u => Number(u.total_bytes)),
          backgroundColor: "#8b5cf6",
          borderRadius: 6
        }]
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { beginAtZero: true, ticks: { font: { size: 10 }, callback: (v) => fmtBytes(Number(v)) } },
          y: { ticks: { font: { size: 10 } }, grid: { display: false } }
        }
      }
    }));
  }

  window.AdminStatsPro = {
    cleanup() { destroyCharts(); },
    render
  };
})();
