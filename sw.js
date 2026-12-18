const CACHE="forgotten-pwa-v2";
const STATIC_ASSETS=new Set([
  "/",
  "/index.html",
  "/brand-emblem.svg",
  "/styles.css",
  "/app.js",
  "/src/storage.mjs",
  "/src/workspace.mjs",
  "/manifest.webmanifest",
  "/templates/weekly-content-calendar.csv",
  "/templates/monthly-documentary-calendar.csv",
  "/templates/README.md"
]);
const CORE=[...STATIC_ASSETS];
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{
  const req=event.request;
  if(req.method!=="GET")return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin||!STATIC_ASSETS.has(url.pathname))return;
  event.respondWith(fetch(req).then(response=>{
    if(response.ok&&response.type==="basic"){
      const copy=response.clone();
      caches.open(CACHE).then(cache=>cache.put(req,copy));
    }
    return response;
  }).catch(()=>caches.match(req).then(hit=>hit||caches.match("/"))));
});
