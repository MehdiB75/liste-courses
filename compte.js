// Comptes : connexion des membres (e-mail + mot de passe), mode invité, et écran « Compte ».
// Firebase Authentication s'occupe des mots de passe : ils ne passent jamais par notre code
// et ne sont jamais enregistrés dans Firestore.
//  - Membre : compte avec e-mail. Il retrouve ses listes sur tous ses appareils.
//  - Invité : compte « anonyme » créé en un clic, lié à ce téléphone seulement.
//    Il peut devenir membre plus tard SANS perdre ses listes (linkWithCredential garde le même identifiant).

import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signInAnonymously, signOut,
  updateProfile, sendPasswordResetEmail, linkWithCredential, EmailAuthProvider,
  GoogleAuthProvider, signInWithPopup, linkWithPopup, signInWithCredential }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { t, langue } from "./langues.js?v=28";

const $ = (id) => document.getElementById(id);

// Codes d'erreur de Firebase → phrase compréhensible
export function messageAuth(e) {
  const code = (e && e.code) || "";
  if (/popup-closed-by-user|cancelled-popup-request|user-cancelled/.test(code)) return "";   // fenêtre fermée : rien à dire
  if (/popup-blocked/.test(code)) return t("errAuthPopup");
  if (/unauthorized-domain/.test(code)) return t("errAuthDomaine");
  if (/account-exists-with-different-credential/.test(code)) return t("errAuthAutreMethode");
  if (/invalid-credential|wrong-password|user-not-found|invalid-login/.test(code)) return t("errAuthIdentifiants");
  if (/email-already-in-use|credential-already-in-use/.test(code)) return t("errAuthEmailPris");
  if (/weak-password/.test(code)) return t("errAuthMotDePasse");
  if (/invalid-email|missing-email/.test(code)) return t("errAuthEmail");
  if (/network-request-failed/.test(code)) return t("errAuthReseau");
  if (/too-many-requests/.test(code)) return t("errAuthTrop");
  if (/operation-not-allowed|admin-restricted/.test(code)) return t("errAuthDesactive");
  return t("errAuthAutre", { code: code || "?" });
}

// ---------- Google ----------
// On utilise une petite fenêtre Google (« popup ») : la méthode par redirection ne marche plus
// sur les sites hébergés ailleurs que chez Firebase (Chrome, Safari et Firefox bloquent ses cookies).
function fournisseurGoogle() {
  const g = new GoogleAuthProvider();
  g.setCustomParameters({ prompt: "select_account" });   // laisse choisir le compte Google
  return g;
}
// « Mehdi Benali » → « Mehdi »
export const prenomGoogle = (user) => (user.displayName || "").trim().split(/\s+/)[0] || "";

// Quand un invité se connecte à un compte qui existe DÉJÀ (Google ou e-mail), il change d'identifiant.
// Avant de changer, on note ses listes (avec leur code d'invitation) et ses favorites :
// le nouveau compte les rejoindra au démarrage (voir appliquerTransfert dans liste.js).
let noterPourTransfert = () => {};
export function avantChangementDeCompte(fn) { noterPourTransfert = fn; }

function afficher(idMessage, texte) {
  $(idMessage).textContent = texte;
  $(idMessage).hidden = !texte;
}

// Petite vérification avant d'appeler Firebase (messages plus clairs, moins d'essais inutiles)
function verifier(email, mdp, idMessage) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { afficher(idMessage, t("errAuthEmail")); return false; }
  if (mdp.length < 6) { afficher(idMessage, t("errAuthMotDePasse")); return false; }
  return true;
}

// ---------- Écran de connexion ----------
export function preparerConnexion(auth) {
  auth.languageCode = langue;   // l'e-mail « mot de passe oublié » arrive dans la langue de l'appli
  let inscription = false;      // false = « Se connecter », true = « Créer un compte »
  const majMode = () => {
    $("zone-prenom-inscription").hidden = !inscription;
    $("connexion-envoyer").dataset.t = inscription ? "creerCompte" : "seConnecter";
    $("connexion-envoyer").textContent = t($("connexion-envoyer").dataset.t);
    $("connexion-bascule").dataset.t = inscription ? "versConnexion" : "versInscription";
    $("connexion-bascule").textContent = t($("connexion-bascule").dataset.t);
    $("mdp-oublie").hidden = inscription;
    $("connexion-mdp").autocomplete = inscription ? "new-password" : "current-password";
    afficher("connexion-message", "");
  };
  $("connexion-bascule").addEventListener("click", () => { inscription = !inscription; majMode(); });

  $("form-connexion").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("connexion-email").value.trim();
    const mdp = $("connexion-mdp").value;
    const prenom = $("inscription-prenom").value.trim();
    if (inscription && !prenom) { afficher("connexion-message", t("prenomTitre")); $("inscription-prenom").focus(); return; }
    if (!verifier(email, mdp, "connexion-message")) return;
    const bouton = $("connexion-envoyer");
    bouton.disabled = true;
    try {
      if (inscription) {
        const { user } = await createUserWithEmailAndPassword(auth, email, mdp);
        await updateProfile(user, { displayName: prenom });   // le prénom est rangé dans le compte
        sessionStorage.setItem("pop", JSON.stringify({ cle: "compteCree", valeurs: { prenom }, type: "liste" }));
      }
      else await signInWithEmailAndPassword(auth, email, mdp);
      location.reload();   // on redémarre l'appli avec le compte connecté
    } catch (err) {
      console.error(err);
      afficher("connexion-message", messageAuth(err));
      bouton.disabled = false;
    }
  });

  $("mdp-oublie").addEventListener("click", async () => {
    const email = $("connexion-email").value.trim();
    if (!email) { afficher("connexion-message", t("emailDAbord")); $("connexion-email").focus(); return; }
    try {
      await sendPasswordResetEmail(auth, email);
      afficher("connexion-message", t("motDePasseEnvoye", { email }));
    } catch (err) { afficher("connexion-message", messageAuth(err)); }
  });

  $("google").addEventListener("click", async () => {
    afficher("connexion-message", "");
    try {
      await signInWithPopup(auth, fournisseurGoogle());
      location.reload();
    } catch (err) { console.error(err); afficher("connexion-message", messageAuth(err)); }
  });

  $("invite").addEventListener("click", async () => {
    $("invite").disabled = true;
    try { await signInAnonymously(auth); location.reload(); }
    catch (err) { console.error(err); afficher("connexion-message", messageAuth(err)); $("invite").disabled = false; }
  });
}

