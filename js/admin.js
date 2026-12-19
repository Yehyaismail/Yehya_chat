(function () {
  "use strict";

  window.AdminPro = {
    cleanup() {},
    async render(container, ctx) {
      const { sb, state, toast, loadDynamicData, applyTokens, applyStrings } = ctx;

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
        </div>
        <div id="adminBody"></div>
      `;

      container.querySelectorAll(".tab-btn").forEach((b) => {
        b.onclick = () => {
          state.adminTab = b.getAttribute("data-tab");
          window.AdminPro.render(container, ctx);
        };
      });

      const body = container.querySelector("#adminBody");

      if (tab === "strings") {
        const res = await sb.from("ui_strings").select("*").eq("locale", "ar").order("key");
        const rows = res.data || [];
        body.innerHTML = `<div class="panel"><h3>تعديل النصوص (${rows.length})</h3><div id="stringsList"></div></div>`;
        const list = body.querySelector("#stringsList");
        rows.forEach((item) => {
          const div = document.createElement("div");
          div.className = "list-row";
          div.innerHTML = `
            <div style="flex:1;"><small>${item.key}</small>
            <input class="input" style="margin:4px 0 0;" value="${(item.value || "").replace(/"/g, "&quot;")}" data-key="${item.key}"></div>
            <button class="btn-secondary save-string" data-key="${item.key}">حفظ</button>
          `;
          list.appendChild(div);
        });
        list.querySelectorAll(".save-string").forEach((btn) => {
          btn.onclick = async () => {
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

      if (tab === "tokens") {
        const res = await sb.from("theme_tokens").select("*").order("category");
        const rows = res.data || [];
        body.innerHTML = `<div class="panel"><h3>تعديل الألوان والثيم (${rows.length})</h3><div id="tokensList"></div></div>`;
        const list = body.querySelector("#tokensList");
        rows.forEach((item) => {
          const div = document.createElement("div");
          div.className = "list-row";
          div.innerHTML = `
            <div style="flex:1;"><small>${item.token_name}</small>
            <input class="input" style="margin:4px 0 0;" value="${(item.value || "").replace(/"/g, "&quot;")}" data-token="${item.token_name}"></div>
            <button class="btn-secondary save-token" data-token="${item.token_name}">حفظ</button>
          `;
          list.appendChild(div);
        });
        list.querySelectorAll(".save-token").forEach((btn) => {
          btn.onclick = async () => {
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

      if (tab === "sections") {
        const res = await sb.from("sections").select("*").order("sort_order");
        const rows = res.data || [];
        body.innerHTML = `<div class="panel"><h3>إدارة الأقسام (${rows.length})</h3><div id="secList"></div></div>`;
        const list = body.querySelector("#secList");
        rows.forEach((sec) => {
          const title = state.strings[sec.title_key] || sec.id;
          const div = document.createElement("div");
          div.className = "list-row";
          div.innerHTML = `
            <div style="flex:1;"><strong>${sec.icon || ""} ${title}</strong><small>${sec.id}</small></div>
            <label style="font-size:12px;display:flex;align-items:center;gap:4px;">
              <input type="checkbox" ${sec.is_enabled ? "checked" : ""} data-sec-en="${sec.id}"> مفعّل
            </label>
            <button class="btn-secondary save-sec" data-sec="${sec.id}">حفظ</button>
          `;
          list.appendChild(div);
        });
        list.querySelectorAll(".save-sec").forEach((btn) => {
          btn.onclick = async () => {
            const id = btn.getAttribute("data-sec");
            const chk = list.querySelector(`input[data-sec-en="${id}"]`);
            const { error } = await sb.from("sections").update({ is_enabled: chk.checked }).eq("id", id);
            if (error) { toast("خطأ: " + error.message); return; }
            await loadDynamicData();
            toast("تم تحديث القسم ✅");
          };
        });
      }

      if (tab === "branding") {
        const brand = state.settings.branding || {};
        body.innerHTML = `
          <div class="panel">
            <h3>الهوية العامة</h3>
            <label style="font-size:12px;">اسم التطبيق</label>
            <input class="input" id="brandName" value="${(brand.app_name || "").replace(/"/g, "&quot;")}">
            <label style="font-size:12px;">الشعار النصي</label>
            <input class="input" id="brandTagline" value="${(brand.tagline || "").replace(/"/g, "&quot;")}">
            <label style="font-size:12px;">اسم العالم</label>
            <input class="input" id="brandWorld" value="${(brand.world_name || "").replace(/"/g, "&quot;")}">
            <button class="btn-primary" id="saveBrand">حفظ الهوية</button>
          </div>
        `;
        body.querySelector("#saveBrand").onclick = async () => {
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
    }
  };
})();
