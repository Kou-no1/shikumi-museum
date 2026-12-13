'use strict';
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),data=JSON.parse(fs.readFileSync(path.join(root,'docs/v1.2-exhibit-ledger.json'),'utf8'));
A.equal(data.items.length,20);A.equal(new Set(data.items.map(x=>x.id)).size,20);
for(const [i,x] of data.items.entries()){
 A.equal(x.reservedExhibitNo,i+31);A.ok(/^[a-z][a-z0-9-]+$/.test(x.id));A.ok(['school','home','town','factory'].includes(x.shelf));
 A.ok(typeof x.reading==='string'&&x.reading&&Array.isArray(x.aliases)&&x.aliases.every(a=>typeof a==='string'&&a));
 A.equal(x.status,'prototype-source-referenced');
 for(const k of ['scientificApproval','rightsApproval','approvedExterior','approvedInternalArt','publicEligible'])A.equal(x[k],false,'This development ledger cannot enable publication: '+x.id+' '+k);
}
const rows=data.items.map(x=>({id:x.id,no:x.reservedExhibitNo,shelf:x.shelf,reading:x.reading,aliases:x.aliases,status:x.status,scientificApproval:x.scientificApproval,rightsApproval:x.rightsApproval,approvedExterior:x.approvedExterior,approvedInternalArt:x.approvedInternalArt,publicEligible:x.publicEligible}));
const generated="// Generated from docs/v1.2-exhibit-ledger.json by scripts/build-expansion-ledger.cjs. Development only.\n(function(g){'use strict';const rows="+JSON.stringify(rows,null,2)+";if(typeof module==='object')module.exports=rows;else g.S58EXPANSIONLEDGER=rows;})(globalThis);\n";
const out=path.join(root,'expansion-ledger.generated.js');
if(process.argv.includes('--check'))A.equal(fs.readFileSync(out,'utf8'),generated,'Regenerate the development ledger');else fs.writeFileSync(out,generated);
console.log('Expansion ledger: 20 reserved, non-public entries synchronized.');
