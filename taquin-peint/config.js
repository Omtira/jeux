// PROTOTYPE - NOT FOR PRODUCTION
// Question: Un joueur de tout âge arrive-t-il à finir un 4×4, et a-t-il envie de remplir sa galerie ?
// Date: 2026-12-02
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Les mélanges (taille, nombre de coups) sont dans puzzle.js, les tableaux dans paintings.js.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  slide_time:   { value: 0.11, min: 0.03, max: 0.4, step: 0.01 }, // une tuile glisse d'une case, s
  preview_time: { value: 3,    min: 1,    max: 10,  step: 0.5 },  // « Voir le tableau » reste affiché, s
  star2_factor: { value: 2.5,  min: 1,    max: 6,   step: 0.1 },  // 2 étoiles jusqu'à objectif × ce facteur
  frame_time:   { value: 0.8,  min: 0.2,  max: 3,   step: 0.1 },  // le cadre apparaît à la victoire, s
  tile_gap:     { value: 3,    min: 0,    max: 10,  step: 1 },    // espace entre les tuiles, px
};
