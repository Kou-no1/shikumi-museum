'use strict';
// A conservative local-only preflight, not a full Khronos validator or publication approval.
// No network, upload, file mutations or browser loading. Geometry-only GLB 2.0 subset.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),ledger=require('../docs/s58-glb-intake-v29.json');
const assert=(v,m)=>{if(!v)throw Error(m);};
const natural=x=>Number.isInteger(x)&&x>=0;
function auditLedger(doc=ledger){
 assert(doc.schemaVersion===1&&doc.policy==='geometry-only-preflight-v1','ledger schema');
 assert(doc.maxBytes===2000000&&doc.maxTriangles===50000&&doc.maxNodes===256,'budget');
 assert(Array.isArray(doc.entries)&&doc.entries.length===7&&new Set(doc.entries.map(e=>e.id)).size===7,'seven candidates');
 for(const e of doc.entries){assert(/^S58-3D-GLB-00[1-7]$/.test(e.assetId),'asset id');assert(Array.isArray(e.requiredNodes)&&e.requiredNodes.length>0&&new Set(e.requiredNodes).size===e.requiredNodes.length&&e.requiredNodes.every(s=>typeof s==='string'&&/^[a-z][a-z0-9-]*$/.test(s)),'part map');
  assert(e.status==='not-received'&&e.file===null&&e.sha256===null&&e.author===null&&e.licenseEvidence===null&&e.publicEligible===false,'unreceived gate');
  assert(['geometry','science','rights','accessibility','device'].every(k=>e.review[k]===false),'unreviewed gate');
 }return {candidates:doc.entries.length,received:0,publicEligible:0};
}
function inspect(buf,id){
 auditLedger();const entry=ledger.entries.find(e=>e.id===id);assert(entry,'unknown asset');
 assert(Buffer.isBuffer(buf)&&buf.length>=20&&buf.length<=ledger.maxBytes,'GLB byte budget');
 assert(buf.readUInt32LE(0)===0x46546c67&&buf.readUInt32LE(4)===2&&buf.readUInt32LE(8)===buf.length,'GLB header');
 let off=12;const chunks=[];
 while(off<buf.length){assert(off+8<=buf.length,'chunk header');const size=buf.readUInt32LE(off),type=buf.readUInt32LE(off+4);off+=8;assert(size%4===0&&size>0&&off+size<=buf.length,'chunk range');chunks.push({type,bytes:buf.subarray(off,off+size)});off+=size;}
 assert(chunks.length===2&&chunks[0].type===0x4e4f534a&&chunks[1].type===0x004e4942,'only JSON + BIN permitted');
 let d;try{d=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(chunks[0].bytes));}catch{throw Error('invalid GLB JSON');}
 const bin=chunks[1].bytes;assert(d&&d.asset?.version==='2.0'&&(!d.asset.minVersion||d.asset.minVersion==='2.0'),'glTF asset version');
 function scan(o,depth=0){assert(depth<=48,'JSON depth');if(o&&typeof o==='object')for(const [k,v] of Object.entries(o)){assert(k!=='uri','external/data URI forbidden');assert(k!=='extensions'&&k!=='extensionsUsed'&&k!=='extensionsRequired','extensions need separate review');scan(v,depth+1);}}
 scan(d);
 for(const k of ['images','textures','skins','animations','cameras'])assert(d[k]===undefined||Array.isArray(d[k])&&d[k].length===0,k+' not supported by geometry-only v1');
 assert(Array.isArray(d.buffers)&&d.buffers.length===1&&natural(d.buffers[0].byteLength)&&d.buffers[0].byteLength>0&&d.buffers[0].byteLength<=bin.length&&bin.length-d.buffers[0].byteLength<=3,'embedded buffer');
 const bytes=d.buffers[0].byteLength;
 for(let i=bytes;i<bin.length;i++)assert(bin[i]===0,'BIN padding');
 const views=d.bufferViews,acc=d.accessors,meshes=d.meshes,nodes=d.nodes,scenes=d.scenes;
 for(const [v,name] of [[views,'views'],[acc,'accessors'],[meshes,'meshes'],[nodes,'nodes'],[scenes,'scenes']])assert(Array.isArray(v)&&v.length>0,name+' required');
 assert(nodes.length<=ledger.maxNodes&&views.length<=1024&&acc.length<=2048&&meshes.length<=256&&scenes.length===1&&d.scene===0,'scene/node budget');
 const get=(a,i,label)=>{assert(natural(i)&&i<a.length,label+' index');return a[i];};
 for(const v of views){const start=v.byteOffset??0;assert(v.buffer===0&&natural(start)&&natural(v.byteLength)&&v.byteLength>0&&start+v.byteLength<=bytes,'bufferView bounds');if(v.byteStride!==undefined)assert(natural(v.byteStride)&&v.byteStride>=4&&v.byteStride<=252&&v.byteStride%4===0,'stride');}
 const comps={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4},dims={SCALAR:1,VEC2:2,VEC3:3,VEC4:4},info=[];
 for(const a of acc){const v=get(views,a.bufferView,'accessor view'),n=comps[a.componentType],dim=dims[a.type],start=a.byteOffset??0;assert(n&&dim&&!a.sparse&&natural(a.count)&&a.count>0&&a.count<=150000&&natural(start),'accessor layout');const stride=v.byteStride??n*dim,absolute=(v.byteOffset??0)+start;assert(stride>=n*dim&&stride%n===0&&absolute%n===0&&start+(a.count-1)*stride+n*dim<=v.byteLength,'accessor bounds');info.push({a,v,stride,absolute,n,dim});}
 let meshTris=[];
 for(const mesh of meshes){assert(Array.isArray(mesh.primitives)&&mesh.primitives.length>0&&mesh.primitives.length<=32,'primitives');let sum=0;
  assert(!mesh.weights,'morph targets');
  for(const p of mesh.primitives){
   assert((p.mode??4)===4&&!p.targets,'triangles only');const pos=get(info,p.attributes?.POSITION,'POSITION');assert(pos.a.type==='VEC3'&&pos.a.componentType===5126,'float position');let count=pos.a.count;
   for(let i=0;i<pos.a.count;i++)for(let j=0;j<3;j++)assert(Number.isFinite(bin.readFloatLE(pos.absolute+i*pos.stride+j*4)),'non-finite vertex');
   for(const k of Object.keys(p.attributes)){const a=get(info,p.attributes[k],k);assert(a.a.count===pos.a.count,'attribute count');}
   if(p.indices!==undefined){const ix=get(info,p.indices,'indices');assert(ix.a.type==='SCALAR'&&[5121,5123,5125].includes(ix.a.componentType),'index format');count=ix.a.count;for(let i=0;i<count;i++){const at=ix.absolute+i*ix.stride,v=ix.n===1?bin.readUInt8(at):ix.n===2?bin.readUInt16LE(at):bin.readUInt32LE(at);assert(v<pos.a.count,'vertex index bounds');}}
   assert(count%3===0,'triangle count');sum+=count/3;assert(sum<=ledger.maxTriangles,'mesh budget');
  }meshTris.push(sum);
 }
 const names=new Map(),visited=new Set(),active=new Set();let triangles=0;
 function visit(i){const n=get(nodes,i,'node');assert(!visited.has(i)&&!active.has(i),'node cycle or shared parent');active.add(i);visited.add(i);
  assert(!n.skin&&!n.weights&&n.camera===undefined,'node unsupported');if(n.name!==undefined){assert(typeof n.name==='string'&&n.name.length<=128,'node name');if(names.has(n.name))names.set(n.name,-1);else names.set(n.name,i);}
  for(const [k,len] of [['translation',3],['rotation',4],['scale',3],['matrix',16]])if(n[k]!==undefined)assert(Array.isArray(n[k])&&n[k].length===len&&n[k].every(Number.isFinite),'node transform');
  let hasMesh=false;if(n.mesh!==undefined){triangles+=get(meshTris,n.mesh,'mesh');assert(triangles<=ledger.maxTriangles,'scene triangle budget');hasMesh=true;}
  const kids=n.children??[];assert(Array.isArray(kids),'node children');for(const child of kids)hasMesh=visit(child)||hasMesh;active.delete(i);return hasMesh;
 }
 const roots=scenes[0].nodes;assert(Array.isArray(roots)&&roots.length>0,'scene roots');for(const i of roots)visit(i);
 assert(visited.size===nodes.length&&triangles>0,'unreachable or empty geometry');
 function hasMesh(i){return nodes[i].mesh!==undefined||(nodes[i].children??[]).some(hasMesh);}
 for(const name of entry.requiredNodes){assert(names.has(name)&&names.get(name)>=0,'required unique node '+name);assert(hasMesh(names.get(name)),'required node without geometry '+name);}
 return {assetId:entry.assetId,id,bytes:buf.length,triangles,nodes:visited.size,requiredNodes:entry.requiredNodes.slice(),sha256:crypto.createHash('sha256').update(buf).digest('hex'),technicalPreflight:'pass-geometry-subset-only',publicEligible:false,humanReviewRequired:true};
}
if(require.main===module){try{const [arg,id,file]=process.argv.slice(2);if(arg==='--manifest'&&id===undefined)console.log(JSON.stringify(auditLedger(),null,2));else if(arg==='--inspect'&&id&&file){const abs=path.resolve(file);assert(path.extname(abs).toLowerCase()==='.glb','GLB file required');const stat=fs.statSync(abs);assert(stat.isFile()&&stat.size<=ledger.maxBytes,'file budget');console.log(JSON.stringify(inspect(fs.readFileSync(abs),id),null,2));}else throw Error('Usage: --manifest OR --inspect <exhibitId> <local.glb>');}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={inspect,auditLedger};
