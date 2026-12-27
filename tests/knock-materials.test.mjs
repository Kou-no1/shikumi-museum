import assert from 'node:assert/strict';
import * as T from '../lab3d/runtime3d/three.module.min.js';
import {buildPen} from '../lab3d/knock-geometry.mjs';
import {start,change,pose} from '../lab3d/knock-model.mjs';
const created=[],disposed=[];
class TrackedStandard extends T.MeshStandardMaterial {
 constructor(options){super(options);created.push(this);}
 dispose(){disposed.push(this);super.dispose();}
}
const pen=buildPen({...T,MeshStandardMaterial:TrackedStandard}),meshes=[];
pen.traverse(o=>{if(o.isMesh&&o.userData.partId)meshes.push(o);});
assert.equal(created.length,meshes.length);
const expected={spring:[0xb09060,50,0xffb23e],cone:[0x999999,70,0xc5e5ed],ball:[0xffffff,80,0xc5e5ed]};
const actual=[],replaced=[];
for(let i=0;i<meshes.length;i++){
 const y=meshes[i],m=y.material,n=created[i];
 assert.equal(m.color.getHex(),n.color.getHex());assert.equal(m.side,n.side);
 assert.equal(m.side,T.DoubleSide);assert.equal(m.toneMapped,n.toneMapped);
 assert.equal(m.envMap,null);assert.equal(y.castShadow,false);assert.equal(y.receiveShadow,false);
 const key=y.parent.name==='spring'&&y.geometry.type==='TubeGeometry'?'spring':
  y.parent.name==='refill'&&y.geometry.type==='SphereGeometry'?'ball':
  y.parent.name==='refill'&&y.geometry.type==='CylinderGeometry'&&Math.abs(y.position.x-7.185)<1e-8?'cone':null;
 if(key){actual.push(key);replaced.push(n);assert.equal(m.type,'MeshPhongMaterial');assert.deepEqual([m.specular.getHex(),m.shininess,m.color.getHex()],expected[key]);}
 else{assert.equal(m,n);assert.equal(m.type,'MeshStandardMaterial');assert.equal(m.roughness,.32);assert.equal(m.metalness,.24);}
}
assert.deepEqual(actual.sort(),Object.keys(expected).sort());
assert.deepEqual(disposed,replaced);
const spring=pen.getObjectByName('spring').children[0],marker=spring.children[0];
assert.equal(marker.material.type,'MeshBasicMaterial');assert.equal(marker.visible,false);assert.equal(marker.userData.partId,undefined);
const intersections=[];marker.raycast(null,intersections);assert.deepEqual(intersections,[]);
const states=[start(),change(start(),'part','spring'),change(start(),'hold'),change(start(),'remove'),change(start(),'view','apart'),change(start(),'part','rotor')];
for(const state of states){
 pen.userData.pose(pose(state));
 assert.equal(marker.visible,state.part==='spring');
 for(const mesh of meshes){
  const id=mesh.userData.partId;
  assert.equal(mesh.material.emissive.getHex(),id===state.part?(id==='spring'?0x805020:0x464219):0);
 }
}
console.log('Knock: only 3 Phong materials, colors/side retained, replaced materials disposed, selection marker isolated.');
