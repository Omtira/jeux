// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les familles comprennent-elles le jeu grâce à la partie d'essai, et ont-elles envie de rejouer contre l'ordinateur ou entre elles ?
// Date: 2026-12-02
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Les règles et les 3 niveaux de l'ordinateur sont dans rules.js, vérifiés par prove.js.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  ai_delay:    { value: 0.6,  min: 0.1, max: 2,   step: 0.05 }, // l'ordinateur réfléchit avant chaque bâton, s
  stick_time:  { value: 0.18, min: 0.05, max: 0.6, step: 0.01 }, // un bâton se pose, s
  stone_time:  { value: 0.3,  min: 0.05, max: 1,   step: 0.05 }, // une pierre tombe dans son carré, s
  cell_max:    { value: 118,  min: 50,  max: 160, step: 2 },    // écart maximal entre deux clous, px
  hit_radius:  { value: 0.32, min: 0.15, max: 0.5, step: 0.01 }, // portée d'un toucher, en fraction de l'écart
  end_delay:   { value: 1.2,  min: 0.2, max: 4,   step: 0.1 },  // les pierres du gagnant brillent avant la carte de fin, s
};
