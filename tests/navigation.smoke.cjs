'use strict';

// Real browser regression coverage for history snapshots and every registered URL.
// Run: S58_BROWSER_PATH=/path/to/chromium node tests/navigation.smoke.cjs
// Uses a temporary HTTP server and an isolated browser store; no user data is read.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const fsp=require('node:fs/promises');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require('playwright');
const CORE=require('../core.js');
const NAV=require('../navigation.js');

const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const server=http.createServer(async(req,res)=>{
 let file;
 try{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname==='/favicon.ico'){res.writeHead(204).end();return;}
  file=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
 }catch{res.writeHead(400).end();return;}
 if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
 try{
  const info=await fsp.stat(file);
  if(!info.isFile()){res.writeHead(404).end();return;}
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Content-Length':info.size});
  fs.createReadStream(file).pipe(res);
 }catch{res.writeHead(404).end();}
});

const directViews={
 home:'home',settings:'settings',collection:'collection','path-hub':'path-hub','assembly-hub':'assembly-hub',
 'section-lab':'section-lab','part-lab':'part-lab','motion-lab':'motion-lab','transfer-lab':'transfer-lab',
 'ratio-lab':'ratio-lab','invention-lab':'invention-lab','force-lab':'force-lab','compound-lab':'compound-lab',
 'energy-open':'energy-lab','induction-open':'induction-lab','ac-open':'ac-lab','tf-open':'tf-lab',
 'rect-open':'rect-lab','reg-open':'reg-lab','light-mission-open':'light-mission','daily-mission-open':'daily-mission',
 'journey-open':'journey','journey-device':'journey-device'
};
const prefixViews={open:'exhibit',gallery:'gallery','part-view':'gallery',assembly:'assembly',discover:'discovery','part-quiz':'part-quiz',unit:'unit',
 'theme-open':'theme-course',research:'research',workbook:'workbook','path-open':'learning-path',compare:'compare',
 'fluid-open':'fluid-lab','water-open':'water-lab','optics-open':'optics-lab'};
const expectedView=route=>directViews[route]||prefixViews[route.split(':')[0]];
const failures=[];
let browser,page,origin,documentNumber=0,activeRoute='startup',groups=0;
const click=action=>page.locator('[data-action="'+action+'"]').first().click();
const pressed=async action=>assert.equal(await page.locator('[data-action="'+action+'"]').first().getAttribute('aria-pressed'),'true',action+' selection');
const waitView=view=>page.waitForFunction(expected=>document.body.dataset.view===expected,view);
const readLab=()=>page.evaluate(()=>history.state?.lab);
const readSave=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),CORE.key);
const step=async(label,run)=>{await run();groups++;console.log('PASS '+label);};
async function direct(route){
 activeRoute=route;
 // A distinct query forces startup, rather than accidentally reusing a same-document hash change.
 await page.goto(origin+'/?navigation-case='+(++documentNumber)+NAV.hash(route),{waitUntil:'domcontentloaded'});
 await waitView(expectedView(route));
 assert.equal(await page.evaluate(()=>history.state?.route),route,route+' snapshot route');
 assert.equal(new URL(page.url()).hash,NAV.hash(route),route+' canonical URL');
 assert.ok((await page.locator('main').textContent()).trim().length>0,route+' has rendered content');
}
async function backTo(route,view){
 await page.goBack({waitUntil:'domcontentloaded'});
 await page.waitForFunction(({route,view})=>history.state?.route===route&&document.body.dataset.view===view,{route,view});
}
async function paperReturn(prefix,route,expected){
 const result=await page.locator('.fluid-result').textContent();
 assert.ok(result.trim(),'experiment result is visible before leaving');
 assert.deepEqual(await readLab(),expected,'history records conditions and the judged result');
 await click(prefix+'-paper:learner');await waitView(prefix+'-paper');
 await backTo(route,prefix+'-lab');
 assert.deepEqual(await readLab(),expected,'Back restores the same trial');
 assert.equal(await page.locator('.fluid-result').textContent(),result,'Back retains the visible result');
 return result;
}

