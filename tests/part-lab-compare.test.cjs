'use strict';
const D=require('../data.js'),P=require('../part-lab.js'),C=require('../core.js');
let checks=0;
const ck=(v,msg)=>{checks++;if(!v)throw Error(msg);};
const old=['zipper','umbrella','bicycle','fan','switch','hand-pump','belt-conveyor','speaker'];
ck(P.cases.length===16,'16 cases');
ck(new Set(P.cases.map(c=>c.id)).size===16,'unique exhibits');
for(const seed of [0,1,7,8,9,15,16,99,79999,2147483647]){
 const q=P.state(seed);
 ck(q.objectId===old[seed%8]&&q.seed===seed,'legacy seed '+seed);
 let n=Math.imul(seed+1,2654435761)>>>0;const ids=['missing','other-a','other-b'];
 for(let i=2;i>0;i--){n=(Math.imul(n,1664525)+1013904223)>>>0;const j=n%(i+1);[ids[i],ids[j]]=[ids[j],ids[i]];}
 ck(JSON.stringify(q.choices.map(x=>x.id))===JSON.stringify(ids),'legacy shuffle '+seed);
}
for(const [i,c] of P.cases.entries()){
 const o=D.objects.find(o=>o.objectId===c.id);
 ck(!!o&&o.parts.some(p=>p.partId===c.partId),c.id+' known part');
 ck(P.indexFor(c.id)===i&&P.indexFor(c.id,c.partId)===i,c.id+' direct route');
 ck(P.indexFor(c.id,'unknown')===-1,c.id+' reject foreign part');
 ck(new Set([c.no,...c.wrong]).size===3,c.id+' distinct answers');
 for(const cycle of [0,1,9,9999]){
  const q=P.state(P.seedFor(i,cycle));
  ck(q.index===i&&q.cycle===cycle&&q.objectId===c.id&&q.partId===c.partId,c.id+' seed round trip');
  ck(P.find(q)===c,c.id+' case lookup');
  ck(q.choices.length===3&&new Set(q.choices.map(x=>x.id)).size===3,c.id+' choices');
  for(const choice of q.choices)ck(P.evaluate(q,choice.id)===(choice.id==='missing'),c.id+' correct choice');
  const yes=P.outcome(q,true),no=P.outcome(q,false);
  ck(yes.input===no.input&&yes.part===no.part,c.id+' same input and part');
  ck(yes.present&&yes.link&&yes.output===c.yes&&!no.present&&!no.link&&no.output===c.no,c.id+' outcome consistency');
  const a=P.diagram(q,true,true),b=P.diagram(q,false,true),hidden=P.diagram(q,false,false);
  ck(a.startsWith('<svg')&&b.startsWith('<svg')&&a!==b,c.id+' distinct diagrams');
  ck(a.includes(c.yes)&&b.includes(c.no),c.id+' accessible result');
  ck(!hidden.includes(c.no)&&hidden.includes('部品なし（仮想）'),c.id+' unrevealed result');
  ck(b.includes('stroke-dasharray'),c.id+' absent region');
  ck(P.outcome(q,true).output===c.yes&&P.outcome(q,false).output===c.no,c.id+' repeat switch');
 }
}
for(const [i,cy] of [[-1,0],[16,0],[1,-1],[0,10000]]){let threw=false;try{P.seedFor(i,cy)}catch{threw=true}ck(threw,'invalid seedFor');}
for(const seed of [-1,1.5,2147563648]){let threw=false;try{P.state(seed)}catch{threw=true}ck(threw,'invalid seed');}
ck(C.key==='manabitane.s58.progress.v1','save key unchanged');
console.log(checks+' checks passed; '+P.cases.length+' cases');
