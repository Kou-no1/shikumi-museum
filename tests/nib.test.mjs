import assert from 'node:assert/strict';
import {sample} from '../lab3d/nib-model.mjs';
import {buildNib} from '../lab3d/nib-geometry.mjs';
import * as T from '../lab3d/vendor/three.module.min.js';
const ink=buildNib(T,sample('ink',0),'standard'),pencil=buildNib(T,sample('pencil',0),'standard');
for(let i=0;i<=100;i++){
 const t=i/100;
 const a=sample('ink',t),b=sample('ink',t,'lift'),c=sample('ink',t,'dry');
 assert.equal(Math.abs(a.angle),a.distance);
 assert.equal(a.trace,a.distance);assert.equal(b.trace,0);assert.equal(b.angle,0);
 assert.equal(c.trace,0);assert.equal(c.angle,a.angle);
 const p=sample('pencil',t);
 assert.equal(p.feed,Math.min(1,t*4));
 if(t===1)assert.equal(p.jaw+p.gap,0);
 ink.userData.pose(a);pencil.userData.pose(p);
}
for(const model of [ink,pencil]){
 let triangles=0;
 model.traverse(o=>{if(o.geometry)triangles+=(o.geometry.index||o.geometry.attributes.position).count/3;});
 assert.ok(triangles>0&&triangles<50000);
 console.log(model.userData.ink?'ink':'pencil',triangles,'triangles');
}
