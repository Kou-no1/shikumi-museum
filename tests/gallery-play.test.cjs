'use strict';
const D=require('../data.js'),G=require('../gallery.js'),F=require('../flow-observation.js'),C=require('../core.js');
let checks=0,stageCount=0;
const check=(x,msg)=>{checks++;if(!x)throw Error(msg);};
check(D.objects.length===30,'30 exhibits');
for(const o of D.objects){
 const list=G.stages(o),n=list.length;
 check(n>=2,o.objectId+' stage count');
 stageCount+=n;
 for(let i=0;i<n;i++){
  const key=o.objectId+':'+i,c=G.playControls(o,i);
  check(c.current===i&&c.total===n,key+' meter');
  check(c.next===(i+1)%n,key+' next');
  check(c.nextLabel===(i===n-1?'もういちど ↻':list[i+1].name+' →'),key+' next label');
  check(c.previousDisabled===(i===0)&&c.resetDisabled===(i===0),key+' initial controls');
  check(G.stepIndex(o,i,'next')===(i+1)%n,key+' next wraps');
  check(G.stepIndex(o,i,'previous')===Math.max(0,i-1),key+' previous clamps');
  check(G.stepIndex(o,i,'reset')===0,key+' reset');
  check(G.stepIndex(o,i,'swipe-next')===Math.min(n-1,i+1),key+' swipe next');
  check(G.stepIndex(o,i,'swipe-previous')===Math.max(0,i-1),key+' swipe previous');
  check(G.state(o,i).motion===i,key+' canonical model');
  if(F.ids.includes(o.objectId)){const f=F.get(o.objectId,i);check(f&&f.stage===i&&f.name===list[i].name,key+' guided flow');}
 }
 for(const bad of [-1,n,1.5,NaN])check(G.playControls(o,bad)===null,o.objectId+' invalid stage');
 check(G.stepIndex(o,0,'unknown')===null,o.objectId+' invalid command');
}
for(const [x,y,expected] of [[-80,12,'swipe-next'],[80,12,'swipe-previous'],[-48,0,'swipe-next'],[47,0,null],[80,90,null],[0,100,null],[NaN,1,null],[50,34,null]])check(G.swipeCommand(x,y)===expected,'swipe '+x+','+y);
check(C.key==='manabitane.s58.progress.v1','unchanged save key');
console.log(checks+' checks passed; '+stageCount+' model stages');
