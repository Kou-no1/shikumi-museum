'use strict';
const D=require('../data.js'),A=require('../assembly.js'),O=require('../observation.js'),T=require('../discovery.js'),C=require('../core.js');
let checks=0,roles=0,visual=0,omitted=0;
const ck=(ok,msg)=>{checks++;if(!ok)throw Error(msg);};
for(const o of D.objects){
 const id=o.objectId,plan=A.plans[id],ids=o.parts.map(p=>p.partId);
 ck(!!plan&&plan.slots.length===ids.length,id+' role count');
 ck(new Set(plan.slots.map(s=>s[1])).size===ids.length&&plan.slots.every(s=>ids.includes(s[1])),id+' unique known roles');
 let discovery=T.fresh(id);for(const p of ids.slice().reverse())discovery=T.transition(discovery,'open',p);
 ck(T.summary(discovery).complete,id+' discovery to assembly');
 const snapshot=JSON.stringify(discovery);let placed=[];
 for(let i=0;i<ids.length;i++){
  const b=A.board(id,placed),answer=plan.slots[i][1];
  ck(b.count===i&&b.total===ids.length&&!b.complete,id+' progress');
  ck(b.current.prompt===plan.slots[i][0]&&b.current.hint===plan.slots[i][2],id+' prompt/hint');
  ck(b.slots.filter(s=>s.state==='filled').length===i&&b.slots.filter(s=>s.state==='current').length===1,id+' board states');
  ck(b.slots[i].state==='current'&&b.slots[i].part===null,id+' no revealed answer');
  ck(b.remaining.length===ids.length-i&&b.remaining.some(p=>p.partId===answer),id+' remaining includes answer');
  ck(b.remaining.every(p=>!placed.includes(p.partId)&&p.hasRegion===!!O.inspect(id,p.partId).region),id+' remaining crop metadata');
  ck(A.check(id,placed,'not-a-part').status==='invalid',id+' unknown rejected');
  if(placed.length)ck(A.check(id,placed,placed[0]).status==='invalid',id+' duplicate rejected');
  for(const p of b.remaining.filter(p=>p.partId!==answer)){
   const wrong=A.check(id,placed,p.partId);ck(wrong.status==='retry'&&JSON.stringify(wrong.placed)===JSON.stringify(placed),id+' wrong leaves board intact');
  }
  const before=JSON.stringify(placed),ok=A.check(id,placed,answer);
  ck(JSON.stringify(placed)===before,id+' immutable');
  ck(ok.status===(i===ids.length-1?'complete':'correct'),id+' correct status');
  ck(ok.placed.length===i+1&&ok.placed[i]===answer,id+' one card moves');
  placed=ok.placed;
  const after=A.board(id,placed);
  ck(after.slots[i].part.partId===answer&&!after.remaining.some(p=>p.partId===answer),id+' filled and removed');
  ck(A.board(id,placed.slice(0,-1)).remaining.some(p=>p.partId===answer),id+' undo returns card');
  ck(JSON.stringify(discovery)===snapshot,id+' discovery preserved');
  roles++;if(O.inspect(id,answer).region)visual++;else omitted++;
 }
 const b=A.board(id,placed);
 ck(b.complete&&b.current===null&&b.remaining.length===0,id+' completed');
 ck(b.slots.every(s=>s.state==='filled'&&s.part),id+' filled board');
 ck(A.board(id,[]).count===0,id+' restart');
 ck(A.board(id,['not-a-part'])===null,id+' invalid state');
 ck(A.board(id,[...placed,placed[0]])===null,id+' overflow');
}
ck(D.objects.length===30&&roles===102&&visual===101&&omitted===1,'all exhibits and crops');
ck(A.board('missing',[])===null,'missing exhibit');
ck(A.board('ballpoint',null)===null,'invalid placement');
ck(C.key==='manabitane.s58.progress.v1','save key unchanged');
console.log(checks+' checks passed; '+roles+' roles ('+visual+' visual, '+omitted+' text-only)');
