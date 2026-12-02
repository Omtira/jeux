// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à revenir chaque jour pour une donne qu'ils savent gagnable ?
// Date: 2026-12-02
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Les règles et le solveur sont dans rules.js ; les donnes prouvées gagnables dans deals.js (écrit par prove.js).
window.CONFIG = {
  seed: 1, // the cosmetic randomness (the bounces of the win) reads fx(), seeded from this
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  card_w:      { value: 100, min: 80,  max: 110, step: 1 },    // largeur d'une carte, px (hauteur = 1,4 ×)
  fan_up:      { value: 30,  min: 18,  max: 40,  step: 1 },    // décalage d'une carte retournée dans une colonne, px
  fan_down:    { value: 13,  min: 6,   max: 20,  step: 1 },    // décalage d'une carte cachée, px
  card_speed:  { value: 14,  min: 4,   max: 30,  step: 1 },    // vitesse à laquelle une carte rejoint sa place (par seconde)
  flip_time:   { value: 0.25, min: 0.05, max: 0.8, step: 0.05 }, // une carte cachée se retourne, s
  double_tap:  { value: 0.4, min: 0.2, max: 0.8, step: 0.05 },  // deux touchers plus rapprochés envoient la carte à sa fondation, s
  finish_step: { value: 0.07, min: 0.02, max: 0.3, step: 0.01 }, // Finir : une carte monte toutes les … s
  hint_limit:  { value: 60000, min: 5000, max: 200000, step: 5000 }, // positions que l'indice examine au plus (la preuve des donnes en a examiné autant)
  bounce_gap:  { value: 0.14, min: 0.04, max: 0.5, step: 0.01 }, // victoire : une carte part des fondations toutes les … s
};
