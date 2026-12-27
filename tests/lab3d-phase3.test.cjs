'use strict';
const A=require('node:assert/strict'),L=require('../lab3d/lesson.js'),P=require('../lab3d/phase3.js'),M=require('../mechanisms.js'),D=require('../data.js');
const near=(a,b)=>A.ok(Math.abs(a-b)<1e-8),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
let flows=0,states=0;
for(const id of P.ids){const start=L.fresh(id),q=D.objects.find(o=>o.objectId===id).quiz;A.equal(L.view(start).observation,null);A.equal(L.act(start,'observe'),null);
 for(const choice of L.view(start).choices){let s=L.act(L.act(start,'predict',choice.id),'observe');
  for(let i=0;i<3;i++){s=L.act(s,'step',i);const m=L.model(s);A.equal(m.description,M.models[id][i].desc);A.equal(L.view(s).canExplain,i===2);A.equal(L.view(s).answer,null);
   if(id==='ballpoint'){near(Math.hypot(m.marker[0],m.marker[1]-m.ballY),m.radius);near(m.paperY,m.ballY-m.radius);near(m.angle,-i*Math.PI/2);A.equal(m.trace,i===2);if(i===2)near(m.marker[1],m.paperY);}
   if(id==='mechanical-pencil'){A.equal(m.open,i===1);A.equal(m.advanced,i>0);A.ok(m.chuckBore>=m.leadRadius);A.equal(m.leadBottom,i>0?-1.43:-1.13);A.equal(m.chuckBore===m.leadRadius,!m.open);}
   if(id==='zipper'){A.equal(m.rows.length,8);A.equal(m.joined,[0,4,8][i]);A.equal(m.count,8);for(const row of m.rows){A.equal(row.joined,row.right[1]<m.sliderY);A.ok(dist(row.left,row.right)>.19);near(row.right[1]-row.left[1],.12);}}
   if(id==='umbrella'){near(dist(m.anchor,m.tip),m.ribLength);near(dist(m.runner,m.joint),m.stretcherLength);near(m.ribLength,190*.012);near(m.stretcherLength,120*.012);A.equal(m.count,8);near(m.anchor[0],0);near(m.runner[0],0);A.ok(m.runner[1]>m.shaftBottom);A.ok(m.tip[0]>0);}
   const split=L.act(s,'explode');A.equal(L.act(split,'step',i),null);A.equal(L.act(split,'explain'),null);A.equal(L.act(split,'explode').exploded,false);
   A.deepEqual(L.view(s).parts.map(p=>p.id),D.objects.find(o=>o.objectId===id).parts.map(p=>p.partId));
   for(const p of L.view(s).parts){const n=L.act(s,'part',p.id);A.equal(L.view(n).parts.filter(x=>x.role!==null).length,1);}states++;
  }
  const end=L.act(s,'explain');A.equal(L.view(end).answer.matched,choice.id===String(q.correct));A.equal(L.view(L.act(end,'step',0)).answer,null);flows++;
 }
}
A.equal(flows,12);A.equal(states,36);A.equal(Object.keys(L.names).length,9);A.equal(P.model('umbrella',3),null);
console.log('S58 Phase 3: four additional function models, 12 journeys / 36 states, constant umbrella links, symbolic zipper row counts, part identity and answer gates passed.');
