(function(g){'use strict';
// Read-only gallery observation: use the same reference stage as the existing lesson crop.
const D=typeof module==='object'?require('./data.js'):g.MUSEUM;
const A=typeof module==='object'?require('./assembly.js'):g.ASSEMBLY;
const G=typeof module==='object'?require('./gallery.js'):g.GALLERY;
function inspect(objectId,partId){
 const o=D.objects.find(o=>o.objectId===objectId),p=o?.parts.find(p=>p.partId===partId);
 if(!p)return null;
 const [width,height]=G.size(o),stage=objectId==='pulley-system'?1:0;
 const r=A.crop[objectId]?.[partId],region=Array.isArray(r)?r.slice():null;
 if(region&&(region.length!==4||!region.every(Number.isFinite)||region[0]<0||region[1]<0||region[2]<=0||region[3]<=0||region[0]+region[2]>width||region[1]+region[3]>height))throw RangeError('observation crop outside reference model');
 return {objectId,partId,stage,stageName:G.stages(o)[stage].name,width,height,region};
}
function layout(record,width,height,detail=false){
 if(!record||!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0||detail&&!record.region)throw RangeError('invalid observation viewport');
 const [x,y,w,h]=detail?record.region:[0,0,record.width,record.height],pad=detail?Math.min(width,height)*.045:Math.min(width,height)*.025;
 const scale=Math.min((width-2*pad)/w,(height-2*pad)/h),ox=(width-w*scale)/2-x*scale,oy=(height-h*scale)/2-y*scale;
 const bounds=r=>[ox+r[0]*scale,oy+r[1]*scale,r[2]*scale,r[3]*scale];
 return {scale,ox,oy,frame:record.region?bounds(record.region):null};
}
const api={inspect,layout};if(typeof module==='object')module.exports=api;else g.OBSERVATION=api;
})(globalThis);
