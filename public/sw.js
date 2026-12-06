const CACHE='pdf-studio-v2';
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(['/','/pdf.worker.min.mjs','/manifest.webmanifest'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('pdf-studio-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{const url=new URL(event.request.url);if(event.request.method!=='GET'||url.origin!==location.origin)return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE);try{const response=await fetch(event.request);if(response.ok&&(event.request.mode==='navigate'||url.pathname.startsWith('/_next/static/')||url.pathname==='/pdf.worker.min.mjs'))await cache.put(event.request,response.clone());return response}catch(error){const cached=await cache.match(event.request);if(cached)return cached;if(event.request.mode==='navigate'){const shell=await cache.match('/');if(shell)return shell}throw error}})());
});
