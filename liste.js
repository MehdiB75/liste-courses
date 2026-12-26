import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager, waitForPendingWrites,
  doc, collection, setDoc, updateDoc, addDoc, deleteDoc, onSnapshot, query, orderBy, limit, where,
  arrayUnion, arrayRemove, deleteField }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { firebaseConfig } from "./firebase-config.js?v=21";
import { LANGUES, langue, changerLangue, t, appliquerTextes } from "./langues.js?v=21";
import { RAYONS, classer, ordreRayon, emojiRayon } from "./catalogue.js?v=21";
import { activerGlisser } from "./glisser.js?v=21";
import { changerModeMagasin, modeMagasinActif, modeMagasinMemorise } from "./magasin.js?v=21";
import { preparerRecettes } from "./recette.js?v=21";
import { preparerRecompenses, coursesFinies, recetteUtilisee, verifierDefi, themesGagnes, profilPret } from "./recompenses.js?v=21";
import { preparerInstallation } from "./installer.js?v=21";
import { preparerConnexion, preparerCompte, changerPrenomCompte, avantChangementDeCompte, prenomGoogle } from "./compte.js?v=21";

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
let abonnementsActifs = false;

// ---------- Langue ----------
// Fonctions à relancer quand la langue change (textes créés par le JavaScript)
const aRafraichir = [];
function surChangementDeLangue(fn) { aRafraichir.push(fn); }

// ---------- Thèmes ----------
// Le bouton fait défiler les thèmes. Les couleurs de chaque thème sont dans liste.css.
const THEMES = [
  { code: "fun", icone: "🎉", couleur: "#6b2bd9" },
  { code: "nature", icone: "🌿", couleur: "#2f6b3a", membre: true },
  { code: "sombre", icone: "🌙", couleur: "#14121c" },
  { code: "disco", icone: "🪩", couleur: "#1a0633", membre: true },
  { code: "ocean", icone: "🌊", couleur: "#0b6e99", recompense: true },    // gagné par le parrainage
  { code: "bonbon", icone: "🍬", couleur: "#ff7eb6", recompense: true },   // gagné par le défi de coloc
];
// Les thèmes marqués « membre: true » sont un avantage du compte : invités et visiteurs ont Fun et Sombre.
// Pour ajouter un thème : une ligne ici, ses couleurs dans liste.css, son nom (theme_xxx) dans langues.js.
// Les thèmes « recompense: true » se gagnent (voir recompenses.js).
const themesPermis = () => THEMES.filter((th) =>
  th.recompense ? estMembre && themesGagnes().has(th.code) : estMembre || !th.membre);
function verifierTheme() {
  const th = themeActuel();
  const enAttente = th.recompense && estMembre && !profilPret();   // mes thèmes gagnés ne sont pas encore chargés
  if (!enAttente && !themesPermis().includes(th)) {
    document.documentElement.dataset.theme = "fun";
    ecrire("theme", "fun");
  }
  $("themes-reserves").hidden = estMembre;
  afficherTheme();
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
function preparerThemes() {
  afficherTheme();
  surChangementDeLangue(afficherTheme);
  $("theme").addEventListener("click", () => {
    const permis = themesPermis();
    const suivant = permis[(permis.indexOf(themeActuel()) + 1) % permis.length];
    document.documentElement.dataset.theme = suivant.code;
    ecrire("theme", suivant.code);
    afficherTheme();
    annoncer(t("themeChoisi", { nom: t("theme_" + suivant.code) }));
  });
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
  preparerRecompenses({ db, utilisateur, estMembre, pop, surChangementDeLangue,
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

// Rejoindre une liste avec un lien d'invitation (?liste=…&invit=CODE)
async function rejoindre(id, code) {
  try {
    await avecDelai(updateDoc(doc(db, "listes", id),
      { membres: arrayUnion(utilisateur.uid), ["noms." + utilisateur.uid]: prenom, codeUtilise: code, maj: Date.now() }));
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
      { membres: arrayUnion(utilisateur.uid), ["noms." + utilisateur.uid]: prenom, ...(l.code ? { codeUtilise: l.code } : {}) }))),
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
    li.append(a);
    return li;
  }));
  montrer("accueil");
}

