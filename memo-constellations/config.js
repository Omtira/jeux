// PROTOTYPE - NOT FOR PRODUCTION
// Question: Un enfant de chaque âge retient-il la suite, et a-t-il envie de découvrir l'animal suivant ?
// Date: 2026-12-01
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Les constellations et les longueurs de suite par niveau sont du contenu : index.html, ANIMALS et AGES.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  // --- La suite jouée (s) ---
  intro_time:   { value: 1.6,  min: 0.3, max: 4,   step: 0.1 },  // avant que le ciel joue la suite
  show_on:      { value: 0.6,  min: 0.2, max: 1.5, step: 0.05 }, // une étoile allumée
  show_gap:     { value: 0.22, min: 0.05, max: 1,  step: 0.01 }, // entre deux étoiles
  press_glow:   { value: 0.35, min: 0.1, max: 1,   step: 0.05 }, // une étoile touchée reste allumée

  // --- Erreur et réussite (s) ---
  oops_time:    { value: 1.8,  min: 0.5, max: 4,   step: 0.1 },  // la bonne étoile clignote doucement
  draw_time:    { value: 1.8,  min: 0.5, max: 4,   step: 0.1 },  // les traits de la constellation se dessinent
  win_delay:    { value: 4.2,  min: 1.5, max: 8,   step: 0.1 },  // fête avant le niveau suivant

  // --- Taille des étoiles à toucher (px) ---
  star_petits:  { value: 74,   min: 40,  max: 100, step: 2 },
  star_moyens:  { value: 60,   min: 36,  max: 90,  step: 2 },
  star_grands:  { value: 54,   min: 32,  max: 80,  step: 2 },

  // --- Voix ---
  voice_on:     { value: 1,    min: 0,   max: 1,   step: 1 },    // 1 : les consignes sont lues
  voice_rate:   { value: 0.95, min: 0.5, max: 1.5, step: 0.05 },
  voice_pitch:  { value: 1.15, min: 0.5, max: 2,   step: 0.05 },
};
