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

const lit=buildNib(T,sample('ink',0),'standard',new T.Texture());
const meshes=root=>{const list=[];root.traverse(o=>{if(o.isMesh)list.push(o);});return list;};
const parts=meshes(lit);
assert.equal(parts.length,meshes(ink).length);
assert.ok([...meshes(ink),...meshes(pencil)].every(o=>!o.castShadow&&!o.receiveShadow&&o.material.toneMapped));
const balls=parts.filter(o=>o.material.metalness===1);
assert.equal(balls.length,1);
assert.equal(balls[0].userData.partId,'ball');
assert.ok(balls[0].castShadow&&balls[0].material.roughness<=.3&&balls[0].material.roughness>=.1);
const sheets=parts.filter(o=>o.receiveShadow);
assert.equal(sheets.length,1);
assert.ok(sheets[0].material.roughness>=.8);
const tube=parts.filter(o=>o.userData.partId==='reservoir'&&o.castShadow);
assert.ok(tube.length&&tube.every(o=>o.material.roughness>=.3&&o.material.roughness<=.5));
for(const o of parts){
 if(!o.castShadow&&!o.receiveShadow)assert.equal(o.material.toneMapped,false);
}
