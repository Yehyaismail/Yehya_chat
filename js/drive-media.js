// drive-media.js — الوسائط الخاصة (محادثات/ذكريات/وسائط/صوتيات) إلى Google Drive الخاص.
// المنهج ودراستي لا يمران هنا إطلاقاً ويبقيان على Cloudinary كما هما.
(function(){
  "use strict";
  var GATE="https://yehya-chat.vercel.app/api/drive";
  var statusCache=null;
  function token(){
    // الجلسة قد تكون في localStorage أو sessionStorage (تذكّرني مطفأ)،
    // وصيغتها قد تكون كائناً مباشراً أو داخل currentSession
    var stores=[];
    try{stores.push(localStorage);}catch(_){}
    try{stores.push(sessionStorage);}catch(_){}
    for(var j=0;j<stores.length;j++){
      try{
        for(var i=0;i<stores[j].length;i++){
          var k=stores[j].key(i);
          if(k&&k.indexOf("auth-token")>=0){
            var v=JSON.parse(stores[j].getItem(k)||"{}");
            var t=v&&(v.access_token||(v.currentSession&&v.currentSession.access_token));
            if(t) return t;
          }
        }
      }catch(_){}
    }
    return "";
  }
  function fetchT(url,opts,ms){
    opts=opts||{}; var ctrl=null,timer=null;
    try{ctrl=new AbortController();opts.signal=ctrl.signal;
      timer=setTimeout(function(){try{ctrl.abort();}catch(_){}},ms||15000);}catch(_){}
    return fetch(url,opts).then(function(r){if(timer)clearTimeout(timer);return r;},
      function(e){if(timer)clearTimeout(timer);throw e;});
  }
  function status(){
    if(statusCache) return Promise.resolve(statusCache);
    return fetchT(GATE+"?action=status",{},10000).then(function(r){return r.json();})
      .then(function(d){statusCache=d;return d;}).catch(function(){return{connected:false};});
  }
  function kindOf(file){
    if(file.type.indexOf("video/")===0) return "video";
    if(file.type.indexOf("audio/")===0) return "audio";
    return "image";
  }
  function uploadPrivate(file,onProgress){
    var validation=window.CLCloud&&window.CLCloud.validateFile?window.CLCloud.validateFile(file):null;
    if(validation) return Promise.reject(new Error(validation));
    return status().then(function(st){
      if(!st.connected) throw new Error("تخزين الوسائط الخاصة غير مربوط حالياً، لم يُرفع الملف إلى أي تخزين عام");
      return fetchT(GATE+"?action=upload-session",{method:"POST",
        headers:{"Content-Type":"application/json",Authorization:"Bearer "+token()},
        body:JSON.stringify({name:file.name,mime:file.type,size:file.size,kind:kindOf(file)})},15000)
      .then(function(r){if(!r.ok)throw new Error("session");return r.json();})
      .then(function(d){
        return new Promise(function(resolve,reject){
          var xhr=new XMLHttpRequest();
          xhr.open("PUT",d.session);
          xhr.setRequestHeader("Content-Type",file.type||"application/octet-stream");
          if(onProgress) xhr.upload.onprogress=function(e){
            if(e.lengthComputable) onProgress(Math.round(e.loaded/e.total*100));};
          xhr.onload=function(){
            if(xhr.status>=200&&xhr.status<300){
              var meta={}; try{meta=JSON.parse(xhr.responseText||"{}");}catch(_){}
              if(!meta.id) return reject(new Error("drive_no_id"));
              resolve({cloudinary_public_id:"drive:"+meta.id,url:"drive:"+meta.id,
                resource_type:kindOf(file)==="image"?"image":"video",
                size_bytes:file.size,width:null,height:null,duration_seconds:null,
                mime:file.type,original_filename:file.name,folder:"drive"});
            } else reject(new Error("drive_upload_"+xhr.status));
          };
          xhr.onerror=function(){reject(new Error("تعذر رفع الوسيط الخاص، تحقق من الاتصال وحاول مجدداً"));};
          xhr.ontimeout=function(){reject(new Error("انتهت مهلة رفع الوسيط الخاص، حاول مجدداً"));};
          xhr.timeout=180000;
          xhr.send(file);
        });
      });
    });
  }
  // توقيع بالدفعات + تحميل المرئي فقط: طلب واحد لكل دفعة ظاهرة بدل طلب لكل عنصر
  var urlCache={}, queue=[], queueTimer=null, pending={};
  function signBatch(items){
    var seen={},need=[];
    items.forEach(function(x){
      var key=x.id+":"+x.v,exp=0;
      if(urlCache[key]){var m=/[?&]exp=(\d+)/.exec(urlCache[key]);exp=m?Number(m[1]):0;
        if(exp&&exp<Date.now()+60000) delete urlCache[key];}
      if(!urlCache[key]&&!seen[key]){seen[key]=1;need.push(x);}
    });
    if(!need.length) return Promise.resolve(urlCache);
    return fetchT(GATE+"?action=sign-batch",{method:"POST",
      headers:{"Content-Type":"application/json",Authorization:"Bearer "+token()},
      body:JSON.stringify({items:need})},15000)
      .then(function(r){if(!r.ok)throw new Error("sign");return r.json();})
      .then(function(d){Object.assign(urlCache,d.urls||{});return urlCache;});
  }
  function enqueue(el){
    if(el.dataset.driveQueued) return;
    el.dataset.driveQueued="1"; queue.push(el);
    if(queueTimer) return;
    queueTimer=setTimeout(function(){
      queueTimer=null;
      var batch=queue; queue=[];
      var items=[];
      batch.forEach(function(e){
        items.push({id:e.dataset.driveId,v:e.dataset.driveVariant||"full"});
        if(e.tagName==="VIDEO") items.push({id:e.dataset.driveId,v:"thumb"});
      });
      var tries=0;
      (function attempt(){
        signBatch(items).then(function(urls){
          batch.forEach(function(e){
            delete e.dataset.driveQueued;
            var url=urls[e.dataset.driveId+":"+(e.dataset.driveVariant||"full")];
            if(!url){delete e.dataset.driveFixed;return;}
            if(e.tagName==="A"){e.href=url;e.removeAttribute("target");}
            else{
              if(e.tagName==="VIDEO"){
                var poster=urls[e.dataset.driveId+":thumb"];
                var curPoster=e.getAttribute("poster")||"";
                if(poster&&(!curPoster||curPoster.indexOf("drive:")===0)) e.setAttribute("poster",poster);
                if(!e.getAttribute("preload")) e.setAttribute("preload","metadata");
              }
              if(e.tagName==="AUDIO"&&!e.getAttribute("preload")) e.setAttribute("preload","metadata");
              e.src=url;
            }
          });
        }).catch(function(){
          if(++tries<3) setTimeout(attempt,1200*tries);
          else batch.forEach(function(e){delete e.dataset.driveQueued;delete e.dataset.driveFixed;});
        });
      })();
    },40);
  }
  var io=null;
  if(window.IntersectionObserver){
    io=new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if(en.isIntersecting){io.unobserve(en.target);enqueue(en.target);}
      });
    },{rootMargin:"500px 0px"});
  }
  function fix(el){
    if(!el) return;
    var src=el.getAttribute("src")||el.getAttribute("href")||"";
    // عنصر أُعيد استعماله لوسيط آخر: اسمح بإعادة التوقيع
    if(el.dataset.driveFixed&&src.indexOf("drive:")===0&&src.slice(6)!==el.dataset.driveId)
      delete el.dataset.driveFixed;
    if(el.dataset.driveFixed) return;
    if(src.indexOf("drive:")!==0){
      var p=el.getAttribute&&el.getAttribute("poster");
      if(p&&p.indexOf("drive:")===0) src=p; else return;
    }
    el.dataset.driveFixed="1";
    el.dataset.driveId=src.slice(6);
    var inLightbox=el.closest&&el.closest(".chat-img-lightbox,.m-lightbox,.mem-lightbox,.st-lightbox,.ft-lightbox");
    el.dataset.driveVariant=(el.tagName==="IMG"&&!inLightbox)?"thumb":"full";
    if(el.tagName==="IMG"){
      if(!el.getAttribute("loading")) el.setAttribute("loading","lazy");
      el.setAttribute("decoding","async");
      el.removeAttribute("src");
    }
    if(el.tagName==="VIDEO"||el.tagName==="AUDIO") el.removeAttribute("src");
    if(io&&!inLightbox) io.observe(el); else enqueue(el);
  }
  function scan(root){
    if(root&&root.querySelectorAll) root.querySelectorAll("img,video,audio,a[href^=\"drive:\"]").forEach(fix);
    // غلاف فيديو Drive في العارض: poster="drive:..." يُوقَّع كمصغّرة
    if(root&&root.querySelectorAll) root.querySelectorAll("video[poster^=\"drive:\"]").forEach(fix);
  }
  scan(document);
  if(window.MutationObserver){
    new MutationObserver(function(ms){ms.forEach(function(m){
      if(m.type==="attributes"){fix(m.target);return;}
      m.addedNodes.forEach(function(n){
        if(n.nodeType!==1)return;
        if(/^(IMG|VIDEO|AUDIO|A)$/.test(n.tagName)) fix(n);
        scan(n);
      });});}).observe(document.documentElement,{childList:true,subtree:true,
        attributes:true,attributeFilter:["src","poster","href"]});
  }
  // إعادة مسح دورية: عنصر فشل توقيعه بعد المحاولات يُعاد توقيعه بدل بقائه مكسوراً
  setInterval(function(){if(!document.hidden)scan(document);},30000);
  // الرفع الخاص صريح من الأقسام الخاصة، ولا رجوع أبداً إلى Cloudinary العام.
  window.DriveMedia={
    uploadPrivate:uploadPrivate,
    uploadPrivateOrThrow:uploadPrivate,
    status:status,
    connect:function(){
      return fetchT(GATE+"?action=connect",{headers:{Authorization:"Bearer "+token()}},15000)
        .then(function(r){return r.json();})
        .then(function(d){if(d.url)location.href=d.url;else alert("ربط Drive غير مهيأ بعد");});
    }
  };
  // زر الربط يظهر في قائمة المشرف فقط عند وجودها
  var driveBtnTimer=setInterval(function(){
    if(document.getElementById("driveConnectBtn")){clearInterval(driveBtnTimer);return;}
    var drawer=document.getElementById("sideDrawer")||document;
    var els=drawer.querySelectorAll("button,a");
    for(var i=0;i<els.length;i++){
      if((els[i].textContent||"").trim().indexOf("الإشعارات")>=0&&els[i].offsetParent){
        var b=document.createElement("button");
        b.id="driveConnectBtn";b.type="button";
        b.textContent="🔒 ربط Google Drive للوسائط الخاصة";
        b.style.cssText="display:block;width:100%;margin:6px 0;padding:10px;border-radius:12px;border:1px solid #ddd;background:#fff;font:inherit;cursor:pointer";
        b.onclick=function(){window.DriveMedia.connect();};
        els[i].parentNode.insertBefore(b,els[i].nextSibling);
        status().then(function(st){if(st.connected)b.textContent="✅ Google Drive مربوط للوسائط الخاصة";});
        break;
      }
    }
  },10000);
})();
