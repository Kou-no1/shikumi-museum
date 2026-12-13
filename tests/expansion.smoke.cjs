'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright'),C=require('../core.js'),E=require('../expansion-data.js');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
const server=http.createServer((req,res)=>{try{const p=new URL(req.url,'http://localhost').pathname,file=path.resolve(root,'.'+decodeURIComponent(p));if(!file.startsWith(root+path.sep)||!fs.statSync(file).isFile())throw Error();res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);}catch{res.writeHead(404).end();}});
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true,executablePath:process.env.S58_BROWSER_PATH||chromium.executablePath()});
 const ctx=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));
 const raw=JSON.stringify(C.fresh());await p.goto(origin+'/expansion-preview.html');await p.evaluate(({key,raw})=>localStorage.setItem(key,raw),{key:C.key,raw});
 A.equal(await p.locator('#exp-select button').count(),17);
 let visits=0;
 for(const w of [320,390,768,1440]){await p.setViewportSize({width:w,height:900});
  for(let i=0;i<E.list().length;i++){await p.locator('#exp-select button').nth(i).click();const id=E.list()[i].id;
   for(let cond=0;cond<3;cond++){await p.locator('#exp-conditions button').nth(cond).click();A.ok(await p.locator('#exp-observe').isDisabled());A.equal(await p.locator('#exp-result').isVisible(),false);A.equal(await p.locator('#exp-reason').textContent(),'');
    await p.locator('#exp-predict button').nth((cond+i)%3).click();A.ok(await p.locator('#exp-observe').isEnabled());await p.locator('#exp-observe').click();A.ok(await p.locator('#exp-model').isVisible());A.ok(await p.locator('#exp-canvas').evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((x,i)=>i%4===3&&x>0)));
    A.equal(await p.locator('#exp-result').isVisible(),false);await p.locator('#exp-explain').click();A.ok(await p.locator('#exp-result').isVisible());A.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+id+' '+w);visits++;}
   A.equal(new URL(p.url()).searchParams.get('exhibit'),id);await p.reload();A.ok((await p.locator('#exp-title').textContent()).includes(E.get(id).name));A.ok(await p.locator('#exp-observe').isDisabled());
  }
 }
 A.equal(await p.evaluate(key=>localStorage.getItem(key),C.key),raw);A.deepEqual(errors,[]);console.log('Expansion preview: '+visits+' condition/viewport flows, answer gating, canvas rendering, reload and save isolation passed.');
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e);process.exitCode=1;});
