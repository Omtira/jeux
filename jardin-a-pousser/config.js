// PROTOTYPE - NOT FOR PRODUCTION
// Question: Un enfant de chaque âge comprend-il seul qu'un pot se pousse et ne se tire pas, et prend-il plaisir à anticiper ?
// Date: 2026-12-01
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Les niveaux sont du contenu : index.html, LEVELS (prouvés gagnables, evidence/levels-proof.txt).
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  move_time:  { value: 0.15, min: 0.05, max: 0.5, step: 0.01 }, // un pas de Lila (et du pot poussé), s
  hop:        { value: 0.18, min: 0,    max: 0.5, step: 0.01 }, // hauteur du rebond à chaque pas (part d'une case)
  queue:      { value: 2,    min: 0,    max: 5,   step: 1 },    // pas gardés pendant un pas en cours
  win_delay:  { value: 2.6,  min: 0.8,  max: 6,   step: 0.1 },  // fête avant le niveau suivant, s
  petals:     { value: 18,   min: 0,    max: 60,  step: 1 },    // pétales à chaque fleur qui éclot
  stuck_say:  { value: 1,    min: 0,    max: 1,   step: 1 },    // 1 : la voix signale un pot coincé

  voice_on:    { value: 1,    min: 0,   max: 1,   step: 1 },
  voice_rate:  { value: 0.95, min: 0.5, max: 1.5, step: 0.05 },
  voice_pitch: { value: 1.15, min: 0.5, max: 2,   step: 0.05 },
};
