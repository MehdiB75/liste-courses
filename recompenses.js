// 🎁 Récompenses (réservées aux comptes) : badges, parrainage, défi de coloc.
// Tout est gratuit : les données sont dans Firestore, à côté des listes.
//
// Où sont les données ?
//  - utilisateurs/{uid}         : mes compteurs (listes finies, recettes…), mes badges déjà vus, mes thèmes gagnés
//  - parrainages/{uidDuFilleul} : qui m'a invité (« parrain ») et si j'ai fini ma 1re liste (« validee »)
//  - listes/{id}                : finiesN / finiesMois / derniereFin, le compteur du défi de coloc
import { doc, collection, setDoc, updateDoc, onSnapshot, query, where, arrayUnion, increment, serverTimestamp }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { t } from "./langues.js?v=28";

const $ = (id) => document.getElementById(id);
const TROIS_HEURES = 3 * 60 * 60 * 1000;   // une même liste ne compte qu'une fois toutes les 3 heures
export const AMIS_POUR_OCEAN = 3;           // parrainage : amis à inviter pour gagner le thème Océan
export const COURSES_POUR_BONBON = 4;       // défi de coloc : courses finies dans le mois sur une liste partagée

// Les 5 badges : « ok » dit si le badge est gagné, d'après mes compteurs
export const BADGES = [
  { code: "premiers", icone: "🛒", ok: (s) => (s.finies || 0) >= 1 },
  { code: "zero", icone: "✅", ok: (s) => s.grande === true },
  { code: "chef", icone: "👨‍🍳", ok: (s) => (s.recettes || 0) >= 1 },
  { code: "equipe", icone: "🤝", ok: (s) => s.partagee === true },
  { code: "roi", icone: "👑", ok: (s) => (s.finies || 0) >= 10 },
];

// Le mois en cours, en temps universel (comme le serveur) : 202612 pour décembre 2026
export const moisActuel = () => { const d = new Date(); return d.getUTCFullYear() * 100 + d.getUTCMonth() + 1; };
const enMs = (v) => (v && typeof v.toMillis === "function" ? v.toMillis() : Number(v) || 0);

let compter = () => {};
let db, utilisateur, estMembre = false, pop = () => {}, listeOuverte = () => null, surThemes = () => {};
let profil = {}, profilCharge = false, amis = 0, parrainage = null;

export const themesGagnes = () => new Set(profil.themes || []);
export const profilPret = () => profilCharge;
const refProfil = () => doc(db, "utilisateurs", utilisateur.uid);
const ajouterAuProfil = (donnees) => setDoc(refProfil(), donnees, { merge: true }).catch((e) => console.warn(e));

function gagnerTheme(code) {
  if (themesGagnes().has(code)) return;
  profil.themes = [...(profil.themes || []), code];   // tout de suite, sans attendre le réseau
  ajouterAuProfil({ themes: arrayUnion(code) });
  setTimeout(() => pop(t("popTheme", { nom: t("theme_" + code) }), "liste"), 1800);
  surThemes();
}

// ---------- Mise en place (appelée une fois, après la connexion) ----------
export function preparerRecompenses(options) {
  ({ db, utilisateur, estMembre, pop, listeOuverte, surThemes } = options);
  compter = options.compter || compter;
  options.surChangementDeLangue(afficher);
  $("recomp-verrou").hidden = estMembre;
  $("recomp-contenu").hidden = !estMembre;
  $("parrain-partager").addEventListener("click", partagerParrainage);
  if (!estMembre) { profilCharge = true; return; }

  // Mes compteurs, badges et thèmes
  onSnapshot(refProfil(), (snap) => {
    profil = snap.exists() ? snap.data() : {};
    profilCharge = true;
    nouveauxBadges();
    afficher();
    surThemes();
  }, (e) => { console.warn(e); profilCharge = true; });

  // Mes amis parrainés (ceux qui ont créé leur compte ET fini leur 1re liste)
  onSnapshot(query(collection(db, "parrainages"), where("parrain", "==", utilisateur.uid), where("validee", "==", true)), (snap) => {
    amis = snap.docs.length;
    if (amis >= AMIS_POUR_OCEAN) gagnerTheme("ocean");
    afficher();
  }, (e) => console.warn(e));

  // Ai-je été parrainé ? (lien reçu d'un ami, gardé dans le téléphone)
  onSnapshot(doc(db, "parrainages", utilisateur.uid), (snap) => {
    parrainage = snap.exists() ? snap.data() : null;
    let parrain = null;
    try { parrain = localStorage.getItem("parrain"); } catch (e) { /* rien */ }
    if (parrainage || !parrain || parrain === utilisateur.uid || !compteRecent()) return;
    setDoc(doc(db, "parrainages", utilisateur.uid), { parrain, validee: false, date: Date.now() })
      .then(() => {
        compter("parrainages"); try { localStorage.removeItem("parrain"); } catch (e) { /* rien */ } })
      .catch((e) => console.warn(e));
  }, (e) => console.warn(e));
}

// Le parrainage ne compte que pour un compte créé il y a moins de 7 jours
function compteRecent() {
  const cree = Date.parse((utilisateur.metadata && utilisateur.metadata.creationTime) || "");
  return !cree || Date.now() - cree < 7 * 24 * 60 * 60 * 1000;
}

