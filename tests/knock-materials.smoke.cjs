'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.txt':'text/plain'};
const server=http.createServer((req,res)=>{try{const u=new URL(req.url,'http://localhost').pathname,p=path.resolve(root,'.'+(u.endsWith('/')?u+'index.html':u));if(!p.startsWith(root+path.sep)||!fs.statSync(p).isFile())throw Error();res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(res);}catch{res.writeHead(404).end();}});
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true,executablePath:process.env.S58_BROWSER_PATH||chromium.executablePath(),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const url=origin+'/lab3d/knock.html',errors=[];
 for(const width of [390,1366]){
  const ctx=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce',viewport:{width,height:width===390?844:768},deviceScaleFactor:1});
  try{
   const page=await ctx.newPage(),requests=[];
   page.on('pageerror',e=>errors.push(String(e)));
   page.on('request',r=>{if(r.url().endsWith('/RoomEnvironment.js'))requests.push(r.url());});
   await page.route('**/RoomEnvironment.js',r=>r.abort());
   await page.goto(url);await page.click('#dimension');await page.waitForSelector('#webgl:not([hidden]) canvas');
   const states=await page.evaluate(()=>{
    const pixels=action=>{
     document.querySelector(action).click();
     const canvas=document.querySelector('#webgl canvas'),gl=canvas.getContext('webgl2');
     const a=new Uint8Array(canvas.width*canvas.height*4);gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,a);
     if(!a.some((v,i)=>i%4===3&&v))throw Error('empty framebuffer');
     return a;
    };
    const normal=pixels('[data-mode=inside]'),selected=pixels('[data-part=spring]'),reset=pixels('[data-mode=inside]');
    let difference=0;for(let i=0;i<normal.length;i+=4)if(Math.max(...[0,1,2,3].map(j=>Math.abs(normal[i+j]-selected[i+j])))>=20)difference++;
    return {difference,resetMatches:normal.every((v,i)=>v===reset[i])};
   });
   A.ok(states.difference>30,JSON.stringify(states));A.ok(states.resetMatches);
   A.equal(await page.getAttribute('#dimension','aria-pressed'),'true');
   A.deepEqual(requests,[]);
   console.log(width+'px: spring selection differs in '+states.difference+' pixels; deselect restores frame; no RoomEnvironment request.');
  }finally{await ctx.close();}
 }
 // If supplied, compare the actual PR #7 engine with this engine on nib.
 const reference=process.env.S58_REFERENCE_DIR;
 if(reference){
  const hashes=[];
  for(const old of [true,false]){
   const ctx=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce',viewport:{width:1366,height:768},deviceScaleFactor:1});
   try{
    const page=await ctx.newPage();
    page.on('pageerror',e=>errors.push(String(e)));
    if(old)await page.route('**/engine.mjs',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.join(reference,'lab3d/engine.mjs'),'utf8')}));
    await page.goto(origin+'/lab3d/nib.html');await page.waitForSelector('#model:not([hidden]) canvas');
    hashes.push(await page.evaluate(async()=>{
     const results=[];
     for(const action of ['#reset','#step','#step','#apart']){
      document.querySelector(action).click();
      const c=document.querySelector('#model canvas'),gl=c.getContext('webgl2'),a=new Uint8Array(c.width*c.height*4);
      gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,a);
      if(!a.some((v,i)=>i%4===3&&v))throw Error('empty nib framebuffer');
      results.push(Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a))));
     }
     return results;
    }));
   }finally{await ctx.close();}
  }
  A.deepEqual(hashes[0],hashes[1]);console.log('Nib: PR #7 and current engine framebuffer identical at four poses.');
 }
 A.deepEqual(errors,[]);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e);process.exitCode=1;});
