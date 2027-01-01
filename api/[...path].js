// دالة Vercel واحدة لكل /api/* (حد الخطة المجانية): تمرير إلى Cloudflare Worker
const UPSTREAM = "https://yehya-chat.yehyaa.workers.dev";
const ALLOWED = new Set(["activity","bookpage","convertpage","explain","homework","invite","invite-go","invite-open","media","notify","notify-admin","questions","turn","welcome"]);
function readBody(req){return new Promise((resolve,reject)=>{const c=[];req.on("data",x=>c.push(x));req.on("end",()=>resolve(Buffer.concat(c)));req.on("error",reject);});}
// /api/turn داخل Vercel مباشرة إن وُجد مفتاح TURN في متغيرات البيئة،
// وإلا التمرير إلى Worker كما كان. المفتاح الطويل سرّ في البيئة فقط ولا يصل الواجهة.
const SUPABASE_URL = "https://zyhpnzexntvtaltwxxnv.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_8ViCn7uSIIiHReVbXALxGw_M11RLI2Q";
async function handleTurn(req,res){
  res.setHeader("cache-control","no-store");
  if(req.method!=="POST"){res.status(405).json({error:"method"});return;}
  const origin=req.headers.origin||"";
  if(origin){ let host=""; try{host=new URL(origin).host;}catch(_){}
    if(host!==req.headers.host&&!/\.vercel\.app$/.test(host)&&!/\.github\.io$/.test(host)){
      res.status(403).json({error:"origin"});return; } }
  let body={};
  try{ body=JSON.parse((await readBody(req)).toString("utf8")||"{}"); }catch(_){}
  const authHeader=req.headers.authorization||"";
  const token=(authHeader.startsWith("Bearer ")?authHeader.slice(7):"")||body.token||"";
  if(!token){res.status(401).json({error:"unauthorized"});return;}
  let user=null;
  try{
    const vr=await fetch(SUPABASE_URL+"/auth/v1/user",{headers:{
      apikey:SUPABASE_PUBLISHABLE_KEY,Authorization:"Bearer "+token}});
    if(vr.ok) user=await vr.json();
  }catch(_){}
  if(!user||!user.id){res.status(401).json({error:"unauthorized"});return;}
  try{
    const r=await fetch("https://rtc.live.cloudflare.com/v1/turn/keys/"+
      encodeURIComponent(process.env.TURN_KEY_ID)+"/credentials/generate-ice-servers",{
      method:"POST",
      headers:{Authorization:"Bearer "+process.env.TURN_KEY_API_TOKEN,"Content-Type":"application/json"},
      body:JSON.stringify({ttl:3600,customIdentifier:user.id})});
    if(!r.ok){res.status(502).json({error:"turn_upstream",status:r.status});return;}
    const data=await r.json();
    let servers=data&&data.iceServers;
    if(servers&&!Array.isArray(servers)) servers=[servers];
    if(!Array.isArray(servers)||!servers.length){res.status(502).json({error:"turn_bad_response"});return;}
    servers=servers.map(s=>{
      const urls=(Array.isArray(s.urls)?s.urls:[s.urls]).filter(u=>u&&!/:53(\?|$)/.test(u));
      const out={urls};
      if(s.username) out.username=s.username;
      if(s.credential) out.credential=s.credential;
      return out;
    }).filter(s=>s.urls.length);
    res.status(200).json({iceServers:servers,ttl:3600});
  }catch(_){ if(!res.headersSent) res.status(502).json({error:"turn_unreachable"}); }
}
module.exports = async (req,res)=>{
  const u=new URL(req.url,"http://localhost");
  const name=u.pathname.replace(/^\/api\//,"").replace(/\/$/,"");
  if(!ALLOWED.has(name)){res.status(404).json({error:"not_found"});return;}
  if(name==="turn"&&process.env.TURN_KEY_ID&&process.env.TURN_KEY_API_TOKEN){
    try{ await handleTurn(req,res); }
    catch(_){ if(!res.headersSent) res.status(502).json({error:"turn_unreachable"}); }
    return;
  }
  try{
    const headers={};
    for(const h of ["content-type","authorization","range","user-agent"]) if(req.headers[h]) headers[h]=req.headers[h];
    const init={method:req.method,headers,redirect:"manual"};
    if(req.method!=="GET"&&req.method!=="HEAD") init.body=await readBody(req);
    const up=await fetch(UPSTREAM+"/api/"+name+u.search,init);
    res.status(up.status);
    for(const h of ["content-type","cache-control","accept-ranges","content-range","content-length","location"]) {
      const v=up.headers.get(h); if(v) res.setHeader(h,v);
    }
    if(!res.getHeader("cache-control")) res.setHeader("cache-control","no-store");
    if(!up.body){res.end();return;}
    const reader=up.body.getReader();
    for(;;){const {done,value}=await reader.read();if(done)break;res.write(Buffer.from(value));}
    res.end();
  }catch(_){ if(!res.headersSent) res.status(502).json({error:"upstream_unreachable"}); else res.end(); }
};
module.exports.config={api:{bodyParser:false},maxDuration:60};
