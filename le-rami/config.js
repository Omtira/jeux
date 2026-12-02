// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à une manche de rami où l'on construit sa main en surveillant ce que l'autre ramasse ?
// Date: 2026-12-02
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Les règles (ouverture à 51) et les 3 niveaux de l'ordinateur sont dans rules.js, vérifiés par prove.js.
window.CONFIG = {
  seed: 1, // each round is dealt from a numbered seed (saved, so every round is a new one)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  card_w:      { value: 72,   min: 60,  max: 84,  step: 1 },     // largeur d'une carte de ta main, px (hauteur = 1,4 ×)
  hand_gap:    { value: 54,   min: 30,  max: 80,  step: 1 },     // écart entre deux cartes de ta main (resserré si la main est longue), px
  lift:        { value: 24,   min: 0,   max: 40,  step: 1 },     // une carte soulevée monte de … px
  meld_scale:  { value: 0.62, min: 0.45, max: 0.8, step: 0.01 }, // taille des cartes posées sur le feutre (× une carte de la main)
  ai_delay:    { value: 0.9,  min: 0.2, max: 2.5, step: 0.05 },  // l'ordinateur réfléchit avant de prendre sa carte, s
  ai_step:     { value: 0.75, min: 0.2, max: 2,   step: 0.05 },  // puis entre chacun de ses gestes (poser, compléter, jeter), s
  card_speed:  { value: 11,   min: 4,   max: 30,  step: 1 },     // vitesse à laquelle une carte rejoint sa place (par seconde)
  hint_time:   { value: 6,    min: 2,   max: 15,  step: 0.5 },   // le bouton Combinaisons entoure les cartes pendant … s
  end_delay:   { value: 1.2,  min: 0.2, max: 4,   step: 0.1 },   // la dernière carte se voit avant la carte de fin, s
};
