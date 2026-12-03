// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à des duels courts où un coin pris au bon moment retourne la partie ?
// Date: 2026-12-03
// The rules of le Reversi and the computer's three levels. The board is 64 squares, i = row * 8 +
// col, each 0 (empty), 1 (brass) or 2 (ivory). A game: board, turn (1 or 2), passed (the player to
// move had to pass last turn), over, history (every move: {p, i, flips} or {p, pass: true}).
(function () {
  'use strict';
  const DIRS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  const other = p => 3 - p;
  function newGame() {
    const b = new Array(64).fill(0);
    b[27] = 2; b[36] = 2; b[28] = 1; b[35] = 1; // the cross: ivory d4 e5, brass e4 d5
    return { board: b, turn: 1, over: false, history: [] };
  }
  const clone = g => ({ board: g.board.slice(), turn: g.turn, over: g.over, history: g.history.slice() });
  // The squares square i flips for player p (empty when the move is not allowed).
  function flipsOf(b, i, p) {
    if (b[i]) return [];
    const r0 = i >> 3, c0 = i & 7, o = other(p), out = [];
    for (const [dr, dc] of DIRS) {
      let r = r0 + dr, c = c0 + dc; const line = [];
      while (r >= 0 && r < 8 && c >= 0 && c < 8 && b[r * 8 + c] === o) { line.push(r * 8 + c); r += dr; c += dc; }
      if (line.length && r >= 0 && r < 8 && c >= 0 && c < 8 && b[r * 8 + c] === p) out.push(...line);
    }
    return out;
  }
  // The flips grouped by direction, in order from the square outwards (for the cascade on screen).
  function linesOf(b, i, p) {
    const r0 = i >> 3, c0 = i & 7, o = other(p), out = [];
    for (const [dr, dc] of DIRS) {
      let r = r0 + dr, c = c0 + dc; const line = [];
      while (r >= 0 && r < 8 && c >= 0 && c < 8 && b[r * 8 + c] === o) { line.push(r * 8 + c); r += dr; c += dc; }
      if (line.length && r >= 0 && r < 8 && c >= 0 && c < 8 && b[r * 8 + c] === p) out.push(line);
    }
    return out;
  }
  function movesOf(b, p) { const m = []; for (let i = 0; i < 64; i++) if (!b[i] && flipsOf(b, i, p).length) m.push(i); return m; }
  const count = (b, p) => b.reduce((n, v) => n + (v === p), 0);
  // Plays square i for the player to move; then the turn passes, or is passed automatically
  // (recorded) when the other cannot move, and the game ends when neither can.
  function play(g, i) {
    const f = flipsOf(g.board, i, g.turn);
    if (!f.length) throw new Error('move not allowed: ' + i);
    g.board[i] = g.turn; for (const k of f) g.board[k] = g.turn;
    g.history.push({ p: g.turn, i, flips: f });
    advance(g);
    return f;
  }
  function advance(g) {
    const o = other(g.turn);
    if (movesOf(g.board, o).length) { g.turn = o; return; }
    if (movesOf(g.board, g.turn).length) { g.history.push({ p: o, pass: true }); return; } // the other passes
    g.over = true;
  }
  function winner(g) { const a = count(g.board, 1), b = count(g.board, 2); return a > b ? 1 : b > a ? 2 : 0; }

  // ---- The computer ----------------------------------------------------------------------------
  // Square weights: corners are gold, the squares beside an empty corner give it away.
  const W = [
    120, -25, 20, 8, 8, 20, -25, 120,
    -25, -45, -4, -4, -4, -4, -45, -25,
    20, -4, 6, 2, 2, 6, -4, 20,
    8, -4, 2, 1, 1, 2, -4, 8,
    8, -4, 2, 1, 1, 2, -4, 8,
    20, -4, 6, 2, 2, 6, -4, 20,
    -25, -45, -4, -4, -4, -4, -45, -25,
    120, -25, 20, 8, 8, 20, -25, 120];
  const CORNERS = [[0, 1, 8, 9], [7, 6, 15, 14], [56, 57, 48, 49], [63, 62, 55, 54]];
  function weightAt(b, i) { // once a corner is taken, its neighbours stop being dangerous
    for (const [c, ...n] of CORNERS) if (n.includes(i) && b[c]) return 6;
    return W[i];
  }
  // Pieces that can never flip again: grown from the owned corners along the edges and inwards.
  function stable(b, p) {
    const st = new Array(64).fill(false); let grew = true;
    const full = (i, dr, dc) => { let r = (i >> 3) + dr, c = (i & 7) + dc; while (r >= 0 && r < 8 && c >= 0 && c < 8) { if (!b[r * 8 + c]) return false; r += dr; c += dc; } return true; };
    while (grew) {
      grew = false;
      for (let i = 0; i < 64; i++) {
        if (st[i] || b[i] !== p) continue;
        let ok = true;
        for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
          const ends = [[dr, dc], [-dr, -dc]].map(([a, d]) => { const r = (i >> 3) + a, c = (i & 7) + d; return r < 0 || r > 7 || c < 0 || c > 7 || (b[r * 8 + c] === p && st[r * 8 + c]); });
          if (!(ends[0] || ends[1] || full(i, dr, dc) && full(i, -dr, -dc))) { ok = false; break; }
        }
        if (ok) { st[i] = true; grew = true; }
      }
    }
    return st.reduce((n, v) => n + v, 0);
  }
  // Malin's view: square weights. Expert's: weights, mobility, stable pieces, and the count near the end.
  function evalMalin(b, p) { let s = 0; for (let i = 0; i < 64; i++) if (b[i]) s += (b[i] === p ? 1 : -1) * weightAt(b, i); return s; }
  function evalExpert(b, p) {
    const o = other(p), mp = movesOf(b, p).length, mo = movesOf(b, o).length, empty = 64 - count(b, 1) - count(b, 2);
    let s = evalMalin(b, p);
    s += 8 * (mp - mo);
    s += 25 * (stable(b, p) - stable(b, o));
    if (empty < 14) s += 3 * (count(b, p) - count(b, o));
    return s;
  }
  // Negamax alpha-beta to depth d, scored for p, the player to move. A pass costs no depth; a
  // finished game is scored by its count, far above any evaluation.
  function searchP(b, p, d, alpha, beta, ev, budget) {
    const moves = movesOf(b, p);
    if (!moves.length) {
      if (!movesOf(b, other(p)).length) return (count(b, p) - count(b, other(p))) * 10000;
      return -searchP(b, other(p), d, -beta, -alpha, ev, budget);
    }
    if (d === 0 || budget.n-- <= 0) return ev(b, p);
    moves.sort((x, y) => W[y] - W[x]);
    let best = -Infinity;
    for (const m of moves) {
      const nb = b.slice(), f = flipsOf(b, m, p); nb[m] = p; for (const k of f) nb[k] = p;
      const v = -searchP(nb, other(p), d - 1, -beta, -alpha, ev, budget);
      if (v > best) best = v; if (v > alpha) alpha = v; if (alpha >= beta) break;
    }
    return best;
  }
  function bestMove(g, d, ev, rnd, budgetN) {
    const b = g.board, p = g.turn, moves = movesOf(b, p);
    let best = moves[0], bv = -Infinity;
    const budget = { n: budgetN };
    for (const m of moves) {
      const nb = b.slice(), f = flipsOf(b, m, p); nb[m] = p; for (const k of f) nb[k] = p;
      const v = -searchP(nb, other(p), d - 1, -Infinity, Infinity, ev, budget) + rnd() * 0.5;
      if (v > bv) { bv = v; best = m; }
    }
    return best;
  }
  const EXPERT_DEPTH = 5, EXPERT_ENDGAME = 10, BUDGET = 400000;
  // Débutant: a move at random, the ones that flip more twice as likely.
  function moveBeginner(g, rnd) {
    const ms = movesOf(g.board, g.turn), wts = ms.map(m => 1 + flipsOf(g.board, m, g.turn).length);
    let t = rnd() * wts.reduce((a, x) => a + x, 0); for (let k = 0; k < ms.length; k++) { t -= wts[k]; if (t <= 0) return ms[k]; } return ms[ms.length - 1];
  }
  // Malin: two moves ahead on the square weights.
  function moveClever(g, rnd) { return bestMove(g, 2, evalMalin, rnd, 1e9); }
  // Expert: five moves ahead on weights, mobility and stable pieces; the last 10 empty squares searched to the end.
  function moveExpert(g, rnd) {
    const empty = 64 - count(g.board, 1) - count(g.board, 2);
    if (empty <= EXPERT_ENDGAME) return bestMove(g, 64, (b, p) => (count(b, p) - count(b, other(p))) * 10000, rnd, 3e6);
    return bestMove(g, EXPERT_DEPTH, evalExpert, rnd, BUDGET);
  }
  const LEVELS = ['Débutant', 'Malin', 'Expert'];
  const MOVERS = [moveBeginner, moveClever, moveExpert];
  const api = { newGame, clone, flipsOf, linesOf, movesOf, count, play, winner, stable, LEVELS, MOVERS, other };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.REVERSI = api;
})();
