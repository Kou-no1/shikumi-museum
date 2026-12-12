'use strict';
const D=require('../data.js'), Q=require('../quick-search.js'), O=require('../observation.js'), R=require('../research.js');
let checks=0;
const check=(condition,message)=>{checks++;if(!condition)throw Error(message);};
const parts=D.objects.flatMap(o=>o.parts.map(p=>({o,p})));
check(D.objects.length===30,'30 exhibits');
check(parts.length===102,'102 parts');
check(Q.index.filter(r=>r.kind==='exhibit').length===D.objects.length,'every exhibit indexed once');
check(Q.index.filter(r=>r.kind==='part').length===parts.length,'every part indexed once');
check(new Set(Q.index.map(r=>r.id)).size===Q.index.length,'unique index IDs');
check(new Set(Q.index.map(r=>r.action)).size===Q.index.length,'unique index actions');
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

// The finder must reach the six existing research themes and every printable note.
const research=Q.index.filter(r=>r.action.startsWith('research:'));
check(research.length===R.missions.length&&research.length===6,'six research themes');
for(const query of ['自由研究','じゆうけんきゅう','研究']){
 const found=Q.search(query,'lab');
 check(research.every(entry=>found.includes(entry)),'all research themes found: '+query);
}
for(const mission of R.missions){
 const entry=research.find(r=>r.action==='research:'+mission.id),o=D.objects.find(o=>o.objectId===mission.objectId);
 check(entry?.kind==='lab'&&entry.art===o.objectId,'research route and art '+mission.id);
 check(Q.search(mission.title,'lab').includes(entry),'research title '+mission.id);
 check(Q.search(o.name+' 自由研究','lab').includes(entry),'research object context '+mission.id);
}
const workbooks=Q.index.filter(r=>r.action.startsWith('workbook:'));
check(workbooks.length===D.objects.length,'one observation note per exhibit');
for(const query of ['観察ノート','かんさつのーと','ワークシート','印刷','プリント']){
 const found=Q.search(query,'lab');
 check(workbooks.every(entry=>found.includes(entry)),'all printable notes found: '+query);
}
for(const o of D.objects){
 const entry=workbooks.find(r=>r.action==='workbook:'+o.objectId);
 check(entry?.kind==='lab'&&entry.art===o.objectId,'observation note route and art '+o.objectId);
 check(Q.search(o.name+' 観察ノート','lab').includes(entry),'note by exhibit name '+o.objectId);
 check(Q.search(o.reading+' かんさつのーと','lab').includes(entry),'note by reading '+o.objectId);
}
const sprayer=workbooks.find(r=>r.action==='workbook:trigger-sprayer');
check(sprayer.id==='lab-workbook:trigger-sprayer','reuse existing sprayer note ID');
check(Q.index.filter(r=>r.action===sprayer.action).length===1,'reuse existing sprayer note action');
check(Q.search('きりふき プリント','lab').includes(sprayer),'preserve previous sprayer note aliases');
console.log(checks+' checks passed');
