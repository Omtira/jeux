// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à une patience où tout se voit et où chaque donne se gagne en réfléchissant ?
// Date: 2026-12-02
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Les règles et le solveur sont dans rules.js ; les donnes prouvées gagnables dans deals.js (écrit par prove.js).
window.CONFIG = {
  seed: 1, // the cosmetic randomness (the bounces of the win) reads fx(), seeded from this
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  card_w:      { value: 90,  min: 76,  max: 96,  step: 1 },     // largeur d'une carte, px (hauteur = 1,4 ×)
  fan:         { value: 28,  min: 16,  max: 36,  step: 1 },     // décalage d'une carte dans une colonne, px
  card_speed:  { value: 14,  min: 4,   max: 30,  step: 1 },     // vitesse à laquelle une carte rejoint sa place (par seconde)
  double_tap:  { value: 0.4, min: 0.2, max: 0.8, step: 0.05 },  // deux touchers plus rapprochés : vers la fondation ou une cellule, s
  finish_step: { value: 0.07, min: 0.02, max: 0.3, step: 0.01 }, // Finir : une carte monte toutes les … s
  hint_limit:  { value: 5000, min: 1000, max: 100000, step: 1000 }, // positions que l'indice examine au plus (5000 : il trouve 165 positions sur 180 en moins de 0,7 s)
  bounce_gap:  { value: 0.14, min: 0.04, max: 0.5, step: 0.01 }, // victoire : une carte part des fondations toutes les … s
};
