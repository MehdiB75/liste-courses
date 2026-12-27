// Service worker : garde une copie de l'appli sur le téléphone pour qu'elle s'ouvre sans réseau.
// - Fichiers de l'appli : d'abord le réseau (pour avoir toujours la dernière version), sinon la copie.
// - Firebase et les polices : d'abord la copie (ces fichiers ne changent jamais), sinon le réseau.
// Les données de la liste, elles, sont gardées hors ligne par Firestore lui-même (voir liste.js).

const CACHE = "courses-v35";
const V = "?v=35";
const FICHIERS = [
  "./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-masquable-512.png", "apple-touch-icon.png",
  "favicon-32.png", "logo.svg", "logo-petit.svg",
  "liste.css" + V, "liste.js" + V, "langues.js" + V, "catalogue.js" + V,
  "glisser.js" + V, "magasin.js" + V, "firebase-config.js" + V, "recette.js" + V, "ia-config.js" + V, "plats.js" + V, "compte.js" + V, "installer.js" + V, "recompenses.js" + V, "stats.js" + V, "traduction.js" + V, "stats-config.js" + V, "dons-config.js" + V, "confidentialite.html", "qr-code.png", "palette.svg", "presentation.html",
];
const EXTERNES_FIXES = ["www.gstatic.com", "fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((cache) =>
    Promise.all(FICHIERS.map((f) => cache.add(f).catch(() => null)))));
  self.skipWaiting();   // la nouvelle version prend la main tout de suite
});

self.addEventListener("activate", (e) => {
  // On supprime les copies des anciennes versions
  e.waitUntil(caches.keys()
    .then((noms) => Promise.all(noms.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

async function reseauDabord(requete) {
  const cache = await caches.open(CACHE);
  try {
    const reponse = await fetch(requete);
    if (reponse.ok) cache.put(requete, reponse.clone());
    return reponse;
  } catch (e) {
    // Pas de réseau : on sert la copie. Pour une page (« ?liste=… »), on sert index.html.
    return (await cache.match(requete))
      || (requete.mode === "navigate" ? (await cache.match("index.html")) || cache.match("./") : Response.error());
  }
}

async function copieDabord(requete) {
  const cache = await caches.open(CACHE);
  const copie = await cache.match(requete);
  if (copie) return copie;
  const reponse = await fetch(requete);
  if (reponse.ok || reponse.type === "opaque") cache.put(requete, reponse.clone());
  return reponse;
}

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin === self.location.origin) e.respondWith(reseauDabord(e.request));
  else if (EXTERNES_FIXES.includes(url.host)) e.respondWith(copieDabord(e.request));
  // Tout le reste (Firestore…) passe normalement
});
