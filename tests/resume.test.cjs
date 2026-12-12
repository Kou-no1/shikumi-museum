'use strict';

// Pure migration/session checks always run. With S58_BROWSER_PATH, also exercise
// the real application's save lease and navigation in an isolated browser store.
// Run: node tests/resume.test.cjs
// Browser: S58_BROWSER_PATH=/path/to/chromium node tests/resume.test.cjs
const assert=require('node:assert/strict');
const DATA=require('../data.js');
const MODELS=require('../mechanisms.js');
const CORE=require('../core.js');
const SESSION=require('../exhibit-session.js');
const PATHS=require('../discovery-paths.js');
const copy=value=>JSON.parse(JSON.stringify(value));
const checkpoint=(id,state)=>({schemaVersion:1,id,state});
const initialState={step:0,pred:null,part:0,revealed:0,quiz:null,front:40,rear:20,turns:0,pump:0,motion:0,used:false,partView:'map',zoom:1};
const legacy=()=>({schemaVersion:1,grade:'4',last:'ballpoint',unit:'air',done:['stapler'],assembled:['zipper'],settings:{contrast:false,reading:true,detail:false,reduced:false}});
const read=value=>CORE.decode(JSON.stringify(value));
let groups=0;
function test(label,run){run();groups++;console.log('PASS '+label);}
function observed(o){
 const state={...initialState,pred:1,step:2,revealed:o.parts.length-1,part:o.parts.length-1,partView:'zoom',zoom:2,used:true};
 if(o.model==='gear')Object.assign(state,{front:48,rear:12,turns:2.75});
 else if(o.model==='pump')state.pump=2;
 else state.motion=MODELS.models[o.objectId].length-1;
 return state;
}
function legacyUnchanged(actual,expected){
 for(const field of ['schemaVersion','grade','last','unit','done','assembled','settings'])assert.deepEqual(actual[field],expected[field],field+' must survive checkpoint migration');
}

test('All 30 exhibits restore each learning stage, answers and model controls',()=>{
 assert.equal(DATA.objects.length,30);
 for(const o of DATA.objects){
  assert.deepEqual(SESSION.initial(o.objectId),initialState,o.objectId+' initial state');
  const used=observed(o);
  const states=[
   {...initialState},
   {...initialState,pred:0},
   {...initialState,step:1,pred:1,revealed:1,part:1,partView:'exterior',zoom:2},
   {...initialState,step:2,pred:1,revealed:o.parts.length-1,part:0},
   used,
   {...used,step:3,quiz:(o.quiz.correct+1)%o.quiz.a.length},
   {...used,step:4,quiz:o.quiz.correct}
  ];
  for(const state of states){
   const point=SESSION.capture(o.objectId,state);
   assert.deepEqual(point,checkpoint(o.objectId,state),o.objectId+' step '+state.step);
   assert.deepEqual(SESSION.restore(copy(point)),{id:o.objectId,state},o.objectId+' round trip');
  }
 }
 assert.equal(SESSION.initial('unknown-exhibit'),null);
});

test('Backtracking and gear resets retain previous observations without sharing mutable objects',()=>{
 const bicycle=DATA.objects.find(o=>o.objectId==='bicycle');
 const completed={...observed(bicycle),step:4,quiz:bicycle.quiz.correct};
 for(const step of [0,1,2,3])assert.ok(SESSION.capture('bicycle',{...completed,step}),'back to step '+step);
 const reset={...completed,step:2,turns:0,used:false};
 assert.deepEqual(SESSION.restore(checkpoint('bicycle',reset)).state,reset,'gear reset can retain earlier quiz answer');
 assert.ok(SESSION.capture('hand-pump',{...observed(DATA.objects.find(o=>o.objectId==='hand-pump')),pump:0}),'first pump stage still counts as observed');
 assert.ok(SESSION.capture('ballpoint',{...observed(DATA.objects.find(o=>o.objectId==='ballpoint')),motion:0}),'first motion stage still counts as observed');
 const source={...completed},point=SESSION.capture('bicycle',source);
 source.turns=0;
 assert.equal(point.state.turns,2.75,'capture takes an independent snapshot');
 const restored=SESSION.restore(point);restored.state.front=24;
 assert.equal(point.state.front,48,'restore does not mutate saved checkpoint');
 const normalized=SESSION.normalize({...point,derivedScore:100,state:{...point.state,answerLabel:'untrusted'}});
 assert.deepEqual(normalized,point,'only canonical navigation fields are restored');
});

