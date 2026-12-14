'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),P=require('../expansion-parts-data.js'),E=require('../expansion-data.js'),C=require('../cards-data.js'),N=require('../navigation.js');
const rows=P.list(),ex=P.exhibits();A.equal(ex.length,20);A.equal(rows.length,72);A.equal(new Set(rows.map(x=>x.id)).size,rows.length);
const counts=Object.fromEntries(Object.keys(P.kinds).map(k=>[k,rows.filter(x=>x.kind===k).length]));A.deepEqual(counts,{"physical":55,"feature":15,"person":2});
for(const d of ex){const e=E.get(d.id);A.deepEqual(P.search('',d.id).map(x=>x.name),e.parts);}
for(const p of rows){
 A.equal(p.id,p.exhibitId+'~'+p.elementId);A.equal(P.get(p.id).role,p.role);A.ok(P.search(p.reading,p.exhibitId).some(x=>x.id===p.id));A.ok(p.detail&&p.safety&&p.limit&&p.sources.length);
 A.equal(p.positionStatus,'text-only');A.equal(p.region,null);A.equal(p.publicEligible,false);A.equal(p.scientificApproval,false);A.equal(p.rightsApproval,false);A.equal(p.sourceStatus,'exhibit-reference-only');A.deepEqual(p.sources,E.get(p.exhibitId).sources);
 A.equal(p.model,'expansion-preview.html?exhibit='+p.exhibitId);A.equal(p.href,'expansion-parts.html?exhibit='+p.exhibitId+'&element='+p.elementId);
 const copy=P.get(p.id);copy.detail='changed';A.notEqual(P.get(p.id).detail,'changed');A.ok(!N.accepts('part-view:'+p.id));
}
for(const e of ['all',...ex.map(x=>x.id)])for(const k of ['all',...Object.keys(P.kinds)])A.deepEqual(P.search('',e,k),rows.filter(x=>(e==='all'||x.exhibitId===e)&&(k==='all'||x.kind===k)));
let s=P.fresh();A.deepEqual(P.counts(s),{total:72,seen:0,complete:0});
for(const [i,r] of rows.entries()){const next=P.discover(s,r.id);A.equal(s.seen.length,i);A.equal(next.seen.length,i+1);A.deepEqual(P.discover(next,r.id),next);s=next;}
A.deepEqual(P.counts(s),{total:72,seen:72,complete:20});A.equal(P.discover(s,'ballpoint~ball'),null);A.equal(P.discover({seen:['unknown']},rows[0].id),null);
A.deepEqual(P.search('','__proto__'),[]);A.deepEqual(P.search('','all','constructor'),[]);A.equal(P.get('ballpoint~ball'),null);A.ok(P.search('すいしょう').some(x=>x.id==='clock~quartz'));
A.equal(C.list().length,102);A.equal(N.entries().length,363);
for(const file of ['index.html','app.js','guide.html','cards.html','classroom.html','sw.js','data.js','navigation.js','manifest.webmanifest','core.js']){
 const t=fs.readFileSync(path.join(__dirname,'..',file),'utf8');A.ok(!/expansion-parts/.test(t),file+' must not register draft parts');
}
console.log('Expansion parts: 20 exhibits, 72 stable candidate elements (55 physical, 15 feature, 2 person), 84 filter combinations, exact source mapping, session deduplication, existing registry isolation passed.');
