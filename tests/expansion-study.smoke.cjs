'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright'),C=require('../core.js'),T=require('../expansion-study-data.js');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png'};
const server=http.createServer((req,res)=>{try{const u=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(u==='/'?'/index.html':u));if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error();res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res);}catch{res.writeHead(404).end();}});
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true,executablePath:process.env.S58_BROWSER_PATH||chromium.executablePath()});
 const ctx=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));
 const raw=JSON.stringify(C.fresh());await p.goto(origin+'/expansion-catalog.html');await p.evaluate(({key,raw})=>localStorage.setItem(key,raw),{key:C.key,raw});await p.locator('a[href="expansion-study.html"]').click();await p.waitForSelector('#study-start');
 for(const w of [320,390,768,1440]){await p.setViewportSize({width:w,height:900});A.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));}
 await p.locator('#study-start').click();
 for(let i=0;i<5;i++){A.equal(await p.locator('#study-answer').count(),0);await p.locator('#study-reveal').click();A.ok(await p.locator('#study-answer').isVisible());await p.locator(i===0?'#study-again':'#study-knew').click();}
 A.ok((await p.locator('#study-body').textContent()).includes('4 / 5'));await p.locator('#study-retry').click();A.equal(await p.locator('#study-progress').textContent(),'1 / 1');await p.locator('#study-reveal').click();await p.locator('#study-knew').click();await p.locator('#study-end').click();
 await p.locator('#study-modes button[data-value="quiz"]').click();await p.locator('#study-exhibits button[data-value="clock"]').click();await p.locator('#study-start').click();A.equal(await p.locator('#study-progress').textContent(),'1 / 1');A.equal(await p.locator('#study-answer').count(),0);A.equal(await p.locator('.study-choice button').count(),3);await p.locator('.study-choice button[data-option="1"]').click();A.ok((await p.locator('#study-feedback').textContent()).includes('正解'));await p.locator('#study-next').click();A.ok((await p.locator('#study-body').textContent()).includes('1 / 1'));await p.locator('#study-end').click();await p.locator('#access-large').click();await p.locator('#access-contrast').click();A.equal(await p.locator('body').getAttribute('data-large'),'true');
 await p.goto(origin+'/expansion-worksheets.html');await p.waitForSelector('.ws-page');await p.setViewportSize({width:390,height:900});A.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 const out=process.env.S58_QA_OUTPUT&&path.join(process.env.S58_QA_OUTPUT,'expansion-beta3');if(out)fs.mkdirSync(out,{recursive:true});
 const pageCount=pdf=>(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length;
 let n=0;
 for(const e of T.exhibits())for(const mode of ['learner','teacher']){
  await p.goto(origin+'/expansion-worksheets.html?exhibit='+e.id+'&mode='+mode);await p.waitForSelector('.ws-page');await p.emulateMedia({media:'print'});await p.evaluate(()=>document.fonts.ready);
  A.equal(await p.locator('.ws-page').getAttribute('data-mode'),mode);
  if(mode==='learner'){A.equal(await p.locator('.ws-answer').count(),0);A.equal(await p.locator('.ws-writing').count(),5);A.ok(await p.locator('.ws-writing').evaluateAll(els=>els.every(e=>e.getBoundingClientRect().height>=60)));}
  else A.equal(await p.locator('.ws-answer').count(),2);
  const pdf=await p.pdf({format:'A4',preferCSSPageSize:true,printBackground:true});A.equal(pageCount(pdf),1,e.id+' '+mode+' A4 pages');if(out)fs.writeFileSync(path.join(out,e.id+'-'+mode+'.pdf'),pdf);n++;
 }
 await p.goto(origin+'/expansion-worksheets.html?mode=cards');await p.waitForSelector('.ws-fold');await p.emulateMedia({media:'print'});await p.evaluate(()=>document.fonts.ready);A.equal(await p.locator('.ws-card-page').count(),12);A.equal(await p.locator('.ws-fold').count(),72);A.deepEqual(await p.locator('.ws-fold').evaluateAll(els=>els.map(e=>e.dataset.candidate)),T.cards().map(c=>c.id));
 A.ok(await p.locator('.ws-fold>div').evaluateAll(els=>els.every(e=>e.scrollHeight<=e.clientHeight+1)), 'card face text overflow');
 const cards=await p.pdf({format:'A4',preferCSSPageSize:true,printBackground:true});A.equal(pageCount(cards),12,'card pages');if(out)fs.writeFileSync(path.join(out,'candidate-cards-72.pdf'),cards);
 A.equal(n,40);A.equal(await p.evaluate(key=>localStorage.getItem(key),C.key),raw);A.deepEqual(errors,[]);console.log('Expansion study browser: card practice/retry, quiz answer gates, four widths, display controls, 40 A4 worksheets, 72 fold cards on 12 pages, existing storage isolation passed.');
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e);process.exitCode=1;});
