// Catalogue des produits : rayon + emoji, reconnus dans les 4 langues (fr, en, es, ca).
// Pour ajouter un produit : ajoute une ligne [emoji, rayon, "mots clés séparés par des virgules"].
// Les mots clés s'écrivent sans accents et en minuscules. Le pluriel simple (s, es, x) est reconnu tout seul.

// Les rayons, dans l'ordre où on les croise dans un magasin
export const RAYONS = [
  { code: "fruits", emoji: "🥦" },
  { code: "boulangerie", emoji: "🥖" },
  { code: "frais", emoji: "🧀" },
  { code: "viande", emoji: "🥩" },
  { code: "surgeles", emoji: "🧊" },
  { code: "epicerie", emoji: "🥫" },
  { code: "sucre", emoji: "🍪" },
  { code: "boissons", emoji: "🧃" },
  { code: "hygiene", emoji: "🧴" },
  { code: "entretien", emoji: "🧽" },
  { code: "bebe", emoji: "🍼" },
  { code: "animaux", emoji: "🐾" },
  { code: "autres", emoji: "🛒" },
];

// Mots « type de produit » : ils gagnent sur les autres.
// Ex. : « jus d'orange » va dans les boissons (jus), pas dans les fruits (orange).
const PRIORITAIRES = [
  ["🥐", "boulangerie", "pain au chocolat, chocolatine, pain aux raisins"],
  ["🧃", "boissons", "jus, juice, zumo, suc, smoothie"],
  ["🍨", "surgeles", "glace, ice cream, helado, gelat, sorbet"],
  ["🍯", "sucre", "confiture, jam, mermelada, melmelada, compote, compota"],
  ["🥫", "epicerie", "sauce, salsa, soupe, soup, sopa, conserve, lata, llauna, chips, crisps, patatas fritas"],
  ["🍦", "frais", "yaourt, yogourt, yogurt, iogurt, yoghurt"],
  ["🍪", "sucre", "biscuit, cookie, galleta, galeta, gateau, cake, pastel, pastis, tarte, tarta, pie"],
  ["🍫", "sucre", "chocolat, chocolate, xocolata, nutella, cacao"],
  ["🧴", "hygiene", "shampoing, shampooing, shampoo, champu, xampu, gel douche, shower gel, gel de ducha, gel de dutxa, savon, soap, jabon, sabo, deodorant, desodorante, desodorant, creme hydratante, crema hidratante"],
  ["🧊", "surgeles", "surgele, frozen, congelado, congelat, glacon, ice cubes, cubitos, glacons"],
];

