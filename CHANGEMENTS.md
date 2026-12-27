# Version 35 : dons activés

- Le bouton **« ☕ Soutenir Listamigo »** est activé, avec la page Ko-fi : https://ko-fi.com/listamigo (dans `dons-config.js`).

# Version 34 : favoris plus clairs, noms de listes uniques

- Une liste en favoris a maintenant une **⭐ à côté de son nom** (dans la liste) et **devant son nom sur l'accueil**.
- **Retirer des favoris** : appui sur l'⭐, ou menu ⋯ > « ☆ Retirer des favoris ». Les favoris de l'accueil ont aussi leur ✕.
- **Une liste ne peut plus être plusieurs fois en favoris** : un 2e appui la retire au lieu de la recopier. Les doublons déjà là se retirent avec leur ✕.
- **Favori : « Ouvrir »** va sur la vraie liste (si tu y participes encore). **« ↻ Refaire »** crée une nouvelle liste à partir du favori (pratique pour les courses qui reviennent chaque semaine).
- **Deux listes ne peuvent plus avoir le même nom** chez une même personne (création, renommage, recette, « Refaire »). Quand le nom est déjà pris, l'appli propose « Courses 2 ». Rejoindre une liste partagée qui porte le même nom reste possible.
- Les nouveaux favoris retiennent leur liste d'origine. Les anciens sont reconnus par leur nom.

# Version 33 : sécurité

- **Invitations** : le code secret est vérifié à chaque entrée, avec l'identifiant de la personne. Avant, le code laissé par l'invité précédent pouvait suffire à un pirate qui avait l'adresse de la liste.
- **Anciennes listes** (d'avant les comptes) : seuls leurs participants y ont accès.
- **Participants** : chacun peut quitter une liste, mais seul son créateur peut retirer quelqu'un d'autre ou changer le code secret. Une liste réservée ne peut plus être rouverte à tous.
- **Historique** : on ne peut plus le réécrire, et seul le créateur peut l'effacer (en supprimant la liste).
- **Articles** : taille et format vérifiés. Un article mal formé ne bloque plus l'affichage de la liste.
- **À publier ensemble, dans cet ordre :** 1) l'appli sur GitHub, 2) `firestore.rules` dans Firebase, juste après. Entre les deux, les nouvelles invitations sont refusées.
- **Avant de publier** : chaque personne ouvre une fois ses anciennes listes avec son compte, puis tu les réserves (Partager > 🔒).

# Version 32 : soutenir Listamigo (dons)

