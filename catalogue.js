// Catalogue des produits : rayon + emoji, reconnus dans les 5 langues (fr, en, es, ca, it).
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
  ["🥐", "boulangerie", "pain au chocolat, chocolatine, pain aux raisins, cornetto al cioccolato"],
  ["🧃", "boissons", "jus, juice, zumo, suc, smoothie, succo, spremuta"],
  ["🍨", "surgeles", "glace, ice cream, helado, gelat, sorbet, gelato, ghiacciolo"],
  ["🍯", "sucre", "confiture, jam, mermelada, melmelada, compote, compota, marmellata, confettura"],
  ["🥫", "epicerie", "sauce, salsa, soupe, soup, sopa, conserve, lata, llauna, chips, crisps, patatas fritas, sugo, passata, zuppa, minestra, scatoletta, patatine"],
  ["🍦", "frais", "yaourt, yogourt, yogurt, iogurt, yoghurt, yogurt"],
  ["🍪", "sucre", "biscuit, cookie, galleta, galeta, gateau, cake, pastel, pastis, tarte, tarta, pie, biscotto, torta, crostata, merendina"],
  ["🍫", "sucre", "chocolat, chocolate, xocolata, nutella, cacao, cioccolato, cioccolata"],
  ["🧴", "hygiene", "shampoing, shampooing, shampoo, champu, xampu, gel douche, shower gel, gel de ducha, gel de dutxa, savon, soap, jabon, sabo, deodorant, desodorante, desodorant, creme hydratante, crema hidratante, bagnoschiuma, docciaschiuma, sapone, deodorante, crema idratante"],
  ["🧊", "surgeles", "surgele, frozen, congelado, congelat, glacon, ice cubes, cubitos, glacons, surgelato, congelato, ghiaccio, cubetti di ghiaccio"],
];

