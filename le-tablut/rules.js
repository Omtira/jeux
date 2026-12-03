// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à un duel asymétrique où l'un fuit et l'autre encercle ?
// Date: 2026-12-03
// The rules of le Tablut and the computer's three levels. 81 squares, i = r * 9 + c, each 0 (empty),
// 1 (a defender, brass), 2 (the king, brass) or 3 (an attacker, ivory). Sides: 'A' (attackers, who
// move first) and 'D' (the king's side). A game: board, turn, over, winner ('A' | 'D'), reason,
// seen (how many times each position occurred), history ({side, from, to, taken: [squares]}).
(function () {
  'use strict';
  const N = 9, THRONE = 40;
  const at = (r, c) => r * N + c;
  // The four camps: three squares in the middle of an edge and the one in front of them.
  const CAMPS = [[at(0, 3), at(0, 4), at(0, 5), at(1, 4)], [at(8, 3), at(8, 4), at(8, 5), at(7, 4)], [at(3, 0), at(4, 0), at(5, 0), at(4, 1)], [at(3, 8), at(4, 8), at(5, 8), at(4, 7)]];
  const CAMP_OF = new Array(81).fill(-1); CAMPS.forEach((cs, k) => cs.forEach(i => { CAMP_OF[i] = k; }));
  const DEFENDERS = [at(2, 4), at(3, 4), at(5, 4), at(6, 4), at(4, 2), at(4, 3), at(4, 5), at(4, 6)];
  const isEdge = i => { const r = Math.floor(i / N), c = i % N; return r === 0 || r === 8 || c === 0 || c === 8; };
  const sideOf = v => (v === 3 ? 'A' : v === 1 || v === 2 ? 'D' : '');
  const other = s => (s === 'A' ? 'D' : 'A');
  const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  function newGame() {
    const b = new Array(81).fill(0);
    CAMPS.flat().forEach(i => { b[i] = 3; }); DEFENDERS.forEach(i => { b[i] = 1; }); b[THRONE] = 2;
    const g = { board: b, turn: 'A', over: false, winner: '', reason: '', seen: {}, history: [] };
    g.seen[key(g)] = 1; return g;
  }
  const key = g => g.turn + g.board.join('');
  const clone = g => ({ board: g.board.slice(), turn: g.turn, over: g.over, winner: g.winner, reason: g.reason, seen: Object.assign({}, g.seen), history: g.history.slice() });
  // Where the piece on square `from` may go: in a straight line over empty squares. The empty throne
  // is the king's alone (nobody else stops on it or crosses it); a camp is open only to an attacker
  // still standing in that same camp.
  function targets(b, from) {
    const v = b[from], out = [], myCamp = v === 3 ? CAMP_OF[from] : -1, r0 = Math.floor(from / N), c0 = from % N;
    for (const [dr, dc] of DIRS) {
      let r = r0 + dr, c = c0 + dc;
      while (r >= 0 && r < N && c >= 0 && c < N) {
        const i = at(r, c);
        if (b[i]) break;
        if (i === THRONE && v !== 2) break;
        if (CAMP_OF[i] >= 0 && CAMP_OF[i] !== myCamp) break;
        out.push(i); r += dr; c += dc;
      }
    }
    return out;
  }
  function movesOf(b, side) {
    const m = [];
    for (let i = 0; i < 81; i++) if (b[i] && sideOf(b[i]) === side) for (const t of targets(b, i)) m.push([i, t]);
    return m;
  }
  // Is square j hostile to a piece of `side` (for a capture): an enemy piece, the empty throne, or an
  // empty camp square. The king helps capture attackers.
  function hostile(b, j, side) {
    if (j < 0) return false;
    const v = b[j];
    if (v) return sideOf(v) !== side;
    return j === THRONE || CAMP_OF[j] >= 0;
  }
  const step = (i, dr, dc) => { const r = Math.floor(i / N) + dr, c = i % N + dc; return r >= 0 && r < N && c >= 0 && c < N ? at(r, c) : -1; };
  // The pieces the move to square `to` captures (the king separately: see kingTaken).
  function capturesAt(b, to, side) {
    const out = [];
    for (const [dr, dc] of DIRS) {
      const n1 = step(to, dr, dc); if (n1 < 0) continue;
      const v = b[n1]; if (!v || v === 2 || sideOf(v) === side) continue;
      const n2 = step(n1, dr, dc);
      if (hostile(b, n2, sideOf(v))) out.push(n1);
    }
    return out;
  }
  // The king is taken: on the throne, by four attackers; beside it, by three and the throne; anywhere
  // else, between two attackers (or an attacker and an empty camp square) on a line.
  function kingTaken(b) {
    const k = b.indexOf(2); if (k < 0) return true;
    const nb = DIRS.map(([dr, dc]) => step(k, dr, dc));
    const att = j => j >= 0 && b[j] === 3;
    if (k === THRONE) return nb.every(att);
    if (nb.includes(THRONE)) return nb.every(j => j === THRONE || att(j));
    const h = j => att(j) || (j >= 0 && !b[j] && CAMP_OF[j] >= 0);
    return (h(nb[0]) && h(nb[1])) || (h(nb[2]) && h(nb[3]));
  }
  // Plays a move (throws if not allowed) and settles the game: captures, the king's escape or fall,
  // a side left without a move, the third repetition.
  function play(g, from, to) {
    const b = g.board, side = g.turn;
    if (g.over || sideOf(b[from]) !== side || !targets(b, from).includes(to)) throw new Error(`move not allowed: ${from}-${to}`);
    b[to] = b[from]; b[from] = 0;
    const taken = capturesAt(b, to, side); for (const t of taken) b[t] = 0;
    g.history.push({ side, from, to, taken });
    if (b[to] === 2 && isEdge(to)) return end(g, 'D', 'escape');
    if (side === 'A' && kingTaken(b)) return end(g, 'A', 'king');
    g.turn = other(side);
    const k = key(g); g.seen[k] = (g.seen[k] || 0) + 1;
    if (g.seen[k] >= 3) return end(g, g.turn, 'repeat'); // the side that repeated loses
    if (!movesOf(b, g.turn).length) return end(g, side, 'blocked');
  }
  function end(g, winner, reason) { g.over = true; g.winner = winner; g.reason = reason; }

  // ---- The computer -------------------------------------------------------------------------------
  // The king's free lines to the edge (each one an escape next move).
  function escapes(b) { const k = b.indexOf(2); if (k < 0) return 0; return targets(b, k).filter(isEdge).length; }
  function count(b, v) { let n = 0; for (let i = 0; i < 81; i++) if (b[i] === v) n++; return n; }
  // How far the king is from the edge, in moves over empty squares (1 = it escapes next move).
  function kingDist(b) {
    const k = b.indexOf(2); if (k < 0) return 9;
    b[k] = 0;
    const d = new Map([[k, 0]]), q = [k]; let res = 9;
    for (let h = 0; h < q.length && res === 9; h++) {
      const i = q[h], r0 = Math.floor(i / N), c0 = i % N;
      for (const [dr, dc] of DIRS) {
        let r = r0 + dr, c = c0 + dc;
        while (r >= 0 && r < N && c >= 0 && c < N) {
          const j = at(r, c); if (b[j] || CAMP_OF[j] >= 0) break;
          if (!d.has(j)) { d.set(j, d.get(i) + 1); if (isEdge(j)) { res = d.get(j); break; } q.push(j); }
          r += dr; c += dc;
        }
        if (res < 9) break;
      }
    }
    b[k] = 2; return res;
  }
  // The value of a position for the king's side (positive is good for D).
  function evaluate(b, W) {
    const k = b.indexOf(2); if (k < 0) return -1e6;
    let s = 0;
    s += W.def * count(b, 1) - W.att * count(b, 3);
    s += W.esc * Math.min(2, escapes(b));
    if (W.dist) s -= W.dist * Math.min(4, kingDist(b));
    let around = 0; for (const [dr, dc] of DIRS) { const j = step(k, dr, dc); if (j >= 0 && b[j] === 3) around++; }
    s -= W.around * around;
    if (W.diag) { // attackers on the diagonals near the corners close the king's roads
      for (const i of [at(1, 2), at(2, 1), at(1, 6), at(2, 7), at(6, 1), at(7, 2), at(6, 7), at(7, 6)]) if (b[i] === 3) s -= W.diag;
    }
    return s;
  }
  // Applies a move on a bare board (for the search) and returns what to undo.
  function applyMove(b, from, to, side) {
    const v = b[from]; b[to] = v; b[from] = 0;
    const taken = capturesAt(b, to, side), was = taken.map(t => b[t]); for (const t of taken) b[t] = 0;
    return { from, to, v, taken, was };
  }
  function undoMove(b, u) { b[u.from] = u.v; b[u.to] = 0; u.taken.forEach((t, k) => { b[t] = u.was[k]; }); }
  // Negamax alpha-beta, scored for `side` to move; a finished position is far above any evaluation.
  function search(b, side, d, alpha, beta, W, budget) {
    const k = b.indexOf(2);
    if (k < 0 || kingTaken(b)) return side === 'A' ? 1e6 + d : -1e6 - d;
    if (isEdge(k)) return side === 'D' ? 1e6 + d : -1e6 - d;
    if (side === 'D' && escapes(b) > 0) return 1e6 + d - 1; // the king steps out now
    if (d === 0 || budget.n-- <= 0) { const v = evaluate(b, W); return side === 'D' ? v : -v; }
    const moves = movesOf(b, side); if (!moves.length) return -1e6;
    order(b, moves, side);
    let best = -Infinity;
    for (const [f, t] of moves) {
      const u = applyMove(b, f, t, side);
      const v = -search(b, other(side), d - 1, -beta, -alpha, W, budget);
      undoMove(b, u);
      if (v > best) best = v; if (v > alpha) alpha = v; if (alpha >= beta) break;
    }
    return best;
  }
  // Captures, king moves and moves next to the king first: alpha-beta prunes more.
  function order(b, moves, side) {
    const k = b.indexOf(2), kr = Math.floor(k / N), kc = k % N;
    const sc = ([f, t]) => { let s = 0; if (capturesAtPeek(b, f, t, side)) s += 100; if (b[f] === 2) s += 50 + (isEdge(t) ? 1000 : 0); const r = Math.floor(t / N), c = t % N; s -= Math.abs(r - kr) + Math.abs(c - kc); return s; };
    const s = new Map(moves.map(m => [m, sc(m)])); moves.sort((x, y) => s.get(y) - s.get(x));
  }
  function capturesAtPeek(b, f, t, side) { const v = b[f]; b[t] = v; b[f] = 0; const n = capturesAt(b, t, side).length; b[f] = v; b[t] = 0; return n; }
  function bestMove(g, depth, W, rnd, budgetN) {
    const b = g.board.slice(), side = g.turn, moves = movesOf(b, side);
    order(b, moves, side);
    let best = moves[0], bv = -Infinity; const budget = { n: budgetN };
    for (const [f, t] of moves) {
      const u = applyMove(b, f, t, side);
      let v = -search(b, other(side), depth - 1, -Infinity, -bv + 1, W, budget);
      // a move that brings back a position seen twice would lose: never choose it
      const k2 = other(side) + b.join(''); if ((g.seen[k2] || 0) >= 2) v = -5e5;
      undoMove(b, u);
      v += rnd() * 0.5;
      if (v > bv) { bv = v; best = [f, t]; }
    }
    return { from: best[0], to: best[1] };
  }
  const W_MALIN = { def: 6, att: 4, esc: 40, dist: 0, around: 6, diag: 0 };
  const W_EXPERT = { def: 10, att: 7, esc: 60, dist: 14, around: 12, diag: 4 };
  // Débutant: at random, but it takes when it can and the king steps out when it can.
  function moveBeginner(g, rnd) {
    const b = g.board, side = g.turn, moves = movesOf(b, side);
    for (const [f, t] of moves) if (b[f] === 2 && isEdge(t)) return { from: f, to: t };
    const takes = moves.filter(([f, t]) => capturesAtPeek(b, f, t, side));
    const pool = takes.length && rnd() < 0.7 ? takes : moves;
    const [f, t] = pool[Math.floor(rnd() * pool.length)]; return { from: f, to: t };
  }
  function moveClever(g, rnd) { return bestMove(g, 2, W_MALIN, rnd, 1e9); }
  function moveExpert(g, rnd) { return bestMove(g, 3, W_EXPERT, rnd, EXPERT_BUDGET); }
  const EXPERT_BUDGET = 120000;
  const LEVELS = ['Débutant', 'Malin', 'Expert'];
  const MOVERS = [moveBeginner, moveClever, moveExpert];
  const api = { N, THRONE, CAMPS, CAMP_OF, at, isEdge, sideOf, other, newGame, clone, targets, movesOf, capturesAt, kingTaken, play, count, escapes, LEVELS, MOVERS, W_EXPERT, W_MALIN };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.TABLUT = api;
})();