- Nouveau bloc **« ☕ Soutenir Listamigo »** dans Compte, et un lien en bas de la page de présentation.
- Texte : l'appli est entièrement gratuite et un petit don aide à la faire vivre (en 5 langues).
- **À faire :** colle l'adresse de ta page de dons dans `dons-config.js` (par exemple `https://ko-fi.com/listamigo`). Tant que c'est vide, le bouton ne s'affiche pas.
- Les clics sur le bouton sont comptés dans les stats (`clics_dons`).
- Page Confidentialité : une phrase sur les dons (le paiement passe par le site de dons, jamais par l'appli).

# Version 31 : chacun voit la liste dans sa langue

- **Les articles courants sont traduits à l'affichage** : Med tape « Pommes », une amie italienne voit « Mele », une amie espagnole « Manzanas ». Environ 150 produits courants, dans les 5 langues.
- La liste partagée ne change pas : seul l'affichage change sur chaque téléphone. Un nom personnel (« Lait de chèvre de Mamie ») et la précision restent tels qu'ils ont été tapés.
- **Recette ouverte** : si on change de langue, elle est redemandée dans la nouvelle langue.
- Les nouvelles recettes arrivent toujours dans la langue de l'appli.

# Version 30 : l'italien 🇮🇹

- **Nouvelle langue : italien** (Italiano), dans le choix de la langue. L'appli la choisit toute seule sur un téléphone réglé en italien.
- Tous les textes de l'appli, la page de présentation et la page Confidentialité sont traduits.
- **Les produits italiens sont reconnus** et rangés au bon rayon avec leur emoji (latte, mele, pomodori, parmigiano, carta igienica…), pluriels compris.
- **66 plats italiens** proposés dans les recettes (carbonara, lasagne, risotto, tiramisù…).
- Recettes IA en italien : **recoller le worker** (`recettes-pret-a-coller/worker.js`) dans Cloudflare. Sans ça, les recettes arrivent en français pour les Italiens.

# Version 29 : seul le créateur renomme la liste

- Dans la liste, le nom est maintenant un **simple texte** : plus personne ne peut le modifier par erreur.
- **Renommer** : bouton ✏️ à côté de la liste sur l'accueil, **seulement pour la personne qui l'a créée** (et, pour les anciennes listes sans créateur, leurs participants).
- **Nouvelle liste** : on choisit son nom tout de suite, dans une petite fenêtre.
- Bloqué aussi dans les règles Firestore : un participant ne peut pas changer le nom, même en trichant. **Recoller firestore.rules.**
- Fenêtre des thèmes (et les autres fenêtres) : le titre et la croix ✕ **restent en haut** quand on fait défiler.
- Thème Disco : son emoji (🪩) ne s'affichait pas sur certains ordinateurs, remplacé par 🕺.

# Version 28 : écran de liste plus léger

- Sur téléphone, le gros bouton « Partager » devient une **simple icône de partage**, ronde, à côté du bouton ⋯. Sur ordinateur, il garde son texte.
- Nouveau bouton des thèmes : petite palette souriante (voir v27).

# Version 27 : nouveau bouton des thèmes

- Le bouton 🎨 devient une **petite palette souriante**, dans le style du logo, à la même taille que la pastille du profil. La zone d'appui reste assez grande pour le doigt.

# Version 26 : titre de liste en entier

- Le nom de la liste n'est plus coupé : s'il est long, il passe à la ligne.
- Le logo et le nom « Listamigo » en haut ramènent à l'accueil (tes listes).
- Sur les petits écrans (moins de 400 px), le bouton Partager devient une simple icône 📤 pour laisser de la place au nom.

# Version 25 : supprimer une liste

- **🗑️ Supprimer la liste** : dans le menu ⋯ de la liste, et à côté de chaque liste sur l'accueil.
- **Seule la personne qui a créé la liste** peut la supprimer, pour tout le monde. Une fenêtre montre les participants concernés et le nombre d'articles, et prévient que c'est définitif. Les articles et l'historique sont effacés avec la liste.
- Les autres participants voient qui l'a créée et peuvent seulement la **quitter**.
- **Anciennes listes sans créateur** (comme la liste de Noël) : un de leurs participants peut les supprimer. Une personne qui n'en fait pas partie ne peut pas.
- Si la liste est supprimée pendant qu'un autre la regarde, il voit « Cette liste a été supprimée ».
- Il faut du réseau pour supprimer une liste.
- Règles Firestore légèrement modifiées (message « liste supprimée »). **Recoller firestore.rules.**

# Version 24 : le QR code

- **Compte > « 📱 Montrer le QR code de l’appli »** : un ami le scanne avec son téléphone et arrive sur la page pour installer Listamigo. Bouton « Envoyer le lien » en dessous.
- **Page de présentation sur ordinateur** : le QR code s'affiche pour installer l'appli sur son téléphone.
- Les arrivées par le QR code sont comptées dans les stats (`source_qr`), celles par le lien envoyé dans `source_lien`.

# Version 23 : statistiques et confidentialité

- **Statistiques anonymes** (dans Firebase, collection `stats`) : visites, nouveaux appareils, comptes créés, installations, listes finies, défis réussis, recettes utilisées, parrainages, et **provenance** (`?src=tiktok1` dans le lien d'une pub). Aucun nom, aucun e-mail.
- **Personne ne peut lire ces compteurs depuis l'appli** : seulement toi, dans la console Firebase.
- **Cloudflare Web Analytics** (gratuit, sans cookies) : se met en route quand tu colles ton jeton dans `stats-config.js`.
- **Page Confidentialité** en 4 langues (`confidentialite.html`), avec la demande de suppression du compte à listamigo.app@gmail.com. Lien dans Compte, sur l'écran de connexion et en bas de la présentation.
- Corrigé : le fond de l'appli (crème en Fun, décor coloré) était ignoré par le navigateur à cause d'une règle CSS mal écrite.
- Nouvelles règles Firestore (compteurs). **Recoller firestore.rules.**

# Version 22 : une appli plus claire

- **Écran de la liste allégé** : en haut, le titre, un gros bouton **📤 Partager** et un menu **⋯** (changer de liste, nouvelle liste, favori, mode magasin, tout replier/déplier, activité, quitter la liste).
- **Articles** : seulement la case, le nom (et la précision), la quantité (×2…) et l'avatar. On appuie sur l'article pour le modifier, changer la quantité ou le retirer. Les glissements marchent comme avant.
- **Ajout** : un seul champ. « ＋ Précision ou quantité » fait apparaître les deux options si besoin.
- **L'astuce du glissement** se ferme d'un appui (✕) et ne revient plus.
- **Compte** : trois parties à ouvrir (Listes favorites, Récompenses, Réglages).
- **Bouton 🎨 dans l'en-tête** : choix des thèmes avec aperçu des couleurs, partout dans l'appli. Les thèmes verrouillés disent comment les obtenir.
- **6 nouveaux thèmes** (réservés aux comptes) : Barcelone, Paris, Café, Néon, Rétro, Minimal.
- Corrigé : en mode magasin, le bouton « Retirer les articles cochés / Courses finies » était caché.
- Page de présentation : « sans pub » retiré.

# Version 21 : les récompenses 🎁 (réservées aux comptes)

- **Courses finies** : quand tous les articles sont cochés (au moins 3), le bouton devient « 🎉 Courses finies ! Vider la liste ». Ça compte pour les récompenses (une fois toutes les 3 heures par liste).
- **5 badges** dans « Compte » : Premiers pas, Zéro oubli (liste de 10 articles ou plus), Chef du dimanche (courses à partir d'une recette), Esprit d'équipe (liste partagée finie), Roi du frigo (10 listes finies).
- **Parrainage** : bouton « 📨 Inviter des amis ». 3 amis qui créent leur compte et finissent leur 1re liste = thème **Océan** 🌊. Les liens d'invitation aux listes comptent aussi.
- **Défi de coloc** : 4 courses finies dans le mois sur une même liste partagée = thème **Bonbon** 🍬 pour tout le groupe.
- Nouvelles règles Firestore (parrainages + compteur du défi protégé). **Recoller firestore.rules.**

# Version 20 : le logo frigo

- Nouveau logo (le frigo souriant) : icône de l'appli installée, onglet du navigateur, en-tête, page de présentation.
- En tout petit (onglet, en-tête), une version simplifiée et plus lisible : frigo plus grand, sans poignées ni pieds.
- Icône « adaptable » pour Android (elle reste entière quand le téléphone découpe l'icône en rond).
- Pour changer de logo plus tard : il suffit de remplacer ces fichiers, en gardant les mêmes noms :
  logo.svg, logo-petit.svg, icon-192.png, icon-512.png, icon-masquable-512.png, apple-touch-icon.png, favicon-32.png.

# Version 19 : retirer d'un coup les articles cochés

- Nouveau bouton **🗑️ Retirer les articles cochés (N)** en haut de la liste. Il n'apparaît que si au moins un article est coché.
- Il faut appuyer deux fois : le 1er appui demande « Sûr ? », le 2e retire. Sans 2e appui, le bouton revient à la normale au bout de 4 secondes.
- L'activité de la liste note qui a retiré quoi.

# Version 18 : l'appli s'appelle « Listamigo »

- Le nom « Listamigo » remplace « Shopping List » partout : en-tête, écran de connexion, onglet du navigateur, nom de l'appli installée, page de présentation, captures, dans les 4 langues.
- Rien d'autre ne change : même adresse, mêmes listes, mêmes liens d'invitation, mêmes réglages.

# Version 17 : revue complète

- Corrigé : une fois connecté, la page « Mon compte » affichait encore « Crée ton compte gratuit ».
- Corrigé : les listes favorites étaient refusées par la base (il manquait la règle). **Recoller firestore.rules.**
- Corrigé : hors ligne, « Quitter cette liste » restait bloqué ; « Ajouter à la liste » depuis une recette revient tout de suite à la liste.
- Nouveau : depuis une liste, appuyer encore sur l'onglet « Listes » ramène à l'accueil (toutes tes listes et tes favoris).
- Nouveau : les thèmes Nature et Disco sont réservés aux comptes. En invité (ou pas connecté) : Fun et Sombre, avec un petit cadenas qui invite à créer un compte.
- Corrigé : le bouton « Ajouter à « ma liste » » des recettes gardait la mauvaise langue après un changement de langue.

# Version 16 : installer l'appli gratuitement

- Bouton **📲 Installer l'appli** sur l'écran de connexion et dans « Compte ».
  - Android et ordinateur (Chrome, Edge) : ouvre directement la fenêtre d'installation du navigateur.
  - iPhone : explique comment faire (Partager > « Sur l'écran d'accueil »).
  - Caché quand l'appli est déjà installée.
- **Fenêtre d'installation plus jolie** sur Android : le manifest contient maintenant une description
  et 3 captures d'écran (dossier `captures/`).
- **Page de présentation** `presentation.html`, en 4 langues, à partager :
  https://mehdib75.github.io/liste-courses/presentation.html
- `installer.js` (nouveau) : la logique du bouton (évènement `beforeinstallprompt`).
- Fichiers chargés avec `?v=16`.

---

# Version 15 : connexion avec Google

- **Continuer avec Google** sur l'écran de connexion : un appui pour créer son compte ou se connecter.
  Le prénom est repris du compte Google (« Mehdi Benali » → « Mehdi »), modifiable dans « Compte ».
- Un **invité** peut aussi passer à Google depuis « Compte », sans perdre ses listes ni ses favorites,
  même si ce compte Google existe déjà.
- Pareil avec un e-mail qui a déjà un compte : l'invité s'y connecte et emporte ses listes.
- À activer dans Firebase : fournisseur **Google** (voir `LISEZMOI-COMPTES.md`, étape 1).
- Fichiers chargés avec `?v=15`.

---

# Version 14 : comptes, mode invité et listes privées

## Ce qui change pour l'utilisateur
- **Écran de connexion** : se connecter, créer un compte (prénom, e-mail, mot de passe), mot de passe oublié,
  ou **continuer en invité** sans compte.
- **Membres** : listes illimitées, retrouvées sur tous leurs appareils, recettes IA.
- **Invités** : 2 listes créées maximum, pas de recettes IA. Ils peuvent créer leur compte à tout moment
  depuis « Compte » sans perdre leurs listes.
- **Listes privées** : seuls les participants voient une liste. On invite quelqu'un avec le lien de
  « Partager », qui contient un code secret. « Participants » montre qui a accès.
- **Quitter une liste** remplace « Retirer de mes listes ».
- **⭐ Favorites** : l'étoile à côté du titre enregistre la liste pour la recréer en un clic
  (depuis l'accueil ou « Compte »).
- **Barre du bas** : Listes, Recettes, Compte. Les recettes ont leur propre écran.
  La langue, le thème et le prénom sont rangés dans « Compte » : l'en-tête est plus léger.

## Comment c'est fait
- `compte.js` (nouveau) : connexion, inscription, invité, passage invité → membre, déconnexion.
- `liste.js` : démarrage après la connexion, « Mes listes » lues dans Firestore, invitations, favorites, barre du bas.
- `firestore.rules` (nouveau) : les règles de sécurité à coller dans Firebase.
- `recette.js` : envoie le jeton du compte au serveur. Les invités voient un message à la place.
- Serveur `worker.js` : vérifie le jeton (membre connecté de ce projet Firebase).
- Installation pas à pas : **`LISEZMOI-COMPTES.md`**.
- Fichiers chargés avec `?v=14`.

---

# Version 13 : l'appli s'appelle « Shopping List »

- Nouveau nom partout : icône du téléphone (manifest), onglet du navigateur, en-tête et page d'accueil,
  dans les 4 langues (c'est un nom de marque, il ne se traduit pas).
- En-tête ajusté pour que le nom tienne sur une ligne sur téléphone.
- Fichiers chargés avec `?v=13`.

---

# Version 12 : autocomplétion des recettes

## Ce qui change pour l'utilisateur
- Dans **🍳 Une recette ?**, dès la première lettre, l'appli propose des plats :
  « qu » → Quiche lorraine, Quiche aux champignons, Quiche au thon…
- Un appui sur une proposition lance directement la recette.
- Les derniers plats demandés reviennent en premier (🕘), même quand le champ est vide.
- Un plat qui n'est pas proposé marche toujours : tape-le en entier et appuie sur « Voir la recette ».
- Les propositions suivent la langue de l'appli (environ 100 à 200 plats par langue).

## Comment c'est fait
- `plats.js` : la liste des plats, une ligne par plat (« 🥧 Quiche lorraine »). Tu peux en ajouter.
- `recette.js` : à chaque lettre, on compare ce qui est tapé (sans accents ni majuscules) à la liste :
  d'abord les plats qui commencent par ces lettres, puis ceux dont un mot commence par elles
  (« cham » → Quiche aux champignons). Rien ne part vers l'IA : c'est instantané, ça marche
  hors ligne et ça n'use pas le quota gratuit.
- Flèches du clavier, Entrée et Échap marchent aussi sur ordinateur.
- `ia-config.js` contient déjà l'adresse de ton serveur.
- Fichiers chargés avec `?v=12`.

---

# Version 11 : assistant recettes gratuit

## Ce qui change
- L'assistant recettes peut maintenant marcher **gratuitement**, sans hébergeur PHP :
  un petit serveur chez Cloudflare Workers (gratuit) avec l'IA gratuite de Cloudflare.
- Il est livré à part : **assistant-recettes-serveur.zip** (un seul fichier `worker.js` à coller dans le navigateur, rien à installer), avec son guide `LISEZMOI.md`.
- Claude reste possible plus tard (payant) : un seul réglage, `FOURNISSEUR = "claude"`.
- Si le quota gratuit du jour est atteint, l'appli le dit clairement.
- Le dossier `api/` (PHP) est retiré de l'appli. Il reste dans la v10 si tu prends un jour un hébergeur PHP.
- `ia-config.js` : c'est là que tu colleras l'adresse du serveur.
- Fichiers chargés avec `?v=11`.

---

# Version 10 : assistant recettes (IA Claude)

## Ce qui change pour l'utilisateur
- Un bloc **🍳 Une recette ?** : tu tapes « gratin dauphinois », tu choisis le nombre de personnes,
  et l'assistant affiche une fiche : ingrédients avec quantités, temps, étapes.
- Les ingrédients sont cochés, sauf ceux qu'on a sûrement au placard (sel, poivre…). Tu peux décocher ce que tu as déjà.
- **🛒 Nouvelle liste avec ces ingrédients** crée une liste qui porte le nom de la recette, déjà rangée par rayons, et l'ouvre.
- **➕ Ajouter à cette liste** ajoute les ingrédients à la liste ouverte.
- Marche dans les 4 langues : la recette arrive dans la langue de l'appli.

## Comment c'est fait
- `api/recette.php` : un petit serveur PHP qui garde la clé API secrète, vérifie qui l'appelle (CORS),
  limite le nombre de demandes, et demande à Claude une fiche au **format JSON imposé** (structured outputs) :
  l'IA ne peut pas répondre autre chose que `titre`, `ingredients`, `etapes`…
- `recette.js` : envoie la demande au serveur avec `fetch`, affiche la fiche, et rend les ingrédients cochés.
- `liste.js` : crée la nouvelle liste dans Firestore (titre + un article par ingrédient, avec la quantité en précision).
- `ia-config.js` : l'adresse du serveur. Vide = assistant pas encore branché.
- Installation pas à pas : **`api/LISEZMOI.md`**.
- Fichiers chargés avec `?v=10`.

---

# Version 9 : replier et déplier

## Ce qui change pour l'utilisateur
- Chaque rayon a une **petite flèche** : un appui sur le titre masque ou affiche ses articles. Le nombre d'articles reste visible : « 🧀 Crèmerie et frais (2) ».
- Deux boutons à côté de « Articles » : **Tout replier** et **Tout déplier**.
- **Activité** et **Partager** sont aussi repliables, et fermés au départ, pour que la liste soit plus courte.
- L'appli se souvient de ce qui est replié ou ouvert sur chaque téléphone.

## Comment c'est fait
- Rayons : le titre du rayon est un `<button>` avec `aria-expanded` (pour les lecteurs d'écran). Un clic ajoute ou enlève le code du rayon dans un ensemble (`Set`) enregistré dans le `localStorage` (clé `replies`), puis `appliquerRepli()` cache la liste avec `hidden`. La flèche tourne en CSS (`.rayon.replie .fleche { transform: rotate(-90deg) }`).
- Activité et Partager : la balise HTML `<details>` + `<summary>`, qui sait déjà se replier toute seule, sans JavaScript. Le JavaScript sert seulement à mémoriser si elle est ouverte (événement `toggle`).
- Fichiers chargés avec `?v=9` (y compris dans `sw.js`).

---

# Version 8 : une précision pour chaque article

## Ce qui change pour l'utilisateur
- Sous « Ajouter un article », un second champ **Précision (facultatif)** : demi-écrémé, bio, 1 kg…
- La précision s'affiche en italique sous le nom de l'article. Elle apparaît aussi dans le pop-up et l'activité : « Lait (demi-écrémé) ×6 ».
- **Modifier** ouvre maintenant deux champs : le nom et la précision.
- Les précisions déjà utilisées sont proposées à la saisie, comme les noms d'articles.

## Comment c'est fait
- Firestore : chaque article a un nouveau champ `precision` (texte, vide si rien). Les anciens articles n'en ont pas : rien ne s'affiche pour eux.
- `liste.js` : la petite fonction `complet(nom, precision)` fabrique « Lait (demi-écrémé) » pour les pop-ups et l'activité. Le rayon et l'emoji se calculent toujours à partir du nom seul.
- Suggestions : `retenirPrecision()` garde les précisions dans le `localStorage`, et un second `<datalist id="suggestions-precision">` les propose.
- `index.html` : le champ `#precision` ; `liste.css` : le style du texte en italique (`.detail`).
- Fichiers chargés avec `?v=8` (y compris dans `sw.js`).

---

# Version 7 : rayons, emojis, suggestions, glisser, mode magasin, avatars, hors ligne

## Nouveaux fichiers
- `catalogue.js` : les rayons dans l'ordre du magasin, et environ 90 produits reconnus en 4 langues (emoji + rayon).
- `glisser.js` : glisser une carte à droite (cocher) ou à gauche (supprimer).
- `magasin.js` : mode magasin et écran toujours allumé.
- `sw.js` : le « service worker » qui garde une copie de l'appli pour l'ouvrir sans réseau.

## À savoir pour la mise en ligne
- Envoie **tous** les fichiers à la racine du dépôt, y compris les 4 nouveaux. Garde ton `firebase-config.js`.
- Rien à changer dans Firebase : mêmes règles, mêmes champs.
- L'explication détaillée de chaque fonction est dans le document « Comment j'ai fait la v7 ».

---

# Version 6 : quantité jusqu'à 100 et pop-ups partout

## Ce qui change pour l'utilisateur
- **Quantité de 1 à 100** (constante `QTE_MAX` dans `liste.js`).
- **Un pop-up pour chaque action**, avec une icône et une couleur propres :
  - ✓ ajout d'un produit (vert) ;
  - ✕ suppression d'un produit ou retrait d'une liste (rouge) ;
  - ✎ modification du nom ou de la quantité (violet) ;
  - ☰ listes : création, ouverture, renommage (orange).
- **Chaque thème a son style de pop-up** :
  - 🎉 Fun : un rond qui rebondit et une bulle blanche ;
  - 🌿 Nature : une feuille qui pousse en tournant, avec une étiquette 🌿 ;
  - 🌙 Sombre : une carte néon qui glisse du haut, avec un effet lumineux ;
  - 🪩 Disco : une boule arc-en-ciel qui tourne et clignote, avec des ✨.
- Les pop-ups s'affichent tout de suite, sans attendre la réponse de Firebase.

## Comment c'est fait
- `liste.js` : `pop(texte, type)`, avec `type` = `"ajout"`, `"retrait"`, `"modif"` ou `"liste"`. Quand la page change (créer, ouvrir, retirer une liste), `popApresChargement()` garde le pop-up dans `sessionStorage`, et `popEnAttente()` l'affiche une fois la nouvelle page chargée.
- `liste.css` : couleurs `--pop-ajout`, `--pop-retrait`, `--pop-modif`, `--pop-liste` pour chaque thème, et une forme et une animation par thème (`[data-theme="nature"] .pop-rond`…).
- `langues.js` : 7 nouveaux textes dans les 4 langues.
- Fichiers chargés avec `?v=6`.

---

# Version 5 : une appli plus vivante

## Ce qui change pour l'utilisateur
- **Couleurs vives** et **polices plus fun** : Fredoka pour les titres et les boutons, Nunito pour le texte (Google Fonts).
- **4 thèmes** au choix avec le bouton en haut à droite : 🎉 Fun, 🌿 Nature, 🌙 Sombre, 🪩 Disco (bandeau arc-en-ciel animé). Le thème est mémorisé sur l'appareil. Sur téléphone, le bouton n'affiche que l'icône.
- **Gros pop-up animé** au centre de l'écran quand on ajoute un produit (« Fraises ×2 ajouté ! »). Il disparaît tout seul et ne bloque rien.
- Le bouton **+ Ajouter** est plus gros, et les articles sont des cartes avec une bordure de couleur.
- **Boutons de partage** : WhatsApp, X, e-mail et Instagram, avec le titre de la liste et son lien.
  - Instagram ne permet pas de partager depuis un site web. Sur téléphone, le bouton ouvre donc le menu de partage du téléphone, où Instagram apparaît. Sur ordinateur, il copie le lien pour le coller dans un message Instagram.
- Les animations sont coupées pour les personnes qui ont activé « Réduire les animations » sur leur téléphone.

## Comment c'est fait
- `liste.css` : toutes les couleurs sont des variables (`--rose`, `--carte`, `--entete`…). Chaque thème (`[data-theme="nature"]`, etc.) remplace seulement ces variables. Pour créer un thème, copie un bloc, change les couleurs, et ajoute-le dans `THEMES` dans `liste.js`.
- `liste.js` : fonctions `pop()` (le pop-up), `preparerThemes()`, `majPartage()` (liens de partage), et le bouton Instagram avec `navigator.share`.
- `index.html` : polices Google, bouton de thème, boutons de partage, pop-up, et un petit script qui applique le thème avant l'affichage (pas de flash de couleurs).
- `langues.js` : nouveaux textes dans les 4 langues.
- Fichiers chargés avec `?v=5` pour que les téléphones prennent bien la nouvelle version.

---

# Modifier un article et choisir une quantité (1 à 10)

## Ce qui change pour l'utilisateur
- Chaque article a un bouton **Modifier**. Il transforme le nom en champ texte et devient **Enregistrer**. Entrée enregistre aussi, Échap annule.
- Chaque article a un menu de **quantité de 1 à 10**. Le changement est enregistré tout de suite et visible par tout le monde.
- Le formulaire d'ajout a aussi un menu de quantité (1 par défaut).
- L'activité note les renommages (« Med a renommé « Pommes » en « Poires » ») et les changements de quantité, dans les 4 langues.

## Comment c'est fait
- `liste.js` : `creerLigne` et `majLigne` gèrent le champ de modification et le menu de quantité. Chaque ligne garde ses données dans `li.donnees`. Nouvelle fonction `menuQuantite()` pour fabriquer un menu 1 à 10 (constante `QTE_MAX`).
- Firestore : chaque article a un nouveau champ `qte` (nombre de 1 à 10). Les anciens articles sans `qte` s'affichent avec 1.
- `index.html` : zone du menu de quantité dans le formulaire d'ajout.
- `langues.js` : 10 nouveaux textes dans chaque langue (Modifier, Enregistrer, Quantité…).
- `liste.css` : les lignes d'articles passent sur deux rangées sur petit écran.
- Les fichiers sont chargés avec `?v=4` (par ex. `liste.js?v=4`) pour obliger le navigateur à prendre la nouvelle version au lieu de l'ancienne gardée en cache. À chaque nouvelle mise en ligne, passe à `?v=5`, etc.
- Si tes règles Firestore limitent les champs autorisés sur un article, ajoute `qte` à la liste.

---

# Choix de la langue : français, English, español, català

## Ce qui change pour l'utilisateur
- Un menu dans la barre verte, en haut à droite, permet de choisir la langue. Le changement est immédiat, sans recharger la page.
- La langue choisie est mémorisée sur l'appareil. À la première visite, l'appli prend la langue du navigateur (ou le français si ce n'est pas une des quatre).
- L'activité de la liste s'affiche dans la langue de chacun : si tu ajoutes « Pan » en français, ton ami qui est en catalan lit « Med ha afegit «Pan» ».
- Les titres de listes et les noms d'articles ne sont pas traduits : ce sont les mots tapés par les gens.

## Comment c'est fait
- **Nouveau fichier `langues.js`** : toutes les phrases de l'appli dans les 4 langues, et 3 fonctions :
  - `t("cle", { nom: "Pan" })` renvoie la phrase dans la langue choisie ;
  - `changerLangue("en")` change et mémorise la langue ;
  - `appliquerTextes()` met à jour le HTML.
- **`index.html`** : chaque texte porte un attribut `data-t="cle"` (ou `data-t-placeholder`, `data-t-html`). Le menu `#langue` est dans l'en-tête.
- **`liste.js`** : plus aucune phrase écrite en dur, tout passe par `t(...)`. Les textes créés par le JavaScript (activité, boutons Retirer, « Vous : … ») sont redessinés quand la langue change, grâce à `surChangementDeLangue(...)`.
- **Activité dans Firestore** : chaque entrée enregistre maintenant `action` (ajout, retrait, renommage) et `nom`, en plus de `texte`. Les anciennes entrées s'affichent toujours, avec leur texte d'origine.
- **`liste.css`** : style du menu de langue dans l'en-tête.
- Rien à changer côté Firebase.

## Ajouter une autre langue
Dans `langues.js`, ajoute le code et le nom dans `LANGUES`, puis copie un bloc de `TEXTES` (par exemple `en`) et traduis chaque phrase.
