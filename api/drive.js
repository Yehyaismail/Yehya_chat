// بوابة الوسائط الخاصة: Google Drive خزنة خاصة، وهذا الخادم بوابة آمنة.
// لا روابط Drive عامة؛ التشغيل برابط موقّع قصير العمر بعد فحص صلاحية المستخدم.
const crypto = require("crypto");
const SUPABASE_URL = "https://zyhpnzexntvtaltwxxnv.supabase.co";
const SUPABASE_KEY = "sb_publishable_8ViCn7uSIIiHReVbXALxGw_M11RLI2Q";
const REDIRECT = "https://yehya-chat.vercel.app/api/drive?action=callback";
const FOLDERS = { image: "صور الموقع", video: "فيديوهات الموقع", audio: "صوتيات الموقع" };

function body(req){return new Promise((res,rej)=>{const c=[];req.on("data",x=>c.push(x));req.on("end",()=>res(Buffer.concat(c)));req.on("error",rej);});}
async function jsonBody(req){try{return JSON.parse((await body(req)).toString("utf8")||"{}");}catch(_){return{};}}
function hmac(s){return crypto.createHmac("sha256",process.env.DRIVE_TOKEN_KEY||"").update(s).digest("base64url");}
function enc(text){
  const key=Buffer.from(process.env.DRIVE_TOKEN_KEY,"hex");
  const iv=crypto.randomBytes(12);
  const c=crypto.createCipheriv("aes-256-gcm",key,iv);
  const ct=Buffer.concat([c.update(text,"utf8"),c.final()]);
  return [iv.toString("base64url"),c.getAuthTag().toString("base64url"),ct.toString("base64url")].join(".");
}
function dec(blob){
  const [iv,tag,ct]=String(blob).split(".").map(x=>Buffer.from(x,"base64url"));
  const d=crypto.createDecipheriv("aes-256-gcm",Buffer.from(process.env.DRIVE_TOKEN_KEY,"hex"),iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(ct),d.final()]).toString("utf8");
}
function storeId(){
  const t=process.env.BLOB_READ_WRITE_TOKEN||"";
  const m=t.match(/^vercel_blob_rw_([A-Za-z0-9]+)_/);
  return m?m[1].toLowerCase():null;
}
async function blobGet(){
  const id=storeId(); if(!id) return null;
  const r=await fetch("https://"+id+".private.blob.vercel-storage.com/chatpro-drive-config.json",
    {headers:{Authorization:"Bearer "+process.env.BLOB_READ_WRITE_TOKEN}});
  if(!r.ok) return null;
  return await r.json().catch(()=>null);
}
async function blobPut(cfg){
  const r=await fetch("https://blob.vercel-storage.com/chatpro-drive-config.json",{
    method:"PUT",
    headers:{Authorization:"Bearer "+process.env.BLOB_READ_WRITE_TOKEN,
      "x-vercel-blob-access":"private","x-content-type":"application/json",
      "x-add-random-suffix":"0","x-allow-overwrite":"1","x-api-version":"7"},
    body:JSON.stringify(cfg)});
  if(!r.ok) throw new Error("blob_put_"+r.status);
}
async function user(req,tokenOverride){
  const h=req.headers.authorization||"";
  const token=tokenOverride||(h.startsWith("Bearer ")?h.slice(7):"");
  if(!token) return null;
  const r=await fetch(SUPABASE_URL+"/auth/v1/user",{headers:{apikey:SUPABASE_KEY,Authorization:"Bearer "+token}});
  if(!r.ok) return null;
  const u=await r.json(); u._token=token; return u;
}
async function profile(u){
  const r=await fetch(SUPABASE_URL+"/rest/v1/profiles?id=eq."+u.id+"&select=role,display_name",
    {headers:{apikey:SUPABASE_KEY,Authorization:"Bearer "+u._token}});
  const rows=r.ok?await r.json():[];
  return rows[0]||null;
}
let cachedToken=null,cachedExp=0;
async function accessToken(){
  if(cachedToken&&Date.now()<cachedExp-60000) return cachedToken;
  const cfg=await blobGet();
  if(!cfg||!cfg.refresh) return null;
  const r=await fetch("https://oauth2.googleapis.com/token",{method:"POST",
    headers:{"Content-Type":"application/x-www-form-urlencoded"},
    body:new URLSearchParams({client_id:process.env.GOOGLE_DRIVE_CLIENT_ID,
      client_secret:process.env.GOOGLE_DRIVE_CLIENT_SECRET,
      refresh_token:dec(cfg.refresh),grant_type:"refresh_token"})});
  if(!r.ok) return null;
  const d=await r.json();
  cachedToken=d.access_token; cachedExp=Date.now()+(d.expires_in||3600)*1000;
  return cachedToken;
}
async function driveFetch(path,opts){
  const at=await accessToken(); if(!at) throw new Error("drive_not_connected");
  opts=opts||{}; opts.headers=Object.assign({},opts.headers,{Authorization:"Bearer "+at});
  return fetch("https://www.googleapis.com"+path,opts);
}
async function ensureFolders(){
  const cfg=await blobGet();
  if(cfg&&cfg.folders&&cfg.folders.image) return cfg;
  async function mk(name,parent){
    const r=await driveFetch("/drive/v3/files?fields=id",{method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({name,mimeType:"application/vnd.google-apps.folder",
        parents:parent?[parent]:undefined,appProperties:{chatpro:"private-media"}})});
    if(!r.ok) throw new Error("folder_"+r.status);
    return (await r.json()).id;
  }
  const root=await mk("يحيى",null);
  const folders={};
  for(const k of Object.keys(FOLDERS)) folders[k]=await mk(FOLDERS[k],root);
  const next=Object.assign({},cfg,{root,folders});
  await blobPut(next);
  return next;
}

