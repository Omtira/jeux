// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à des duels courts où un coin pris au bon moment retourne la partie ?
// Date: 2026-12-03
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Les règles et les 3 niveaux de l'ordinateur sont dans rules.js, vérifiés par prove.js.
window.CONFIG = {
  seed: 1, // the computer's choices between equal moves come from this seed
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  cell:        { value: 66,   min: 54,  max: 72,  step: 1 },     // côté d'une case du plateau, px
  flip_time:   { value: 0.22, min: 0.08, max: 0.6, step: 0.01 }, // un pion met … s à se retourner
  flip_step:   { value: 0.07, min: 0,   max: 0.25, step: 0.01 }, // décalage entre deux pions d'une même ligne, s
  ai_delay:    { value: 0.7,  min: 0.1, max: 2.5, step: 0.05 },  // l'ordinateur réfléchit avant de jouer, s
  pass_time:   { value: 1.6,  min: 0.5, max: 4,   step: 0.1 },   // « … passe » reste affiché, s
  clock_short: { value: 5,    min: 1,   max: 15,  step: 1 },     // pendule courte, minutes par joueur
  clock_long:  { value: 10,   min: 5,   max: 30,  step: 1 },     // pendule longue, minutes par joueur
  end_delay:   { value: 1.0,  min: 0.2, max: 4,   step: 0.1 },   // le dernier pion se voit avant la carte de fin, s
};
