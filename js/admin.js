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
          <button class="tab-btn ${tab === "study" ? "active" : ""}" data-tab="study">📚 دراستي</button>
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
            <div style="flex:1;min-width:0;"><strong>${esc(sec.icon || "")} ${esc(title)}</strong><small>${esc(sec.id)}</small>
            <input class="input" style="margin:4px 0 0;" value="${esc(title)}" data-sec-name="${esc(sec.id)}" placeholder="اسم القسم عند جميع المستخدمين"></div>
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
            const nameInp = list.querySelector(`input[data-sec-name="${id}"]`);
            const secRow = rows.find(function (x) { return x.id === id; });
            const { error } = await sb.from("sections").update({ is_enabled: chk.checked }).eq("id", id);
            if (error) { toast("خطأ: " + error.message); return; }
            if (secRow && nameInp && nameInp.value.trim()) {
              const up = await sb.from("ui_strings").upsert({ key: secRow.title_key, locale: "ar", value: nameInp.value.trim() }, { onConflict: "key,locale" });
              if (up.error) { toast("خطأ في الاسم: " + up.error.message); return; }
              state.strings[secRow.title_key] = nameInp.value.trim();
            }
            await loadDynamicData();
            applyStrings();
            toast("تم تحديث القسم واسمه عند جميع المستخدمين ✅");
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
        const [permsRes, rolesRes, usersRes, ovRes] = await Promise.all([
          sb.from("permissions").select("*").order("id"),
          sb.from("roles").select("*"),
          sb.from("profiles").select("id, display_name, role").order("created_at"),
          sb.from("app_settings").select("value").eq("key", "user_permissions").maybeSingle()
        ]);
        const userOverrides = (ovRes && ovRes.data && ovRes.data.value) || {};
        // أقسام بلا صلاحيات مسجلة في القاعدة: تُضاف هنا لتغطية جميع الأقسام
        const extraPerms = [
          { id: "ourworld.view", description: "عرض عالمنا", section_id: "ourworld" },
          { id: "study.view", description: "عرض دراستي", section_id: "study" },
          { id: "study.ai", description: "مساعد دراستي الذكي والواجب", section_id: "study" },
          { id: "study.exams", description: "امتحانات دراستي", section_id: "study" },
          { id: "quick_links.view", description: "عرض حساباتي وروابطي", section_id: "quick_links" },
          { id: "quick_links.create", description: "إضافة رابط", section_id: "quick_links" },
          { id: "quick_links.delete", description: "حذف رابط", section_id: "quick_links" },
          { id: "media.view", description: "عرض الوسائط", section_id: "media" },
          { id: "media.delete", description: "حذف وسائط", section_id: "media" },
          { id: "profile.update", description: "تعديل الملف الشخصي", section_id: "profile" }
        ];

        const perms = (permsRes.data || []).concat(extraPerms.filter(function (e) { return !(permsRes.data || []).some(function (x) { return x.id === e.id; }); }));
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
            <h3>👤 صلاحيات مستخدم محدد</h3>
            <p style="font-size:12px;color:var(--color-text-muted);margin-bottom:10px;">اختر مستخدماً واحداً وامنحه أو اسحب منه صلاحيات في جميع الأقسام، دون بقية الأعضاء. «افتراضي» يعني كصلاحيات دوره، و«منح» يضيفها له وحده، و«سحب» يمنعها عنه وحده حتى لو كانت لبقية الأعضاء. سحب «عرض» قسم يخفي القسم عنه ويمنع دخوله.</p>
            <select class="input" id="permUserSelect" style="width:100%;margin-bottom:10px;"></select>
            <div id="userPermGroups"></div>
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

        // صلاحيات مستخدم محدد
        const userSel = body.querySelector("#permUserSelect");
        const userGroups = body.querySelector("#userPermGroups");
        users.filter(function (u) { return u.role !== "admin"; }).forEach(function (u) {
          const o = document.createElement("option"); o.value = u.id;
          o.textContent = (u.display_name || "مستخدم") + " (" + (u.role === "guest" ? "زائر" : "عضو") + ")";
          userSel.appendChild(o);
        });
        function renderUserPerms() {
          const uid = userSel.value;
          const ov = userOverrides[uid] || { grant: [], revoke: [] };
          userGroups.innerHTML = uid ? "" : "<p style='font-size:12px;'>لا مستخدمين بعد.</p>";
          Object.keys(bySec).forEach(function (secId) {
            const secTitle = secId === "general" ? "عام" : (state.strings["section." + secId] || secId);
            const g = document.createElement("div");
            g.style.cssText = "border:1px solid var(--color-border);border-radius:14px;padding:10px;margin-bottom:10px;background:var(--color-surface-muted);";
            g.innerHTML = `<strong style="display:block;font-size:13px;margin-bottom:6px;">${esc(secTitle)}</strong>`;
            bySec[secId].forEach(function (p) {
              const row = document.createElement("div");
              row.style.cssText = "display:flex;align-items:center;gap:8px;padding:5px 0;font-size:12px;";
              const val = (ov.grant || []).includes(p.id) ? "grant" : ((ov.revoke || []).includes(p.id) ? "revoke" : "default");
              row.innerHTML = `<span style="flex:1;min-width:0;">${esc(p.description || p.id)} <small style="color:var(--color-text-muted);">(${esc(p.id)})</small></span>
                <select class="input" data-user-perm="${esc(p.id)}" style="width:auto;margin:0;padding:5px 8px;">
                  <option value="default" ${val === "default" ? "selected" : ""}>افتراضي</option>
                  <option value="grant" ${val === "grant" ? "selected" : ""}>✅ منح</option>
                  <option value="revoke" ${val === "revoke" ? "selected" : ""}>⛔ سحب</option>
                </select>`;
              g.appendChild(row);
            });
            userGroups.appendChild(g);
          });
          userGroups.querySelectorAll("select[data-user-perm]").forEach(function (sel) {
            sel.onchange = async function () {
              const permId = sel.getAttribute("data-user-perm");
              const cur = userOverrides[uid] || { grant: [], revoke: [] };
              cur.grant = (cur.grant || []).filter(function (x) { return x !== permId; });
              cur.revoke = (cur.revoke || []).filter(function (x) { return x !== permId; });
              if (sel.value === "grant") cur.grant.push(permId);
              if (sel.value === "revoke") cur.revoke.push(permId);
              userOverrides[uid] = cur;
              const { error } = await sb.from("app_settings").upsert({ key: "user_permissions", value: userOverrides }, { onConflict: "key" });
              if (error) { toast("خطأ: " + error.message); return; }
              toast(sel.value === "grant" ? "مُنحت له وحده ✅" : sel.value === "revoke" ? "سُحبت منه وحده ⛔" : "عاد للافتراضي");
            };
          });
        }
        userSel.onchange = renderUserPerms;
        renderUserPerms();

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

      // 7) تبويب دراستي: إدارة محتوى الكتب والحلول دون تعديل كود
      if (tab === "study") {
        const res = await sb.from("app_settings").select("value").eq("key", "study_content").maybeSingle();
        const content = (res.data && res.data.value) || { solutions: {}, books: [] };
        const solCount = Object.values(content.solutions || {}).reduce(function (n, arr) { return n + (arr ? arr.length : 0); }, 0);
        body.innerHTML = `
          <div class="panel"><h3>💗 معاينة مخاطبة المساعد لفاطمة (فطومة)</h3>
          <p style="font-size:12px;color:var(--color-text-muted)">مخصصة لحسابها فقط: يا فطومة، يا حبيبتي، يا قلبي، يا بطلة، يا شطورة، بصيغة المؤنث دائماً وباعتدال. هذه معاينة وسجل ردود تجريبية تولّدها أنت من هنا، وليست محادثاتها الحقيقية.</p>
          <div style="background:rgba(236,72,153,.08);border-radius:12px;padding:12px;line-height:1.95;font-size:14px">
            <div>🤖 <b>يحيى:</b> أهلاً يا فطومة يا حبيبتي 💗 نبدأ الدرس خطوة خطوة، وانتبهي لهذه النقطة يا بطلة.</div>
            <div>🤖 <b>يحيى:</b> أحسنتِ يا شطورة! هل فهمتِ يا قلبي؟ جرّبي الآن مثالاً صغيراً بنفسك.</div>
            <div>🤖 <b>يحيى:</b> لا بأس يا فطومة، أعيدها لك بطريقة أبسط… عند أي جزء توقفتِ بالضبط يا حبيبتي؟</div>
          </div>
          <label style="font-size:12px;display:block;margin-top:10px;">سؤال تجريبي لمعاينة رد حي بنفس مخاطبتها</label>
          <textarea class="input" id="stSweetQ" rows="2">اشرحي لي باختصار ما العدد المركب؟</textarea>
          <button class="btn-primary" id="stSweetTry">🤖 توليد رد تجريبي حي</button>
          <div id="stSweetOut" style="margin-top:10px"></div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px">
            <strong style="font-size:13px">📋 سجل الردود التجريبية</strong>
            <button class="btn-secondary" id="stSweetClear" style="padding:4px 12px">🧹 تنظيف السجل</button>
          </div>
          <div id="stSweetLog" style="margin-top:6px"></div></div>
          <div class="panel"><h3>📚 إدارة محتوى دراستي</h3>
          <p style="font-size:12px;color:var(--color-text-muted)">أضف حل تمرين جديداً فيظهر في تبويب «تمارين الدرس» عند درسه مباشرة، دون تعديل كود. الحلول المضافة من هنا: ${solCount}. الكتب وصفحاتها في Cloudinary (chatpro-books) وتُدار من قسم موادّي المرفوعة.</p>
          <label style="font-size:12px;">معرّف الدرس (مثل math-1-5 أو chemistry-2-3)</label>
          <input class="input" id="stLessonId" placeholder="math-1-5">
          <label style="font-size:12px;">رقم التمرين كما في الكتاب</label>
          <input class="input" id="stExN" placeholder="١-أ">
          <label style="font-size:12px;">رقم صفحة الكتاب</label>
          <input class="input" id="stExPage" type="number" placeholder="38">
          <label style="font-size:12px;">نص السؤال</label>
          <textarea class="input" id="stExQ" rows="2"></textarea>
          <label style="font-size:12px;">خطوات الحل (كل خطوة في سطر)</label>
          <textarea class="input" id="stExSteps" rows="4"></textarea>
          <label style="font-size:12px;">الإجابة النهائية</label>
          <input class="input" id="stExAns">
          <button class="btn-primary" id="stExSave">حفظ الحل ونشره في دراستي</button>
          <div id="stExList" style="margin-top:10px"></div></div>`;
        // معاينة مخاطبة فاطمة: رد حي + سجل تجريبي محفوظ على جهاز المدير
        (function sweetPreview() {
          const out = body.querySelector("#stSweetOut");
          const logEl = body.querySelector("#stSweetLog");
          function loadLog() { try { return JSON.parse(localStorage.getItem("stSweetPreviewLog") || "[]"); } catch (e) { return []; } }
          function drawLog() {
            const rows = loadLog();
            logEl.innerHTML = rows.length ? rows.map(function (r) {
              return `<div style="background:rgba(124,58,237,.07);border-radius:12px;padding:10px 12px;margin:8px 0;line-height:1.9;white-space:pre-wrap"><small style="opacity:.7">${esc(r.at || "")} • سؤال تجريبي: ${esc(r.q || "")}</small>\n🤖 <b>يحيى:</b> ${esc(r.a || "")}</div>`;
            }).join("") : "<p style=\"font-size:12px\">لا ردود تجريبية بعد. اضغط «توليد رد تجريبي حي».</p>";
          }
          drawLog();
          body.querySelector("#stSweetClear").onclick = function () {
            try { localStorage.removeItem("stSweetPreviewLog"); } catch (e) {}
            drawLog(); toast("تم تنظيف سجل المعاينة ✅");
          };
          body.querySelector("#stSweetTry").onclick = async function () {
            const btn = this;
            const q = body.querySelector("#stSweetQ").value.trim() || "اشرحي لي باختصار ما العدد المركب؟";
            btn.disabled = true; btn.textContent = "⏳ يحيى يجهّز الرد التجريبي…";
            out.innerHTML = "";
            try {
              const res = await fetch("/api/explain", { method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ mode: "ask", subject: "الرياضيات", lesson: "العدد المركب", question: q, addressForm: "sweet" }) });
              const data = await res.json().catch(function () { return {}; });
              if (!res.ok || !data.answer) throw new Error(data.error || "تعذّر توليد الرد الآن");
              out.innerHTML = `<div style="background:rgba(236,72,153,.08);border-radius:12px;padding:12px;line-height:1.95;white-space:pre-wrap">🤖 <b>يحيى:</b> ${esc(data.answer)}</div>`;
              const rows = loadLog();
              rows.unshift({ at: new Date().toLocaleString("ar", { dateStyle: "medium", timeStyle: "short" }), q: q, a: data.answer });
              try { localStorage.setItem("stSweetPreviewLog", JSON.stringify(rows.slice(0, 20))); } catch (e) {}
              drawLog();
            } catch (e) {
              out.innerHTML = `<p style="font-size:13px">⚠️ ${esc(e.message || "حدث خطأ")}</p>`;
            } finally { btn.disabled = false; btn.textContent = "🤖 توليد رد تجريبي حي"; }
          };
        })();
        const listEl = body.querySelector("#stExList");
        function drawList() {
          const rows = [];
          Object.keys(content.solutions || {}).forEach(function (lid) {
            (content.solutions[lid] || []).forEach(function (it, i) { rows.push({ lid: lid, i: i, it: it }); });
          });
          listEl.innerHTML = rows.length ? rows.map(function (r) {
            return `<div class="list-row"><div style="flex:1;min-width:0;"><strong>${esc(r.lid)} • تمرين ${esc(r.it.n || "")}</strong><small>${esc(r.it.q || "")}</small></div>
            <button class="btn-secondary" data-del="${esc(r.lid)}:${r.i}">حذف</button></div>`;
          }).join("") : "<p style=\"font-size:12px\">لا حلول مضافة من لوحة الإدارة بعد.</p>";
          listEl.querySelectorAll("[data-del]").forEach(function (btn) {
            btn.onclick = async function () {
              const parts = btn.getAttribute("data-del").split(":");
              content.solutions[parts[0]].splice(+parts[1], 1);
              const { error } = await sb.from("app_settings").upsert({ key: "study_content", value: content });
              if (error) { toast("خطأ: " + error.message); return; }
              toast("تم الحذف ✅"); drawList();
            };
          });
        }
        drawList();
        body.querySelector("#stExSave").onclick = async function () {
          const lid = body.querySelector("#stLessonId").value.trim();
          const q = body.querySelector("#stExQ").value.trim();
          if (!lid || !q) { toast("أدخل معرّف الدرس ونص السؤال"); return; }
          content.solutions = content.solutions || {};
          content.solutions[lid] = content.solutions[lid] || [];
          content.solutions[lid].push({
            n: body.querySelector("#stExN").value.trim(),
            page: parseInt(body.querySelector("#stExPage").value, 10) || null,
            q: q,
            steps: body.querySelector("#stExSteps").value.split("\n").map(function (x) { return x.trim(); }).filter(Boolean),
            answer: body.querySelector("#stExAns").value.trim()
          });
          const { error } = await sb.from("app_settings").upsert({ key: "study_content", value: content });
          if (error) { toast("خطأ: " + error.message); return; }
          toast("تم حفظ الحل ونشره في دراستي ✅"); drawList();
        };
      }

    }
  };
})();