module.exports=async(req,res)=>{
  res.setHeader("cache-control","no-store");
  const u=new URL(req.url,"http://localhost");
  const action=u.searchParams.get("action")||"status";
  try{
    if(action==="status"){
      const cfg=await blobGet().catch(()=>null);
      return res.status(200).json({configured:!!(process.env.GOOGLE_DRIVE_CLIENT_ID&&process.env.GOOGLE_DRIVE_CLIENT_SECRET),
        connected:!!(cfg&&cfg.refresh)});
    }
    if(action==="connect"){
      const me=await user(req); if(!me) return res.status(401).json({error:"unauthorized"});
      const p=await profile(me); if(!p||p.role!=="admin") return res.status(403).json({error:"admin_only"});
      if(!process.env.GOOGLE_DRIVE_CLIENT_ID) return res.status(503).json({error:"drive_not_configured"});
      const exp=Date.now()+10*60*1000;
      const state=me.id+"."+exp+"."+hmac(me.id+"."+exp);
      const url="https://accounts.google.com/o/oauth2/v2/auth?"+new URLSearchParams({
        client_id:process.env.GOOGLE_DRIVE_CLIENT_ID,redirect_uri:REDIRECT,response_type:"code",
        scope:"https://www.googleapis.com/auth/drive.file",access_type:"offline",prompt:"consent",state});
      return res.status(200).json({url});
    }
    if(action==="callback"){
      const code=u.searchParams.get("code"),state=u.searchParams.get("state")||"";
      const parts=state.split(".");
      if(!code||parts.length!==3||Date.now()>Number(parts[1])||hmac(parts[0]+"."+parts[1])!==parts[2])
        return res.status(400).send("رابط ربط غير صالح أو منتهٍ");
      const r=await fetch("https://oauth2.googleapis.com/token",{method:"POST",
        headers:{"Content-Type":"application/x-www-form-urlencoded"},
        body:new URLSearchParams({code,client_id:process.env.GOOGLE_DRIVE_CLIENT_ID,
          client_secret:process.env.GOOGLE_DRIVE_CLIENT_SECRET,redirect_uri:REDIRECT,grant_type:"authorization_code"})});
      if(!r.ok) return res.status(502).send("تعذّر إكمال ربط Drive");
      const d=await r.json();
      if(!d.refresh_token) return res.status(502).send("لم يصل توكن دائم؛ أعد الربط");
      await blobPut({refresh:enc(d.refresh_token),connectedAt:new Date().toISOString()});
      cachedToken=null;
      await ensureFolders();
      res.writeHead(302,{Location:"https://yehya-chat.vercel.app/?drive=connected"});
      return res.end();
    }
    if(action==="upload-session"){
      const me=await user(req); if(!me) return res.status(401).json({error:"unauthorized"});
      const b=await jsonBody(req);
      const kind=FOLDERS[b.kind]?b.kind:"image";
      const cfg=await ensureFolders();
      const r=await driveFetch("/upload/drive/v3/files?uploadType=resumable&fields=id",{method:"POST",
        headers:{"Content-Type":"application/json","X-Upload-Content-Type":b.mime||"application/octet-stream",
          "X-Upload-Content-Length":String(b.size||0),Origin:"https://yehya-chat.vercel.app"},
        body:JSON.stringify({name:String(b.name||"file").slice(0,120),parents:[cfg.folders[kind]],
          appProperties:{chatpro:"private-media",owner:me.id}})});
      if(!r.ok) return res.status(502).json({error:"drive_session_"+r.status});
      return res.status(200).json({session:r.headers.get("location")});
    }
    if(action==="sign"){
      const me=await user(req); if(!me) return res.status(401).json({error:"unauthorized"});
      const b=await jsonBody(req);
      const id=String(b.id||"");
      if(!/^[A-Za-z0-9_-]{10,}$/.test(id)) return res.status(400).json({error:"bad_id"});
      // الصلاحية: صف الوسائط يجب أن يكون مرئياً لهذا المستخدم بقواعد قاعدة البيانات
      const r=await fetch(SUPABASE_URL+"/rest/v1/media?url=eq."+encodeURIComponent("drive:"+id)+"&select=id",
        {headers:{apikey:SUPABASE_KEY,Authorization:"Bearer "+me._token}});
      const rows=r.ok?await r.json():[];
      if(!rows.length){
        const p=await profile(me);
        if(!p||p.role!=="admin") return res.status(403).json({error:"not_allowed"});
      }
      const exp=Date.now()+10*60*1000;
      const sig=hmac(id+"."+exp);
      return res.status(200).json({url:"https://yehya-chat.vercel.app/api/drive?action=media&id="+
        encodeURIComponent(id)+"&exp="+exp+"&sig="+sig});
    }
    if(action==="media"){
      const id=u.searchParams.get("id")||"",exp=Number(u.searchParams.get("exp")||0),sig=u.searchParams.get("sig")||"";
      if(Date.now()>exp||hmac(id+"."+exp)!==sig) return res.status(403).json({error:"expired"});
      const headers={};
      if(req.headers.range) headers.Range=req.headers.range;
      const r=await driveFetch("/drive/v3/files/"+encodeURIComponent(id)+"?alt=media",{headers});
      res.status(r.status);
      for(const h of ["content-type","content-length","content-range","accept-ranges"]){
        const v=r.headers.get(h); if(v) res.setHeader(h,v);
      }
      res.setHeader("cache-control","private, max-age=300");
      if(!r.body) return res.end();
      const reader=r.body.getReader();
      for(;;){const{done,value}=await reader.read();if(done)break;res.write(Buffer.from(value));}
      return res.end();
    }
    return res.status(404).json({error:"not_found"});
  }catch(e){
    if(!res.headersSent) return res.status(502).json({error:String(e&&e.message||e).slice(0,120)});
    try{res.end();}catch(_){}
  }
};
module.exports.config={api:{bodyParser:false},maxDuration:60};