// ---------- Écran « Compte » ----------
// prenom() donne le prénom actuel (pour l'ajouter au compte quand un invité devient membre)
export function preparerCompte(auth, utilisateur, prenom) {
  const membre = !utilisateur.isAnonymous;
  const majStatut = () => {
    $("compte-statut").textContent = membre ? t("statutMembre", { email: utilisateur.email }) : t("statutInvite");
  };
  majStatut();
  $("devenir-membre").hidden = membre;
  $("deconnexion-aide").hidden = membre;

  const bienvenue = (nom) => sessionStorage.setItem("pop", JSON.stringify({ cle: "compteCree", valeurs: { prenom: nom }, type: "liste" }));

  // Un invité devient membre : son compte anonyme reçoit un e-mail et un mot de passe.
  // Même identifiant → il garde toutes ses listes.
  $("form-devenir").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("devenir-email").value.trim();
    const mdp = $("devenir-mdp").value;
    if (!verifier(email, mdp, "devenir-message")) return;
    try {
      const { user } = await linkWithCredential(utilisateur, EmailAuthProvider.credential(email, mdp));
      await updateProfile(user, { displayName: prenom() });
      bienvenue(prenom());
      location.reload();
    } catch (err) {
      // L'e-mail a déjà un compte : on essaie de s'y connecter avec ce mot de passe, en emportant les listes
      if (/email-already-in-use|credential-already-in-use/.test(err.code || "")) {
        try {
          noterPourTransfert();
          await signInWithEmailAndPassword(auth, email, mdp);
          location.reload();
          return;
        } catch (err2) { console.error(err2); afficher("devenir-message", messageAuth(err2)); return; }
      }
      console.error(err);
      afficher("devenir-message", messageAuth(err));
    }
  });

  // Un invité devient membre avec Google. Même identifiant → il garde ses listes.
  $("google-devenir").addEventListener("click", async () => {
    afficher("devenir-message", "");
    try {
      const { user } = await linkWithPopup(utilisateur, fournisseurGoogle());
      // Le compte invité n'avait pas de nom : on garde le prénom déjà choisi dans l'appli
      await updateProfile(user, { displayName: prenom() || prenomGoogle(user) });
      bienvenue(prenom());
      location.reload();
    } catch (err) {
      // Ce compte Google existe déjà : on s'y connecte, en emportant les listes de l'invité
      if (/credential-already-in-use|email-already-in-use/.test(err.code || "")) {
        const identifiants = GoogleAuthProvider.credentialFromError(err);
        if (identifiants) {
          try {
            noterPourTransfert();
            await signInWithCredential(auth, identifiants);
            location.reload();
            return;
          } catch (err2) { console.error(err2); afficher("devenir-message", messageAuth(err2)); return; }
        }
      }
      console.error(err);
      afficher("devenir-message", messageAuth(err));
    }
  });

  // Déconnexion. Pour un invité, il faut appuyer deux fois (il perd l'accès à ses listes).
  let confirmer = membre;
  $("deconnexion").addEventListener("click", async () => {
    if (!confirmer) { confirmer = true; $("deconnexion").textContent = t("deconnexionConfirmer"); return; }
    try { ["derniereListe", "prenom"].forEach((c) => localStorage.removeItem(c)); } catch (err) { /* rien */ }
    await signOut(auth);
    location.href = location.pathname;
  });
  return majStatut;
}

// Un membre change de prénom : on le range aussi dans son compte
export async function changerPrenomCompte(utilisateur, prenom) {
  if (!utilisateur.isAnonymous) await updateProfile(utilisateur, { displayName: prenom });
}
