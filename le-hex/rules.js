// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à un duel où l'on avance et barre la route d'un même geste ?
// Date: 2026-12-03
// The rules of le Hex and the computer's three levels. An N×N rhombus of hexagons, cell i = r * N + c,
// each 0 (empty), 1 (brass: joins the top row to the bottom row) or 2 (ivory: joins the left column to
// the right column). A cell touches six others. A game: n, board, turn, over, winner, chain (the
// winning cells), swapped, history ({p, i} or {p, swap: true, from, i}).
(function () {
  'use strict';
  const other = p => 3 - p;
  const NB = [[0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, -1]];
  function neighbours(n, i) { const r = Math.floor(i / n), c = i % n, out = []; for (const [dr, dc] of NB) { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < n && cc >= 0 && cc < n) out.push(rr * n + cc); } return out; }
  const NBC = {}; const nbOf = (n, i) => { const k = n * 1000 + i; return NBC[k] || (NBC[k] = neighbours(n, i)); };
  function newGame(n = 9) { return { n, board: new Array(n * n).fill(0), turn: 1, over: false, winner: 0, chain: [], swapped: false, history: [] }; }
  const clone = g => ({ n: g.n, board: g.board.slice(), turn: g.turn, over: g.over, winner: g.winner, chain: g.chain.slice(), swapped: g.swapped, history: g.history.slice() });
  const startSide = (n, p, i) => (p === 1 ? Math.floor(i / n) === 0 : i % n === 0);
  const endSide = (n, p, i) => (p === 1 ? Math.floor(i / n) === n - 1 : i % n === n - 1);
  // The cells of p's chain joining both sides (a shortest one inside the connected group), or [].
  function winningChain(b, n, p) {
    const prev = new Map(), q = [];
    for (let i = 0; i < n * n; i++) if (b[i] === p && startSide(n, p, i)) { prev.set(i, -1); q.push(i); }
    for (let h = 0; h < q.length; h++) {
      const i = q[h];
      if (endSide(n, p, i)) { const path = []; for (let k = i; k !== -1; k = prev.get(k)) path.push(k); return path.reverse(); }
      for (const j of nbOf(n, i)) if (b[j] === p && !prev.has(j)) { prev.set(j, i); q.push(j); }
    }
    return [];
  }
  const canSwap = g => !g.over && g.history.length === 1 && !g.history[0].swap && g.turn === 2;
  const mirror = (n, i) => (i % n) * n + Math.floor(i / n);
  function play(g, i) {
    if (g.over || g.board[i]) throw new Error('move not allowed: ' + i);
    g.board[i] = g.turn; g.history.push({ p: g.turn, i });
    const ch = winningChain(g.board, g.n, g.turn);
    if (ch.length) { g.over = true; g.winner = g.turn; g.chain = ch; return; }
    g.turn = other(g.turn);
  }
  // The swap: the second player takes the first stone, which becomes ivory on its mirror cell.
  function swap(g) {
    if (!canSwap(g)) throw new Error('swap not allowed');
    const from = g.history[0].i, i = mirror(g.n, from);
    g.board[from] = 0; g.board[i] = 2; g.swapped = true; g.history.push({ p: 2, swap: true, from, i }); g.turn = 1;
  }
  const empties = b => { const e = []; for (let i = 0; i < b.length; i++) if (!b[i]) e.push(i); return e; };

  // ---- Distances --------------------------------------------------------------------------------
  // How many more stones p needs to join its sides (0-1 BFS: own stones cost 0, empty cells 1, the
  // other's stones block). With bridges, an empty pair that two own stones bridge costs nothing more
  // than the bridge itself: modelled as a free step between the two bridged stones.
  function dist(b, n, p, bridges = false) {
    const N = n * n, d = new Array(N).fill(Infinity), dq = []; let head = 0;
    const cost = i => (b[i] === p ? 0 : b[i] === 0 ? 1 : Infinity);
    for (let i = 0; i < N; i++) if (startSide(n, p, i) && cost(i) < Infinity) { d[i] = cost(i); dq.push(i); }
    dq.sort((x, y) => d[x] - d[y]);
    // a simple Dijkstra with small integer costs (buckets)
    const buckets = [[]]; for (const i of dq) { (buckets[d[i]] = buckets[d[i]] || []).push(i); }
    let best = Infinity;
    for (let k = 0; k < buckets.length; k++) {
      const bk = buckets[k]; if (!bk) continue;
      for (let h = 0; h < bk.length; h++) {
        const i = bk[h]; if (d[i] !== k) continue;
        if (endSide(n, p, i)) { best = Math.min(best, k); continue; }
        const steps = nbOf(n, i).map(j => [j, cost(j)]);
        if (bridges && b[i] === p) for (const [j, via] of bridgeTargets(n, i)) if (b[j] === p && !b[via[0]] && !b[via[1]]) steps.push([j, 0]);
        for (const [j, cj] of steps) { const nd = k + cj; if (nd < d[j]) { d[j] = nd; (buckets[nd] = buckets[nd] || []).push(j); } }
      }
    }
    return best;
  }
  // A cell's bridge partners: the cell two steps away through two common neighbours, with those two.
  const BRC = {};
  function bridgeTargets(n, i) {
    const k = n * 1000 + i; if (BRC[k]) return BRC[k];
    const r = Math.floor(i / n), c = i % n, out = [];
    for (const [dr, dc] of [[-1, 2], [1, 1], [2, -1], [1, -2], [-1, -1], [-2, 1]]) {
      const rr = r + dr, cc = c + dc; if (rr < 0 || rr >= n || cc < 0 || cc >= n) continue;
      const j = rr * n + cc, common = nbOf(n, i).filter(x => nbOf(n, j).includes(x));
      if (common.length === 2) out.push([j, common]);
    }
    return (BRC[k] = out);
  }
  // Bridges on the board: pairs of p's stones whose two common cells are both empty.
  function bridgesOf(b, n, p) { const out = []; for (let i = 0; i < n * n; i++) if (b[i] === p) for (const [j, via] of bridgeTargets(n, i)) if (j > i && b[j] === p && !b[via[0]] && !b[via[1]]) out.push([i, j, via]); return out; }

  // ---- The computer -----------------------------------------------------------------------------
  // Débutant: next to a stone already down, or a cell near the middle, a little at random.
  function moveBeginner(g, rnd) {
    const n = g.n, b = g.board, e = empties(b);
    const near = e.filter(i => nbOf(n, i).some(j => b[j]));
    const pool = near.length && rnd() < 0.8 ? near : e.filter(i => { const r = Math.floor(i / n), c = i % n, m = (n - 1) / 2; return Math.abs(r - m) + Math.abs(c - m) <= n / 2; });
    const from = pool.length ? pool : e;
    return from[Math.floor(rnd() * from.length)];
  }
  // A position's value for p: how much shorter p's remaining road is than the other's.
  // Only a real chain wins; with bridges, roads joined by bridges count as nearly done (×10), and the
  // stones still needed to fill them break the tie, so a joined position still gets finished.
  function score(b, n, p, br) {
    const dm = dist(b, n, p, false), dp = dist(b, n, other(p), false);
    if (dm === 0) return 1e6; if (dp === 0) return -1e6;
    if (!br) return dp - dm;
    return (dist(b, n, other(p), true) - dist(b, n, p, true)) * 10 + (dp - dm);
  }
  // Malin: the empty cell that most shortens its road compared to the other's (one move ahead).
  function moveClever(g, rnd) {
    const n = g.n, b = g.board, p = g.turn; let best = -1, bv = -Infinity;
    for (const i of empties(b)) { b[i] = p; const v = score(b, n, p, false) + rnd() * 0.3 + centre(n, i) * 0.05; b[i] = 0; if (v > bv) { bv = v; best = i; } }
    return best;
  }
  const centre = (n, i) => { const r = Math.floor(i / n), c = i % n, m = (n - 1) / 2; return -(Math.abs(r - m) + Math.abs(c - m) + Math.abs(r + c - 2 * m)) / n; };
  // Expert: roads counted with bridges, and two moves ahead on its best candidates (its move, then
  // the other's best answer), so it sees the reply that would cut it.
  const EXPERT_CANDS = 12;
  function moveExpert(g, rnd) {
    const n = g.n, b = g.board, p = g.turn, o = other(p);
    const cand = [];
    for (const i of empties(b)) { b[i] = p; const v = score(b, n, p, true); b[i] = 0; if (v >= 1e6) return i; cand.push([v + centre(n, i) * 0.05 + rnd() * 0.01, i]); }
    // the cells that would win for the other next move must be taken
    const threat = []; for (const i of empties(b)) { b[i] = o; if (dist(b, n, o, false) === 0) threat.push(i); b[i] = 0; }
    if (threat.length) return threat[0];
    cand.sort((x, y) => y[0] - x[0]);
    let best = cand[0][1], bv = -Infinity;
    for (const [, i] of cand.slice(0, EXPERT_CANDS)) {
      b[i] = p; let worst = Infinity;
      const replies = []; for (const j of empties(b)) { b[j] = o; replies.push([score(b, n, o, true), j]); b[j] = 0; }
      replies.sort((x, y) => y[0] - x[0]);
      for (const [, j] of replies.slice(0, EXPERT_CANDS)) { b[j] = o; const v = score(b, n, p, true); b[j] = 0; if (v < worst) worst = v; }
      b[i] = 0;
      const v = worst + centre(n, i) * 0.05 + rnd() * 0.01; if (v > bv) { bv = v; best = i; }
    }
    return best;
  }
  // Whether the computer takes the first stone (the swap): when it sits near the middle.
  function wantsSwap(g) { const n = g.n, i = g.history[0].i, r = Math.floor(i / n), c = i % n, m = (n - 1) / 2; return Math.abs(r - m) + Math.abs(c - m) <= n / 3; }
  const LEVELS = ['Débutant', 'Malin', 'Expert'];
  const MOVERS = [moveBeginner, moveClever, moveExpert];
  // The computer's whole decision: the swap for Malin and Expert when it pays, else a cell.
  function decide(g, level, rnd) { if (level > 0 && canSwap(g) && wantsSwap(g)) return { swap: true }; return { i: MOVERS[level](g, rnd) }; }
  function act(g, d) { if (d.swap) swap(g); else play(g, d.i); }
  const api = { other, neighbours, newGame, clone, winningChain, canSwap, mirror, play, swap, empties, dist, bridgesOf, bridgeTargets, decide, act, LEVELS, MOVERS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.HEX = api;
})();
