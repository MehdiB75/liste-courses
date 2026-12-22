import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager, waitForPendingWrites,
  doc, collection, setDoc, updateDoc, addDoc, deleteDoc, onSnapshot, query, orderBy, limit }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js?v=12";
import { LANGUES, langue, changerLangue, t, appliquerTextes } from "./langues.js?v=12";
import { RAYONS, classer, ordreRayon, emojiRayon } from "./catalogue.js?v=12";
import { activerGlisser } from "./glisser.js?v=12";
import { changerModeMagasin, modeMagasinActif, modeMagasinMemorise } from "./magasin.js?v=12";
import { preparerRecettes } from "./recette.js?v=12";

const $ = (id) => document.getElementById(id);
const SECTIONS = ["config", "accueil", "prenom-zone", "liste"];
const montrer = (nom) => SECTIONS.forEach((s) => { $(s).hidden = s !== nom; });
const lire = (c) => { try { return localStorage.getItem(c); } catch (e) { return null; } };
const ecrire = (c, v) => { try { localStorage.setItem(c, v); } catch (e) { /* stockage indisponible */ } };
const effacer = (c) => { try { localStorage.removeItem(c); } catch (e) { /* stockage indisponible */ } };
const ID_VALIDE = /^[A-Za-z0-9-]{8,64}$/;

