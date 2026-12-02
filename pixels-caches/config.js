// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les joueurs de tout âge comprennent-ils les indices chiffrés et prennent-ils plaisir à voir le dessin apparaître ?
// Date: 2026-12-02
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Les dessins sont dans pictures.js, prouvés par prove.js.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  cell_max:     { value: 72,   min: 30,  max: 96,  step: 2 },    // taille maximale d'une case, px
  wave_time:    { value: 1.4,  min: 0.3, max: 4,   step: 0.1 },  // la couleur gagne tout le dessin, s
  stars2_hints: { value: 1,    min: 0,   max: 5,   step: 1 },    // 3 étoiles sans indice, 2 jusqu'à ce nombre
  lock_drag:    { value: 1,    min: 0,   max: 1,   step: 1 },    // 1 : un glissé reste sur sa ligne ou sa colonne
  glint_time:   { value: 1.6,  min: 0.3, max: 4,   step: 0.1 },  // la case révélée par l'indice scintille, s
};