const PRODUITS = [
  // Fruits et légumes
  ["🍎", "fruits", "pomme, apple, manzana, poma"],
  ["🍐", "fruits", "poire, pear, pera"],
  ["🍌", "fruits", "banane, banana, platano, platan"],
  ["🍊", "fruits", "orange, naranja, taronja, mandarine, clementine, mandarina"],
  ["🍋", "fruits", "citron, lemon, lime, limon, llimona"],
  ["🍓", "fruits", "fraise, strawberry, strawberries, fresa, maduixa"],
  ["🍇", "fruits", "raisin, grape, uva, raim"],
  ["🍒", "fruits", "cerise, cherry, cherries, cereza, cirera"],
  ["🍑", "fruits", "peche, peach, melocoton, presec, abricot, apricot, albaricoque, albercoc"],
  ["🍍", "fruits", "ananas, pineapple, pina, pinya"],
  ["🥝", "fruits", "kiwi"],
  ["🥭", "fruits", "mangue, mango"],
  ["🍉", "fruits", "pasteque, watermelon, sandia, sindria"],
  ["🍈", "fruits", "melon, melo"],
  ["🫐", "fruits", "myrtille, blueberry, blueberries, arandano, nabiu, framboise, raspberry, raspberries, frambuesa, gerd"],
  ["🥑", "fruits", "avocat, avocado, aguacate, alvocat"],
  ["🍅", "fruits", "tomate, tomato, tomatoes, tomaquet"],
  ["🥕", "fruits", "carotte, carrot, zanahoria, pastanaga"],
  ["🥔", "fruits", "pomme de terre, patate, potato, potatoes, patata"],
  ["🧅", "fruits", "oignon, onion, cebolla, ceba, echalote, shallot"],
  ["🧄", "fruits", "ail, garlic, ajo"],
  ["🥒", "fruits", "concombre, cucumber, pepino, cogombre, courgette, zucchini, calabacin, carbasso"],
  ["🥬", "fruits", "salade, laitue, lettuce, lechuga, enciam, epinard, spinach, espinaca, espinac"],
  ["🥦", "fruits", "brocoli, broccoli, brocol, chou, cabbage, col, chou-fleur, coliflor"],
  ["🌽", "fruits", "mais, corn, maiz, blat de moro"],
  ["🫑", "fruits", "poivron, bell pepper, pimiento, pebrot"],
  ["🍆", "fruits", "aubergine, eggplant, berenjena, alberginia"],
  ["🍄", "fruits", "champignon, mushroom, champinon, seta, bolet, xampinyo"],
  ["🌿", "fruits", "persil, basilic, coriandre, menthe, parsley, basil, mint, perejil, albahaca, cilantro, menta, julivert, alfabrega"],
  ["🥗", "fruits", "legume, vegetable, verdura, hortalissa, fruit, fruta, fruita"],
  // Boulangerie
  ["🥖", "boulangerie", "pain, baguette, bread, pan, pa, barra"],
  ["🥐", "boulangerie", "croissant, pain au chocolat, chocolatine, viennoiserie, brioche, napolitana"],
  ["🍞", "boulangerie", "pain de mie, toast, pan de molde, pa de motlle"],
  // Frais
  ["🥛", "frais", "lait, milk, leche, llet"],
  ["🧀", "frais", "fromage, cheese, queso, formatge, emmental, gruyere, mozzarella, parmesan, comte, feta"],
  ["🧈", "frais", "beurre, butter, mantequilla, mantega, margarine"],
  ["🥚", "frais", "oeuf, egg, huevo, ous"],
  ["🍶", "frais", "creme, creme fraiche, cream, nata"],
  ["🥓", "frais", "jambon, ham, jamon, pernil, lardon, bacon, bacon"],
  ["🌭", "frais", "saucisse, sausage, salchicha, salsitxa, chorizo, fuet, saucisson"],
  ["🍕", "frais", "pizza"],
  // Boucherie et poissonnerie
  ["🍗", "viande", "poulet, chicken, pollo, pollastre, dinde, turkey, pavo, gall dindi"],
  ["🥩", "viande", "viande, meat, carne, carn, boeuf, beef, ternera, vedella, steak, porc, pork, cerdo, agneau, lamb, cordero, xai, hache, mince, picada"],
  ["🐟", "viande", "poisson, fish, pescado, peix, saumon, salmon, thon, tuna, atun, tonyina, cabillaud, cod, bacalao, bacalla"],
  ["🦐", "viande", "crevette, shrimp, prawn, gamba, moule, mussel, mejillon, musclo"],
  // Surgelés
  ["🍟", "surgeles", "frites, fries"],
  // Épicerie salée
  ["🍝", "epicerie", "pates, pasta, spaghetti, macaroni, penne, fusilli, nouilles, noodles, fideos"],
  ["🍚", "epicerie", "riz, rice, arroz, arros, semoule, couscous, quinoa"],
  ["🫒", "epicerie", "huile, oil, aceite, oli, olive, oliva"],
  ["🧂", "epicerie", "sel, salt, sal, poivre, pepper, pimienta, pebre, epice, spice, especia, especie, muscade, noix de muscade, nutmeg, nuez moscada, nou moscada, cannelle, cinnamon, canela"],
  ["🥣", "epicerie", "cereale, cereal, cereals, muesli, flocons d avoine, oats, avena, civada"],
  ["🌾", "epicerie", "farine, flour, harina, farina, levure, yeast, levadura, llevat"],
  ["🫘", "epicerie", "lentille, lentil, lenteja, llentia, haricot, bean, judia, mongeta, pois chiche, chickpea, garbanzo, cigro"],
  ["🫙", "epicerie", "moutarde, mustard, mostaza, mostassa, mayonnaise, mayonesa, maionesa, ketchup, vinaigre, vinegar, vinagre"],
  ["🥜", "epicerie", "cacahuete, peanut, noix, nut, nuez, nou, amande, almond, almendra, ametlla"],
  // Épicerie sucrée et petit-déjeuner
  ["☕", "sucre", "cafe, coffee, capsule"],
  ["🍵", "sucre", "the, tea, te, infusion, tisane"],
  ["🍬", "sucre", "sucre, sugar, azucar, bonbon, candy, caramelo, caramel, sweets, llaminadura"],
  ["🍯", "sucre", "miel, honey, mel"],
  // Boissons
  ["💧", "boissons", "eau, water, agua, aigua"],
  ["🥤", "boissons", "soda, coca, cola, limonade, lemonade, refresco, refresc, fanta, sprite"],
  ["🍷", "boissons", "vin, wine, vino, vi"],
  ["🍺", "boissons", "biere, beer, cerveza, cervesa"],
  ["🍾", "boissons", "champagne, cava, prosecco"],
  // Hygiène
  ["🪥", "hygiene", "dentifrice, toothpaste, pasta de dientes, pasta de dents, brosse a dents, toothbrush, cepillo de dientes, raspall de dents"],
  ["🧻", "hygiene", "papier toilette, toilet paper, papel higienico, paper higienic, mouchoir, tissue, panuelo, mocador, essuie-tout, sopalin, paper towel"],
  ["🪒", "hygiene", "rasoir, razor, maquinilla, cuchilla, fulla d afaitar"],
  ["🩹", "hygiene", "pansement, plaster, tirita, tireta, coton, cotton, algodon, coto"],
  // Entretien
  ["🧽", "entretien", "eponge, sponge, esponja"],
  ["🧼", "entretien", "lessive, detergent, detergente, liquide vaisselle, washing up liquid, lavavajillas, lavavaixelles, adoucissant, suavizante"],
  ["🗑️", "entretien", "sac poubelle, bin bag, bolsa de basura, bossa d escombraries"],
  ["🧹", "entretien", "javel, bleach, lejia, lleixiu, nettoyant, cleaner, limpiador, netejador"],
  // Bébé
  ["🍼", "bebe", "couche, diaper, nappy, panal, bolquer, lingette, wipes, toallita, tovalloleta, biberon, petit pot, potito"],
  // Animaux
  ["🐾", "animaux", "croquette, litiere, pet food, cat food, dog food, pienso, pinso, arena para gatos, sorra"],
];

