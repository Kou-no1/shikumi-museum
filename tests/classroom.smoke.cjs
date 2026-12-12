'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright'),C=require('../core.js');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{try{const p=new URL(req.url,'http://localhost').pathname;const file=path.resolve(root,'.'+(p==='/'?'/index.html':decodeURIComponent(p)));if(!file.startsWith(root+path.sep)||!fs.statSync(file).isFile())throw Error();res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);}catch{res.writeHead(404).end();}});
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true,executablePath:process.env.S58_BROWSER_PATH||chromium.executablePath()});
 const ctx=await browser.newContext({reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));
 await ctx.addInitScript(()=>{window.spoken=[];Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class{constructor(text){this.text=text;}}});Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{cancel(){},getVoices(){return [{lang:'ja-JP',localService:false},{lang:'ja-JP',localService:true}];},speak(u){window.spoken.push({text:u.text,local:u.voice.localService});}}});});
 const raw=JSON.stringify(C.fresh());await p.goto(origin+'/');await p.evaluate(async ({key,raw})=>{await navigator.serviceWorker.ready;localStorage.setItem(key,raw);},{key:C.key,raw});
 await p.locator('a[href="classroom.html"]').first().click();await p.waitForURL('**/classroom.html');
 for(const w of [320,390,768,1440]){await p.setViewportSize({width:w,height:900});A.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));}
 await p.locator('#class-modes button').nth(1).click();await p.locator('#class-shelves button').nth(1).click();await p.locator('#class-start').click();
 A.equal(await p.locator('#class-answer').count(),0);A.equal(await p.locator('#class-read-answer').count(),0);A.ok(await p.locator('#class-prev').isDisabled());
 const prompt=await p.locator('#class-title').textContent();await p.locator('#class-read').click();const said=await p.evaluate(()=>spoken);A.ok(said[0].local&&said[0].text.includes(prompt));
 await p.locator('#class-reveal').click();A.ok(await p.locator('#class-answer').isVisible());const ans=await p.locator('#class-answer strong').textContent();A.ok(!said[0].text.includes(ans)||ans.length<2);await p.locator('#class-read-answer').click();A.ok((await p.evaluate(()=>spoken.at(-1).text)).includes(ans));
 await p.locator('#class-next').click();A.equal(await p.locator('#class-answer').count(),0);await p.locator('#class-prev').click();A.equal(await p.locator('#class-title').textContent(),prompt);A.equal(await p.locator('#class-answer').count(),0);
 for(let i=0;i<5;i++)await p.locator('#class-next').click();A.ok((await p.locator('#class-progress').textContent()).includes('終了'));await p.locator('#class-end').click();
 await p.locator('#class-modes button').nth(2).click();A.equal(await p.locator('#class-pool').isVisible(),false);await p.locator('#class-start').click();A.equal(await p.locator('.class-object').count(),2);
 for(const w of [320,390,768,1440]){await p.setViewportSize({width:w,height:900});await p.locator('#class-reveal').click();A.ok(await p.locator('#class-answer').isVisible());A.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await p.locator('#class-reveal').click();}
 await p.locator('#access-large').click();await p.locator('#access-contrast').click();A.equal(await p.locator('body').getAttribute('data-large'),'true');A.equal(await p.locator('body').getAttribute('data-contrast'),'true');
 await p.evaluate(()=>{speechSynthesis.getVoices=()=>[{lang:'ja-JP',localService:false}];});const before=await p.evaluate(()=>spoken.length);await p.locator('#class-read').click();A.equal(await p.evaluate(()=>spoken.length),before);A.ok((await p.locator('#class-speech-status').textContent()).includes('見つかりません'));
 A.equal(await p.evaluate(key=>localStorage.getItem(key),C.key),raw);
 await ctx.setOffline(true);const res=await p.goto(origin+'/classroom.html');A.ok(res.fromServiceWorker());await p.locator('#class-start').click();A.equal(await p.locator('#class-answer').count(),0);await p.locator('#class-reveal').click();A.ok(await p.locator('#class-answer').isVisible());A.equal(await p.evaluate(key=>localStorage.getItem(key),C.key),raw);
 await p.goto(origin+'/cards.html?card=01-03');await p.locator('#access-large').click();await p.locator('#access-contrast').click();A.equal(await p.locator('body').getAttribute('data-large'),'true');A.equal(await p.locator('body').getAttribute('data-contrast'),'true');A.equal(await p.locator('#cards-answer-title').count(),0);
 A.equal(await p.evaluate(key=>localStorage.getItem(key),C.key),raw);A.deepEqual(errors,[]);
 console.log('Classroom and access: 3 modes, 4 widths, manual reveal, navigation, local-only mocked speech, no-voice fallback, display settings, offline and storage isolation passed.');
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e);process.exitCode=1;});
