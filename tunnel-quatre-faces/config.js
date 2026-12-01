// PROTOTYPE - NOT FOR PRODUCTION
// Question: Penser en rotation à pleine vitesse est-il amusant, ou trop confus ?
// Date: 2026-11-29
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Unité de distance : 1 = la demi-largeur du tube = 1 m.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  // --- Vitesse (m/s) ---
  speed_start:     { value: 9,    min: 4,   max: 20,  step: 0.5 },   // vitesse au départ
  speed_step:      { value: 1.3,  min: 0,   max: 5,   step: 0.1 },   // gain à chaque palier
  speed_step_time: { value: 10,   min: 3,   max: 30,  step: 1 },     // durée d'un palier, s
  speed_max:       { value: 24,   min: 8,   max: 40,  step: 0.5 },   // plafond de vitesse
  speed_ease:      { value: 2,    min: 0.2, max: 10,  step: 0.1 },   // montée vers le palier suivant, m/s²

  // --- Rotation ---
  rot_time:        { value: 0.15, min: 0.06, max: 0.4, step: 0.01 }, // durée d'un quart de tour, s
  queue_max:       { value: 3,    min: 1,   max: 4,   step: 1 },     // appuis gardés pendant une rotation

  // --- Parcours (temps de course, s) ---
  safe_start:      { value: 5,    min: 1,   max: 15,  step: 0.5 },   // début sans danger, s
  tier1_time:      { value: 25,   min: 5,   max: 120, step: 1 },     // deux faces bloquées, trous
  tier2_time:      { value: 50,   min: 10,  max: 200, step: 1 },     // jusqu'à trois faces bloquées
  tier3_time:      { value: 85,   min: 20,  max: 300, step: 1 },     // murs denses
  wall_len:        { value: 0.3,  min: 0.1, max: 1,   step: 0.05 },  // longueur d'un mur d'obstacles, s
  gap0:            { value: 1.25, min: 0.5, max: 3,   step: 0.05 },  // pause après un mur, niveau 0, s
  gap1:            { value: 1.0,  min: 0.5, max: 3,   step: 0.05 },  // niveau 1, s
  gap2:            { value: 0.85, min: 0.5, max: 3,   step: 0.05 },  // niveau 2, s
  gap3:            { value: 0.72, min: 0.5, max: 3,   step: 0.05 },  // niveau 3, s (≥ 3 rotations + réaction)
  aim_current:     { value: 0.7,  min: 0,   max: 1,   step: 0.05 },  // chance qu'un mur vise ta face actuelle
  hole_chance:     { value: 0.35, min: 0,   max: 1,   step: 0.05 },  // part de trous au lieu de pics (niveau ≥ 1)
  coin_chance:     { value: 0.5,  min: 0,   max: 1,   step: 0.05 },  // chance d'une ligne de pièces avant un mur
  coin_value:      { value: 10,   min: 0,   max: 100, step: 1 },     // points par pièce

  // --- Vue ---
  fov:             { value: 330,  min: 150, max: 600, step: 10 },    // échelle de projection, px à 1 m de profondeur
  runner_depth:    { value: 1.3,  min: 0.8, max: 3,   step: 0.05 },  // profondeur du coureur devant la caméra, m
  view_far:        { value: 34,   min: 10,  max: 80,  step: 1 },     // distance de vue, m
  ring_every:      { value: 3,    min: 1,   max: 10,  step: 0.5 },   // espacement des anneaux, m
  widen:           { value: 0.14, min: 0,   max: 0.4, step: 0.01 },  // recul de la vue à vitesse max (part)

  // --- Ressenti ---
  hit_half:        { value: 0.18, min: 0.05, max: 0.5, step: 0.01 }, // demi-longueur de collision du coureur, m
  shake:           { value: 10,   min: 0,   max: 30,  step: 1 },     // secousse à la mort, px
  squash:          { value: 0.3,  min: 0,   max: 0.6, step: 0.02 },  // écrasement à l'atterrissage
  death_delay:     { value: 0.8,  min: 0.2, max: 2,   step: 0.05 },  // avant l'écran de fin, s
  restart_lock:    { value: 0.35, min: 0,   max: 1.5, step: 0.05 },  // Espace bloqué sur l'écran de fin, s
  stride:          { value: 1.5,  min: 0.5, max: 4,   step: 0.1 },   // longueur d'une foulée (son de pas), m
  step_volume:     { value: 0.12, min: 0,   max: 0.5, step: 0.01 },  // volume des pas
};
