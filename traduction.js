// Traduction des articles de la liste : chaque personne voit les produits courants dans SA langue.
// Rien n'est modifié dans la liste partagée : seul l'affichage change sur chaque téléphone.
// Seuls les noms exacts sont traduits (« Lait » → « Milk ») ; un nom personnel (« Lait de chèvre de Mamie »)
// ou la précision restent tels qu'ils ont été tapés.
//
// Une ligne par produit : français | anglais | espagnol | catalan | italien
// Pour ajouter un produit : ajoute une ligne, dans cet ordre. Le pluriel tapé (s, es, x…) est reconnu tout seul.
import { normaliser } from "./catalogue.js?v=35";

const ORDRE = ["fr", "en", "es", "ca", "it"];

const PRODUITS = `
Pommes | Apples | Manzanas | Pomes | Mele
Poires | Pears | Peras | Peres | Pere
Bananes | Bananas | Plátanos | Plàtans | Banane
Oranges | Oranges | Naranjas | Taronges | Arance
Mandarines | Tangerines | Mandarinas | Mandarines | Mandarini
Clémentines | Clementines | Clementinas | Clementines | Clementine
Citrons | Lemons | Limones | Llimones | Limoni
Citrons verts | Limes | Limas | Llimes | Lime
Fraises | Strawberries | Fresas | Maduixes | Fragole
Framboises | Raspberries | Frambuesas | Gerds | Lamponi
Myrtilles | Blueberries | Arándanos | Nabius | Mirtilli
Raisin | Grapes | Uvas | Raïm | Uva
Cerises | Cherries | Cerezas | Cireres | Ciliegie
Pêches | Peaches | Melocotones | Préssecs | Pesche
Abricots | Apricots | Albaricoques | Albercocs | Albicocche
Ananas | Pineapple | Piña | Pinya | Ananas
Kiwis | Kiwis | Kiwis | Kiwis | Kiwi
Mangue | Mango | Mango | Mango | Mango
Pastèque | Watermelon | Sandía | Síndria | Anguria
Melon | Melon | Melón | Meló | Melone
Avocats | Avocados | Aguacates | Alvocats | Avocado
Tomates | Tomatoes | Tomates | Tomàquets | Pomodori
Tomates cerises | Cherry tomatoes | Tomates cherry | Tomàquets cherry | Pomodorini
Carottes | Carrots | Zanahorias | Pastanagues | Carote
Pommes de terre | Potatoes | Patatas | Patates | Patate
Oignons | Onions | Cebollas | Cebes | Cipolle
Échalotes | Shallots | Chalotas | Escalunyes | Scalogni
Ail | Garlic | Ajo | All | Aglio
Concombre | Cucumber | Pepino | Cogombre | Cetriolo
Courgettes | Courgettes | Calabacines | Carbassons | Zucchine
Salade | Lettuce | Lechuga | Enciam | Insalata
Épinards | Spinach | Espinacas | Espinacs | Spinaci
Brocoli | Broccoli | Brócoli | Bròquil | Broccoli
Chou-fleur | Cauliflower | Coliflor | Coliflor | Cavolfiore
Chou | Cabbage | Col | Col | Cavolo
Maïs | Sweetcorn | Maíz | Blat de moro | Mais
Poivrons | Peppers | Pimientos | Pebrots | Peperoni
Aubergines | Aubergines | Berenjenas | Albergínies | Melanzane
Champignons | Mushrooms | Champiñones | Xampinyons | Funghi
Haricots verts | Green beans | Judías verdes | Mongetes tendres | Fagiolini
Petits pois | Peas | Guisantes | Pèsols | Piselli
Poireaux | Leeks | Puerros | Porros | Porri
Céleri | Celery | Apio | Api | Sedano
Radis | Radishes | Rábanos | Raves | Ravanelli
Citrouille | Pumpkin | Calabaza | Carbassa | Zucca
Persil | Parsley | Perejil | Julivert | Prezzemolo
Basilic | Basil | Albahaca | Alfàbrega | Basilico
Coriandre | Coriander | Cilantro | Coriandre | Coriandolo
Menthe | Mint | Menta | Menta | Menta
Gingembre | Ginger | Jengibre | Gingebre | Zenzero
Fruits | Fruit | Fruta | Fruita | Frutta
Légumes | Vegetables | Verduras | Verdures | Verdure
Pain | Bread | Pan | Pa | Pane
Baguette | Baguette | Barra de pan | Barra de pa | Baguette
Pain de mie | Sliced bread | Pan de molde | Pa de motlle | Pancarrè
Croissants | Croissants | Cruasanes | Croissants | Cornetti
Brioche | Brioche | Brioche | Brioix | Brioche
Biscottes | Crispbread | Biscotes | Biscotes | Fette biscottate
Lait | Milk | Leche | Llet | Latte
Fromage | Cheese | Queso | Formatge | Formaggio
Fromage râpé | Grated cheese | Queso rallado | Formatge ratllat | Formaggio grattugiato
Mozzarella | Mozzarella | Mozzarella | Mozzarella | Mozzarella
Parmesan | Parmesan | Parmesano | Parmesà | Parmigiano
Beurre | Butter | Mantequilla | Mantega | Burro
Œufs | Eggs | Huevos | Ous | Uova
Yaourts | Yogurts | Yogures | Iogurts | Yogurt
Crème fraîche | Cream | Nata | Nata | Panna
Jambon | Ham | Jamón | Pernil | Prosciutto
Lardons | Bacon bits | Taquitos de bacon | Daus de cansalada | Pancetta a cubetti
Bacon | Bacon | Bacon | Bacon | Bacon
Saucisses | Sausages | Salchichas | Salsitxes | Salsicce
Chorizo | Chorizo | Chorizo | Xoriço | Chorizo
Pizza | Pizza | Pizza | Pizza | Pizza
Poulet | Chicken | Pollo | Pollastre | Pollo
Blancs de poulet | Chicken breasts | Pechugas de pollo | Pits de pollastre | Petti di pollo
Dinde | Turkey | Pavo | Gall dindi | Tacchino
Viande hachée | Minced meat | Carne picada | Carn picada | Carne macinata
Steak haché | Burger patties | Hamburguesas | Hamburgueses | Hamburger
Bœuf | Beef | Ternera | Vedella | Manzo
Porc | Pork | Cerdo | Porc | Maiale
Agneau | Lamb | Cordero | Xai | Agnello
Poisson | Fish | Pescado | Peix | Pesce
Saumon | Salmon | Salmón | Salmó | Salmone
Thon | Tuna | Atún | Tonyina | Tonno
Cabillaud | Cod | Bacalao | Bacallà | Merluzzo
Crevettes | Prawns | Gambas | Gambes | Gamberi
Moules | Mussels | Mejillones | Musclos | Cozze
Frites | Fries | Patatas fritas | Patates fregides | Patatine fritte
Glace | Ice cream | Helado | Gelat | Gelato
Glaçons | Ice cubes | Cubitos de hielo | Glaçons | Cubetti di ghiaccio
Pâtes | Pasta | Pasta | Pasta | Pasta
Spaghetti | Spaghetti | Espaguetis | Espaguetis | Spaghetti
Riz | Rice | Arroz | Arròs | Riso
Semoule | Couscous | Cuscús | Cuscús | Cuscus
Farine | Flour | Harina | Farina | Farina
Levure | Yeast | Levadura | Llevat | Lievito
Huile | Oil | Aceite | Oli | Olio
Huile d'olive | Olive oil | Aceite de oliva | Oli d'oliva | Olio d'oliva
Vinaigre | Vinegar | Vinagre | Vinagre | Aceto
Sel | Salt | Sal | Sal | Sale
Poivre | Pepper | Pimienta | Pebre | Pepe
Sucre | Sugar | Azúcar | Sucre | Zucchero
Miel | Honey | Miel | Mel | Miele
Confiture | Jam | Mermelada | Melmelada | Marmellata
Moutarde | Mustard | Mostaza | Mostassa | Senape
Mayonnaise | Mayonnaise | Mayonesa | Maionesa | Maionese
Ketchup | Ketchup | Kétchup | Quètxup | Ketchup
Sauce tomate | Tomato sauce | Tomate frito | Salsa de tomàquet | Passata di pomodoro
Lentilles | Lentils | Lentejas | Llenties | Lenticchie
Pois chiches | Chickpeas | Garbanzos | Cigrons | Ceci
Haricots | Beans | Alubias | Mongetes | Fagioli
Céréales | Cereal | Cereales | Cereals | Cereali
Flocons d'avoine | Oats | Copos de avena | Flocs de civada | Fiocchi d'avena
Chips | Crisps | Patatas fritas de bolsa | Patates xips | Patatine
Biscuits | Biscuits | Galletas | Galetes | Biscotti
Chocolat | Chocolate | Chocolate | Xocolata | Cioccolato
Bonbons | Sweets | Caramelos | Caramels | Caramelle
Gâteau | Cake | Pastel | Pastís | Torta
Café | Coffee | Café | Cafè | Caffè
Thé | Tea | Té | Te | Tè
Eau | Water | Agua | Aigua | Acqua
Eau gazeuse | Sparkling water | Agua con gas | Aigua amb gas | Acqua frizzante
Jus d'orange | Orange juice | Zumo de naranja | Suc de taronja | Succo d'arancia
Jus de fruits | Fruit juice | Zumo | Suc de fruita | Succo di frutta
Soda | Fizzy drinks | Refrescos | Refrescos | Bibite
Vin | Wine | Vino | Vi | Vino
Vin rouge | Red wine | Vino tinto | Vi negre | Vino rosso
Vin blanc | White wine | Vino blanco | Vi blanc | Vino bianco
Bière | Beer | Cerveza | Cervesa | Birra
Champagne | Champagne | Champán | Xampany | Champagne
Dentifrice | Toothpaste | Pasta de dientes | Pasta de dents | Dentifricio
Brosse à dents | Toothbrush | Cepillo de dientes | Raspall de dents | Spazzolino
Shampoing | Shampoo | Champú | Xampú | Shampoo
Gel douche | Shower gel | Gel de ducha | Gel de dutxa | Bagnoschiuma
Savon | Soap | Jabón | Sabó | Sapone
Déodorant | Deodorant | Desodorante | Desodorant | Deodorante
Papier toilette | Toilet paper | Papel higiénico | Paper higiènic | Carta igienica
Mouchoirs | Tissues | Pañuelos | Mocadors | Fazzoletti
Essuie-tout | Kitchen roll | Papel de cocina | Paper de cuina | Carta da cucina
Coton | Cotton wool | Algodón | Cotó | Cotone
Pansements | Plasters | Tiritas | Tiretes | Cerotti
Rasoirs | Razors | Cuchillas | Fulles d'afaitar | Rasoi
Lessive | Laundry detergent | Detergente | Detergent | Detersivo
Liquide vaisselle | Washing-up liquid | Lavavajillas | Rentaplats | Detersivo per piatti
Adoucissant | Fabric softener | Suavizante | Suavitzant | Ammorbidente
Éponges | Sponges | Estropajos | Fregalls | Spugne
Sacs poubelle | Bin bags | Bolsas de basura | Bosses d'escombraries | Sacchi della spazzatura
Javel | Bleach | Lejía | Lleixiu | Candeggina
Couches | Nappies | Pañales | Bolquers | Pannolini
Lingettes | Wipes | Toallitas | Tovalloletes | Salviette
Croquettes | Pet food | Pienso | Pinso | Crocchette
Litière | Cat litter | Arena para gatos | Sorra per a gats | Lettiera
`;

