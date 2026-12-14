'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),C=require('../expansion-catalog-data.js'),E=require('../expansion-data.js'),D=require('../data.js'),P=require('../cards-data.js'),N=require('../navigation.js'),L=require('../docs/v1.2-exhibit-ledger.json');
cp.execFileSync(process.execPath,[path.join(__dirname,'../scripts/build-expansion-ledger.cjs'),'--check'],{stdio:'inherit'});
const rows=C.list();A.equal(rows.length,50);A.deepEqual(C.counts(),{all:50,published:30,prototype:20});A.deepEqual(rows.map(x=>x.no),Array.from({length:50},(_,i)=>i+1));A.equal(new Set(rows.map(x=>x.id)).size,50);
for(const r of rows){
 A.ok(r.themes.length&&r.themes.every(t=>Object.hasOwn(C.themes,t)));A.ok(Object.hasOwn(C.shelves,r.shelf));
 A.equal(C.search(String(r.no))[0].id,r.id);A.equal(C.search(String(r.no).padStart(2,'0'))[0].id,r.id);A.ok(C.search(r.reading).some(x=>x.id===r.id));
 if(r.status==='published'){A.ok(D.objects.some(x=>x.objectId===r.id));A.equal(P.list().find(x=>x.objectId===r.id).code.slice(0,2),String(r.no).padStart(2,'0'));A.ok(N.parse(r.link.slice(2)));A.ok(fs.existsSync(path.join(__dirname,'..',r.image)));}
 else{const l=L.items.find(x=>x.id===r.id);A.equal(r.image,null);A.equal(l.publicEligible,false);A.equal(E.get(r.id).no,r.no);A.equal(r.link,'expansion-preview.html?exhibit='+r.id);}
 const copy=C.get(r.id);copy.name='changed';copy.themes.length=0;A.notEqual(C.get(r.id).name,'changed');A.ok(C.get(r.id).themes.length);
}
for(const state of ['all','published','prototype'])for(const shelf of ['all',...Object.keys(C.shelves)])for(const theme of ['all',...Object.keys(C.themes)]){
 const expected=rows.filter(x=>(state==='all'||x.status===state)&&(shelf==='all'||x.shelf===shelf)&&(theme==='all'||x.themes.includes(theme)));
 A.deepEqual(C.search('',state,shelf,theme),expected);
}
A.equal(C.search('３１')[0].id,'tape-cutter');A.equal(C.search('しんごうき')[0].id,'traffic-signal');A.ok(C.search('ハサミ').some(x=>x.id==='scissors'));A.ok(C.search('てこ','prototype').some(x=>x.id==='hole-punch'));A.equal(C.search('摩擦 てーぷかったー','prototype')[0].id,'tape-cutter');
for(const [q,s,sh,t] of [['999','all','all','all'],['','__proto__','all','all'],['','all','constructor','all'],['','all','all','toString'],['<script>','all','all','all']])A.deepEqual(C.search(q,s,sh,t),[]);
A.equal(P.list().length,102);A.equal(N.entries().length,363);
for(const file of ['index.html','app.js','guide.html','cards.html','classroom.html','sw.js','data.js','navigation.js','manifest.webmanifest']){const s=fs.readFileSync(path.join(__dirname,'..',file),'utf8');A.ok(!/expansion-(catalog|preview|ledger)/.test(s),file+' must not register prototype');}
console.log('Expansion catalog: 50 stable entries (30 published, 20 prototype), all links, 105 filter combinations, search, source ledger and release isolation passed.');
