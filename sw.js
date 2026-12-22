// Tout le jeu est gardé sur l'appareil à la première ouverture. Changer VERSION à chaque mise à jour.
const VERSION = "anabase-2";
const FICHIERS = ["./", "index.html", "style.css", "manifest.webmanifest", "js/auteurs.js", "js/notions.js", "js/parcours1.js", "js/parcours2.js", "js/epreuves.js", "js/emblemes.js", "js/moteur.js", "js/decors.js", "js/jeu.js", "js/vues.js", "icons/icone-180.png", "icons/icone-192.png", "icons/icone-512.png", "icons/icone-maskable-512.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith("anabase-") && x !== VERSION).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  // Un autre jeu peut partager cette adresse : on ne lit et n'efface que notre propre réserve, et on la reconstitue au besoin.
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).then(n => {
    if (n.ok) c.put(e.request, n.clone());
    return n;
  }).catch(() => e.request.mode === "navigate" ? c.match("./") : Response.error()))));
});
