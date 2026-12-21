import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getFirestore, doc, collection, setDoc, updateDoc, addDoc, deleteDoc, onSnapshot, query, orderBy, limit }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js?v=6";
import { LANGUES, langue, changerLangue, t, appliquerTextes } from "./langues.js?v=6";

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

// ---------- Démarrage ----------
function demarrer() {
  preparerLangues();
  preparerThemes();
  popEnAttente();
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
  $("qui").textContent = t("vous", { prenom });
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
    if (!snap.exists()) { setDoc(refListe, { titre: t("titreDefaut"), maj: Date.now() }); return; }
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
    await updateDoc(refListe, { titre, maj: Date.now() });
    await noter("renommage", titre);
  });
  $("titre").addEventListener("keydown", (e) => { if (e.key === "Enter") $("titre").blur(); });

  // Articles
  // Chaque ligne : case à cocher, nom, quantité (1 à 9), Modifier, Retirer.
  // En mode « modification », le nom devient un champ texte.
  const lignes = new Map();
  const avecQte = (nom, qte) => (qte > 1 ? `${nom} ×${qte}` : nom);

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

  function creerLigne(id, d) {
    const li = document.createElement("li");
    const case_ = document.createElement("input");
    case_.type = "checkbox";
    case_.id = "a-" + id;
    const etiquette = document.createElement("label");
    etiquette.htmlFor = case_.id;
    etiquette.className = "nom";
    const champ = document.createElement("input");   // champ de modification, caché au départ
    champ.type = "text";
    champ.maxLength = 80;
    champ.className = "champ-nom";
    champ.hidden = true;
    const qte = menuQuantite("q-" + id);
    const modifier = document.createElement("button");
    modifier.type = "button";
    modifier.className = "modifier";
    const retirer = document.createElement("button");
    retirer.type = "button";
    retirer.className = "retirer";
    const actions = document.createElement("div");
    actions.className = "actions";
    actions.append(zoneQuantite(qte), modifier, retirer);
    li.append(case_, etiquette, champ, actions);
    li.donnees = d;
    li.enModification = false;

    case_.addEventListener("change", () => updateDoc(doc(refArticles, id), { fait: case_.checked }));

    qte.addEventListener("change", async () => {
      const n = Number(qte.value);
      pop(t("popQte", { nom: li.donnees.nom, qte: n }), "modif");
      annoncer(t("annonceQte", { nom: li.donnees.nom, qte: n }));
      await updateDoc(doc(refArticles, id), { qte: n });
      await noter("quantite", avecQte(li.donnees.nom, n));
    });

    // Modifier : 1er clic = ouvrir le champ, 2e clic (ou Entrée) = enregistrer, Échap = annuler
    const ouvrirModif = () => {
      li.enModification = true;
      champ.value = li.donnees.nom;
      majLigne(li);
      champ.focus();
      champ.select();
    };
    const fermerModif = () => { li.enModification = false; majLigne(li); modifier.focus(); };
    const enregistrer = async () => {
      const ancien = li.donnees.nom;
      const nom = champ.value.trim();
      fermerModif();
      if (!nom || nom === ancien) return;
      li.donnees = { ...li.donnees, nom };
      majLigne(li);
      pop(t("popModif", { nom }), "modif");
      annoncer(t("annonceModif", { ancien, nom }));
      await updateDoc(doc(refArticles, id), { nom });
      await noter("modification", nom, ancien);
    };
    modifier.addEventListener("click", () => (li.enModification ? enregistrer() : ouvrirModif()));
    champ.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); enregistrer(); }
      if (e.key === "Escape") fermerModif();
    });

    retirer.addEventListener("click", async () => {
      const nom = li.donnees.nom;
      pop(t("popRetrait", { nom }), "retrait");
      annoncer(t("annonceRetrait", { nom }));
      await deleteDoc(doc(refArticles, id));
      await noter("retrait", nom);
    });
    majLigne(li);
    return li;
  }

  function majLigne(li) {
    const d = li.donnees;
    const [case_, etiquette, champ] = li.children;
    const qte = li.querySelector("select.qte");
    const [, modifier, retirer] = li.querySelector(".actions").children;
    li.querySelector(".qte-texte").textContent = t("qteCourt");
    case_.checked = !!d.fait;
    etiquette.textContent = d.nom;
    etiquette.hidden = li.enModification;
    champ.hidden = !li.enModification;
    champ.setAttribute("aria-label", t("nomArticle"));
    qte.value = String(d.qte || 1);
    qte.setAttribute("aria-label", t("quantiteDe", { nom: d.nom }));
    modifier.textContent = li.enModification ? t("enregistrer") : t("modifier");
    modifier.setAttribute("aria-label", li.enModification ? t("enregistrer") : t("modifierNom", { nom: d.nom }));
    retirer.textContent = t("retirer");
    retirer.setAttribute("aria-label", t("retirerNom", { nom: d.nom }));
    li.classList.toggle("fait", !!d.fait);
  }

  surChangementDeLangue(() => lignes.forEach((li) => majLigne(li)));
  onSnapshot(query(refArticles, orderBy("date")), (snap) => {
    snap.docChanges().forEach((ch) => {
      const id = ch.doc.id;
      if (ch.type === "removed") { lignes.get(id)?.remove(); lignes.delete(id); }
      else if (ch.type === "added") {
        const li = creerLigne(id, ch.doc.data());
        lignes.set(id, li);
        $("articles").insertBefore(li, $("articles").children[ch.newIndex] || null);
      } else {   // modifié : on met à jour sur place
        const li = lignes.get(id);
        li.donnees = ch.doc.data();
        majLigne(li);
      }
    });
    $("vide").hidden = lignes.size > 0;
  });

  // Menu de quantité du formulaire d'ajout
  const qteAjout = menuQuantite("qte-ajout");
  $("qte-ajout-zone").append(qteAjout);

  $("form-ajout").addEventListener("submit", async (e) => {
    e.preventDefault();
    const nom = $("nouvel-article").value.trim();
    if (!nom) return;
    const qte = Number(qteAjout.value);
    $("nouvel-article").value = "";
    qteAjout.value = "1";
    $("nouvel-article").focus();
    pop(t("popAjout", { nom: avecQte(nom, qte) }), "ajout");
    annoncer(t("annonceAjout", { nom: avecQte(nom, qte) }));
    await addDoc(refArticles, { nom, qte, fait: false, par: prenom, date: Date.now() });
    await noter("ajout", avecQte(nom, qte));
  });

  // Activité (30 dernières lignes)
  let entrees = [];
  function afficherJournal() {
    $("journal").replaceChildren(...entrees.map(({ action, nom, ancien, par, texte, date }) => {
      const li = document.createElement("li");
      const heure = new Date(date).toLocaleString(langue, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
      li.textContent = `${heure} · ${action ? t("j_" + action, { par, nom, ancien }) : texte}`;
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
