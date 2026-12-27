// Assistant recettes : on tape un plat, on reçoit une fiche (ingrédients + étapes),
// puis on crée une liste de courses avec les ingrédients cochés.
// L'appel à l'IA passe par le petit serveur Cloudflare (dossier assistant-recettes-serveur) :
// aucune clé ni secret n'est dans ce fichier.

import { ADRESSE_RECETTES } from "./ia-config.js?v=35";
import { langue, t } from "./langues.js?v=35";
import { classer, normaliser } from "./catalogue.js?v=35";
import { PLATS } from "./plats.js?v=35";

const $ = (id) => document.getElementById(id);
let recette = null;   // la dernière fiche reçue
let derniereDemande = null;   // { plat, personnes } : pour redemander la recette si on change de langue

let donnerJeton = async () => "";   // fourni par liste.js : le jeton du compte connecté

async function demanderRecette(plat, personnes) {
  const controle = new AbortController();
  const minuteur = setTimeout(() => controle.abort(), 60000);   // on n'attend pas plus d'une minute
  try {
    const reponse = await fetch(ADRESSE_RECETTES, {
      method: "POST",
      // Le jeton prouve au serveur que la demande vient d'un membre connecté
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + await donnerJeton() },
      body: JSON.stringify({ plat, personnes, langue }),
      signal: controle.signal,
    });
    const donnees = await reponse.json().catch(() => ({}));
    if (!reponse.ok) throw new Error(donnees.erreur || t("recetteErreurReseau"));
    return donnees;
  } catch (e) {
    if (e.name === "AbortError" || e instanceof TypeError) throw new Error(t("recetteErreurReseau"));
    throw e;
  } finally {
    clearTimeout(minuteur);
  }
}

function afficherFiche() {
  const r = recette;
  $("fiche-titre").textContent = r.titre;
  $("fiche-infos").textContent = t("recettePour", { n: r.personnes, temps: r.temps });
  $("fiche-ingredients").replaceChildren(...r.ingredients.map((ing, i) => {
    const li = document.createElement("li");
    const case_ = document.createElement("input");
    case_.type = "checkbox";
    case_.id = "ing-" + i;
    case_.checked = !ing.placard;   // les produits du placard sont décochés au départ
    const label = document.createElement("label");
    label.htmlFor = case_.id;
    const emoji = document.createElement("span");
    emoji.setAttribute("aria-hidden", "true");
    emoji.textContent = classer(ing.nom).emoji + " ";
    const nom = document.createElement("strong");
    nom.textContent = ing.nom;
    const qte = document.createElement("span");
    qte.className = "doux";
    qte.textContent = " · " + ing.quantite_recette + (ing.placard ? " · " + t("recettePlacard") : "");
    label.append(emoji, nom, qte);
    li.append(case_, label);
    return li;
  }));
  $("fiche-etapes").replaceChildren(...r.etapes.map((etape) => {
    const li = document.createElement("li");
    li.textContent = etape;
    return li;
  }));
  $("fiche").hidden = false;
}

// Les ingrédients cochés, au format d'un article de la liste
function ingredientsChoisis() {
  return recette.ingredients
    .filter((_, i) => $("ing-" + i).checked)
    .map((ing) => ({ nom: ing.nom, precision: ing.quantite_recette, qte: Math.max(1, Math.min(100, ing.a_acheter || 1)) }));
}

// ---------- Autocomplétion des plats ----------
// On tape « qu » → Quiche lorraine, Quiche aux champignons… La liste est dans plats.js,
// plus les derniers plats demandés (mémorisés sur ce téléphone). Aucun appel à l'IA ici :
// c'est instantané, ça marche hors ligne et ça n'use pas le quota.
const CLE_RECENTS = "recettesRecentes";
const MAX_PROPOSITIONS = 8;

function platsRecents() {
  try { return JSON.parse(localStorage.getItem(CLE_RECENTS)) || []; } catch { return []; }
}
function memoriserPlat(plat) {
  const autres = platsRecents().filter((p) => normaliser(p) !== normaliser(plat));
  localStorage.setItem(CLE_RECENTS, JSON.stringify([plat, ...autres].slice(0, 15)));
}

