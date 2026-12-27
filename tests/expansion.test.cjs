'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),E=require('../expansion-data.js'),D=require('../data.js'),C=require('../cards-data.js'),N=require('../navigation.js'),L=require('../docs/v1.2-exhibit-ledger.json');
const ids=new Set(D.objects.map(o=>o.objectId));A.equal(ids.size,30);A.equal(C.list().length,102);A.equal(N.entries().length,363);
A.equal(L.items.length,20);A.equal(new Set(L.items.map(i=>i.id)).size,20);
L.items.forEach((i,j)=>{A.equal(i.reservedExhibitNo,31+j);A.ok(!ids.has(i.id));A.equal(i.publicEligible,false);A.equal(i.scientificApproval,false);A.equal(i.rightsApproval,false);A.equal(i.approvedExterior,false);A.equal(i.approvedInternalArt,false);A.ok(i.safety&&i.transfer);});
A.equal(E.list().length,20);A.deepEqual(E.list().map(x=>x.id).sort(),L.items.filter(x=>x.status==='prototype-source-referenced').map(x=>x.id).sort());
let journeys=0;
for(const e of E.list()){
 const d=E.get(e.id),l=L.items.find(x=>x.id===e.id);A.equal(d.no,l.reservedExhibitNo);A.deepEqual(d.sources,l.sources.map(({title,url})=>({title,url})));
 for(let condition=0;condition<d.conditions.length;condition++)for(let prediction=0;prediction<d.choices.length;prediction++){
  let s=E.act(E.fresh(e.id),'condition',condition);A.equal(E.act(s,'observe'),null);A.equal(E.act(s,'explain'),null);A.equal(E.view(s).observation,null);A.equal(E.view(s).explanation,null);A.ok(!Object.hasOwn(E.view(s).item,'reason'));
  s=E.act(s,'predict',prediction);A.equal(E.view(s).explanation,null);const old={...s};s=E.act(s,'observe');A.deepEqual(old,{id:e.id,condition,prediction,stage:0});A.ok(E.view(s).observation);A.equal(E.view(s).explanation,null);A.equal(E.act(s,'predict',0),null);
  s=E.act(s,'explain');A.equal(E.view(s).explanation.correct,d.correct);A.equal(E.view(s).explanation.matched,prediction===d.correct);A.equal(E.act(s,'explain'),null);
  const n=E.act(s,'condition',condition);A.deepEqual(n,{id:e.id,condition,prediction:null,stage:0});A.deepEqual(E.act(s,'reset'),E.fresh(e.id));journeys++;
 }
 A.equal(E.act(E.fresh(e.id),'condition',3),null);A.equal(E.act(E.fresh(e.id),'predict','0'),null);A.equal(E.model(e.id,-1),null);
}
for(let i=0;i<3;i++){const h=E.model('hole-punch',i),c=E.model('compass',i),v=E.model('vacuum-flask',i),b=E.model('ball-bearing',i);A.equal(h.forceRatio,h.inputArm/h.outputArm);A.equal(c.diameter,2*c.radius);A.equal(v.solid,true);A.equal(v.gas,i===0);A.equal(v.radiation,i<2);A.equal(b.outerR-b.R,b.r);A.equal(b.R-b.innerR,b.r);A.ok(Math.abs(b.orbit*b.R+b.spin*b.r)<1e-9);A.ok(Math.abs(b.innerAngle*b.innerR-2*b.orbit*b.R)<1e-9);}
for(let i=0;i<3;i++){
 const t=E.model('tape-cutter',i),r=E.model('ruler',i),p=E.model('paper-clip',i),c=E.model('correction-tape',i);
 A.equal(t.limit,t.coefficient*t.normal);A.equal(t.startsSliding,i===0);A.equal(t.startsSliding,t.pull>t.limit);
 A.equal(r.end-r.start,4);A.equal(r.length,4);A.equal(p.force,p.k*p.displacement);A.equal(p.force,i*2);
 A.equal(c.supplyRadius*c.supplyAngle,c.length);A.equal(c.takeRadius*c.takeAngle,c.length);
 A.equal(c.supplyRadius+c.takeRadius,4);
}
for(let i=0;i<3;i++){
 const c=E.model('clock',i),d=E.model('door-knob',i),f=E.model('faucet',i),t=E.model('toilet-tank',i),o=E.model('can-opener',i);
 A.equal(c.inputHz,32768);A.equal(c.outputHz,c.inputHz/(2**c.divisions));A.equal(c.outputHz,[4,2,1][i]);
 A.equal(d.operated,i===1);A.equal(d.retracted,d.operated);A.equal(d.phase,i);
 A.equal(f.overlap,Math.max(0,f.width-f.offset)*f.height);A.equal(f.overlap,i);A.equal(f.pathOpen,i>0);
 A.equal(t.level,i+1);A.equal(t.floatLevel,t.level);A.equal(t.inletOpen,t.level<t.target);A.equal(t.inletOpen,i<2);
 A.ok(Math.abs(o.distance-o.radius*o.angle)<1e-9);A.equal(o.turns,[.25,.5,1][i]);A.equal(o.circumference,2*Math.PI*o.radius);
}
for(let i=0;i<3;i++){
 const e=E.model('elevator',i),s=E.model('escalator',i),r=E.model('rail-crossing',i),t=E.model('traffic-signal',i);
 A.equal(e.difference,Math.abs(e.car-e.counter));A.equal(e.difference,[1,0,1][i]);
 A.equal(s.count,8);A.equal(s.position,i);A.ok(Math.abs(s.angle-2*Math.PI*i/s.count)<1e-9);
 A.equal(r.enterForbidden,i!==2);A.ok(r.description.includes(i!==2?'中に入らない':'安全とは判断せず'));A.ok(!Object.hasOwn(r,'timing'));
 A.equal(t.mayStart,i===0);if(i===1)A.ok(t.description.includes('新たに横断を始めない'));
}
for(let i=0;i<3;i++){
 const s=E.model('sewing-machine',i),c=E.model('crane',i),p=E.model('paper-folder',i);
 A.equal(s.focus,['upper','lower','both'][i]);A.equal(s.threadCount,2);
 A.equal(c.support,[1,2,4][i]);A.equal(c.force*c.support,c.weight);A.equal(c.distance,c.height*c.support);A.equal(c.work,c.weight*c.height);
 A.equal(p.left,i+2);A.equal(p.left+p.right,p.length);A.equal(p.equal,i===1);
}
A.equal(journeys,180);
for(const bad of [null,{}, {id:'compass',condition:1,prediction:null,stage:2},{id:'compass',condition:9,prediction:0,stage:1}]){A.equal(E.valid(bad),false);A.equal(E.view(bad),null);}
for(const file of ['index.html','guide.html','cards.html','classroom.html','sw.js','data.js'])A.ok(!fs.readFileSync(path.join(__dirname,'..',file),'utf8').match(/expansion-(preview|catalog)\.html/),file+' must not expose preview');
console.log('Expansion: 20 reserved candidates, 20 isolated models, '+journeys+' prediction journeys, formula checks and existing registry protection passed.');
