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
