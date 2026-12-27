// Lien de dons (Ko-fi, PayPal.me, Buy Me a Coffee…).
// Colle ici l'adresse de ta page de dons, par exemple : "https://ko-fi.com/listamigo"
// Tant que c'est vide, le bouton « Soutenir Listamigo » ne s'affiche nulle part.
export const LIEN_DONS = "https://ko-fi.com/listamigo";

// Adresse valide (https seulement), sinon ""
export const lienDons = () => (/^https:\/\/[^\s"'<>]+$/.test(LIEN_DONS) ? LIEN_DONS : "");