// « Œuf », « Pommes » → « oeuf », « pommes » : minuscules, sans accents, sans ponctuation
export function normaliser(texte) {
  return texte.toLowerCase()
    .replace(/œ/g, "oe").replace(/æ/g, "ae")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")   // enlève les accents
    .replace(/[^a-z0-9]+/g, " ").trim();
}

// Pluriel catalan : « poma » → « pomes », « taronja » → « taronges », « vaca » → « vaques »
function plurielCatalan(cle) {
  if (cle.endsWith("ja")) return cle.slice(0, -2) + "ges";
  if (cle.endsWith("ca")) return cle.slice(0, -2) + "ques";
  if (cle.endsWith("ga")) return cle.slice(0, -2) + "gues";
  if (cle.endsWith("a")) return cle.slice(0, -1) + "es";
  return null;
}

// On prépare une fois pour toutes une expression régulière par mot clé.
// (^| )(pomme|...)(s|es|x)?( |$) reconnaît « pomme », « pommes », « 2 pommes vertes »… mais pas « pommade ».
function preparer(liste, prioritaire) {
  return liste.flatMap(([emoji, rayon, mots]) => mots.split(",").map((mot) => {
    const cle = normaliser(mot);
    // Plusieurs mots (« pomme de terre ») : chaque mot peut être au pluriel (« pommes de terre »)
    const avecPluriels = cle.split(" ").map((mot) => mot + "(?:s|es|x)?").join(" ");
    const formes = [avecPluriels, plurielCatalan(cle)].filter(Boolean).join("|");
    return { emoji, rayon, prioritaire, taille: cle.length, regex: new RegExp(`(^| )(${formes})(s|es|x)?( |$)`) };
  }));
}
const REGLES = [...preparer(PRIORITAIRES, true), ...preparer(PRODUITS, false)];

const memo = new Map();   // pour ne pas refaire le calcul à chaque affichage

// classer("Pommes vertes") → { rayon: "fruits", emoji: "🍎" }
export function classer(nom) {
  const texte = normaliser(nom || "");
  if (memo.has(texte)) return memo.get(texte);
  let meilleure = null;
  for (const regle of REGLES) {
    if (!regle.regex.test(texte)) continue;
    // Priorité : 1) mot « type de produit », 2) mot clé le plus long (« pomme de terre » > « pomme »)
    if (!meilleure
      || (regle.prioritaire && !meilleure.prioritaire)
      || (regle.prioritaire === meilleure.prioritaire && regle.taille > meilleure.taille)) {
      meilleure = regle;
    }
  }
  const resultat = meilleure ? { rayon: meilleure.rayon, emoji: meilleure.emoji } : { rayon: "autres", emoji: "🛒" };
  memo.set(texte, resultat);
  return resultat;
}

export const ordreRayon = (code) => RAYONS.findIndex((r) => r.code === code);
export const emojiRayon = (code) => (RAYONS.find((r) => r.code === code) || RAYONS.at(-1)).emoji;
