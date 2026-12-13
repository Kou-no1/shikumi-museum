'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright'),C=require('../core.js'),P=require('../expansion-parts-data.js');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png'};
const server=http.createServer((req,res)=>{try{const u=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(u==='/'?'/index.html':u));if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error();res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res);}catch{res.writeHead(404).end();}});
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true,executablePath:process.env.S58_BROWSER_PATH||chromium.executablePath()});
 const ctx=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));
 const raw=JSON.stringify(C.fresh());await p.goto(origin+'/expansion-catalog.html');await p.evaluate(({key,raw})=>localStorage.setItem(key,raw),{key:C.key,raw});
 await p.locator('a[href="expansion-parts.html"]').click();await p.waitForURL('**/expansion-parts.html');
 A.equal(await p.locator('#parts-list button').count(),72);A.ok((await p.locator('#parts-progress').textContent()).includes('0 / 72'));
 const search=p.locator('#parts-search');await search.fill('すいしょうしんどうし');A.equal(await p.locator('#parts-list button').count(),1);await p.locator('#parts-list button').click();A.equal(new URL(p.url()).searchParams.get('element'),'quartz');A.equal(await p.locator('#parts-role').count(),0);A.equal(await p.locator('#parts-confirm').count(),0);A.ok(!new URL(p.url()).searchParams.has('q'));
 await p.locator('#parts-reveal').click();A.ok(await p.locator('#parts-role').isVisible());A.ok((await p.locator('#parts-progress').textContent()).includes('0 / 72'));await p.locator('#parts-confirm').click();A.ok(await p.locator('#parts-confirm').isDisabled());A.ok((await p.locator('#parts-progress').textContent()).includes('1 / 72'));
 await p.reload();await p.waitForSelector('#parts-reveal');A.ok((await p.locator('#parts-title').textContent()).includes('水晶振動子'));A.ok((await p.locator('#parts-progress').textContent()).includes('0 / 72'));A.equal(await p.locator('#parts-role').count(),0);
 await p.locator('#parts-clear').click();await p.locator('#parts-kinds button[data-value="person"]').click();A.equal(await p.locator('#parts-list button').count(),2);await p.locator('#parts-clear').click();
 for(const w of [320,390,768,1440]){await p.setViewportSize({width:w,height:900});A.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+w);}
 // Walk every candidate: no implicit discoveries on select/reveal, count only explicit confirmation.
 let n=0;
 for(const e of P.exhibits()){
  await p.locator('#parts-exhibits button[data-value="'+e.id+'"]').click();
  const rows=P.search('',e.id);A.equal(await p.locator('#parts-list button').count(),rows.length);
  for(const r of rows){
   await p.locator('#parts-list button[data-id="'+r.id+'"]').click();A.ok((await p.locator('#parts-title').textContent()).includes(r.name));A.equal(await p.locator('#parts-role').count(),0);A.equal(Number(await p.locator('#parts-meter').getAttribute('value')),n);
   await p.locator('#parts-reveal').click();A.equal(await p.locator('#parts-role').textContent(),r.role);A.equal(Number(await p.locator('#parts-meter').getAttribute('value')),n);
   await p.locator('#parts-confirm').click();n++;A.equal(Number(await p.locator('#parts-meter').getAttribute('value')),n);A.ok(await p.locator('#parts-confirm').isDisabled());
  }
 }
 A.equal(n,72);A.ok((await p.locator('#parts-progress').textContent()).includes('20 / 20'));
 await p.locator('#parts-clear').click();await p.locator('#parts-seen-filter button[data-value="unseen"]').click();A.equal(await p.locator('#parts-list button').count(),0);await p.locator('#parts-clear').click();await p.locator('#parts-seen-filter button[data-value="seen"]').click();A.equal(await p.locator('#parts-list button').count(),72);
 await p.locator('#access-large').click();await p.locator('#access-contrast').click();await p.setViewportSize({width:320,height:900});A.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));A.equal(await p.locator('body').getAttribute('data-large'),'true');
 await p.goto(origin+'/expansion-preview.html?exhibit=vacuum-flask');await p.locator('details summary').click();await p.locator('#exp-part-link').click();await p.waitForURL('**/expansion-parts.html?exhibit=vacuum-flask');A.equal(await p.locator('#parts-list button').count(),4);A.equal(await p.locator('#parts-role').count(),0);
 A.equal(await p.evaluate(key=>localStorage.getItem(key),C.key),raw);A.deepEqual(errors,[]);console.log('Expansion parts browser: 72 explicit discoveries, 20 exhibit completions, reload, filtering, deep links, 4 widths, display controls and save isolation passed.');
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e);process.exitCode=1;});