// Pluriels simples, pour reconnaître « Pomme » comme « Pommes », « Mela » comme « Mele »…
function formes(cle) {
  const f = new Set([cle]);
  const mots = cle.split(" ");
  const dernier = mots.at(-1);
  const avec = (fin) => [...mots.slice(0, -1), fin].join(" ");
  // enlever ou ajouter s / es / x
  for (const suff of ["s", "es", "x"]) {
    if (dernier.endsWith(suff) && dernier.length > suff.length + 2) f.add(avec(dernier.slice(0, -suff.length)));
    f.add(avec(dernier + suff));
  }
  // italien : mele/mela, pomodori/pomodoro, pesche/pesca, arance/arancia
  if (/e$/.test(dernier)) { f.add(avec(dernier.slice(0, -1) + "a")); f.add(avec(dernier.slice(0, -1) + "ia")); }
  if (/i$/.test(dernier)) { f.add(avec(dernier.slice(0, -1) + "o")); f.add(avec(dernier.slice(0, -1) + "e")); }
  if (/he$/.test(dernier)) f.add(avec(dernier.slice(0, -2) + "a"));
  // catalan : pomes/poma, taronges/taronja
  if (/ges$/.test(dernier)) f.add(avec(dernier.slice(0, -3) + "ja"));
  if (/ques$/.test(dernier)) f.add(avec(dernier.slice(0, -4) + "ca"));
  if (/es$/.test(dernier)) f.add(avec(dernier.slice(0, -2) + "a"));
  return f;
}

// nom tapé (normalisé, et ses pluriels) → la ligne du produit
const INDEX = new Map();
const LIGNES = PRODUITS.trim().split("\n").map((ligne) => {
  const noms = ligne.split("|").map((x) => x.trim());
  return Object.fromEntries(ORDRE.map((code, i) => [code, noms[i]]));
});
// Les noms exacts d'abord (ils gagnent sur les pluriels devinés)
for (const produit of LIGNES) for (const code of ORDRE) {
  const cle = normaliser(produit[code]);
  if (!INDEX.has(cle)) INDEX.set(cle, produit);
}
for (const produit of LIGNES) for (const code of ORDRE) {
  for (const f of formes(normaliser(produit[code]))) if (!INDEX.has(f)) INDEX.set(f, produit);
}

const memo = new Map();
// traduireNom("Pommes", "it") → "Mele" ; un nom inconnu est rendu tel quel
export function traduireNom(nom, langue) {
  if (!nom) return nom;
  const cleMemo = langue + "|" + nom;
  if (memo.has(cleMemo)) return memo.get(cleMemo);
  const produit = INDEX.get(normaliser(nom));
  const resultat = produit && produit[langue] ? produit[langue] : nom;
  memo.set(cleMemo, resultat);
  return resultat;
}