// Un badge vient d'être gagné : on le fête une seule fois
function nouveauxBadges() {
  const vus = new Set(profil.badgesVus || []);
  const nouveaux = BADGES.filter((b) => b.ok(profil) && !vus.has(b.code));
  if (!nouveaux.length) return;
  ajouterAuProfil({ badgesVus: arrayUnion(...nouveaux.map((b) => b.code)) });
  profil.badgesVus = [...vus, ...nouveaux.map((b) => b.code)];
  nouveaux.forEach((b, i) => setTimeout(() => pop(t("popBadge", { icone: b.icone, nom: t("badge_" + b.code) }), "liste"), 1800 + i * 2200));
}

// ---------- Ce que fait l'appli quand… ----------
// … des courses sont finies (tous les articles cochés, puis « Vider la liste »)
export function coursesFinies(refListe, infos, nbArticles) {
  infos = infos || {};
  if (Date.now() - enMs(infos.derniereFin) < TROIS_HEURES) return;   // déjà comptée il y a peu
  const mois = moisActuel();
  const n = infos.finiesMois === mois ? (infos.finiesN || 0) + 1 : 1;
  updateDoc(refListe, { finiesN: n, finiesMois: mois, derniereFin: serverTimestamp() }).catch((e) => console.warn(e));
  compter("finies");
  if (n === COURSES_POUR_BONBON) compter("defis_reussis");
  if (!estMembre) return;
  const ajout = { finies: increment(1) };
  if (nbArticles >= 10) ajout.grande = true;
  if ((infos.membres || []).length >= 2) ajout.partagee = true;
  ajouterAuProfil(ajout);
  // Ma 1re liste finie : mon parrain gagne un ami
  if (parrainage && !parrainage.validee) {
    updateDoc(doc(db, "parrainages", utilisateur.uid), { validee: true }).catch((e) => console.warn(e));
  }
}

// … une recette sert à faire les courses
export function recetteUtilisee() {
  compter("recettes");
  if (estMembre) ajouterAuProfil({ recettes: increment(1) });
}

// … la liste ouverte change (défi de coloc)
export function verifierDefi(infos) {
  afficher();
  if (!estMembre || !infos) return;
  if (infos.finiesMois === moisActuel() && (infos.finiesN || 0) >= COURSES_POUR_BONBON && (infos.membres || []).length >= 2) {
    gagnerTheme("bonbon");
  }
}

// ---------- Partager mon lien de parrainage ----------
export const lienParrainage = () =>
  location.origin + location.pathname.replace(/[^/]*$/, "") + "presentation.html?parrain=" + utilisateur.uid;

async function partagerParrainage() {
  const lien = lienParrainage();
  const texte = t("parrainMessage");
  if (navigator.share) {
    try { await navigator.share({ title: "Listamigo", text: texte, url: lien }); return; }
    catch (e) { if (e.name === "AbortError") return; }
  }
  try { await navigator.clipboard.writeText(texte + " " + lien); pop(t("lienCopie"), "liste"); }
  catch (e) { prompt(t("lienCopie"), lien); }
}

// ---------- Affichage dans « Compte » ----------
function afficher() {
  if (!estMembre || !$("badges")) return;
  $("badges").replaceChildren(...BADGES.map((b) => {
    const li = document.createElement("li");
    const gagne = b.ok(profil);
    li.className = "badge" + (gagne ? " gagne" : "");
    const icone = document.createElement("span");
    icone.className = "badge-icone";
    icone.textContent = gagne ? b.icone : "🔒";
    const nom = document.createElement("strong");
    nom.textContent = t("badge_" + b.code);
    const quoi = document.createElement("span");
    quoi.className = "petit";
    quoi.textContent = t("badgeQuoi_" + b.code);
    li.append(icone, nom, quoi);
    li.setAttribute("aria-label", t("badge_" + b.code) + " : " + (gagne ? t("debloque") : t("badgeQuoi_" + b.code)));
    return li;
  }));
  const ocean = themesGagnes().has("ocean");
  $("parrain-progres").textContent = ocean ? t("debloqueTheme", { nom: t("theme_ocean") }) : t("parrainProgres", { n: Math.min(amis, AMIS_POUR_OCEAN), max: AMIS_POUR_OCEAN });
  $("parrain-jauge").style.width = (ocean ? 100 : Math.min(amis / AMIS_POUR_OCEAN, 1) * 100) + "%";

  const bonbon = themesGagnes().has("bonbon");
  const liste = listeOuverte();
  let texte;
  let part = 0;
  if (bonbon) { texte = t("debloqueTheme", { nom: t("theme_bonbon") }); part = 1; }
  else if (!liste) texte = t("defiAucune");
  else if ((liste.membres || []).length < 2) texte = t("defiSeul", { titre: liste.titre || t("titreDefaut") });
  else {
    const n = liste.finiesMois === moisActuel() ? liste.finiesN || 0 : 0;
    texte = t("defiProgres", { titre: liste.titre || t("titreDefaut"), n: Math.min(n, COURSES_POUR_BONBON), max: COURSES_POUR_BONBON });
    part = Math.min(n / COURSES_POUR_BONBON, 1);
  }
  $("defi-progres").textContent = texte;
  $("defi-jauge").style.width = part * 100 + "%";
}
