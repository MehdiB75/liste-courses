import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager, waitForPendingWrites,
  doc, collection, setDoc, updateDoc, addDoc, deleteDoc, onSnapshot, query, orderBy, limit, where,
  getDoc, getDocs, writeBatch,
  arrayUnion, arrayRemove, deleteField }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { firebaseConfig } from "./firebase-config.js?v=35";
import { LANGUES, langue, changerLangue, t, appliquerTextes } from "./langues.js?v=35";
import { RAYONS, classer, ordreRayon, emojiRayon, normaliser } from "./catalogue.js?v=35";
import { activerGlisser } from "./glisser.js?v=35";
import { changerModeMagasin, modeMagasinActif, modeMagasinMemorise } from "./magasin.js?v=35";
import { preparerRecettes } from "./recette.js?v=35";
import { traduireNom } from "./traduction.js?v=35";
import { compter, retenirProvenance, chargerCloudflare, preparerStats } from "./stats.js?v=35";
import { preparerRecompenses, coursesFinies, recetteUtilisee, verifierDefi, themesGagnes, profilPret } from "./recompenses.js?v=35";
import { preparerInstallation } from "./installer.js?v=35";
import { lienDons } from "./dons-config.js?v=35";
import { preparerConnexion, preparerCompte, changerPrenomCompte, avantChangementDeCompte, prenomGoogle } from "./compte.js?v=35";

const $ = (id) => document.getElementById(id);
const SECTIONS = ["config", "connexion", "acces-refuse", "accueil", "prenom-zone", "liste", "recettes", "compte"];
// Onglet de la barre du bas qui correspond à chaque écran
const ONGLET_DE = { accueil: "listes", liste: "listes", "acces-refuse": "listes", recettes: "recettes", compte: "compte" };
function montrer(nom) {
  SECTIONS.forEach((s) => { $(s).hidden = s !== nom; });
  document.querySelectorAll("#barre button").forEach((b) => {
    if (b.dataset.onglet === ONGLET_DE[nom]) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  });
  window.scrollTo(0, 0);
}
const lire = (c) => { try { return localStorage.getItem(c); } catch (e) { return null; } };
const ecrire = (c, v) => { try { localStorage.setItem(c, v); } catch (e) { /* stockage indisponible */ } };
const effacer = (c) => { try { localStorage.removeItem(c); } catch (e) { /* stockage indisponible */ } };
const ID_VALIDE = /^[A-Za-z0-9-]{8,64}$/;

// ---------- Mes listes ----------
// Firestore donne la liste à jour (les listes dont je suis participant, voir abonnerMesListes) ;
// on en garde une copie sur l'appareil pour l'afficher tout de suite au démarrage.
// Chaque entrée : { id, titre, proprietaire }.
function mesListes() {
  try { return JSON.parse(lire("mesListes")) || []; } catch (e) { return []; }
}
function sauverListes(listes) { ecrire("mesListes", JSON.stringify(listes)); }
function memoriser(id, titre, proprietaire = "") {
  const listes = mesListes();
  const existante = listes.find((l) => l.id === id);
  if (existante) {
    if (!titre || existante.titre === titre) return;
    existante.titre = titre;
  } else {
    listes.push({ id, titre: titre || t("titreDefaut"), proprietaire });
  }
  sauverListes(listes);
  remplirChoix();
}
function remplirChoix() {
  const choix = $("choix-liste");
  choix.replaceChildren(...mesListes().map((l) => {
    const option = document.createElement("option");
    option.value = l.id;
    option.textContent = l.titre;
    option.selected = l.id === listeId;
    return option;
  }));
}
function allerA(id) { location.href = id ? "?liste=" + id : location.pathname; }

let db, auth;
let utilisateur = null;   // le compte connecté (membre ou invité)
let estMembre = false;    // true = compte avec e-mail, false = invité
const LIMITE_INVITE = 2;  // listes qu'un invité peut créer
let prenom = lire("prenom") || "";
const parametres = new URLSearchParams(location.search);
let listeId = parametres.get("liste") || "";
// Lien de parrainage (« ?parrain=… ») : on le garde jusqu'à la création du compte (voir recompenses.js)
if (/^[A-Za-z0-9]{6,128}$/.test(parametres.get("parrain") || "")) ecrire("parrain", parametres.get("parrain"));
retenirProvenance();   // statistiques anonymes : d'où vient la personne (pub TikTok…)
chargerCloudflare();
let abonnementsActifs = false;

// ---------- Langue ----------
// Fonctions à relancer quand la langue change (textes créés par le JavaScript)
const aRafraichir = [];
function surChangementDeLangue(fn) { aRafraichir.push(fn); }

// ---------- Thèmes ----------
// Le bouton 🎨 de l'en-tête (et celui des Réglages) ouvre le choix des thèmes, avec un aperçu des couleurs.
// Les couleurs de chaque thème sont dans liste.css.
// Pour ajouter un thème : une ligne ici, ses couleurs dans liste.css, son nom (theme_xxx) dans langues.js.
//  - sans marque : ouvert à tous (invités compris) ;
//  - membre: true : avantage du compte ;
//  - recompense: true : se gagne (voir recompenses.js), « comment » dit comment.
const THEMES = [
  { code: "fun", icone: "🎉", couleur: "#6b2bd9" },
  { code: "sombre", icone: "🌙", couleur: "#14121c" },
  { code: "nature", icone: "🌿", couleur: "#2f6b3a", membre: true },
  { code: "disco", icone: "🕺", couleur: "#1a0633", membre: true },
  { code: "barcelone", icone: "☀️", couleur: "#1f5fbf", membre: true },
  { code: "paris", icone: "🗼", couleur: "#0b1f4d", membre: true },
  { code: "cafe", icone: "☕", couleur: "#4b3226", membre: true },
  { code: "neon", icone: "⚡", couleur: "#0b0b12", membre: true },
  { code: "retro", icone: "📻", couleur: "#8c3b1e", membre: true },
  { code: "minimal", icone: "◻️", couleur: "#111111", membre: true },
  { code: "ocean", icone: "🌊", couleur: "#0b6e99", recompense: true, comment: "themeParrainage" },
  { code: "bonbon", icone: "🍬", couleur: "#ff7eb6", recompense: true, comment: "themeColoc" },
];
const themePermis = (th) => (th.recompense ? estMembre && themesGagnes().has(th.code) : estMembre || !th.membre);
const themesPermis = () => THEMES.filter(themePermis);
function verifierTheme() {
  const th = themeActuel();
  const enAttente = th.recompense && estMembre && !profilPret();   // mes thèmes gagnés ne sont pas encore chargés
  if (!enAttente && !themePermis(th)) {
    document.documentElement.dataset.theme = "fun";
    ecrire("theme", "fun");
  }
  $("themes-reserves").hidden = estMembre;
  afficherTheme();
  if ($("feuille-themes").open) afficherChoixThemes();
}
function themeActuel() { return THEMES.find((th) => th.code === document.documentElement.dataset.theme) || THEMES[0]; }
function afficherTheme() {
  const th = themeActuel();
  const nom = t("theme_" + th.code);
  const nomVisible = document.createElement("span");
  nomVisible.className = "theme-nom";
  nomVisible.textContent = " " + nom;
  $("theme").replaceChildren(th.icone, nomVisible);
  $("theme").setAttribute("aria-label", t("themeBouton", { nom }));
  document.querySelector('meta[name="theme-color"]').content = th.couleur;
}
function choisirTheme(th) {
  document.documentElement.dataset.theme = th.code;
  ecrire("theme", th.code);
  afficherTheme();
  afficherChoixThemes();
  annoncer(t("themeChoisi", { nom: t("theme_" + th.code) }));
}
// Le choix des thèmes : un aperçu (en-tête, carte, bouton) dans les couleurs de chaque thème
function afficherChoixThemes() {
  const actuel = themeActuel();
  $("themes-liste").replaceChildren(...THEMES.map((th) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    b.className = "theme-choix";
    const ok = themePermis(th);
    b.classList.toggle("verrou", !ok);
    b.setAttribute("aria-pressed", String(th === actuel));
    const apercu = document.createElement("span");
    apercu.className = "apercu";
    apercu.dataset.theme = th.code;   // les couleurs du thème s'appliquent à l'aperçu seulement
    apercu.setAttribute("aria-hidden", "true");
    apercu.innerHTML = '<span class="apercu-entete"></span><span class="apercu-carte"><i></i><i></i></span><span class="apercu-btn"></span>';
    const nom = document.createElement("strong");
    nom.textContent = (ok ? th.icone : "🔒") + " " + t("theme_" + th.code);
    const info = document.createElement("span");
    info.className = "petit";
    info.textContent = th === actuel ? t("themeActif") : ok ? "" : t(th.comment || "themeCompte");
    info.hidden = !info.textContent;
    b.append(apercu, nom, info);
    b.addEventListener("click", () => {
      if (ok) { choisirTheme(th); return; }
      // Verrouillé : on montre comment l'obtenir
      if (!entree) return;
      fermerFeuille("feuille-themes");
      montrer("compte");
      if (th.recompense) { $("recompenses").open = true; $("recompenses").scrollIntoView({ block: "start" }); }
      else if (!estMembre) $("devenir-membre").scrollIntoView({ block: "start" });
    });
    li.append(b);
    return li;
  }));
}
function ouvrirChoixThemes() { afficherChoixThemes(); ouvrirFeuille("feuille-themes"); }
function preparerThemes() {
  afficherTheme();
  surChangementDeLangue(afficherTheme);
  surChangementDeLangue(() => { if ($("feuille-themes").open) afficherChoixThemes(); });
  $("theme").addEventListener("click", ouvrirChoixThemes);
  $("palette").addEventListener("click", ouvrirChoixThemes);
}

