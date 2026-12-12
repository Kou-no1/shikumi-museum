'use strict';
// Local same-origin release update from the exact previously published source.
// S58_LEGACY_ROOT must point to an archive of main @ b9d621a292b544c2625f0545bb5df880aaa7d3ce.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),vm=require('node:vm');
const {chromium}=require('playwright'),C=require('../core.js');
const root=path.resolve(__dirname,'..');
const legacy=process.env.S58_LEGACY_ROOT;
if(!legacy||!fs.existsSync(path.join(legacy,'sw.js')))throw Error('S58_LEGACY_ROOT must contain the verified previous release');
const oldRoot=path.resolve(legacy),oldC=require(path.join(oldRoot,'core.js'));
const cacheAt=dir=>vm.runInNewContext(fs.readFileSync(path.join(dir,'sw.js'),'utf8')+'\n;CACHE',{self:{addEventListener(){}}});
const oldCache=cacheAt(oldRoot),newCache=cacheAt(root),otherCache='unrelated-app-test';
assert.ok(['manabitane-s58-v0.19.0-public.1','manabitane-s58-v1.0.0-build.2'].includes(oldCache));const oldVersion=oldCache.includes('v0.19.0')?'v0.19.0':'v1.0.0';assert.notEqual(oldCache,newCache);assert.equal(oldC.key,C.key);
let live=oldRoot;
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png','.webmanifest':'application/manifest+json','.webm':'video/webm','.mp4':'video/mp4','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 let file;
 try{const p=new URL(req.url,'http://localhost').pathname;if(p==='/favicon.ico'){res.writeHead(204).end();return;}file=path.resolve(live,'.'+decodeURIComponent(p==='/'?'/index.html':p));if(!file.startsWith(live+path.sep)||!fs.statSync(file).isFile())throw Error('not found');}
 catch{res.writeHead(404).end();return;}
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(file).pipe(res);
});
(async()=>{
 let browser;
 try{
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  const origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({headless:true,executablePath:process.env.S58_BROWSER_PATH||chromium.executablePath()});
  const context=await browser.newContext({reducedMotion:'reduce'});
  const seed=oldC.fresh();seed.grade='4';seed.last='ballpoint';seed.done=['stapler'];seed.assembled=['ballpoint'];seed.settings.contrast=true;if(seed.partCollection)seed.partCollection.found=['zipper:slider'];
  await context.addInitScript(({key,seed})=>{if(location.protocol==='http:'&&localStorage.getItem(key)===null)localStorage.setItem(key,JSON.stringify(seed));},{key:C.key,seed});
  const errors=[];const old=await context.newPage();
  old.on('pageerror',e=>errors.push(String(e)));
  await old.goto(origin+'/');await old.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await old.evaluate(async name=>{await caches.open(name);},otherCache);
  assert.ok((await old.locator('footer').textContent()).includes(oldVersion));
  const raw=await old.evaluate(key=>localStorage.getItem(key),C.key);
  assert.deepEqual(JSON.parse(raw),seed);
  await context.setOffline(true);
  assert.ok((await old.reload()).fromServiceWorker());
  assert.ok((await old.locator('footer').textContent()).includes(oldVersion));
  await context.setOffline(false);

  const workerEvent=context.waitForEvent('serviceworker',{timeout:30000});
  live=root;
  await old.evaluate(async()=>{const r=await navigator.serviceWorker.ready;await r.update();});
  const worker=await workerEvent;
  await old.waitForFunction(async()=>{const r=await navigator.serviceWorker.getRegistration();return r?.waiting?.state==='installed';},{},{timeout:30000});
  assert.ok((await old.locator('footer').textContent()).includes(oldVersion),'open tab stays old');
  const before=await old.evaluate(()=>caches.keys());assert.ok(before.includes(oldCache)&&before.includes(newCache)&&before.includes(otherCache));
  assert.equal(await old.evaluate(key=>localStorage.getItem(key),C.key),raw);
  // Keep the context alive with an uncontrolled blank document; closing the old tab permits activation.
  const next=await context.newPage();next.on('pageerror',e=>errors.push(String(e)));
  await old.close();
  const activated=await worker.evaluate(async ({oldCache,newCache,otherCache})=>{
   const deadline=Date.now()+30000;
   while(Date.now()<deadline){
    const names=await caches.keys();
    if(!names.includes(oldCache)&&names.includes(newCache)&&names.includes(otherCache)&&self.registration.active?.state==='activated')return true;
    await new Promise(r=>setTimeout(r,100));
   }
   return false;
  },{oldCache,newCache,otherCache});
  assert.ok(activated,'new cache activates only after old client closes');
  await next.goto(origin+'/');await next.waitForFunction(()=>!!navigator.serviceWorker.controller);
  assert.ok((await next.locator('footer').textContent()).includes(newCache.slice('manabitane-s58-'.length).replace(/-build\.\d+$/,'')));
  assert.equal(await next.evaluate(key=>localStorage.getItem(key),C.key),raw,'update does not rewrite on load');
  await next.goto(origin+'/#/gallery/ballpoint');
  await next.locator('[data-action="lens-part:ball"]').first().click();
  const saved=C.decode(await next.evaluate(key=>localStorage.getItem(key),C.key));
  for(const k of ['grade','done','assembled','settings'])assert.deepEqual(saved[k],seed[k],k+' preserved');
  assert.deepEqual(saved.partCollection.found,['ballpoint:ball',...(seed.partCollection?.found||[])]);
  await context.setOffline(true);
  assert.ok((await next.goto(origin+'/guide.html?object=zipper')).fromServiceWorker());
  assert.ok((await next.locator('#guide-title').textContent()).includes('ファスナー'));
  assert.deepEqual(C.decode(await next.evaluate(key=>localStorage.getItem(key),C.key)),saved);
  if(newCache.includes('v1.1.')){assert.ok((await next.goto(origin+'/cards.html?card=01-03')).fromServiceWorker());await next.locator('#cards-flip').click();assert.ok((await next.locator('#cards-answer-title').textContent()).includes('インクを紙に移す'));assert.deepEqual(C.decode(await next.evaluate(key=>localStorage.getItem(key),C.key)),saved);if(newCache.includes('rc.6')){assert.ok((await next.goto(origin+'/classroom.html')).fromServiceWorker());await next.locator('#class-start').click();await next.locator('#class-reveal').click();assert.ok(await next.locator('#class-answer').isVisible());assert.deepEqual(C.decode(await next.evaluate(key=>localStorage.getItem(key),C.key)),saved);}}
  const after=await next.evaluate(()=>caches.keys());assert.ok(!after.includes(oldCache)&&after.includes(newCache)&&after.includes(otherCache));
  assert.deepEqual(errors,[]);
  console.log('PWA upgrade: old installed cache, old-client hold, new activation, unrelated cache, legacy record + new discovery, offline guide passed.');
 }finally{if(browser)await browser.close();if(server.listening)await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
