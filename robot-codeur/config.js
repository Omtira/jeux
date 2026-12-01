// PROTOTYPE - NOT FOR PRODUCTION
// Question: Est-ce qu'un enfant de chaque âge comprend seul quoi faire et a envie de passer au niveau suivant ?
// Date: 2026-12-01
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Les niveaux (grilles, nombre de cases) sont du contenu : ils sont dans index.html, LEVELS.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  // --- Rythme du robot (s) ---
  step_time:    { value: 0.42, min: 0.15, max: 1.2, step: 0.01 }, // un pas d'une case
  bump_time:    { value: 0.45, min: 0.15, max: 1.2, step: 0.01 }, // cogner un mur et rebondir
  laugh_time:   { value: 1.4,  min: 0.3,  max: 3,   step: 0.1 },  // le rire après une erreur
  return_time:  { value: 0.8,  min: 0.2,  max: 2,   step: 0.05 }, // retour au départ en rebondissant
  win_delay:    { value: 2.6,  min: 0.8,  max: 6,   step: 0.1 },  // fête avant le niveau suivant
  hop_height:   { value: 0.32, min: 0,    max: 0.8, step: 0.02 }, // hauteur d'un bond (part d'une case)
  petits_queue: { value: 2,    min: 0,    max: 6,   step: 1 },    // flèches gardées pendant un bond (Petits)

  // --- Boucles (Grands) ---
  loop_min:     { value: 2,    min: 2,    max: 4,   step: 1 },    // plus petit « Répète »
  loop_max:     { value: 6,    min: 2,    max: 9,   step: 1 },    // plus grand « Répète »

  // --- Voix ---
  voice_on:     { value: 1,    min: 0,    max: 1,   step: 1 },    // 1 : les consignes sont lues
  voice_rate:   { value: 0.95, min: 0.5,  max: 1.5, step: 0.05 }, // vitesse de la voix
  voice_pitch:  { value: 1.15, min: 0.5,  max: 2,   step: 0.05 }, // hauteur de la voix

  // --- Fête ---
  confetti:     { value: 90,   min: 0,    max: 300, step: 10 },   // confettis par étoile
};