// ---------- Mes listes (mémorisées sur cet appareil) ----------
// Chaque entrée : { id, titre }. Le contenu des listes reste dans Firestore.
function mesListes() {
  try { return JSON.parse(lire("mesListes")) || []; } catch (e) { return []; }
}
function sauverListes(listes) { ecrire("mesListes", JSON.stringify(listes)); }
function memoriser(id, titre) {
  const listes = mesListes();
  const existante = listes.find((l) => l.id === id);
  if (existante) {
    if (!titre || existante.titre === titre) return;
    existante.titre = titre;
  } else {
    listes.push({ id, titre: titre || t("titreDefaut") });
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

let db;
let prenom = lire("prenom") || "";
const parametres = new URLSearchParams(location.search);
let listeId = parametres.get("liste") || "";
let abonnementsActifs = false;

// ---------- Langue ----------
// Fonctions à relancer quand la langue change (textes créés par le JavaScript)
const aRafraichir = [];
function surChangementDeLangue(fn) { aRafraichir.push(fn); }

// ---------- Thèmes ----------
// Le bouton fait défiler les thèmes. Les couleurs de chaque thème sont dans liste.css.
const THEMES = [
  { code: "fun", icone: "🎉", couleur: "#6b2bd9" },
  { code: "nature", icone: "🌿", couleur: "#2f6b3a" },
  { code: "sombre", icone: "🌙", couleur: "#14121c" },
  { code: "disco", icone: "🪩", couleur: "#1a0633" },
];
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
    const suivant = THEMES[(THEMES.indexOf(themeActuel()) + 1) % THEMES.length];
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
  surChangementDeLangue(() => { if (prenom) $("qui").replaceChildren(creerAvatar(prenom), quiTexte()); });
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

  if (!listeId) {
    const derniere = lire("derniereListe");
    if (derniere) { location.replace("?liste=" + derniere); return; }   // icône de l'écran d'accueil
    montrerAccueil();
    return;
  }
  if (!ID_VALIDE.test(listeId)) { montrerAccueil(); return; }
  ecrire("derniereListe", listeId);
  memoriser(listeId);   // une liste ouverte par lien rejoint « Mes listes »
  if (!prenom) { montrer("prenom-zone"); $("champ-prenom").focus(); return; }
  ouvrirListe();
}

function montrerAccueil() {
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

async function creerListe() {
  $("erreur").hidden = true;
  const id = crypto.randomUUID();
  const titre = t("nouvelleListe");
  try {
    const ecriture = setDoc(doc(db, "listes", id), { titre, maj: Date.now() });
    if (navigator.onLine) await avecDelai(ecriture);   // hors ligne : elle partira au retour du réseau
    memoriser(id, titre);
    popApresChargement("popListeCreee", {}, "liste");
    location.href = "?liste=" + id + "&nouvelle=1";
  } catch (e) {
    console.error(e);
    erreur(expliquer(e));
  }
}
$("creer").addEventListener("click", creerListe);
$("nouvelle-liste").addEventListener("click", creerListe);

// Basculer d'une liste à l'autre
$("choix-liste").addEventListener("change", () => {
  const choisie = mesListes().find((l) => l.id === $("choix-liste").value);
  if (choisie) popApresChargement("popListeOuverte", { titre: choisie.titre }, "liste");
  allerA($("choix-liste").value);
});

// Retirer la liste de cet appareil (elle n'est pas supprimée de Firestore)
$("oublier").addEventListener("click", () => {
  const restantes = mesListes().filter((l) => l.id !== listeId);
  const retiree = mesListes().find((l) => l.id === listeId);
  sauverListes(restantes);
  popApresChargement("popListeRetiree", { titre: retiree ? retiree.titre : "" }, "retrait");
  if (restantes.length) { ecrire("derniereListe", restantes[0].id); allerA(restantes[0].id); }
  else { effacer("derniereListe"); allerA(""); }
});

$("ouvrir").addEventListener("submit", (e) => {
  e.preventDefault();
  const saisie = $("lien-saisi").value.trim();
  const id = saisie.includes("liste=") ? new URLSearchParams(saisie.split("?")[1]).get("liste") : saisie;
  if (ID_VALIDE.test(id || "")) location.href = "?liste=" + id;
  else annoncer(t("lienInconnu"));
});

$("form-prenom").addEventListener("submit", (e) => {
  e.preventDefault();
  prenom = $("champ-prenom").value.trim();
  if (!prenom) return;
  ecrire("prenom", prenom);
  ouvrirListe();
});

$("changer-prenom").addEventListener("click", () => {
  $("champ-prenom").value = prenom;
  montrer("prenom-zone");
  $("champ-prenom").focus();
});

// ---------- La liste, en direct ----------
function ouvrirListe() {
  montrer("liste");
  $("qui").replaceChildren(creerAvatar(prenom), quiTexte());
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

  // Titre
  onSnapshot(refListe, (snap) => {
    if (!snap.exists()) {
      // Hors ligne, une liste jamais ouverte sur ce téléphone n'est pas encore dans la copie locale :
      // on attend le réseau au lieu de la recréer (on écraserait son vrai titre).
      if (!snap.metadata.fromCache) setDoc(refListe, { titre: t("titreDefaut"), maj: Date.now() });
      return;
    }
    if (document.activeElement !== $("titre")) $("titre").value = snap.data().titre;
    document.title = snap.data().titre + " – " + t("marque");
    titreActuel = snap.data().titre;
    majPartage();
    memoriser(listeId, snap.data().titre);   // garde le nom à jour dans « Mes listes »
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
  });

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

  // ----- Assistant recettes (voir recette.js) -----
  // Ajouter les ingrédients à la liste ouverte
  async function ajouterArticles(articles) {
    retenir(articles.map((a) => a.nom));
    pop(t("popRecetteAjout", { n: articles.length }), "ajout");
    const maintenant = Date.now();
    await Promise.all([
      ...articles.map((a, i) => addDoc(refArticles, { ...a, fait: false, par: prenom, date: maintenant + i })),
      noter("ajout", articles.map((a) => a.nom).join(", ")),
    ]);
  }
  // Créer une nouvelle liste avec les ingrédients, puis l'ouvrir
  async function nouvelleListeRecette(titre, articles) {
    const id = crypto.randomUUID();
    const refNouvelle = doc(db, "listes", id);
    const maintenant = Date.now();
    const ecritures = Promise.all([
      setDoc(refNouvelle, { titre, maj: maintenant }),
      ...articles.map((a, i) => addDoc(collection(refNouvelle, "articles"),
        { ...a, fait: false, par: prenom, date: maintenant + i })),
    ]);
    try {
      if (navigator.onLine) await avecDelai(ecritures);
      retenir(articles.map((a) => a.nom));
      memoriser(id, titre);
      popApresChargement("popListeRecette", { titre }, "liste");
      location.href = "?liste=" + id;
    } catch (e) {
      console.error(e);
      erreur(expliquer(e));
    }
  }
  preparerRecettes({ surNouvelleListe: nouvelleListeRecette, surAjouterIci: ajouterArticles });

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
  });
}

$("copier").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText($("lien").value); annoncer(t("lienCopie")); pop(t("lienCopie")); }
  catch (e) { $("lien").select(); annoncer(t("lienASelectionner")); }
});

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
