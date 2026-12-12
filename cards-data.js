(function(g){'use strict';
// Immutable paper edition 1.0 numbering. Never derive codes from future exhibit ordering.
const D=typeof module==='object'?require('./data.js'):g.MUSEUM;
const V1=`ballpoint:reservoir:tip:ball
mechanical-pencil:knock:chuck:ring:retainer
stapler:handle:driver:staple:clincher
zipper:slider:elements:tape
bicycle:front:chain:rear
hand-pump:piston:inlet:cylinder:outlet
umbrella:runner:stretcher:rib:shaft
scissors:grip:pivot:blade
music-box:spring:drum:comb:governor
fan:motor:blades:guard
camera:lens:sensor:processor
refrigerator:compressor:condenser:restriction:evaporator
spur-gears:driver-gear:driven-gear:shaft
pulley-system:fixed:moving:rope
hydraulic:input-piston:fluid:output-piston
motor:magnet:coil:shaft
generator:handle:magnet-coil:terminals
electromagnet:coil:core:poles
switch:contact:lever:insulator
vacuum:inlet:filter:fan:motor
hair-dryer:motor:fan:heater
speaker:magnet:coil:cone
washing-machine:motor:drum:supply:drain
rice-cooker:heater:pot:lid
electric-toothbrush:power:drive:head
pencil-sharpener:handle:ring-gear:cutter:tray
trigger-sprayer:piston:inlet:outlet:nozzle
microscope:illumination:stage:objective:eyepiece
telescope:objective:tube:eyepiece
belt-conveyor:motor:drive:belt:tail`.split('\n').map(x=>x.split(':'));
const labels={school:'学校の道具',home:'家の道具',town:'町の道具',factory:'工場のしくみ'};
const pad=n=>String(n).padStart(2,'0'),copy=x=>JSON.parse(JSON.stringify(x));
const cards=V1.flatMap(([id,...parts],i)=>{
 const o=D.objects.find(x=>x.objectId===id);if(!o)throw Error('Missing paper edition object '+id);
 return parts.map((pid,j)=>{const p=o.parts.find(x=>x.partId===pid);if(!p)throw Error('Missing paper edition part '+id+':'+pid);
 return {code:pad(i+1)+'-'+pad(j+1),objectId:id,partId:pid,objectName:o.name,objectReading:o.reading,partName:p.name,partReading:p.reading,role:p.function,detail:p.detail,shelf:o.shelf,shelfName:labels[o.shelf],image:'assets/exterior/'+id+'.webp',gallery:'./#/gallery/'+id,quiz:'./#/part-quiz/'+id,guide:'guide.html?object='+id};
 });
});
const byCode=new Map(cards.map(c=>[c.code,c]));
function norm(s){return typeof s==='string'?s.normalize('NFKC').trim().replace(/[‐‑‒–—−ー]/g,'-').toLowerCase():'';}
function code(s){const x=norm(s).match(/^(\d{1,2})\s*-\s*(\d{1,2})$/);return x?pad(Number(x[1]))+'-'+pad(Number(x[2])):null;}
function get(s){const c=byCode.get(code(s));return c?copy(c):null;}
function search(query='',shelf='all'){if(shelf!=='all'&&!Object.hasOwn(labels,shelf))return [];const q=norm(query).slice(0,80),exact=code(q);return cards.filter(c=>(shelf==='all'||c.shelf===shelf)&&(!q||(exact?c.code===exact:[c.code,c.objectName,c.objectReading,c.partName,c.partReading].some(x=>norm(x).includes(q))))).map(copy);}
function deck(codes,count,seed){if(!Array.isArray(codes)||![5,10].includes(count)||!Number.isInteger(seed)||seed<0||seed>0xffffffff)return [];
 const pool=[...new Set(codes.filter(x=>typeof x==='string'&&byCode.has(x)))];let s=seed>>>0;
 for(let i=pool.length-1;i>0;i--){s=(Math.imul(1664525,s)+1013904223)>>>0;const j=s%(i+1);[pool[i],pool[j]]=[pool[j],pool[i]];}return pool.slice(0,count);
}
const api={list:()=>cards.map(copy),get,search,deck,labels:{...labels}};if(typeof module==='object')module.exports=api;else g.S58CARDS=api;
})(globalThis);
