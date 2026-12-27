import assert from 'node:assert/strict';
import {sample} from '../lab3d/nib-model.mjs';
import {buildNib} from '../lab3d/nib-geometry.mjs';
import * as T from '../lab3d/runtime3d/three.module.min.js';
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

const env=new T.Texture();
const original=buildNib(T,sample('ink',0),'standard');
const lit=buildNib(T,sample('ink',0),'standard',env);
const meshes=root=>{const list=[];root.traverse(o=>{if(o.isMesh)list.push(o);});return list;};
const parts=meshes(lit),plain=meshes(original);
const shadows=parts.filter(o=>o.material.userData.nibContactShadow);
assert.equal(shadows.length,1);
const shadow=shadows[0];
assert.equal(parts.length,plain.length+1);
assert.ok(parts.every(o=>!o.castShadow&&!o.receiveShadow));
assert.equal(shadow.userData.partId,undefined);
assert.equal(shadow.material.type,'MeshBasicMaterial');
assert.equal(shadow.material.map.colorSpace,T.NoColorSpace);
assert.equal(shadow.material.map.minFilter,T.LinearFilter);
assert.equal(shadow.material.map.magFilter,T.LinearFilter);
assert.equal(shadow.material.map.image.width,64);
assert.equal(shadow.material.map.image.height,64);
const values=o=>[o.material.color.getHex(),o.material.metalness,o.material.roughness,o.material.toneMapped,o.material.envMap];
const physical=parts.filter(o=>o!==shadow);
let metallic=0;
for(let i=0;i<plain.length;i++){
 const a=plain[i],b=physical[i];
 assert.equal(a.userData.partId,b.userData.partId);
 assert.equal(a.geometry.type,b.geometry.type);
 if(b.material.envMap){
  metallic++;
  assert.equal(b.material.envMap,env);
  if(b.userData.partId==='tip'){
   assert.equal(b.material.metalness,.62);assert.equal(b.material.roughness,.32);assert.equal(b.material.envMapIntensity,.7);
  }else{
   assert.equal(b.userData.partId,'ball');assert.equal(b.material.metalness,1);assert.equal(b.material.roughness,.34);assert.equal(b.material.envMapIntensity,.45);
  }
 }else assert.deepEqual(values(a),values(b));
}
assert.equal(metallic,4);
const pencilLit=buildNib(T,sample('pencil',0),'standard',env);
assert.deepEqual(meshes(pencilLit).map(values),meshes(pencil).map(values));
// Only the contact shadow follows lift and the visibility of the paper.
for(const [condition,apart] of [['write',false],['lift',false],['dry',false],['write',true]]){
 const state=sample('ink',1,condition,apart,'ball');
 lit.userData.pose(state);
 assert.equal(shadow.material.opacity,1-state.lift);
 assert.equal(shadow.parent.visible,!apart);
}
