const sites=['https://yehya-chat.vercel.app','https://yehya-chat.yehyaa.workers.dev','https://yehyaismail.github.io/Yehya_chat'];
async function get(url,opts={}){
 let last;
 for(let i=0;i<3;i++){
  try{ return await fetch(url,{...opts,signal:AbortSignal.timeout(15000)}); }
  catch(e){ last=e; await new Promise(r=>setTimeout(r,1000*(i+1))); }
 }
 throw last;
}
let versions=new Set(), ok=true;
for(const site of sites){
 const t=Date.now();
 try{
  const r=await get(site+'/sw.js',{cache:'no-store'}),s=await r.text();
  const v=(s.match(/chatpro-offline-(v\d+)/)||[])[1]; versions.add(v);
  console.log(site,r.status,v,Date.now()-t+'ms');
  if(!r.ok||Date.now()-t>10000) ok=false;
 }catch(e){ console.log(site,'FAIL',e.cause?.code||e.message); ok=false; }
}
try{
 const d=await get('https://yehya-chat.vercel.app/api/drive?action=status');
 console.log('drive',d.status,await d.text()); if(!d.ok) ok=false;
}catch(e){ console.log('drive FAIL',e.cause?.code||e.message); ok=false; }
try{
 const st=await get(sites[0]+'/js/study.js?v=75',{method:'HEAD'});
 console.log('study',st.status); if(!st.ok) ok=false;
}catch(e){ console.log('study FAIL',e.cause?.code||e.message); ok=false; }
if(versions.size!==1) ok=false;
process.exitCode=ok?0:1;
