'use strict';
const D=require('../data.js'),V=require('../visual-assets.js'),P=require('../docs/visual-production-plan.json'),C=require('../core.js');
let checks=0;
const ck=(x,msg)=>{checks++;if(!x)throw Error(msg);};
ck(D.objects.length===30,'30 exhibits');
ck(V.count()===30,'30 exterior assets');
ck(V.auditPlan(P).errors.length===0,'approved internal assets and production ledger agree');
ck(P.items.length===90&&new Set(P.items.map(x=>x.id)).size===90,'90 unique production slots');
for(const o of D.objects){
 const rows=V.get(o.objectId);
 ck(rows.length===4&&rows[0].ready,'exterior preserved');
 ck(rows.slice(1).every(x=>x.ready?V.approved(x.asset,o.objectId,x.use):x.asset===null),'internal gated');
 for(const use of ['cutaway','exploded','macro']){
  const p=P.items.find(x=>x.id===o.objectId+':'+use);
  ck(!!p&&p.appReady===rows.find(r=>r.use===use).ready,o.objectId+' consistent readiness '+use);
  ck(p.expectedAppPath==='assets/'+use+'/'+o.objectId+'.webp','expected path');
  ck(p.parts.length===o.parts.length&&p.parts.every(x=>o.parts.some(q=>q.partId===x.partId&&q.name===x.name)),'canonical parts');
  ck(p.sourceRefs.length>0&&p.sourceRefs.every(x=>x.url),'existing reference pointers');
 }
 const a=rows[0].asset;
 for(const [w,h] of [[320,240],[480,360],[1000,560]])for(const z of V.zoomLevels){
  const r=V.zoomLayout(a.widthPx,a.heightPx,w,h,z);
  ck(r.width>0&&r.height>0&&Math.abs(r.width/r.height-a.widthPx/a.heightPx)<.03,'aspect ratio');
  ck(r.stageWidth>=w&&r.stageHeight>=h,'viewport stage');
  if(z===1)ck(r.width<=w&&r.height<=h,'entire image fits');
 }
}
const candidate=P.items.find(x=>x.id==='ballpoint:cutaway');
ck(candidate.draft.widthPx===1536&&candidate.draft.heightPx===1024,'original candidate metadata retained');
ck(P.items.filter(x=>x.draft).every(x=>Number.isInteger(x.draft.widthPx)&&x.draft.widthPx>0&&Number.isInteger(x.draft.heightPx)&&x.draft.heightPx>0&&/^[a-f0-9]{64}$/.test(x.draft.sha256)),'draft metadata valid');
const valid={objectId:'ballpoint',use:'cutaway',filePath:'assets/cutaway/ballpoint.webp',widthPx:1536,heightPx:1024,sha256:'a'.repeat(64),reviewStatus:'approved-for-learning',rightsStatus:'cleared-for-app',sourceChecked:true,reviewedBy:'TEST',reviewedAt:'2026-12-12',reviewNotes:'TEST',sourceUrls:['https://example.invalid/reference']};
ck(V.approved(valid,'ballpoint','cutaway'),'hypothetical valid record');
for(const change of [{reviewStatus:'draft'},{rightsStatus:'pending'},{sourceChecked:false},{widthPx:500,heightPx:500},{reviewedBy:''},{reviewedAt:'unknown'},{reviewNotes:''},{sourceUrls:[]},{sha256:'bad'},{filePath:'assets/exterior/ballpoint.webp'},{objectId:'missing'},{use:'exterior'}])ck(!V.approved({...valid,...change}),'reject incomplete/mismatched record');
ck(!V.approved(valid,'motor','cutaway')&&!V.approved(valid,'ballpoint','macro'),'wrong expected asset rejected');
ck(V.zoomLayout(0,1,1,1,1)===null&&V.zoomLayout(10,10,100,100,4)===null,'invalid zoom');
ck(V.centerScroll(0,300,300,300,600)===150,'keep center');
ck(V.centerScroll(300,300,600,300,900)===525,'keep offset');
ck(V.centerScroll(300,300,600,300,300)===0,'clamp fit');
ck(C.key==='manabitane.s58.progress.v1','save key unchanged');
console.log(checks+' checks passed; 90 production slots; 30 exterior plates; '+V.auditPlan(P).ready+' approved internal plates');
