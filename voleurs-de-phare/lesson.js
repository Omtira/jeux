// PROTOTYPE - NOT FOR PRODUCTION
// Question: Avancer ensemble d'ombre en ombre sous le faisceau du phare donne-t-il envie de préparer un plan à plusieurs ?
// Date: 2026-12-27
// La mission guidée : sept leçons courtes sur les quais, avec les vraies règles de sim.js.
// Aucun affichage ici. Les textes sont dans words.js (T.lesson), dans le même ordre.
(function (root) {
  const SIM = root.SIM, PLAN = root.PLAN, { dist } = SIM;
  // at : l'endroit montré · back : où l'on repart si le garde t'attrape
  const STEPS = [
    { k: 'walk', at: [8.5, 57.5], back: [8.5, 60.5] },
    { k: 'hide', at: [5.5, 55.5], back: [8.5, 58.5] },
    { k: 'pass', at: [8.5, 48.5], back: [5.5, 55.5] },
    { k: 'friend', at: [16.5, 47.5], back: [8.5, 48.5], thing: 7 },
    { k: 'lamp', at: [8.5, 44.5], back: [8.5, 48.5] },
    { k: 'gate', at: [9, 41.5], back: [8.5, 44.5], thing: 0 },
    { k: 'shade', at: [8.5, 36.5], back: [8.5, 42.5] },
  ];
  const CAST = [{ name: '', role: 'meche' }, { name: '', role: 'bosco' }];
  function create(players, tune) { // une partie normale, avec un seul garde et un ami déjà en cage
    const G = SIM.create({ seed: 1, players, tune, lesson: true }), q = G.S.players[1], c = SIM.THINGS[7];
    G.S.back = STEPS[0].back; q.caged = 0; q.x = c.x; q.y = c.y; q.safe = 1e6; // l'ami ne se fait jamais reprendre
    return { G, i: 0, held: 0, follow: 0, end: 0 };
  }
  function passing(S, p, tune) { // le faisceau balaie-t-il l'endroit où il se tient ?
    const d = Math.abs(SIM.turn(SIM.beamAt(S.t, tune), Math.atan2(p.y - PLAN.tower[1], p.x - PLAN.tower[0])));
    return Math.min(d, Math.PI - d) < SIM.rad(tune.beam_angle);
  }
  function done(L, tune) {
    const S = L.G.S, p = S.players[0], s = STEPS[L.i], keep = on => { if (on) L.held += SIM.STEP; };
    if (s.k === 'walk' || s.k === 'pass') return dist(p.x, p.y, s.at[0], s.at[1]) < 0.9;
    if (s.k === 'hide') { keep(p.hidden && S.guards.some(g => g.st === 'ronde' && dist(g.x, g.y, p.x, p.y) < 3.5)); return L.held > tune.lesson_hide; }
    if (s.k === 'friend') return S.players[1].caged < 0;
    if (s.k === 'lamp') return S.lamps.some(v => v > 0) || S.open[0] === 1;
    if (s.k === 'gate') return S.open[0] === 1;
    keep(p.y < 39.5 && passing(S, p, tune) && SIM.sheltered(p.x, p.y, tune.shadow)); return L.held > tune.lesson_shade;
  }
  function step(L, tune) { // après chaque pas de jeu ; renvoie la leçon réussie, ou rien
    const S = L.G.S, p = S.players[0], q = S.players[1];
    if (q.caged < 0 && (L.follow -= SIM.STEP) <= 0) { L.follow = 0.4; if (dist(p.x, p.y, q.x, q.y) > 1.8) L.G.order(1, { k: 'go', x: p.x, y: p.y }); else if (q.path.length) L.G.order(1, { k: 'stop' }); }
    if (L.i >= STEPS.length) { L.end += SIM.STEP; return ''; }
    if (!done(L, tune)) return '';
    const k = STEPS[L.i].k; L.i++; L.held = 0; const n = STEPS[L.i]; if (n) { S.back = n.back; if (n.k === 'lamp') p.cool = 0; } return k;
  }
  root.LESSON = { STEPS, CAST, create, step };
})(typeof window === 'undefined' ? globalThis : window);
