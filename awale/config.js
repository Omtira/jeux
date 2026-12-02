// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les familles comprennent-elles le semis et la prise grâce à la partie d'essai, et prennent-elles plaisir à préparer une grande récolte ?
// Date: 2026-12-02
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Les règles et les 3 niveaux de l'ordinateur sont dans rules.js, vérifiés par prove.js.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  ai_delay:    { value: 0.9,  min: 0.1,  max: 2.5, step: 0.05 }, // l'ordinateur réfléchit avant de semer, s
  sow_time:    { value: 0.2,  min: 0.04, max: 0.6, step: 0.01 }, // une graine tombe dans le trou suivant, s
  take_time:   { value: 0.1,  min: 0.03, max: 0.4, step: 0.01 }, // une graine prise vole au grenier, s
  pit_gap:     { value: 90,   min: 80,   max: 98,  step: 1 },    // distance entre deux trous, px
  pit_radius:  { value: 42,   min: 34,   max: 46,  step: 1 },    // rayon d'un trou, px
  seed_size:   { value: 9.5,   min: 5,    max: 11,  step: 0.5 },  // demi-longueur d'une graine, px
  end_delay:   { value: 1.2,  min: 0.2,  max: 4,   step: 0.1 },  // la dernière prise se voit avant la carte de fin, s
};
