const V='busleon-v108',SHELL=V+'-shell',DATA='busleon-data-12';
const CORE=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png','fonts/figtree.woff2','fonts/bricolage.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(SHELL).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==SHELL&&x!==DATA).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
const net=(req,ms)=>new Promise((ok,ko)=>{const t=setTimeout(()=>ko('timeout'),ms);fetch(req).then(r=>{clearTimeout(t);ok(r)},err=>{clearTimeout(t);ko(err)})});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 if(u.origin!==location.origin||u.pathname.startsWith('/api/')||u.pathname.startsWith('/_vercel/'))return;
 // Página: primero la red (con límite de 4 s), si no hay red la copia guardada
 // Páginas sueltas (líneas, privacidad): red y, si no hay, su copia
 if(r.mode==='navigate'&&u.pathname!=='/'&&u.pathname!=='/index.html'){
  e.respondWith(net(r,4000).then(res=>{if(res.ok){const cp=res.clone();caches.open(SHELL).then(c=>c.put(r,cp))}return res}).catch(()=>caches.match(r).then(h=>h||caches.match('index.html'))));return}
 if(r.mode==='navigate'||u.pathname.endsWith('.html')||u.pathname==='/'){
  e.respondWith(net(r,4000).then(res=>{if(res.ok){const cp=res.clone();caches.open(SHELL).then(c=>c.put('index.html',cp))}return res}).catch(()=>caches.match('index.html')));return}
 // Datos (.json): al instante desde el móvil y se actualizan por detrás
 if(u.pathname.endsWith('.json')){
  e.respondWith(caches.open(DATA).then(c=>c.match(r).then(hit=>{const f=fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}).catch(()=>hit);if(hit){e.waitUntil(f);return hit}return f})));return}
 // Resto (iconos, letras, imágenes): caché y, si no está, red
 e.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(SHELL).then(c=>c.put(r,cp))}return res})));
});
