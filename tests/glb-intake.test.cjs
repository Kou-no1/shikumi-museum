'use strict';
const A=require('node:assert/strict'),G=require('../scripts/check-s58-glb.cjs'),ledger=require('../docs/s58-glb-intake-v29.json');
A.deepEqual(G.auditLedger(),{candidates:7,received:0,publicEligible:0});
const good=()=>({asset:{version:'2.0'},buffers:[{byteLength:36}],bufferViews:[{buffer:0,byteLength:36}],accessors:[{bufferView:0,componentType:5126,count:3,type:'VEC3'}],meshes:[{primitives:[{attributes:{POSITION:0}}]}],nodes:[{name:'reservoir',mesh:0},{name:'tip',mesh:0},{name:'ball',mesh:0}],scenes:[{nodes:[0,1,2]}],scene:0});
function glb(d=good(),binary=Buffer.alloc(36)){const j=Buffer.from(JSON.stringify(d)),json=Buffer.concat([j,Buffer.alloc((4-j.length%4)%4,32)]),bin=Buffer.concat([binary,Buffer.alloc((4-binary.length%4)%4)]),out=Buffer.alloc(28+json.length+bin.length);out.writeUInt32LE(0x46546c67,0);out.writeUInt32LE(2,4);out.writeUInt32LE(out.length,8);out.writeUInt32LE(json.length,12);out.writeUInt32LE(0x4e4f534a,16);json.copy(out,20);let o=20+json.length;out.writeUInt32LE(bin.length,o);out.writeUInt32LE(0x004e4942,o+4);bin.copy(out,o+8);return out;}
const result=G.inspect(glb(),'ballpoint');A.equal(result.triangles,3);A.equal(result.nodes,3);A.equal(result.publicEligible,false);A.equal(result.sha256.length,64);
let rejected=0;
for(const mutate of [
 d=>{d.buffers[0].uri='https://example.invalid/a.bin';},d=>{d.nodes[2].name='wrong';},d=>{d.nodes[2].name='tip';},d=>{d.nodes[0].children=[0];},d=>{d.nodes[0].children=[1];},d=>{d.accessors[0].count=30000;},d=>{d.bufferViews[0].byteOffset=40;},d=>{d.meshes[0].primitives[0].mode=1;},d=>{d.asset.version='1.0';},d=>{d.extensionsUsed=['KHR_draco_mesh_compression'];},d=>{d.images=[{bufferView:0,mimeType:'image/png'}];},d=>{d.animations=[{}];},d=>{d.nodes[0].mesh=9;},d=>{d.nodes[0].translation=[0,0];},d=>{d.scenes[0].nodes=[0,1];}
]){const d=good();mutate(d);A.throws(()=>G.inspect(glb(d),'ballpoint'));rejected++;}
const malformed=glb();malformed.writeUInt32LE(999,8);A.throws(()=>G.inspect(malformed,'ballpoint'));rejected++;
A.throws(()=>G.inspect(Buffer.alloc(2000001),'ballpoint'));rejected++;
A.throws(()=>G.inspect(glb(),'zipper'));rejected++;
const nonfinite=Buffer.alloc(36);nonfinite.writeFloatLE(Infinity);A.throws(()=>G.inspect(glb(good(),nonfinite),'ballpoint'));rejected++;
const unreviewed=JSON.parse(JSON.stringify(ledger));unreviewed.entries[0].publicEligible=true;A.throws(()=>G.auditLedger(unreviewed));rejected++;
console.log('S58 GLB preflight: 7 unreceived candidates, synthetic geometry fixture passed, '+rejected+' rejected invalid/unsupported/publication cases. No real assets loaded.');
