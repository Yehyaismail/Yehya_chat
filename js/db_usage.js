(function () {
  "use strict";
  if (window.__DB_USAGE_LOADED__) return;
  window.__DB_USAGE_LOADED__ = true;
  if (!window.APP_CONFIG || !window.supabase) return;

  const cfg = window.APP_CONFIG;
  const sb = (window.ChatProSB || window.supabase.createClient(cfg.supabase.url, cfg.supabase.key));

  if (document.getElementById("db-usage-styles")) return;
  const style = document.createElement("style");
  style.id = "db-usage-styles";
  style.textContent = `
    .db-wrap { display:flex; flex-direction:column; gap:12px; width:100%; min-width:0; }
    .db-head h2 { font-size:19px; font-weight:800; margin:0; }
    .db-card { background:var(--color-surface); border:1px solid var(--color-border); border-radius:16px; padding:16px; box-shadow:var(--shadow-sm); }
    .db-big { font-size:26px; font-weight:800; line-height:1.2; }
    .db-sub { font-size:12px; color:var(--color-text-muted); }
    .db-bar { height:14px; background:var(--color-border); border-radius:999px; overflow:hidden; margin:10px 0; }
    .db-bar > i { display:block; height:100%; transition:width .3s; }
    .db-warn { background:#fef3c7; color:#92400e; border:1px solid #fde68a; padding:10px 12px; border-radius:12px; font-size:13px; font-weight:700; margin-top:10px; }
    .db-danger { background:#fee2e2; color:#991b1b; border:1px solid #fecaca; padding:10px 12px; border-radius:12px; font-size:13px; font-weight:700; margin-top:10px; }
    .db-table-row { display:flex; justify-content:space-between; gap:8px; padding:8px 0; border-bottom:1px solid var(--color-border); font-size:12px; }
    .db-table-row:last-child { border-bottom:none; }
    .db-table-name { font-weight:700; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:55%; }
    .db-actions { display:flex; gap:8px; flex-wrap:wrap; }
    .db-btn { padding:10px 14px; border-radius:12px; border:1px solid var(--color-border); background:var(--color-surface-muted); font-family:inherit; font-size:13px; font-weight:700; cursor:pointer; color:var(--color-text); }
    .db-btn.primary { background:var(--color-brand-gradient); color:#fff; border:none; }
    .db-btn.danger { background:#fee2e2; color:#991b1b; border-color:#fecaca; }
    .db-banner { position:fixed; top:8px; left:50%; transform:translateX(-50%); z-index:9999; background:#f59e0b; color:#fff; padding:10px 14px; border-radius:12px; font-family:'Cairo',sans-serif; font-size:13px; font-weight:700; display:flex; gap:10px; align-items:center; box-shadow:0 8px 20px rgba(0,0,0,.2); max-width:92vw; }
    .db-banner button { background:#fff; color:#92400e; border:none; border-radius:8px; padding:6px 10px; font-family:inherit; font-weight:700; cursor:pointer; font-size:12px; }
  `;
  document.head.appendChild(style);

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmtBytes(b) {
    b = Number(b || 0);
    if (b < 1024) return b + " B";
    if (b < 1024 * 1024) return (b / 1024).toFixed(1) + " KB";
    if (b < 1024 * 1024 * 1024) return (b / (1024 * 1024)).toFixed(1) + " MB";
    return (b / (1024 * 1024 * 1024)).toFixed(2) + " GB";
  }
  function toast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.add("hidden"), 2600);
  }

  async function getUsage() {
    const res = await sb.rpc("admin_db_usage");
    if (res.error) throw res.error;
    return res.data;
  }

  async function getRole() {
    try {
      const s = await sb.auth.getSession();
      const session = s && s.data && s.data.session;
      if (!session || !session.user) return null;
      const p = await sb.from("profiles").select("role").eq("id", session.user.id).maybeSingle();
      return p.data ? p.data.role : null;
    } catch (_) {
      return null;
    }
  }

  /* ===== شريط التحذير الثابت للمدير ===== */
  function ensureBanner() {
    let b = document.getElementById("dbWarnBanner");
    if (!b) {
      b = document.createElement("div");
      b.id = "dbWarnBanner";
      b.className = "db-banner hidden";
      document.body.appendChild(b);
    }
    return b;
  }
  function hideBanner() {
    const b = document.getElementById("dbWarnBanner");
    if (b) b.classList.add("hidden");
  }
  function showBanner(percent, mb) {
    const b = ensureBanner();
    b.innerHTML = `<span>⚠️ مساحة قاعدة البيانات ${percent}% (${mb} MB) — يُفضّل التنظيف</span>
      <button id="dbBannerOpen">فتح التخزين</button>`;
    b.classList.remove("hidden");
    const btn = b.querySelector("#dbBannerOpen");
    if (btn) btn.onclick = () => {
      const nav = document.querySelector('.drawer-item[data-nav="db"]');
      if (nav) nav.click();
    };
  }

  async function checkWarning() {
    try {
      const role = await getRole();
      if (role !== "admin") { hideBanner(); return; }
      const u = await getUsage();
      const pct = Number(u.percent || 0);
      if (pct >= 75) showBanner(pct, u.used_mb);
      else hideBanner();
    } catch (_) {}
  }

  /* ===== صفحة التخزين ===== */
  function renderPage(container) {
    container.innerHTML = `<div class="panel"><p>جاري حساب مساحة قاعدة البيانات...</p></div>`;
    (async function () {
      try {
        const u = await getUsage();
        const pct = Math.min(100, Number(u.percent || 0));
        const color = pct >= 90 ? "#ef4444" : pct >= 75 ? "#f59e0b" : "#10b981";
        const warning = pct >= 90
          ? `<div class="db-danger">🚨 تجاوزت 90% من مساحة القاعدة! احذف محادثات/رسائل قديمة فوراً.</div>`
          : pct >= 75
            ? `<div class="db-warn">⚠️ تجاوزت 75% من مساحة القاعدة. يُفضّل تنظيف المحادثات القديمة.</div>`
            : "";

        const tables = Array.isArray(u.tables) ? u.tables.slice(0, 12) : [];
        const tablesHtml = tables.map(t => `
          <div class="db-table-row">
            <span class="db-table-name">${esc(t.table_name)}</span>
            <span>${esc(t.pretty_size || fmtBytes(t.total_bytes))} • ${t.live_rows || 0} صف</span>
          </div>
        `).join("") || `<div class="db-sub">لا توجد جداول.</div>`;

        container.innerHTML = `
          <div class="db-wrap">
            <div class="db-head"><h2>💾 مساحة قاعدة البيانات (Supabase)</h2></div>

            <div class="db-card">
              <div class="db-big">${pct}% مستخدم</div>
              <div class="db-sub">المستخدم: ${u.used_mb} MB من ${u.limit_mb} MB • المتبقي: ${u.free_mb} MB</div>
              <div class="db-bar"><i style="width:${pct}%;background:${color};"></i></div>
              <div class="db-sub">الحجم الفعلي من قاعدة البيانات: ${fmtBytes(u.used_bytes)} (pg_database_size)</div>
              ${warning}
            </div>

            <div class="db-card">
              <div class="db-sub" style="margin-bottom:8px;">أكبر الجداول في schema public (الحجم يشمل الفهارس والـ TOAST):</div>
              ${tablesHtml}
            </div>

            <div class="db-card">
              <div class="db-actions">
                <button class="db-btn" id="dbRefresh">🔄 تحديث</button>
                <button class="db-btn danger" id="dbCleanupDeleted">🧹 حذف الرسائل المحذوفة نهائياً</button>
                <button class="db-btn" id="dbGoConv">💬 إدارة المحادثات</button>
                <button class="db-btn" id="dbSetQuota">⚙️ تعديل الحد (${u.limit_mb} MB)</button>
              </div>
              <div class="db-sub" style="margin-top:10px;">
                ملاحظة: الحذف من قاعدة البيانات يحرر مساحة Supabase، لكنه <strong>لا يحذف</strong> الصور/الفيديوهات من Cloudinary — لتحرير حصة Cloudinary يجب حذفها من لوحة Cloudinary.
              </div>
            </div>
          </div>
        `;

        container.querySelector("#dbRefresh").onclick = () => renderPage(container);

        container.querySelector("#dbCleanupDeleted").onclick = async () => {
          if (!confirm("حذف جميع الرسائل المحذوفة (soft-deleted) نهائياً من قاعدة البيانات؟")) return;
          const res = await sb.rpc("admin_cleanup_deleted_messages");
          if (res.error) { toast("خطأ: " + res.error.message); return; }
          toast("تم حذف " + ((res.data && res.data.deleted) || 0) + " رسالة نهائياً ✅");
          renderPage(container);
        };

        container.querySelector("#dbGoConv").onclick = () => {
          const statsBtn = document.querySelector('.drawer-item[data-nav="stats"]');
          if (statsBtn) statsBtn.click();
          setTimeout(() => {
            const tab = document.querySelector('.as-tab[data-tab="conversations"]');
            if (tab) tab.click();
          }, 500);
        };

        container.querySelector("#dbSetQuota").onclick = async () => {
          const val = prompt("حد مساحة قاعدة البيانات بالميجابايت (الخطة المجانية غالباً 500MB):", u.limit_mb);
          if (!val) return;
          const mb = parseInt(val, 10);
          if (!mb || mb <= 0) { toast("قيمة غير صالحة"); return; }
          const { error } = await sb.from("app_settings").upsert(
            { key: "db_quota", value: { mb } },
            { onConflict: "key" }
          );
          if (error) { toast("خطأ: " + error.message); return; }
          toast("تم تحديث الحد إلى " + mb + " MB ✅");
          renderPage(container);
        };
      } catch (err) {
        container.innerHTML = `<div class="panel"><h3>غير مصرح أو خطأ</h3><p>${esc(err.message || err)}</p></div>`;
      }
    })();
  }

  /* ===== التقاط الضغط على زر التخزين في القائمة الجانبية ===== */
  document.addEventListener("click", function (e) {
    const btn = e.target && e.target.closest ? e.target.closest('.drawer-item[data-nav="db"]') : null;
    if (!btn) return;
    const main = document.getElementById("mainContent");
    if (main) renderPage(main);
  });

  /* ===== تشغيل التحذير تلقائياً ===== */
  sb.auth.onAuthStateChange(function () { setTimeout(checkWarning, 1500); });
  setTimeout(checkWarning, 2500);
  setInterval(checkWarning, 120000);
})();
