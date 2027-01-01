// Pages always come from the network so that CMS edits show up straight away.
// Only static files are cached; the saved homepage is used when the visitor is offline.
const CACHE='geomatics-public-v2';
const STATIC=['/','/manifest.webmanifest','/icons/icon-192.svg','/icons/icon-512.svg'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(STATIC)));});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/admin')||u.pathname.startsWith('/api/'))return;
 if(e.request.mode==='navigate'){
  e.respondWith(fetch(e.request).then(res=>{
   if(res.ok&&u.pathname==='/'){const copy=res.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put('/',copy)));}
   return res;
  }).catch(async()=>(await caches.match('/'))||Response.error()));
  return;
 }
 if(u.pathname.startsWith('/_next/static/')||/\.(png|jpg|jpeg|webp|svg|woff2?)$/i.test(u.pathname)){
  e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).then(res=>{
   if(res.ok){const copy=res.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(e.request,copy)));}
   return res;
  })));
 }
});
