'use strict';
const F=require('../exhibit-films.js'),D=require('../data.js'),G=require('../gallery.js'),C=require('../core.js');
let checks=0;
const ck=(ok,msg)=>{checks++;if(!ok)throw Error(msg);},eq=(a,b,msg)=>ck(JSON.stringify(a)===JSON.stringify(b),msg);
const ids=['ballpoint','mechanical-pencil','zipper','bicycle'];
eq(F.ids(),ids,'four original subjects');
for(const id of ids){
 const p=F.get(id),o=D.objects.find(o=>o.objectId===id);
 ck(p.stages.length===G.stages(o).length&&p.stages.length===3,id+' canonical stages');
 let s=F.fresh(id);
 for(let i=0;i<p.stages.length;i++){
  const q=p.stages[i],old=G.stages(o)[i];
  ck(q.index===i&&q.name===old.name&&q.desc===old.desc,id+' exact stage');
  ck(o.parts.some(p=>p.partId===q.partId&&p.name===q.partName&&p.function===q.partRole),id+' canonical focus');
  eq(F.normalize(s,id),s,'history restore');
  ck(F.normalize(s,'not-the-id')===null,'foreign state');
  ck(F.step(s,'select',i).index===i,'direct stage');
  ck(F.step(s,'select',-1)===null&&F.step(s,'select',1.5)===null&&F.step(s,'select',99)===null,'reject invalid index');
  ck(F.step(s,'previous').index===Math.max(0,i-1),'previous clamps');
  ck(F.step(s,'reset').index===0,'reset');
  const before=JSON.stringify(s),next=F.step(s,'next');
  ck(JSON.stringify(s)===before&&next.index===Math.min(i+1,2),'immutable next');
  s=next;
 }
 ck(p.ready===false&&p.asset===null,'no unreceived asset');
}
ck(F.get('ballpoint').scope.includes('ノック機構')&&F.get('ballpoint').storyTitle.includes('インク'),'writing not knock');
ck(F.get('bicycle').scope.includes('40歯')&&F.get('bicycle').scope.includes('24/12'),'model/film distinction');
for(const rear of [12,24]){
 const seq=F.bicycleReference(24,rear);
 ck(seq.length===181,'endpoint samples');
 for(let i=0;i<seq.length;i++){
  const t=seq[i];
  ck(t.frame===i&&Math.abs(t.timeSeconds-i/30)<1e-12,'time sample');
  ck(Math.abs(t.frontTurns*24-t.chainPitches)<1e-12,'front pitch consistency');
  ck(Math.abs(t.rearTurns*rear-t.chainPitches)<1e-12,'rear pitch consistency');
  ck(i===0||t.chainPitches>seq[i-1].chainPitches,'positive motion');
 }
 ck(seq.at(-1).frontTurns===1&&seq.at(-1).rearTurns===24/rear&&seq.at(-1).chainPitches===24,'final ratio');
}
ck(F.bicycleReference(40,20)===null&&F.bicycleReference(24,0)===null,'planned conditions only');
const valid={id:'S58-VID-001',objectId:'ballpoint',version:'v1.1',reviewStatus:'approved-for-learning',rightsStatus:'cleared-for-app',sourceChecked:true,allFramesChecked:true,creditChecked:true,credit:F.credit,silent:true,reviewedBy:'TEST',reviewNotes:'TEST',reviewedAt:'2026-12-12',sourceUrls:['https://example.invalid/source'],transcript:'TEST',referenceId:'REF-S58-VID-001',originalSha256:'a'.repeat(64),widthPx:1280,heightPx:720,fps:30,seconds:24,frames:720,mp4:{path:'assets/video/s58-vid-001-v11-web.mp4',sha256:'b'.repeat(64),bytes:10},poster:{path:'assets/video/s58-vid-001-v11-poster.webp',sha256:'c'.repeat(64),bytes:10}};
ck(F.approved(valid.id,valid),'hypothetical valid metadata only');
for(const change of [{objectId:'bicycle'},{id:'S58-VID-002'},{version:'v1.0'},{reviewStatus:'draft'},{rightsStatus:'pending'},{sourceChecked:false},{allFramesChecked:false},{creditChecked:false},{credit:'wrong'},{silent:false},{reviewedBy:''},{reviewNotes:''},{reviewedAt:'2026-02-31'},{sourceUrls:[]},{transcript:''},{referenceId:'wrong'},{originalSha256:'bad'},{widthPx:1920},{heightPx:1080},{fps:29},{seconds:20},{frames:719},{mp4:{...valid.mp4,path:'https://example.invalid/a.mp4'}},{mp4:{...valid.mp4,sha256:'bad'}},{poster:{...valid.poster,bytes:0}},{webm:{path:'../wrong.webm',bytes:10,sha256:'d'.repeat(64)}}])ck(!F.approved(valid.id,{...valid,...change}),'reject invalid media metadata');
ck(!F.approved('missing',valid)&&F.get('missing')===null&&F.fresh('missing')===null,'unknown id');
ck(C.key==='manabitane.s58.progress.v1','same save key');
console.log(checks+' checks passed; 4 storyboard exhibits, 12 scenes, 362 angle samples');
