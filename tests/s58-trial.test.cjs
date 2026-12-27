'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{list,build}=require('../scripts/build-s58-trial.cjs'),trial=require('../docs/s58-3d-trial.json');
A.equal(trial.status,'limited-trial');A.equal(trial.fullV12Release,false);A.equal(trial.models,9);
for(const p of ['index.html','app.js'])A.match(fs.readFileSync(path.join(__dirname,'..',p),'utf8'),/href="lab3d\/index.html">しくみの立体研究室（試験公開）/);
const files=list();A.ok(files.includes('lab3d/vendor/three.module.min.js'));A.ok(files.includes('lab3d/vendor/RoomEnvironment.js'));A.ok(files.includes('lab3d/offline.js'));
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'s58-trial-'));
try{A.deepEqual(build(temp),files);for(const p of files)A.ok(fs.statSync(path.join(temp,p)).isFile());for(const p of ['expansion-catalog.html','expansion-preview.html','docs','tests','lab3d/deps'])A.ok(!fs.existsSync(path.join(temp,p)),p);}finally{fs.rmSync(temp,{recursive:true,force:true});}
console.log('Limited trial distribution and existing production separation passed.');
