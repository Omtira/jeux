// PROTOTYPE - NOT FOR PRODUCTION
// Question: Un enfant de chaque âge reconnaît-il les lettres et l'ordre du mot, et a-t-il envie de faire décoller la fusée suivante ?
// Date: 2026-12-01
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Les mots, images, indices et phrases sont du contenu : index.html, WORDS.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  fly_time:    { value: 0.32, min: 0.1, max: 1,  step: 0.02 }, // une lettre vole vers sa case, s
  hint_after:  { value: 3,    min: 1,   max: 10, step: 1 },    // essais avant que la bonne lettre brille
  shake_time:  { value: 0.7,  min: 0,   max: 2,  step: 0.05 }, // la fusée tremble avant de partir, s
  rise_time:   { value: 1.6,  min: 0.5, max: 4,  step: 0.1 },  // la fusée monte hors de l'écran, s
  win_delay:   { value: 5.2,  min: 2,   max: 10, step: 0.1 },  // du dernier voyant au mot suivant (laisse le temps à la phrase), s
  tile_size:   { value: 72,   min: 44,  max: 100, step: 2 },   // une tuile de lettre, px

  voice_on:    { value: 1,    min: 0,   max: 1,   step: 1 },
  voice_rate:  { value: 0.9,  min: 0.5, max: 1.5, step: 0.05 },
  voice_pitch: { value: 1.1,  min: 0.5, max: 2,   step: 0.05 },
};