// "🥧 Quiche lorraine" → { emoji: "🥧", nom: "Quiche lorraine", cle: "quiche lorraine" }
const cacheListes = {};
function platsDeLaLangue() {
  if (!cacheListes[langue]) {
    cacheListes[langue] = (PLATS[langue] || PLATS.fr).split("\n").map((l) => l.trim()).filter(Boolean).map((ligne) => {
      const espace = ligne.indexOf(" ");
      const nom = ligne.slice(espace + 1).trim();
      return { emoji: ligne.slice(0, espace), nom, cle: normaliser(nom) };
    });
  }
  return cacheListes[langue];
}

// Classement : d'abord les plats qui COMMENCENT par ce qu'on tape, puis ceux dont un mot
// commence par ça (« cham » → Quiche aux champignons), puis ceux qui le contiennent.
function chercherPlats(saisie) {
  const q = normaliser(saisie);
  const recents = platsRecents().map((nom) => ({ emoji: "🕘", nom, cle: normaliser(nom), recent: true }));
  if (!q) return recents.slice(0, 5);
  const vus = new Set();
  const resultats = [];
  for (const plat of [...recents, ...platsDeLaLangue()]) {
    if (vus.has(plat.cle) || plat.cle === q) continue;
    let score = -1;
    if (plat.cle.startsWith(q)) score = 0;
    else if ((" " + plat.cle).includes(" " + q)) score = 1;
    else if (q.length >= 3 && plat.cle.includes(q)) score = 2;
    if (score < 0) continue;
    vus.add(plat.cle);
    resultats.push({ ...plat, score: score - (plat.recent ? 0.5 : 0) });
  }
  return resultats.sort((a, b) => a.score - b.score).slice(0, MAX_PROPOSITIONS);
}

function preparerAutocompletion(surChoix) {
  const champ = $("recette-plat");
  const liste = $("recette-suggestions");
  let propositions = [];
  let active = -1;

  const fermer = () => {
    liste.hidden = true;
    liste.replaceChildren();
    active = -1;
    champ.setAttribute("aria-expanded", "false");
    champ.removeAttribute("aria-activedescendant");
  };

  const surligner = (i) => {
    active = i;
    [...liste.children].forEach((li, j) => li.setAttribute("aria-selected", String(j === i)));
    if (i >= 0) {
      champ.setAttribute("aria-activedescendant", liste.children[i].id);
      liste.children[i].scrollIntoView({ block: "nearest" });
    } else champ.removeAttribute("aria-activedescendant");
  };

  const choisir = (i) => {
    champ.value = propositions[i].nom;
    fermer();
    surChoix();
  };

  const afficher = () => {
    propositions = chercherPlats(champ.value);
    if (!propositions.length) { fermer(); return; }
    const q = normaliser(champ.value);
    liste.replaceChildren(...propositions.map((p, i) => {
      const li = document.createElement("li");
      li.id = "plat-" + i;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", "false");
      if (p.recent) li.classList.add("recent");
      const emoji = document.createElement("span");
      emoji.className = "plat-emoji";
      emoji.textContent = p.emoji;
      emoji.setAttribute("aria-hidden", "true");
      // On met en gras la partie tapée quand le nom commence par elle
      const nom = document.createElement("span");
      if (q && p.cle.startsWith(q) && p.nom.length >= q.length) {
        const gras = document.createElement("strong");
        gras.textContent = p.nom.slice(0, champ.value.trim().length);
        nom.append(gras, p.nom.slice(champ.value.trim().length));
      } else nom.textContent = p.nom;
      li.append(emoji, nom);
      // pointerdown + preventDefault : le champ garde le focus, la liste ne se ferme pas avant le choix
      li.addEventListener("pointerdown", (e) => e.preventDefault());
      li.addEventListener("click", () => choisir(i));
      return li;
    }));
    liste.hidden = false;
    champ.setAttribute("aria-expanded", "true");
    active = -1;
  };

  champ.addEventListener("input", afficher);
  champ.addEventListener("focus", () => {
    afficher();
    // Sur téléphone, le clavier cache le bas de l'écran : on remonte le champ pour voir les propositions
    if (window.matchMedia("(max-width: 700px)").matches) {
      setTimeout(() => champ.scrollIntoView({ block: "start", behavior: "smooth" }), 300);
    }
  });
  champ.addEventListener("blur", () => setTimeout(fermer, 150));
  champ.addEventListener("keydown", (e) => {
    if (liste.hidden) return;
    if (e.key === "ArrowDown") { e.preventDefault(); surligner((active + 1) % propositions.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); surligner(active <= 0 ? propositions.length - 1 : active - 1); }
    else if (e.key === "Enter" && active >= 0) { e.preventDefault(); choisir(active); }
    else if (e.key === "Escape") fermer();
  });
  return fermer;
}

