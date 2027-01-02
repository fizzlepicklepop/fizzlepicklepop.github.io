/* Static game shell only. No gameplay, signaling, or relay traffic is cached. */
const PREFIX='kilometre-1000-shell:'+self.registration.scope+':';
// Remove the earlier game-shell caches on this same scope during migration.
const LEGACY_PREFIX=atob('bWlsbGUtYm9ybmVzLXNoZWxsOg==')+self.registration.scope+':';
const CACHE=PREFIX+'2.13.0';
const url=path=>new URL(path,self.registration.scope).href;
const INDEX=url('index.html'),ROOT=url('./');
const SHELL=[INDEX,url('manifest.webmanifest'),url('icons/icon-180.png'),url('icons/icon-192.png'),url('icons/icon-512.png')];
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await cache.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const names=await caches.keys();
    await Promise.all(names.filter(n=>(n.startsWith(PREFIX)||n.startsWith(LEGACY_PREFIX))&&n!==CACHE).map(n=>caches.delete(n)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const requestURL=new URL(event.request.url);
  if(requestURL.origin!==self.location.origin)return;
  requestURL.search='';requestURL.hash='';
  const path=requestURL.href;
  if(event.request.mode==='navigate'&&(path===INDEX||path===ROOT)){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      try{
        const response=await fetch(event.request,{cache:'no-store'});
        if(response.ok&&response.headers.get('content-type')?.includes('text/html'))await cache.put(INDEX,response.clone());
        if(response.ok)return response;
        return (await cache.match(INDEX))||response;
      }catch{return (await cache.match(INDEX))||new Response('Offline. Open the game online once to cache it.',{status:503,headers:{'Content-Type':'text/plain'}});}
    })());
  }else if(SHELL.includes(path)&&path!==INDEX){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      try{const response=await fetch(event.request);if(response.ok){await cache.put(path,response.clone());return response;}return (await cache.match(path))||response;}
      catch{return (await cache.match(path))||new Response('',{status:503});}
    })());
  }
});
