// PROTOTYPE - NOT FOR PRODUCTION
// Question: Avancer ensemble d'ombre en ombre sous le faisceau du phare donne-t-il envie de préparer un plan à plusieurs ?
// Date: 2026-12-25
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
(typeof window === 'undefined' ? globalThis : window).CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  walk:         { value: 2.7,  min: 1,   max: 6,   step: 0.1 },  // marche, cases/s
  run:          { value: 4.3,  min: 2,   max: 8,   step: 0.1 },  // course, cases/s
  carry:        { value: 0.8,  min: 0.4, max: 1,   step: 0.05 }, // vitesse avec la lentille
  steer_hold:   { value: 0.6,  min: 0.3, max: 2,   step: 0.1 },  // flèches : sans nouvelle du téléphone, il s'arrête après, s
  lesson_hide:  { value: 1.2,  min: 0.2, max: 5,   step: 0.1 },  // mission guidée : rester caché quand le garde passe, s
  lesson_shade: { value: 0.3,  min: 0.1, max: 2,   step: 0.1 },  // et à l'ombre quand le faisceau passe, s
  stick_dead:   { value: 0.25, min: 0.05, max: 0.6, step: 0.05 }, // joystick : on ne marche pas tant qu'il est poussé moins que ça
  stick_snap:   { value: 9,    min: 0,   max: 20,  step: 1 },    // joystick : à moins de tant de degrés, on va tout droit
  run_noise:    { value: 3.6,  min: 0,   max: 10,  step: 0.2 },  // un garde entend courir à cette distance

  guard_walk:   { value: 1.6,  min: 0.5, max: 4,   step: 0.1 },
  guard_chase:  { value: 3.1,  min: 1,   max: 7,   step: 0.1 },
  dog_walk:     { value: 1.9,  min: 0.5, max: 4,   step: 0.1 },
  dog_chase:    { value: 3.4,  min: 1,   max: 7,   step: 0.1 },
  guard_wait:   { value: 1.8,  min: 0,   max: 6,   step: 0.2 },  // arrêt au bout de la ronde, s
  guard_see:    { value: 4.6,  min: 1,   max: 12,  step: 0.2 },  // portée du regard, cases
  guard_angle:  { value: 33,   min: 5,   max: 90,  step: 1 },    // demi-ouverture, degrés
  watch_see:    { value: 6.6,  min: 1,   max: 14,  step: 0.2 },  // la vigie
  watch_angle:  { value: 15,   min: 4,   max: 90,  step: 1 },
  watch_sweep:  { value: 58,   min: 0,   max: 180, step: 2 },    // son regard tourne de chaque côté, degrés
  watch_period: { value: 9,    min: 2,   max: 30,  step: 0.5 },
  dog_smell:    { value: 2.1,  min: 0.5, max: 6,   step: 0.1 },
  notice_near:  { value: 0.6,  min: 0.05, max: 3,  step: 0.05 }, // temps pour être reconnu de près, s
  notice_far:   { value: 2.2,  min: 0.1, max: 6,   step: 0.1 },  // et au bout du regard, s
  lit_factor:   { value: 1.7,  min: 1,   max: 4,   step: 0.1 },  // reconnu plus vite sous une lampe
  lose_time:    { value: 1.4,  min: 0.2, max: 6,   step: 0.1 },  // sans te voir, le garde abandonne la poursuite, s
  look_time:    { value: 2.8,  min: 0.5, max: 10,  step: 0.1 },  // il cherche sur place, s
  alert_factor: { value: 1.2,  min: 1,   max: 2,   step: 0.05 }, // gardes plus rapides après le vol

  beam_period:  { value: 17,   min: 5,   max: 60,  step: 1 },    // un tour de phare, s (deux faisceaux opposés)
  beam_angle:   { value: 8,    min: 2,   max: 30,  step: 1 },    // demi-ouverture, degrés
  beam_reach:   { value: 38,   min: 10,  max: 60,  step: 1 },    // cases
  beam_time:    { value: 0.6,  min: 0.05, max: 2,  step: 0.05 }, // temps dans la lumière avant d'être repéré, s
  shadow:       { value: 2.4,  min: 0.5, max: 8,   step: 0.1 },  // longueur de l'ombre d'un mur, cases
  lamp_reach:   { value: 2.6,  min: 0.5, max: 6,   step: 0.1 },

  pick_time:    { value: 6,    min: 1,   max: 20,  step: 0.5 },  // crocheter une serrure, s
  pick_skill:   { value: 3,    min: 1,   max: 6,   step: 0.5 },  // Mèche va tant de fois plus vite
  door_time:    { value: 1.5,  min: 0.2, max: 10,  step: 0.1 },  // la porte aux deux clés, s
  wheel_time:   { value: 3,    min: 0.5, max: 10,  step: 0.5 },  // les deux roues ensemble, s
  wheel_solo:   { value: 22,   min: 0,   max: 60,  step: 1 },    // seul : la roue reste tournée, s
  lens_time:    { value: 3,    min: 0.5, max: 10,  step: 0.5 },
  free_time:    { value: 3,    min: 0.5, max: 10,  step: 0.5 },
  free_grace:   { value: 3,    min: 0,   max: 10,  step: 0.5 },  // répit d'un ami qu'on vient de délivrer, s

  lamp_out:     { value: 25,   min: 5,   max: 90,  step: 1 },    // Mèche éteint une lampe, s
  stun_time:    { value: 22,   min: 3,   max: 90,  step: 1 },    // Bosco assomme, s
  whistle:      { value: 6.5,  min: 1,   max: 14,  step: 0.5 },  // le bruit de Zéphyr s'entend à, cases
  whistle_far:  { value: 7,    min: 2,   max: 14,  step: 0.5 },  // il le lance jusqu'à, cases
  disguise:     { value: 9,    min: 2,   max: 40,  step: 1 },    // Perle déguisée, s
  cool_meche:   { value: 8,    min: 1,   max: 60,  step: 1 },    // temps avant de réutiliser un talent, s
  cool_bosco:   { value: 12,   min: 1,   max: 60,  step: 1 },
  cool_zephyr:  { value: 10,   min: 1,   max: 60,  step: 1 },
  cool_perle:   { value: 20,   min: 1,   max: 60,  step: 1 },

  chances:      { value: 4,    min: 1,   max: 9,   step: 1 },
  chances_solo: { value: 5,    min: 1,   max: 9,   step: 1 },    // à l'entraînement, seul
  dawn:         { value: 720,  min: 120, max: 1800, step: 30 },  // l'aube, s

  send_rate:    { value: 20,   min: 4,   max: 30,  step: 1 },    // états envoyés par seconde aux téléphones
  delay:        { value: 0.1,  min: 0.04, max: 0.6, step: 0.02 }, // retard d'affichage qui absorbe les à-coups, s

  fix_soft:     { value: 0.25, min: 0.02, max: 1,   step: 0.01 }, // chez un ami : part de l'écart avec l'hôte corrigée à chaque état
  fix_snap:     { value: 1.2,  min: 0.5, max: 4,   step: 0.1 },  // au-delà de cet écart, en cases, il se replace d'un coup

  cam_tilt:     { value: 52,   min: 35,  max: 85,  step: 1 },    // inclinaison de la caméra, degrés (90 : droit au-dessus)
  cam_tall:     { value: 10,   min: 6,   max: 20,  step: 0.5 },  // cases visibles en largeur, téléphone tenu droit
  cam_wide:     { value: 20,   min: 10,  max: 34,  step: 0.5 },  // la même chose, écran large

  exposure:     { value: 1.1,  min: 0.3, max: 3,   step: 0.05 }, // clarté générale de l'image
  moon:         { value: 1.1,  min: 0,   max: 5,   step: 0.05 },
  sky:          { value: 0.3,  min: 0,   max: 3,   step: 0.02 },  // lumière qui vient du ciel
  sky_seen:     { value: 0.05, min: 0,   max: 1,   step: 0.005 }, // le ciel lui-même
  beam_light:   { value: 5,    min: 0,   max: 30,  step: 0.5 },
  lamp_light:   { value: 4.5,    min: 0,   max: 30,  step: 0.5 },
  lantern_light: { value: 7,   min: 0,   max: 30,  step: 0.5 },   // la lumière des gardes : c'est leur regard
  bloom:        { value: 0.28, min: 0,   max: 1.5, step: 0.02 },
  wet:          { value: 0.8,  min: 0,   max: 1,   step: 0.05 },  // pavés mouillés
};
