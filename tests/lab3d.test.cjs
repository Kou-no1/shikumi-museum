'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),L=require('../lab3d/lesson.js'),R=require('../ratio-lab.js'),E=require('../expansion-data.js'),D=require('../data.js'),C=require('../cards-data.js'),N=require('../navigation.js'),audit=require('../docs/s58-3d-adoption-v29.json');
A.equal(audit.entries.length,50);A.equal(new Set(audit.entries.map(x=>x.id)).size,50);A.deepEqual(audit.entries.map(x=>x.id).sort(),[...D.objects.map(x=>x.objectId),...E.list().map(x=>x.id)].sort());A.ok(audit.entries.every(x=>x.publicEligible===false));
let flows=0;
for(const lesson of ['gears','bearing'])for(const c of lesson==='gears'?L.cases.map(x=>x.id):['fixed-outer']){
 const fresh=L.fresh(lesson,c),v=L.view(fresh);A.equal(v.observation,null);A.equal(v.answer,null);A.equal(L.act(fresh,'observe'),null);
 for(const choice of v.choices){let s=L.act(fresh,'predict',choice.id);s=L.act(s,'observe');A.equal(L.view(s).answer,null);A.equal(L.act(s,'explain'),null);
  for(let i=0;i<=L.view(s).max;i++){s=L.act(s,'step',i);const m=L.model(s);
   if(lesson==='gears'){const q=R.state(c,0),p=R.at(q,i);A.ok(Math.abs(m.inputAngle+p.inputAngle*Math.PI/180)<1e-10);A.ok(Math.abs(m.outputAngle+p.outputAngle*Math.PI/180)<1e-10);A.ok(Math.abs(m.outputAngle*m.b+m.inputAngle*m.a)<1e-9);A.equal(m.distance,m.rA+m.rB);A.equal(m.rA/m.rB,m.a/m.b);const l=L.layout2d(m);A.ok(l.a-l.ra>=0&&l.b+l.rb<=640&&l.cy-Math.max(l.ra,l.rb)>=0&&l.cy+Math.max(l.ra,l.rb)<=300);A.ok(Math.abs(l.b-l.a-l.ra-l.rb)<1e-9);}
   else{const p=E.model('ball-bearing',i);A.equal(m.orbit,p.orbit);A.equal(m.spin,p.spin);A.ok(Math.abs(m.orbit*m.R+m.spin*m.r)<1e-9);}
   const d=L.act(s,'explode');A.equal(L.act(d,'step',i),null);A.equal(L.act(d,'explain'),null);A.equal(L.act(d,'explode').exploded,false);
   for(const p of L.view(s).parts){const n=L.act(s,'part',p.id);A.equal(L.view(n).parts.filter(x=>x.role!==null).length,1);}
  }
  s=L.act(s,'explain');A.ok(L.view(s).answer);A.equal(L.view(s).answer.matched,choice.id===(lesson==='gears'?R.state(c,0).correct:String(E.get('ball-bearing').correct)));flows++;
 }
}
A.equal(C.list().length,102);A.equal(N.entries().length,363);for(const file of ['core.js','manifest.webmanifest','data.js','guide.html','cards.html','classroom.html'])A.ok(!fs.readFileSync(path.join(__dirname,'..',file),'utf8').includes('lab3d/'),file+' production isolation');
A.ok(fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').includes('href="lab3d/index.html"'));
console.log('S58 3D: 50 adoption decisions, '+flows+' prediction journeys, canonical kinematics, separated view and reset gates, existing save/route isolation passed.');
