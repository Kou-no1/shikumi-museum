import assert from 'node:assert/strict';
import * as T from '../lab3d/vendor/three.module.min.js';
import {buildPen} from '../lab3d/knock-geometry.mjs';
import {start,change,pose} from '../lab3d/knock-model.mjs';
const env=new T.Texture(),plain=buildPen(T),lit=buildPen(T,null,'standard',env),meshes=r=>{const a=[];r.traverse(o=>{if(o.isMesh)a.push(o)});return a;};
const a=meshes(plain),b=meshes(lit);
assert.equal(a.length,b.length);
const expected={spring:[.65,.34,.70],cone:[.62,.32,.70],ball:[1,.34,.45]};
const actual=[];
for(let i=0;i<a.length;i++){
 const x=a[i],y=b[i],m=y.material,n=x.material;
 assert.equal(x.geometry.type,y.geometry.type);
 assert.deepEqual(x.geometry.parameters,y.geometry.parameters);
 assert.deepEqual(x.position.toArray(),y.position.toArray());assert.deepEqual(x.rotation.toArray(),y.rotation.toArray());
 assert.equal(x.userData.partId,y.userData.partId);
 assert.equal(m.type,'MeshStandardMaterial');assert.equal(m.color.getHex(),n.color.getHex());
 assert.equal(m.side,n.side);assert.equal(m.toneMapped,n.toneMapped);assert.equal(y.castShadow,false);assert.equal(y.receiveShadow,false);
 const key=y.parent.name==='spring'&&y.geometry.type==='TubeGeometry'?'spring':
  y.parent.name==='refill'&&y.geometry.type==='SphereGeometry'?'ball':
  y.parent.name==='refill'&&y.geometry.type==='CylinderGeometry'&&Math.abs(y.position.x-7.185)<1e-8?'cone':null;
 if(key){actual.push(key);assert.equal(m.envMap,env);assert.deepEqual([m.metalness,m.roughness,m.envMapIntensity],expected[key]);}
 else{assert.equal(m.envMap,null);assert.deepEqual([m.metalness,m.roughness,m.envMapIntensity],[n.metalness,n.roughness,n.envMapIntensity]);}
}
assert.deepEqual(actual.sort(),Object.keys(expected).sort());
const states=[start(),change(start(),'part','spring'),change(start(),'hold'),change(start(),'remove'),change(start(),'view','apart')];
for(const state of states){
 plain.userData.pose(pose(state));lit.userData.pose(pose(state));
 for(let i=0;i<a.length;i++)assert.equal(a[i].material.emissive.getHex(),b[i].material.emissive.getHex());
}
console.log('Knock: only spring, cone and ball reflect; geometry, colors and selection unchanged.');
