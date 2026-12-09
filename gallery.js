(function(g){'use strict';
// Gallery uses the same source-checked concept models as the lessons, not generated cutaways.
const C=typeof module==='object'?require('./core.js'):g.CORE,M=typeof module==='object'?require('./mechanisms.js'):g.MECHANISMS;
const gearStages=[{name:'回転前',desc:'前40歯、後ろ20歯の例。回転数はどちらも0。',turns:0},{name:'前を1/4回転',desc:'チェーンが10歯分進み、後ろは1/2回転。',turns:.25},{name:'前を1回転',desc:'チェーンが40歯分進み、後ろは2回転。',turns:1}];
function stages(o){if(!o)return [];if(o.model==='gear')return gearStages;if(o.model==='pump')return C.pumpStages;return M.models[o.objectId]||[];}
function state(o,i){const st=stages(o);if(!Number.isInteger(i)||i<0||i>=st.length)throw RangeError('展示の状態が範囲外です');return {front:40,rear:20,turns:o.model==='gear'?st[i].turns:0,pump:o.model==='pump'?i:0,motion:i};}
function size(o){return o.model==='gear'?[640,290]:o.model==='pump'?[600,430]:[620,340];}
function approvedCutaway(a){return Boolean(a&&a.use==='cutaway'&&a.reviewStatus==='approved-for-learning'&&a.rightsStatus==='cleared-for-app'&&a.sourceChecked===true&&a.filePath&&a.sha256&&/^[a-f0-9]{64}$/.test(a.sha256));}
const api={stages,state,size,approvedCutaway};if(typeof module==='object')module.exports=api;else g.GALLERY=api;
})(globalThis);