(async()=>{
 try{
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({executablePath:process.env.S58_BROWSER_PATH||chromium.executablePath(),headless:true});
  const context=await browser.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce',serviceWorkers:'block'});
  const seed=CORE.fresh();seed.grade='4';seed.done=['ballpoint'];seed.assembled=['stapler'];
  await context.addInitScript(({key,save})=>{if(location.protocol==='http:'&&localStorage.getItem(key)===null)localStorage.setItem(key,JSON.stringify(save));},{key:CORE.key,save:seed});
  page=await context.newPage();page.setDefaultTimeout(10000);
  page.on('pageerror',error=>failures.push({route:activeRoute,type:'pageerror',message:error.message}));
  page.on('console',message=>{if(message.type()==='error')failures.push({route:activeRoute,type:'console',message:message.text()});});

  await step('Water pressure conditions, prediction and result survive paper → Back/Forward',async()=>{
   const route='water-open:pressure';await direct(route);
   await click('water-a:2');await click('water-b:wide');await click('water-pred:more');await click('water-check');
   const expected={a:2,b:'wide',pred:'more',reveal:true};
   const result=await paperReturn('water',route,expected);
   await pressed('water-a:2');await pressed('water-b:wide');await pressed('water-pred:more');
   await page.goForward({waitUntil:'domcontentloaded'});await waitView('water-paper');
   await backTo(route,'water-lab');
   assert.deepEqual(await readLab(),expected);
   assert.equal(await page.locator('.fluid-result').textContent(),result);
  });

  for(const mode of ['air','hydro'])await step('Fluid '+mode+' restores changed conditions, completed motion and result',async()=>{
   const route='fluid-open:'+mode,a=mode==='air'?20:4,b=mode==='air'?12:18;
   await direct(route);await click('fluid-a:'+a);
   if(mode==='hydro')await click('fluid-b:'+b);
   await click('fluid-pred:more');
   for(let i=0;i<4;i++)await click('fluid-step');
   await click('fluid-check');
   await paperReturn('fluid',route,{a,b,pred:'more',k:4,result:true});
   await pressed('fluid-a:'+a);if(mode==='hydro')await pressed('fluid-b:'+b);await pressed('fluid-pred:more');
   assert.ok(await page.locator('[data-action="fluid-step"]').isDisabled(),'completed motion remains complete');
  });

  await step('Optics preserves both conditions, prediction and the displayed result',async()=>{
   const route='optics-open:refraction';await direct(route);
   await click('optics-a:60');await click('optics-b:glass-air');await click('optics-pred:tir');await click('optics-check');
   await paperReturn('optics',route,{a:60,b:'glass-air',pred:'tir',reveal:true});
   await pressed('optics-a:60');await pressed('optics-b:glass-air');await pressed('optics-pred:tir');
  });

  await step('Comparison restores left/right stages and the answer after another comparison',async()=>{
   const route='compare:write';await direct(route);
   await click('compare-stage-left:1');await click('compare-stage-right:2');await click('compare-answer:0');
   const expected={id:'write',left:1,right:2,answer:0};
   const result=await page.locator('.compare-insight .answer').textContent();
   assert.deepEqual(await readLab(),expected);
   await click('compare:air');
   assert.equal(await page.evaluate(()=>history.state?.route),'compare:air');
   await backTo(route,'compare');
   assert.deepEqual(await readLab(),expected);
   await pressed('compare:write');await pressed('compare-stage-left:1');await pressed('compare-stage-right:2');await pressed('compare-answer:0');
   assert.equal(await page.locator('.compare-insight .answer').textContent(),result);
  });

  await step('Device stage opens directly, reloads and returns from a related gallery',async()=>{
   await direct('journey-device');
   assert.equal(await page.locator('main h1').textContent(),'電気は何に変わる？');
   await page.reload({waitUntil:'domcontentloaded'});await waitView('journey-device');
   assert.equal(await page.evaluate(()=>history.state?.route),'journey-device');
   await click('gallery:motor');await waitView('gallery');
   await backTo('journey-device','journey-device');
   assert.equal(await page.locator('main h1').textContent(),'電気は何に変わる？');
  });

  await step('Every registered entrance starts at its allowed screen without script errors',async()=>{
   const routes=NAV.entries();
   for(let i=0;i<routes.length;i++){
    assert.ok(expectedView(routes[i]),'test must name the intended screen for '+routes[i]);
    await direct(routes[i]);
    if(routes[i].startsWith('part-view:')){const [id,partId]=routes[i].slice(10).split('~');assert.equal(await page.locator('[data-action="lens-part:'+partId+'"]').first().getAttribute('aria-pressed'),'true');assert.equal(await page.evaluate(()=>history.state.lensPart),partId);}
    assert.deepEqual(failures,[],routes[i]+' browser errors');
    if((i+1)%50===0||i+1===routes.length)console.log('  '+(i+1)+' / '+routes.length+' direct URLs reached their expected screen');
   }
   const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),CORE.key);
   assert.deepEqual(saved.done,seed.done,'URL navigation preserves completed exhibits');
   assert.deepEqual(saved.assembled,seed.assembled,'URL navigation preserves assembly records');
   assert.equal(saved.grade,seed.grade,'URL navigation preserves grade choice');
   assert.deepEqual(saved.settings,seed.settings,'URL navigation preserves accessibility settings');
   assert.deepEqual(saved.partCollection,seed.partCollection,'Opening URLs must not award discoveries');
  });
  await step('Part discovery is earned once; catalog visits and quiz practice do not inflate records',async()=>{
   await direct('gallery:ballpoint');
   const initial=await readSave();
   await click('lens-part:ball');
   let saved=await readSave();
   assert.deepEqual(saved.partCollection.found,['ballpoint:ball']);
   await click('lens-part:ball');
   assert.deepEqual((await readSave()).partCollection,saved.partCollection);
   await click('collection');
   await waitView('collection');
   const card=page.locator('.part-collection-exhibit').filter({has:page.locator('[data-action="collection-part:ballpoint~ball"]')});
   await card.locator('summary').click();
   await click('collection-part:ballpoint~tip');
   await waitView('gallery');
   await pressed('lens-part:tip');
   assert.deepEqual((await readSave()).partCollection,saved.partCollection,'catalog visit is not a discovery');
   await click('lens-part:tip');
   saved=await readSave();
   assert.deepEqual(saved.partCollection.found,['ballpoint:tip','ballpoint:ball']);
   await click('partquiz-focus:tip');
   await waitView('part-quiz');
   assert.equal(await page.evaluate(()=>history.state.partQuiz.first),'tip');
   await click('partquiz-hint');await click('partquiz-answer:ball');
   assert.ok((await page.locator('#partquiz-result').textContent()).includes('働きを確かめよう'));
   const answered=await page.evaluate(()=>history.state.partQuiz);
   assert.equal(answered.answers[0].hint,true);
   assert.equal(answered.answers[0].choice,'ball');
   await page.reload({waitUntil:'domcontentloaded'});await waitView('part-quiz');
   assert.deepEqual(await page.evaluate(()=>history.state.partQuiz),answered);
   const Q=require('../part-quiz.js');
   await click('partquiz-next');
   for(let i=1;i<3;i++){
    const s=await page.evaluate(()=>history.state.partQuiz),q=Q.question(s);
    await click('partquiz-answer:'+q.part.partId);await click('partquiz-next');
   }
   assert.ok((await page.locator('.partquiz-summary').textContent()).includes('2 / 3 問 正解'));
   const finished=await page.evaluate(()=>history.state.partQuiz);
   await click('collection');await waitView('collection');
   await backTo('part-quiz:ballpoint','part-quiz');
   assert.deepEqual(await page.evaluate(()=>history.state.partQuiz),finished);
   assert.deepEqual((await readSave()).partCollection,saved.partCollection,'quiz answers are not discoveries');
   assert.deepEqual((await readSave()).done,initial.done);
   assert.deepEqual((await readSave()).assembled,initial.assembled);
  });

  await step('All four storyboards restore scene and focus without recording a discovery',async()=>{
   const F=require('../exhibit-films.js');
   for(const id of F.ids()){
    const route='gallery:'+id;await direct(route);
    const saved=await readSave();
    const p=F.get(id),q=p.stages[2];
    await click('story-step:2');await pressed('story-step:2');
    assert.equal(await page.locator('#story-stage-title').textContent(),q.name);
    assert.equal(await page.locator('[data-action="story-video"]').count(),0,'unreceived movie cannot be opened');
    await click('story-part:'+q.partId);await pressed('lens-part:'+q.partId);
    assert.deepEqual((await readSave()).partCollection,saved.partCollection);
    await click('partquiz-focus:'+q.partId);await waitView('part-quiz');
    await backTo(route,'gallery');await pressed('story-step:2');await pressed('lens-part:'+q.partId);
    assert.equal(await page.evaluate(()=>history.state.filmStory.index),2);
    assert.deepEqual((await readSave()).partCollection,saved.partCollection);
   }
  });
  assert.deepEqual(failures,[],'browser errors');
  console.log(groups+' navigation browser groups passed; '+NAV.entries().length+' direct entrances; console/page errors 0.');
 }finally{
  if(browser)await browser.close();
  if(server.listening)await new Promise(resolve=>server.close(resolve));
 }
})().catch(error=>{console.error('Navigation failure at '+activeRoute);console.error(error);if(failures.length)console.error(failures);process.exitCode=1;});
