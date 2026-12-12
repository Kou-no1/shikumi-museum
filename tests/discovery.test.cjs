'use strict';
const D=require('../data.js'),T=require('../discovery.js'),O=require('../observation.js'),C=require('../core.js');
let checks=0,parts=0,regions=0,omitted=0;
const ck=(v,msg)=>{checks++;if(!v)throw Error(msg);};
for(const o of D.objects){
 const ids=o.parts.map(p=>p.partId),s=T.fresh(o.objectId);
 ck(T.valid(s),'fresh '+o.objectId);
 ck(T.summary(s).count===0&&T.summary(s).total===ids.length,'start count');
 ck(T.summary(s).next===ids[0],'next first');
 ck(T.transition(s,'open','unknown')===null,'reject foreign part');
 ck(T.transition(s,'invalid',ids[0])===null,'reject command');
 let q=s;
 for(const id of ids.slice().reverse()){
  const before=JSON.stringify(q),prev=q,n=T.transition(q,'open',id);
  ck(T.valid(n),'valid after open');
  ck(JSON.stringify(q)===before,'immutable');
  ck(n.opened.length===prev.opened.length+1,'one opened');
  ck(n.selected===id,'selected');
  ck(T.transition(n,'open',id).opened.length===n.opened.length,'no duplicates');
  const p=T.summary(n).parts.find(p=>p.partId===id);
  ck(p.open&&p.hasRegion===!!O.inspect(o.objectId,id).region,'region metadata');
  parts++;if(p.hasRegion)regions++;else omitted++;
  q=n;
 }
 ck(T.summary(q).complete&&T.summary(q).count===ids.length,'all discovered');
 ck(T.transition(q,'next').opened.length===ids.length,'next at end');
 for(const id of ids){
  const n=T.transition(q,'close',id);
  ck(T.valid(n)&&!n.opened.includes(id),'close valid');
  ck(n.opened.length===q.opened.length-1,'one closed');
  ck(!T.summary(n).complete,'not complete');
  q=n;
 }
 ck(q.selected===null&&q.opened.length===0,'closed all');
 q=s;
 for(const id of ids){
  q=T.transition(q,'next');
  ck(q.selected===id,'next unopened');
  ck(T.valid(q),'next valid');
 }
 ck(T.summary(q).complete,'next completes');
 ck(T.summary(T.transition(q,'reset')).count===0,'reset');
 ck(!T.valid({...q,opened:[ids[0],ids[0]]}),'duplicate rejected');
 ck(!T.valid({...q,selected:'unknown'}),'foreign selection rejected');
 ck(!T.valid({...q,opened:[],selected:ids[0]}),'invalid selection rejected');
}
ck(D.objects.length===30,'30 exhibits');
ck(parts===102&&regions===101&&omitted===1,'102 parts and original crop availability');
ck(T.fresh('missing')===null,'missing exhibit');
ck(T.transition(null,'next')===null,'null transition');
ck(C.key==='manabitane.s58.progress.v1','save key unchanged');
console.log(checks+' checks passed; '+parts+' parts ('+regions+' visual, '+omitted+' description-only)');