// Crée une liste (vide, ou avec des articles : recette, favorite) et l'ouvre.
// Le créateur en est le propriétaire et le premier participant. Elle est privée dès le départ.
async function creerListeAvec(titre, articles = [], popCle = "popListeCreee") {
  $("erreur").hidden = true;
  if (limiteAtteinte()) { montrerAccueil(); $("limite-message").hidden = false; return; }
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
const creerListe = () => creerListeAvec(t("nouvelleListe"));
$("creer").addEventListener("click", creerListe);
$("nouvelle-liste").addEventListener("click", creerListe);

// Basculer d'une liste à l'autre
$("choix-liste").addEventListener("change", () => {
  const choisie = mesListes().find((l) => l.id === $("choix-liste").value);
  if (choisie) popApresChargement("popListeOuverte", { titre: choisie.titre }, "liste");
  allerA($("choix-liste").value);
});

// Quitter la liste : je ne suis plus participant (elle n'est pas supprimée pour les autres)
$("oublier").addEventListener("click", async () => {
  const restantes = mesListes().filter((l) => l.id !== listeId);
  const retiree = mesListes().find((l) => l.id === listeId);
  // Hors ligne, l'écriture attend le réseau : on n'attend pas sa réponse (elle partira au retour du réseau)
  const ecriture = updateDoc(doc(db, "listes", listeId), { membres: arrayRemove(utilisateur.uid), ["noms." + utilisateur.uid]: deleteField() });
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
    if (!snap.exists()) return;   // hors ligne, liste jamais ouverte ici : on attend le réseau
    const d = snap.data();
    infosListe = d;
    verifierDefi(d);   // défi de coloc
    // Ancienne liste encore ouverte, pas encore rejointe : je m'ajoute comme participant
    if (!(d.membres || []).includes(utilisateur.uid) && d.ouverte !== false && !jeRejoins) {
      jeRejoins = true;
      updateDoc(refListe, { membres: arrayUnion(utilisateur.uid), ["noms." + utilisateur.uid]: prenom }).catch((e) => console.warn(e));
    }
    majAcces();
    if (document.activeElement !== $("titre")) $("titre").value = snap.data().titre;
    document.title = snap.data().titre + " – " + t("marque");
    titreActuel = snap.data().titre;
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

  // ⭐ Enregistrer la liste (ses articles) comme favorite, pour la réutiliser plus tard
  $("favori").addEventListener("click", async () => {
    const articles = [...lignes.values()].map((li) => ({ nom: li.donnees.nom, precision: li.donnees.precision || "", qte: li.donnees.qte || 1 }));
    const titre = $("titre").value.trim() || t("titreDefaut");
    pop(t("popFavori", { titre }), "liste");
    await addDoc(collection(db, "utilisateurs", utilisateur.uid, "favoris"), { titre, articles, date: Date.now() });
  });
  // Liste tout juste créée : on propose directement de la nommer
  if (parametres.get("nouvelle")) {
    history.replaceState(null, "", "?liste=" + listeId);
    $("titre").value = t("nouvelleListe");
    $("titre").focus();
    $("titre").select();
  }
  $("titre").addEventListener("change", async () => {
    const titre = $("titre").value.trim();
    if (!titre) return;
    memoriser(listeId, titre);
    pop(t("popListeRenommee", { titre }), "liste");
    await Promise.all([updateDoc(refListe, { titre, maj: Date.now() }), noter("renommage", titre)]);
  });
  $("titre").addEventListener("keydown", (e) => { if (e.key === "Enter") $("titre").blur(); });

  // Articles
  // Chaque ligne (<li>) contient :
  //  - deux fonds colorés, visibles quand on glisse la carte (cocher à droite, supprimer à gauche) ;
  //  - la carte : case à cocher, emoji, nom, avatar, quantité, Modifier, Retirer.
  // Les lignes sont rangées par rayon (voir ranger()).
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

  function creerLigne(id, d) {
    const li = element("li", "ligne");
    const fondCocher = element("div", "fond fond-droite");
    const fondSupprimer = element("div", "fond fond-gauche");
    const carte = element("div", "carte");
    const case_ = document.createElement("input");
    case_.type = "checkbox";
    case_.id = "a-" + id;
    const emoji = element("span", "emoji");
    emoji.setAttribute("aria-hidden", "true");
    const etiquette = element("label", "nom");
    etiquette.htmlFor = case_.id;
    const champ = element("input", "champ-nom");   // champ de modification, caché au départ
    champ.type = "text";
    champ.maxLength = 80;
    champ.hidden = true;
    const detail = element("span", "detail");       // la précision, sous le nom
    const textes = element("div", "textes");
    textes.append(etiquette, detail);
    const champPrecision = element("input", "champ-precision");
    champPrecision.type = "text";
    champPrecision.maxLength = 60;
    champPrecision.hidden = true;
    champPrecision.setAttribute("list", "suggestions-precision");
    const avatar = creerAvatar("");
    const qte = menuQuantite("q-" + id);
    const modifier = element("button", "modifier");
    modifier.type = "button";
    const retirer = element("button", "retirer");
    retirer.type = "button";
    const actions = element("div", "actions");
    actions.append(zoneQuantite(qte), modifier, retirer);
    carte.append(case_, emoji, textes, champ, avatar, champPrecision, actions);
    li.append(fondCocher, fondSupprimer, carte);
    li.donnees = d;
    li.enModification = false;
    li.parts = { fondCocher, fondSupprimer, case_, emoji, etiquette, detail, textes, champ, champPrecision, avatar, qte, modifier, retirer };

    case_.addEventListener("change", () => cocher(id, case_.checked));

    qte.addEventListener("change", async () => {
      const n = Number(qte.value);
      const nomComplet = complet(li.donnees.nom, li.donnees.precision);
      pop(t("popQte", { nom: nomComplet, qte: n }), "modif");
      annoncer(t("annonceQte", { nom: nomComplet, qte: n }));
      await Promise.all([updateDoc(doc(refArticles, id), { qte: n }), noter("quantite", avecQte(nomComplet, n))]);
    });

    // Modifier : 1er clic = ouvrir le champ, 2e clic (ou Entrée) = enregistrer, Échap = annuler
    const ouvrirModif = () => {
      li.enModification = true;
      champ.value = li.donnees.nom;
      champPrecision.value = li.donnees.precision || "";
      majLigne(li);
      champ.focus();
      champ.select();
    };
    const fermerModif = () => { li.enModification = false; majLigne(li); modifier.focus(); };
    const enregistrer = async () => {
      const ancien = complet(li.donnees.nom, li.donnees.precision);
      const nom = champ.value.trim();
      const precision = champPrecision.value.trim();
      fermerModif();
      if (!nom) return;
      const nouveau = complet(nom, precision);
      if (nouveau === ancien) return;
      li.donnees = { ...li.donnees, nom, precision };
      majLigne(li);
      ranger();   // le nouveau nom peut changer de rayon
      retenir([nom]);
      retenirPrecision(precision);
      pop(t("popModif", { nom: nouveau }), "modif");
      annoncer(t("annonceModif", { ancien, nom: nouveau }));
      await Promise.all([updateDoc(doc(refArticles, id), { nom, precision }), noter("modification", nouveau, ancien)]);
    };
    modifier.addEventListener("click", () => (li.enModification ? enregistrer() : ouvrirModif()));
    const clavier = (e) => {
      if (e.key === "Enter") { e.preventDefault(); enregistrer(); }
      if (e.key === "Escape") fermerModif();
    };
    champ.addEventListener("keydown", clavier);
    champPrecision.addEventListener("keydown", clavier);

    retirer.addEventListener("click", () => supprimer(id, complet(li.donnees.nom, li.donnees.precision)));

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
    li.querySelector(".qte-texte").textContent = t("qteCourt");
    p.case_.checked = !!d.fait;
    p.emoji.textContent = classer(d.nom).emoji;
    p.etiquette.textContent = d.nom;
    p.detail.textContent = d.precision || "";
    p.detail.hidden = !d.precision;
    p.textes.hidden = li.enModification;
    p.champ.hidden = !li.enModification;
    p.champPrecision.hidden = !li.enModification;
    p.champ.setAttribute("aria-label", t("nomArticle"));
    p.champPrecision.setAttribute("aria-label", t("precision"));
    p.champPrecision.placeholder = t("precisionExemple");
    majAvatar(p.avatar, d.par);
    p.qte.value = String(d.qte || 1);
    p.qte.setAttribute("aria-label", t("quantiteDe", { nom: complet(d.nom, d.precision) }));
    p.modifier.textContent = li.enModification ? t("enregistrer") : t("modifier");
    p.modifier.setAttribute("aria-label", li.enModification ? t("enregistrer") : t("modifierNom", { nom: d.nom }));
    p.retirer.textContent = t("retirer");
    p.retirer.setAttribute("aria-label", t("retirerNom", { nom: d.nom }));
    p.fondCocher.textContent = d.fait ? t("glisserDecocher") : t("glisserCocher");
    p.fondSupprimer.textContent = t("glisserSupprimer");
    li.classList.toggle("fait", !!d.fait);
  }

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
  onSnapshot(query(refArticles, orderBy("date")), (snap) => {
    snap.docChanges().forEach((ch) => {
      const id = ch.doc.id;
      if (ch.type === "removed") { lignes.get(id)?.remove(); lignes.delete(id); }
      else if (ch.type === "added") { lignes.set(id, creerLigne(id, ch.doc.data())); }
      else {   // modifié : on met à jour sur place
        const li = lignes.get(id);
        li.donnees = ch.doc.data();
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
  $("magasin").addEventListener("click", () => changerModeMagasin(!modeMagasinActif(), afficherMagasin));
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
  const utiliser = document.createElement("button");
  utiliser.type = "button";
  utiliser.className = "petit-btn";
  utiliser.textContent = t("favoriUtiliser");
  utiliser.addEventListener("click", () => creerListeAvec(f.titre, f.articles, "popFavoriListe"));
  const suppr = document.createElement("button");
  suppr.type = "button";
  suppr.className = "fav-suppr";
  suppr.textContent = "✕";
  suppr.setAttribute("aria-label", t("favoriSupprimer", { titre: f.titre }));
  suppr.addEventListener("click", () => deleteDoc(doc(db, "utilisateurs", utilisateur.uid, "favoris", f.id)));
  li.append(nom, utiliser, suppr);
  return li;
}
function afficherFavoris() {
  $("favoris").replaceChildren(...favoris.map(ligneFavori));
  $("favoris-vide").hidden = favoris.length > 0;
  $("accueil-favoris-liste").replaceChildren(...favoris.map((f) => {
    const li = ligneFavori(f);
    li.querySelector(".fav-suppr").remove();   // sur l'accueil : seulement « Créer la liste »
    return li;
  }));
  $("accueil-favoris").hidden = favoris.length === 0;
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