// surNouvelleListe(titre, articles) et surAjouterIci(articles) sont fournis par liste.js
export function preparerRecettes({ surNouvelleListe, surAjouterIci, jeton, estMembre, titreListe }) {
  donnerJeton = jeton;
  // Invités : les recettes IA sont réservées aux membres
  $("recette-verrou").hidden = estMembre;
  $("d-recette").hidden = !estMembre;
  if (!estMembre) return;
  // « Ajouter à "Courses du samedi" » : seulement si une liste est ouverte
  const majAjouterIci = () => {
    const titre = titreListe();
    $("recette-ajouter-ici").hidden = !titre;
    if (titre) $("recette-ajouter-ici").textContent = t("recetteAjouterA", { titre });
  };
  new MutationObserver(majAjouterIci).observe($("fiche"), { attributes: true, attributeFilter: ["hidden"] });
  $("langue").addEventListener("change", () => setTimeout(majAjouterIci));   // après la traduction automatique du bouton
  const menu = $("recette-personnes");
  for (let n = 1; n <= 12; n++) menu.add(new Option(String(n), String(n), false, n === 4));

  const message = (texte) => { $("recette-message").textContent = texte; $("recette-message").hidden = !texte; };
  // Choisir un plat dans les propositions lance directement la recherche de la recette
  const fermerPropositions = preparerAutocompletion(() => $("form-recette").requestSubmit());

  $("form-recette").addEventListener("submit", async (e) => {
    e.preventDefault();
    const plat = $("recette-plat").value.trim();
    if (!plat) return;
    derniereDemande = { plat, personnes: menu.value };
    fermerPropositions();
    if (!ADRESSE_RECETTES) { message(t("recetteNonConfig")); return; }
    if (!navigator.onLine) { message(t("recetteHorsLigne")); return; }
    const bouton = $("recette-voir");
    bouton.disabled = true;               // le bouton reste désactivé pendant la demande
    bouton.textContent = t("recetteCherche");
    message("");
    $("fiche").hidden = true;
    try {
      recette = await demanderRecette(plat, Number(menu.value));
      if (!recette.est_recette) { message(recette.message); return; }
      memoriserPlat(recette.titre || plat);
      afficherFiche();
      $("fiche-titre").focus();
    } catch (err) {
      message(err.message);
    } finally {
      bouton.disabled = false;
      bouton.textContent = t("recetteVoir");
    }
  });

  // Changement de langue avec une recette affichée : on la redemande dans la nouvelle langue
  $("langue").addEventListener("change", () => setTimeout(() => {
    if (!recette || $("fiche").hidden || !derniereDemande || !navigator.onLine || $("recette-voir").disabled) return;
    $("recette-plat").value = derniereDemande.plat;
    menu.value = derniereDemande.personnes;
    $("form-recette").requestSubmit();
  }, 50));

  $("recette-nouvelle-liste").addEventListener("click", () => {
    const articles = ingredientsChoisis();
    if (!articles.length) { message(t("recetteAucun")); return; }
    surNouvelleListe(recette.titre, articles);
  });
  $("recette-ajouter-ici").addEventListener("click", () => {
    const articles = ingredientsChoisis();
    if (!articles.length) { message(t("recetteAucun")); return; }
    surAjouterIci(articles);
  });
}
