// Glisser une carte vers la droite ou la gauche, comme dans les applis de messagerie.
// activerGlisser(carte, { droite: () => ..., gauche: () => ... })
// La carte suit le doigt ; au-delà de 35 % de sa largeur, l'action est lancée.

const SEUIL = 0.35;          // part de la largeur à dépasser pour valider
const DEMARRAGE = 12;        // pixels avant de décider si c'est un glissement horizontal

export function activerGlisser(carte, actions) {
  const ligne = carte.parentElement;   // le <li> qui montre les couleurs derrière la carte
  let depart = null;                   // { x, y } au moment où le doigt se pose
  let actif = false;                   // true quand on glisse vraiment à l'horizontale
  let dx = 0;
  let vientDeGlisser = false;

  carte.addEventListener("pointerdown", (e) => {
    // Le champ texte (modification du nom) garde son comportement normal.
    // Sur les boutons et menus, un simple appui reste un clic ; seul un vrai glissement devient un glissement.
    if (e.target.closest('input[type="text"]')) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    depart = { x: e.clientX, y: e.clientY };
    actif = false;
    dx = 0;
  });

  carte.addEventListener("pointermove", (e) => {
    if (!depart) return;
    dx = e.clientX - depart.x;
    const dy = e.clientY - depart.y;
    if (!actif) {
      if (Math.abs(dy) > DEMARRAGE && Math.abs(dy) > Math.abs(dx)) { depart = null; return; }   // c'est un défilement vertical
      if (Math.abs(dx) < DEMARRAGE) return;
      actif = true;
      carte.setPointerCapture(e.pointerId);
      ligne.classList.add("glisse");
    }
    carte.style.transform = `translateX(${dx}px)`;
    ligne.dataset.sens = dx > 0 ? "droite" : "gauche";
    ligne.classList.toggle("pret", Math.abs(dx) > carte.offsetWidth * SEUIL);
  });

  const finir = () => {
    if (!depart) return;
    depart = null;
    if (!actif) return;
    actif = false;
    vientDeGlisser = true;
    setTimeout(() => { vientDeGlisser = false; }, 50);
    const valide = Math.abs(dx) > carte.offsetWidth * SEUIL;
    const sens = dx > 0 ? "droite" : "gauche";
    ligne.classList.remove("glisse", "pret");
    if (valide && sens === "gauche") {
      carte.style.transform = `translateX(-110%)`;   // la carte s'envole avant d'être supprimée
      setTimeout(() => actions.gauche(), 180);
    } else {
      carte.style.transform = "";                     // retour à sa place
      if (valide) actions.droite();
    }
  };
  carte.addEventListener("pointerup", finir);
  carte.addEventListener("pointercancel", finir);

  // Après un glissement, on empêche le « clic » qui cocherait la case par erreur
  carte.addEventListener("click", (e) => { if (vientDeGlisser) { e.preventDefault(); e.stopPropagation(); } }, true);
}