test('Malformed, unreachable and out-of-range exhibit state is rejected',()=>{
 const ballpoint=DATA.objects.find(o=>o.objectId==='ballpoint');
 const good=observed(ballpoint);
 const invalid=[
  ['negative step',{step:-1}],['future step',{step:5}],['fractional step',{step:1.5}],['string step',{step:'2'}],
  ['missing prediction',{pred:null}],['prediction bounds',{pred:ballpoint.choices.length}],['quiz bounds',{quiz:ballpoint.quiz.a.length}],
  ['part beyond revealed',{part:ballpoint.parts.length}],['hidden parts at motion step',{revealed:0,part:0}],
  ['negative reveal',{revealed:-1}],['wrong observation flag',{used:'true'}],['unknown view',{partView:'unknown'}],['wrong zoom',{zoom:3}],
  ['foreign gears',{front:24}],['foreign turns',{turns:1}],['foreign pump',{pump:1}],['motion bounds',{motion:MODELS.models.ballpoint.length}],
  ['unobserved motion',{used:false}],['unobserved quiz stage',{step:3,used:false,motion:0}],
  ['unfinished completion',{step:4,quiz:null}],['wrong completion answer',{step:4,quiz:(ballpoint.quiz.correct+1)%ballpoint.quiz.a.length}]
 ];
 for(const [label,changes] of invalid)assert.equal(SESSION.capture('ballpoint',{...good,...changes}),null,label);
 const missing={...good};delete missing.zoom;
 assert.equal(SESSION.capture('ballpoint',missing),null,'missing field');
 const inherited=Object.create({zoom:1});Object.assign(inherited,missing);
 assert.equal(SESSION.capture('ballpoint',inherited),null,'inherited field is not a stored value');
 for(const value of [null,[],false,{},checkpoint('unknown',good),{schemaVersion:2,id:'ballpoint',state:good},checkpoint('ballpoint',[])])assert.equal(SESSION.restore(value),null,'malformed checkpoint');
 assert.equal(SESSION.capture('ballpoint',{...initialState,partView:'zoom'}),null,'unpredicted exhibit has not reached part controls');
 const gear=observed(DATA.objects.find(o=>o.objectId==='bicycle'));
 for(const changes of [{front:60},{rear:18},{turns:0.1},{turns:Infinity},{turns:NaN},{turns:12.25},{turns:-0.25},{turns:0},{used:false}])assert.equal(SESSION.capture('bicycle',{...gear,...changes}),null,'invalid gear control '+JSON.stringify(changes));
 const pump=observed(DATA.objects.find(o=>o.objectId==='hand-pump'));
 assert.equal(SESSION.capture('hand-pump',{...pump,pump:3}),null,'pump stage bounds');
 const fridge=observed(DATA.objects.find(o=>o.objectId==='refrigerator'));
 assert.equal(fridge.motion,3,'refrigerator has its own four-stage bounds');
 assert.ok(SESSION.capture('refrigerator',fridge));
});

test('Legacy schema v1 records migrate without losing grade, settings, collection or assembly',()=>{
 assert.equal(CORE.key,'manabitane.s58.progress.v1');
 const before=legacy(),text=JSON.stringify(before),after=CORE.decode(text);
 legacyUnchanged(after,before);
 assert.equal(JSON.stringify(before),text,'decode leaves source unchanged');
 assert.equal(after.exhibitResume,null);
 assert.deepEqual(after.discoveryProgress,{schemaVersion:1,records:[]});
 const oldest=legacy();delete oldest.assembled;
 assert.deepEqual(read(oldest).assembled,[],'pre-assembly records remain loadable');
 const fresh=CORE.fresh();assert.equal(fresh.schemaVersion,1);assert.ok(CORE.valid(fresh));
 fresh.discoveryProgress.records.push(PATHS.create(PATHS.list()[0].id));
 assert.deepEqual(CORE.fresh().discoveryProgress.records,[],'fresh collections are independent');
});

test('A broken v1 checkpoint is discarded without erasing completed learning or awarding progress',()=>{
 const prior=legacy();
 for(const point of [checkpoint('ballpoint',{...initialState,step:2}),checkpoint('unknown',initialState),checkpoint('ballpoint',null),[],false,'broken',{}]){
  const source={...prior,exhibitResume:point},loaded=read(source);
  legacyUnchanged(loaded,prior);assert.equal(loaded.exhibitResume,null,'invalid checkpoint falls back to no resume');
 }
 const o=DATA.objects.find(o=>o.objectId==='ballpoint'),state={...observed(o),step:4,quiz:o.quiz.correct};
 const complete=read({...prior,exhibitResume:checkpoint(o.objectId,state)});
 legacyUnchanged(complete,prior);
 assert.deepEqual(complete.exhibitResume,checkpoint(o.objectId,state));
 assert.ok(!complete.done.includes('ballpoint'),'loading a completion screen must not award old achievement');
 complete.exhibitResume.state.motion=0;complete.done.push('ballpoint');
 assert.deepEqual(prior.done,['stapler'],'decoded progress has no source aliases');
});

