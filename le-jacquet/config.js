// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à un jeu de dés où les choix de placement comptent autant que la chance ?
// Date: 2026-12-03
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Les règles et les 3 niveaux de l'ordinateur sont dans rules.js, vérifiés par prove.js.
window.CONFIG = {
  seed: 1, // the dice and the computer's choices come from this seed (each game from a numbered one)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  dame_r:      { value: 26,   min: 18,  max: 29,  step: 1 },     // rayon d'une dame, px
  roll_time:   { value: 0.6,  min: 0.2, max: 1.5, step: 0.05 },  // les dés roulent pendant … s
  slide_time:  { value: 0.3,  min: 0.08, max: 0.8, step: 0.01 }, // une dame met … s à rejoindre sa flèche
  ai_delay:    { value: 0.6,  min: 0.1, max: 2.5, step: 0.05 },  // l'ordinateur attend avant de lancer, s
  ai_step:     { value: 0.45, min: 0.1, max: 2,   step: 0.05 },  // puis entre deux dames jouées, s
  pass_time:   { value: 1.6,  min: 0.5, max: 4,   step: 0.1 },   // « aucun coup possible » reste affiché avant de passer, s
  clock_short: { value: 5,    min: 1,   max: 15,  step: 1 },     // pendule courte, minutes par joueur
  clock_long:  { value: 10,   min: 5,   max: 30,  step: 1 },     // pendule longue, minutes par joueur
  end_delay:   { value: 1.0,  min: 0.2, max: 4,   step: 0.1 },   // la dernière dame sortie se voit avant le bandeau de fin, s
};
