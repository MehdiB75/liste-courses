import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getFirestore, doc, collection, setDoc, updateDoc, addDoc, deleteDoc, onSnapshot, query, orderBy, limit }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";
import { LANGUES, langue, changerLangue, t, appliquerTextes } from "./langues.js";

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
  surChangementDeLangue(() => { if (prenom) $("qui").textContent = t("vous", { prenom }); });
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

function annoncer(texte) {
  const zone = $("annonce");
  zone.textContent = "";
  setTimeout(() => { zone.textContent = texte; }, 50);
}

// ---------- Démarrage ----------
function demarrer() {
  preparerLangues();
  if (!firebaseConfig.apiKey || firebaseConfig.apiKey.startsWith("COLLE")) { montrer("config"); return; }
  db = getFirestore(initializeApp(firebaseConfig));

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
    await avecDelai(setDoc(doc(db, "listes", id), { titre, maj: Date.now() }));
    memoriser(id, titre);
    location.href = "?liste=" + id + "&nouvelle=1";
  } catch (e) {
    console.error(e);
    erreur(expliquer(e));
  }
}
$("creer").addEventListener("click", creerListe);
$("nouvelle-liste").addEventListener("click", creerListe);

// Basculer d'une liste à l'autre
$("choix-liste").addEventListener("change", () => allerA($("choix-liste").value));

// Retirer la liste de cet appareil (elle n'est pas supprimée de Firestore)
$("oublier").addEventListener("click", () => {
  const restantes = mesListes().filter((l) => l.id !== listeId);
  sauverListes(restantes);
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
  $("qui").textContent = t("vous", { prenom });
  $("lien").value = location.origin + location.pathname + "?liste=" + listeId;
  remplirChoix();
  if (abonnementsActifs) return;   // on ne s'abonne qu'une fois
  abonnementsActifs = true;

  const refListe = doc(db, "listes", listeId);
  const refArticles = collection(refListe, "articles");
  const refJournal = collection(refListe, "journal");
  // Le journal garde l'action et le nom : chacun le lit ensuite dans sa propre langue.
  // « texte » est gardé pour les anciennes versions de l'appli.
  const noter = (action, nom) =>
    addDoc(refJournal, { action, nom, texte: t("j_" + action, { par: prenom, nom }), par: prenom, date: Date.now() });

  // Titre
  onSnapshot(refListe, (snap) => {
    if (!snap.exists()) { setDoc(refListe, { titre: t("titreDefaut"), maj: Date.now() }); return; }
    if (document.activeElement !== $("titre")) $("titre").value = snap.data().titre;
    document.title = snap.data().titre + " – " + t("marque");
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
    await updateDoc(refListe, { titre, maj: Date.now() });
    await noter("renommage", titre);
  });
  $("titre").addEventListener("keydown", (e) => { if (e.key === "Enter") $("titre").blur(); });

  // Articles
  const lignes = new Map();
  function creerLigne(id, d) {
    const li = document.createElement("li");
    const case_ = document.createElement("input");
    case_.type = "checkbox";
    case_.id = "a-" + id;
    const etiquette = document.createElement("label");
    etiquette.htmlFor = case_.id;
    const retirer = document.createElement("button");
    retirer.type = "button";
    retirer.className = "retirer";
    retirer.textContent = t("retirer");
    li.append(case_, etiquette, retirer);

    case_.addEventListener("change", () => updateDoc(doc(refArticles, id), { fait: case_.checked }));
    retirer.addEventListener("click", async () => {
      const nom = etiquette.textContent;
      await deleteDoc(doc(refArticles, id));
      await noter("retrait", nom);
      annoncer(t("annonceRetrait", { nom }));
    });
    majLigne(li, d);
    return li;
  }
  function majLigne(li, d) {
    li.querySelector("input").checked = !!d.fait;
    li.querySelector("label").textContent = d.nom;
    li.querySelector("button").textContent = t("retirer");
    li.querySelector("button").setAttribute("aria-label", t("retirerNom", { nom: d.nom }));
    li.classList.toggle("fait", !!d.fait);
  }
  surChangementDeLangue(() => lignes.forEach((li) => majLigne(li, {
    nom: li.querySelector("label").textContent, fait: li.querySelector("input").checked })));
  onSnapshot(query(refArticles, orderBy("date")), (snap) => {
    snap.docChanges().forEach((ch) => {
      const id = ch.doc.id;
      if (ch.type === "removed") { lignes.get(id)?.remove(); lignes.delete(id); }
      else if (ch.type === "added") {
        const li = creerLigne(id, ch.doc.data());
        lignes.set(id, li);
        $("articles").insertBefore(li, $("articles").children[ch.newIndex] || null);
      } else { majLigne(lignes.get(id), ch.doc.data()); }   // modifié : on met à jour sur place
    });
    $("vide").hidden = lignes.size > 0;
  });

  $("form-ajout").addEventListener("submit", async (e) => {
    e.preventDefault();
    const nom = $("nouvel-article").value.trim();
    if (!nom) return;
    $("nouvel-article").value = "";
    $("nouvel-article").focus();
    await addDoc(refArticles, { nom, fait: false, par: prenom, date: Date.now() });
    await noter("ajout", nom);
    annoncer(t("annonceAjout", { nom }));
  });

  // Activité (30 dernières lignes)
  let entrees = [];
  function afficherJournal() {
    $("journal").replaceChildren(...entrees.map(({ action, nom, par, texte, date }) => {
      const li = document.createElement("li");
      const heure = new Date(date).toLocaleString(langue, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
      li.textContent = `${heure} · ${action ? t("j_" + action, { par, nom }) : texte}`;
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
  try { await navigator.clipboard.writeText($("lien").value); annoncer(t("lienCopie")); }
  catch (e) { $("lien").select(); annoncer(t("lienASelectionner")); }
});

demarrer();
