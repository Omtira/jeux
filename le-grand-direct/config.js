// PROTOTYPE - NOT FOR PRODUCTION
// Question: Le suspense entre la réponse et la révélation donne-t-il envie de refaire une partie ?
// Date: 2026-12-24
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  answer_time:  { value: 20,   min: 5,   max: 60,   step: 1 },    // temps pour répondre, s (moitié ou une fois et demie, au choix dans les réglages)
  read_time:    { value: 2,    min: 0,   max: 6,    step: 0.25 }, // la question seule avant les réponses, s
  dark_time:    { value: 1.8,  min: 0.4, max: 5,    step: 0.1 },  // le noir avant la révélation, s
  reveal_time:  { value: 7,    min: 2,   max: 20,   step: 0.5 },  // la bonne réponse et l'explication, s
  board_time:   { value: 4,    min: 2,   max: 12,   step: 0.5 },  // le classement, s
  points_right: { value: 1000, min: 100, max: 3000, step: 50 },   // points d'une bonne réponse
  points_fast:  { value: 500,  min: 0,   max: 2000, step: 50 },   // bonus maximal de rapidité
  streak_step:  { value: 100,  min: 0,   max: 500,  step: 50 },   // bonus de série, par bonne réponse de suite après la première
  streak_max:   { value: 300,  min: 0,   max: 1500, step: 50 },   // bonus de série le plus haut
  last_times:   { value: 2,    min: 1,   max: 4,    step: 0.5 },  // la dernière question vaut tant de fois ses points
  joker_times:  { value: 2,    min: 1,   max: 4,    step: 0.5 },  // le joker des points

  bot_low:      { value: 0.62, min: 0,   max: 1,    step: 0.01 }, // Débutant : chance de trouver une question accessible
  bot_mid:      { value: 0.78, min: 0,   max: 1,    step: 0.01 }, // Malin
  bot_high:     { value: 0.92, min: 0,   max: 1,    step: 0.01 }, // Expert
  bot_drop:     { value: 0.15, min: 0,   max: 0.4,  step: 0.01 }, // chance perdue à chaque niveau de question
  bot_joker:    { value: 0.2,  min: 0,   max: 1,    step: 0.05 }, // chance de jouer son joker à chaque question
  bot_fast:     { value: 3,    min: 0.5, max: 10,   step: 0.5 },  // réponse simulée la plus rapide, s
  bot_slow:     { value: 13,   min: 4,   max: 19,   step: 0.5 },  // réponse simulée la plus lente, s
};
