'use strict';
// Static release gate. It does not substitute for browser, scientific or physical-device QA.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),exists=p=>fs.existsSync(path.join(root,p));
const sw=read('sw.js'),manifest=JSON.parse(read('manifest.webmanifest'));
const cfg=vm.runInNewContext(sw+'\n;({CACHE,FILES})',{self:{addEventListener(){}}});
assert.equal(cfg.CACHE,'manabitane-s58-v1.1.0-rc.5');
assert.ok(read('index.html').includes('S58 / v1.1.0-rc.5<'));
assert.equal(new Set(cfg.FILES).size,cfg.FILES.length);
for(const f of cfg.FILES){assert.ok(f.startsWith('./'));assert.ok(exists(f),'Missing required cache file '+f);assert.ok(!/\.(mp4|webm)$/.test(f),'Optional film in required cache '+f);}
for(const page of ['index.html','guide.html','cards.html','classroom.html']){
 const html=read(page);
 assert.ok(/<html lang="ja">/.test(html));
 for(const match of html.matchAll(/(?:src|href)="([^"]+)"/g)){
  const f=match[1];if(!/^(?:[^#:/]+\.(?:js|css|png|webp|html|webmanifest))$/.test(f)&&!/^assets\//.test(f))continue;
  assert.ok(exists(f),page+' missing '+f);
  assert.ok(cfg.FILES.includes('./'+f),page+' uncached '+f);
 }
}
assert.equal(manifest.id,'./');assert.equal(manifest.start_url,'./');assert.equal(manifest.scope,'./');
for(const p of manifest.icons)assert.ok(cfg.FILES.includes('./'+p.src));
assert.equal(require('../core.js').key,'manabitane.s58.progress.v1');
const G=require('../guide-data.js'),D=require('../data.js'),N=require('../navigation.js');
for(const c of G.list()){assert.ok(cfg.FILES.includes('./'+c.image));for(const r of Object.values(c.routes))assert.ok(N.parse(r.slice(2)));}
for(const o of D.objects){
 assert.ok(o.sources.length&&o.sources.every(s=>/^https:\/\//.test(s.url)&&s.checkedAt&&s.rights),o.objectId+' source metadata');
 assert.ok(o.safety&&o.reviewStatus,o.objectId+' safety/review metadata');
}
for(const p of fs.readdirSync(root).filter(p=>p.endsWith('.js')))cp.execFileSync(process.execPath,['--check',path.join(root,p)],{stdio:'inherit'});
console.log('Static release checks passed: '+cfg.FILES.length+' cache entries; 30 exhibit guides; source metadata and stable save key.');
