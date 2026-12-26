// PROTOTYPE - NOT FOR PRODUCTION
// Réglages de la scène d'essai : valeur, min, max, pas.
window.CONFIG = {
  seed: 7,
  exposure: { value: 1.1, min: 0.3, max: 3, step: 0.05 },
  moon: { value: 0.55, min: 0, max: 4, step: 0.05 },
  sky: { value: 0.15, min: 0, max: 3, step: 0.01 },
  sky_seen: { value: 0.045, min: 0, max: 1, step: 0.005 },
  beam_power: { value: 2700, min: 0, max: 20000, step: 100 },
  beam_period: { value: 15, min: 5, max: 40, step: 1 },
  lamp_power: { value: 150, min: 0, max: 600, step: 5 },
  lantern_power: { value: 90, min: 0, max: 400, step: 5 },
  bloom: { value: 0.28, min: 0, max: 1.5, step: 0.05 },
  wet: { value: 0.85, min: 0, max: 1, step: 0.05 },
  fog: { value: 0.016, min: 0, max: 0.08, step: 0.002 },
  walk: { value: 1.4, min: 0.6, max: 2, step: 0.05 },
  run: { value: 2.9, min: 2, max: 4, step: 0.05 },
  sneak: { value: 0.82, min: 0.4, max: 1.2, step: 0.02 },
  cam_far: { value: 6.4, min: 3, max: 12, step: 0.1 },
  cam_pitch: { value: 0.42, min: 0.2, max: 1.2, step: 0.02 },
};