function preparerLangues() {
  $("langue").replaceChildren(...Object.entries(LANGUES).map(([code, nom]) => {
    const option = document.createElement("option");
    option.value = code;
    option.lang = code;
    option.textContent = nom;
    option.selected = code === langue;
    return option;
  }));
  $("langue").addEventListener("change", () => {
    changerLangue($("langue").value);
    aRafraichir.forEach((fn) => fn());
  });
  appliquerTextes();
  surChangementDeLangue(majQui);
  surChangementDeLangue(() => { if (!$("liste").hidden) return; document.title = t("titrePage"); });
  document.title = t("titrePage");
}

// ---------- Messages d'erreur visibles ----------
function erreur(message) {
  $("erreur").textContent = message;
  $("erreur").hidden = false;
}
function expliquer(e) {
  const code = (e && e.code) || (e && e.message) || "";
  if (/permission-denied/.test(code)) return t("errPermission");
  if (/not-found|failed-precondition|delai/.test(code)) return t("errIntrouvable");
  if (/unavailable/.test(code)) return t("errReseau");
  return t("errAutre", { code: code || t("inconnue") });
}
window.addEventListener("unhandledrejection", (ev) => { console.error(ev.reason); erreur(expliquer(ev.reason)); });
const avecDelai = (promesse, ms = 8000) =>
  Promise.race([promesse, new Promise((_, rejeter) => setTimeout(() => rejeter(new Error("delai")), ms))]);

// Gros pop-up animé au centre de l'écran (ne bloque pas les clics, disparaît tout seul).
// type : "ajout", "retrait", "modif" ou "liste" → icône et couleur différentes.
// Le style (forme, animation) dépend du thème : voir liste.css.
const ICONES_POP = { ajout: "✓", retrait: "✕", modif: "✎", liste: "☰" };
let minuteurPop;
function pop(texte, type = "ajout") {
  const boite = $("pop");
  boite.dataset.type = type;
  $("pop-icone").textContent = ICONES_POP[type] || ICONES_POP.ajout;
  $("pop-texte").textContent = texte;
  boite.hidden = false;
  boite.classList.remove("pop-anim");
  void boite.offsetWidth;   // relance l'animation même si le pop-up est déjà visible
  boite.classList.add("pop-anim");
  clearTimeout(minuteurPop);
  minuteurPop = setTimeout(() => { boite.hidden = true; }, 1600);
}

// Pop-up à afficher après un changement de page (créer, ouvrir ou retirer une liste)
function popApresChargement(cle, valeurs, type) {
  try { sessionStorage.setItem("pop", JSON.stringify({ cle, valeurs, type })); } catch (e) { /* tant pis */ }
}
function popEnAttente() {
  let attente = null;
  try { attente = JSON.parse(sessionStorage.getItem("pop")); sessionStorage.removeItem("pop"); } catch (e) { return; }
  if (attente) setTimeout(() => pop(t(attente.cle, attente.valeurs), attente.type), 250);
}

function annoncer(texte) {
  const zone = $("annonce");
  zone.textContent = "";
  setTimeout(() => { zone.textContent = texte; }, 50);
}

// ---------- Avatars : une couleur et une initiale par personne ----------
const COULEURS_AVATAR = ["#e2196f", "#6b2bd9", "#0b7a5b", "#b5501a", "#1c6dd0", "#8c2f9e", "#a3471f", "#2f6b3a"];
function couleurAvatar(nom) {
  // Le même prénom donne toujours la même couleur, sur tous les téléphones
  let somme = 0;
  for (const lettre of nom.toLowerCase()) somme = (somme * 31 + lettre.codePointAt(0)) % 100000;
  return COULEURS_AVATAR[somme % COULEURS_AVATAR.length];
}
function quiTexte() {
  const texte = document.createElement("span");
  texte.className = "qui-texte";
  texte.textContent = t("vous", { prenom });
  return texte;
}
function creerAvatar(nom) {
  const rond = document.createElement("span");
  rond.className = "avatar";
  majAvatar(rond, nom);
  return rond;
}
function majAvatar(rond, nom) {
  nom = String(nom || "").trim();
  rond.hidden = !nom;
  if (!nom) return;
  rond.textContent = [...nom.trim()][0].toUpperCase();
  rond.style.background = couleurAvatar(nom.trim());
  rond.title = t("ajoutePar", { par: nom });
  rond.setAttribute("role", "img");
  rond.setAttribute("aria-label", t("ajoutePar", { par: nom }));
}

// ---------- Suggestions : les anciens articles, mémorisés sur l'appareil ----------
function historique() {
  try { return JSON.parse(lire("historique")) || []; } catch (e) { return []; }
}
function retenir(noms) {
  const liste = historique();
  for (const nom of noms) {
    const i = liste.findIndex((n) => n.toLowerCase() === nom.toLowerCase());
    if (i >= 0) liste.splice(i, 1);
    liste.unshift(nom);   // le plus récent en premier
  }
  ecrire("historique", JSON.stringify(liste.slice(0, 300)));
  remplirSuggestions();
}
// Précisions déjà utilisées (« demi-écrémé », « bio »…), proposées à la saisie
function precisions() {
  try { return JSON.parse(lire("precisions")) || []; } catch (e) { return []; }
}
function retenirPrecision(texte) {
  if (!texte) return;
  const liste = precisions().filter((p) => p.toLowerCase() !== texte.toLowerCase());
  liste.unshift(texte);
  ecrire("precisions", JSON.stringify(liste.slice(0, 100)));
  remplirSuggestions();
}
function remplirSuggestions() {
  $("suggestions-precision").replaceChildren(...precisions().map((p) => {
    const option = document.createElement("option");
    option.value = p;
    return option;
  }));
  // <datalist> : le navigateur affiche lui-même les propositions qui contiennent ce qu'on tape
  $("suggestions").replaceChildren(...historique().map((nom) => {
    const option = document.createElement("option");
    option.value = nom;
    return option;
  }));
}

// ---------- Hors ligne : bandeau et message de synchronisation ----------
function preparerHorsLigne() {
  const maj = () => { $("hors-ligne").hidden = navigator.onLine; };
  window.addEventListener("offline", maj);
  window.addEventListener("online", async () => {
    maj();
    try { await waitForPendingWrites(db); pop(t("popSynchro"), "liste"); } catch (e) { /* rien à faire */ }
  });
  maj();
}

// Service worker : permet d'ouvrir l'appli sans réseau (voir sw.js)
if ("serviceWorker" in navigator && window.isSecureContext) {
  navigator.serviceWorker.register("sw.js").catch((e) => console.warn("Service worker", e));
}

// ---------- Activité et Partager : blocs repliables (<details>) ----------
// Fermés par défaut ; on se souvient de ceux que tu as ouverts.
document.querySelectorAll("details.depliable").forEach((bloc) => {
  bloc.open = lire("ouvert-" + bloc.id) === "1";
  bloc.addEventListener("toggle", () => ecrire("ouvert-" + bloc.id, bloc.open ? "1" : ""));
});

// ---------- Démarrage ----------
function demarrer() {
  preparerLangues();
  preparerThemes();
  preparerInstallation(t);
  popEnAttente();
  if (!firebaseConfig.apiKey || firebaseConfig.apiKey.startsWith("COLLE")) { montrer("config"); return; }
  // Hors ligne : Firestore garde une copie de la liste dans le téléphone (IndexedDB)
  // et met de côté les changements faits sans réseau, puis les envoie au retour du réseau.
  const app = initializeApp(firebaseConfig);
  try {
    db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  } catch (e) {
    console.warn("Cache hors ligne indisponible", e);
    db = getFirestore(app);
  }
  preparerHorsLigne();

  // Qui est connecté ? Firebase s'en souvient sur le téléphone (même hors ligne).
  auth = getAuth(app);
  let premiereFois = true;
  onAuthStateChanged(auth, (user) => {
    if (!premiereFois) return;   // une connexion ou déconnexion recharge la page (voir compte.js)
    premiereFois = false;
    if (!user) { verifierTheme(); preparerConnexion(auth); montrer("connexion"); return; }
    utilisateur = user;
    estMembre = !user.isAnonymous;
    verifierTheme();
    // Première connexion avec Google : on garde le prénom (« Mehdi Benali » → « Mehdi ») dans le compte
    const viaGoogle = (user.providerData || []).some((f) => f.providerId === "google.com");
    if (viaGoogle && !lire("prenom-ok-" + user.uid)) {
      const choisi = prenom || prenomGoogle(user);
      if (choisi && choisi !== user.displayName) changerPrenomCompte(user, choisi).catch((e) => console.warn(e));
      if (choisi) { prenom = choisi; ecrire("prenom", prenom); ecrire("prenom-ok-" + user.uid, "1"); }
    } else if (estMembre && user.displayName) { prenom = user.displayName; ecrire("prenom", prenom); }
    if (!prenom) { montrer("prenom-zone"); $("champ-prenom").focus(); return; }
    entrer();
  });
}

