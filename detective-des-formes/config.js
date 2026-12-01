// PROTOTYPE - NOT FOR PRODUCTION
// Question: Un enfant de chaque âge repère-t-il la règle, et comprend-il l'explication de la chouette ?
// Date: 2026-12-01
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Les énigmes, leurs règles et leurs indices sont du contenu : index.html, PUZZLES.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  fly_time:    { value: 0.4,  min: 0.1, max: 1.2, step: 0.05 }, // la réponse vole vers le point d'interrogation, s
  loupe_time:  { value: 0.7,  min: 0.2, max: 2,   step: 0.05 }, // la loupe glisse jusqu'à la réponse, s
  tip_after:   { value: 2,    min: 1,   max: 6,   step: 1 },    // erreurs avant l'indice
  win_delay:   { value: 5.5,  min: 2,   max: 12,  step: 0.5 },  // temps pour lire la règle avant l'énigme suivante, s
  item_size:   { value: 54,   min: 30,  max: 80,  step: 2 },    // rayon d'une forme sur le tableau, px

  voice_on:    { value: 1,    min: 0,   max: 1,   step: 1 },
  voice_rate:  { value: 0.95, min: 0.5, max: 1.5, step: 0.05 },
  voice_pitch: { value: 1.1,  min: 0.5, max: 2,   step: 0.05 },
};
