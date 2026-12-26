'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.txt':'text/plain'};
const server=http.createServer((req,res)=>{try{const u=new URL(req.url,'http://localhost').pathname,p=path.resolve(root,'.'+(u.endsWith('/')?u+'index.html':u));if(!p.startsWith(root+path.sep)||!fs.statSync(p).isFile())throw Error();res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(res);}catch{res.writeHead(404).end();}});
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true,executablePath:process.env.S58_BROWSER_PATH||chromium.executablePath(),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const url=origin+'/lab3d/knock.html',errors=[];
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
    // Read the rendered framebuffer immediately after the action, before
    // browser compositing/scrolling can shift the transparent background.
    states.push(await page.evaluate(async action=>{
     document.querySelector(action).click();
     const canvas=document.querySelector('#webgl canvas'),gl=canvas.getContext('webgl2');
     const pixels=new Uint8Array(canvas.width*canvas.height*4);
     gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
     let opaque=0;for(let i=3;i<pixels.length;i+=4)if(pixels[i])opaque++;
     if(!opaque)throw Error('empty framebuffer');
     const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',pixels))).map(x=>x.toString(16).padStart(2,'0')).join('');
     return {width:canvas.width,height:canvas.height,opaque,hash};
    },action));
   }
   A.equal(await page.getAttribute('#dimension','aria-pressed'),'true');captures.push(states);
  }finally{await context.close();}
 }
 for(const frames of captures.slice(1))for(let i=0;i<frames.length;i++)A.deepEqual(frames[i],captures[0][i],'environment failure must match original pixels (state '+i+')');
 A.deepEqual(errors,[]);
 console.log('All three environment fallback paths match original pixels in three states.');
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e);process.exitCode=1;});
