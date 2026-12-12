'use strict';
const assert=require('node:assert/strict');
const N=require('../navigation.js');
const D=require('../data.js');
const P=require('../discovery-paths.js');
const F=require('../fluid-lab.js');
const W=require('../water-lab.js');
const O=require('../instrument-lab.js').combined;
const B=require('../compare.js');
const G=require('../gallery.js');
const routes=N.entries();
assert.equal(new Set(routes).size,routes.length,'stable entrances must be unique');
for(const action of routes){assert.ok(N.accepts(action));assert.equal(N.parse(N.hash(action)),action);}
for(const o of D.objects)for(const prefix of ['open','gallery','assembly','discover','workbook'])assert.ok(routes.includes(prefix+':'+o.objectId));
for(const a of P.list())assert.ok(routes.includes('path-open:'+a.id));
for(const o of D.objects)for(const p of o.parts)assert.ok(routes.includes('part-view:'+o.objectId+'~'+p.partId));
for(const bad of ['#/part-view/ballpoint~unknown','#/part-view/ballpoint~ball~tip','#/part-view/ballpoint~slider','#/part-view/ballpoint/ball','#/part-view/ballpoint%7Eball'])assert.equal(N.parse(bad),null);
for(const value of ['',null,undefined,{},'#main','#/','#/reset','#/import','#/backup','#/toggle/contrast','#/path-restart','#/open/unknown','#/path-open/nope','#/open/ballpoint/extra','#/open%3Aballpoint','#/open/%62allpoint','#/open/../ballpoint','#/open/%','#/open/%00ballpoint','#/https://example.com','#/javascript:alert(1)','#/open/'+ 'x'.repeat(300)])assert.equal(N.parse(value),null,JSON.stringify(value));
for(const value of ['reset','import','backup','path-restart','toggle:contrast','https://example.com','open:nope']){assert.equal(N.accepts(value),false);assert.equal(N.hash(value),null);}
assert.equal(N.labs['journey-device'],'journey-device','device entrance must work outside the journey screen');

// History restores the learner's choices, including incorrect predictions. These
// checks cover the serializable input contract, not the existing science models.
const checkedLabs=new Set();
function preserves(route,state){
 checkedLabs.add(route);
 const input=Object.freeze({...state,untrustedDerivedResult:{correct:true}});
 const actual=N.labState(route,input);
 assert.deepEqual(actual,state,route+' preserves exactly the supported state');
 assert.notEqual(actual,input,route+' returns a separate snapshot');
 const field=Object.keys(state)[0],before=input[field];
 actual[field]='changed after restore';
 assert.equal(input[field],before,route+' restores without aliasing its source');
 assert.equal(Object.hasOwn(actual,'untrustedDerivedResult'),false,route+' excludes derived or unknown fields');
}
function rejects(route,state,patch,label){
 assert.equal(N.labState(route,{...state,...patch}),null,route+' rejects '+label);
}
function requiredFields(route,state){
 for(const field of Object.keys(state)){
  const missing={...state};delete missing[field];
  assert.equal(N.labState(route,missing),null,route+' requires '+field);
 }
}

for(const mode of ['air','hydro']){
 const route='fluid-open:'+mode,values=mode==='air'?F.volumes:F.areas;
 const initial={a:values[0],b:F.forces[0],pred:null,k:0,result:false};
 preserves(route,initial);requiredFields(route,initial);
 for(const a of values)for(const b of F.forces){
  preserves(route,{a,b,pred:null,k:0,result:false});
  for(const pred of ['less','same','more']){
   preserves(route,{a,b,pred,k:1,result:false});
   preserves(route,{a,b,pred,k:F.steps,result:false});
   preserves(route,{a,b,pred,k:F.steps,result:true});
  }
 }
 for(const a of [-1,0,1.5,Number.NaN,Infinity,String(values[0]),null])if(!values.includes(a))rejects(route,initial,{a},'unsupported condition '+String(a));
 for(const b of [0,7,Infinity,String(F.forces[0]),null])rejects(route,initial,{b},'unsupported force '+String(b));
 for(const k of [-1,F.steps+1,0.5,'0',Infinity,Number.NaN])rejects(route,initial,{k},'step boundary/type '+String(k));
 rejects(route,initial,{k:1},'motion before prediction');
 rejects(route,initial,{pred:'more',k:F.steps-1,result:true},'result before final step');
 rejects(route,initial,{k:F.steps,result:true},'result without prediction');
 rejects(route,initial,{pred:'unknown'},'unknown prediction');
 rejects(route,initial,{result:1},'non-boolean result');
}

