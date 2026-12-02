// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les familles comprennent-elles le semis et la prise grâce à la partie d'essai, et prennent-elles plaisir à préparer une grande récolte ?
// Date: 2026-12-02
// The rules of l'Awalé (oware, abapa rules) and the computer's three levels. Twelve pits: 0-5 are
// the bottom player's row, left to right; 6-11 the top player's row, right to left, so sowing
// (pit + 1) turns counter-clockwise. A capture takes a pit of the other row brought to 2 or 3 by the
// last seed, and the pits before it that hold 2 or 3; a capture of every seed the other has is
// played but takes nothing. A player with no seeds must be fed.
(function () {
  'use strict';
  const SEEDS = 4, WIN = 25, LOOP_AFTER = 100, MAX_PLIES = 400;
  const side = p => (p === 0 ? [0, 1, 2, 3, 4, 5] : [6, 7, 8, 9, 10, 11]);
  const owner = i => (i < 6 ? 0 : 1);
  const newGame = () => ({ pits: new Array(12).fill(SEEDS), store: [0, 0], turn: 0, winner: -1, reason: '', quiet: 0, plies: 0 });
  const clone = g => ({ pits: g.pits.slice(), store: g.store.slice(), turn: g.turn, winner: g.winner, reason: g.reason, quiet: g.quiet, plies: g.plies });
  const sideSum = (g, p) => side(p).reduce((s, i) => s + g.pits[i], 0);
  // Sows pit i for the player to move, without ending the turn. Returns the trace the game animates:
  // path (the pit each seed lands in), caps ([pit, seeds] taken, last pit first) and slam (a grand
  // slam: it would have taken every seed, so it takes nothing).
  function sow(g, i) {
    const p = g.turn, o = 1 - p;
    let n = g.pits[i], pos = i; const path = [];
    g.pits[i] = 0;
    while (n > 0) { pos = (pos + 1) % 12; if (pos === i) continue; g.pits[pos]++; path.push(pos); n--; }
    const caps = [];
    for (let j = pos; owner(j) === o && (g.pits[j] === 2 || g.pits[j] === 3); j = (j + 11) % 12) caps.push([j, g.pits[j]]);
    const taken = caps.reduce((s, c) => s + c[1], 0);
    const slam = taken > 0 && taken === sideSum(g, o);
    if (!slam) for (const [j, k] of caps) { g.pits[j] = 0; g.store[p] += k; }
    return { from: i, path, caps: slam ? [] : caps, slam, taken: slam ? 0 : taken };
  }
  // The pits the player to move may sow: not empty, and feeding the other when the other has none.
  function legal(g) {
    const p = g.turn, o = 1 - p, own = side(p).filter(i => g.pits[i] > 0);
    if (sideSum(g, o) > 0) return own;
    return own.filter(i => { const t = clone(g); sow(t, i); return sideSum(t, o) > 0; });
  }
  // Each player keeps the seeds still on their own side.
  function share(g, reason) {
    for (const p of [0, 1]) for (const i of side(p)) { g.store[p] += g.pits[i]; g.pits[i] = 0; }
    g.reason = reason; g.winner = g.store[0] > g.store[1] ? 0 : g.store[1] > g.store[0] ? 1 : 2;
  }
  function endTurn(g, taken) {
    g.plies++; g.quiet = taken ? 0 : g.quiet + 1; g.turn = 1 - g.turn;
    if (g.store[0] >= WIN || g.store[1] >= WIN) { g.winner = g.store[0] >= WIN ? 0 : 1; g.reason = 'score'; }
    else if (g.store[0] === 24 && g.store[1] === 24) { g.winner = 2; g.reason = 'score'; }
    else if (!legal(g).length) share(g, 'starve');
    else if (g.quiet >= LOOP_AFTER || g.plies >= MAX_PLIES) share(g, 'loop');
  }
  // A whole turn: sow pit i, take, and pass the turn. Returns the trace.
  function play(g, i) { const tr = sow(g, i); endTurn(g, tr.taken > 0); return tr; }
  // ---- The computer's three levels ------------------------------------------------------------------
  const pick = (list, rnd) => list[Math.floor(rnd() * list.length)];
  const gain = (g, i) => { const t = clone(g); return sow(t, i).taken; };
  // Débutant: takes when it sees a capture, else plays at random.
  function moveBeginner(g, rnd) { const ms = legal(g), caps = ms.filter(i => gain(g, i) > 0); return pick(caps.length ? caps : ms, rnd); }
  // Malin: what it takes now, minus the most the other could take straight after.
  function moveClever(g, rnd) {
    let best = -Infinity, opts = [];
    for (const i of legal(g)) {
      const t = clone(g), tr = play(t, i);
      let s = tr.taken;
      if (t.winner === g.turn) s += 100; else if (t.winner === 1 - g.turn) s -= 100;
      else if (t.winner < 0) s -= Math.max(0, ...legal(t).map(j => gain(t, j)));
      s += rnd() * 0.5;
      if (s > best) { best = s; opts = [i]; } else if (s === best) opts.push(i);
    }
    return pick(opts, rnd);
  }
  // Expert: looks six half-turns ahead (alpha-beta) on the seeds each has taken.
  function evaluate(g, p) {
    if (g.winner === p) return 1000 + g.store[p]; if (g.winner === 1 - p) return -1000 - g.store[1 - p]; if (g.winner === 2) return 0;
    return 10 * (g.store[p] - g.store[1 - p]) + (sideSum(g, p) - sideSum(g, 1 - p)) * 0.5;
  }
  function search(g, depth, alpha, beta, p) {
    if (depth === 0 || g.winner >= 0) return evaluate(g, p);
    const ms = legal(g);
    if (g.turn === p) { let v = -Infinity; for (const i of ms) { const t = clone(g); play(t, i); v = Math.max(v, search(t, depth - 1, alpha, beta, p)); alpha = Math.max(alpha, v); if (alpha >= beta) break; } return v; }
    let v = Infinity; for (const i of ms) { const t = clone(g); play(t, i); v = Math.min(v, search(t, depth - 1, alpha, beta, p)); beta = Math.min(beta, v); if (alpha >= beta) break; } return v;
  }
  function moveExpert(g, rnd) {
    let best = -Infinity, opt = -1;
    for (const i of legal(g)) { const t = clone(g); play(t, i); const v = search(t, 5, -Infinity, Infinity, g.turn) + rnd() * 0.5; if (v > best) { best = v; opt = i; } }
    return opt;
  }
  const LEVELS = ['Débutant', 'Malin', 'Expert'];
  const MOVERS = [moveBeginner, moveClever, moveExpert];
  const api = { SEEDS, WIN, LOOP_AFTER, side, owner, newGame, clone, sideSum, sow, legal, play, gain, LEVELS, MOVERS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.AWALE = api;
})();
