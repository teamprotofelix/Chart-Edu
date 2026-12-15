const PREFIX="chart-atlas:"+self.registration.scope+":",CACHE=PREFIX+"2.2.0-1";
const paths=["index.html","styles.css","academy.css","css/foundation.css","favicon.svg","manifest.webmanifest","js/lessons.js","js/academy-content.js","js/indicators.js","js/finance-formulas.js","js/app.js","js/academy.js","js/foundation/foundation.mjs","js/foundation/storage.mjs","js/foundation/main.mjs","js/foundation/theme-init.js","js/foundation/pwa.mjs","assets/explore-hero.webp","assets/explore-lab.webp","assets/observatory-hero.webp","assets/observatory-lab.webp","pwa/icon-180.png","pwa/icon-192.png","pwa/icon-512.png","pwa/maskable-512.png"];
const urls=paths.map(p=>new URL(p,self.registration.scope).href),allowed=new Set(urls);
self.addEventListener("install",event=>event.waitUntil((async()=>{const c=await caches.open(CACHE);try{await c.addAll(urls.map(url=>new Request(url,{cache:"reload"})));}catch(e){await caches.delete(CACHE);throw e;}})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{for(const name of await caches.keys())if(name.startsWith(PREFIX)&&name!==CACHE)await caches.delete(name);await self.clients.claim();})()));
self.addEventListener("fetch",event=>{const req=event.request;if(req.method!=="GET")return;const url=new URL(req.url);if(url.origin!==self.location.origin)return;const index=new URL("index.html",self.registration.scope).href;
 if(req.mode==="navigate"&&(url.pathname===new URL(self.registration.scope).pathname||url.pathname===new URL(index).pathname)){event.respondWith(caches.open(CACHE).then(c=>c.match(index)).then(r=>r||fetch(req)));return;}
 if(allowed.has(url.href))event.respondWith(caches.open(CACHE).then(c=>c.match(url.href)).then(r=>r||fetch(req)));
});
