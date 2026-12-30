// دالة Vercel واحدة لكل /api/* (حد الخطة المجانية): تمرير إلى Cloudflare Worker
const UPSTREAM = "https://yehya-chat.yehyaa.workers.dev";
const ALLOWED = new Set(["activity","bookpage","convertpage","explain","homework","invite","invite-go","invite-open","media","notify","notify-admin","questions","turn"]);
function readBody(req){return new Promise((resolve,reject)=>{const c=[];req.on("data",x=>c.push(x));req.on("end",()=>resolve(Buffer.concat(c)));req.on("error",reject);});}
module.exports = async (req,res)=>{
  const u=new URL(req.url,"http://localhost");
  const name=u.pathname.replace(/^\/api\//,"").replace(/\/$/,"");
  if(!ALLOWED.has(name)){res.status(404).json({error:"not_found"});return;}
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
