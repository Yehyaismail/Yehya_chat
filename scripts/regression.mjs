import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const fail=m=>{console.error('FAIL',m);process.exitCode=1};
const index=read('index.html'), sw=read('sw.js'), drive=read('js/drive-media.js');
for(const m of index.matchAll(/(?:src|href)="(js\/[^"]+\?v=\d+)"/g))
  if(!sw.includes('/'+m[1])) fail('precache mismatch '+m[1]);
if(/new Error\(\)\.stack|origUpload\(file/.test(drive)) fail('private upload stack/fallback returned');
for(const f of ['chat','memories','media','story','future','surprise_box','time_capsule','special_dates']) {
  const s=read(`js/${f}.js`);
  if(s.includes('CLCloud.uploadAuto')) fail('private section uses Cloudinary '+f);
  if(!s.includes('DriveMedia.uploadPrivateOrThrow')) fail('private section missing Drive upload '+f);
}
if(index.includes('chart.js')) fail('Chart.js returned to startup');
if(!read('js/config.js').includes('window.ChatProSB =')) fail('singleton missing');
for(const f of fs.readdirSync(new URL('../js/',import.meta.url)).filter(x=>x.endsWith('.js')&&x!=='study.js'&&x!=='config.js')) {
  const s=read('js/'+f);
  if(s.includes('createClient')&&!s.includes('window.ChatProSB')) fail('extra Supabase client '+f);
}
if(!read('js/offline-data.js').includes('owner_id')) fail('queue owner isolation missing');
if(!read('js/notify.js').includes('20000 -')) fail('badge throttle regressed');
const chat=read('js/chat.js'), off=read('js/offline-data.js');
if(!chat.includes('readChatListCache')) fail('instant cached chat list missing');
if(!chat.includes('resumeChat')) fail('chat resume fallback missing');
if(!/pollTimer = setInterval\(tick, window\.ChatProNet && ChatProNet\.slow\(\) \? 25000 : 12000\)/.test(chat)) fail('chat poll fallback regressed');
if(off.includes('isSlow() ? 9000 : 20000')) fail('message queue delay regressed');
if(!off.includes('Math.min(flushDelay, 1500)')) fail('queue flush first-retry regressed');
if(chat.includes('ping("message"); },10000)')) fail('telegram notify 10s delay returned');
if(chat.includes('}, 1800);')) fail('mark-read debounce delay returned');
if(!chat.includes('event: "read"')) fail('instant read broadcast missing');
const app=read('js/app.js');
if(!app.includes('validateNewPassword')||!app.includes('loginGuardFail')) fail('auth hardening missing');
if(!process.exitCode) console.log('regression ok');
