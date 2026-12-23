// Le jeu tient dans une seule page : si elle est gardée, tout marche hors ligne.
const VERSION = "anabase-3", PAGE = "./";
const garder = async (cle, demande) => { const r = await fetch(demande || cle, { cache: "no-cache" }); if (!r.ok || r.redirected) throw Error("réponse " + r.status); await (await caches.open(VERSION)).put(cle, r); };
self.addEventListener("install", e => e.waitUntil(garder(PAGE).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith("anabase-") && x !== VERSION).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  const page = e.request.mode === "navigate", cle = page ? PAGE : e.request;
  e.respondWith((async () => {
    const c = await caches.open(VERSION), r = await c.match(cle, { ignoreSearch: true, ignoreVary: true });
    if (r) { const copie = page && r.clone(); if (page) e.waitUntil((async () => { const avant = await copie.text().catch(() => ""); await garder(PAGE); const apres = await (await c.match(PAGE)).text(); if (avant && avant !== apres) for (const f of await self.clients.matchAll()) f.postMessage("maj"); })().catch(() => { })); return r; } // mise à jour discrète pour la prochaine ouverture
    const n = await fetch(e.request); if (n.ok && !n.redirected) e.waitUntil(c.put(cle, n.clone())); return n;
  })());
});
