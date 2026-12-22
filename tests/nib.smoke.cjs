'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.txt':'text/plain'};
const server=http.createServer((req,res)=>{try{const u=new URL(req.url,'http://localhost').pathname,p=path.resolve(root,'.'+(u.endsWith('/')?u+'index.html':u));if(!p.startsWith(root+path.sep)||!fs.statSync(p).isFile())throw Error();res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(res);}catch{res.writeHead(404).end();}});
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({executablePath:process.env.S58_BROWSER_PATH||chromium.executablePath(),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const ctx=await browser.newContext({hasTouch:true,reducedMotion:'reduce'});
 const p=await ctx.newPage(),errors=[];
 p.setDefaultTimeout(9000);
 p.on('pageerror',e=>errors.push(e.message));
 const click=s=>p.click(s),visible=s=>p.waitForSelector(s);
 await p.goto(origin+'/lab3d/knock.html');
 await p.evaluate(async()=>{
   localStorage.setItem('manabitane.s58.progress.v1','untouched');
   await navigator.serviceWorker.register('./sw.js');
   const reg=await navigator.serviceWorker.ready;
   const ch=new MessageChannel();
   await new Promise((resolve,reject)=>{
     ch.port1.onmessage=e=>e.data.ok?resolve():reject(Error('cache'));
     reg.active.postMessage({type:'prepare-3d'},[ch.port2]);
   });
 });
 await ctx.setOffline(true);await click('a[href="nib.html"]');await visible('canvas');
 for(const width of [320,390,667,768,1024,1440]){
   await p.setViewportSize({width,height:width===667?375:820});
   A.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),String(width));
   await p.tap('#step');await click('#reset');
 }
 await click('#play');A.match(await p.innerText('#label'),/180/);
 await click('[data-test=lift]');await click('#play');A.match(await p.innerText('#hint'),/回らず/);
 await click('[data-test=dry]');await click('#step');A.match(await p.innerText('#hint'),/インクがない/);
 await click('#dimension');await visible('#flat svg');await click('#dimension');await visible('canvas');
 A.match(await p.innerText('#label'),/45/);
 await p.focus('canvas');await p.keyboard.press('ArrowLeft');
 await click('#pencil');await visible('canvas');await click('#step');await click('#step');
 await click('#apart');A.ok(await p.isDisabled('#play'));
 await click('[data-part=chuck]');A.match(await p.innerText('#role'),/チャック/);
 await click('#apart');await click('#play');A.match(await p.innerText('#hint'),/前に残った/);
 await p.evaluate(()=>document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
 await visible('#flat svg');A.match(await p.innerText('#label'),/4 \/ 4/);
 await click('#ink');await visible('canvas');
 await p.emulateMedia({reducedMotion:'no-preference'});await click('#play');
 await p.waitForFunction(()=>document.getElementById('slide').value==='100');
 A.equal(await p.evaluate(()=>localStorage.getItem('manabitane.s58.progress.v1')),'untouched');
 await p.goto(origin+'/lab3d/');
 for(const id of ['ballpoint','mechanical-pencil']){
   await click('#lab-lessons [data-value="'+id+'"]');
   await click('#lab-choices button');await click('#lab-observe');await click('#lab-enable');
   await visible('#lab-viewport canvas');await click('#lab-next');await click('#lab-explode');await click('#lab-explode');
 }
 const q=await browser.newPage({serviceWorkers:'block'});
 q.on('pageerror',e=>errors.push(e.message));
 await q.route('**/three.module.min.js',r=>r.abort());
 await q.goto(origin+'/lab3d/nib.html#pencil');
 await q.waitForSelector('#flat svg',{timeout:5000});await q.click('#step');
 A.match(await q.innerText('#label'),/送る/);A.deepEqual(errors,[]);
 console.log('Nib: offline, both lab models, touch, 6 widths, animation, controls, context loss, blocked import and storage passed');
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e);process.exitCode=1;});
