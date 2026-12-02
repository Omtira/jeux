// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les familles comprennent-elles la règle de l'envoi grâce à la partie d'essai, et prennent-elles plaisir à la jouer en stratège ?
// Date: 2026-12-02
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Les règles et les 3 niveaux de l'ordinateur sont dans rules.js, vérifiés par prove.js.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  ai_delay:    { value: 0.7,  min: 0.1, max: 2,   step: 0.05 }, // l'ordinateur réfléchit avant de poser, s
  stone_time:  { value: 0.22, min: 0.05, max: 0.8, step: 0.01 }, // un galet se pose, s
  seal_time:   { value: 0.6,  min: 0.1, max: 2,   step: 0.05 }, // la grande pierre recouvre un petit morpion gagné, s
  board_size:  { value: 600,  min: 420, max: 620, step: 10 },   // côté du grand plateau, px
  board_gap:   { value: 18,   min: 6,   max: 40,  step: 1 },    // rainure entre deux petits morpions, px
  end_delay:   { value: 1.2,  min: 0.2, max: 4,   step: 0.1 },  // la ligne gagnante brille avant la carte de fin, s
};
