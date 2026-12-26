# Les statistiques de Listamigo (100 % gratuit)

Seul toi peux les voir : l'appli peut seulement ajouter +1, jamais lire.

## 1. Recoller les règles Firestore (obligatoire)
Firebase > Firestore Database > **Règles** > remplace tout par le contenu de `firestore.rules` > **Publier**.
Sans ça, les compteurs ne s'enregistrent pas (l'appli marche quand même).

## 2. Lire les compteurs
Firebase > Firestore Database > **Données** > collection **stats**.
Chaque document s'appelle `DATE_compteur`, par exemple `2026-12-26_finies` → `n: 12` = 12 listes finies ce jour-là.

| Compteur | Ce que ça compte |
|---|---|
| visites | personnes différentes qui ouvrent l'appli dans la journée |
| visites_compte / visites_invite | les mêmes, avec ou sans compte |
| nouveaux | nouveaux appareils (1re ouverture) |
| comptes | comptes créés |
| installations | 1re ouverture depuis l'icône sur l'écran d'accueil |
| finies | « Courses finies » |
| defis_reussis | défis de coloc réussis |
| recettes | recettes IA ajoutées à une liste |
| parrainages | amis venus par un lien d'invitation |
| source_xxx | d'où viennent les nouveaux appareils (tiktok1, instagram, whatsapp, google, direct…) |

Autres chiffres utiles, sans rien installer :
- Firebase > **Authentication** > Utilisateurs : la liste des comptes.
- Firebase > Firestore > **Utilisation** : lectures et écritures (pour rester dans le gratuit).

## 3. Distinguer tes pubs TikTok
Mets un lien différent dans chaque pub :
- `https://mehdib75.github.io/liste-courses/presentation.html?src=tiktok1`
- `https://mehdib75.github.io/liste-courses/presentation.html?src=tiktok2`
Tu verras ensuite `source_tiktok1`, `source_tiktok2` dans `stats`. (Lettres et chiffres seulement.)

## 4. Cloudflare Web Analytics (visites, pays, appareils)
1. Va sur dash.cloudflare.com (le même compte que pour les recettes).
2. Menu **Analytics & Logs** > **Web Analytics** > **Add a site**.
3. Nom du site : `mehdib75.github.io` > Done.
4. Cloudflare affiche un bout de code. Copie seulement la valeur de **token** (les lettres et chiffres entre guillemets après `"token":`).
5. Ouvre `stats-config.js` et colle-la : `export const JETON_CLOUDFLARE = "ton-jeton";`
6. Envoie `stats-config.js` sur GitHub. Les chiffres arrivent dans Web Analytics après quelques minutes.

Ce jeton n'est pas secret (il est visible dans toutes les pages qui utilisent Cloudflare), tu peux le mettre sur GitHub.

## À savoir
- Les compteurs sont approximatifs : sans serveur, quelqu'un de malin pourrait ajouter des +1 en trop. Ça ne touche ni les listes ni les comptes.
- Ne publie jamais les e-mails des utilisateurs et ne les utilise pas pour de la pub sans leur accord.
