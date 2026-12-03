// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à une vraie partie d'échecs sur un bel objet, contre un ordinateur dont le niveau se sent ?
// Date: 2026-12-03
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Les règles et les 3 niveaux de l'ordinateur sont dans rules.js, vérifiés par prove.js.
window.CONFIG = {
  seed: 1, // the computer's choices between equal moves come from this seed
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  cell:        { value: 64,   min: 52,  max: 68,  step: 1 },     // côté d'une case de l'échiquier, px
  piece_size:  { value: 1.0,  min: 0.8, max: 1.15, step: 0.01 }, // taille des pièces, en fraction de la case
  slide_time:  { value: 0.26, min: 0.08, max: 0.8, step: 0.01 }, // une pièce met … s à glisser jusqu'à sa case
  take_time:   { value: 0.4,  min: 0.1, max: 1.2, step: 0.05 },  // une pièce prise se soulève et disparaît en … s
  ai_delay:    { value: 0.6,  min: 0.1, max: 2.5, step: 0.05 },  // l'ordinateur attend avant de jouer, s
  draw_accept: { value: 120,  min: 0,   max: 500, step: 10 },    // l'ordinateur accepte la nulle s'il est en retard d'au moins … centièmes de pion
  resign_arm:  { value: 3,    min: 1,   max: 8,   step: 0.5 },   // après un premier toucher sur Abandonner, … s pour confirmer
  clock_short: { value: 5,    min: 1,   max: 15,  step: 1 },     // pendule courte, minutes par joueur
  clock_long:  { value: 10,   min: 5,   max: 30,  step: 1 },     // pendule longue, minutes par joueur
  end_delay:   { value: 1.0,  min: 0.2, max: 4,   step: 0.1 },   // la dernière position se voit avant le bandeau de fin, s
};
