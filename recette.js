// Assistant recettes : on tape un plat, on reçoit une fiche (ingrédients + étapes),
// puis on crée une liste de courses avec les ingrédients cochés.
// L'appel à l'IA passe par le serveur PHP (api/recette.php) : la clé API n'est jamais ici.

import { ADRESSE_RECETTES } from "./ia-config.js?v=10";
import { langue, t } from "./langues.js?v=10";
import { classer } from "./catalogue.js?v=10";

const $ = (id) => document.getElementById(id);
let recette = null;   // la dernière fiche reçue

async function demanderRecette(plat, personnes) {
  const controle = new AbortController();
  const minuteur = setTimeout(() => controle.abort(), 60000);   // on n'attend pas plus d'une minute
  try {
    const reponse = await fetch(ADRESSE_RECETTES, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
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

// surNouvelleListe(titre, articles) et surAjouterIci(articles) sont fournis par liste.js
export function preparerRecettes({ surNouvelleListe, surAjouterIci }) {
  const menu = $("recette-personnes");
  for (let n = 1; n <= 12; n++) menu.add(new Option(String(n), String(n), false, n === 4));

  const message = (texte) => { $("recette-message").textContent = texte; $("recette-message").hidden = !texte; };

  $("form-recette").addEventListener("submit", async (e) => {
    e.preventDefault();
    const plat = $("recette-plat").value.trim();
    if (!plat) return;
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
      afficherFiche();
      $("fiche-titre").focus();
    } catch (err) {
      message(err.message);
    } finally {
      bouton.disabled = false;
      bouton.textContent = t("recetteVoir");
    }
  });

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
