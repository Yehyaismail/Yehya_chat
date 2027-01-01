const sites=['https://yehya-chat.vercel.app','https://yehya-chat.yehyaa.workers.dev','https://yehyaismail.github.io/Yehya_chat'];
let versions=new Set();
for(const site of sites){
 const t=Date.now(),r=await fetch(site+'/sw.js',{cache:'no-store'}),s=await r.text();
 const v=(s.match(/chatpro-offline-(v\d+)/)||[])[1]; versions.add(v);
 console.log(site,r.status,v,Date.now()-t+'ms');
 if(!r.ok||Date.now()-t>10000) process.exitCode=1;
}
const d=await fetch('https://yehya-chat.vercel.app/api/drive?action=status'); console.log('drive',d.status,await d.text());
const st=await fetch(sites[0]+'/js/study.js?v=75',{method:'HEAD'}); console.log('study',st.status);
if(versions.size!==1||!d.ok||!st.ok) process.exitCode=1;