test('Guided exploration coexists with the exhibit checkpoint and legacy records',()=>{
 const activity=PATHS.list()[0],initial=PATHS.create(activity.id,17);
 const answered=PATHS.transition(initial,'answer',PATHS.view(initial).choices[0].id);
 const observing=PATHS.transition(answered,'next');
 const watched=PATHS.transition(observing,'observe',1);
 const records=[watched,...PATHS.list().slice(1).map((a,i)=>PATHS.create(a.id,i))];
 const prior=legacy(),point=checkpoint('ballpoint',{...initialState,pred:1,step:1,revealed:1,part:1});
 const source={...prior,exhibitResume:point,discoveryProgress:{schemaVersion:1,records}};
 const loaded=read(source);
 legacyUnchanged(loaded,prior);
 assert.deepEqual(loaded.exhibitResume,point);
 assert.deepEqual(loaded.discoveryProgress,source.discoveryProgress,'five latest independent activity states survive');
 const spoofed=copy(source);spoofed.discoveryProgress.records[0].correct=true;spoofed.discoveryProgress.records[0].abilityLevel='master';
 const safe=read(spoofed);
 assert.ok(!Object.hasOwn(safe.discoveryProgress.records[0],'correct')&&!Object.hasOwn(safe.discoveryProgress.records[0],'abilityLevel'),'derived scores are not trusted');
 loaded.discoveryProgress.records[0].observation.seen.push(0);
 assert.deepEqual(source.discoveryProgress.records[0].observation.seen,[1],'nested observation state is copied');
 for(const discoveryProgress of [null,{schemaVersion:2,records:[]},{schemaVersion:1,records:[records[0],records[0]]},{schemaVersion:1,records:[...records,records[0]]},{schemaVersion:1,records:[{...records[0],activityId:'unknown'}]}]){
  assert.throws(()=>read({...prior,discoveryProgress}),'unsupported exploration record must reach save protection');
 }
});

test('Future schemas and unknown saved fields fail closed for the existing storage guard',()=>{
 const source=legacy();
 const future=[
  {...source,schemaVersion:2},
  {...source,futureLearningHistory:{keep:'this raw data'}},
  {...source,settings:{...source.settings,futureSupport:true}},
  {...source,exhibitResume:{schemaVersion:2,id:'ballpoint',state:initialState}},
  {...source,discoveryProgress:{schemaVersion:2,records:[]}}
 ];
 for(const value of future){
  const original=JSON.stringify(value);
  assert.equal(CORE.valid(value),false,'future record fails validation');
  assert.throws(()=>CORE.decode(original),/対応する記録形式/);
  assert.equal(JSON.stringify(value),original,'failed decode cannot mutate recovery data');
 }
 for(const patch of [{done:['ballpoint','ballpoint']},{assembled:['foreign-id']},{last:'foreign-id'},{grade:'99'}])assert.throws(()=>read({...source,...patch}),'original validation still protects known fields');
});

