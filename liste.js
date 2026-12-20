import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getFirestore, doc, collection, setDoc, updateDoc, addDoc, deleteDoc, onSnapshot, query, orderBy, limit }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const $ = (id) => document.getElementById(id);
const SECTIONS = ["config", "accueil", "prenom-zone", "liste"];
const montrer = (nom) => SECTIONS.forEach((s) => { $(s).hidden = s !== nom; });
const lire = (c) => { try { return localStorage.getItem(c); } catch (e) { return null; } };
const ecrire = (c, v) => { try { localStorage.setItem(c, v); } catch (e) { /* stockage indisponible */ } };

let db;
let prenom = lire("prenom") || "";
let listeId = new URLSearchParams(location.search).get("liste") || "";
let abonnementsActifs = false;

// ---------- Messages d'erreur visibles ----------
function erreur(message) {
  $("erreur").textContent = message;
  $("erreur").hidden = false;
}
function expliquer(e) {
  const code = (e && e.code) || (e && e.message) || "";
  if (/permission-denied/.test(code)) return "Firestore refuse l’accès : publiez les règles de sécurité (onglet Règles de Firestore).";
  if (/not-found|failed-precondition|delai/.test(code)) return "La base Firestore est introuvable ou injoignable : vérifiez qu’elle est créée dans la console Firebase (Bases de données et stockage > Firestore).";
  if (/unavailable/.test(code)) return "Firestore est injoignable : vérifiez votre connexion Internet.";
  return "Une erreur est survenue (" + (code || "inconnue") + "). Ouvrez la console du navigateur pour le détail.";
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
  if (!firebaseConfig.apiKey || firebaseConfig.apiKey.startsWith("COLLE")) { montrer("config"); return; }
  db = getFirestore(initializeApp(firebaseConfig));

  if (!listeId) {
    const derniere = lire("derniereListe");
    if (derniere) { location.replace("?liste=" + derniere); return; }   // icône de l'écran d'accueil
    montrer("accueil");
    return;
  }
  if (!/^[A-Za-z0-9-]{8,64}$/.test(listeId)) { montrer("accueil"); return; }
  ecrire("derniereListe", listeId);
  if (!prenom) { montrer("prenom-zone"); $("champ-prenom").focus(); return; }
  ouvrirListe();
}

$("creer").addEventListener("click", async () => {
  $("erreur").hidden = true;
  const id = crypto.randomUUID();
  try {
    await avecDelai(setDoc(doc(db, "listes", id), { titre: "Liste de courses", maj: Date.now() }));
    location.href = "?liste=" + id;
  } catch (e) {
    console.error(e);
    erreur(expliquer(e));
  }
});

$("ouvrir").addEventListener("submit", (e) => {
  e.preventDefault();
  const saisie = $("lien-saisi").value.trim();
  const id = saisie.includes("liste=") ? new URLSearchParams(saisie.split("?")[1]).get("liste") : saisie;
  if (/^[A-Za-z0-9-]{8,64}$/.test(id || "")) location.href = "?liste=" + id;
  else annoncer("Lien non reconnu.");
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
  $("qui").textContent = "Vous : " + prenom;
  $("lien").value = location.href;
  if (abonnementsActifs) return;   // on ne s'abonne qu'une fois
  abonnementsActifs = true;

  const refListe = doc(db, "listes", listeId);
  const refArticles = collection(refListe, "articles");
  const refJournal = collection(refListe, "journal");
  const noter = (texte) => addDoc(refJournal, { texte, par: prenom, date: Date.now() });

  // Titre
  onSnapshot(refListe, (snap) => {
    if (!snap.exists()) { setDoc(refListe, { titre: "Liste de courses", maj: Date.now() }); return; }
    if (document.activeElement !== $("titre")) $("titre").value = snap.data().titre;
    document.title = snap.data().titre + " – Courses";
  });
  $("titre").addEventListener("change", async () => {
    const titre = $("titre").value.trim();
    if (!titre) return;
    await updateDoc(refListe, { titre, maj: Date.now() });
    await noter(`${prenom} a renommé la liste « ${titre} »`);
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
    retirer.textContent = "Retirer";
    li.append(case_, etiquette, retirer);

    case_.addEventListener("change", () => updateDoc(doc(refArticles, id), { fait: case_.checked }));
    retirer.addEventListener("click", async () => {
      const nom = etiquette.textContent;
      await deleteDoc(doc(refArticles, id));
      await noter(`${prenom} a retiré « ${nom} »`);
      annoncer(nom + " retiré");
    });
    majLigne(li, d);
    return li;
  }
  function majLigne(li, d) {
    li.querySelector("input").checked = !!d.fait;
    li.querySelector("label").textContent = d.nom;
    li.querySelector("button").setAttribute("aria-label", "Retirer " + d.nom);
    li.classList.toggle("fait", !!d.fait);
  }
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
    await noter(`${prenom} a ajouté « ${nom} »`);
    annoncer(nom + " ajouté");
  });

  // Activité (30 dernières lignes)
  onSnapshot(query(refJournal, orderBy("date", "desc"), limit(30)), (snap) => {
    $("journal").replaceChildren(...snap.docs.map((d) => {
      const { texte, date } = d.data();
      const li = document.createElement("li");
      const heure = new Date(date).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
      li.textContent = `${heure} · ${texte}`;
      return li;
    }));
  });
}

$("copier").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText($("lien").value); annoncer("Lien copié"); }
  catch (e) { $("lien").select(); annoncer("Sélectionnez le lien et copiez-le"); }
});

demarrer();
