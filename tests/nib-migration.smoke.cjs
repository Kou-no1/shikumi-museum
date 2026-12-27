'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const prefix='manabitane-lab3d-s58-dev-v';
const current=fs.readFileSync(path.join(root,'lab3d/sw.js'),'utf8');
const v19=fs.readFileSync(path.join(__dirname,'fixtures/lab3d-v19-sw.js'),'utf8');
// Reproduce the old workers' install and explicit optional preparation.
function oldWorker(version){
 let source=v19.replace(prefix+'19',prefix+version);
 if(version<16)source=source.replace(/const requests=paths=>[\s\S]*?self.addEventListener\('activate'/,"self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(core.map(p=>new Request(url(p),{cache:'reload'}))))));\nself.addEventListener('activate'");
 if(version===14)source=source.replace("'./vendor/RoomEnvironment.js',",'');
 return source;
}
async function check(browser,version,prepared=true,failOptional=false,oldMissing=false){
 let sw=oldWorker(version),fail=false,upgraded=false;
 const server=http.createServer((req,res)=>{
  try{
   const u=new URL(req.url,'http://localhost').pathname;
   if(u==='/'){res.writeHead(200,{'Content-Type':'text/html'}).end('<title>SW test</title>');return;}
   if(u==='/lab3d/sw.js'){res.writeHead(200,{'Content-Type':'text/javascript','Cache-Control':'no-store'}).end(sw);return;}
   if(fail&&u.endsWith('/RoomEnvironment.js'))throw Error();
   // Recreate old vendor paths only for the pre-upgrade development server.
   if(u.includes('/vendor/')&&(upgraded||oldMissing))throw Error();
   const local=u.replace('/lab3d/vendor/','/lab3d/runtime3d/');
   const p=path.resolve(root,'.'+(local.endsWith('/')?local+'index.html':local));
   if(!p.startsWith(root+path.sep)||!fs.statSync(p).isFile())throw Error();
   if(u==='/lab3d/engine.mjs'&&!upgraded&&oldMissing){
    res.writeHead(200,{'Content-Type':'text/javascript','Cache-Control':'no-store'}).end(fs.readFileSync(p,'utf8').replaceAll('./runtime3d/','./vendor/'));return;
   }
   if(u==='/lab3d/knock-geometry.mjs'&&!upgraded&&!oldMissing){
    res.writeHead(200,{'Content-Type':'text/javascript'}).end('// old geometry sentinel');return;
   }
   const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.txt':'text/plain'};
   res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(p).pipe(res);
  }catch{res.writeHead(404).end();}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port,ctx=await browser.newContext({reducedMotion:'reduce'});
 try{
  const p=await ctx.newPage();await p.goto(origin+'/');
  await p.evaluate(async ({prepared,oldMissing})=>{
   const reg=await navigator.serviceWorker.register('/lab3d/sw.js');
   const worker=reg.installing||reg.active;
   if(worker.state!=='activated')await new Promise((resolve,reject)=>worker.addEventListener('statechange',()=>{if(worker.state==='activated')resolve();if(worker.state==='redundant')reject(Error('old worker failed'));}));
   if(prepared||oldMissing)await new Promise((resolve,reject)=>{const ch=new MessageChannel();ch.port1.onmessage=e=>e.data.ok===prepared?resolve():reject(Error('unexpected old prepare result'));reg.active.postMessage({type:'prepare-3d'},[ch.port2]);});
   const parent=await caches.open('museum-test-parent');await parent.put('/sentinel',new Response('preserved'));
  },{prepared,oldMissing});
  if(oldMissing){
   // The production v19 worker and engine actually request the excluded old path.
   await p.goto(origin+'/lab3d/knock.html');await p.waitForSelector('#drawing svg');
   const missing=p.waitForResponse(r=>r.url().endsWith('/vendor/three.module.min.js')&&r.status()===404);
   await p.click('#dimension');await missing;
   await p.waitForFunction(()=>document.querySelector('#notice').textContent.includes('2D'));
   assert.equal(await p.getAttribute('#dimension','aria-pressed'),'false');
   await p.goto(origin+'/'); // release old controlled clients so the new worker can activate
  }
  sw=current;fail=failOptional;upgraded=true;
  await p.evaluate(async()=>{
   const reg=await navigator.serviceWorker.getRegistration('/lab3d/');
   const old=reg.active;
   const found=new Promise(resolve=>reg.addEventListener('updatefound',()=>resolve(reg.installing),{once:true}));
   await reg.update();
   const worker=reg.installing||reg.waiting||(reg.active!==old?reg.active:await found);
   if(worker.state!=='activated')await new Promise((resolve,reject)=>worker.addEventListener('statechange',()=>{
    if(worker.state==='activated')resolve();
    if(worker.state==='redundant')reject(Error('v20 install failed'));
   }));
  });
  const cached=await p.evaluate(async prefix=>{
   const c=await caches.open(prefix+20),parent=await caches.open('museum-test-parent');
   return {geometry:await (await c.match('/lab3d/knock-geometry.mjs'))?.text(),runtime:!!await c.match('/lab3d/runtime3d/three.module.min.js'),room:!!await c.match('/lab3d/runtime3d/RoomEnvironment.js'),parent:await (await parent.match('/sentinel')).text()};
  },prefix);
  assert.equal(cached.parent,'preserved');assert.equal(cached.runtime,prepared&&!failOptional);assert.equal(cached.room,prepared&&!failOptional);
  assert.equal(cached.geometry,prepared&&!failOptional?fs.readFileSync(path.join(root,'lab3d/knock-geometry.mjs'),'utf8'):undefined);
  if(oldMissing){
   await p.goto(origin+'/lab3d/knock.html');await p.click('#dimension');await p.waitForSelector('#webgl:not([hidden]) canvas');
   assert.equal(await p.getAttribute('#dimension','aria-pressed'),'true');
   // This online use must not implicitly mark optional assets as prepared.
  }
  // No network server remains for the following navigation.
  await new Promise(r=>{server.close(r);server.closeAllConnections();});
  await p.goto(origin+'/lab3d/nib.html');
  await p.waitForSelector(prepared&&!failOptional?'#model:not([hidden]) canvas':'#flat:not([hidden]) svg');
  if(prepared&&!failOptional)assert.match(await p.innerText('#mode'),/3D/);
  else assert.match(await p.innerText('#mode'),/2D/);
  // The same stopped server must also support the knock exhibit.
  await p.goto(origin+'/lab3d/knock.html');
  await p.waitForSelector('#drawing svg');
  if(prepared&&!failOptional){
   await p.click('#dimension');
   await p.waitForSelector('#webgl:not([hidden]) canvas');
   await p.click('[data-mode=inside]');
   assert.equal(await p.getAttribute('#dimension','aria-pressed'),'true');
  }else{
   await p.click('#dimension');
   await p.waitForFunction(()=>document.querySelector('#notice').textContent.includes('2D'));
   assert.equal(await p.getAttribute('#dimension','aria-pressed'),'false');
  }
  console.log('v'+version+' → v20, prepared='+prepared+', optional failure='+failOptional+': server stopped, '+(prepared&&!failOptional?'3D':'2D')+' passed');
 }finally{await ctx.close();if(server.listening)await new Promise(r=>{server.close(r);server.closeAllConnections();});}
}
(async()=>{const browser=await chromium.launch({executablePath:process.env.S58_BROWSER_PATH||chromium.executablePath(),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
 await check(browser,14);await check(browser,15);await check(browser,15,false);await check(browser,15,true,true);
 await check(browser,16);await check(browser,16,false);
 await check(browser,17);await check(browser,17,false);
 await check(browser,18);await check(browser,18,false);
 await check(browser,19);await check(browser,19,false,false,true);
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
