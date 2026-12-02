// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les joueurs de tout âge trouvent-ils plaisir à chercher l'ordre des touches, et la guirlande donne-t-elle envie de continuer ?
// Date: 2026-12-02
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Les jardins sont dans levels.js, prouvés par prove.js.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  spacing_max:  { value: 112,  min: 60,  max: 150, step: 2 },    // écart maximal entre deux lanternes, px
  glow_time:    { value: 0.3,  min: 0.05, max: 1,  step: 0.05 }, // une lanterne s'allume ou s'éteint, s
  star2_extra:  { value: 3,    min: 0,   max: 10,  step: 1 },    // 2 étoiles jusqu'au minimum + ce nombre de touches
  win_time:     { value: 1.8,  min: 0.5, max: 5,   step: 0.1 },  // le jardin s'illumine avant la carte de victoire, s
  sway:         { value: 3,    min: 0,   max: 10,  step: 0.5 },  // les lanternes se balancent, degrés
  hint_time:    { value: 3,    min: 1,   max: 8,   step: 0.5 },  // la lanterne de l'indice clignote, s
};
