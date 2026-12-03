// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à un duel où l'on avance et barre la route d'un même geste ?
// Date: 2026-12-03
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Les règles et les 3 niveaux de l'ordinateur sont dans rules.js, vérifiés par prove.js.
window.CONFIG = {
  seed: 1, // the computer's choices between equal moves come from this seed
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  board_w:     { value: 720,  min: 560, max: 800, step: 10 },   // largeur maximale du plateau, px (la taille des cases en découle)
  piece_size:  { value: 0.78, min: 0.5, max: 0.95, step: 0.01 }, // rayon d'un pion, en part du rayon d'une case
  drop_time:   { value: 0.22, min: 0.08, max: 0.6, step: 0.01 }, // un pion met … s à se poser
  chain_step:  { value: 0.09, min: 0.02, max: 0.3, step: 0.01 }, // la chaîne gagnante s'allume d'un pion toutes les … s
  ai_delay:    { value: 0.7,  min: 0.1, max: 2.5, step: 0.05 },  // l'ordinateur réfléchit avant de jouer, s
  clock_short: { value: 5,    min: 1,   max: 15,  step: 1 },     // pendule courte, minutes par joueur
  clock_long:  { value: 10,   min: 5,   max: 30,  step: 1 },     // pendule longue, minutes par joueur
  end_delay:   { value: 1.6,  min: 0.2, max: 4,   step: 0.1 },   // la chaîne s'allume avant la carte de fin, s
};
