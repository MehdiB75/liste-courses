# Listamigo : mettre en place les comptes (15 minutes)

Fais les étapes **dans l'ordre**. L'important : activer les comptes dans Firebase AVANT
d'envoyer les fichiers sur GitHub.

## 1. Activer les comptes dans Firebase
1. Va sur https://console.firebase.google.com et ouvre ton projet **shopping-list-ab202**.
2. Menu de gauche : **Authentication** (dans « Raccourcis de projet », ou sous **Sécurité**), puis le bouton **Commencer**.
3. Onglet **Mode de connexion** (Sign-in method) :
   - **Adresse e-mail/Mot de passe** : active le premier interrupteur, puis **Enregistrer**.
   - **Anonyme** : active-le, puis **Enregistrer**. C'est le mode invité.
   - **Google** : clique sur **Ajouter un fournisseur** (Add new provider) > **Google**, active-le,
     choisis ton **adresse e-mail d'assistance** dans la liste, puis **Enregistrer**.
4. Onglet **Paramètres > Domaines autorisés** : vérifie que `mehdib75.github.io` est dans la liste.
   Sinon, clique sur **Ajouter un domaine** et ajoute-le. **Indispensable pour Google** : sans ça,
   la fenêtre Google refuse de s'ouvrir.

## 2. Envoyer l'appli sur GitHub
Envoie **les fichiers eux-mêmes à la racine du repo** (pas un dossier), et garde ton `firebase-config.js`.
Il y a un nouveau fichier : `compte.js`. Les fichiers `firestore.rules` et `LISEZMOI-COMPTES.md`
peuvent aller sur GitHub aussi, ils ne contiennent rien de secret.

## 3. Ouvrir l'appli et rejoindre tes anciennes listes
**Toi et ta femme**, ouvrez l'appli (fermez-la complètement puis rouvrez-la) et créez chacun votre compte,
avec **Continuer avec Google** ou avec un e-mail (ou continuez en invité). L'appli vous ajoute automatiquement comme participants de vos anciennes listes.

## 4. Coller les nouvelles règles de sécurité
Une fois que vous avez ouvert l'appli tous les deux :
1. Firebase : **Firestore Database > Règles**.
2. Efface tout, colle le contenu du fichier **`firestore.rules`**, puis **Publier**.

À partir de là, une liste ne peut être lue que par ses participants.

## 5. Réserver tes anciennes listes
Les listes créées avant la v14 ne sont accessibles qu'à leurs participants (règles de la v33).
Pour pouvoir inviter quelqu'un, dans chaque ancienne liste : **Partager**, vérifie la ligne « Participants », puis
**🔒 Réserver aux participants**. Les nouvelles listes sont réservées dès leur création.

## 6. Mettre à jour le serveur des recettes
Le serveur vérifie maintenant que la demande vient d'un membre connecté.
Sur Cloudflare : ton Worker > **Edit code**, Cmd + A, colle le nouveau **`worker.js`**, puis **Deploy**.

---

## Comment ça marche (pour apprendre)
- **Firebase Authentication** gère les comptes. Les mots de passe ne passent jamais par notre code.
  - Membre = compte avec e-mail. Invité = compte « anonyme » créé en un clic, lié à ce téléphone.
  - Un invité qui crée son compte garde ses listes (`linkWithCredential` garde le même identifiant).
  - **Google** : une petite fenêtre Google s'ouvre (`signInWithPopup`). On n'utilise pas la redirection :
    elle ne marche plus sur les sites hébergés hors de Firebase, car les navigateurs bloquent ses cookies.
  - Un invité qui choisit Google garde ses listes (`linkWithPopup`). Si ce compte Google existe déjà,
    l'appli note ses listes et ses favorites avant de changer de compte, puis le compte Google les rejoint.
- **Participants** : chaque liste a un champ `membres` (les identifiants des comptes). Les **règles
  Firestore** refusent toute lecture ou écriture à quelqu'un qui n'en fait pas partie. Elles tournent
  chez Google : impossible de les contourner en modifiant l'appli.
- **Invitation** : le lien contient un code secret (`&invit=…`). Pour rejoindre, l'appli s'ajoute aux
  `membres` en donnant ce code suivi de son identifiant, et les règles vérifient les deux.
- **Mes listes** : l'appli demande à Firestore « les listes où je suis participant ». Un membre les retrouve
  donc sur tous ses appareils.
- **Favorites** : rangées dans `utilisateurs/{ton identifiant}/favoris`, que toi seul peux lire.
- **Recettes** : l'appli envoie au serveur un « jeton » signé par Google. Le serveur vérifie la signature
  avec les clés publiques de Google et refuse les invités et les jetons faux ou expirés.
- **Limite des invités** (2 listes) : vérifiée par l'appli. C'est une incitation à créer un compte,
  pas une protection de sécurité.
