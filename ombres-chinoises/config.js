// PROTOTYPE - NOT FOR PRODUCTION
// Question: Un joueur de tout âge prend-il plaisir à chercher, et l'animation de l'ombre récompense-t-elle assez pour donner envie de remplir le livre ?
// Date: 2026-12-02
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Les silhouettes sont dans figures.js, prouvées par prove.js (solutions.js).
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  unit_max:        { value: 52,   min: 30,  max: 64,  step: 1 },    // taille d'une case de la grille, px
  tap_slop:        { value: 8,    min: 2,   max: 24,  step: 1 },    // un toucher qui bouge moins tourne la pièce, px
  move_time:       { value: 0.09, min: 0.02, max: 0.4, step: 0.01 }, // une pièce lâchée glisse à sa place, s
  turn_time:       { value: 0.14, min: 0.03, max: 0.5, step: 0.01 }, // un quart de tour, s
  fade_time:       { value: 0.7,  min: 0.2, max: 2,   step: 0.1 },  // à la victoire, les pièces deviennent ombre, s
  anim_speed:      { value: 1,    min: 0.3, max: 3,   step: 0.1 },  // vitesse de l'ombre animée
  help_all_until:  { value: 3,    min: 0,   max: 20,  step: 1 },    // silhouettes avec tous les traits en pointillé
  help_some_until: { value: 8,    min: 0,   max: 20,  step: 1 },    // puis seulement les deux grands triangles
  stars2_hints:    { value: 1,    min: 0,   max: 5,   step: 1 },    // 3 étoiles sans indice, 2 jusqu'à ce nombre d'indices
  lamp_flicker:    { value: 0.04, min: 0,   max: 0.2, step: 0.01 }, // la lampe derrière le drap vacille
};
