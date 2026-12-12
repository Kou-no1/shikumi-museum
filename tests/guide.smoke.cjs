'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),C=require('../core.js');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png','.webmanifest':'application/manifest+json','.webm':'video/webm','.mp4':'video/mp4'};
const server=http.createServer((req,res)=>{
 let f;try{f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(f===root)f=path.join(root,'index.html');if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error();}catch{res.writeHead(404).end();return;}
 res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res);
});
(async()=>{
 let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true,executablePath:process.env.S58_BROWSER_PATH||chromium.executablePath()});
 const context=await browser.newContext({reducedMotion:'reduce'}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(origin+'/');
 const original=JSON.stringify(C.fresh());
 await page.evaluate(async ({key,original})=>{await navigator.serviceWorker.ready;localStorage.setItem(key,original);},{key:C.key,original});
 await page.locator('a[href="guide.html"]').first().click();
 await page.waitForURL('**/guide.html');
 await page.locator('#guide-objects button').first().waitFor();
 assert.equal(await page.locator('#guide-objects button').count(),30);
 await page.locator('#guide-sheet-image').evaluate(img=>img.decode());
 assert.ok(await page.locator('#guide-sheet-image').isVisible());
 assert.ok(!(await page.locator('#guide-intro').innerText()).includes('インク'));
 assert.equal(await page.locator('.guide-print-answer').isVisible(),false);
 assert.equal(await page.locator('#guide-plans button').count(),6);
 for(const width of [320,375,390,768,1024,1440]){
  await page.setViewportSize({width,height:900});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'guide overflow '+width);
 }
 await page.locator('#guide-plans button').nth(2).click();
 assert.equal(await page.locator('#guide-plan-detail button').count(),3);
 await page.locator('#guide-plan-detail button').first().click();
 assert.ok((await page.locator('#guide-title').innerText()).includes('自転車'));
 assert.equal(await page.locator('#guide-gallery').getAttribute('href'),'./#/gallery/bicycle');
 assert.equal(new URL(page.url()).searchParams.get('object'),'bicycle');
 await page.reload({waitUntil:'domcontentloaded'});
 assert.ok((await page.locator('#guide-title').innerText()).includes('自転車'));
 await page.locator('#guide-gallery').click();
 await page.waitForFunction(()=>document.body.dataset.view==='gallery');
 await page.goBack({waitUntil:'domcontentloaded'});
 assert.ok((await page.locator('#guide-title').innerText()).includes('自転車'));
 assert.equal(new URL(page.url()).searchParams.get('object'),'bicycle');
 await page.locator('details summary').click();
 assert.ok(await page.locator('#guide-answer').isVisible());
 assert.ok(await page.locator('#guide-sources a').count()>0);
 assert.ok((await page.locator('#guide-sources a').first().getAttribute('href')).startsWith('https://'));
 await page.locator('#guide-objects button').first().click();
 assert.equal(await page.locator('details').getAttribute('open'),null);
 assert.equal(await page.evaluate(key=>localStorage.getItem(key),C.key),original);
 await page.emulateMedia({media:'print'});
 await page.evaluate(()=>document.body.dataset.print='learner');
 assert.equal(await page.locator('.guide-print-answer').isVisible(),false);
 await page.evaluate(()=>document.body.dataset.print='teacher');
 assert.equal(await page.locator('.guide-print-answer').isVisible(),true);
 // Check every worksheet's print page count using Chromium's PDF output.
 const G=require('../guide-data.js');
 for(const c of G.list()){
  await page.emulateMedia({media:'screen'});
  const buttons=page.locator('#guide-objects button');
  await buttons.nth(G.list().findIndex(o=>o.id===c.id)).click();
  await page.locator('#guide-sheet-image').evaluate(img=>img.decode());
  assert.equal(await page.locator('#guide-sheet-image').getAttribute('src'),c.image);
  assert.equal(await page.locator('#guide-sources a').count(),c.sources.length);
  await page.emulateMedia({media:'print'});
  for(const mode of ['learner','teacher']){
   await page.evaluate(m=>document.body.dataset.print=m,mode);
   assert.equal(await page.locator('.guide-print-answer').isVisible(),mode==='teacher');
   assert.ok(await page.locator('#guide-sheet-image').isVisible());
   assert.ok(await page.locator('.guide-print-brand').isVisible());
   const boxes=await page.locator('.guide-writing').evaluateAll(items=>items.map(e=>({height:e.getBoundingClientRect().height,line:getComputedStyle(e,'::after').borderTopWidth})));
   assert.equal(boxes.length,4);
   assert.ok(boxes.every(b=>b.height>=(mode==='teacher'?56:76)&&parseFloat(b.line)>=1),c.id+' '+mode+' handwriting space');
   const pdf=await page.pdf({format:'A4',preferCSSPageSize:true});
   if(process.env.S58_QA_OUTPUT){fs.mkdirSync(process.env.S58_QA_OUTPUT,{recursive:true});fs.writeFileSync(path.join(process.env.S58_QA_OUTPUT,c.id+'-'+mode+'.pdf'),pdf);}
   const pages=(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length;
   assert.equal(pages,1,c.id+' '+mode+' A4 pages');
  }
 }
 await page.emulateMedia({media:'screen'});
 await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
 await context.setOffline(true);
 const response=await page.goto(origin+'/guide.html?object=zipper');assert.ok(response.fromServiceWorker());
 assert.ok((await page.locator('#guide-title').innerText()).includes('ファスナー'));
 assert.equal(await page.evaluate(key=>localStorage.getItem(key),C.key),original);
 assert.deepEqual(errors,[]);
 console.log('Guide browser: 6 widths, 30 cards, 6 plans, 60 illustrated A4 page-count and handwriting-space checks, source links, stable worksheet link, browser Back, offline and storage isolation passed.');
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
