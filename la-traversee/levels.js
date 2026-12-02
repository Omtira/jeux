// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les joueurs de tout âge trouvent-ils la solution du loup, de la chèvre et du chou, et ont-ils envie d'enchaîner les variantes ?
// Date: 2026-12-02
// The levels and their rules, and the solver that proves each one and gives hints.
// A state is who stands on which bank (0 = départ, 1 = arrivée) and where the boat is.
// A bank is unsafe when two who eat each other stand there with no guardian, or when the
// predators of an "outnumber" rule are more than their prey (with at least one prey there).
(function () {
  'use strict';
  // Who is who: kind (drawing), name (French), article for sentences.
  const KINDS = {
    passeur: 'le passeur', loup: 'le loup', chevre: 'la chèvre', chou: 'le chou', renard: 'le renard', poule: 'la poule',
    grain: 'le grain', chien: 'le chien', chat: 'le chat', souris: 'la souris', fromage: 'le fromage', mouton: 'le mouton', loupm: 'le loup', berger: 'la bergère',
  };
  const P = (id, kind) => ({ id, kind });
  // eats: [eater, eaten, verb]; guards: who keeps the peace on a bank; rowers: who can take the oars.
  const ALL = ids => ids;
  const LEVELS = [
    // ---- Chapitre 1 : La rivière
    { name: 'La chèvre et le chou', chapter: 0, cap: 2, people: [P('p', 'passeur'), P('c', 'chevre'), P('x', 'chou')], rowers: ['p'], guards: ['p'], eats: [['c', 'x', 'mange']] },
    { name: 'Le loup, la chèvre et le chou', chapter: 0, cap: 2, people: [P('p', 'passeur'), P('l', 'loup'), P('c', 'chevre'), P('x', 'chou')], rowers: ['p'], guards: ['p'], eats: [['l', 'c', 'mange'], ['c', 'x', 'mange']] },
    { name: 'Deux chèvres et un chou', chapter: 0, cap: 2, people: [P('p', 'passeur'), P('c', 'chevre'), P('d', 'chevre'), P('x', 'chou')], rowers: ['p'], guards: ['p'], eats: [['c', 'x', 'mange'], ['d', 'x', 'mange']] },
    { name: 'La chèvre sait ramer', chapter: 0, cap: 2, people: [P('p', 'passeur'), P('l', 'loup'), P('c', 'chevre'), P('x', 'chou')], rowers: ['p', 'c'], guards: ['p'], eats: [['l', 'c', 'mange'], ['c', 'x', 'mange']] },
    // ---- Chapitre 2 : La ferme
    { name: 'Le chien, le chat et la souris', chapter: 1, cap: 3, people: [P('p', 'passeur'), P('h', 'chien'), P('t', 'chat'), P('s', 'souris'), P('f', 'fromage')], rowers: ['p'], guards: ['p'], eats: [['h', 't', 'chasse'], ['t', 's', 'mange'], ['s', 'f', 'grignote']] },
    { name: 'Deux histoires', chapter: 1, cap: 3, people: [P('p', 'passeur'), P('l', 'loup'), P('c', 'chevre'), P('x', 'chou'), P('r', 'renard'), P('o', 'poule')], rowers: ['p'], guards: ['p'], eats: [['l', 'c', 'mange'], ['c', 'x', 'mange'], ['r', 'o', 'mange']] },
    { name: 'Le renard et le chat', chapter: 1, cap: 3, people: [P('p', 'passeur'), P('r', 'renard'), P('o', 'poule'), P('g', 'grain'), P('t', 'chat'), P('s', 'souris')], rowers: ['p'], guards: ['p'], eats: [['r', 'o', 'mange'], ['o', 'g', 'picore'], ['t', 's', 'mange'], ['r', 't', 'chasse']] },
    { name: 'La grande ferme', chapter: 1, cap: 3, people: [P('p', 'passeur'), P('l', 'loup'), P('c', 'chevre'), P('x', 'chou'), P('r', 'renard'), P('o', 'poule'), P('g', 'grain')], rowers: ['p'], guards: ['p'], eats: [['l', 'c', 'mange'], ['c', 'x', 'mange'], ['r', 'o', 'mange'], ['o', 'g', 'picore']] },
    // ---- Chapitre 3 : Les rameurs
    { name: 'Deux moutons, deux loups', chapter: 2, cap: 2, people: [P('m1', 'mouton'), P('m2', 'mouton'), P('w1', 'loupm'), P('w2', 'loupm')], rowers: ALL(['m1', 'm2', 'w1', 'w2']), guards: [], eats: [], outnumber: ['loupm', 'mouton'] },
    { name: 'Le chien rameur', chapter: 2, cap: 2, people: [P('p', 'passeur'), P('h', 'chien'), P('t', 'chat'), P('s', 'souris'), P('f', 'fromage')], rowers: ['p', 'h'], guards: ['p'], eats: [['h', 't', 'chasse'], ['t', 's', 'mange'], ['s', 'f', 'grignote']] },
    { name: 'Trois moutons, trois loups', chapter: 2, cap: 2, people: [P('m1', 'mouton'), P('m2', 'mouton'), P('m3', 'mouton'), P('w1', 'loupm'), P('w2', 'loupm'), P('w3', 'loupm')], rowers: ALL(['m1', 'm2', 'm3', 'w1', 'w2', 'w3']), guards: [], eats: [], outnumber: ['loupm', 'mouton'] },
    { name: 'Un seul loup sait ramer', chapter: 2, cap: 2, people: [P('m1', 'mouton'), P('m2', 'mouton'), P('m3', 'mouton'), P('w1', 'loupm'), P('w2', 'loupm'), P('w3', 'loupm')], rowers: ['m1', 'm2', 'm3', 'w1'], guards: [], eats: [], outnumber: ['loupm', 'mouton'] },
  ];
  const CHAPTERS = ['La rivière', 'La ferme', 'Les rameurs'];
  // ---- Rules ------------------------------------------------------------------------------------------
  function bankSafe(L, ids) { // ids: the ids on one bank; returns null or the danger [eater, eaten]
    const here = new Set(ids);
    if (!L.guards.some(g => here.has(g))) for (const [a, b] of L.eats) if (here.has(a) && here.has(b)) return [a, b];
    if (L.outnumber) {
      const kindOf = id => L.people.find(p => p.id === id).kind;
      const pred = ids.filter(i => kindOf(i) === L.outnumber[0]), prey = ids.filter(i => kindOf(i) === L.outnumber[1]);
      if (prey.length && pred.length > prey.length) return [pred[0], prey[0]];
    }
    return null;
  }
  // A crossing: who (a list of ids on the boat's bank) goes over. Returns { ok, why, danger, next }.
  function cross(L, st, who) {
    if (!who.length) return { ok: false, why: 'empty' };
    if (who.length > L.cap) return { ok: false, why: 'full' };
    if (!who.some(id => L.rowers.includes(id))) return { ok: false, why: 'rower' };
    const side = st.boat, next = { boat: 1 - side, at: Object.assign({}, st.at) };
    for (const id of who) { if (st.at[id] !== side) return { ok: false, why: 'bank' }; next.at[id] = 1 - side; }
    for (const b of [side, 1 - side]) {
      const ids = L.people.map(p => p.id).filter(id => next.at[id] === b), d = bankSafe(L, ids);
      if (d) return { ok: false, why: 'eat', danger: d, bank: b };
    }
    return { ok: true, next };
  }
  const start = L => ({ boat: 0, at: Object.fromEntries(L.people.map(p => [p.id, 0])) });
  const done = (L, st) => L.people.every(p => st.at[p.id] === 1);
  const key = (L, st) => st.boat + ':' + L.people.map(p => st.at[p.id]).join('');
  function subsets(ids, max) {
    const out = [];
    (function go(i, cur) { if (cur.length) out.push(cur.slice()); if (cur.length === max) return; for (let j = i; j < ids.length; j++) { cur.push(ids[j]); go(j + 1, cur); cur.pop(); } })(0, []);
    return out;
  }
  // Breadth-first search from a state: the shortest list of crossings to the far bank, or null.
  function solve(L, from) {
    const s0 = from || start(L), seen = new Map([[key(L, s0), null]]), q = [s0];
    let goal = done(L, s0) ? s0 : null;
    while (q.length && !goal) {
      const st = q.shift();
      const here = L.people.map(p => p.id).filter(id => st.at[id] === st.boat);
      for (const who of subsets(here, L.cap)) {
        const r = cross(L, st, who);
        if (!r.ok) continue;
        const k = key(L, r.next);
        if (seen.has(k)) continue;
        seen.set(k, { prev: st, who });
        if (done(L, r.next)) { goal = r.next; break; }
        q.push(r.next);
      }
    }
    if (!goal) return null;
    const path = [];
    for (let st = goal, e = seen.get(key(L, st)); e; st = e.prev, e = seen.get(key(L, st))) path.unshift(e.who);
    return { path, states: seen.size };
  }

  const api = { KINDS, LEVELS, CHAPTERS, bankSafe, cross, start, done, solve, key };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.TRAVERSEE = api;
})();
