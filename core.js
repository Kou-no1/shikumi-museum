(function(g){'use strict';
const D=typeof module==='object'?require('./data.js'):g.MUSEUM;
const ids=new Set(D.objects.map(x=>x.objectId)); const key='manabitane.s58.progress.v1';
const fresh=()=>({schemaVersion:1,grade:null,last:null,unit:null,done:[],assembled:[],settings:{contrast:false,reading:true,detail:false,reduced:false}});
function valid(s){if(!s||s.schemaVersion!==1||!Array.isArray(s.done)||s.done.some(x=>!ids.has(x))||new Set(s.done).size!==s.done.length)return false;if(s.assembled!==undefined&&(!Array.isArray(s.assembled)||s.assembled.some(x=>!ids.has(x))||new Set(s.assembled).size!==s.assembled.length))return false;if(s.grade!==null&&!D.grades.some(x=>x[0]===s.grade))return false;if(s.last!==null&&!ids.has(s.last))return false;if(s.unit!==null&&!D.units.some(x=>x.id===s.unit))return false;return !!s.settings&&['contrast','reading','detail','reduced'].every(k=>typeof s.settings[k]==='boolean');}
function decode(text){const s=JSON.parse(text);if(!valid(s))throw Error('対応する記録形式ではありません');return {schemaVersion:1,grade:s.grade,last:s.last,unit:s.unit,done:[...s.done],assembled:[...(s.assembled||[])],settings:{contrast:s.settings.contrast,reading:s.settings.reading,detail:s.settings.detail,reduced:s.settings.reduced}};}
function gear(front,rear,turns){if(![front,rear].every(n=>Number.isInteger(n)&&n>=12&&n<=60)||!Number.isFinite(turns)||!Number.isInteger(turns*4)||turns<0||turns>12)throw RangeError('範囲外');return {ratio:front/rear,rearTurns:turns*front/rear,links:turns*front};}
// Distinct discrete stages: intake, compression, delivery. No measured pressure.
const pumpStages=[{id:'intake',name:'引く・吸い込む',piston:0.15,inlet:'開',outlet:'閉',flow:'外 → シリンダー',desc:'空気の部屋が広がり、外から空気が入る。'},{id:'compress',name:'押す・圧縮する',piston:0.52,inlet:'閉',outlet:'閉',flow:'まだ外へ出ない',desc:'部屋が狭くなり、閉じた空気の圧力が上がる。'},{id:'deliver',name:'さらに押す・送る',piston:0.80,inlet:'閉',outlet:'開',flow:'シリンダー → 送り先',desc:'送り先より圧力が高くなると出口の弁が開く。'}];
function recommend(grade,done){const units=D.units.filter(u=>u.gradeBands.includes(grade));const pool=units.flatMap(u=>u.contentIds);return pool.find(x=>!done.includes(x))||pool[0]||D.objects.find(o=>!done.includes(o.objectId))?.objectId||D.objects[0].objectId;}
const core={key,fresh,valid,decode,gear,pumpStages,recommend};if(typeof module==='object')module.exports=core;else g.CORE=core;
})(globalThis);