// Une fois connecté et le prénom connu
let entree = false;
async function entrer() {
  if (entree) return;
  entree = true;
  document.body.classList.add("avec-barre");
  $("barre").hidden = false;
  $("qui").hidden = false;
  majQui();
  preparerCompte(auth, utilisateur, () => prenom);
  avantChangementDeCompte(noterPourTransfert);
  majPrenomAffiche();
  preparerRecettesV14();
  preparerStats(db, utilisateur, estMembre);
  preparerRecompenses({ compter, db, utilisateur, estMembre, pop, surChangementDeLangue,
    listeOuverte: () => (listeId && infosListe.membres ? infosListe : null),
    surThemes: () => { verifierTheme(); } });
  abonnerFavoris();
  await migrerAnciennesListes();
  await appliquerTransfert();
  abonnerMesListes();

  if (listeId && !ID_VALIDE.test(listeId)) { montrerAccueil(); return; }
  if (listeId && parametres.get("invit")) { await rejoindre(listeId, parametres.get("invit")); return; }
  if (!listeId) {
    const derniere = lire("derniereListe");
    if (derniere) { location.replace("?liste=" + derniere); return; }   // icône de l'écran d'accueil
    montrerAccueil();
    return;
  }
  if (!ID_VALIDE.test(listeId)) { montrerAccueil(); return; }
  ecrire("derniereListe", listeId);
  ouvrirListe();
}

// Avant la v14, « Mes listes » était seulement gardé sur le téléphone. La première fois,
// on s'ajoute comme participant de ces anciennes listes (elles sont encore ouvertes) :
// elles apparaissent alors dans « Mes listes », et sur tous les appareils pour un membre.
async function migrerAnciennesListes() {
  const cle = "migre-" + utilisateur.uid;
  if (lire(cle) || !navigator.onLine) return;
  await Promise.allSettled(mesListes().map((l) => avecDelai(updateDoc(doc(db, "listes", l.id),
    { membres: arrayUnion(utilisateur.uid), ["noms." + utilisateur.uid]: prenom }))));
  ecrire(cle, "1");
}

function abonnerMesListes() {
  const q = query(collection(db, "listes"), where("membres", "array-contains", utilisateur.uid));
  onSnapshot(q, (snap) => {
    if (snap.metadata?.fromCache && snap.docs.length === 0) return;   // pas encore synchronisé
    sauverListes(snap.docs.map((d) => ({ id: d.id, titre: d.data().titre, proprietaire: d.data().proprietaire || "", code: d.data().code || "" }))
      .sort((a, b) => a.titre.localeCompare(b.titre)));
    remplirChoix();
    if (!$("accueil").hidden) montrerAccueil();
  }, (e) => console.warn("Mes listes", e));
}

// La preuve d'invitation : le code secret + mon identifiant. Les règles Firestore vérifient les deux :
// la preuve laissée dans la liste par une autre personne ne peut donc pas me servir.
const preuve = (code) => code + ":" + utilisateur.uid;

// Rejoindre une liste avec un lien d'invitation (?liste=…&invit=CODE)
async function rejoindre(id, code) {
  try {
    await avecDelai(updateDoc(doc(db, "listes", id),
      { membres: arrayUnion(utilisateur.uid), ["noms." + utilisateur.uid]: prenom, codeUtilise: preuve(code), maj: Date.now() }));
    popApresChargement("invitationOk", { titre: "" }, "liste");
    ecrire("derniereListe", id);
    location.replace("?liste=" + id);   // on enlève le code de l'adresse
  } catch (e) {
    console.error(e);
    if (/permission-denied/.test(e.code || "")) { $("refus-texte").textContent = t("invitationInvalide"); montrer("acces-refuse"); }
    else { montrerAccueil(); erreur(expliquer(e)); }
  }
}

// Un invité se connecte à un compte qui existe déjà : il change d'identifiant.
// Juste avant, on note ses listes (avec leur code d'invitation) et ses favorites…
function noterPourTransfert() {
  ecrire("transfert", JSON.stringify({
    listes: mesListes().map((l) => ({ id: l.id, code: l.code || "" })),
    favoris: favoris.map(({ titre, articles }) => ({ titre, articles })),
  }));
}
// … et au démarrage du nouveau compte, il rejoint ces listes et récupère ses favorites.
async function appliquerTransfert() {
  let transfert = null;
  try { transfert = JSON.parse(lire("transfert")); } catch (e) { /* rien */ }
  if (!transfert || !navigator.onLine) return;
  await Promise.allSettled([
    ...transfert.listes.map((l) => avecDelai(updateDoc(doc(db, "listes", l.id),
      { membres: arrayUnion(utilisateur.uid), ["noms." + utilisateur.uid]: prenom, ...(l.code ? { codeUtilise: preuve(l.code) } : {}) }))),
    ...transfert.favoris.map((f) => addDoc(collection(db, "utilisateurs", utilisateur.uid, "favoris"), { ...f, date: Date.now() })),
  ]);
  effacer("transfert");
}

function listesCreeesParMoi() { return mesListes().filter((l) => l.proprietaire === utilisateur.uid).length; }
function limiteAtteinte() { return !estMembre && listesCreeesParMoi() >= LIMITE_INVITE; }

// Code secret d'invitation : 20 caractères au hasard
function nouveauCode() {
  const lettres = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from(crypto.getRandomValues(new Uint32Array(20)), (n) => lettres[n % lettres.length]).join("");
}

function montrerAccueil() {
  $("limite-message").hidden = !limiteAtteinte();
  afficherFavoris();
  const listes = mesListes();
  $("accueil-mes-listes").hidden = listes.length === 0;
  $("accueil-listes").replaceChildren(...listes.map((l) => {
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = "?liste=" + l.id;
    a.textContent = l.titre;
    li.dataset.id = l.id;
    li.dataset.titre = l.titre;
    const etoile = document.createElement("button");   // ⭐ = liste en favoris (appui : la retirer)
    etoile.type = "button";
    etoile.className = "etoile-favori";
    etoile.textContent = "⭐";
    etoile.addEventListener("click", () => basculerFavori(l.id, l.titre));
    const suppr = document.createElement("button");
    suppr.type = "button";
    suppr.className = "suppr-liste";
    suppr.textContent = "🗑️";
    suppr.setAttribute("aria-label", t("supprimerListe") + " : " + l.titre);
    suppr.addEventListener("click", () => ouvrirSuppression(l.id));
    if (peutRenommer(l)) {
      const renommer = document.createElement("button");
      renommer.type = "button";
      renommer.className = "suppr-liste renommer-liste";
      renommer.textContent = "✏️";
      renommer.setAttribute("aria-label", t("renommerListe") + " : " + l.titre);
      renommer.addEventListener("click", () => ouvrirNom({ id: l.id, titre: l.titre }));
      li.append(etoile, a, renommer, suppr);
    } else li.append(etoile, a, suppr);
    return li;
  }));
  majEtoiles();
  montrer("accueil");
}

