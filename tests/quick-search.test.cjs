'use strict';
const D=require('../data.js'), Q=require('../quick-search.js'), O=require('../observation.js');
let checks=0;
const check=(condition,message)=>{checks++;if(!condition)throw Error(message);};
const parts=D.objects.flatMap(o=>o.parts.map(p=>({o,p})));
check(D.objects.length===30,'30 exhibits');
check(parts.length===102,'102 parts');
check(Q.index.length===182,'182 entries');
check(new Set(Q.index.map(r=>r.id)).size===Q.index.length,'unique index IDs');
check(Q.topics.length===8,'eight visual topics');
for(const t of Q.topics){
 check(D.objects.some(o=>o.objectId===t.art&&o.assetStatus!=='not-produced'),'topic image '+t.art);
 check(Q.search(t.query).length>0,'topic results '+t.query);
}
for(const {o,p} of parts){
 const entry=Q.index.find(r=>r.kind==='part'&&r.art===o.objectId&&r.partId===p.partId);
 check(!!entry,'index part '+o.objectId+'/'+p.partId);
 check(Q.search(p.name,'part').includes(entry),'name search '+entry.id);
 check(Q.search(p.reading,'part').includes(entry),'reading search '+entry.id);
 check(!!O.inspect(o.objectId,p.partId),'observation lens '+entry.id);
}
for(const [query,id] of [['はさみ','scissors'],['ｶﾒﾗ','camera'],['シャーペン','mechanical-pencil'],['きりふき','trigger-sprayer']]){
 check(Q.search(query,'exhibit')[0]?.art===id,'exhibit ranking '+query);
}
check(Q.search('カメラ レンズ','part').some(r=>r.art==='camera'),'mixed parent/part query');
check(Q.search('カメラ レンズ').some(r=>r.kind==='part'&&r.art==='camera'),'mixed query in all');
check(Q.search('','all').length===0,'empty query');
check(Q.search('not-a-real-museum-query','all').length===0,'no matching query');
check(Q.search('電気','all').filter(r=>r.kind==='part').every(r=>Q.normalize(r.title+' '+r.reading).includes(Q.normalize('電気'))),'all results omit unrelated part matches');
console.log(checks+' checks passed');
