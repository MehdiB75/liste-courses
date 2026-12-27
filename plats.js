// Liste de plats pour l'autocomplétion du champ « Une recette ? ».
// Elle est dans l'appli : les propositions sont instantanées, marchent hors ligne
// et n'utilisent pas le quota de l'IA. Ajoute tes plats préférés, un par ligne !
// Format : "emoji Nom du plat".

export const PLATS = {
  fr: `
🥔 Gratin dauphinois
🥧 Quiche lorraine
🥧 Quiche aux champignons
🥧 Quiche saumon épinards
🥧 Quiche au thon
🥧 Quiche aux poireaux
🥧 Quiche chèvre courgettes
🥧 Tarte à la tomate
🥧 Tarte aux poireaux
🥧 Tarte flambée
🥧 Tarte tatin
🥧 Tarte aux pommes
🥧 Tarte au citron meringuée
🥧 Tarte aux fraises
🥧 Tarte au chocolat
🥧 Tarte aux poires amandine
🍲 Bœuf bourguignon
🍲 Blanquette de veau
🍲 Pot-au-feu
🍲 Pot-au-feu de la mer
🍲 Coq au vin
🍲 Navarin d'agneau
🍲 Daube provençale
🍲 Carbonade flamande
🍲 Cassoulet
🍲 Choucroute garnie
🍲 Potée auvergnate
🍲 Petit salé aux lentilles
🍲 Hachis parmentier
🍲 Chili con carne
🍲 Chili sin carne
🍲 Curry de poulet
🍲 Curry de légumes
🍲 Dahl de lentilles corail
🍲 Couscous royal
🍲 Couscous aux légumes
🍲 Tajine de poulet aux citrons confits
🍲 Tajine d'agneau aux pruneaux
🍲 Poulet basquaise
🍲 Poulet à la crème et aux champignons
🍲 Poulet tikka masala
🍲 Poulet au curry et lait de coco
🍲 Poulet yassa
🍲 Mafé
🍲 Ratatouille
🍲 Lasagnes à la bolognaise
🍲 Lasagnes aux légumes
🍲 Moussaka
🍲 Osso buco
🍲 Paella
🍲 Risotto aux champignons
🍲 Risotto aux asperges
🍲 Soupe de légumes
🍲 Soupe à l'oignon
🍲 Velouté de potiron
🍲 Velouté de butternut
🍲 Velouté de champignons
🍲 Soupe au pistou
🍲 Minestrone
🍲 Gaspacho
🍲 Soupe miso
🍲 Ramen
🍲 Pho au bœuf
🍝 Spaghetti bolognaise
🍝 Spaghetti carbonara
🍝 Pâtes au pesto
🍝 Pâtes à la crème et au saumon
🍝 Pâtes aux fruits de mer
🍝 Pâtes all'arrabbiata
🍝 Cannellonis ricotta épinards
🍝 Gnocchis à la sauce tomate
🍝 Macaroni au fromage
🍝 Pad thaï
🍚 Riz cantonais
🍚 Riz au lait
🍚 Poulet au riz
🍚 Sushis
🍚 Poke bowl
🍚 Bibimbap
🍕 Pizza margherita
🍕 Pizza reine
🍕 Pizza quatre fromages
🍕 Calzone
🍔 Hamburger maison
🌮 Tacos
🌮 Fajitas au poulet
🌯 Burritos
🥙 Kebab maison
🥙 Falafels
🥪 Croque-monsieur
🥪 Croque-madame
🥪 Club sandwich
🥞 Crêpes
🥞 Galettes de sarrasin complètes
🥞 Pancakes
🧇 Gaufres
🍳 Omelette aux champignons
🍳 Omelette aux fines herbes
🍳 Œufs cocotte
🍳 Shakshuka
🍳 Frittata
🥔 Tartiflette
🥔 Raclette
🥔 Fondue savoyarde
🥔 Aligot
🥔 Purée maison
🥔 Pommes de terre sautées
🥔 Frites maison
🥔 Pommes de terre au four
🥔 Gratin de courgettes
🥔 Gratin de chou-fleur
🥔 Gratin de pâtes
🥔 Endives au jambon
🥩 Steak frites
🥩 Rôti de bœuf
🥩 Rôti de porc
🥩 Côte de bœuf
🥩 Gigot d'agneau
🥩 Filet mignon de porc
🥩 Escalope milanaise
🥩 Escalope à la crème
🥩 Saltimbocca
🥩 Boulettes de viande sauce tomate
🥩 Parmentier de canard
🥩 Magret de canard
🥩 Confit de canard
🐔 Poulet rôti
🐔 Poulet au citron
🐔 Cordon bleu maison
🐔 Nuggets maison
🐟 Saumon en papillote
🐟 Pavé de saumon à l'oseille
🐟 Brandade de morue
🐟 Cabillaud à la provençale
🐟 Fish and chips
🐟 Sole meunière
🐟 Bouillabaisse
🐟 Moules marinières
🐟 Moules frites
🐟 Crevettes à l'ail
🐟 Gambas grillées
🐟 Coquilles Saint-Jacques
🐟 Tartare de saumon
🐟 Thon mi-cuit
🥗 Salade niçoise
🥗 Salade César
🥗 Salade de pâtes
🥗 Salade de riz
🥗 Salade de lentilles
🥗 Taboulé
🥗 Salade grecque
🥗 Salade de chèvre chaud
🥗 Salade piémontaise
🥗 Coleslaw
🥕 Carottes râpées
🥕 Poêlée de légumes
🥕 Légumes rôtis au four
🥕 Wok de légumes
🥕 Tian provençal
🥕 Courgettes farcies
🥕 Tomates farcies
🥕 Poivrons farcis
🥕 Lentilles aux carottes
🥕 Houmous
🥕 Guacamole
🥕 Tzatziki
🥕 Caviar d'aubergine
🍰 Gâteau au chocolat
🍰 Fondant au chocolat
🍰 Moelleux au chocolat
🍰 Brownies
🍰 Cookies
🍰 Gâteau au yaourt
🍰 Quatre-quarts
🍰 Cake au citron
🍰 Cake salé
🍰 Banana bread
🍰 Carrot cake
🍰 Cheesecake
🍰 Tiramisu
🍰 Charlotte aux fraises
🍰 Fraisier
🍰 Forêt-noire
🍰 Galette des rois
🍰 Bûche de Noël
🍰 Madeleines
🍰 Financiers
🍰 Muffins aux myrtilles
🍰 Clafoutis aux cerises
🍰 Far breton
🍰 Crumble aux pommes
🍮 Mousse au chocolat
🍮 Crème brûlée
🍮 Crème caramel
🍮 Œufs à la neige
🍮 Panna cotta
🍮 Riz au lait à la vanille
🍓 Salade de fruits
🍓 Smoothie banane fraise
🍞 Pain perdu
🍞 Brioche maison
🍞 Pain maison
`,
  en: `
🥔 Potato gratin
🥧 Quiche Lorraine
🥧 Mushroom quiche
🥧 Spinach and feta quiche
🥧 Apple pie
🥧 Lemon meringue pie
🥧 Pumpkin pie
🥧 Shepherd's pie
🥧 Cottage pie
🥧 Chicken pot pie
🍲 Beef stew
🍲 Beef bourguignon
🍲 Chili con carne
🍲 Chicken curry
🍲 Chicken tikka masala
🍲 Butter chicken
🍲 Vegetable curry
🍲 Lentil dahl
🍲 Couscous with vegetables
🍲 Chicken tagine
🍲 Ratatouille
🍲 Lasagna
🍲 Moussaka
🍲 Paella
🍲 Mushroom risotto
🍲 Vegetable soup
🍲 French onion soup
🍲 Pumpkin soup
🍲 Tomato soup
🍲 Chicken noodle soup
🍲 Minestrone
🍲 Gazpacho
🍲 Ramen
🍲 Pho
🍝 Spaghetti bolognese
🍝 Spaghetti carbonara
🍝 Pesto pasta
🍝 Mac and cheese
🍝 Pad thai
🍚 Fried rice
🍚 Rice pudding
🍚 Sushi
🍚 Poke bowl
🍕 Margherita pizza
🍕 Pepperoni pizza
🍔 Homemade burger
🌮 Tacos
🌮 Chicken fajitas
🌯 Burritos
🥙 Falafel
🥪 Club sandwich
🥪 Grilled cheese sandwich
🥞 Pancakes
🥞 Crêpes
🧇 Waffles
🍳 Omelette
🍳 Scrambled eggs
🍳 Shakshuka
🍳 Full English breakfast
🥔 Mashed potatoes
🥔 Roast potatoes
🥔 Baked potatoes
🥔 Cheese fondue
🥩 Roast beef
🥩 Steak and fries
🥩 Meatballs in tomato sauce
🥩 Pulled pork
🥩 Roast lamb
🐔 Roast chicken
🐔 Lemon chicken
🐔 Chicken nuggets
🐟 Baked salmon
🐟 Fish and chips
🐟 Fish pie
🐟 Moules marinières
🐟 Garlic prawns
🥗 Caesar salad
🥗 Greek salad
🥗 Niçoise salad
🥗 Pasta salad
🥗 Coleslaw
🥗 Tabbouleh
🥕 Roasted vegetables
🥕 Stir-fried vegetables
🥕 Stuffed peppers
🥕 Hummus
🥕 Guacamole
🍰 Chocolate cake
🍰 Brownies
🍰 Chocolate chip cookies
🍰 Banana bread
🍰 Carrot cake
🍰 Cheesecake
🍰 Tiramisu
🍰 Lemon drizzle cake
🍰 Victoria sponge
🍰 Blueberry muffins
🍰 Apple crumble
🍮 Chocolate mousse
🍮 Crème brûlée
🍮 Panna cotta
🍓 Fruit salad
🍞 French toast
🍞 Homemade bread
`,
  es: `
🥘 Paella valenciana
🥘 Paella de marisco
🥘 Arroz negro
🥘 Arroz con pollo
🥘 Fideuá
🥔 Tortilla de patatas
🥔 Patatas bravas
🥔 Patatas a lo pobre
🥔 Gratinado de patatas
🍲 Cocido madrileño
🍲 Fabada asturiana
🍲 Lentejas estofadas
🍲 Garbanzos con espinacas
🍲 Estofado de ternera
🍲 Pollo al ajillo
🍲 Pollo en pepitoria
🍲 Albóndigas en salsa
🍲 Rabo de toro
🍲 Pisto manchego
🍲 Marmitako
🍲 Sopa de ajo
🍲 Gazpacho
🍲 Salmorejo
🍲 Crema de calabaza
🍲 Sopa de verduras
🍲 Pollo al curry
🍲 Chili con carne
🍲 Lasaña
🍲 Musaka
🍲 Risotto de setas
🍝 Espaguetis a la boloñesa
🍝 Espaguetis a la carbonara
🍝 Macarrones con tomate
🍝 Canelones
🥧 Quiche lorraine
🥧 Quiche de champiñones
🥧 Empanada gallega
🥧 Tarta de manzana
🥧 Tarta de queso
🥧 Tarta de Santiago
🥟 Empanadillas
🥟 Croquetas de jamón
🥟 Croquetas de pollo
🍕 Pizza margarita
🍔 Hamburguesa casera
🌮 Tacos
🌮 Fajitas de pollo
🌯 Burritos
🥙 Falafel
🥪 Bocadillo de calamares
🥪 Sándwich mixto
🍳 Huevos rotos
🍳 Huevos rellenos
🍳 Revuelto de setas
🍳 Shakshuka
🥩 Solomillo al whisky
🥩 Secreto ibérico
🥩 Carrilleras al vino
🥩 Cordero asado
🐔 Pollo asado
🐔 Pollo al limón
🐔 Flamenquín
🐟 Merluza en salsa verde
🐟 Bacalao al pil pil
🐟 Bacalao a la vizcaína
🐟 Salmón al horno
🐟 Dorada a la sal
🐟 Pulpo a la gallega
🐟 Gambas al ajillo
🐟 Mejillones al vapor
🐟 Calamares a la romana
🐟 Boquerones en vinagre
🥗 Ensalada mixta
🥗 Ensaladilla rusa
🥗 Ensalada César
🥗 Ensalada de pasta
🥗 Ensalada griega
🥗 Pipirrana
🥕 Verduras asadas
🥕 Escalivada
🥕 Pimientos rellenos
🥕 Berenjenas rellenas
🥕 Hummus
🥕 Guacamole
🥞 Crepes
🥞 Tortitas
🍰 Bizcocho de yogur
🍰 Bizcocho de chocolate
🍰 Brownie
🍰 Galletas
🍰 Magdalenas
🍰 Roscón de Reyes
🍰 Tiramisú
🍮 Flan
🍮 Natillas
🍮 Crema catalana
🍮 Arroz con leche
🍮 Mousse de chocolate
🍞 Torrijas
🍞 Churros con chocolate
🍓 Macedonia de frutas
`,
  ca: `
🥘 Paella
🥘 Paella de marisc
🥘 Arròs negre
🥘 Arròs a la cassola
🥘 Fideuà
🥔 Truita de patates
🥔 Patates braves
🥔 Gratinat de patates
🍲 Escudella i carn d'olla
🍲 Fricandó
🍲 Mandonguilles amb sípia
🍲 Pollastre amb samfaina
🍲 Pollastre a l'ast
🍲 Pollastre al curri
🍲 Estofat de vedella
🍲 Llenties estofades
🍲 Cigrons amb espinacs
🍲 Mongetes amb botifarra
🍲 Suquet de peix
🍲 Sopa de verdures
🍲 Crema de carbassa
🍲 Gaspatxo
🍲 Xili amb carn
🍲 Lasanya
🍲 Musaca
🍲 Risotto de bolets
🍝 Espaguetis a la bolonyesa
🍝 Espaguetis a la carbonara
🍝 Macarrons amb tomàquet
🍝 Canelons
🥧 Quiche lorraine
🥧 Quiche de xampinyons
🥧 Coca de recapte
🥧 Pastís de poma
🥧 Pastís de formatge
🥟 Croquetes de pernil
🥟 Croquetes de pollastre
🍕 Pizza margarita
🍔 Hamburguesa casolana
🌮 Tacos
🌮 Fajites de pollastre
🥙 Falafel
🥪 Pa amb tomàquet
🥪 Entrepà de truita
🍳 Ous estrellats
🍳 Ous farcits
🍳 Remenat de bolets
🥩 Botifarra amb mongetes
🥩 Galtes al vi negre
🥩 Xai al forn
🥩 Filet de porc
🐟 Bacallà a la llauna
🐟 Bacallà amb samfaina
🐟 Lluç a la planxa
🐟 Salmó al forn
🐟 Orada a la sal
🐟 Pop a la gallega
🐟 Gambes a l'all
🐟 Musclos al vapor
🐟 Calamars a la romana
🥗 Amanida verda
🥗 Amanida russa
🥗 Amanida Cèsar
🥗 Amanida de pasta
🥗 Xató
🥗 Esqueixada
🥕 Escalivada
🥕 Samfaina
🥕 Verdures al forn
🥕 Pebrots farcits
🥕 Albergínies farcides
🥕 Calçots amb romesco
🥕 Hummus
🥕 Guacamole
🥞 Creps
🍰 Pa de pessic
🍰 Coca de iogurt
🍰 Pastís de xocolata
🍰 Brownie
🍰 Galetes
🍰 Magdalenes
🍰 Panellets
🍰 Tortell de Reis
🍰 Tiramisú
🍮 Crema catalana
🍮 Flam
🍮 Mató amb mel
🍮 Arròs amb llet
🍮 Mousse de xocolata
🍞 Torrades de Santa Teresa
🍓 Macedònia de fruites
`,
  it: `
🍝 Spaghetti alla carbonara
🍝 Spaghetti al pomodoro
🍝 Spaghetti aglio, olio e peperoncino
🍝 Spaghetti alle vongole
🍝 Penne all'arrabbiata
🍝 Pasta al pesto
🍝 Pasta alla Norma
🍝 Pasta e fagioli
🍝 Pasta e ceci
🍝 Bucatini all'amatriciana
🍝 Cacio e pepe
🍝 Tagliatelle al ragù
🍝 Lasagne alla bolognese
🍝 Lasagne vegetariane
🍝 Cannelloni ricotta e spinaci
🍝 Gnocchi al pomodoro
🍝 Gnocchi alla sorrentina
🍝 Orecchiette con le cime di rapa
🍝 Pasta al forno
🍝 Pasta con il tonno
🍚 Risotto ai funghi
🍚 Risotto alla milanese
🍚 Risotto alla zucca
🍚 Risotto ai frutti di mare
🍚 Arancini
🍕 Pizza margherita
🍕 Pizza fatta in casa
🍕 Calzone
🍞 Focaccia
🍞 Bruschette
🥗 Insalata caprese
🥗 Insalata di riso
🥗 Panzanella
🥗 Insalata di pasta
🍲 Minestrone
🍲 Pasta e lenticchie
🍲 Zuppa di pesce
🍲 Ribollita
🍖 Ossobuco
🍖 Saltimbocca alla romana
🍖 Scaloppine al limone
🍖 Cotoletta alla milanese
🍖 Polpette al sugo
🍖 Pollo alla cacciatora
🍖 Arrosto di maiale
🍖 Vitello tonnato
🐟 Salmone al forno
🐟 Orata al forno
🍆 Parmigiana di melanzane
🍆 Caponata
🥔 Patate al forno
🥚 Frittata di zucchine
🥚 Frittata di patate
🥞 Crêpes
🍰 Tiramisù
🍰 Torta di mele
🍰 Torta al cioccolato
🍰 Crostata di marmellata
🍰 Ciambellone
🍰 Pastiera
🍮 Panna cotta
🍮 Zabaione
🍪 Biscotti
🍪 Cantucci
🍨 Affogato al caffè
🍓 Macedonia di frutta
`,
};
