// PROTOTYPE - NOT FOR PRODUCTION
// Question: Est-ce que basculer entre sol et plafond à pleine vitesse donne envie de relancer « encore une » ?
// Date: 2026-11-29
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  // --- Vitesse (px/s ; 50 px = 1 m) ---
  speed_start:     { value: 400,  min: 200, max: 900,  step: 10 },   // vitesse au départ, px/s
  speed_step:      { value: 50,   min: 0,   max: 200,  step: 5 },    // gain à chaque palier, px/s
  speed_step_time: { value: 10,   min: 3,   max: 30,   step: 1 },    // durée d'un palier, s
  speed_max:       { value: 1050, min: 400, max: 1600, step: 10 },   // plafond de vitesse, px/s
  speed_ease:      { value: 80,   min: 10,  max: 400,  step: 10 },   // montée vers le palier suivant, px/s²

  // --- Bascule de gravité ---
  gravity:         { value: 4400, min: 1500, max: 9000, step: 100 }, // accélération, px/s²
  flip_kick:       { value: 260,  min: 0,    max: 900,  step: 10 },  // poussée au départ de la bascule, px/s
  max_fall:        { value: 1700, min: 600,  max: 3000, step: 50 },  // vitesse verticale max, px/s
  coyote:          { value: 0.09, min: 0,    max: 0.3,  step: 0.01 },// bascule encore permise après avoir quitté un bord, s
  buffer:          { value: 0.13, min: 0,    max: 0.3,  step: 0.01 },// appui gardé avant l'atterrissage, s

  // --- Parcours et difficulté (temps de course, s) ---
  safe_start:      { value: 5,    min: 1,   max: 15,  step: 0.5 },   // début sans danger, s
  tier1_time:      { value: 25,   min: 5,   max: 120, step: 1 },     // enchaînements et trous, s
  tier2_time:      { value: 50,   min: 10,  max: 200, step: 1 },     // lames et alternances serrées, s
  tier3_time:      { value: 85,   min: 20,  max: 300, step: 1 },     // morceaux denses, s
  chunk_gap:       { value: 0.55, min: 0.1, max: 2,   step: 0.05 },  // pause entre deux morceaux, s
  dense_gap:       { value: 0.6,  min: 0.2, max: 1,   step: 0.05 },  // facteur de pause au niveau 3

  // --- Obstacles ---
  spike_height:    { value: 34,   min: 16,  max: 60,  step: 1 },     // hauteur des pics, px
  hit_inset:       { value: 6,    min: 0,   max: 14,  step: 1 },     // marge de pardon des collisions, px
  blade_radius:    { value: 34,   min: 16,  max: 60,  step: 1 },     // rayon de la lame, px
  blade_period:    { value: 1.5,  min: 0.6, max: 4,   step: 0.1 },   // aller-retour d'une lame, s
  coin_value:      { value: 10,   min: 0,   max: 100, step: 1 },     // points par pièce

  // --- Ressenti ---
  widen:           { value: 0.13, min: 0,   max: 0.3, step: 0.01 },  // recul de la caméra à vitesse max (part)
  shake:           { value: 9,    min: 0,   max: 30,  step: 1 },     // secousse à la mort, px
  squash:          { value: 0.32, min: 0,   max: 0.6, step: 0.02 },  // écrasement à l'atterrissage (part)
  death_delay:     { value: 0.75, min: 0.2, max: 2,   step: 0.05 },  // avant l'écran de fin, s
  restart_lock:    { value: 0.35, min: 0,   max: 1.5, step: 0.05 },  // Espace bloqué sur l'écran de fin, s
  stride:          { value: 105,  min: 40,  max: 220, step: 5 },     // longueur d'une foulée (son de pas), px
  step_volume:     { value: 0.12, min: 0,   max: 0.5, step: 0.01 },  // volume des pas
};
