// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à un go court où chaque pierre compte et où l'ordinateur explique son compte ?
// Date: 2026-12-03
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Les règles (compte à la chinoise, komi 7) et les 3 niveaux de l'ordinateur sont dans rules.js, vérifiés par prove.js.
window.CONFIG = {
  seed: 1, // the computer's random games come from this seed
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  cell:        { value: 60,   min: 48,  max: 66,  step: 1 },     // écart entre deux lignes du goban, px
  stone:       { value: 0.47, min: 0.38, max: 0.5, step: 0.01 }, // rayon d'une pierre, en part de l'écart
  drop_time:   { value: 0.18, min: 0.05, max: 0.5, step: 0.01 }, // une pierre met … s à se poser
  take_time:   { value: 0.5,  min: 0.1, max: 1.2, step: 0.05 },  // les pierres prises se soulèvent et partent en … s
  ai_delay:    { value: 0.5,  min: 0.1, max: 2.5, step: 0.05 },  // l'ordinateur attend avant de jouer, s
  clock_short: { value: 5,    min: 1,   max: 15,  step: 1 },     // pendule courte, minutes par joueur
  clock_long:  { value: 10,   min: 5,   max: 30,  step: 1 },     // pendule longue, minutes par joueur
  shade_step:  { value: 0.012, min: 0, max: 0.05, step: 0.001 }, // au compte, les intersections se teintent une à une toutes les … s
};
