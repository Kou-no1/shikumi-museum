'use strict';
const D=require('../data.js'),P=require('../part-collection.js'),C=require('../core.js');
let checks=0;
const ck=(ok,msg)=>{checks++;if(!ok)throw Error(msg);};
const eq=(a,b,msg)=>ck(JSON.stringify(a)===JSON.stringify(b),msg);
function rejects(f,msg){let bad=false;try{f()}catch{bad=true}ck(bad,msg);}
const legacy={schemaVersion:1,grade:'4',last:'ballpoint',unit:'air',done:['stapler'],assembled:['zipper'],settings:{contrast:false,reading:true,detail:false,reduced:false}};
const decoded=C.decode(JSON.stringify(legacy));eq(decoded.partCollection,P.fresh(),'legacy starts at zero');
for(const k of Object.keys(legacy))eq(decoded[k],legacy[k],'legacy '+k);
ck(C.key==='manabitane.s58.progress.v1','same key');
let state=P.fresh(),n=0;
for(const o of D.objects){
 for(const p of o.parts){
  const old=JSON.stringify(state),r=P.mark(state,o.objectId,p.partId);
  ck(r.added,'new part');ck(JSON.stringify(state)===old,'immutable input');
  state=r.state;n++;
  ck(P.has(state,o.objectId,p.partId),'recorded correct part');
  ck(P.summary(state).count===n,'count one at a time');
  const duplicate=P.mark(state,o.objectId,p.partId);
  ck(!duplicate.added,'duplicate not counted');eq(duplicate.state,state,'duplicate state identical');
  eq(P.decode(JSON.parse(JSON.stringify(state))),state,'round trip');
 }
 const s=P.summary(state);ck(s.exhibits.find(x=>x.id===o.objectId).complete,'exhibit full');
}
const all=P.summary(state);ck(all.count===102&&all.total===102&&all.complete===30,'all 30 and 102');
ck(P.summary(P.fresh()).count===0,'fresh isolated');
ck(!P.mark(state,'unknown','part').added,'unknown id');
ck(!P.mark(state,'ballpoint','unknown').added,'unknown part');
for(const bad of [null,[],{}, {schemaVersion:2,found:[]},{schemaVersion:1,found:['ballpoint:ball','ballpoint:ball']},{schemaVersion:1,found:['ballpoint:unknown']},{schemaVersion:1,found:[],score:100},{schemaVersion:1,found:[1]}]){
 rejects(()=>P.decode(bad),'invalid record');rejects(()=>C.decode(JSON.stringify({...legacy,partCollection:bad})),'invalid save protected');
}
decoded.partCollection=state;
const restored=C.decode(JSON.stringify(decoded));eq(restored.partCollection,state,'backup restores discovery');
for(const k of Object.keys(legacy))eq(restored[k],legacy[k],'backup preserves '+k);
eq(restored.discoveryProgress,decoded.discoveryProgress,'guided records unchanged');eq(restored.exhibitResume,decoded.exhibitResume,'exhibit checkpoint unchanged');
console.log(checks+' checks passed; '+n+' unique part discoveries, '+all.complete+' complete exhibits');
