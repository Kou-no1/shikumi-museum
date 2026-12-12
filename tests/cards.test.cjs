'use strict';
const A=require('node:assert/strict'),C=require('../cards-data.js'),D=require('../data.js'),N=require('../navigation.js');
const all=C.list();A.equal(all.length,102);A.equal(new Set(all.map(c=>c.code)).size,102);
A.equal(C.get('０１－０３').partId,'ball');A.equal(C.get('1-3').partId,'ball');A.equal(C.get('30-04').partId,'tail');
for(const invalid of [null,{},'00-01','01-04','31-01','__proto__','https://bad.test','01-03<script>'])A.equal(C.get(invalid),null);
const expected=D.objects.flatMap((o,i)=>o.parts.map((p,j)=>({code:String(i+1).padStart(2,'0')+'-'+String(j+1).padStart(2,'0'),objectId:o.objectId,partId:p.partId})));
A.deepEqual(all.map(({code,objectId,partId})=>({code,objectId,partId})),expected);
for(const c of all){A.equal(C.get(c.code).role,c.role);A.ok(C.search(c.code).some(x=>x.code===c.code));A.ok(N.parse(c.gallery.slice(2)));A.equal(N.parse(c.partView.slice(2)),'part-view:'+c.objectId+'~'+c.partId);A.ok(N.parse(c.quiz.slice(2)));A.ok(c.detail&&c.partReading);const clone=C.get(c.code);clone.role='changed';A.equal(C.get(c.code).role,c.role);}
A.ok(C.search('はさみ').every(x=>x.objectId==='scissors'));A.ok(C.search('モーター').length>1);
A.equal(Object.keys(C.labels).reduce((n,k)=>n+C.search('',k).length,0),102);A.deepEqual(C.search('','bad'),[]);
let checks=0;for(const k of ['all',...Object.keys(C.labels)])for(const n of [5,10])for(let seed=0;seed<200;seed++){const pool=C.search('',k).map(x=>x.code),a=C.deck(pool,n,seed);A.equal(a.length,Math.min(n,pool.length));A.equal(new Set(a).size,a.length);A.ok(a.every(x=>pool.includes(x)));A.deepEqual(a,C.deck(pool,n,seed));checks++;}
A.deepEqual(C.deck(['01-01','01-01','bad'],5,1),['01-01']);A.deepEqual(C.deck([],5,1),[]);A.deepEqual(C.deck(['01-01'],6,1),[]);
A.equal(C.pairs().length,6);A.equal(new Set(C.pairs().map(p=>p.id)).size,6);A.equal(C.pair('constructor'),null);
for(const p of C.pairs()){A.equal(p.cards.length,2);A.notEqual(p.cards[0].objectId,p.cards[1].objectId);A.ok(p.question&&p.answer);A.deepEqual(p.cards,p.codes.map(C.get));const c=C.pair(p.id);c.codes.pop();A.equal(C.pair(p.id).codes.length,2);}
console.log('Paper edition 1.0: 102 stable codes, 306 valid museum links, six comparison pairs and '+checks+' deterministic deck cases passed.');
