// Mode magasin : gros caractères, écran toujours allumé, articles cochés en bas.
// Les gros caractères sont faits en CSS (body.magasin dans liste.css).
// L'écran allumé utilise l'API « Wake Lock » du navigateur.

let verrou = null;   // le « verrou » qui empêche l'écran de s'éteindre

async function garderEcranAllume() {
  if (!("wakeLock" in navigator)) return false;   // navigateur trop ancien : tant pis
  try {
    verrou = await navigator.wakeLock.request("screen");
    return true;
  } catch (e) {
    return false;   // refusé (batterie faible, onglet caché…)
  }
}

export function modeMagasinActif() { return document.body.classList.contains("magasin"); }

// surChangement(actif, ecranAllume) est appelé à chaque changement de mode
export async function changerModeMagasin(actif, surChangement) {
  document.body.classList.toggle("magasin", actif);
  try { localStorage.setItem("magasin", actif ? "1" : ""); } catch (e) { /* stockage indisponible */ }
  let ecranAllume = false;
  if (actif) ecranAllume = await garderEcranAllume();
  else if (verrou) { verrou.release(); verrou = null; }
  surChangement(actif, ecranAllume);
}

// Le navigateur relâche le verrou quand on quitte l'appli : on le reprend au retour
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && modeMagasinActif()) garderEcranAllume();
});

export function modeMagasinMemorise() {
  try { return localStorage.getItem("magasin") === "1"; } catch (e) { return false; }
}
