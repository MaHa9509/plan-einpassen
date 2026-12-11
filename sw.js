"use strict";
/* UBÜ Maps als App (kern/app.js meldet diese Datei an): hält die eigenen Dateien vor, damit die App auch ohne Netz startet.
   Netz zuerst, damit jede neue Version sofort ankommt; nur wenn das Netz fehlt, kommt die zuletzt geladene Fassung.
   Gespeichert wird je Datei ohne ?v=, also immer nur die neueste Fassung. Karten und Dienste anderer Server sowie die großen
   Bahndaten (bahnkm/, bahngleise/) werden nicht gespeichert. */
const SPEICHER="ubue-maps";
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",e=>{
  const q=e.request, u=new URL(q.url);
  if(q.method!=="GET"||u.origin!==location.origin||/\/(bahnkm|bahngleise)\//.test(u.pathname)) return;
  const schluessel=u.origin+u.pathname;
  e.respondWith(fetch(q).then(r=>{
    if(r.ok&&r.type==="basic"){ const kopie=r.clone(); e.waitUntil(caches.open(SPEICHER).then(c=>c.put(schluessel,kopie))); }
    return r;
  }).catch(async()=>{
    const r=await caches.match(schluessel)||(q.mode==="navigate"&&await caches.match(new URL("./",self.registration.scope).href+"index.html"))
      ||(q.mode==="navigate"&&await caches.match(self.registration.scope));
    return r||Response.error();
  }));
});