for(const mode of ['pressure','buoy','pump','spray']){
 const route='water-open:'+mode;
 const values=mode==='pressure'?W.depths:mode==='buoy'?W.densities:[0,1,2,3];
 const choices=mode==='pressure'?W.shapes:mode==='buoy'?W.volumes:[0];
 const initial={a:values[0],b:choices[0],pred:null,reveal:false};
 preserves(route,initial);requiredFields(route,initial);
 for(const a of values)for(const b of choices){
  preserves(route,{a,b,pred:null,reveal:false});
  for(const [pred] of W.options[mode])for(const reveal of [false,true])preserves(route,{a,b,pred,reveal});
 }
 for(const a of [-1,4,0.25,Number.NaN,Infinity,String(values[0]),null])if(!values.includes(a))rejects(route,initial,{a},'unsupported condition '+String(a));
 for(const b of ['unsupported',999,null])rejects(route,initial,{b},'unsupported second condition '+String(b));
 rejects(route,initial,{pred:'unknown'},'unknown prediction');
 rejects(route,initial,{pred:0},'numeric prediction');
 rejects(route,initial,{reveal:true},'result without prediction');
 rejects(route,initial,{reveal:'true'},'non-boolean reveal');
}

assert.equal(Object.keys(O.meta).length,6,'all six combined optics modes are covered');
for(const [mode,meta] of Object.entries(O.meta)){
 const route='optics-open:'+mode,choices=meta.choices||[null];
 const initial={a:meta.initial,b:meta.initialB??null,pred:null,reveal:false};
 preserves(route,initial);requiredFields(route,initial);
 for(const a of meta.values)for(const b of choices){
  preserves(route,{a,b,pred:null,reveal:false});
  for(const [pred] of O.options[mode])for(const reveal of [false,true])preserves(route,{a,b,pred,reveal});
 }
 for(const a of [-1,0.25,Number.NaN,Infinity,String(meta.initial),null])if(!meta.values.includes(a))rejects(route,initial,{a},'unsupported condition '+String(a));
 for(const b of ['unsupported',0,999,undefined])rejects(route,initial,{b},'unsupported second condition '+String(b));
 if(meta.choices){rejects(route,initial,{b:null},'missing medium or eyepiece');}
 rejects(route,initial,{pred:'unknown'},'unknown prediction');
 rejects(route,initial,{pred:false},'non-string prediction');
 rejects(route,initial,{reveal:true},'result without prediction');
 rejects(route,initial,{reveal:1},'non-boolean reveal');
}
rejects('optics-open:microscope',{a:4,b:'10',pred:null,reveal:false},{b:10},'numeric eyepiece instead of its stable string option');
rejects('optics-open:telescope',{a:600,b:'10',pred:null,reveal:false},{b:10},'numeric eyepiece instead of its stable string option');

for(const pair of B.pairs){
 const route='compare:'+pair.id;
 const maxLeft=G.stages(D.objects.find(o=>o.objectId===pair.left)).length-1;
 const maxRight=G.stages(D.objects.find(o=>o.objectId===pair.right)).length-1;
 const initial={id:pair.id,left:0,right:0,answer:null};
 preserves(route,initial);requiredFields(route,initial);
 for(const left of [0,maxLeft])for(const right of [0,maxRight]){
  preserves(route,{id:pair.id,left,right,answer:null});
  for(let answer=0;answer<pair.choices.length;answer++)preserves(route,{id:pair.id,left,right,answer});
 }
 for(const left of [-1,maxLeft+1,0.5,'0',Infinity,Number.NaN])rejects(route,initial,{left},'left stage boundary/type '+String(left));
 for(const right of [-1,maxRight+1,0.5,'0',Infinity,Number.NaN])rejects(route,initial,{right},'right stage boundary/type '+String(right));
 for(const answer of [-1,pair.choices.length,0.5,'0',false,Number.NaN])rejects(route,initial,{answer},'answer boundary/type '+String(answer));
 rejects(route,initial,{id:'unknown'},'a different comparison ID');
}
// Refrigerator has four stages; a global three-stage bound would lose its last view.
preserves('compare:energy',{id:'energy',left:2,right:3,answer:1});
rejects('compare:energy',{id:'energy',left:2,right:3,answer:1},{left:3},'right-side stage bound leaking to the left');

const validPressure={a:2,b:'wide',pred:'more',reveal:true};
for(const value of [null,undefined,false,0,'state',[],new Date()])assert.equal(N.labState('water-open:pressure',value),null,'malformed snapshot '+String(value));
for(const route of [null,undefined,{},'water-open:unknown','optics-open:unknown','compare:unknown','fluid-open:unknown','home','settings','open:ballpoint','path-open:'+P.list()[0].id])assert.equal(N.labState(route,validPressure),null,'unsupported snapshot route '+String(route));
assert.equal(checkedLabs.size,2+4+6+B.pairs.length,'every supported lab and comparison receives copy/validity coverage');
console.log(`Navigation: ${routes.length} registered entrances round-trip; destructive/unknown/malformed routes rejected; ${checkedLabs.size} lab snapshot routes passed boundary, invariants and copy checks.`);
