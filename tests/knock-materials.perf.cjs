'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright'),A=require('node:assert/strict');
// Optional immutable pre-change checkout for measurement. Without one, omit
// appearance:'knock' to reproduce the original material path.
const root=path.resolve(__dirname,'..'),reference=process.env.S58_REFERENCE_DIR&&path.resolve(process.env.S58_REFERENCE_DIR);
const server=http.createServer((req,res)=>{try{
 const url=new URL(req.url,'http://localhost'),[,variant,...rest]=url.pathname.split('/');const rel=rest.join('/');
 const file=variant==='A'&&reference&&fs.existsSync(path.join(reference,rel))?path.join(reference,rel):path.join(root,rel);
 if(rel==='bench.html'){res.writeHead(200,{'Content-Type':'text/html'}).end('<div id="host" style="width:560px;height:520px"></div>');return;}
 const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json'};
 if(!fs.existsSync(file)||!file.startsWith(root+path.sep)&&!(reference&&file.startsWith(reference+path.sep)))throw Error(file);res.writeHead(200,{'Content-Type':mime[require('node:path').extname(file)]||'application/octet-stream'});if(variant==='A'&&rel==='lab3d/knock.mjs'&&!reference)res.end(fs.readFileSync(file,'utf8').replace("appearance:'knock',",''));
 else fs.createReadStream(file).pipe(res);
}catch{res.writeHead(404).end();}});
const med=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)];
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.S58_BROWSER_PATH||chromium.executablePath(),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-precise-memory-info','--js-flags=--expose-gc']});
try{for(const variant of ['A','B']){
 if(process.env.S58_METRICS!=='cycles'){
 const ctx=await browser.newContext({serviceWorkers:'block',deviceScaleFactor:1,viewport:{width:1366,height:768}});
 const p=await ctx.newPage();
 await p.goto(origin+'/'+variant+'/bench.html');
 const timings=await p.evaluate(async variant=>{
  const {mountEngine}=await import('./lab3d/engine.mjs'),{buildPen,profile}=await import('./lab3d/knock-geometry.mjs'),{start,change,pose}=await import('./lab3d/knock-model.mjs');
  const host=document.querySelector('#host'),init=[],frame=[];
  const state=change(start(),'press');
  for(let j=0;j<3;j++){
   const t=performance.now(),e=await mountEngine({host,build:buildPen,profile,quality:'standard',appearance:variant==='B'?'knock':null,onSelect(){},onFailure(){}});
   const gl=host.querySelector('canvas').getContext('webgl2'),finish=()=>{gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));gl.finish();};
   e.update(pose(change(start(),'view','inside')));finish();init.push(performance.now()-t);
   for(let i=1;i<=12;i++){const now=performance.now();e.update(pose(state,i/12));finish();frame.push(performance.now()-now);}
   e.dispose();
  }return {init,frame};
 },variant);
 console.log(variant,'sync benchmark',JSON.stringify({initMedian:med(timings.init),frameMedian:med(timings.frame),...timings}));
 await ctx.close();
 }
 if(process.env.S58_METRICS==='bench')continue;
 const low=await browser.newContext({serviceWorkers:'block',deviceScaleFactor:1,viewport:{width:1366,height:768}});
 await low.addInitScript(()=>Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>4}));
 const q=await low.newPage();const warnings=[],errs=[];
 q.on('console',m=>{if(['warning','error'].includes(m.type()))warnings.push(m.text());});q.on('pageerror',e=>errs.push(String(e)));
 await q.goto(origin+'/'+variant+'/lab3d/knock.html');
 const enable=async()=>{await q.click('#dimension');await q.waitForSelector('#webgl:not([hidden]) canvas',{timeout:30000});};
 await enable();await q.click('[data-mode=inside]');
 const ratios=await q.evaluate(async()=>{
  const c=document.querySelector('#webgl canvas'),ratio=()=>c.width/document.getElementById('webgl').clientWidth;
  const before=ratio(),frames=[];
  document.querySelector('#press').click();
  const immediate=ratio();
  let prev=performance.now();
  while(document.querySelector('#press').getAttribute('aria-disabled')==='true'){
   await new Promise(requestAnimationFrame);const n=performance.now();frames.push(n-prev);prev=n;
  }
  return {before,immediate,after:ratio(),frames};
 });
 A.ok(Math.abs(ratios.immediate-.6)<.03,JSON.stringify(ratios));A.ok(Math.abs(ratios.after-1)<.03,JSON.stringify(ratios));
 console.log(variant,'low concurrency',JSON.stringify(ratios));
 await q.click('#dimension');await q.waitForSelector('#drawing:not([hidden]) svg');
 const cdp=await low.newCDPSession(q);
 const heap=async()=>{await cdp.send('HeapProfiler.collectGarbage');const {usedSize,totalSize}=await cdp.send('Runtime.getHeapUsage');const dom=await cdp.send('Memory.getDOMCounters');return {usedSize,totalSize,...dom};};
 const before=await heap(),checkpoints=[];
 const initialWarnings=warnings.length;
 for(let i=1;i<=30;i++){
  await enable();await q.click('#dimension');await q.waitForSelector('#drawing:not([hidden]) svg');
  A.equal(await q.locator('#webgl canvas').count(),0);
  if(i%10===0)checkpoints.push({cycle:i,...await heap()});
 }
 console.log(variant,'30 cycles (one cycle 2D→3D→2D)',JSON.stringify({before,checkpoints,warnings:warnings.slice(initialWarnings),allWarnings:warnings.length,errors:errs}));
 A.deepEqual(errs,[]);
 await low.close();
}}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
