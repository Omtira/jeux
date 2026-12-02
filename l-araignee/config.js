// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à monter de 1 à 4 enseignes sur des donnes qu'ils savent gagnables ?
// Date: 2026-12-02
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Les règles et le solveur sont dans rules.js ; les donnes prouvées gagnables dans deals.js (écrit par prove.js).
window.CONFIG = {
  seed: 1, // the cosmetic randomness (the bounces of the win) reads fx(), seeded from this
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  card_w:      { value: 80,  min: 70,  max: 84,  step: 1 },     // largeur d'une carte, px (hauteur = 1,4 ×)
  fan_up:      { value: 26,  min: 16,  max: 34,  step: 1 },     // décalage d'une carte retournée dans une colonne, px
  fan_down:    { value: 9,   min: 4,   max: 16,  step: 1 },     // décalage d'une carte cachée, px
  card_speed:  { value: 14,  min: 4,   max: 30,  step: 1 },     // vitesse à laquelle une carte rejoint sa place (par seconde)
  flip_time:   { value: 0.25, min: 0.05, max: 0.8, step: 0.05 }, // une carte cachée se retourne, s
  double_tap:  { value: 0.4, min: 0.2, max: 0.8, step: 0.05 },  // deux touchers plus rapprochés envoient la carte ou la suite à la meilleure place, s
  hint_limit:  { value: 6000, min: 1000, max: 60000, step: 1000 }, // positions que l'indice examine au plus
  bounce_gap:  { value: 0.09, min: 0.03, max: 0.5, step: 0.01 }, // victoire : une carte part des suites toutes les … s
};
