// Bouton « 📲 Installer l'appli » : installer Listamigo comme une vraie appli, gratuitement.
// - Android et ordinateur (Chrome, Edge…) : le navigateur prévient qu'il sait installer l'appli
//   (évènement « beforeinstallprompt »). On garde cet évènement et on ouvre sa fenêtre au clic.
// - iPhone : Safari ne propose pas de fenêtre. On explique : Partager > « Sur l'écran d'accueil ».
// - Déjà installée (ouverte depuis l'icône) : on cache le bouton.

let invitation = window.__invitationInstall || null;   // capturé tôt par le petit script du <head>
const estInstallee = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const estIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
  || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

// t(cle) : fonction de traduction de la page ; aide : élément où afficher les explications
export function preparerInstallation(t) {
  const boutons = [...document.querySelectorAll(".installer")];
  const maj = () => boutons.forEach((b) => {
    b.hidden = estInstallee();
    const aide = document.getElementById(b.dataset.aide);
    if (aide && estInstallee()) aide.hidden = true;
  });

  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); invitation = e; maj(); });
  window.addEventListener("appinstalled", () => { invitation = null; maj(); });

  boutons.forEach((b) => b.addEventListener("click", async () => {
    const aide = document.getElementById(b.dataset.aide);
    if (invitation) {
      invitation.prompt();                       // la fenêtre d'installation du navigateur
      const { outcome } = await invitation.userChoice;
      if (outcome === "accepted") invitation = null;
      maj();
      return;
    }
    // Pas de fenêtre possible : on explique comment faire à la main
    if (aide) {
      aide.textContent = t(estIOS() ? "installerAideIOS" : "installerAideAutre");
      aide.hidden = false;
    }
  }));
  maj();
}
