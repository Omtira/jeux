// PROTOTYPE - NOT FOR PRODUCTION
// Question: Un enfant de chaque âge comprend-il seul que la balance montre trop ou pas assez, et s'en sert-il pour trouver la réponse ?
// Date: 2026-12-01
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Les niveaux (ce qui est posé, ce qu'il y a dans le panier) sont du contenu : index.html, LEVELS.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  // --- La balance ---
  tilt_max:     { value: 0.3,  min: 0.05, max: 0.6, step: 0.01 }, // inclinaison maximale, radians
  tilt_soft_petits: { value: 1.6, min: 0.5, max: 10, step: 0.1 }, // différence qui fait déjà bien pencher (Petits)
  tilt_soft_moyens: { value: 4,   min: 0.5, max: 20, step: 0.5 },
  tilt_soft_grands: { value: 5,   min: 0.5, max: 20, step: 0.5 },
  spring:       { value: 38,   min: 5,   max: 120, step: 1 },     // raideur du retour vers l'inclinaison voulue
  damping:      { value: 6.5,  min: 0.5, max: 20,  step: 0.5 },   // amortissement : plus bas, plus de rebond

  // --- Rythme (s) ---
  fly_time:     { value: 0.3,  min: 0.1, max: 1,   step: 0.02 },  // un objet saute vers le plateau
  settle_time:  { value: 0.45, min: 0.1, max: 1.5, step: 0.05 },  // équilibre tenu avant la fête
  win_delay:    { value: 3.0,  min: 1,   max: 6,   step: 0.1 },   // fête avant le niveau suivant

  // --- Taille ---
  item_size:    { value: 54,   min: 30,  max: 90,  step: 2 },     // pomme, poids ou sac, px

  // --- Voix ---
  voice_on:     { value: 1,    min: 0,   max: 1,   step: 1 },
  voice_rate:   { value: 0.95, min: 0.5, max: 1.5, step: 0.05 },
  voice_pitch:  { value: 1.15, min: 0.5, max: 2,   step: 0.05 },
};
