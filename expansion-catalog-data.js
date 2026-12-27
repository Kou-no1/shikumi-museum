(function(g){'use strict';
const node=typeof module==='object',D=node?require('./data.js'):g.MUSEUM,C=node?require('./cards-data.js'):g.S58CARDS,E=node?require('./expansion-data.js'):g.S58EXPANSION,L=node?require('./expansion-ledger.generated.js'):g.S58EXPANSIONLEDGER;
const copy=x=>JSON.parse(JSON.stringify(x)),shelves={...C.labels};
const themes={mechanics:'力・動き',energy:'電気・熱・音',fluids:'空気・水',optics:'光・観察',geometry:'長さ・形',safety:'安全・表示'};
const groups={
 mechanics:['ballpoint','mechanical-pencil','stapler','zipper','bicycle','umbrella','scissors','spur-gears','pulley-system','pencil-sharpener','belt-conveyor','tape-cutter','hole-punch','paper-clip','correction-tape','door-knob','can-opener','elevator','escalator','sewing-machine','crane','ball-bearing','paper-folder'],
 energy:['music-box','fan','refrigerator','motor','generator','electromagnet','switch','hair-dryer','speaker','washing-machine','rice-cooker','electric-toothbrush','clock','vacuum-flask'],
 fluids:['hand-pump','hydraulic','vacuum','trigger-sprayer','faucet','toilet-tank'],
 optics:['camera','microscope','telescope'],
 geometry:['ruler','compass','can-opener','paper-folder'],
 safety:['rail-crossing','traffic-signal']
};
const allIds=new Set([...D.objects.map(x=>x.objectId),...E.list().map(x=>x.id)]);
for(const ids of Object.values(groups))if(new Set(ids).size!==ids.length||ids.some(x=>!allIds.has(x)))throw Error('Unknown or duplicate theme entry');
const themeIds=id=>Object.keys(groups).filter(t=>groups[t].includes(id));
const oldNos=new Map();for(const c of C.list()){const no=Number(c.code.split('-')[0]);if(oldNos.has(c.objectId)&&oldNos.get(c.objectId)!==no)throw Error('Invalid paper number');oldNos.set(c.objectId,no);}
const old=D.objects.map(o=>{
 const no=oldNos.get(o.objectId);if(!Number.isInteger(no)||no<1||no>30)throw Error('No stable number '+o.objectId);
 return {id:o.objectId,no,name:o.name,reading:o.reading,shelf:o.shelf,themes:themeIds(o.objectId),concept:o.intro,keywords:[o.type,...o.parts.flatMap(p=>[p.name,p.reading])],status:'published',image:'assets/exterior/'+o.objectId+'.webp',link:'./#/gallery/'+o.objectId,partCount:o.parts.length};
});
const preview=L.map(l=>{
 const e=E.get(l.id);if(!e||e.no!==l.no||l.status!=='prototype-source-referenced'||l.publicEligible!==false||l.scientificApproval!==false||l.rightsApproval!==false||l.approvedExterior!==false||l.approvedInternalArt!==false)throw Error('Development gate mismatch '+l.id);
 return {id:e.id,no:e.no,name:e.name,reading:l.reading,shelf:l.shelf,themes:themeIds(e.id),concept:e.concept,keywords:[...l.aliases,...e.parts],status:'prototype',image:null,link:'expansion-preview.html?exhibit='+e.id,partCount:e.parts.length};
});
const rows=[...old,...preview].sort((a,b)=>a.no-b.no);
if(rows.length!==50||new Set(rows.map(x=>x.id)).size!==50||rows.some((x,i)=>x.no!==i+1||!Object.hasOwn(shelves,x.shelf)||!x.themes.length))throw Error('Catalog identity mismatch');
function normalize(v){return typeof v==='string'?v.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60)).trim():'';}
function search(query='',status='all',shelf='all',theme='all'){
 if(!['all','published','prototype'].includes(status)||shelf!=='all'&&!Object.hasOwn(shelves,shelf)||theme!=='all'&&!Object.hasOwn(themes,theme))return [];
 const q=normalize(query).slice(0,100),num=q.match(/^#?0*(\d{1,2})$/),terms=q.split(/\s+/).filter(Boolean);
 return rows.filter(r=>{
  if(status!=='all'&&r.status!==status||shelf!=='all'&&r.shelf!==shelf||theme!=='all'&&!r.themes.includes(theme))return false;
  if(num)return r.no===Number(num[1]);
  const hay=normalize([r.name,r.reading,r.id,r.concept,shelves[r.shelf],...r.themes.map(t=>themes[t]),...r.keywords].join(' '));
  return terms.every(t=>hay.includes(t));
 }).map(copy);
}
const api={list:()=>rows.map(copy),search,get:id=>{const r=rows.find(x=>x.id===id);return r?copy(r):null;},counts:()=>({all:50,published:30,prototype:20}),shelves:{...shelves},themes:{...themes}};
if(node)module.exports=api;else g.S58EXPANSIONCATALOG=api;
})(globalThis);
