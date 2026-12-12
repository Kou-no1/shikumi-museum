'use strict';
const assert=require('node:assert/strict'),G=require('../guide-data.js'),D=require('../data.js'),N=require('../navigation.js');
const cards=G.list();assert.equal(cards.length,D.objects.length);assert.equal(cards.length,30);
assert.equal(new Set(cards.map(c=>c.id)).size,30);
let parts=0;
for(const c of cards){
 const o=D.objects.find(x=>x.objectId===c.id);
 assert.equal(c.question,o.question);assert.deepEqual(c.choices,o.choices);
 assert.ok(Number.isInteger(c.answer)&&c.answer>=0&&c.answer<c.choices.length,c.id+' valid answer');
 assert.deepEqual(c.sources,o.sources.map(s=>({title:s.title,url:s.url,checkedAt:s.checkedAt})));assert.ok(c.sources.length&&c.sources.every(s=>s.title&&/^https:\/\//.test(s.url)&&s.checkedAt));
 assert.equal(c.explanation,o.explanation);assert.equal(c.safety,o.safety);assert.ok(c.safety.trim());
 assert.deepEqual(c.parts,o.parts.map(p=>({id:p.partId,name:p.name,role:p.function})));parts+=c.parts.length;
 for(const [kind,url] of Object.entries(c.routes))assert.equal(N.parse(url.slice(2)),kind+':'+c.id);
 const copy=G.card(c.id);copy.choices[0]='changed';assert.notEqual(G.card(c.id).choices[0],'changed');
}
assert.equal(parts,102);
const plans=G.allPlans();assert.equal(plans.length,6);assert.equal(new Set(plans.map(p=>p.id)).size,6);
for(const p of plans){assert.equal(p.ids.length,3);assert.equal(new Set(p.ids).size,3);assert.ok(p.ids.every(id=>G.card(id)));assert.ok(p.goal&&p.talk&&p.level&&p.time);}
for(const v of [null,undefined,{},'../','constructor','__proto__','unknown']){assert.equal(G.card(v),null);assert.equal(G.selected(v).id,'ballpoint');}
assert.equal(G.plan('unknown'),null);
console.log('Guide: 30 exhibits, 102 parts, 120 registered links and 6 plans passed.');
