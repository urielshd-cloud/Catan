// Service worker: network first, so updates always arrive; falls back to cache. Also handles notification taps.
const C='catan-v2';
self.addEventListener('install',e=>{self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(self.clients.claim());});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));return r;}).catch(()=>caches.match(e.request)));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const code=e.notification.data&&e.notification.data.code;
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
    cs=cs.filter(c=>!/\/dev\//.test(new URL(c.url).pathname));
    if(cs.length){const c=cs[0];if(code)c.postMessage({join:code});return c.focus();}
    return self.clients.openWindow('./index.html'+(code?'?join='+code:''));
  }));
});
