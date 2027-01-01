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
if(!process.exitCode) console.log('regression ok');
