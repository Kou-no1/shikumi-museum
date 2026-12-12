'use strict';
const assert=require('node:assert/strict');
const PATHS=require('../discovery-paths.js');
const CORE=require('../core.js');
let checks=0,journeys=0;
const ck=(v,message)=>{checks++;assert.ok(v,message);};
const eq=(a,b,message)=>{checks++;assert.deepEqual(a,b,message);};
const bad=(f,message)=>{checks++;assert.throws(f,undefined,message);};
const ids=PATHS.list().map(a=>a.id);
const mod=(x,n)=>(x%n+n)%n;
// Independent geometry oracle: a 90-degree screen-space rotation maps (x,y) to (-y,x).
// This checks coordinates, rather than copying the production index-addition formula.
const directions=[[0,-1],[1,0],[0,1],[-1,0]];
function turnOracle(seed,transfer){
 let [x,y]=directions[seed%4],clockwise=Math.floor((seed%8)/4)===0;
 for(let i=0;i<(transfer?2:1);i++)[x,y]=clockwise?[-y,x]:[y,-x];
 return String(directions.findIndex(p=>p[0]===x&&p[1]===y));
}
// Explicit placement fixtures for the six non-degenerate perspective tasks.
// The oracle projects the positions onto the observer's horizontal axis independently.
const placements=[[[0,0],[0,1],[2,1]],[[1,0],[1,1],[1,2]],[[0,0],[1,0],[2,0]],[[0,1],[1,2],[2,2]],[[0,0],[1,1],[1,2]],[[0,0],[2,0],[1,1]]];
function viewOracle(seed,transfer){const positions=placements[seed%6];const occupied=new Set(positions.map(p=>p[transfer?1:0]));return String([...occupied].reduce((total,n)=>total+2**n,0));}
function oracle(id,seed,phase){
 if(phase==='reason')return {'s58-path-section':'hole','s58-path-zipper':'guide','s58-path-chain':'link','s58-path-turn':'around','s58-path-view':'overlap'}[id];
 const transfer=phase==='transfer';
 if(id==='s58-path-section')return transfer?'bars':'ring';
 if(id==='s58-path-zipper'||id==='s58-path-chain')return 'missing';
 return id==='s58-path-turn'?turnOracle(seed,transfer):viewOracle(seed,transfer);
}
function advance(s,cmd,arg){const before=JSON.stringify(s),n=PATHS.transition(s,cmd,arg);eq(JSON.stringify(s),before,'transition keeps input intact');return n;}
function answer(s,choice){return advance(s,'answer',choice);}
function complete(id,seed,{hint=false,spoken=false,firstWrong=false}={}){
 let s=PATHS.create(id,seed),v=PATHS.view(s);
 const right=oracle(id,seed,'predict');
 ck(v.choices.some(c=>c.id===right),'oracle prediction exists');
 eq(new Set(v.choices.map(c=>c.id)).size,v.choices.length,'unique prediction choices');
 ck(v.choices.every(c=>typeof c.id==='string'&&typeof c.label==='string'),'display labels are canonical strings');
 ck(v.figure.startsWith('<svg'),'prediction uses the existing figure');
 eq(PATHS.transition(s,'next').phase,'predict','prediction is not skipped');
 if(hint)s=advance(s,'hint');
 if(firstWrong){const wrong=v.choices.find(c=>c.id!==right).id;s=answer(s,wrong);ck(PATHS.result(s).prediction.correct===false,'wrong prediction is recorded as a response');}
 s=answer(s,right);const attempts=s.prediction.attempts;
 s=answer(s,right);eq(s.prediction.attempts,attempts,'repeated click does not create a second attempt');
 eq(PATHS.result(s).prediction.firstCorrect,!firstWrong,'first prediction is preserved');
 eq(PATHS.view(s).explanation,'','prediction does not reveal the explanation before observation');
 ck(PATHS.view(s).speech.includes('うごかして たしかめよう。'),'read-aloud follows the neutral prediction feedback');
 s=advance(s,'next');eq(s.phase,'observe','learner chooses observation');
 eq(PATHS.transition(s,'next').phase,'observe','observation has to be opened');
 v=PATHS.view(s);eq(v.observationControls.map(c=>c.step),[0,1],'two visible observation controls');
 s=advance(s,'observe',1);v=PATHS.view(s);
 ck(v.figure.startsWith('<svg')&&v.observationText.length>0,'observation and explanation share the model');
 s=advance(s,'next');eq(s.phase,'reason','reason follows observation');
 const reasonView=PATHS.view(s);
 eq(reasonView.question,PATHS.worksheet(s).reason.question,'screen, read-aloud and paper use the same reason prompt');
 ck(reasonView.speech.includes(reasonView.question),'reason prompt is spoken');
 if(['s58-path-zipper','s58-path-chain'].includes(id))ck(reasonView.question.includes('ひつようなのは'),'parts questions explicitly ask why the part is needed, not why the absent part works');
 if(spoken){s=advance(s,'speak');ck(PATHS.result(s).reason.correct===null,'oral report is not auto-graded');}
 else{s=answer(s,oracle(id,seed,'reason'));ck(PATHS.view(s).feedback.correct,'independent reason fixture');}
 s=advance(s,'next');eq(s.phase,'transfer','different situation follows reason');
 v=PATHS.view(s);const transferred=oracle(id,seed,'transfer');
 ck(v.choices.some(c=>c.id===transferred),'oracle transfer exists');
 s=answer(s,transferred);ck(PATHS.result(s).transfer.correct,'independent transfer oracle');
 s=advance(s,'next');eq(s.phase,'reflect','reflection is not inferred from score');
 eq(PATHS.transition(s,'next').phase,'reflect','reflection choice is deliberate');
 s=advance(s,'reflect','explain');s=advance(s,'next');
 const r=PATHS.result(s);ck(r.completed&&r.observed,'completed path includes observation');
 eq(r.independent,spoken?null:!hint&&!firstWrong,'support, first answer and self report remain separate');
 eq(PATHS.decode(JSON.stringify(s)),s,'JSON resume preserves real interaction data');
 eq(PATHS.result(PATHS.decode({...s,correct:'invented',score:100,result:{independent:true}})),r,'stored derived scores cannot change results');
 ck(PATHS.view(s).paper.steps.length===3,'complete path has concrete paper and real-world steps');
 const sheet=PATHS.worksheet(s);
 eq(sheet.base.correctId,oracle(id,seed,'predict'),'paper prediction uses the same independently checked answer');
 eq(sheet.transfer.correctId,oracle(id,seed,'transfer'),'paper transfer uses the same independently checked answer');
 eq(sheet.reason.correctId,oracle(id,seed,'reason'),'paper reason uses the same rule');
 eq(sheet.base.figure,PATHS.view(PATHS.create(id,seed)).figure,'learner paper uses an unanswered figure');
 ck(sheet.base.answerFigure.startsWith('<svg')&&sheet.transfer.answerFigure.startsWith('<svg'),'guide figures are separately available');
 return s;
}
eq(ids.length,5,'only five focused activities');
eq(new Set(ids).size,5,'stable distinct activity IDs');
// Answer feedback may identify the expected choice only after prediction.
{
 let s=PATHS.create('s58-path-chain');
 s=PATHS.transition(s,'answer',PATHS.view(s).choices.find(c=>c.id!=='missing').id);
 ck(!PATHS.view(s).speech.includes('模型では「'),'prediction keeps the answer for the observation');
 s=PATHS.transition(s,'next');s=PATHS.transition(s,'observe',1);
 const v=PATHS.view(s);
 ck(v.speech.includes('模型では「'+v.feedback.expected+'」。'),'read-aloud names the same expected answer as visible wrong-answer feedback');
}
for(const a of PATHS.list()){
 ck(a.abilityStatus.startsWith('provisional-r10'),'ability IDs stay provisional');
 ck(a.sourceStatus==='existing-model-not-reverified','source verification is not invented');
 ck(a.primary_id&&Array.isArray(a.secondary_ids),'one primary ID and separate related IDs');
 ck(a.timeLimit===null,'no practice timer');
 ck(a.related.every(l=>l.url===null&&l.status==='link-unverified'),'unverified external links are not invented');
 ck(a.paper.materials.length>0&&a.paper.safety,'home task includes preparation and relevant scope');
}
// Each seeded model is checked for 1,000 cases against independent expected relationships.
for(let seed=0;seed<1000;seed++)for(const id of ids){complete(id,seed);journeys++;}
for(const id of ids){
 complete(id,2147483647);complete(id,7,{hint:true});complete(id,11,{spoken:true});complete(id,5,{firstWrong:true});
 let s=PATHS.create(id,0),v=PATHS.view(s),wrong=v.choices.find(c=>c.id!==oracle(id,0,'predict')).id;
 s=answer(s,wrong);s=advance(s,'next');eq(s.phase,'observe','wrong predictions do not block exploration');
 s=advance(s,'observe',1);s=advance(s,'next');s=answer(s,PATHS.view(s).choices.find(c=>c.id!==oracle(id,0,'reason')).id);s=advance(s,'next');
 eq(s.phase,'transfer','wrong reasons do not block another situation');
 s=answer(s,PATHS.view(s).choices.find(c=>c.id!==oracle(id,0,'transfer')).id);s=advance(s,'next');s=advance(s,'reflect','with-help');s=advance(s,'next');
 ck(PATHS.result(s).completed&&!PATHS.result(s).independent,'help request can complete the experience without a false mastery claim');
 const r=PATHS.result(s);s=advance(s,'back');eq(s.phase,'reflect','can return from completion');eq(PATHS.result(s).prediction,r.prediction,'return keeps first observations');
 const initial=PATHS.create(id,0);
 bad(()=>PATHS.decode({...initial,phase:'complete',reflection:'explain'}),'cannot forge completion');
 bad(()=>PATHS.decode({...initial,prediction:{first:'unknown',answer:'unknown',attempts:1}}),'unknown answer is rejected');
 bad(()=>PATHS.decode({...initial,observation:{step:1,seen:[]}}),'unseen observation is rejected');
 bad(()=>PATHS.decode({...initial,observation:{step:1,seen:[1,1]}}),'duplicate observation is rejected');
 bad(()=>PATHS.decode({...initial,hints:{predict:false}}),'support fields are checked');
 bad(()=>PATHS.decode({...initial,reason:{first:null,answer:null,attempts:0,spoken:'yes'}}),'speech self report is boolean');
 bad(()=>PATHS.transition(initial,'observe',1),'cannot observe by skipping the prediction');
 bad(()=>PATHS.transition(initial,'answer','__proto__'),'prototype-like answer is not a choice');
 bad(()=>PATHS.transition(initial,'speak'),'spoken report belongs to reason');
 bad(()=>PATHS.transition(initial,'reflect','explain'),'reflection cannot be prefilled');
 bad(()=>PATHS.transition(initial,'not-a-command'),'unknown commands fail');
 const tampered={...initial,prediction:{first:v.choices[0].id,answer:v.choices[1].id,attempts:1}};
 bad(()=>PATHS.decode(tampered),'a first attempt cannot have two different answers');
}
let repeated=PATHS.create(ids[0],0);const repeatChoices=PATHS.view(repeated).choices.slice(0,2).map(c=>c.id);
for(let i=0;i<75;i++)repeated=PATHS.transition(repeated,'answer',repeatChoices[i%2]);
eq(repeated.prediction.attempts,50,'bounded count saturates without blocking practice');
ck(PATHS.result(repeated).prediction.attemptsCapped,'a saturated count is not reported as an exact count');
for(const seed of [-1,1.2,NaN,Infinity,2147483648,'0'])bad(()=>PATHS.create(ids[0],seed),'invalid seed');
bad(()=>PATHS.create('other-activity',0),'unknown activity');
for(const x of [null,[],{},false,{schemaVersion:2}])bad(()=>PATHS.decode(x),'invalid record');
bad(()=>PATHS.decode(' '.repeat(12001)),'state text size limit');
bad(()=>PATHS.decodeCollection(' '.repeat(64001)),'collection text size limit');
eq(PATHS.decodeCollection(undefined),{schemaVersion:1,records:[]},'legacy absence becomes empty');
const records=ids.map(id=>PATHS.create(id,0));
eq(PATHS.decodeCollection({schemaVersion:1,records}).records,records,'all five latest states round trip');
bad(()=>PATHS.decodeCollection({schemaVersion:1,records:[records[0],records[0]]}),'duplicate activity records rejected');
bad(()=>PATHS.decodeCollection({schemaVersion:1,records:[...records,records[0]]}),'more than five records rejected');
bad(()=>PATHS.decodeCollection({schemaVersion:2,records:[]}),'future collection version protected');
bad(()=>PATHS.decodeCollection(null),'null collection is not legacy absence');
eq(CORE.key,'manabitane.s58.progress.v1','existing save key unchanged');
const old={schemaVersion:1,grade:'1',last:'zipper',unit:'intro',done:['zipper'],assembled:[],settings:{contrast:false,reading:true,detail:false,reduced:false}};
const oldBefore=JSON.stringify(old);for(const id of ids)complete(id,12);eq(JSON.stringify(old),oldBefore,'guided activity cannot mutate an existing save');
const loaded=CORE.decode(oldBefore);eq(loaded.done,['zipper'],'old collection is not promoted');eq(loaded.assembled,[],'old assembly is not promoted');
console.log(`discovery paths: ${journeys} generated journeys (5 activities × 1,000 seeds), ${checks} checks passed; fixed/invalid/legacy cases also verified`);
