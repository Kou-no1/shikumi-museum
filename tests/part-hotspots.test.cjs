'use strict';
const D=require('../data.js'),O=require('../observation.js'),G=require('../gallery.js'),C=require('../core.js');
let checks=0,parts=0,located=0,omitted=0,overlaps=0;
const check=(ok,msg)=>{checks++;if(!ok)throw Error(msg);};
check(D.objects.length===30,'30 exhibits');
for(const o of D.objects){
 const records=O.regions(o.objectId);
 parts+=o.parts.length;
 located+=records.length;
 check(records.length>0,o.objectId+' reference regions');
 check(new Set(records.map(r=>r.partId)).size===records.length,o.objectId+' unique');
 for(const p of o.parts){
  const r=O.inspect(o.objectId,p.partId);
  const locatedPart=records.find(q=>q.partId===p.partId);
  check(Boolean(locatedPart)===Boolean(r.region),o.objectId+'/'+p.partId+' no invented regions');
  if(!r.region){omitted++;continue;}
  check(locatedPart.stage===(o.objectId==='pulley-system'?1:0),o.objectId+' reference stage');
 }
 for(const [w,h] of [[1240,760],[320,196],[640,440]]){
  const frames=O.viewportRegions(o.objectId,w,h);
  check(frames.length===records.length,o.objectId+' viewport count');
  for(const r of frames){
   const [x,y,rw,rh]=r.frame;
   check(x>=0&&y>=0&&x+rw<=w+1e-8&&y+rh<=h+1e-8,r.partId+' viewport bounds');
   const hits=O.hitRegions(o.objectId,x+rw/2,y+rh/2,w,h);
   check(hits.includes(r.partId),r.partId+' center hit');
   check(hits.every(id=>records.some(q=>q.partId===id)),r.partId+' known hits');
   const expected=frames.filter(f=>x+rw/2>=f.frame[0]&&x+rw/2<=f.frame[0]+f.frame[2]&&y+rh/2>=f.frame[1]&&y+rh/2<=f.frame[1]+f.frame[3]).map(f=>f.partId);
   check(JSON.stringify(hits)===JSON.stringify(expected),r.partId+' all overlaps');
   if(hits.length>1)overlaps++;
  }
  for(const [x,y] of [[-1,0],[w+1,0],[0,-1],[0,h+1],[NaN,0],[0,0]])check(O.hitRegions(o.objectId,x,y,w,h).length===0,o.objectId+' outside region');
 }
 check(O.viewportRegions(o.objectId,0,760).length===0,'zero viewport');
 check(O.viewportRegions(o.objectId,1240,NaN).length===0,'invalid viewport');
}
check(parts===102,'102 parts');
check(located+omitted===parts,'all parts accounted for');
check(omitted>0,'omitted part coverage');
check(overlaps>0,'overlap coverage');
check(O.regions('missing').length===0,'unknown exhibit');
check(O.hitRegions('missing',100,100,1240,760).length===0,'unknown hits');
check(C.key==='manabitane.s58.progress.v1','unchanged save key');
console.log(checks+' checks passed; '+located+' located, '+omitted+' description-only parts; '+overlaps+' overlapping center checks');