// Crée une liste (vide, ou avec des articles : recette, favorite) et l'ouvre.
// Le créateur en est le propriétaire et le premier participant. Elle est privée dès le départ.
async function creerListeAvec(titre, articles = [], popCle = "popListeCreee") {
  $("erreur").hidden = true;
  if (limiteAtteinte()) { montrerAccueil(); $("limite-message").hidden = false; return; }
  // Nom déjà pris (recette, « Refaire ») : on demande un autre nom, avec une proposition
  if (nomPris(titre)) { ouvrirNom({ creer: { articles, popCle } }, nomLibre(titre)); return; }
  const id = crypto.randomUUID();
  const refNouvelle = doc(db, "listes", id);
  const maintenant = Date.now();
  try {
    const ecritures = Promise.all([
      setDoc(refNouvelle, { titre, maj: maintenant, proprietaire: utilisateur.uid, membres: [utilisateur.uid],
        noms: { [utilisateur.uid]: prenom }, ouverte: false, code: nouveauCode() }),
      ...articles.map((a, i) => addDoc(collection(refNouvelle, "articles"),
        { nom: a.nom, precision: a.precision || "", qte: a.qte || 1, fait: false, par: prenom, date: maintenant + i })),
    ]);
    if (navigator.onLine) await avecDelai(ecritures);   // hors ligne : elle partira au retour du réseau
    if (articles.length) retenir(articles.map((a) => a.nom));
    memoriser(id, titre, utilisateur.uid);
    popApresChargement(popCle, { titre }, "liste");
    location.href = "?liste=" + id + (articles.length ? "" : "&nouvelle=1");
  } catch (e) {
    console.error(e);
    erreur(expliquer(e));
  }
}
// ---------- Nom d'une liste : choisi à la création, changé ensuite depuis l'accueil (créateur seulement) ----------
// nomPour : null = nouvelle liste vide ; { id, titre } = renommer ; { creer: { articles, popCle } } = liste avec articles
let nomPour = null;
// Un nom ne peut servir qu'une fois parmi MES listes (sans compter les majuscules et les accents)
function nomPris(titre, sauf = "") {
  const cle = normaliser(titre);
  return mesListes().some((l) => l.id !== sauf && normaliser(l.titre || "") === cle);
}
// Proposition libre : « Courses » → « Courses 2 », « Courses 3 »…
function nomLibre(titre) {
  for (let n = 2; n < 100; n++) { const essai = `${titre} ${n}`.slice(0, 60); if (!nomPris(essai)) return essai; }
  return titre;
}
function ouvrirNom(liste = null, proposition = "") {
  fermerMenu();
  nomPour = liste;
  const renommer = !!(liste && liste.id);
  $("t-nom").textContent = t(renommer ? "nomTitreRenommer" : "nomTitreCreer");
  $("nom-valider").textContent = t(renommer ? "enregistrer" : "nomCreer");
  $("nom-aide").hidden = renommer;
  $("champ-nom").value = renommer ? liste.titre : proposition;
  $("nom-erreur").hidden = true;
  ouvrirFeuille("feuille-nom");
  $("champ-nom").focus();
  if ($("champ-nom").value) $("champ-nom").select();
}
$("champ-nom").addEventListener("input", () => { $("nom-erreur").hidden = true; });
$("form-nom").addEventListener("submit", async (e) => {
  e.preventDefault();
  const titre = $("champ-nom").value.trim().replace(/\s+/g, " ").slice(0, 60);
  if (!titre) return;
  const renommer = !!(nomPour && nomPour.id);
  if (nomPris(titre, renommer ? nomPour.id : "")) {
    $("nom-erreur").textContent = t("nomPris", { titre });
    $("nom-erreur").hidden = false;
    $("champ-nom").focus();
    return;
  }
  fermerFeuille("feuille-nom");
  if (!nomPour) { creerListeAvec(titre); return; }
  if (nomPour.creer) { creerListeAvec(titre, nomPour.creer.articles, nomPour.creer.popCle); return; }
  const { id, titre: ancien } = nomPour;
  if (titre === ancien) return;
  const refL = doc(db, "listes", id);
  try {
    const ecritures = Promise.all([
      updateDoc(refL, { titre, maj: Date.now() }),
      addDoc(collection(refL, "journal"), { action: "renommage", nom: titre, ancien, texte: t("j_renommage", { par: prenom, nom: titre, ancien }), par: prenom, date: Date.now() }),
    ]);
    if (navigator.onLine) await avecDelai(ecritures); else ecritures.catch((x) => console.warn(x));
  } catch (x) {
    if (x.message !== "delai") { console.error(x); erreur(expliquer(x)); return; }
  }
  const listes = mesListes();
  const l = listes.find((x) => x.id === id);
  if (l) { l.titre = titre; sauverListes(listes); remplirChoix(); }
  pop(t("popListeRenommee", { titre }), "liste");
  if (!$("accueil").hidden) montrerAccueil();
});
// Puis-je renommer cette liste ? Son créateur, ou un participant d'une ancienne liste sans créateur
const peutRenommer = (l) => l.proprietaire === utilisateur.uid || !l.proprietaire;
$("creer").addEventListener("click", () => ouvrirNom());
$("nouvelle-liste").addEventListener("click", () => ouvrirNom());

// Basculer d'une liste à l'autre
$("choix-liste").addEventListener("change", () => {
  const choisie = mesListes().find((l) => l.id === $("choix-liste").value);
  if (choisie) popApresChargement("popListeOuverte", { titre: choisie.titre }, "liste");
  allerA($("choix-liste").value);
});

// Quitter la liste : je ne suis plus participant (elle n'est pas supprimée pour les autres)
$("oublier").addEventListener("click", () => quitterListe(listeId));
async function quitterListe(id) {
  const restantes = mesListes().filter((l) => l.id !== id);
  const retiree = mesListes().find((l) => l.id === id);
  // Hors ligne, l'écriture attend le réseau : on n'attend pas sa réponse (elle partira au retour du réseau)
  const ecriture = updateDoc(doc(db, "listes", id), { membres: arrayRemove(utilisateur.uid), ["noms." + utilisateur.uid]: deleteField() });
  try {
    if (navigator.onLine) await avecDelai(ecriture);
    else ecriture.catch((e) => console.warn(e));
  } catch (e) {
    if (e.message !== "delai") { console.error(e); erreur(expliquer(e)); return; }
  }
  sauverListes(restantes);
  popApresChargement("popQuitter", { titre: retiree ? retiree.titre : titreActuel }, "retrait");
  if (restantes.length) { ecrire("derniereListe", restantes[0].id); allerA(restantes[0].id); }
  else { effacer("derniereListe"); allerA(""); }
}

// ---------- Supprimer une liste (pour tout le monde) ----------
// Seul le créateur (« proprietaire ») peut le faire. Une ancienne liste sans créateur :
// un de ses participants la réserve d'abord (il en devient le créateur), puis la supprime.
// Les articles et l'historique sont effacés avant la liste (après, plus personne n'y aurait accès).
let suppression = null;   // { id, d } : la liste affichée dans la feuille
async function ouvrirSuppression(id) {
  fermerMenu();
  suppression = null;
  $("sup-quitter").dataset.id = id;
  const titreLocal = (mesListes().find((l) => l.id === id) || {}).titre || titreActuel;
  $("sup-nom").textContent = "« " + titreLocal + " »";
  $("sup-ok").hidden = true; $("sup-refus").hidden = true; $("sup-quitter").hidden = true;
  $("sup-chargement").hidden = false;
  $("sup-chargement").textContent = t("supChargement");
  $("sup-confirmer").disabled = false;
  ouvrirFeuille("feuille-supprimer");
  if (!navigator.onLine) { $("sup-chargement").textContent = t("supHorsLigne"); return; }
  try {
    const snap = await avecDelai(getDoc(doc(db, "listes", id)));
    if (!snap.exists()) { $("sup-chargement").textContent = t("listeSupprimee"); return; }
    const d = snap.data();
    const proprio = d.proprietaire || "";
    const moiDedans = (d.membres || []).includes(utilisateur.uid);
    const noms = d.noms || {};
    $("sup-chargement").hidden = true;
    $("sup-nom").textContent = "« " + (d.titre || titreLocal) + " »";
    if (proprio === utilisateur.uid || (!proprio && moiDedans)) {
      const articles = await avecDelai(getDocs(collection(db, "listes", id, "articles")));
      const listeNoms = (d.membres || []).map((u) => u === utilisateur.uid ? t("toi") : (noms[u] || "?"));
      $("sup-participants").textContent = t("supParticipants", { n: listeNoms.length, noms: listeNoms.join(", ") });
      $("sup-articles").textContent = t("supArticles", { n: articles.size });
      $("sup-ok").hidden = false;
      suppression = { id, d };
    } else {
      $("sup-refus").textContent = t("supPasCreateur", { nom: noms[proprio] || t("quelquun") });
      $("sup-refus").hidden = false;
      $("sup-quitter").hidden = !moiDedans;
    }
  } catch (e) {
    console.error(e);
    $("sup-chargement").textContent = e.message === "delai" ? t("supHorsLigne") : expliquer(e);
  }
}
$("supprimer-liste").addEventListener("click", () => ouvrirSuppression(listeId));
$("sup-annuler").addEventListener("click", () => fermerFeuille("feuille-supprimer"));
$("sup-quitter").addEventListener("click", () => { const s = suppression; fermerFeuille("feuille-supprimer"); quitterListe(s ? s.id : $("sup-quitter").dataset.id); });
$("sup-confirmer").addEventListener("click", async () => {
  if (!suppression) return;
  const { id, d } = suppression;
  if (!navigator.onLine) { $("sup-chargement").hidden = false; $("sup-chargement").textContent = t("supHorsLigne"); return; }
  $("sup-confirmer").disabled = true;
  $("sup-confirmer").textContent = t("supEnCours");
  const refL = doc(db, "listes", id);
  try {
    // Ancienne liste sans créateur : je la réserve et j'en deviens le créateur (permis aux participants)
    if (!d.proprietaire) {
      await avecDelai(updateDoc(refL, { proprietaire: utilisateur.uid, ouverte: false, code: d.code || nouveauCode(), maj: Date.now() }));
    }
    for (const sous of ["articles", "journal"]) {
      const docs = (await avecDelai(getDocs(collection(db, "listes", id, sous)))).docs;
      for (let i = 0; i < docs.length; i += 400) {
        const lot = writeBatch(db);
        docs.slice(i, i + 400).forEach((x) => lot.delete(x.ref));
        await avecDelai(lot.commit(), 15000);
      }
    }
    await avecDelai(deleteDoc(refL));
  } catch (e) {
    console.error(e);
    $("sup-confirmer").disabled = false;
    $("sup-confirmer").textContent = t("supConfirmer");
    $("sup-chargement").hidden = false;
    $("sup-chargement").textContent = e.message === "delai" ? t("supHorsLigne") : expliquer(e);
    return;
  }
  fermerFeuille("feuille-supprimer");
  const restantes = mesListes().filter((l) => l.id !== id);
  sauverListes(restantes);
  popApresChargement("popSupprimee", { titre: d.titre || "" }, "retrait");
  if (lire("derniereListe") === id) effacer("derniereListe");
  if (id !== listeId && !$("accueil").hidden) { montrerAccueil(); pop(t("popSupprimee", { titre: d.titre || "" }), "retrait"); return; }
  if (restantes.length) { ecrire("derniereListe", restantes[0].id); allerA(restantes[0].id); }
  else allerA("");
});

