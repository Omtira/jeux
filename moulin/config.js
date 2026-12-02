// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les familles comprennent-elles les trois phases (poser, déplacer, sauter) grâce à la partie d'essai, et prennent-elles plaisir à fabriquer des moulins ?
// Date: 2026-12-02
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Les règles et les 3 niveaux de l'ordinateur sont dans rules.js, vérifiés par prove.js.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  ai_delay:    { value: 0.8,  min: 0.1, max: 2.5, step: 0.05 }, // l'ordinateur réfléchit avant de jouer, s
  take_delay:  { value: 0.7,  min: 0.1, max: 2,   step: 0.05 }, // après son moulin, il montre la pierre qu'il prend, s
  slide_time:  { value: 0.25, min: 0.05, max: 0.8, step: 0.01 }, // une pierre glisse ou se pose, s
  board_size:  { value: 460,  min: 380, max: 560, step: 10 },   // côté du plateau, px
  hit_radius:  { value: 30,   min: 14,  max: 50,  step: 1 },    // portée d'un toucher autour d'un point, px
  end_delay:   { value: 1.2,  min: 0.2, max: 4,   step: 0.1 },  // le dernier moulin brille avant la carte de fin, s
};
