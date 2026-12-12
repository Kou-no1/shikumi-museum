'use strict';
// Release-time byte verification. Does not certify scientific content or rights.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const D=require('../data.js'),V=require('../visual-assets.js'),P=require('../docs/visual-production-plan.json');
function dimensions(buf){
 if(buf.length<20||buf.toString('ascii',0,4)!=='RIFF'||buf.toString('ascii',8,12)!=='WEBP'||buf.readUInt32LE(4)+8!==buf.length)throw Error('invalid WebP container');
 let pos=12,result=null,hasImage=false;
 while(pos+8<=buf.length){
  const kind=buf.toString('ascii',pos,pos+4),size=buf.readUInt32LE(pos+4),s=pos+8,e=s+size;
  if(e>buf.length||e+(size%2)>buf.length)throw Error('truncated WebP chunk');
  if(kind==='VP8X'&&size>=10){if(buf[s]&2)throw Error('animated WebP not supported');result=[1+buf.readUIntLE(s+4,3),1+buf.readUIntLE(s+7,3)];}
  else if(kind==='VP8L'&&size>=5&&buf[s]===0x2f){const bits=buf.readUInt32LE(s+1);const shape=[(bits&0x3fff)+1,((bits>>>14)&0x3fff)+1];if(result&&(result[0]!==shape[0]||result[1]!==shape[1]))throw Error('inconsistent dimensions');result=shape;hasImage=true;}
  else if(kind==='VP8 '&&size>=10&&buf[s+3]===0x9d&&buf[s+4]===1&&buf[s+5]===0x2a){const shape=[buf.readUInt16LE(s+6)&0x3fff,buf.readUInt16LE(s+8)&0x3fff];if(result&&(result[0]!==shape[0]||result[1]!==shape[1]))throw Error('inconsistent dimensions');result=shape;hasImage=true;}
  pos=e+(size%2);
 }
 if(!hasImage||!result||!result.every(n=>n>0)||pos!==buf.length)throw Error('missing or invalid WebP dimensions');
 return result;
}
function verify(root=path.resolve(__dirname,'..')){
 const uses=['cutaway','exploded','macro'],expected=new Set(),audit=V.auditPlan(P),errors=audit.errors.slice();let checked=0,exteriorChecked=0;
 for(const o of D.objects)for(const r of V.get(o.objectId)){
  if(!r.ready)continue;
  const a=r.asset,p=a.filePath,internal=uses.includes(r.use);
  if(internal)expected.add(p);
  try{if(internal&&!V.approved(a,o.objectId,r.use))throw Error('review metadata invalid');
   if(!internal&&(r.use!=='exterior'||p!=='assets/exterior/'+o.objectId+'.webp'))throw Error('invalid exterior path');
   const file=path.join(root,p),resolved=fs.realpathSync(file),safeRoot=fs.realpathSync(root);
   if(!resolved.startsWith(safeRoot+path.sep)||!fs.statSync(resolved).isFile())throw Error('invalid asset path');
   const b=fs.readFileSync(resolved),hash=crypto.createHash('sha256').update(b).digest('hex'),[w,h]=dimensions(b);
   if(hash!==a.sha256||w!==a.widthPx||h!==a.heightPx)throw Error('hash/dimensions mismatch');
   if(internal)checked++;else exteriorChecked++;
  }catch(e){errors.push(p+': '+e.message);}
 }
 for(const use of uses){const dir=path.join(root,'assets',use);if(!fs.existsSync(dir))continue;for(const name of fs.readdirSync(dir)){const p='assets/'+use+'/'+name;if(!expected.has(p))errors.push('unregistered internal asset: '+p);}}
 return {checked,exteriorChecked,ledgerSlots:audit.checked,errors};
}
if(require.main===module){const r=verify();console.log(JSON.stringify(r));if(r.errors.length)process.exitCode=1;}
module.exports={dimensions,verify};
