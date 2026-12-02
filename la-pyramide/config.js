// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à une patience courte où chaque paire se calcule, sur des donnes qu'ils savent gagnables ?
// Date: 2026-12-02
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Les règles et le solveur sont dans rules.js ; les donnes prouvées gagnables dans deals.js (écrit par prove.js).
window.CONFIG = {
  seed: 1, // the cosmetic randomness (the bounces of the win) reads fx(), seeded from this
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  card_w:      { value: 84,  min: 70,  max: 92,  step: 1 },     // largeur d'une carte, px (hauteur = 1,4 ×)
  row_step:    { value: 58,  min: 40,  max: 70,  step: 1 },     // distance entre deux rangées de la pyramide, px
  card_speed:  { value: 12,  min: 4,   max: 30,  step: 1 },     // vitesse à laquelle une carte rejoint sa place (par seconde)
  deal_gap:    { value: 0.03, min: 0, max: 0.1, step: 0.005 },  // la donne : une carte de plus se pose toutes les … s
  hint_limit:  { value: 40000, min: 5000, max: 300000, step: 5000 }, // positions que l'indice examine au plus
  bounce_gap:  { value: 0.12, min: 0.04, max: 0.5, step: 0.01 }, // victoire : une carte part de la pile toutes les … s
};