async function browserChecks(){
 const fs=require('node:fs'),fsp=require('node:fs/promises'),http=require('node:http'),path=require('node:path');
 const {chromium}=require('playwright');
 const root=path.resolve(__dirname,'..');
 const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
 const server=http.createServer(async(req,res)=>{
  let file;try{const url=new URL(req.url,'http://localhost');if(url.pathname==='/favicon.ico'){res.writeHead(204).end();return;}file=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));}catch{res.writeHead(400).end();return;}
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  try{const info=await fsp.stat(file);if(!info.isFile()){res.writeHead(404).end();return;}res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);}catch{res.writeHead(404).end();}
 });
 let browser;
 const errors=[];
 try{
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  const origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({executablePath:process.env.S58_BROWSER_PATH,headless:true});
  const context=await browser.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce',serviceWorkers:'block'});
  const seed=legacy();
  await context.addInitScript(({key,save})=>{if(location.protocol==='http:'&&localStorage.getItem(key)===null)localStorage.setItem(key,JSON.stringify(save));},{key:CORE.key,save:seed});
  const page=await context.newPage();page.setDefaultTimeout(10000);
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
  const click=action=>page.locator('[data-action="'+action+'"]').first().click();
  const raw=()=>page.evaluate(key=>localStorage.getItem(key),CORE.key);
  await page.goto(origin,{waitUntil:'networkidle'});
  await page.locator('#exhibit-results [data-action="open:ballpoint"]').click();
  await click('pred:0');await click('step:1');await click('reveal');
  const saved=JSON.parse(await raw());
  assert.equal(saved.exhibitResume.id,'ballpoint');
  assert.equal(saved.exhibitResume.state.step,1);assert.equal(saved.exhibitResume.state.revealed,1);assert.equal(saved.exhibitResume.state.part,1);assert.equal(saved.exhibitResume.state.pred,0);
  legacyUnchanged(saved,seed);
  await page.reload({waitUntil:'networkidle'});
  assert.equal(await page.locator('body').getAttribute('data-view'),'exhibit','reload restores the current URL');
  assert.equal(await page.locator('[data-action="part:1"]').first().getAttribute('aria-pressed'),'true','selected part survives URL reload');
  await click('home');await click('exhibit-resume');
  assert.equal(await page.locator('[data-action="part:1"]').first().getAttribute('aria-pressed'),'true','resume opens the actual observation step');
  assert.deepEqual(JSON.parse(await raw()).exhibitResume,saved.exhibitResume,'resume does not reset prediction or reveal progress');
  legacyUnchanged(JSON.parse(await raw()),seed);
  groups++;console.log('PASS Browser reload and explicit resume restore the actual checkpoint');

  for(const [prefix,query,reviewView] of [['daily','くらし ミッション','gallery'],['light','ひかり ミッション','optics-lab']]){
   await page.locator('#search-nav').click();
   await page.locator('#quick-search').fill(query);await click('quick-kind:lab');
   const resultIndex=await page.evaluate(action=>QUICKSEARCH.index.findIndex(entry=>entry.action===action),prefix+'-mission-open');
   assert.ok(resultIndex>=0,prefix+' mission has a search entry');
   const resultAction='quick-go:'+resultIndex;
   await page.locator('#quick-results [data-action="'+resultAction+'"]').click();
   assert.equal(await page.locator('body').getAttribute('data-view'),prefix+'-mission');
   const prediction=await page.locator('[data-action^="'+prefix+'-mission-pred:"]').first().getAttribute('data-action');
   await click(prediction);await click(prefix+'-mission-review');
   assert.equal(await page.locator('body').getAttribute('data-view'),reviewView);
   assert.ok(await page.locator('[data-action="'+prefix+'-mission-return"]').isVisible(),'standalone '+prefix+' mission has a return control');
   await click(prefix+'-mission-return');
   assert.equal(await page.locator('body').getAttribute('data-view'),prefix+'-mission');
   assert.equal(await page.locator('[data-action="'+prediction+'"]').getAttribute('aria-pressed'),'true','mission prediction survives its observation detour');
   await click('quick-back');
   assert.equal(await page.locator('#quick-search').inputValue(),query);
   assert.equal(await page.locator('[data-action="quick-kind:lab"]').getAttribute('aria-pressed'),'true');
   assert.equal(await page.evaluate(()=>document.activeElement?.dataset.action),resultAction,'search returns focus to the selected mission');
   assert.deepEqual(JSON.parse(await raw()).exhibitResume,saved.exhibitResume,'a mission does not replace the exhibit checkpoint');
   groups++;console.log('PASS Browser search → '+prefix+' mission → observation → mission → search preserves state');
  }
  await click('exhibit-resume');
  const other=await context.newPage();await other.goto(origin,{waitUntil:'networkidle'});
  const changed=JSON.parse(await raw());changed.done.push('motor');
  const changedRaw=JSON.stringify(changed);
  await other.evaluate(({key,text})=>localStorage.setItem(key,text),{key:CORE.key,text:changedRaw});
  await click('reveal');
  assert.equal(await raw(),changedRaw,'another tab update must not be overwritten by checkpoint capture');
  groups++;console.log('PASS Browser conflict protection preserves another tab’s new learning record');
  await context.close();

  const protectedContext=await browser.newContext({reducedMotion:'reduce',serviceWorkers:'block'});
  const future=JSON.stringify({...legacy(),futureLearningHistory:{preserve:'unknown schema extension'}});
  await protectedContext.addInitScript(({key,text})=>{if(location.protocol==='http:'&&localStorage.getItem(key)===null)localStorage.setItem(key,text);},{key:CORE.key,text:future});
  const protectedPage=await protectedContext.newPage();
  protectedPage.on('pageerror',error=>errors.push(error.message));
  protectedPage.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
  await protectedPage.goto(origin,{waitUntil:'networkidle'});
  await protectedPage.locator('#exhibit-results [data-action="open:ballpoint"]').click();
  await protectedPage.locator('[data-action="pred:0"]').click();
  assert.equal(await protectedPage.evaluate(key=>localStorage.getItem(key),CORE.key),future,'unsupported data remains available for backup');
  groups++;console.log('PASS Browser unknown future data remains intact after new interactions');
  assert.deepEqual(errors,[],'browser script and console errors');
  await protectedContext.close();
 }finally{
  if(browser)await browser.close();
  if(server.listening)await new Promise(resolve=>server.close(resolve));
 }
}

(async()=>{
 if(process.env.S58_BROWSER_PATH)await browserChecks();
 else console.log('SKIP browser integration (set S58_BROWSER_PATH to run it)');
 console.log(groups+' resume and storage groups passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