const PRODUITS = [
  // Fruits et légumes
  ["🍎", "fruits", "pomme, apple, manzana, poma, mela"],
  ["🍐", "fruits", "poire, pear, pera, pera"],
  ["🍌", "fruits", "banane, banana, platano, platan, banana"],
  ["🍊", "fruits", "orange, naranja, taronja, mandarine, clementine, mandarina, arancia, mandarino, clementina"],
  ["🍋", "fruits", "citron, lemon, lime, limon, llimona, limone"],
  ["🍓", "fruits", "fraise, strawberry, strawberries, fresa, maduixa, fragola"],
  ["🍇", "fruits", "raisin, grape, uva, raim, uva"],
  ["🍒", "fruits", "cerise, cherry, cherries, cereza, cirera, ciliegia, ciliegie"],
  ["🍑", "fruits", "peche, peach, melocoton, presec, abricot, apricot, albaricoque, albercoc, pesca, albicocca"],
  ["🍍", "fruits", "ananas, pineapple, pina, pinya, ananas"],
  ["🥝", "fruits", "kiwi"],
  ["🥭", "fruits", "mangue, mango, mango"],
  ["🍉", "fruits", "pasteque, watermelon, sandia, sindria, anguria, cocomero"],
  ["🍈", "fruits", "melon, melo, melone"],
  ["🫐", "fruits", "myrtille, blueberry, blueberries, arandano, nabiu, framboise, raspberry, raspberries, frambuesa, gerd, mirtillo, lampone"],
  ["🥑", "fruits", "avocat, avocado, aguacate, alvocat, avocado"],
  ["🍅", "fruits", "tomate, tomato, tomatoes, tomaquet, pomodoro, pomodorini"],
  ["🥕", "fruits", "carotte, carrot, zanahoria, pastanaga, carota"],
  ["🥔", "fruits", "pomme de terre, patate, potato, potatoes, patata, patata"],
  ["🧅", "fruits", "oignon, onion, cebolla, ceba, echalote, shallot, cipolla, scalogno"],
  ["🧄", "fruits", "ail, garlic, ajo, aglio"],
  ["🥒", "fruits", "concombre, cucumber, pepino, cogombre, courgette, zucchini, calabacin, carbasso, cetriolo, zucchina"],
  ["🥬", "fruits", "salade, laitue, lettuce, lechuga, enciam, epinard, spinach, espinaca, espinac, insalata, lattuga, rucola, spinaci"],
  ["🥦", "fruits", "brocoli, broccoli, brocol, chou, cabbage, col, chou-fleur, coliflor, broccolo, cavolo, cavolfiore"],
  ["🌽", "fruits", "mais, corn, maiz, blat de moro, mais"],
  ["🫑", "fruits", "poivron, bell pepper, pimiento, pebrot, peperone"],
  ["🍆", "fruits", "aubergine, eggplant, berenjena, alberginia, melanzana"],
  ["🍄", "fruits", "champignon, mushroom, champinon, seta, bolet, xampinyo, fungo, funghi, champignon"],
  ["🌿", "fruits", "persil, basilic, coriandre, menthe, parsley, basil, mint, perejil, albahaca, cilantro, menta, julivert, alfabrega, prezzemolo, basilico, menta, rosmarino, origano"],
  ["🥗", "fruits", "legume, vegetable, verdura, hortalissa, fruit, fruta, fruita, verdura, ortaggio, frutta"],
  // Boulangerie
  ["🥖", "boulangerie", "pain, baguette, bread, pan, pa, barra, pane, filone, rosetta, focaccia"],
  ["🥐", "boulangerie", "croissant, pain au chocolat, chocolatine, viennoiserie, brioche, napolitana, cornetto, brioche"],
  ["🍞", "boulangerie", "pain de mie, toast, pan de molde, pa de motlle, pancarre, pan carre, fette biscottate"],
  // Frais
  ["🥛", "frais", "lait, milk, leche, llet, latte"],
  ["🧀", "frais", "fromage, cheese, queso, formatge, emmental, gruyere, mozzarella, parmesan, comte, feta, formaggio, parmigiano, grana, pecorino, ricotta, mascarpone, gorgonzola"],
  ["🧈", "frais", "beurre, butter, mantequilla, mantega, margarine, burro, margarina"],
  ["🥚", "frais", "oeuf, egg, huevo, ous, uovo, uova"],
  ["🍶", "frais", "creme, creme fraiche, cream, nata, panna"],
  ["🥓", "frais", "jambon, ham, jamon, pernil, lardon, bacon, bacon, prosciutto, pancetta, speck, mortadella"],
  ["🌭", "frais", "saucisse, sausage, salchicha, salsitxa, chorizo, fuet, saucisson, salsiccia, salame, wurstel"],
  ["🍕", "frais", "pizza"],
  // Boucherie et poissonnerie
  ["🍗", "viande", "poulet, chicken, pollo, pollastre, dinde, turkey, pavo, gall dindi, pollo, tacchino"],
  ["🥩", "viande", "viande, meat, carne, carn, boeuf, beef, ternera, vedella, steak, porc, pork, cerdo, agneau, lamb, cordero, xai, hache, mince, picada, carne, manzo, vitello, maiale, agnello, bistecca, macinato, fettina"],
  ["🐟", "viande", "poisson, fish, pescado, peix, saumon, salmon, thon, tuna, atun, tonyina, cabillaud, cod, bacalao, bacalla, pesce, salmone, tonno, merluzzo, baccala"],
  ["🦐", "viande", "crevette, shrimp, prawn, gamba, moule, mussel, mejillon, musclo, gambero, gamberetto, cozza, vongola"],
  // Surgelés
  ["🍟", "surgeles", "frites, fries, patatine fritte"],
  // Épicerie salée
  ["🍝", "epicerie", "pates, pasta, spaghetti, macaroni, penne, fusilli, nouilles, noodles, fideos, spaghetti, penne, fusilli, rigatoni, tagliatelle, lasagne, gnocchi"],
  ["🍚", "epicerie", "riz, rice, arroz, arros, semoule, couscous, quinoa, riso, semolino, cuscus"],
  ["🫒", "epicerie", "huile, oil, aceite, oli, olive, oliva, olio, oliva"],
  ["🧂", "epicerie", "sel, salt, sal, poivre, pepper, pimienta, pebre, epice, spice, especia, especie, muscade, noix de muscade, nutmeg, nuez moscada, nou moscada, cannelle, cinnamon, canela, sale, pepe, spezia, noce moscata, cannella, peperoncino"],
  ["🥣", "epicerie", "cereale, cereal, cereals, muesli, flocons d avoine, oats, avena, civada, cereali, fiocchi d avena, avena"],
  ["🌾", "epicerie", "farine, flour, harina, farina, levure, yeast, levadura, llevat, farina, lievito"],
  ["🫘", "epicerie", "lentille, lentil, lenteja, llentia, haricot, bean, judia, mongeta, pois chiche, chickpea, garbanzo, cigro, lenticchia, fagiolo, cece, piselli"],
  ["🫙", "epicerie", "moutarde, mustard, mostaza, mostassa, mayonnaise, mayonesa, maionesa, ketchup, vinaigre, vinegar, vinagre, senape, maionese, aceto"],
  ["🥜", "epicerie", "cacahuete, peanut, noix, nut, nuez, nou, amande, almond, almendra, ametlla, arachide, nocciolina, noce, mandorla, nocciola, pistacchio"],
  // Épicerie sucrée et petit-déjeuner
  ["☕", "sucre", "cafe, coffee, capsule, caffe, cialda"],
  ["🍵", "sucre", "the, tea, te, infusion, tisane, te, tisana, camomilla"],
  ["🍬", "sucre", "sucre, sugar, azucar, bonbon, candy, caramelo, caramel, sweets, llaminadura, zucchero, caramella"],
  ["🍯", "sucre", "miel, honey, mel, miele"],
  // Boissons
  ["💧", "boissons", "eau, water, agua, aigua, acqua, acqua frizzante, acqua naturale"],
  ["🥤", "boissons", "soda, coca, cola, limonade, lemonade, refresco, refresc, fanta, sprite, bibita, aranciata, gassosa"],
  ["🍷", "boissons", "vin, wine, vino, vi, vino"],
  ["🍺", "boissons", "biere, beer, cerveza, cervesa, birra"],
  ["🍾", "boissons", "champagne, cava, prosecco, spumante"],
  // Hygiène
  ["🪥", "hygiene", "dentifrice, toothpaste, pasta de dientes, pasta de dents, brosse a dents, toothbrush, cepillo de dientes, raspall de dents, dentifricio, spazzolino"],
  ["🧻", "hygiene", "papier toilette, toilet paper, papel higienico, paper higienic, mouchoir, tissue, panuelo, mocador, essuie-tout, sopalin, paper towel, carta igienica, fazzoletti, scottex, carta da cucina"],
  ["🪒", "hygiene", "rasoir, razor, maquinilla, cuchilla, fulla d afaitar, rasoio, lamette"],
  ["🩹", "hygiene", "pansement, plaster, tirita, tireta, coton, cotton, algodon, coto, cerotto, cotone"],
  // Entretien
  ["🧽", "entretien", "eponge, sponge, esponja, spugna"],
  ["🧼", "entretien", "lessive, detergent, detergente, liquide vaisselle, washing up liquid, lavavajillas, lavavaixelles, adoucissant, suavizante, detersivo, detersivo piatti, ammorbidente"],
  ["🗑️", "entretien", "sac poubelle, bin bag, bolsa de basura, bossa d escombraries, sacchi spazzatura, sacchetti immondizia"],
  ["🧹", "entretien", "javel, bleach, lejia, lleixiu, nettoyant, cleaner, limpiador, netejador, candeggina, sgrassatore"],
  // Bébé
  ["🍼", "bebe", "couche, diaper, nappy, panal, bolquer, lingette, wipes, toallita, tovalloleta, biberon, petit pot, potito, pannolino, salviette, biberon, omogeneizzato"],
  // Animaux
  ["🐾", "animaux", "croquette, litiere, pet food, cat food, dog food, pienso, pinso, arena para gatos, sorra, crocchette, lettiera, cibo per gatti, cibo per cani"],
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

// Pluriel italien : « mela » → « mele », « pomodoro » → « pomodori », « arancia » → « arance », « pesca » → « pesche »
function plurielItalien(cle) {
  if (cle.includes(" ")) return null;
  if (/(c|g)ia$/.test(cle)) return cle.slice(0, -2) + "e";
  if (/(c|g)a$/.test(cle)) return cle.slice(0, -1) + "he";
  if (/io$/.test(cle)) return cle.slice(0, -1);
  if (/a$/.test(cle)) return cle.slice(0, -1) + "e";
  if (/[oe]$/.test(cle)) return cle.slice(0, -1) + "i";
  return null;
}

// On prépare une fois pour toutes une expression régulière par mot clé.
// (^| )(pomme|...)(s|es|x)?( |$) reconnaît « pomme », « pommes », « 2 pommes vertes »… mais pas « pommade ».
function preparer(liste, prioritaire) {
  return liste.flatMap(([emoji, rayon, mots]) => mots.split(",").map((mot) => {
    const cle = normaliser(mot);
    // Plusieurs mots (« pomme de terre ») : chaque mot peut être au pluriel (« pommes de terre »)
    const avecPluriels = cle.split(" ").map((mot) => mot + "(?:s|es|x)?").join(" ");
    const formes = [avecPluriels, plurielCatalan(cle), plurielItalien(cle)].filter(Boolean).join("|");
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
