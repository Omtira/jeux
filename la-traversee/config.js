// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les joueurs de tout âge trouvent-ils la solution du loup, de la chèvre et du chou, et ont-ils envie d'enchaîner les variantes ?
// Date: 2026-12-02
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Les niveaux et leurs règles sont dans levels.js, prouvés par prove.js.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  cross_time:  { value: 1.1,  min: 0.3, max: 3,   step: 0.1 },  // la barque traverse la rivière, s
  board_time:  { value: 0.25, min: 0.05, max: 1,  step: 0.05 }, // un passager monte ou descend, s
  bubble_time: { value: 3,    min: 1,   max: 8,   step: 0.5 },  // la bulle du danger reste affichée, s
  star2_extra: { value: 4,    min: 0,   max: 12,  step: 1 },    // 2 étoiles jusqu'au minimum + ce nombre de traversées
  party_time:  { value: 2.5,  min: 0.5, max: 6,   step: 0.5 },  // la fête sur l'autre rive avant la carte de victoire, s
  wave_speed:  { value: 1,    min: 0,   max: 3,   step: 0.1 },  // les bandes de la rivière ondulent
};
