// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les familles comprennent-elles la prise par approche et par éloignement grâce à la partie d'essai, et prennent-elles plaisir aux longues suites de prises ?
// Date: 2026-12-02
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Les règles et les 3 niveaux de l'ordinateur sont dans rules.js, vérifiés par prove.js.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  ai_delay:    { value: 0.8,  min: 0.1,  max: 2.5, step: 0.05 }, // l'ordinateur réfléchit avant son tour, s
  chain_delay: { value: 0.45, min: 0.1,  max: 1.5, step: 0.05 }, // pause de l'ordinateur entre deux prises d'une suite, s
  slide_time:  { value: 0.24, min: 0.06, max: 0.6, step: 0.01 }, // une pierre glisse d'un point au voisin, s
  shake_time:  { value: 0.3,  min: 0,    max: 1,   step: 0.05 }, // la file prise tremble avant de partir, s
  take_time:   { value: 0.12, min: 0.04, max: 0.4, step: 0.01 }, // une pierre prise quitte le plateau, s
  spacing:     { value: 80,   min: 66,   max: 82,  step: 1 },    // distance entre deux points, px
  end_delay:   { value: 1.2,  min: 0.2,  max: 4,   step: 0.1 },  // la dernière prise se voit avant la carte de fin, s
};
