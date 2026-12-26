'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright'),C=require('../core.js');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.txt':'text/plain'};
const server=http.createServer((req,res)=>{try{const u=new URL(req.url,'http://localhost').pathname,p=path.resolve(root,'.'+(u.endsWith('/')?u+'index.html':u));if(!p.startsWith(root+path.sep)||!fs.statSync(p).isFile())throw Error();res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(res);}catch{res.writeHead(404).end();}});
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true,executablePath:process.env.S58_BROWSER_PATH||chromium.executablePath(),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const ctx=await browser.newContext({reducedMotion:'reduce',hasTouch:true});
 const p=await ctx.newPage(),errors=[],requests=[];
 p.setDefaultTimeout(12000);
 p.on('pageerror',e=>errors.push(String(e)));p.on('request',r=>requests.push(r.url()));
 const url=origin+'/lab3d/knock.html',raw=JSON.stringify(C.fresh());
 const click=s=>p.locator(s).click(), status=()=>p.textContent('#outcome');
 const fits=async()=>A.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow '+p.viewportSize().width);
 await p.goto(origin+'/lab3d/');
 await click('a[href="knock.html"]');
 await p.waitForSelector('#drawing svg');
 await p.evaluate(({key,raw})=>localStorage.setItem(key,raw),{key:C.key,raw});
 A.ok(!requests.some(x=>x.includes('three.')));
 await p.locator('#press').tap();A.match(await status(),/出た/);
 await p.focus('#press');await p.keyboard.press('Enter');A.match(await status(),/ひっこんだ/);
 await click('#dimension');await p.waitForSelector('#webgl canvas');
 const box=await p.locator('canvas').boundingBox();
 await p.mouse.click(box.x+box.width/2,box.y+box.height/2);
 A.equal(await p.getAttribute('[data-part=refill]','aria-pressed'),'true','Hidden barrel cannot block picking the refill');
 const triangles=Number(await p.getAttribute('#webgl','data-triangles'));
 A.ok(triangles>0&&triangles<50000);
 for(const [width,height] of [[320,640],[390,844],[667,375],[768,1024],[1024,768],[1440,900]]){
   await p.setViewportSize({width,height});await fits();
   await click('[data-mode=apart]');await fits();
   A.match(await p.textContent('#press'),/組み立てる/);
   await click('#press');
   await click('#experiment');await fits();await click('[data-guess=back]');
   await click('#press');A.match(await status(),/もどらない/);
   await click('#experiment');await click('#press');A.match(await status(),/ひっこんだ/);
   await fits();
 }
 await click('#step');
 await click('#press');A.match(await status(),/おしこんだ/);await click('#press');
 A.match(await status(),/出た/);
 await click('#experiment');await click('[data-guess=stay]');await click('#press');await click('#press');
 A.match(await p.textContent('#info'),/予想どおり/);
 await click('#experiment');await click('#step');
 for(const id of ['button','rotor','refill','spring']){
   await click('[data-part='+id+']');A.ok(await p.isVisible('#info'));
 }
 await click('[data-part=rotor]');A.ok(await p.isVisible('#slots'));
 const before=await p.getAttribute('#slots circle','cy');await click('#track-press');
 A.notEqual(await p.getAttribute('#slots circle','cy'),before);await click('[data-part=spring]');
 await p.focus('canvas');await p.keyboard.press('ArrowLeft');await p.keyboard.press('+');
 await click('[data-turn=reset]');
 await p.locator('canvas').evaluate(c=>c.dispatchEvent(new Event('webglcontextlost',{cancelable:true})));
 A.ok(await p.isVisible('#drawing svg'));A.match(await p.textContent('#info'),/ばね/);
 await click('details:first-of-type summary');await click('#access-large');await click('#access-contrast');
 await p.setViewportSize({width:320,height:700});await fits();await click('#read');
 A.ok(await p.textContent('#speech'));
 await click('#offline');
 await p.waitForFunction(()=>document.querySelector('#offline-status').textContent.includes('2Dと3D'));
 await ctx.setOffline(true);await p.reload();await click('#dimension');await p.waitForSelector('canvas');
 await click('#press');A.match(await status(),/出た/);
 A.equal(await p.evaluate(key=>localStorage.getItem(key),C.key),raw);
 A.ok(requests.every(x=>x.startsWith(origin)));
 const q=await browser.newPage({serviceWorkers:'block'});
 q.on('pageerror',e=>errors.push(String(e)));
 await q.route('**/three.module.min.js',r=>r.abort());
 await q.goto(url);await q.click('#dimension');await q.waitForFunction(()=>document.querySelector('#notice').textContent.includes('2D'));
 await q.click('#press');await q.waitForFunction(()=>document.querySelector('#outcome').textContent.includes('出た'));
 await q.click('#reset');A.equal(await q.getAttribute('[data-mode=outside]','aria-pressed'),'true');
 // Compare the pre-material mode with both optional environment failure paths.
 const captures=[];
 for(const mode of ['original','import-failed','constructor-failed','pmrem-failed']){
  const context=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce',viewport:{width:1366,height:768},deviceScaleFactor:1});
  try{
   const page=await context.newPage();page.on('pageerror',e=>errors.push(String(e)));
   if(mode==='original')await page.route('**/knock.mjs',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.join(root,'lab3d/knock.mjs'),'utf8').replace("appearance:'knock',",'')}));
   if(mode==='import-failed')await page.route('**/RoomEnvironment.js',r=>r.abort());
   if(mode==='constructor-failed')await page.route('**/RoomEnvironment.js',r=>r.fulfill({contentType:'text/javascript',body:'export class RoomEnvironment {constructor(){throw Error("test");}}'}));
   if(mode==='pmrem-failed')await page.route('**/RoomEnvironment.js',r=>r.fulfill({contentType:'text/javascript',body:'import {Scene,PMREMGenerator} from "./three.module.min.js"; PMREMGenerator.prototype.fromScene=()=>{throw Error("test");}; export class RoomEnvironment extends Scene {dispose(){}}'}));
   await page.goto(url);await page.click('#dimension');await page.waitForSelector('#webgl:not([hidden]) canvas');
   const states=[];
   for(const action of ['[data-mode=inside]','[data-part=spring]','[data-mode=apart]']){
    await page.click(action);states.push(await page.locator('#webgl canvas').screenshot());
   }
   A.equal(await page.getAttribute('#dimension','aria-pressed'),'true');captures.push(states);
  }finally{await context.close();}
 }
 for(const frames of captures.slice(1))for(let i=0;i<frames.length;i++)A.deepEqual(frames[i],captures[0][i],'environment failure must match original pixels');
 A.deepEqual(errors,[]);
 console.log('Knock r180: '+triangles+' triangles; six viewports, touch, keyboard, step, spring trial, contrast, loss, offline 3D, blocked module, animation and save isolation passed.');
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e);process.exitCode=1;});
