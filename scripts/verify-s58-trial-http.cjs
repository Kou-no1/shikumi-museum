'use strict';
// Run after deployment, against the actual published directory, not the source tree.
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
async function verify(base,source,sourceCommit){
 const u=new URL(base);A.ok(['http:','https:'].includes(u.protocol)&&u.pathname.endsWith('/')&&!u.search&&!u.hash,'use the published directory URL ending in /');
 A.match(sourceCommit,/^[0-9a-f]{40}$/,'expected full S58 sourceCommit');
 const version=fs.readFileSync(path.join(source,'index.html'),'utf8').match(/S58\s*\/\s*v([^<\s]+)/)?.[1];
 A.ok(version,'missing S58 version in local index.html');
 const metadata='deployment-info.json';
 const live=await fetch(new URL(metadata,u),{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(30000)});
 A.equal(live.status,200,metadata+' HTTP status');
 const info=await live.json();
 A.equal(info.sourceCommit,sourceCommit,metadata+' sourceCommit');
 A.equal(info.version,version,metadata+' version');
 const dir='lab3d/runtime3d/',manifest=JSON.parse(fs.readFileSync(path.join(source,dir,'manifest.json'),'utf8'));
 const paths=['lab3d/engine.mjs','lab3d/sw.js','sw.js',dir+'manifest.json',...manifest.files.map(f=>dir+f.path)];
 for(const file of paths){
  const expected=sha(fs.readFileSync(path.join(source,file)));
  const response=await fetch(new URL(file,u),{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(30000)});
  A.equal(response.status,200,file+' HTTP status');
  if(/\.m?js$/.test(file))A.match(response.headers.get('content-type')||'',/javascript|ecmascript/i,file+' MIME');
  A.equal(sha(Buffer.from(await response.arrayBuffer())),expected,file+' SHA256');
 }
 return [metadata,...paths];
}
module.exports={verify};
if(require.main===module){
 A.ok(process.argv[2],'pass the published directory URL');
 verify(process.argv[2],root,process.argv[3]).then(paths=>console.log(paths.length+' live files: sourceCommit, version, HTTP status, JavaScript MIME and SHA256 passed')).catch(e=>{console.error(e);process.exitCode=1;});
}
