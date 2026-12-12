'use strict';
const D=require('../data.js'),Q=require('../part-quiz.js'),P=require('../part-collection.js');
let checks=0,questions=0;
const ck=(x,m)=>{checks++;if(!x)throw Error(m);};
const eq=(a,b,m)=>ck(JSON.stringify(a)===JSON.stringify(b),m);
for(const o of D.objects){
 const id=o.objectId,ids=o.parts.map(p=>p.partId);
 ck(new Set(o.parts.map(p=>p.function)).size===ids.length,'distinct canonical roles');
 ck(Q.fresh(id,'wrong')===null,'reject wrong part');
 for(const first of ids){
  let s=Q.fresh(id,first),seen=[];
  ck(Q.question(s).part.partId===first,'selected part first');
  ck(Q.transition(s,'next')===null,'no skipping');
  const record=P.mark(P.fresh(),id,first).state,saved=JSON.stringify(record);
  while(!Q.question(s).complete){
   const q=Q.question(s);seen.push(q.part.partId);questions++;
   ck(q.choices.length===ids.length&&new Set(q.choices.map(c=>c.label)).size===ids.length,'unique options');
   ck(q.choices.find(c=>c.id===q.part.partId).label===q.part.function,'correct role matches data');
   ck(Q.normalize(s,'other')===null,'wrong snapshot target');
   eq(Q.normalize(JSON.parse(JSON.stringify(s)),id),s,'snapshot');
   ck(Q.transition(s,'answer','wrong')===null,'reject invalid answer');
   const before=JSON.stringify(s),h=Q.transition(s,'hint');
   ck(h.hint&&JSON.stringify(s)===before,'hint immutable');
   const wrong=q.choices.find(c=>c.id!==q.part.partId).id;
   const bad=Q.transition(h,'answer',wrong),good=Q.transition(s,'answer',q.part.partId);
   ck(Q.question(bad).answer.choice===wrong&&Q.question(bad).correctCount===s.answers.filter(a=>a.choice===a.partId).length,'wrong recorded not correct');
   ck(Q.question(bad).answer.hint,'support retained');
   ck(Q.question(good).answer.choice===q.part.partId&&!Q.question(good).answer.hint,'correct unassisted');
   ck(Q.transition(good,'answer',wrong)===null,'answer locked');
   ck(Q.transition(good,'hint')===null,'no post-answer hint');
   s=Q.transition(good,'next');ck(Q.valid(s)&&!s.hint,'next resets hint');
  }
  ck(seen.length===ids.length&&new Set(seen).size===ids.length,'every role once');
  ck(Q.question(s).correctCount===ids.length,'all correct');
  eq(Q.transition(s,'reset'),Q.fresh(id,first),'reset');
  ck(Q.normalize({...s,index:999},id)===null,'invalid index');
  ck(Q.normalize({...s,answers:[{partId:'wrong',choice:'wrong',hint:false}]},id)===null,'forged answers rejected');
  eq(JSON.stringify(record),saved,'discovery record unchanged');
 }
}
ck(questions===D.objects.reduce((n,o)=>n+o.parts.length**2,0),'all start positions exercised');
ck(D.objects.reduce((n,o)=>n+o.parts.length,0)===102,'102 canonical questions');
ck(Q.fresh('missing')===null&&Q.normalize(null,'ballpoint')===null,'invalid record');
console.log(checks+' checks passed; '+questions+' question appearances across 102 starting positions');
