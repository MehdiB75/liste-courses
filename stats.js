// 📊 Statistiques anonymes de Listamigo
// - Visites, pays, appareils : Cloudflare Web Analytics (sans cookies), si un jeton est mis dans stats-config.js.
// - Compteurs de l'appli : dans Firestore, un document par jour et par compteur (stats/AAAA-MM-JJ_nom = { n: 12 })
//   (aucun nom, aucun e-mail, aucun identifiant). Personne ne peut les lire depuis l'appli :
//   seul le propriétaire du projet les voit dans la console Firebase.
import { doc, setDoc, increment } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { JETON_CLOUDFLARE } from "./stats-config.js?v=28";

const lire = (c) => { try { return localStorage.getItem(c); } catch (e) { return null; } };
const ecrire = (c, v) => { try { localStorage.setItem(c, v); } catch (e) { /* rien */ } };
const jour = () => new Date().toISOString().slice(0, 10);   // jour en temps universel
let db = null;
const enAttente = [];

// Ajoute 1 à un compteur du jour (ex. "finies", "recettes", "source_tiktok")
export function compter(nom) {
  if (!/^[a-z0-9_]{1,40}$/.test(nom)) return;
  if (!db) { enAttente.push(nom); return; }
  setDoc(doc(db, "stats", jour() + "_" + nom), { n: increment(1) }, { merge: true }).catch(() => { /* tant pis */ });
}

// D'où vient la personne ? (?src=tiktok1 dans le lien d'une pub, ou le site d'avant)
export function retenirProvenance() {
  if (lire("source")) return;
  const p = new URLSearchParams(location.search);
  let source = (p.get("src") || p.get("utm_source") || "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 20);
  if (!source && document.referrer) {
    try {
      const hote = new URL(document.referrer).hostname;
      if (hote !== location.hostname) {
        const connus = ["tiktok", "instagram", "facebook", "whatsapp", "google", "youtube", "snapchat", "twitter"];
        source = connus.find((s) => hote.includes(s)) || (hote === "t.co" || hote.endsWith("x.com") ? "x" : "autre");
      }
    } catch (e) { /* rien */ }
  }
  if (source) ecrire("source", source);
}

// Cloudflare Web Analytics : seulement si Med a collé un jeton dans stats-config.js
export function chargerCloudflare() {
  if (!JETON_CLOUDFLARE) return;
  const s = document.createElement("script");
  s.defer = true;
  s.src = "https://static.cloudflareinsights.com/beacon.min.js";
  s.dataset.cfBeacon = JSON.stringify({ token: JETON_CLOUDFLARE });
  document.head.append(s);
}

// Après la connexion : on peut écrire les compteurs
export function preparerStats(base, utilisateur, estMembre) {
  db = base;
  enAttente.splice(0).forEach(compter);
  // 1 visite par jour et par appareil
  if (lire("stats-jour") !== jour()) { ecrire("stats-jour", jour()); compter("visites"); compter(estMembre ? "visites_compte" : "visites_invite"); }
  // Nouvel appareil : d'où vient-il ? (une seule fois)
  if (!lire("stats-source")) { ecrire("stats-source", "1"); compter("nouveaux"); compter("source_" + (lire("source") || "direct")); }
  // Appli installée sur l'écran d'accueil (une seule fois)
  const installee = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  if (installee && !lire("stats-installee")) { ecrire("stats-installee", "1"); compter("installations"); }
  // Nouveau compte (créé il y a moins d'un jour, compté une fois)
  const cree = Date.parse((utilisateur.metadata && utilisateur.metadata.creationTime) || "");
  if (estMembre && cree && Date.now() - cree < 864e5 && !lire("stats-compte-" + utilisateur.uid)) {
    ecrire("stats-compte-" + utilisateur.uid, "1"); compter("comptes");
  }
}
