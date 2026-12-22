'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.txt':'text/plain'};
const server=http.createServer((req,res)=>{try{const u=new URL(req.url,'http://localhost').pathname,p=path.resolve(root,'.'+(u.endsWith('/')?u+'index.html':u));if(!p.startsWith(root+path.sep)||!fs.statSync(p).isFile())throw Error();res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(res);}catch{res.writeHead(404).end();}});
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({executablePath:process.env.S58_BROWSER_PATH||chromium.executablePath()});
 const ctx=await browser.newContext({hasTouch:true,reducedMotion:'reduce'});
 const p=await ctx.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(String(e)));
 p.setDefaultTimeout(5000);
 await p.goto(origin+'/lab3d/knock.html');
 await p.evaluate(async()=>{
   localStorage.setItem('manabitane.s58.progress.v1','untouched');
   await navigator.serviceWorker.register('./sw.js');
   await navigator.serviceWorker.ready;
 });
 await ctx.setOffline(true);
 await p.click('[href="pair.html"]');
 await p.waitForSelector('#upper circle');
 for(const width of [320,390,667,768,1024,1440]){
   await p.setViewportSize({width,height:800});
   await p.tap('#both');
   A.ok(await p.isVisible('#prompt'));
   A.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await p.click('#prompt button:nth-of-type(2)');
   await p.focus('#both');await p.keyboard.press('Enter');
   A.match(await p.innerText('#result'),/シャープ/);
   A.equal(await p.innerText('#ball'),'中にある');
   A.equal(await p.innerText('#lead'),'2 目もり');
   await p.click('#reset');
 }
 for(let i=0;i<16;i++)await p.click('#step');
 A.ok(await p.isDisabled('#step'));
 await p.click('#both');
 await p.emulateMedia({reducedMotion:'no-preference'});
 await p.click('#both');await p.click('#reset');
 await p.waitForTimeout(550);
 A.equal(await p.innerText('#count'),'0 / 4 回');
 await p.click('#both');
 await p.waitForSelector('#prompt');
 await p.reload();await p.waitForSelector('#upper circle');
 A.equal(await p.evaluate(()=>localStorage.getItem('manabitane.s58.progress.v1')),'untouched');
 await p.click('[href="knock.html"]');await p.click('#press');
 await p.waitForFunction(()=>document.querySelector('#outcome').textContent.includes('出た'));
 A.deepEqual(errors,[]);
 console.log('Pair: offline round trip, six widths, keyboard, touch, step, reset and isolation passed');
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e);process.exitCode=1;});
