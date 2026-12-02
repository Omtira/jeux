// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les familles comprennent-elles la prise obligatoire et la rafle grâce à la partie d'essai, et prennent-elles plaisir à préparer une grande rafle ?
// Date: 2026-12-02
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Les règles et les 3 niveaux de l'ordinateur sont dans rules.js, vérifiés par prove.js.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  ai_delay:   { value: 0.8,  min: 0.1,  max: 2.5, step: 0.05 }, // l'ordinateur réfléchit avant de jouer, s
  hop_time:   { value: 0.22, min: 0.06, max: 0.6, step: 0.01 }, // une pierre glisse ou saute d'une case d'arrivée à la suivante, s
  take_time:  { value: 0.16, min: 0.04, max: 0.5, step: 0.01 }, // une pièce prise quitte le damier, s
  cell:       { value: 60,   min: 50,   max: 62,  step: 1 },    // côté d'une case, px
  end_delay:  { value: 1.2,  min: 0.2,  max: 4,   step: 0.1 },  // la dernière prise se voit avant la carte de fin, s
};
