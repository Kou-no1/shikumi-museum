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
 // Compare the optional appearance with the original lighting/material fallback
 // in the same browser. Both import and construction failure must retain 3D.
 const canvases=[];
 for(const mode of ['import-failed','generation-failed','pmrem-failed','normal']){
   const ctx=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce',viewport:{width:1366,height:768},deviceScaleFactor:1});
   try{
     const page=await ctx.newPage();
     if(mode==='import-failed')await page.route('**/RoomEnvironment.js',r=>r.abort());
     if(mode==='generation-failed')await page.route('**/RoomEnvironment.js',r=>r.fulfill({contentType:'text/javascript',body:'export class RoomEnvironment {constructor(){throw Error("test");}}'}));
     if(mode==='pmrem-failed')await page.route('**/RoomEnvironment.js',r=>r.fulfill({contentType:'text/javascript',body:'import {Scene,PMREMGenerator} from "./three.module.min.js"; PMREMGenerator.prototype.fromScene=()=>{throw Error("test PMREM");}; export class RoomEnvironment extends Scene {dispose(){}}'}));
     await page.goto(origin+'/lab3d/nib.html');await page.waitForSelector('#model:not([hidden]) canvas');
     // Read the actual rendered buffer in the same task as the reduced-motion
     // UI update. With preserveDrawingBuffer=false a later compositor screenshot
     // can capture a cleared canvas, despite the displayed state being 3D.
     // Keep pixel equality strict; do not retry or relax the comparison.
     const image=await page.evaluate(async()=>{
       await document.fonts.ready;
       return new Promise(resolve=>requestAnimationFrame(()=>{
         document.querySelector('#play').click();
         const canvas=document.querySelector('#model canvas');
         resolve({png:canvas.toDataURL('image/png').split(',')[1],label:document.querySelector('#label').textContent,slide:document.querySelector('#slide').value});
       }));
     });
     A.match(await page.innerText('#mode'),/3D/);
     A.match(image.label,/180°/);A.equal(image.slide,'100');
     canvases.push(image.png);
   }finally{await ctx.close();}
 }
 const check=await q.evaluate(async images=>{
   const decoded=await Promise.all(images.map(async data=>{
     const bitmap=await createImageBitmap(await (await fetch('data:image/png;base64,'+data)).blob());
     const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
     const c=canvas.getContext('2d');c.drawImage(bitmap,0,0);bitmap.close();
     return {w:canvas.width,h:canvas.height,pixels:c.getImageData(0,0,canvas.width,canvas.height).data};
   }));
   const [plain,failed,pmremFailed,normal]=decoded;
   let fallbackDiff=0,ink=0,ticks=0,changed=0;
   for(let y=0;y<plain.h;y++)for(let x=0;x<plain.w;x++){
     const i=(y*plain.w+x)*4,near=(p,rgb,tolerance)=>rgb.every((v,j)=>Math.abs(p[i+j]-v)<=tolerance);
     if(![failed,pmremFailed].every(frame=>plain.pixels.slice(i,i+4).every((v,j)=>frame.pixels[i+j]===v)))fallbackDiff++;
     // Outside the contact texture, in the paper strip. Include only solid
     // baseline teaching colours, allowing small GPU rounding variation.
     if(x>plain.w*.32&&x<plain.w*.68||y<plain.h*.65||y>plain.h*.86)continue;
     // The raw framebuffer excludes the CSS backdrop. In the opaque paper
     // strip, slate-grey ruled/tick pixels have R < G < B (unlike paper or ink).
     const [r,g,b,a]=plain.pixels.slice(i,i+4);
     const blue=a===255&&near(plain.pixels,[21,66,208],2);
     const tick=a===255&&r>=50&&r<=160&&g-r>=12&&g-r<=42&&b-g>=8&&b-g<=35;
     if(blue)ink++;if(tick)ticks++;
     if((blue||tick)&&(!near(normal.pixels,[...plain.pixels.slice(i,i+3)],2)||normal.pixels[i+3]!==a))changed++;
   }
   return {fallbackDiff,ink,ticks,changed};
 },canvases);
 A.equal(check.fallbackDiff,0);A.ok(check.ink>10&&check.ticks>20,JSON.stringify(check));A.equal(check.changed,0,JSON.stringify(check));
 console.log('Appearance fallback and teaching pixel comparison:',check);
 console.log('Nib: offline, both lab models, touch, 6 widths, animation, controls, context loss, blocked import and storage passed');
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e);process.exitCode=1;});
