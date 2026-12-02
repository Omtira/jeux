// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les familles comprennent-elles les trois phases (poser, déplacer, sauter) grâce à la partie d'essai, et prennent-elles plaisir à fabriquer des moulins ?
// Date: 2026-12-02
// The rules of le Moulin (nine men's morris) and the computer's three levels. 24 points on three
// nested squares; a turn places, moves or (with 3 stones) jumps one stone; a mill (3 in a line)
// removes one of the other player's stones, not one in a mill unless all of them are.
(function () {
  'use strict';
  // the points on a 7 by 7 grid, numbered left to right, top to bottom
  const POINTS = [[0, 0], [3, 0], [6, 0], [1, 1], [3, 1], [5, 1], [2, 2], [3, 2], [4, 2], [0, 3], [1, 3], [2, 3], [4, 3], [5, 3], [6, 3], [2, 4], [3, 4], [4, 4], [1, 5], [3, 5], [5, 5], [0, 6], [3, 6], [6, 6]];
  const MILLS = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [9, 10, 11], [12, 13, 14], [15, 16, 17], [18, 19, 20], [21, 22, 23],
    [0, 9, 21], [3, 10, 18], [6, 11, 15], [1, 4, 7], [16, 19, 22], [8, 12, 17], [5, 13, 20], [2, 14, 23]];
  const EDGES = [[0, 1], [1, 2], [0, 9], [9, 21], [21, 22], [22, 23], [2, 14], [14, 23], [3, 4], [4, 5], [3, 10], [10, 18], [18, 19], [19, 20], [5, 13], [13, 20],
    [6, 7], [7, 8], [6, 11], [11, 15], [15, 16], [16, 17], [8, 12], [12, 17], [1, 4], [4, 7], [9, 10], [10, 11], [12, 13], [13, 14], [16, 19], [19, 22]];
  const ADJ = POINTS.map((_, i) => EDGES.filter(e => e.includes(i)).map(e => e[0] === i ? e[1] : e[0]));
  const MILLS_OF = POINTS.map((_, i) => MILLS.filter(m => m.includes(i)));
  const DRAW_AFTER = 50; // moves in a row without a capture, once all stones are placed
  const newGame = () => ({ board: new Array(24).fill(-1), hand: [9, 9], count: [0, 0], turn: 0, pending: false, winner: -1, quiet: 0, plies: 0 });
  const clone = g => ({ board: g.board.slice(), hand: g.hand.slice(), count: g.count.slice(), turn: g.turn, pending: g.pending, winner: g.winner, quiet: g.quiet, plies: g.plies });
  const phase = (g, p = g.turn) => g.hand[p] > 0 ? 'pose' : g.count[p] === 3 ? 'saute' : 'deplace';
  const inMill = (g, i) => { const p = g.board[i]; return p >= 0 && MILLS_OF[i].some(m => m.every(j => g.board[j] === p)); };
  // the stones the player to move may take after a mill
  function removable(g) {
    const o = 1 - g.turn, theirs = g.board.map((v, i) => v === o ? i : -1).filter(i => i >= 0), free = theirs.filter(i => !inMill(g, i));
    return free.length ? free : theirs;
  }
  // the steps the player to move may take: [from, to], from = -1 when placing
  function steps(g, p = g.turn) {
    const out = [], ph = phase(g, p), empty = g.board.map((v, i) => v < 0 ? i : -1).filter(i => i >= 0);
    if (ph === 'pose') for (const t of empty) out.push([-1, t]);
    else for (let f = 0; f < 24; f++) if (g.board[f] === p) for (const t of (ph === 'saute' ? empty : ADJ[f].filter(j => g.board[j] < 0))) out.push([f, t]);
    return out;
  }
  // First half of a turn: place or move. Returns true when it made a mill (then remove() must follow).
  function step(g, from, to) {
    const p = g.turn;
    if (from < 0) { g.hand[p]--; g.count[p]++; } else g.board[from] = -1;
    g.board[to] = p; g.plies++;
    const mill = MILLS_OF[to].some(m => m.every(j => g.board[j] === p));
    if (mill) { g.pending = true; return true; }
    endTurn(g, false); return false;
  }
  function remove(g, i) { g.board[i] = -1; g.count[1 - g.turn]--; g.pending = false; endTurn(g, true); }
  function endTurn(g, captured) {
    const p = g.turn, o = 1 - p;
    g.quiet = captured || g.hand[0] + g.hand[1] > 0 ? 0 : g.quiet + 1;
    g.turn = o;
    if (g.hand[o] === 0 && g.count[o] < 3) g.winner = p;          // down to two stones
    else if (!steps(g, o).length) g.winner = p;                    // no move left
    else if (g.quiet >= DRAW_AFTER || g.plies > 600) g.winner = 2; // a draw
  }
  // A whole turn as one move, for the computer: {from, to, take}
  function moves(g) {
    const out = [];
    for (const [f, t] of steps(g)) {
      const h = clone(g);
      if (step(h, f, t)) for (const r of removable(h)) out.push({ from: f, to: t, take: r });
      else out.push({ from: f, to: t, take: -1 });
    }
    return out;
  }
  function apply(g, m) { if (step(g, m.from, m.to)) remove(g, m.take); }
  // ---- The computer's three levels ------------------------------------------------------------------
  const pick = (list, rnd) => list[Math.floor(rnd() * list.length)];
  const twoOf = (g, p, m, spot) => m.includes(spot) && m.filter(j => j !== spot).every(j => g.board[j] === p);
  // Débutant: makes a mill when it sees one, else plays at random.
  function moveBeginner(g, rnd) { const ms = moves(g), mills = ms.filter(m => m.take >= 0); return pick(mills.length ? mills : ms, rnd); }
  // Malin: makes mills, blocks the other's, and takes stones that were about to make one.
  function moveClever(g, rnd) {
    const ms = moves(g), p = g.turn, o = 1 - p; let best = -Infinity, opts = [];
    for (const m of ms) {
      let s = 0;
      if (m.take >= 0) { s += 20; if (MILLS.some(l => l.includes(m.take) && l.filter(j => g.board[j] === o).length === 2 && l.some(j => g.board[j] < 0))) s += 4; }
      if (MILLS_OF[m.to].some(l => twoOf(g, o, l, m.to))) s += 12;            // blocks their mill
      if (m.from >= 0 && MILLS_OF[m.from].some(l => l.every(j => j === m.from || g.board[j] === o))) s -= 10; // would open their way
      if (MILLS_OF[m.to].some(l => l.filter(j => j !== m.to && g.board[j] === p).length === 1 && l.every(j => j === m.to || g.board[j] !== o))) s += 2; // builds towards one
      s += rnd() * 0.5;
      if (s > best) { best = s; opts = [m]; } else if (s === best) opts.push(m);
    }
    return pick(opts, rnd);
  }
  // Expert: looks three turns ahead (alpha-beta) with an evaluation of stones, mills and mobility.
  function evaluate(g, p) {
    if (g.winner === p) return 10000; if (g.winner === 1 - p) return -10000; if (g.winner === 2) return 0;
    const o = 1 - p; let s = 60 * ((g.count[p] + g.hand[p]) - (g.count[o] + g.hand[o]));
    for (const l of MILLS) { const a = l.filter(j => g.board[j] === p).length, b = l.filter(j => g.board[j] === o).length; if (!b) s += [0, 1, 6, 14][a]; if (!a) s -= [0, 1, 6, 14][b]; }
    if (g.hand[p] === 0 && g.hand[o] === 0) s += 2 * (steps(g, p).length - steps(g, o).length);
    return s;
  }
  function search(g, depth, alpha, beta, p) {
    if (depth === 0 || g.winner >= 0) return evaluate(g, p);
    const ms = moves(g);
    if (g.turn === p) { let v = -Infinity; for (const m of ms) { const t = clone(g); apply(t, m); v = Math.max(v, search(t, depth - 1, alpha, beta, p)); alpha = Math.max(alpha, v); if (alpha >= beta) break; } return v; }
    let v = Infinity; for (const m of ms) { const t = clone(g); apply(t, m); v = Math.min(v, search(t, depth - 1, alpha, beta, p)); beta = Math.min(beta, v); if (alpha >= beta) break; } return v;
  }
  function moveExpert(g, rnd) {
    const ms = moves(g), p = g.turn; let best = -Infinity, opts = [];
    for (const m of ms) { const t = clone(g); apply(t, m); const v = search(t, 2, -Infinity, Infinity, p) + rnd() * 0.5; if (v > best) { best = v; opts = [m]; } }
    return opts[0];
  }
  const LEVELS = ['Débutant', 'Malin', 'Expert'];
  const MOVERS = [moveBeginner, moveClever, moveExpert];
  const api = { POINTS, MILLS, EDGES, ADJ, newGame, clone, phase, inMill, removable, steps, step, remove, moves, apply, LEVELS, MOVERS, DRAW_AFTER };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.MOULIN = api;
})();
