// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à des manches courtes où le bon 8 au bon moment fait gagner ?
// Date: 2026-12-02
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Les règles et les 3 niveaux de l'ordinateur sont dans rules.js, vérifiés par prove.js.
window.CONFIG = {
  seed: 1, // each round is dealt from a numbered seed (saved, so every round is a new one)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  card_w:      { value: 84,  min: 70,  max: 92,  step: 1 },     // largeur d'une carte de ta main, px (hauteur = 1,4 ×)
  hand_gap:    { value: 62,  min: 30,  max: 90,  step: 1 },     // écart entre deux cartes de ta main (resserré si la main est longue), px
  lift:        { value: 22,  min: 0,   max: 40,  step: 1 },     // une carte jouable se soulève de … px
  ai_delay:    { value: 0.9, min: 0.2, max: 2.5, step: 0.05 },  // un ordinateur réfléchit avant de jouer, s
  pass_delay:  { value: 0.7, min: 0.2, max: 2,   step: 0.05 },  // la carte piochée ne va pas : on passe après … s
  card_speed:  { value: 11,  min: 4,   max: 30,  step: 1 },     // vitesse à laquelle une carte rejoint sa place (par seconde)
  end_delay:   { value: 1.1, min: 0.2, max: 4,   step: 0.1 },   // la dernière carte se voit avant la carte de fin, s
};
