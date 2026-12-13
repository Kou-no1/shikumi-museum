// Local-only development scope. Never delete or modify the parent museum PWA cache.
const CACHE='manabitane-s58-lab3d-dev-v1',base=self.registration.scope;
const core=['./','./index.html','./lab.css','./lesson.js','./ui.js','../ratio-lab.js','../expansion-data.js','../card-access.js'];
const optional=['./engine.mjs','./mechanisms.mjs','./vendor/three.module.min.js','./vendor/three.core.min.js','./vendor/LICENSE.txt','./vendor/manifest.json'];
const url=p=>new URL(p,base).href;
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(core.map(url)))));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('message',e=>{if(e.data?.type!=='prepare-3d'||!e.ports[0])return;e.waitUntil((async()=>{try{const c=await caches.open(CACHE);await c.addAll(optional.map(url));e.ports[0].postMessage({ok:true});}catch{e.ports[0].postMessage({ok:false});}})());});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const href=e.request.url;if(![...core,...optional].map(url).includes(href))return;e.respondWith(caches.open(CACHE).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)));});
