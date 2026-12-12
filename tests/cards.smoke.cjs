'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright'),C=require('../core.js'),Cards=require('../cards-data.js');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{try{let p=new URL(req.url,'http://localhost').pathname;const f=path.resolve(root,'.'+(p==='/'?'/index.html':decodeURIComponent(p)));if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error();res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res);}catch{res.writeHead(404).end();}});
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true,executablePath:process.env.S58_BROWSER_PATH||chromium.executablePath()});
 const ctx=await browser.newContext({reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));
 const seed=C.fresh();seed.partCollection.found=['zipper:slider'];const raw=JSON.stringify(seed);
 await p.goto(origin+'/');await p.evaluate(async ({key,raw})=>{await navigator.serviceWorker.ready;localStorage.setItem(key,raw);},{key:C.key,raw});
 await p.locator('a[href="cards.html"]').first().click();await p.waitForURL('**/cards.html');
 A.equal(await p.locator('#cards-list button').count(),102);
 for(const w of [320,375,390,768,1024,1440]){await p.setViewportSize({width:w,height:900});A.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+w);}
 const search=p.locator('#cards-search');await search.fill('０１－０３');A.equal(await p.locator('#cards-list button').count(),1);await p.locator('#cards-list button').click();
 A.equal(new URL(p.url()).searchParams.get('card'),'01-03');A.equal(await p.locator('#cards-answer-title').count(),0);await p.locator('#cards-flip').click();A.equal(await p.locator('#cards-answer-title').textContent(),'インクを紙に移す');
 await p.locator('a[href="./#/part-view/ballpoint~ball"]').click();await p.waitForFunction(()=>document.body.dataset.view==='gallery');A.equal(await p.locator('[data-action="lens-part:ball"]').first().getAttribute('aria-pressed'),'true');A.equal(await p.evaluate(key=>localStorage.getItem(key),C.key),raw);await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>document.body.dataset.view==='gallery');A.equal(await p.locator('[data-action="lens-part:ball"]').first().getAttribute('aria-pressed'),'true');await p.goBack();A.equal(new URL(p.url()).searchParams.get('card'),'01-03');A.equal(await p.locator('#cards-answer-title').count(),0);
 await p.locator('#cards-clear').click();await p.locator('#cards-start5').click();const first=new URL(p.url()).searchParams.get('card');
 for(let i=0;i<5;i++){A.equal(await p.locator('#cards-answer-title').count(),0);await p.locator('#cards-flip').click();await p.locator(i===0?'#cards-again':'#cards-knew').click();}
 A.ok((await p.locator('.cards-summary').textContent()).includes('4 / 5'));await p.getByRole('button',{name:'もう一度のカードだけ練習'}).click();A.equal(new URL(p.url()).searchParams.get('card'),first);
 await p.locator('#cards-flip').click();await p.locator('#cards-knew').click();A.ok((await p.locator('.cards-summary').textContent()).includes('1 / 1'));
 await p.getByRole('button',{name:'カード一覧に戻る'}).click();await search.fill('not-a-card');A.ok(await p.locator('#cards-start5').isDisabled());await p.locator('#cards-clear').click();
 await p.locator('#cards-filters button').nth(1).click();A.equal(await p.locator('#cards-list button').count(),Cards.search('','school').length);
 A.equal(await p.evaluate(key=>localStorage.getItem(key),C.key),raw);
 for(const w of [320,390,768,1440]){await p.setViewportSize({width:w,height:900});for(let i=0;i<6;i++){await p.locator('#cards-pair-buttons button').nth(i).click();A.equal(await p.locator('#cards-pair-answer').count(),0);A.equal(await p.locator('.cards-pair-role').count(),0);A.equal(await p.locator('#cards-pair-content .cards-face').count(),2);await p.locator('#cards-pair-reveal').click();A.equal(await p.locator('.cards-pair-role').count(),2);A.ok(await p.locator('#cards-pair-answer').isVisible());A.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));}}
 A.equal(await p.evaluate(key=>localStorage.getItem(key),C.key),raw);
 await p.evaluate(async()=>{await navigator.serviceWorker.ready;});await ctx.setOffline(true);
 const resp=await p.goto(origin+'/cards.html?card=30-04');A.ok(resp.fromServiceWorker());await p.locator('#cards-flip').click();A.equal(await p.locator('#cards-answer-title').textContent(),'ベルトを折り返す');
 A.equal(await p.evaluate(key=>localStorage.getItem(key),C.key),raw);A.deepEqual(errors,[]);
 console.log('Card studio: 102 cards, six widths, paper search, direct part route/reload/Back, practice+retry, six comparison pairs at four widths, offline and storage isolation passed.');
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e);process.exitCode=1;});
