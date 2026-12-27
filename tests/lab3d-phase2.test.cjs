'use strict';
const A=require('node:assert/strict'),L=require('../lab3d/lesson.js'),P=require('../lab3d/phase2.js'),C=require('../core.js'),D=require('../data.js'),M=require('../mechanisms.js');
let flows=0;
for(const id of P.ids){const start=L.fresh(id);A.ok(L.valid(start));A.equal(L.view(start).observation,null);A.equal(L.act(start,'observe'),null);
 for(const choice of L.view(start).choices){let s=L.act(L.act(start,'predict',choice.id),'observe');const max=L.view(s).max;
  for(let i=0;i<=max;i++){s=L.act(s,'step',i);const m=L.model(s);
   A.equal(L.view(s).answer,null);A.equal(L.view(s).canExplain,i===max);
   if(id==='bicycle'){const q=C.gear(40,20,i/4);A.equal(m.outputTurns,q.rearTurns);A.equal(m.links,q.links);A.ok(Math.abs(m.rA*m.inputAngle-m.rB*m.outputAngle)<1e-9);A.ok(Math.abs(m.chain.travel+m.rA*m.inputAngle)<1e-9);A.equal(m.chain.track.length,128);A.equal(m.chain.markers.length,24);A.ok(m.chain.track.every(([x,y])=>Math.abs(x)<=m.distance/2+m.rA+1e-9&&Math.abs(y)<=m.rA+1e-9));}
   else if(id==='hand-pump'){const q=C.pumpStages[i];A.equal(m.piston,q.piston);A.equal(m.inlet,q.inlet);A.equal(m.outlet,q.outlet);A.equal(m.flow,q.flow);A.ok(Math.abs((m.pistonY-m.bottom)/m.height-(1-q.piston))<1e-9);A.equal(m.rodLength,1.7);A.ok(m.handleY>m.bottom+m.height);A.ok(Math.abs(m.handleY-m.pistonY-.16-m.rodLength)<1e-9);A.ok(m.pistonY+.16<m.bottom+m.height);const top=252-65*m.height,handle=252-65*(m.handleY-m.bottom);A.ok(handle>16&&handle<top);}
   else {A.equal(m.direction,[0,1,-1][i]);A.equal(m.angle,m.direction*.65);A.equal(m.description,M.models.motor[i].desc);}
   const d=L.act(s,'explode');A.equal(L.act(d,'step',i),null);A.equal(L.act(d,'explain'),null);A.equal(L.act(d,'explode').exploded,false);if(i<max)A.equal(L.act(s,'explain'),null);
   A.deepEqual(L.view(s).parts.map(p=>p.id),D.objects.find(o=>o.objectId===id).parts.map(p=>p.partId));
   for(const p of L.view(s).parts){const n=L.act(s,'part',p.id);A.equal(L.view(n).parts.filter(x=>x.role!==null).length,1);}
  }
  const end=L.act(s,'explain');A.equal(L.view(end).answer.matched,choice.id===P.question(id).correct);A.equal(L.view(L.act(end,'step',0)).answer,null);flows++;
 }
}
for(const [rA,rB,d] of [[1.18,.59,3.05],[1,1,3],[.59,1.18,3.05]]){
 const c=P.chainTrack(rA,rB,d,0);A.ok(c);const [a,b]=c.centers,[ta,tb,bb,ba]=c.tangents;
 for(const [pt,cx,r] of [[ta,a,rA],[ba,a,rA],[tb,b,rB],[bb,b,rB]])A.ok(Math.abs(Math.hypot(pt[0]-cx,pt[1])-r)<1e-9);
 A.ok(Math.abs((tb[0]-ta[0])*(ta[0]-a)+(tb[1]-ta[1])*ta[1])<1e-9);
 A.ok(Math.abs(c.segments.reduce((x,y)=>x+y,0)-c.total)<1e-9);
 const loop=P.chainTrack(rA,rB,d,c.total);for(let i=0;i<c.markers.length;i++)A.ok(Math.hypot(loop.markers[i][0]-c.markers[i][0],loop.markers[i][1]-c.markers[i][1])<1e-8);
}
A.equal(P.chainTrack(1,1,1,0),null);A.equal(L.fresh('unknown'),null);A.equal(L.fresh('bicycle','slow'),null);A.equal(flows,9);
console.log('S58 Phase 2: 3 additional models, 9 prediction journeys, all canonical states, external tangents and periodic track, safe separation and explanation gates passed.');
