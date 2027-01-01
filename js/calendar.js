// ============================================================================
// js/calendar.js — التقويم وجدول الأعمال (CalendarPro 📅)
// جدول أعمال + شبكة شهر بالميلادي والهجري + تنبيهات عبر الإيميل
// (البريد والموضوع والنص ووقت الإرسال تُحفظ مع الحدث، ويرسلها
//  scripts/send-reminders.mjs عبر Gmail في تشغيله اليومي)
// ============================================================================
(function () {
  "use strict";
  if (window.__CALENDAR_PRO_LOADED__) return;
  window.__CALENDAR_PRO_LOADED__ = true;
  if (!window.APP_CONFIG || !window.supabase) return;
  const cfg = window.APP_CONFIG;
  const sb = (window.ChatProSB || window.supabase.createClient(cfg.supabase.url, cfg.supabase.key));
  const MARK = "__CAL_ALERT__";

  if (!document.getElementById("calendar-pro-styles")) {
    const style = document.createElement("style");
    style.id = "calendar-pro-styles";
    style.textContent = `
      .cal-wrap{display:flex;flex-direction:column;gap:12px;width:100%;min-width:0}
      .cal-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
      .cal-head h2{font-size:19px;font-weight:800;margin:0;color:var(--color-text)}
      .cal-nav{display:flex;align-items:center;justify-content:space-between;gap:8px;background:var(--color-surface);border:1px solid var(--color-border);border-radius:16px;padding:10px 12px;box-shadow:var(--shadow-sm)}
      .cal-nav button{width:auto;padding:8px 14px;border-radius:10px;border:1px solid var(--color-border);background:var(--color-surface-muted);color:var(--color-text);font-family:inherit;font-weight:800;cursor:pointer}
      .cal-month{font-size:15px;font-weight:800;color:var(--color-text);text-align:center}
      .cal-month small{display:block;font-size:11px;font-weight:700;color:var(--color-text-muted)}
      .cal-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}
      .cal-dow{text-align:center;font-size:11px;font-weight:800;color:var(--color-text-muted);padding:4px 0}
      .cal-day{min-height:58px;background:var(--color-surface);border:1px solid var(--color-border);border-radius:12px;padding:6px;cursor:pointer;display:flex;flex-direction:column;gap:2px;min-width:0}
      .cal-day.other{opacity:.35}
      .cal-day.today{border-color:var(--color-brand-primary);box-shadow:0 0 0 2px var(--color-brand-primary) inset}
      .cal-day.sel{background:var(--color-surface-muted);border-color:var(--color-brand-primary)}
      .cal-num{font-size:13px;font-weight:800;color:var(--color-text)}
      .cal-hijri{font-size:9px;font-weight:700;color:var(--color-text-muted)}
      .cal-dot{font-size:9px;font-weight:700;color:#fff;background:var(--color-brand-primary);border-radius:999px;padding:1px 6px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .cal-dot.special{background:#ec4899}
      .cal-card{background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;padding:14px;box-shadow:var(--shadow-sm);display:flex;flex-direction:column;gap:8px}
      .cal-card h3{margin:0;font-size:14px;font-weight:800;color:var(--color-text)}
      .cal-ev{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;padding:10px 12px;background:var(--color-surface-muted);border-radius:12px}
      .cal-ev-title{font-size:13px;font-weight:800;color:var(--color-text)}
      .cal-ev-meta{font-size:11px;color:var(--color-text-muted);line-height:1.6}
      .cal-ev-btns{display:flex;gap:6px;flex-shrink:0}
      .cal-del,.cal-edit{width:auto;padding:6px 10px;border:none;border-radius:9px;color:#fff;font-family:inherit;font-size:11px;font-weight:800;cursor:pointer}
      .cal-del{background:var(--color-danger)}
      .cal-edit{background:var(--color-brand-primary)}
      .cal-empty{font-size:12px;color:var(--color-text-muted);margin:0}
      .cal-add-btn{width:auto;padding:10px 14px;font-size:13px;border-radius:12px}
      .cal-modal-overlay{position:fixed;inset:0;background:rgba(15,23,42,.5);z-index:500;display:flex;align-items:flex-start;justify-content:center;padding:16px;overflow-y:auto}
      .cal-modal{background:var(--color-surface);width:100%;max-width:460px;border-radius:20px;padding:16px;box-shadow:var(--shadow-lg);margin:auto}
      .cal-modal h3{font-size:17px;font-weight:800;margin:0 0 12px}
      .cal-label{display:block;font-size:12px;font-weight:700;color:var(--color-text-muted);margin:10px 0 4px}
      .cal-modal .input,.cal-modal textarea{margin-bottom:4px;width:100%}
      .cal-modal textarea{min-height:64px;padding:10px 12px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-surface-muted);font-family:inherit;font-size:14px;color:var(--color-text);resize:vertical}
      .cal-check{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:800;color:var(--color-text);margin:14px 0 4px;cursor:pointer}
      .cal-hint{font-size:11px;color:var(--color-text-muted);line-height:1.6;margin:4px 0 0}
      .cal-actions{display:flex;gap:8px;margin-top:14px}
      .cal-actions .btn-primary{flex:1;padding:12px}
      .cal-actions .btn-secondary{flex:1}
    `;
    document.head.appendChild(style);
  }

  function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
  function toast(msg){const el=document.getElementById("toast");if(!el)return;el.textContent=msg;el.classList.remove("hidden");clearTimeout(el._timer);el._timer=setTimeout(function(){el.classList.add("hidden");},3200);}
  function pad2(n){return String(n).padStart(2,"0");}
  function keyOf(d){return d.getFullYear()+"-"+pad2(d.getMonth()+1)+"-"+pad2(d.getDate());}
  function parseKey(k){const p=String(k).slice(0,10).split("-").map(Number);return new Date(p[0],p[1]-1,p[2]);}
  function hijriDay(d){try{return new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura",{day:"numeric"}).format(d);}catch(_){return "";}}
  function hijriFull(d){try{return new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura",{day:"numeric",month:"long",year:"numeric"}).format(d);}catch(_){return "";}}
  function gregFull(d){try{return d.toLocaleDateString("ar-EG",{weekday:"long",day:"numeric",month:"long",year:"numeric"});}catch(_){return keyOf(d);}}

  // بيانات التنبيه محفوظة JSON داخل description بعلامة خاصة
  function parseDesc(raw){
    const s=String(raw||"");
    if(s.indexOf(MARK)===0){try{const o=JSON.parse(s.slice(MARK.length));return{desc:o.desc||"",alert:o.alert||null};}catch(_){}}
    return{desc:s,alert:null};
  }
  function packDesc(desc,alert){return alert?MARK+JSON.stringify({desc:desc||"",alert:alert}):(desc||null);}

  let rootRef=null, ctxRef=null, events=[], specials=[], defaultEmail="", viewDate=new Date(), selectedKey=keyOf(new Date());

  async function load(){
    const [ev, sp, st] = await Promise.all([
      sb.from("calendar_events").select("*").order("event_date",{ascending:true}),
      sb.from("special_dates").select("id,title,date").order("date",{ascending:true}),
      sb.from("app_settings").select("value").eq("key","notifications").maybeSingle()
    ]);
    events = ev.data || [];
    specials = sp.data || [];
    const list = st && st.data && st.data.value && st.data.value.email_to;
    if(Array.isArray(list) && list.length) defaultEmail = list[0];
  }

  function dayItems(k){
    const evs = events.filter(e=>String(e.event_date).slice(0,10)===k).map(e=>{
      const p=parseDesc(e.description);
      return {title:e.title,special:false,id:e.id,ev:e,desc:p.desc,alert:p.alert};
    });
    const sps = specials.filter(s=>String(s.date).slice(5)===k.slice(5)).map(s=>({title:s.title,special:true,id:s.id,desc:"مناسبة خاصة ✨",alert:null}));
    return evs.concat(sps);
  }

  function evMeta(it){
    const e=it.ev||{};
    const parts=[];
    if(e.event_time)parts.push("🕐 "+String(e.event_time).slice(0,5));
    if(it.desc)parts.push(esc(it.desc));
    if(it.alert)parts.push("📧 تنبيه إلى "+esc(it.alert.email)+" • يُرسل "+esc(String(it.alert.send_at||"").replace("T"," ")));
    return parts.join("<br>");
  }

  function render(){
    if(!rootRef) return;
    const y=viewDate.getFullYear(), m=viewDate.getMonth();
    const first=new Date(y,m,1), startDow=(first.getDay()+6)%7;
    const daysIn=new Date(y,m+1,0).getDate(), prevDays=new Date(y,m,0).getDate();
    const monthName=first.toLocaleDateString("ar-EG",{month:"long",year:"numeric"});
    const hijriMonth=hijriFull(first)+" — "+hijriFull(new Date(y,m,daysIn));
    const dows=["الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت","الأحد"];
    let cells="";
    for(let i=0;i<42;i++){
      let d, other=false;
      if(i<startDow){d=new Date(y,m-1,prevDays-startDow+1+i);other=true;}
      else if(i>=startDow+daysIn){d=new Date(y,m+1,i-startDow-daysIn+1);other=true;}
      else d=new Date(y,m,i-startDow+1);
      const k=keyOf(d), items=dayItems(k);
      cells+=`<div class="cal-day${other?" other":""}${k===keyOf(new Date())?" today":""}${k===selectedKey?" sel":""}" data-day="${k}">
        <span class="cal-num">${d.getDate()}</span>
        <span class="cal-hijri">${esc(hijriDay(d))} هـ</span>
        ${items.slice(0,2).map(it=>`<span class="cal-dot${it.special?" special":""}">${esc(it.title)}</span>`).join("")}
        ${items.length>2?`<span class="cal-dot">+${items.length-2}</span>`:""}
      </div>`;
    }
    const selDate=parseKey(selectedKey), selItems=dayItems(selectedKey);
    const todayKey=keyOf(new Date());
    const agenda=events.filter(e=>String(e.event_date).slice(0,10)>=todayKey)
      .sort((a,b)=>(String(a.event_date)+String(a.event_time||"")).localeCompare(String(b.event_date)+String(b.event_time||"")));
    rootRef.innerHTML=`
      <div class="cal-wrap">
        <div class="cal-head"><h2>📅 التقويم وجدول الأعمال</h2><button class="btn-primary cal-add-btn" id="calAdd">＋ حدث جديد</button></div>
        <div class="cal-nav"><button id="calPrev">‹ السابق</button><span class="cal-month">${esc(monthName)}<small>${esc(hijriMonth)}</small></span><button id="calNext">التالي ›</button></div>
        <div class="cal-grid">${dows.map(d=>`<div class="cal-dow">${d}</div>`).join("")}${cells}</div>
        <div class="cal-card"><h3>${esc(gregFull(selDate))}</h3><p class="cal-empty">🌙 ${esc(hijriFull(selDate))}</p>
          ${selItems.length?selItems.map(it=>`<div class="cal-ev"><div><div class="cal-ev-title">${it.special?"✨ ":"📌 "}${esc(it.title)}</div><div class="cal-ev-meta">${evMeta(it)}</div></div>${it.special?"":`<div class="cal-ev-btns"><button class="cal-edit" data-edit="${it.id}">تعديل</button><button class="cal-del" data-del="${it.id}">حذف</button></div>`}</div>`).join(""):'<p class="cal-empty">لا أحداث في هذا اليوم.</p>'}
        </div>
        <div class="cal-card"><h3>🗂️ جدول الأعمال القادم</h3>
          ${agenda.length?agenda.map(e=>{const p=parseDesc(e.description);const d=parseKey(e.event_date);return `<div class="cal-ev"><div><div class="cal-ev-title">📌 ${esc(e.title)}</div><div class="cal-ev-meta">${esc(gregFull(d))} • 🌙 ${esc(hijriFull(d))}${e.event_time?" • 🕐 "+esc(String(e.event_time).slice(0,5)):""}${p.alert?"<br>📧 تنبيه إلى "+esc(p.alert.email)+" • يُرسل "+esc(String(p.alert.send_at||"").replace("T"," ")):""}</div></div><div class="cal-ev-btns"><button class="cal-edit" data-edit="${e.id}">تعديل</button><button class="cal-del" data-del="${e.id}">حذف</button></div></div>`;}).join(""):'<p class="cal-empty">لا أعمال قادمة بعد، أضف أول حدث.</p>'}
        </div>
      </div>`;
    rootRef.querySelector("#calPrev").onclick=function(){viewDate=new Date(y,m-1,1);render();};
    rootRef.querySelector("#calNext").onclick=function(){viewDate=new Date(y,m+1,1);render();};
    rootRef.querySelector("#calAdd").onclick=function(){openForm(null);};
    rootRef.querySelectorAll("[data-day]").forEach(el=>{el.onclick=function(){selectedKey=el.getAttribute("data-day");const p=selectedKey.split("-").map(Number);viewDate=new Date(p[0],p[1]-1,1);render();};});
    rootRef.querySelectorAll("[data-del]").forEach(el=>{el.onclick=async function(){
      if(!confirm("حذف هذا الحدث؟"))return;
      const {error}=await sb.from("calendar_events").delete().eq("id",el.getAttribute("data-del"));
      if(error){toast("تعذّر الحذف");return;}
      toast("حُذف الحدث");await load();render();
    };});
    rootRef.querySelectorAll("[data-edit]").forEach(el=>{el.onclick=function(){
      const e=events.find(x=>String(x.id)===el.getAttribute("data-edit"));
      if(e)openForm(e);
    };});
  }

  function openForm(ev){
    const p=ev?parseDesc(ev.description):{desc:"",alert:null};
    const a=p.alert||{};
    const dateVal=ev?String(ev.event_date).slice(0,10):selectedKey;
    const sendVal=a.send_at||(dateVal+"T09:00");
    const ov=document.createElement("div");ov.className="cal-modal-overlay";
    ov.innerHTML=`<div class="cal-modal"><h3>${ev?"✏️ تعديل حدث":"📌 حدث جديد"}</h3>
      <label class="cal-label">العنوان</label><input class="input" id="calTitle" placeholder="عنوان الحدث" value="${esc(ev?ev.title:"")}">
      <label class="cal-label">التاريخ بالميلادي</label><input class="input" type="date" id="calDate" value="${esc(dateVal)}">
      <p class="cal-hint" id="calHijriHint"></p>
      <label class="cal-label">وقت الحدث (اختياري)</label><input class="input" type="time" id="calTime" value="${esc(ev&&ev.event_time?String(ev.event_time).slice(0,5):"")}">
      <label class="cal-label">وصف (اختياري)</label><textarea id="calDesc">${esc(p.desc)}</textarea>
      <label class="cal-check"><input type="checkbox" id="calAlertOn" ${p.alert?"checked":""}> 📧 تنبيه عبر الإيميل</label>
      <div id="calAlertBox" style="display:${p.alert?"block":"none"}">
        <label class="cal-label">البريد المراد إرسال التنبيه له</label><input class="input" type="email" id="calEmail" placeholder="name@example.com" value="${esc(a.email||defaultEmail)}">
        <label class="cal-label">موضوع التنبيه</label><input class="input" id="calSubject" placeholder="موضوع الإيميل" value="${esc(a.subject||"")}">
        <label class="cal-label">نص التنبيه</label><textarea id="calBody" placeholder="نص الإيميل">${esc(a.body||"")}</textarea>
        <label class="cal-label">وقت إرسال التنبيه</label><input class="input" type="datetime-local" id="calSendAt" value="${esc(sendVal)}">
        <p class="cal-hint">يُرسل التنبيه بالإيميل في تشغيل التذكيرات اليومي صباح يوم الإرسال (٩ صباحاً بتوقيت الرياض) أو بعده إن فات.</p>
      </div>
      <div class="cal-actions"><button class="btn-primary" id="calSave">حفظ</button><button class="btn-secondary" id="calCancel">إلغاء</button></div></div>`;
    document.body.appendChild(ov);
    const dateEl=ov.querySelector("#calDate"), hint=ov.querySelector("#calHijriHint");
    function updHint(){hint.textContent=dateEl.value?("🌙 يقابله بالهجري: "+hijriFull(parseKey(dateEl.value))):"";}
    dateEl.onchange=updHint;updHint();
    ov.querySelector("#calAlertOn").onchange=function(){ov.querySelector("#calAlertBox").style.display=this.checked?"block":"none";};
    ov.querySelector("#calCancel").onclick=function(){ov.remove();};
    ov.addEventListener("click",function(e){if(e.target===ov)ov.remove();});
    ov.querySelector("#calSave").onclick=async function(){
      const title=ov.querySelector("#calTitle").value.trim();
      const date=dateEl.value;
      if(!title||!date){toast("اكتب العنوان والتاريخ");return;}
      let alert=null;
      if(ov.querySelector("#calAlertOn").checked){
        const email=ov.querySelector("#calEmail").value.trim();
        const subject=ov.querySelector("#calSubject").value.trim()||("🔔 تنبيه: "+title);
        const body=ov.querySelector("#calBody").value.trim();
        const sendAt=ov.querySelector("#calSendAt").value;
        if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){toast("اكتب بريداً صحيحاً للتنبيه");return;}
        if(!sendAt){toast("حدّد وقت إرسال التنبيه");return;}
        alert={email:email,subject:subject,body:body,send_at:sendAt};
      }
      const payload={title:title,event_date:date,event_time:ov.querySelector("#calTime").value||null,
        description:packDesc(ov.querySelector("#calDesc").value.trim(),alert)};
      let error;
      if(ev){({error}=await sb.from("calendar_events").update(payload).eq("id",ev.id));}
      else{
        const user=(ctxRef&&ctxRef.state&&ctxRef.state.user)||null;
        if(user)payload.created_by=user.id;
        ({error}=await sb.from("calendar_events").insert(payload));
      }
      if(error){toast("تعذّر الحفظ: "+error.message);return;}
      ov.remove();toast(ev?"حُفظ التعديل ✅":"أُضيف الحدث ✅");
      selectedKey=date;const pp=date.split("-").map(Number);viewDate=new Date(pp[0],pp[1]-1,1);
      await load();render();
    };
  }

  window.CalendarPro={
    async render(container,ctx){rootRef=container;ctxRef=ctx;container.innerHTML='<div class="panel">جارٍ تحميل التقويم…</div>';await load();render();},
    cleanup(){rootRef=null;}
  };
})();
