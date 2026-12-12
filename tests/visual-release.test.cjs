'use strict';
const D=require('../data.js'),V=require('../visual-assets.js'),P=require('../docs/visual-production-plan.json'),C=require('../part-collection.js');
let checks=0;const ck=(ok,msg)=>{checks++;if(!ok)throw Error(msg);},copy=x=>JSON.parse(JSON.stringify(x));
const audit=V.auditPlan(P);
ck(audit.checked===90&&audit.errors.length===0,'ledger consistency');
ck(audit.ready===['cutaway','exploded','macro'].reduce((n,u)=>n+V.count(u),0),'actual approved count');
for(const o of D.objects){
 const options=V.observationOptions(o.objectId);
 ck(options.length===4,'four entrances');
 ck(options.every(r=>r.available&&typeof r.action==='string'),'all entrances available');
 ck(options[0].mode==='artwork'&&options[0].action==='visual-use:exterior','exterior image');
 for(const [u,action] of [['cutaway','visual-model-jump'],['exploded','discover-open'],['macro','lens-jump']]){
  const r=options.find(r=>r.use===u);
  ck(r.ready?r.mode==='artwork'&&r.action==='visual-use:'+u:r.mode==='model'&&r.action===action&&r.asset===null,'approved art or existing model');
 }
 for(const part of o.parts){
  const s=C.fresh(),before=JSON.stringify(s);
  ck(V.observationOptions(o.objectId).length===4&&JSON.stringify(s)===before,'catalog rendering does not mark discoveries');
 }
}
for(const alter of [
 p=>p.items.pop(),p=>p.items.push(copy(p.items[0])),p=>p.items[0].id='unknown:macro',p=>p.items[0].expectedAppPath='assets/cutaway/motor.webp',p=>p.items[0].parts[0].role='incorrect',p=>p.items[0].parts.push(copy(p.items[0].parts[0])),p=>p.items[0].appReady=!p.items[0].appReady,p=>{const slot=p.items.find(x=>!x.appReady);if(slot)slot.published={sha256:'a'.repeat(64)};else p.items[0].published=null;}
]){const p=copy(P);alter(p);ck(V.auditPlan(p).errors.length>0,'reject inconsistent ledger');}
ck(V.auditPlan(null).errors.length>0,'reject invalid ledger');
ck(V.observationOptions('unknown').length===0,'unknown exhibit');
console.log(checks+' checks passed; '+audit.checked+' slots; '+audit.ready+' approved internal slots');
