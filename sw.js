// Service worker: network first, so updates always arrive; falls back to cache. Also shows push notifications and handles taps on them.
const C='catan-v2';
self.addEventListener('install',e=>{self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(self.clients.claim());});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));return r;}).catch(()=>caches.match(e.request)));
});
// A push from our server (push-worker/worker.js): {t: title, b: text, c: room code}
self.addEventListener('push',e=>{
  let m={};try{m=e.data?e.data.json():{};}catch(x){}
  const code=String(m.c||'').replace(/[^A-Z0-9]/g,'').slice(0,6);
  const ua=self.navigator.userAgent||'';
  const apple=/iPhone|iPad|Macintosh/.test(ua)&&!/Chrome|CriOS|Android|Firefox|FxiOS/.test(ua);
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
    // The game is open on screen and shows its own message. Apple devices must always show the notification.
    if(!apple&&cs.some(c=>c.visibilityState==='visible'))return;
    return self.registration.showNotification(m.t||'קליפקאטן',{body:m.b||'חבר פתח משחק. לחץ כדי להצטרף',tag:code?'room-'+code:'kliffcatan',data:{code},icon:'icon-192.png',badge:'icon-192.png',lang:'he',dir:'rtl'});
  }));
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
