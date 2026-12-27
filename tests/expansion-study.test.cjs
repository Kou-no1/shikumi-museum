'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),T=require('../expansion-study-data.js'),P=require('../expansion-parts-data.js'),E=require('../expansion-data.js'),C=require('../cards-data.js'),N=require('../navigation.js');
A.equal(T.pool('cards').length,72);A.equal(T.pool('quiz').length,20);
let sessions=0,questions=0;
for(const mode of ['cards','quiz'])for(const ex of ['all',...T.exhibits().map(e=>e.id)])for(const count of [5,10,'all'])for(let seed=0;seed<8;seed++){
 let s=T.create(mode,ex,count,seed);A.ok(T.valid(s));A.deepEqual(s,T.create(mode,ex,count,seed));A.equal(new Set(s.ids).size,s.ids.length);
 A.equal(s.ids.length,count==='all'?T.pool(mode,ex).length:Math.min(count,T.pool(mode,ex).length));
 while(s.index<s.ids.length){const v=T.view(s);A.equal(v.answer,null);A.equal(v.detail,null);A.equal(v.model,null);A.equal(T.act(s,'next',true),null);
 const old=JSON.stringify(s);let next;
 if(mode==='cards'){const p=P.get(v.id);next=T.act(s,'reveal');A.equal(T.view(next).answer,p.role);A.equal(T.act(next,'reveal'),null);}
 else{const q=E.get(v.id);A.deepEqual(v.choices.map(o=>o.index).sort(),[0,1,2]);A.equal(T.act(s,'answer',99),null);const choice=(q.correct+(s.index%2))%3;next=T.act(s,'answer',choice);A.equal(T.view(next).correct,q.correct);A.equal(T.view(next).answer,q.choices[q.correct]);}
 A.equal(JSON.stringify(s),old);A.ok(T.valid(next));s=T.act(next,'next',mode==='cards'?s.index%2===0:undefined);A.ok(T.valid(s));questions++;}
 const v=T.view(s);A.equal(v.done,true);A.equal(v.ok+v.retry,v.total);const retry=T.act(s,'retry');if(v.retry){A.deepEqual(retry.ids,s.results.filter(r=>!r.ok).map(r=>r.id));A.equal(T.view(retry).answer,null);}else A.equal(retry,null);sessions++;
}
for(const e of T.exhibits()){const a=T.sheet(e.id,'learner'),b=T.sheet(e.id,'teacher'),q=E.get(e.id);A.ok(!Object.hasOwn(a,'key'));A.deepEqual(a.choices,q.choices);A.equal(b.key.correct,q.correct);A.equal(b.key.reason,q.reason);A.deepEqual(b.key.observations,q.conditions.map((c,i)=>({condition:c,description:E.model(e.id,i).description})));A.ok(P.search('',e.id).some(p=>p.name===a.element.name&&p.role===b.key.elementRole));A.deepEqual(b.key.sources,q.sources);}
A.equal(T.sheet('unknown','learner'),null);A.equal(T.create('bad','all',5,1),null);A.equal(T.create('cards','constructor',5,1),null);A.equal(T.create('quiz','all',6,1),null);A.equal(T.create('quiz','all',5,-1),null);
A.equal(C.list().length,102);A.equal(N.entries().length,363);for(const file of ['index.html','app.js','guide.html','cards.html','classroom.html','sw.js','data.js','navigation.js','manifest.webmanifest','core.js'])A.ok(!/expansion-(study|worksheets)/.test(fs.readFileSync(path.join(__dirname,'..',file),'utf8')),file);
console.log('Expansion study: 72 cards, 20 source questions, '+sessions+' sessions / '+questions+' questions, retry and answer gates, 40 worksheet modes, existing registry isolation passed.');
