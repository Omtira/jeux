// PROTOTYPE - NOT FOR PRODUCTION
// Question: Un joueur de tout âge comprend-il seul comment l'eau passe, et a-t-il envie de faire le niveau suivant ?
// Date: 2026-12-02
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Les niveaux sont dans levels.js (construits à partir d'une solution, vérifiés : evidence/levels-proof.txt).
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  turn_time:   { value: 0.14, min: 0.04, max: 0.5, step: 0.01 }, // un quart de tour à l'écran, s
  water_step:  { value: 0.07, min: 0,    max: 0.3, step: 0.01 }, // l'eau avance d'une case, s
  water_fill:  { value: 0.22, min: 0.05, max: 1,   step: 0.01 }, // une case se remplit, s
  star2_extra: { value: 0.5,  min: 0,    max: 2,   step: 0.05 }, // 2 étoiles jusqu'à objectif × (1 + cette part)
  petals:      { value: 10,   min: 0,    max: 40,  step: 1 },    // pétales par fleur arrosée
  win_pause:   { value: 0.9,  min: 0,    max: 3,   step: 0.1 },  // l'eau finit de couler avant le panneau « Bravo », s
};
