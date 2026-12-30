'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http'),{chromium}=require('playwright'),{build,isPagesSafePath}=require('../scripts/build-s58-trial.cjs'),C=require('../core.js');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'s58-public-')),root=path.join(temp,'shikumi-museum');build(root);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.txt':'text/plain','.png':'image/png','.webp':'image/webp','.mp4':'video/mp4','.webm':'video/webm','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{try{const u=new URL(req.url,'http://localhost').pathname;const relative=u.slice('/shikumi-museum/'.length).replace(/\/$/,'');if(relative&&!isPagesSafePath(relative))throw Error('Pages exclusion');const p=path.resolve(temp,'.'+(u.endsWith('/')?u+'index.html':u));if(!p.startsWith(root+path.sep)||!fs.statSync(p).isFile())throw Error();res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(res);}catch{res.writeHead(404).end();}});
(async()=>{let b;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,base=origin+'/shikumi-museum/';
 // Model the public Pages exclusion; check the actual HTTP response, not merely source existence.
 A.equal((await fetch(base+'lab3d/vendor/three.module.min.js')).status,404);
 const {verify}=require('../scripts/verify-s58-trial-http.cjs');
 const sha='a'.repeat(40),check=()=>verify(base,root,sha);
 const file=path.join(root,'deployment-info.json');
 const write=fields=>fs.writeFileSync(file,JSON.stringify({sourceCommit:sha,version:'1.1.0-rc.8',...fields}));
 await A.rejects(check,/deployment-info.json HTTP status/);
 write({sourceCommit:'b'.repeat(40)});
 await A.rejects(check,/deployment-info.json sourceCommit/);
 write({version:'1.1.0-rc.7'});
 await A.rejects(check,/deployment-info.json version/);
 write({});
 A.equal((await check()).length,9);
 b=await chromium.launch({executablePath:process.env.S58_BROWSER_PATH||chromium.executablePath(),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const ctx=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[],external=[];
 p.on('pageerror',e=>errors.push(String(e)));p.on('request',r=>{if(!r.url().startsWith(origin)&&!r.url().startsWith('data:'))external.push(r.url());});
 await p.goto(base);await p.evaluate(async()=>{await navigator.serviceWorker.ready;});
 await p.waitForFunction(()=>navigator.serviceWorker.controller?.scriptURL.endsWith('/shikumi-museum/sw.js'));
 const raw=JSON.stringify(C.fresh());await p.evaluate(({key,raw})=>localStorage.setItem(key,raw),{key:C.key,raw});
 await p.locator('a[href="lab3d/index.html"]').first().click();await p.waitForSelector('#lab-lessons button');
 A.match(p.url(),/\/shikumi-museum\/lab3d\/index.html$/);A.ok(await p.locator('#lab-offline').isVisible());
 // Fresh online visitor: no explicit offline preparation and parent worker active.
 await p.goto(base+'lab3d/knock.html');await p.click('#dimension');await p.waitForSelector('#webgl:not([hidden]) canvas');
 A.ok(Number(await p.locator('#webgl').getAttribute('data-triangles'))>0);await p.click('[data-part=spring]');
 await p.goto(base+'lab3d/nib.html');await p.waitForSelector('#model:not([hidden]) canvas');
 await p.goto(base+'lab3d/index.html');await p.click('#lab-choices button[data-value="1/2"]');await p.click('#lab-observe');await p.click('#lab-enable');await p.waitForFunction(()=>document.body.dataset.renderer==='three');
 A.ok(!(await p.evaluate(()=>caches.keys())).includes('manabitane-lab3d-s58-dev-v20'));
 await p.click('#lab-offline');await p.waitForFunction(()=>document.querySelector('#lab-offline-status').textContent.includes('2Dと3Dのオフライン準備完了'),{},{timeout:45000});
 await p.waitForFunction(()=>navigator.serviceWorker.controller?.scriptURL.endsWith('/shikumi-museum/lab3d/sw.js'));
 let cachesBefore=await p.evaluate(()=>caches.keys());A.ok(cachesBefore.includes('manabitane-s58-v1.1.0-rc.8'));A.ok(cachesBefore.includes('manabitane-lab3d-s58-dev-v20'));
 // Turn off the HTTP server, not just the page network.
 await new Promise(r=>{server.close(r);server.closeAllConnections();});
 await p.goto(base+'lab3d/knock.html');await p.click('#dimension');await p.waitForSelector('#webgl:not([hidden]) canvas');await p.click('[data-part=spring]');
 await p.goto(base+'lab3d/nib.html');await p.waitForSelector('#model:not([hidden]) canvas');
 await p.goto(base+'lab3d/pair.html');await p.waitForSelector('body');A.match(await p.title(),/ふたつのノック/);
 await p.goto(base+'lab3d/index.html');await p.click('#lab-choices button[data-value="1/2"]');await p.click('#lab-observe');await p.click('#lab-enable');await p.waitForFunction(()=>document.body.dataset.renderer==='three');
 await p.goto(base);await p.waitForSelector('a[href="lab3d/index.html"]');A.equal(await p.evaluate(key=>localStorage.getItem(key),C.key),raw);
 A.deepEqual(external,[]);A.deepEqual(errors,[]);console.log('Pages-filtered public subpath: old vendor URL 404, new runtime HTTP/MIME/hash verified, cold online 3D, then scoped offline 3D with server stopped; parent cache and learning record conserved.');
 }finally{if(b)await b.close();if(server.listening)await new Promise(r=>{server.close(r);server.closeAllConnections();});fs.rmSync(temp,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