$("ouvrir").addEventListener("submit", (e) => {
  e.preventDefault();
  const saisie = $("lien-saisi").value.trim();
  const id = saisie.includes("liste=") ? new URLSearchParams(saisie.split("?")[1]).get("liste") : saisie;
  const invit = saisie.includes("invit=") ? new URLSearchParams(saisie.split("?")[1]).get("invit") : "";
  if (ID_VALIDE.test(id || "")) location.href = "?liste=" + id + (invit ? "&invit=" + encodeURIComponent(invit) : "");
  else annoncer(t("lienInconnu"));
});

$("form-prenom").addEventListener("submit", (e) => {
  e.preventDefault();
  prenom = $("champ-prenom").value.trim();
  if (!prenom) return;
  ecrire("prenom", prenom);
  if (!entree) { entrer(); return; }
  changerPrenomCompte(utilisateur, prenom).catch((err) => console.warn(err));
  majQui();
  majPrenomAffiche();
  montrer("compte");
});

$("changer-prenom").addEventListener("click", () => {
  $("champ-prenom").value = prenom;
  montrer("prenom-zone");
  $("champ-prenom").focus();
});

// ---------- Feuilles (fenêtres qui montent du bas) et menu « ⋯ » ----------
function ouvrirFeuille(id) {
  const f = $(id);
  if (!f.open) f.showModal();
}
function fermerFeuille(id) { if ($(id).open) $(id).close(); }
document.querySelectorAll("dialog.feuille").forEach((f) => {
  f.querySelectorAll(".fermer-feuille").forEach((b) => b.addEventListener("click", () => f.close()));
  // Appui en dehors de la feuille (sur le fond assombri) : on ferme
  f.addEventListener("click", (e) => { if (e.target === f) f.close(); });
});
function fermerMenu() {
  $("menu-liste").hidden = true;
  $("menu-btn").setAttribute("aria-expanded", "false");
}
$("menu-btn").addEventListener("click", (e) => {
  e.stopPropagation();
  const ouvert = $("menu-liste").hidden;
  $("menu-liste").hidden = !ouvert;
  $("menu-btn").setAttribute("aria-expanded", String(ouvert));
});
document.addEventListener("click", (e) => { if (!e.target.closest(".menu-zone")) fermerMenu(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") fermerMenu(); });
// Les actions du menu le referment (sauf le choix de liste)
$("menu-liste").addEventListener("click", (e) => { if (e.target.closest(".menu-item")) setTimeout(fermerMenu); });
$("partager-btn").addEventListener("click", () => ouvrirFeuille("feuille-partager"));
// QR code de l'appli (Compte) : ouvre la page de présentation, compté comme « source_qr »
const LIEN_APPLI = new URL("presentation.html?src=qr", location.href).href;
$("montrer-qr").addEventListener("click", () => ouvrirFeuille("feuille-qr"));
// Lien de dons : affiché seulement si l'adresse est remplie dans dons-config.js
if (lienDons()) {
  $("dons-lien").href = lienDons();
  $("dons").hidden = false;
  $("dons-lien").addEventListener("click", () => compter("clics_dons"));
}
$("qr-partager").addEventListener("click", async () => {
  const lien = LIEN_APPLI.replace("src=qr", "src=lien");
  if (navigator.share) {
    try { await navigator.share({ title: "Listamigo", url: lien }); return; }
    catch (e) { if (e.name === "AbortError") return; }
  }
  try { await navigator.clipboard.writeText(lien); pop(t("lienCopie")); annoncer(t("lienCopie")); }
  catch (e) { window.prompt("", lien); }
});
$("voir-activite").addEventListener("click", () => {
  $("d-activite").open = true;
  $("d-activite").scrollIntoView({ behavior: "smooth", block: "start" });
});
function montrerOptionsAjout(montrer) {
  $("ajout-plus").hidden = !montrer;
  $("ajout-options").hidden = montrer;
  $("ajout-options").setAttribute("aria-expanded", String(montrer));
}
$("ajout-options").addEventListener("click", () => { montrerOptionsAjout(true); $("precision").focus(); });
// L'astuce du glissement : affichée jusqu'à ce qu'on la ferme
$("astuce").hidden = lire("astuce-vue") === "1";
$("astuce-fermer").addEventListener("click", () => { ecrire("astuce-vue", "1"); $("astuce").hidden = true; });

// ---------- La liste, en direct ----------
function ouvrirListe() {
  montrer("liste");
  majQui();
  $("lien").value = location.origin + location.pathname + "?liste=" + listeId;
  majPartage();
  surChangementDeLangue(majPartage);
  remplirChoix();
  if (abonnementsActifs) return;   // on ne s'abonne qu'une fois
  abonnementsActifs = true;

  const refListe = doc(db, "listes", listeId);
  const refArticles = collection(refListe, "articles");
  const refJournal = collection(refListe, "journal");
  // Le journal garde l'action et le nom : chacun le lit ensuite dans sa propre langue.
  // « texte » est gardé pour les anciennes versions de l'appli.
  const noter = (action, nom, ancien = "") =>
    addDoc(refJournal, { action, nom, ancien, texte: t("j_" + action, { par: prenom, nom, ancien }), par: prenom, date: Date.now() });

  // Titre, participants, lien d'invitation
  let jeRejoins = false;
  onSnapshot(refListe, (snap) => {
    if (!snap.exists()) {
      if (snap.metadata && snap.metadata.fromCache) return;   // hors ligne, liste jamais ouverte ici : on attend le réseau
      // La liste n'existe plus : son créateur l'a supprimée
      if (lire("derniereListe") === listeId) effacer("derniereListe");
      sauverListes(mesListes().filter((l) => l.id !== listeId));
      $("refus-texte").textContent = t("listeSupprimee");
      montrer("acces-refuse");
      return;
    }
    const d = snap.data();
    infosListe = d;
    verifierDefi(d);   // défi de coloc
    // Ancienne liste encore ouverte, pas encore rejointe : je m'ajoute comme participant
    if (!(d.membres || []).includes(utilisateur.uid) && d.ouverte !== false && !jeRejoins) {
      jeRejoins = true;
      updateDoc(refListe, { membres: arrayUnion(utilisateur.uid), ["noms." + utilisateur.uid]: prenom }).catch((e) => console.warn(e));
    }
    majAcces();
    $("titre").textContent = snap.data().titre;
    document.title = snap.data().titre + " – " + t("marque");
    titreActuel = snap.data().titre;
    majEtoiles();
    majPartage();
    memoriser(listeId, snap.data().titre, d.proprietaire || "");   // garde le nom à jour dans « Mes listes »
  }, (e) => {
    // Pas le droit de lire cette liste : elle est privée (ou n'existe pas)
    console.warn(e);
    if (lire("derniereListe") === listeId) effacer("derniereListe");
    sauverListes(mesListes().filter((l) => l.id !== listeId));
    $("refus-texte").textContent = t("accesRefuseTexte");
    montrer("acces-refuse");
  });

  // Réserver une ancienne liste à ses participants (elle reçoit un code d'invitation)
  $("reserver").addEventListener("click", async () => {
    pop(t("reservee"), "liste");
    await updateDoc(refListe, { ouverte: false, code: infosListe.code || nouveauCode(),
      proprietaire: infosListe.proprietaire || utilisateur.uid, maj: Date.now() });
  });

  // ⭐ Enregistrer la liste (ses articles) comme favorite, pour la réutiliser plus tard ; ou la retirer des favoris
  $("favori").addEventListener("click", async () => {
    const titre = titreActuel || t("titreDefaut");
    if (favoriDe(listeId, titre)) { basculerFavori(listeId, titre); return; }
    const articles = [...lignes.values()].map((li) => ({ nom: li.donnees.nom, precision: li.donnees.precision || "", qte: li.donnees.qte || 1 }));
    // Une seule fois en favoris : l'étoile apparaît tout de suite, un 2e appui la retire au lieu de recopier la liste
    const ref = doc(collection(db, "utilisateurs", utilisateur.uid, "favoris"));
    const nouveau = { titre, articles, liste: listeId, date: Date.now() };
    favoris = [{ id: ref.id, ...nouveau }, ...favoris];
    afficherFavoris();
    pop(t("popFavori", { titre }), "liste");
    await setDoc(ref, nouveau).catch((e) => console.warn(e));
  });
  $("titre-favori").addEventListener("click", () => basculerFavori(listeId, titreActuel));
  // Liste tout juste créée (ancien lien) : on retire le paramètre
  if (parametres.get("nouvelle")) history.replaceState(null, "", "?liste=" + listeId);

  // Articles (les lignes sont rangées par rayon, voir ranger())
  const lignes = new Map();
  const avecQte = (nom, qte) => (qte > 1 ? `${nom} ×${qte}` : nom);
  // « Lait » + « demi-écrémé » → « Lait (demi-écrémé) »
  const complet = (nom, precision) => (precision ? `${nom} (${precision})` : nom);

  const QTE_MAX = 100;   // quantité maximale proposée dans les menus

  // Menu de quantité précédé d'un petit libellé visible « Qté »
  function zoneQuantite(menu) {
    const zone = document.createElement("label");
    zone.className = "qte-zone";
    const texte = document.createElement("span");
    texte.className = "qte-texte";
    texte.dataset.t = "qteCourt";
    texte.textContent = t("qteCourt");
    zone.append(texte, menu);
    return zone;
  }

  function menuQuantite(id) {
    const menu = document.createElement("select");
    menu.id = id;
    menu.className = "qte";
    for (let n = 1; n <= QTE_MAX; n++) {
      const option = document.createElement("option");
      option.value = String(n);
      option.textContent = String(n);
      menu.append(option);
    }
    return menu;
  }

  const element = (balise, classe) => { const el = document.createElement(balise); el.className = classe; return el; };

  // Les trois actions sur un article, utilisées par les boutons ET par le glissement
  const cocher = (id, fait) => updateDoc(doc(refArticles, id), { fait });
  function supprimer(id, nom) {
    pop(t("popRetrait", { nom }), "retrait");
    annoncer(t("annonceRetrait", { nom }));
    return Promise.all([deleteDoc(doc(refArticles, id)), noter("retrait", nom)]);
  }

  // 🗑️ Retirer d'un coup tous les articles cochés (1er appui = demande de confirmation, 2e appui = on retire)
  const coches = () => [...lignes.entries()].filter(([, li]) => li.donnees.fait);
  let confirmation = null;   // minuteur pendant lequel le 2e appui confirme
  // Tout est coché (au moins 3 articles) : ce sont des courses finies 🎉 (elles comptent pour les récompenses)
  const coursesTerminees = () => lignes.size >= 3 && coches().length === lignes.size;
  function majRetirerCoches() {
    const n = coches().length;
    const bouton = $("retirer-coches");
    bouton.hidden = n === 0;
    if (n === 0) { clearTimeout(confirmation); confirmation = null; }
    const fin = coursesTerminees();
    bouton.textContent = t(confirmation ? (fin ? "finirConfirmer" : "retirerCochesConfirmer") : (fin ? "finirCourses" : "retirerCoches"), { n });
    bouton.classList.toggle("a-confirmer", Boolean(confirmation));
    bouton.classList.toggle("fin", fin && !confirmation);
  }
  $("retirer-coches").addEventListener("click", () => {
    const liste = coches();
    if (!liste.length) return;
    if (!confirmation) {
      confirmation = setTimeout(() => { confirmation = null; majRetirerCoches(); }, 4000);
      majRetirerCoches();
      return;
    }
    clearTimeout(confirmation); confirmation = null;
    const noms = liste.map(([, li]) => complet(li.donnees.nom, li.donnees.precision));
    if (coursesTerminees()) {
      pop(t("popFini"), "liste");
      annoncer(t("popFini"));
      coursesFinies(refListe, infosListe, liste.length);
    } else {
      pop(t("popRetraitCoches", { n: liste.length }), "retrait");
      annoncer(t("popRetraitCoches", { n: liste.length }));
    }
    Promise.all([...liste.map(([id]) => deleteDoc(doc(refArticles, id))), noter("retrait", noms.join(", "))])
      .catch((e) => { console.error(e); erreur(expliquer(e)); });
    majRetirerCoches();
  });

  // Chaque ligne (<li>) contient :
  //  - deux fonds colorés, visibles quand on glisse la carte (cocher à droite, supprimer à gauche) ;
  //  - la carte : case à cocher, puis un bouton (emoji, nom, précision, quantité) qui ouvre la fiche de l'article.
  function creerLigne(id, d) {
    const li = element("li", "ligne");
    const fondCocher = element("div", "fond fond-droite");
    const fondSupprimer = element("div", "fond fond-gauche");
    const carte = element("div", "carte");
    const case_ = document.createElement("input");
    case_.type = "checkbox";
    case_.id = "a-" + id;
    const ouvrir = element("button", "ouvrir");   // appui = modifier, quantité, retirer
    ouvrir.type = "button";
    const emoji = element("span", "emoji");
    emoji.setAttribute("aria-hidden", "true");
    const etiquette = element("span", "nom");
    const detail = element("span", "detail");       // la précision, sous le nom
    const textes = element("span", "textes");
    textes.append(etiquette, detail);
    const pastille = element("span", "pastille-qte");
    ouvrir.append(emoji, textes, pastille);
    const avatar = creerAvatar("");
    carte.append(case_, ouvrir, avatar);
    li.append(fondCocher, fondSupprimer, carte);
    li.donnees = d;
    li.parts = { fondCocher, fondSupprimer, case_, ouvrir, emoji, etiquette, detail, textes, pastille, avatar };

    case_.addEventListener("change", () => cocher(id, case_.checked));
    ouvrir.addEventListener("click", () => ouvrirArticle(id));

    // Glisser : à droite = cocher / décocher, à gauche = supprimer
    activerGlisser(carte, {
      droite: () => cocher(id, !li.donnees.fait),
      gauche: () => supprimer(id, complet(li.donnees.nom, li.donnees.precision)),
    });

    majLigne(li);
    return li;
  }

  function majLigne(li) {
    const d = li.donnees;
    const p = li.parts;
    const qte = d.qte || 1;
    const nom = traduireNom(d.nom, langue);   // dans la langue de chacun (la liste partagée ne change pas)
    p.case_.checked = !!d.fait;
    p.case_.setAttribute("aria-label", complet(nom, d.precision));
    p.emoji.textContent = classer(d.nom).emoji;
    p.etiquette.textContent = nom;
    p.detail.textContent = d.precision || "";
    p.detail.hidden = !d.precision;
    p.pastille.textContent = "×" + qte;
    p.pastille.hidden = qte <= 1;
    p.ouvrir.setAttribute("aria-label", t("modifierNom", { nom: avecQte(complet(nom, d.precision), qte) }));
    majAvatar(p.avatar, d.par);
    p.fondCocher.textContent = d.fait ? t("glisserDecocher") : t("glisserCocher");
    p.fondSupprimer.textContent = t("glisserSupprimer");
    li.classList.toggle("fait", !!d.fait);
  }

  // ----- La fiche d'un article (nom, précision, quantité, retirer) -----
  let articleOuvert = null;
  const qteFiche = $("fa-qte");
  for (let n = 1; n <= QTE_MAX; n++) qteFiche.add(new Option(String(n), String(n)));
  function ouvrirArticle(id) {
    const li = lignes.get(id);
    if (!li) return;
    articleOuvert = id;
    $("fa-nom").value = traduireNom(li.donnees.nom, langue);
    $("fa-precision").value = li.donnees.precision || "";
    qteFiche.value = String(li.donnees.qte || 1);
    ouvrirFeuille("feuille-article");
  }
  $("form-article").addEventListener("submit", async (e) => {
    e.preventDefault();
    const li = lignes.get(articleOuvert);
    fermerFeuille("feuille-article");
    if (!li) return;
    const id = articleOuvert;
    // Nom pas changé (même s'il est affiché traduit) : on garde le nom d'origine de la liste
    const saisi = $("fa-nom").value.trim();
    const nom = saisi === traduireNom(li.donnees.nom, langue) ? li.donnees.nom : saisi;
    const precision = $("fa-precision").value.trim();
    const qte = Number(qteFiche.value);
    if (!nom) return;
    const ancien = complet(li.donnees.nom, li.donnees.precision);
    const nouveau = complet(nom, precision);
    const ecritures = [];
    if (nouveau !== ancien) {
      li.donnees = { ...li.donnees, nom, precision };
      retenir([nom]);
      retenirPrecision(precision);
      pop(t("popModif", { nom: nouveau }), "modif");
      annoncer(t("annonceModif", { ancien, nom: nouveau }));
      ecritures.push(updateDoc(doc(refArticles, id), { nom, precision }), noter("modification", nouveau, ancien));
    }
    if (qte !== (li.donnees.qte || 1)) {
      li.donnees = { ...li.donnees, qte };
      if (nouveau === ancien) pop(t("popQte", { nom: nouveau, qte }), "modif");
      annoncer(t("annonceQte", { nom: nouveau, qte }));
      ecritures.push(updateDoc(doc(refArticles, id), { qte }), noter("quantite", avecQte(nouveau, qte)));
    }
    if (!ecritures.length) return;
    majLigne(li);
    ranger();   // le nouveau nom peut changer de rayon
    await Promise.all(ecritures);
  });
  $("fa-retirer").addEventListener("click", () => {
    const li = lignes.get(articleOuvert);
    fermerFeuille("feuille-article");
    if (li) supprimer(articleOuvert, complet(li.donnees.nom, li.donnees.precision));
  });


  // ----- Rayons : on range chaque ligne dans le groupe de son rayon -----
  // En mode magasin, les articles cochés partent dans un dernier groupe « Dans le panier ».
  const groupes = new Map();   // code du rayon → { bloc, titre, liste }
  // ----- Replier / déplier un rayon avec la petite flèche -----
  // Les rayons repliés sont mémorisés sur l'appareil (clé « replies »).
  const replies = () => { try { return new Set(JSON.parse(lire("replies")) || []); } catch (e) { return new Set(); } };
  function appliquerRepli(g) {
    const replie = replies().has(g.code);
    g.liste.hidden = replie;
    g.bloc.classList.toggle("replie", replie);
    g.bouton.setAttribute("aria-expanded", String(!replie));
  }
  function replier(codes, replie) {
    const ensemble = replies();
    codes.forEach((code) => (replie ? ensemble.add(code) : ensemble.delete(code)));
    ecrire("replies", JSON.stringify([...ensemble]));
    groupes.forEach(appliquerRepli);
  }
  $("tout-replier").addEventListener("click", () => replier([...groupes.keys()], true));
  $("tout-deplier").addEventListener("click", () => replier([...groupes.keys()], false));

  function groupe(code) {
    if (!groupes.has(code)) {
      const bloc = element("section", "rayon");
      bloc.dataset.rayon = code;
      const titre = element("h3", "rayon-titre");
      const bouton = element("button", "rayon-bouton");   // le titre entier est cliquable
      bouton.type = "button";
      const fleche = element("span", "fleche");
      fleche.textContent = "▾";
      fleche.setAttribute("aria-hidden", "true");
      const nom = element("span", "rayon-nom");
      bouton.append(fleche, nom);
      titre.append(bouton);
      const liste = element("ul", "rayon-liste");
      liste.id = "rayon-" + code;
      bouton.setAttribute("aria-controls", liste.id);
      bloc.append(titre, liste);
      const g = { code, bloc, titre, bouton, nom, liste };
      bouton.addEventListener("click", () => replier([code], !replies().has(code)));
      groupes.set(code, g);
      appliquerRepli(g);
    }
    return groupes.get(code);
  }
  // Place un élément à la bonne position, seulement s'il n'y est pas déjà
  // (déplacer un élément lui ferait perdre le focus pendant qu'on l'utilise)
  function placer(parent, el, position) {
    if (parent.children[position] !== el) parent.insertBefore(el, parent.children[position] || null);
  }
  function ranger() {
    const magasin = modeMagasinActif();
    const parGroupe = new Map();
    const triees = [...lignes.values()].sort((a, b) => (a.donnees.date || 0) - (b.donnees.date || 0));
    for (const li of triees) {
      const code = magasin && li.donnees.fait ? "panier" : classer(li.donnees.nom).rayon;
      if (!parGroupe.has(code)) parGroupe.set(code, []);
      parGroupe.get(code).push(li);
    }
    const ordre = [...RAYONS.map((r) => r.code), "panier"].filter((code) => parGroupe.has(code));
    ordre.forEach((code, i) => {
      const g = groupe(code);
      const items = parGroupe.get(code);
      const emoji = code === "panier" ? "✅" : emojiRayon(code);
      g.nom.textContent = `${emoji} ${t("rayon_" + code)} (${items.length})`;
      placer($("articles"), g.bloc, i);
      items.forEach((li, j) => placer(g.liste, li, j));
    });
    for (const [code, g] of groupes) if (!parGroupe.has(code)) g.bloc.remove();
    $("vide").hidden = lignes.size > 0;
    majRetirerCoches();
  }

  surChangementDeLangue(() => { lignes.forEach((li) => majLigne(li)); ranger(); });
  // Un article mal formé (par exemple un nombre à la place du nom) ne doit pas bloquer l'affichage de la liste
  const propre = (d) => ({ ...d, nom: String(d.nom ?? "?"), precision: String(d.precision || ""), par: String(d.par || "") });
  onSnapshot(query(refArticles, orderBy("date")), (snap) => {
    snap.docChanges().forEach((ch) => {
      const id = ch.doc.id;
      if (ch.type === "removed") { lignes.get(id)?.remove(); lignes.delete(id); }
      else if (ch.type === "added") { lignes.set(id, creerLigne(id, propre(ch.doc.data()))); }
      else {   // modifié : on met à jour sur place
        const li = lignes.get(id);
        li.donnees = propre(ch.doc.data());
        majLigne(li);
      }
    });
    retenir([...lignes.values()].map((li) => li.donnees.nom).reverse());   // pour les suggestions
    ranger();
  }, (e) => console.warn("Articles", e));

  // ----- Mode magasin -----
  const afficherMagasin = (actif, ecranAllume) => {
    $("magasin").textContent = actif ? t("magasinOff") : t("magasinOn");
    $("magasin").setAttribute("aria-pressed", String(actif));
    $("ecran-allume").hidden = !(actif && ecranAllume);
    ranger();
  };
  $("magasin").addEventListener("click", () => { fermerMenu(); changerModeMagasin(!modeMagasinActif(), afficherMagasin); });
  $("magasin-sortir").addEventListener("click", () => changerModeMagasin(false, afficherMagasin));
  surChangementDeLangue(() => afficherMagasin(modeMagasinActif(), !$("ecran-allume").hidden));
  changerModeMagasin(modeMagasinMemorise(), afficherMagasin);

  // ----- Assistant recettes : ajouter les ingrédients à la liste ouverte (voir preparerRecettesV14) -----
  actionsListe.ajouter = async (articles) => {
    retenir(articles.map((a) => a.nom));
    pop(t("popRecetteAjout", { n: articles.length }), "ajout");
    const maintenant = Date.now();
    montrer("liste");   // tout de suite, même hors ligne (les ajouts partiront au retour du réseau)
    await Promise.all([
      ...articles.map((a, i) => addDoc(refArticles, { ...a, fait: false, par: prenom, date: maintenant + i })),
      noter("ajout", articles.map((a) => a.nom).join(", ")),
    ]);
  };

  // Menu de quantité du formulaire d'ajout
  const qteAjout = menuQuantite("qte-ajout");
  $("qte-ajout-zone").append(qteAjout);
  remplirSuggestions();

  $("form-ajout").addEventListener("submit", async (e) => {
    e.preventDefault();
    const nom = $("nouvel-article").value.trim();
    if (!nom) return;
    const qte = Number(qteAjout.value);
    const precision = $("precision").value.trim();
    const nomComplet = avecQte(complet(nom, precision), qte);
    $("nouvel-article").value = "";
    $("precision").value = "";
    qteAjout.value = "1";
    montrerOptionsAjout(false);
    $("nouvel-article").focus();
    retenir([nom]);
    retenirPrecision(precision);
    pop(t("popAjout", { nom: `${classer(nom).emoji} ${nomComplet}` }), "ajout");
    annoncer(t("annonceAjout", { nom: nomComplet }));
    await Promise.all([
      addDoc(refArticles, { nom, precision, qte, fait: false, par: prenom, date: Date.now() }),
      noter("ajout", nomComplet),
    ]);
  });

  // Activité (30 dernières lignes)
  let entrees = [];
  function afficherJournal() {
    $("journal").replaceChildren(...entrees.map(({ action, nom, ancien, par, texte, date }) => {
      const li = document.createElement("li");
      const heure = new Date(date).toLocaleString(langue, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
      li.append(creerAvatar(par || ""), ` ${heure} · ${action ? t("j_" + action, { par, nom, ancien }) : texte}`);
      return li;
    }));
  }
  surChangementDeLangue(afficherJournal);
  onSnapshot(query(refJournal, orderBy("date", "desc"), limit(30)), (snap) => {
    entrees = snap.docs.map((d) => d.data());
    afficherJournal();
  }, (e) => console.warn("Journal", e));
}

$("copier").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText($("lien").value); annoncer(t("lienCopie")); pop(t("lienCopie")); }
  catch (e) { $("lien").select(); annoncer(t("lienASelectionner")); }
});

// ---------- Accès à la liste : participants, lien d'invitation, bouton « Réserver » ----------
let infosListe = {};
function majAcces() {
  const d = infosListe;
  const noms = Object.values(d.noms || {}).filter(Boolean);
  $("participants").textContent = noms.length ? t("participants", { noms: noms.join(", ") }) : "";
  const reservee = d.ouverte === false;
  $("reserver-zone").hidden = reservee;
  // Le lien contient le code secret seulement quand la liste est réservée
  $("lien").value = location.origin + location.pathname + "?liste=" + listeId + (reservee && d.code ? "&invit=" + d.code : "")
    + (estMembre ? "&parrain=" + utilisateur.uid : "");   // un ami qui crée son compte depuis ce lien compte comme parrainé
  majPartage();
}
surChangementDeLangue(majAcces);

// ---------- En-tête et compte ----------
function majQui() {
  if (!prenom) return;
  $("qui").replaceChildren(creerAvatar(prenom), quiTexte());
  $("qui").setAttribute("aria-label", t("monCompte"));
}
function majPrenomAffiche() { $("prenom-actuel").textContent = t("prenomActuel", { prenom }); }
surChangementDeLangue(majPrenomAffiche);
$("qui").addEventListener("click", () => montrer("compte"));
document.querySelectorAll(".vers-compte").forEach((b) => b.addEventListener("click", () => {
  montrer("compte");
  if (!estMembre) $("devenir-email").focus();
}));
$("refus-retour").addEventListener("click", () => { effacer("derniereListe"); allerA(""); });

// Barre du bas
document.querySelectorAll("#barre button").forEach((b) => b.addEventListener("click", () => {
  const onglet = b.dataset.onglet;
  if (onglet === "listes") {
    // Déjà sur la liste : un 2e appui ramène à l'accueil (toutes mes listes, favoris)
    if (!$("liste").hidden) montrerAccueil();
    else if (listeId && abonnementsActifs && $("acces-refuse").hidden) montrer("liste");
    else if (!$("acces-refuse").hidden || !listeId) montrerAccueil();
    else montrer("liste");
  } else montrer(onglet);
}));

// Logo et nom « Listamigo » de l'en-tête : retour à l'accueil (mes listes)
$("marque-lien").addEventListener("click", (e) => {
  if ($("barre").hidden) return;   // pas encore dans l'appli (connexion, prénom) : simple rechargement
  e.preventDefault();
  if (document.querySelector("dialog[open]")) document.querySelectorAll("dialog[open]").forEach((d) => d.close());
  montrerAccueil();
  window.scrollTo(0, 0);
});

// ---------- Listes favorites ----------
let favoris = [];
function abonnerFavoris() {
  const q = query(collection(db, "utilisateurs", utilisateur.uid, "favoris"), orderBy("date", "desc"));
  onSnapshot(q, (snap) => {
    favoris = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    afficherFavoris();
  }, (e) => console.warn("Favoris", e));
}
function ligneFavori(f) {
  const li = document.createElement("li");
  const nom = document.createElement("span");
  nom.className = "fav-nom";
  const petit = document.createElement("small");
  petit.textContent = t("favoriArticles", { n: f.articles.length });
  nom.append(f.titre, petit);
  // « Ouvrir » la vraie liste si je la vois encore ; « Refaire » repart d'une copie (nouvelle liste)
  const origine = listeDuFavori(f);
  const ouvrir = document.createElement("button");
  ouvrir.type = "button";
  ouvrir.className = "petit-btn fav-ouvrir";
  ouvrir.textContent = t("favoriOuvrir");
  ouvrir.hidden = !origine;
  ouvrir.addEventListener("click", () => { if (origine) allerA(origine.id); });
  const utiliser = document.createElement("button");
  utiliser.type = "button";
  utiliser.className = origine ? "lien-btn fav-refaire" : "petit-btn fav-refaire";
  utiliser.textContent = t("favoriRefaire");
  utiliser.setAttribute("aria-label", t("favoriRefaireAria", { titre: f.titre }));
  utiliser.addEventListener("click", () => creerListeAvec(f.titre, f.articles, "popFavoriListe"));
  const suppr = document.createElement("button");
  suppr.type = "button";
  suppr.className = "fav-suppr";
  suppr.textContent = "✕";
  suppr.setAttribute("aria-label", t("favoriSupprimer", { titre: f.titre }));
  suppr.addEventListener("click", () => deleteDoc(doc(db, "utilisateurs", utilisateur.uid, "favoris", f.id)));
  const actions = document.createElement("span");
  actions.className = "fav-actions";
  actions.append(ouvrir, utiliser);
  li.append(nom, actions, suppr);
  return li;
}
// La liste d'origine d'un favori, si elle est encore dans mes listes (anciens favoris : même nom)
function listeDuFavori(f) {
  const listes = mesListes();
  if (f.liste) return listes.find((l) => l.id === f.liste) || null;
  const memeNom = listes.filter((l) => l.titre === f.titre);
  return memeNom.length === 1 ? memeNom[0] : null;
}
function afficherFavoris() {
  $("favoris").replaceChildren(...favoris.map(ligneFavori));
  $("favoris-vide").hidden = favoris.length > 0;
  $("accueil-favoris-liste").replaceChildren(...favoris.map(ligneFavori));
  $("accueil-favoris").hidden = favoris.length === 0;
  majEtoiles();
}
// Le favori d'une liste : celui qui garde son identifiant, ou (anciens favoris) celui qui a le même titre
function favoriDe(id, titre) {
  return favoris.find((f) => f.liste === id) || favoris.find((f) => !f.liste && titre && f.titre === titre) || null;
}
// Appui sur ⭐ : retire la liste des favoris
async function basculerFavori(id, titre) {
  const f = favoriDe(id, titre);
  if (!f) return;
  pop(t("popFavoriRetire", { titre: f.titre }), "retrait");
  favoris = favoris.filter((x) => x.id !== f.id);
  afficherFavoris();
  await deleteDoc(doc(db, "utilisateurs", utilisateur.uid, "favoris", f.id)).catch((e) => console.warn(e));
}
// Étoiles : à côté du titre de la liste ouverte, dans le menu ⋯ et sur l'accueil
function majEtoiles() {
  const ouverte = listeId ? favoriDe(listeId, titreActuel) : null;
  $("titre-favori").hidden = !ouverte;
  $("titre-favori").setAttribute("aria-label", t("favoriRetirer"));
  $("titre-favori").title = t("favoriRetirer");
  $("favori").textContent = ouverte ? t("favoriRetirerMenu") : t("favoriMenu");
  document.querySelectorAll("#accueil-listes li").forEach((li) => {
    const b = li.querySelector(".etoile-favori");
    const est = !!favoriDe(li.dataset.id, li.dataset.titre);
    b.hidden = !est;
    b.setAttribute("aria-label", t("favoriRetirer") + " : " + li.dataset.titre);
  });
}
surChangementDeLangue(afficherFavoris);

// ---------- Recettes (onglet « Recettes ») ----------
// actionsListe.ajouter est rempli quand une liste est ouverte (voir ouvrirListe)
const actionsListe = { ajouter: null };
function preparerRecettesV14() {
  preparerRecettes({
    surNouvelleListe: (titre, articles) => { recetteUtilisee(); return creerListeAvec(titre, articles, "popListeRecette"); },
    surAjouterIci: (articles) => { recetteUtilisee(); return actionsListe.ajouter && actionsListe.ajouter(articles); },
    // Le serveur vérifie ce « jeton » pour être sûr que la demande vient d'un membre connecté
    jeton: () => utilisateur.getIdToken(),
    estMembre,
    titreListe: () => (actionsListe.ajouter ? titreActuel : ""),
  });
}

// ---------- Partage : WhatsApp, X, e-mail, Instagram ----------
let titreActuel = "";
function messagePartage() { return t("messagePartage", { titre: titreActuel || t("titreDefaut") }); }
function majPartage() {
  const lien = $("lien").value;
  const texte = messagePartage();
  $("p-whatsapp").href = "https://wa.me/?text=" + encodeURIComponent(texte + " " + lien);
  $("p-x").href = "https://x.com/intent/post?text=" + encodeURIComponent(texte) + "&url=" + encodeURIComponent(lien);
  $("p-mail").href = "mailto:?subject=" + encodeURIComponent(titreActuel || t("titreDefaut"))
    + "&body=" + encodeURIComponent(texte + "\n\n" + lien);
}
// Instagram n'a pas de lien de partage pour les sites web.
// Sur téléphone, on ouvre le menu de partage du téléphone (Instagram y apparaît).
// Sinon, on copie le lien pour le coller dans un message Instagram.
$("p-instagram").addEventListener("click", async () => {
  const lien = $("lien").value;
  if (navigator.share) {
    try { await navigator.share({ title: titreActuel, text: messagePartage(), url: lien }); return; }
    catch (e) { if (e.name === "AbortError") return; }
  }
  try { await navigator.clipboard.writeText(lien); pop(t("instaCopie")); annoncer(t("instaCopie")); }
  catch (e) { $("lien").select(); annoncer(t("lienASelectionner")); }
});

demarrer();
