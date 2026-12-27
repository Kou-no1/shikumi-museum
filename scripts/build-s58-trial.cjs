'use strict';
// Explicit distribution allowlist. Do not ship development pages or review assets.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),A=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),base='https://local.invalid/shikumi-museum/',lab=base+'lab3d/';
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
// GitHub Pages' Jekyll pipeline skips these paths by default (including nested vendor).
function isPagesSafePath(p){
 return p.split('/').every(part=>part&&!['vendor','node_modules'].includes(part)&&!/^[_\.#]/.test(part)&&!part.endsWith('~'));
}
function list(){
 const self={registration:{scope:lab},addEventListener(){}};
 const parent=vm.runInNewContext(read('sw.js')+'\n;FILES',{self});
 const child=vm.runInNewContext(read('lab3d/sw.js')+'\n;[...core,...optional]',{self});
 const resolved=(p,origin)=>{const u=new URL(p,origin);A.ok(u.href.startsWith(base));return u.href.slice(base.length).replace(/\/$/,'/index.html')||'index.html';};
 const files=new Set([...parent.map(p=>resolved(p,base)),...child.map(p=>resolved(p,lab)), 'sw.js','lab3d/sw.js',
  'assets/banner/museum-web-credit-v281.mp4','assets/banner/museum-web-credit-v281.webm']);
 A.ok([...files].every(isPagesSafePath),'A trial asset would be excluded by GitHub Pages');
 const trial=require('../docs/s58-3d-trial.json');
 A.deepEqual([...files].filter(p=>p.startsWith('lab3d/')&&p.endsWith('.html')).sort(),[...trial.pages].sort());
 A.ok([...files].every(p=>!p.startsWith('docs/')&&!p.startsWith('tests/')&&!/^expansion-.*\.html$/.test(p)));
 const vendor=JSON.parse(read('lab3d/runtime3d/manifest.json'));A.equal(vendor.version,'0.180.0');A.equal(vendor.license,'MIT');
 for(const f of vendor.files){const p='lab3d/runtime3d/'+f.path;A.ok(files.has(p));A.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex'),f.sha256);}
 return [...files].sort();
}
function build(dest){
 dest=path.resolve(dest);A.ok(!dest.startsWith(root+path.sep)&&dest!==root,'output must be outside source');
 A.ok(!fs.existsSync(dest)||fs.readdirSync(dest).length===0,'output must be empty');
 const files=list();
 for(const p of files){const to=path.join(dest,p);fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(path.join(root,p),to);}
 console.log('Trial distribution: '+files.length+' allowlisted files; no development exhibit pages or review assets.');
 return files;
}
module.exports={list,build,isPagesSafePath};
if(require.main===module){A.ok(process.argv[2],'output directory required');build(process.argv[2]);}
