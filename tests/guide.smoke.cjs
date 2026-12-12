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
 await page.evaluate(async key=>{await navigator.serviceWorker.ready;localStorage.setItem(key,JSON.stringify({guideTest:'preserve'}));},C.key);
 await page.locator('a[href="guide.html"]').first().click();
 await page.waitForURL('**/guide.html');
 await page.locator('#guide-objects button').first().waitFor();
 assert.equal(await page.locator('#guide-objects button').count(),30);
 assert.equal(await page.locator('#guide-plans button').count(),6);
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:900});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'guide overflow '+width);
 }
 await page.locator('#guide-plans button').nth(2).click();
 assert.equal(await page.locator('#guide-plan-detail button').count(),3);
 await page.locator('#guide-plan-detail button').first().click();
 assert.ok((await page.locator('#guide-title').innerText()).includes('自転車'));
 assert.equal(await page.locator('#guide-gallery').getAttribute('href'),'./#/gallery/bicycle');
 await page.locator('details summary').click();
 assert.ok(await page.locator('#guide-answer').isVisible());
 await page.locator('#guide-objects button').first().click();
 assert.equal(await page.locator('details').getAttribute('open'),null);
 assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).guideTest,C.key),'preserve');
 await page.emulateMedia({media:'print'});
 await page.evaluate(()=>document.body.dataset.print='learner');
 assert.equal(await page.locator('.guide-print-answer').isVisible(),false);
 await page.evaluate(()=>document.body.dataset.print='teacher');
 assert.equal(await page.locator('.guide-print-answer').isVisible(),true);
 await page.emulateMedia({media:'screen'});
 await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
 await context.setOffline(true);
 const response=await page.goto(origin+'/guide.html?object=zipper');assert.ok(response.fromServiceWorker());
 assert.ok((await page.locator('#guide-title').innerText()).includes('ファスナー'));
 assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).guideTest,C.key),'preserve');
 assert.deepEqual(errors,[]);
 console.log('Guide browser: 4 widths, 30 cards, 6 plans, two print modes, offline and storage isolation passed.');
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
