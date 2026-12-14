(function(g){'use strict';
// Development-only practice: all content inherits the prototype review status.
// Candidate IDs are not published paper-card codes. No persistent learning data.
const node=typeof module==='object',P=node?require('./expansion-parts-data.js'):g.S58EXPANSIONPARTS,E=node?require('./expansion-data.js'):g.S58EXPANSION;
const cards=P.list(),exhibits=P.exhibits(),byCard=new Map(cards.map(c=>[c.id,c])),byQuiz=new Map(exhibits.map(x=>[x.id,E.get(x.id)]));
const copy=x=>JSON.parse(JSON.stringify(x));
function shuffled(a,seed){let s=seed>>>0;const v=a.slice();for(let i=v.length-1;i>0;i--){s=(Math.imul(s,1664525)+1013904223)>>>0;const j=s%(i+1);[v[i],v[j]]=[v[j],v[i]];}return v;}
function pool(mode,exhibit='all'){
 if(exhibit!=='all'&&!byQuiz.has(exhibit))return [];
 if(mode==='cards')return cards.filter(x=>exhibit==='all'||x.exhibitId===exhibit).map(x=>x.id);
 if(mode==='quiz')return exhibits.filter(x=>exhibit==='all'||x.id===exhibit).map(x=>x.id);
 return [];
}
function item(mode,id){return mode==='cards'?byCard.get(id):mode==='quiz'?byQuiz.get(id):undefined;}
function validSeed(seed){return Number.isInteger(seed)&&seed>=0&&seed<=0xffffffff;}
function create(mode,exhibit,count,seed){
 if(![5,10,'all'].includes(count)||!validSeed(seed))return null;
 const p=pool(mode,exhibit);if(!p.length)return null;
 const ids=shuffled(p,seed).slice(0,count==='all'?p.length:count);
 return {mode,ids,index:0,seed,answer:null,revealed:false,results:[]};
}
function options(id,seed,index){const q=byQuiz.get(id);return q?shuffled(q.choices.map((text,i)=>({text,index:i})),(seed+Math.imul(index+1,2654435761))>>>0):[];}
function valid(s){
 if(!s||!['cards','quiz'].includes(s.mode)||!Array.isArray(s.ids)||!s.ids.length||new Set(s.ids).size!==s.ids.length||!s.ids.every(id=>!!item(s.mode,id))||!validSeed(s.seed)||!Number.isInteger(s.index)||s.index<0||s.index>s.ids.length||!Array.isArray(s.results)||s.results.length!==s.index||!s.results.every((r,i)=>r&&r.id===s.ids[i]&&typeof r.ok==='boolean')||typeof s.revealed!=='boolean')return false;
 if(s.index===s.ids.length)return s.answer===null&&!s.revealed;
 if(s.mode==='cards')return s.answer===null;
 return s.revealed?Number.isInteger(s.answer)&&options(s.ids[s.index],s.seed,s.index).some(o=>o.index===s.answer):s.answer===null;
}
function act(s,action,value){
 if(!valid(s))return null;
 const n=copy(s);
 if(action==='retry'&&s.index===s.ids.length){const ids=s.results.filter(x=>!x.ok).map(x=>x.id);return ids.length?{mode:s.mode,ids,index:0,seed:(s.seed+1)>>>0,answer:null,revealed:false,results:[]}:null;}
 if(s.index===s.ids.length)return null;
 if(s.mode==='cards'&&action==='reveal'&&!s.revealed){n.revealed=true;return n;}
 if(s.mode==='quiz'&&action==='answer'&&!s.revealed&&Number.isInteger(value)&&options(s.ids[s.index],s.seed,s.index).some(o=>o.index===value)){n.answer=value;n.revealed=true;return n;}
 if(action==='next'&&s.revealed){
  if(s.mode==='cards'&&typeof value!=='boolean')return null;
  const ok=s.mode==='cards'?value:s.answer===byQuiz.get(s.ids[s.index]).correct;
  n.results.push({id:s.ids[s.index],ok});n.index++;n.revealed=false;n.answer=null;return n;
 }
 return null;
}
function view(s){
 if(!valid(s))return null;
 if(s.index===s.ids.length)return {done:true,total:s.ids.length,ok:s.results.filter(x=>x.ok).length,retry:s.results.filter(x=>!x.ok).length,mode:s.mode};
 const id=s.ids[s.index],x=item(s.mode,id),base={done:false,mode:s.mode,index:s.index+1,total:s.ids.length,revealed:s.revealed,id};
 if(s.mode==='cards')return {...base,name:x.name,reading:x.reading,exhibit:x.exhibitName,kind:x.kindLabel,prompt:'この構成要素の働きは？',answer:s.revealed?x.role:null,detail:s.revealed?x.detail:null,link:s.revealed?x.href:null,model:s.revealed?x.model:null};
 return {...base,name:x.name,exhibit:x.name,prompt:x.question,choices:options(id,s.seed,s.index),answer:s.revealed?x.choices[x.correct]:null,selected:s.answer,correct:s.revealed?x.correct:null,detail:s.revealed?x.reason:null,model:s.revealed?'expansion-preview.html?exhibit='+id:null};
}
function sheet(id,mode){
 if(!['learner','teacher'].includes(mode))return null;const x=byQuiz.get(id);if(!x)return null;
 const elements=P.search('',id),featured=elements.find(p=>p.kind==='physical')||elements[0];
 const result={id,no:x.no,name:x.name,concept:x.concept,conditions:x.conditions.slice(),question:x.question,choices:x.choices.slice(),element:{name:featured.name,kind:featured.kindLabel},safety:x.safety,limit:x.limit,model:'expansion-preview.html?exhibit='+id,mode};
 if(mode==='teacher')result.key={correct:x.correct,reason:x.reason,observations:x.conditions.map((c,i)=>({condition:c,description:E.model(id,i).description})),elementRole:featured.role,elementDetail:featured.detail,sources:x.sources.map(s=>({...s}))};
 return result;
}
const api={exhibits:()=>exhibits.map(copy),pool,create,valid,act,view,sheet,cards:()=>cards.map(copy)};
if(node)module.exports=api;else g.S58EXPANSIONSTUDY=api;
})(globalThis);
