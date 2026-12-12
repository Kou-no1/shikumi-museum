'use strict';
const A=require('node:assert/strict'),T=require('../classroom-data.js'),C=require('../cards-data.js');let checks=0;
for(const mode of ['name','role','compare'])for(const shelf of ['all',...Object.keys(C.labels)])for(const count of [5,10])for(let seed=0;seed<100;seed++){
 let s=T.create(mode,shelf,count,seed);A.ok(T.valid(s));A.equal(s.ids.length,mode==='compare'?6:Math.min(count,C.search('',shelf).length));A.deepEqual(s,T.create(mode,shelf,count,seed));A.equal(T.step(s,'prev'),null);
 for(let i=0;i<s.ids.length;i++){const q=T.question(s);A.equal(q.answer,null);A.equal(q.detail,null);A.ok(q.cards.every(c=>c.partView===null));if(mode==='role')A.equal(q.cards[0].partName,null);const shown=T.step(s,'reveal');A.ok(T.question(shown).answer);A.ok(T.question(shown).cards.every(c=>c.partView));A.equal(T.question(T.step(shown,'reveal')).answer,null);A.equal(s.revealed,false);s=T.step(shown,'next');A.equal(s.revealed,false);}
 A.equal(T.question(s),null);A.equal(T.step(s,'next'),null);A.equal(T.question(T.step(s,'prev')).answer,null);checks++;
}
for(const args of [['bad','all',5,1],['name','bad',5,1],['name','all',20,1],['name','all',5,-1]])A.equal(T.create(...args),null);
for(const s of [null,{}, {mode:'name',ids:['01-03'],index:1,revealed:true},{mode:'role',ids:['01-03','01-03'],index:0,revealed:false}]){A.equal(T.valid(s),false);A.equal(T.step(s,'next'),null);}
console.log('Classroom: '+checks+' deterministic sessions; all reveal, previous/next, answer redaction and boundary checks passed.');
