// ============================================================================
// js/admin.js — لوحة الإدارة
// التبويبات: النصوص، الألوان والثيم، الأقسام، الهوية، الصلاحيات، المستخدمون
// ============================================================================

(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  window.AdminPro = {
    cleanup() {},
    async render(container, ctx) {
      const { sb, state, toast, loadDynamicData, applyTokens, applyStrings } = ctx;

      // التحقق من الصلاحية
      if (!state.profile || state.profile.role !== "admin") {
        container.innerHTML = `<div class="panel"><h3>غير مصرح</h3><p>هذه اللوحة للمدير فقط.</p></div>`;
        return;
      }

      const tab = state.adminTab || "strings";

      container.innerHTML = `
        <div class="tabs">
          <button class="tab-btn ${tab === "strings" ? "active" : ""}" data-tab="strings">النصوص</button>
          <button class="tab-btn ${tab === "tokens" ? "active" : ""}" data-tab="tokens">الألوان والثيم</button>
          <button class="tab-btn ${tab === "sections" ? "active" : ""}" data-tab="sections">الأقسام</button>
          <button class="tab-btn ${tab === "branding" ? "active" : ""}" data-tab="branding">الهوية</button>
          <button class="tab-btn ${tab === "permissions" ? "active" : ""}" data-tab="permissions">الصلاحيات</button>
          <button class="tab-btn ${tab === "users" ? "active" : ""}" data-tab="users">👥 المستخدمون</button>
        </div>
        <div id="adminBody"></div>
      `;

      container.querySelectorAll(".tab-btn").forEach(function (b) {
        b.onclick = function () {
          state.adminTab = b.getAttribute("data-tab");
          window.AdminPro.render(container, ctx);
        };
      });

      const body = container.querySelector("#adminBody");

      // ======================================================================
      // 1) تبويب النصوص (ui_strings)
      // ======================================================================
      if (tab === "strings") {
        const res = await sb.from("ui_strings").select("*").eq("locale", "ar").order("key");
        const rows = res.data || [];
        body.innerHTML = `<div class="panel"><h3>تعديل النصوص (${rows.length})</h3><div id="stringsList"></div></div>`;
        const list = body.querySelector("#stringsList");
        rows.forEach(function (item) {
          const div = document.createElement("div");
          div.className = "list-row";
          div.innerHTML = `
            <div style="flex:1;min-width:0;"><small>${esc(item.key)}</small>
            <input class="input" style="margin:4px 0 0;" value="${esc(item.value || "")}" data-key="${esc(item.key)}"></div>
            <button class="btn-secondary save-string" data-key="${esc(item.key)}">حفظ</button>
          `;
          list.appendChild(div);
        });
        list.querySelectorAll(".save-string").forEach(function (btn) {
          btn.onclick = async function () {
            const key = btn.getAttribute("data-key");
            const input = list.querySelector(`input[data-key="${key}"]`);
            const { error } = await sb.from("ui_strings").update({ value: input.value }).eq("key", key).eq("locale", "ar");
            if (error) { toast("خطأ: " + error.message); return; }
            state.strings[key] = input.value;
            applyStrings();
            toast("تم حفظ النص ✅");
          };
        });
      }

      // ======================================================================
      // 2) تبويب الألوان والثيم (theme_tokens)
      // ======================================================================
      if (tab === "tokens") {
        const res = await sb.from("theme_tokens").select("*").order("category");
        const rows = res.data || [];
        body.innerHTML = `<div class="panel"><h3>تعديل الألوان والثيم (${rows.length})</h3><div id="tokensList"></div></div>`;
        const list = body.querySelector("#tokensList");
        rows.forEach(function (item) {
          const div = document.createElement("div");
          div.className = "list-row";
          div.innerHTML = `
            <div style="flex:1;min-width:0;"><small>${esc(item.token_name)}</small>
            <input class="input" style="margin:4px 0 0;" value="${esc(item.value || "")}" data-token="${esc(item.token_name)}"></div>
            <button class="btn-secondary save-token" data-token="${esc(item.token_name)}">حفظ</button>
          `;
          list.appendChild(div);
        });
        list.querySelectorAll(".save-token").forEach(function (btn) {
          btn.onclick = async function () {
            const name = btn.getAttribute("data-token");
            const input = list.querySelector(`input[data-token="${name}"]`);
            const { error } = await sb.from("theme_tokens").update({ value: input.value }).eq("token_name", name);
            if (error) { toast("خطأ: " + error.message); return; }
            state.tokens[name] = input.value;
            applyTokens();
            toast("تم تحديث الثيم فوراً ✅");
          };
        });
      }

      // ======================================================================
      // 3) تبويب الأقسام (sections)
      // ======================================================================
      if (tab === "sections") {
        const res = await sb.from("sections").select("*").order("sort_order");
        const rows = res.data || [];
        body.innerHTML = `<div class="panel"><h3>إدارة الأقسام (${rows.length})</h3><div id="secList"></div></div>`;
        const list = body.querySelector("#secList");
        rows.forEach(function (sec) {
          const title = state.strings[sec.title_key] || sec.id;
          const div = document.createElement("div");
          div.className = "list-row";
          div.innerHTML = `
            <div style="flex:1;min-width:0;"><strong>${esc(sec.icon || "")} ${esc(title)}</strong><small>${esc(sec.id)}</small></div>
            <label style="font-size:12px;display:flex;align-items:center;gap:4px;">
              <input type="checkbox" ${sec.is_enabled ? "checked" : ""} data-sec-en="${esc(sec.id)}"> مفعّل
            </label>
            <button class="btn-secondary save-sec" data-sec="${esc(sec.id)}">حفظ</button>
          `;
          list.appendChild(div);
        });
        list.querySelectorAll(".save-sec").forEach(function (btn) {
          btn.onclick = async function () {
            const id = btn.getAttribute("data-sec");
            const chk = list.querySelector(`input[data-sec-en="${id}"]`);
            const { error } = await sb.from("sections").update({ is_enabled: chk.checked }).eq("id", id);
            if (error) { toast("خطأ: " + error.message); return; }
            await loadDynamicData();
            toast("تم تحديث القسم ✅");
          };
        });
      }

      // ======================================================================
      // 4) تبويب الهوية (branding)
      // ======================================================================
      if (tab === "branding") {
        const brand = state.settings.branding || {};
        body.innerHTML = `
          <div class="panel">
            <h3>الهوية العامة</h3>
            <label style="font-size:12px;">اسم التطبيق</label>
            <input class="input" id="brandName" value="${esc(brand.app_name || "")}">
            <label style="font-size:12px;">الشعار النصي</label>
            <input class="input" id="brandTagline" value="${esc(brand.tagline || "")}">
            <label style="font-size:12px;">اسم العالم</label>
            <input class="input" id="brandWorld" value="${esc(brand.world_name || "")}">
            <button class="btn-primary" id="saveBrand">حفظ الهوية</button>
          </div>
        `;
        body.querySelector("#saveBrand").onclick = async function () {
          const newBrand = {
            ...brand,
            app_name: body.querySelector("#brandName").value.trim(),
            tagline: body.querySelector("#brandTagline").value.trim(),
            world_name: body.querySelector("#brandWorld").value.trim()
          };
          const { error } = await sb.from("app_settings").update({ value: newBrand }).eq("key", "branding");
          if (error) { toast("خطأ: " + error.message); return; }
          state.settings.branding = newBrand;
          applyTokens();
          toast("تم حفظ الهوية ✅");
        };
      }

      // ======================================================================
      // 5) تبويب الصلاحيات (permissions + roles)
      // ======================================================================
      if (tab === "permissions") {
        const [permsRes, rolesRes, usersRes] = await Promise.all([
          sb.from("permissions").select("*").order("id"),
          sb.from("roles").select("*"),
          sb.from("profiles").select("id, display_name, role").order("created_at")
        ]);

        const perms = permsRes.data || [];
        const roles = rolesRes.data || [];
        const users = usersRes.data || [];
        const memberRole = roles.find(function (r) { return r.name === "member"; });
        const rolePermsRes = memberRole
          ? await sb.from("role_permissions").select("permission_id").eq("role_id", memberRole.id)
          : { data: [] };
        const memberPermSet = new Set((rolePermsRes.data || []).map(function (x) { return x.permission_id; }));

        body.innerHTML = `
          <div class="panel">
            <h3>صلاحيات المستخدمين (دور العضو)</h3>
            <p style="font-size:12px;color:var(--color-text-muted);margin-bottom:10px;">
              أنت كمدير تملك كل الصلاحيات دائماً. من هنا تمنح أو تسحب الصلاحيات لبقية المستخدمين (دور member). أي تغيير يُطبَّق فوراً في قاعدة البيانات (RLS) والواجهة.
            </p>
            <div id="permGroups"></div>
          </div>
          <div class="panel">
            <h3>أدوار المستخدمين</h3>
            <div id="usersRolesList"></div>
          </div>
        `;

        const groupsEl = body.querySelector("#permGroups");
        const bySec = {};
        perms.forEach(function (p) {
          const sec = p.section_id || "general";
          if (!bySec[sec]) bySec[sec] = [];
          bySec[sec].push(p);
        });

        Object.keys(bySec).forEach(function (secId) {
          const secTitle = secId === "general" ? "عام" : (state.strings["section." + secId] || secId);
          const groupDiv = document.createElement("div");
          groupDiv.style.cssText = "border:1px solid var(--color-border);border-radius:14px;padding:10px;margin-bottom:10px;background:var(--color-surface-muted);";
          groupDiv.innerHTML = `<strong style="display:block;font-size:13px;margin-bottom:6px;">${esc(secTitle)}</strong>`;
          bySec[secId].forEach(function (p) {
            const row = document.createElement("label");
            row.style.cssText = "display:flex;align-items:center;gap:8px;padding:6px 0;font-size:12px;cursor:pointer;";
            const checked = memberPermSet.has(p.id) ? "checked" : "";
            row.innerHTML = `
              <input type="checkbox" ${checked} data-perm="${esc(p.id)}" style="width:17px;height:17px;accent-color:var(--color-brand-primary);">
              <span>${esc(p.description || p.id)} <small style="color:var(--color-text-muted);">(${esc(p.id)})</small></span>
            `;
            groupDiv.appendChild(row);
          });
          groupsEl.appendChild(groupDiv);
        });

        groupsEl.querySelectorAll("input[data-perm]").forEach(function (chk) {
          chk.onchange = async function () {
            if (!memberRole) return;
            const permId = chk.getAttribute("data-perm");
            if (chk.checked) {
              await sb.from("role_permissions").insert({ role_id: memberRole.id, permission_id: permId });
            } else {
              await sb.from("role_permissions").delete().eq("role_id", memberRole.id).eq("permission_id", permId);
            }
            toast(chk.checked ? "تم منح الصلاحية ✅" : "تم سحب الصلاحية");
          };
        });

        const usersList = body.querySelector("#usersRolesList");
        users.forEach(function (u) {
          const isSelf = u.id === state.user.id;
          const div = document.createElement("div");
          div.className = "list-row";
          div.innerHTML = `
            <div style="flex:1;min-width:0;">
              <strong>${esc(u.display_name || "مستخدم")}</strong>
              <small>${esc(u.id)}</small>
            </div>
            <select class="input" style="width:auto;margin:0;padding:6px 10px;" ${isSelf ? "disabled" : ""} data-user-role="${esc(u.id)}">
              <option value="admin" ${u.role === "admin" ? "selected" : ""}>مدير</option>
              <option value="member" ${u.role === "member" ? "selected" : ""}>عضو</option>
              <option value="guest" ${u.role === "guest" ? "selected" : ""}>زائر (عرض فقط)</option>
            </select>
          `;
          usersList.appendChild(div);
        });

        usersList.querySelectorAll("select[data-user-role]").forEach(function (sel) {
          sel.onchange = async function () {
            const uid = sel.getAttribute("data-user-role");
            const role = sel.value;
            const { error } = await sb.from("profiles").update({ role }).eq("id", uid);
            if (error) { toast("خطأ: " + error.message); return; }
            toast("تم تحديث دور المستخدم ✅");
          };
        });
      }

      // ======================================================================
      // 6) تبويب المستخدمين (admin_users.js) — الجديد
      //    يتضمن: البريد اليدوي للإشعارات، سجل الإشعارات، إدارة المستخدمين
      //    (تعديل/كلمة مرور/بريد/حظر/حذف + عرض IP والجهاز والمتصفح)
      // ======================================================================
      if (tab === "users" && window.AdminUsersPro) {
        window.AdminUsersPro.render(body, ctx);
      }

    }
  };
})();
