// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à un go court où chaque pierre compte et où l'ordinateur explique son compte ?
// Date: 2026-12-03
// The rules of le Go on 9×9 and the computer's three levels. The board is an 11×11 array with a
// border (3); a point is i = (r + 1) * 11 + (c + 1), each 0 (empty), 1 (brass, black, who starts)
// or 2 (ivory, white). A game: b, turn, ko (the point forbidden by the ko, or -1), passes (in a row),
// prisoners [0, by brass, by ivory], komi, history ({p, i, taken: [points]} or {p, pass: true}),
// over.
(function () {
  'use strict';
  const N = 9, S = 11, EDGE = 3;
  const pt = (r, c) => (r + 1) * S + (c + 1), rc = i => [Math.floor(i / S) - 1, (i % S) - 1];
  const POINTS = []; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) POINTS.push(pt(r, c));
  const D4 = [-S, S, -1, 1], DIAG = [-S - 1, -S + 1, S - 1, S + 1];
  const STARS = [pt(2, 2), pt(6, 6), pt(2, 6), pt(6, 2), pt(4, 4), pt(2, 4), pt(6, 4), pt(4, 2), pt(4, 6)];
  const other = p => 3 - p;
  function emptyBoard() { const b = new Uint8Array(S * S).fill(EDGE); for (const i of POINTS) b[i] = 0; return b; }
  // A new game; with a handicap, ivory starts and the komi is 0.5.
  function newGame(handicap = 0) {
    const b = emptyBoard();
    for (let k = 0; k < handicap; k++) b[[pt(2, 6), pt(6, 2), pt(6, 6), pt(2, 2)][k]] = 1;
    return { b, turn: handicap ? 2 : 1, ko: -1, passes: 0, prisoners: [0, 0, 0], komi: handicap ? 0.5 : 7, handicap, history: [], over: false };
  }
  const clone = g => ({ b: g.b.slice(), turn: g.turn, ko: g.ko, passes: g.passes, prisoners: g.prisoners.slice(), komi: g.komi, handicap: g.handicap, history: g.history.slice(), over: g.over });
  // The group through point i and its liberties.
  function group(b, i) {
    const col = b[i], stones = [i], seen = new Set([i]), libs = new Set();
    for (let h = 0; h < stones.length; h++) { const s = stones[h]; for (const d of D4) { const j = s + d; if (seen.has(j)) continue; if (b[j] === 0) libs.add(j); else if (b[j] === col) { seen.add(j); stones.push(j); } } }
    return { stones, libs };
  }
  // Fast liberty checks without allocation: a stamp array marks the points seen in one flood.
  const MARK = new Int32Array(S * S), STACK = new Int16Array(S * S); let stamp = 1;
  function hasLib(b, i) { // does the group through i have a liberty?
    const col = b[i]; stamp++; let top = 0; STACK[top++] = i; MARK[i] = stamp;
    while (top) { const s = STACK[--top]; for (let k = 0; k < 4; k++) { const j = s + D4[k], v = b[j]; if (v === 0) return true; if (v === col && MARK[j] !== stamp) { MARK[j] = stamp; STACK[top++] = j; } } }
    return false;
  }
  function removeGroup(b, i, out) { const col = b[i]; let top = 0; STACK[top++] = i; b[i] = 0; out.push(i); while (top) { const s = STACK[--top]; for (let k = 0; k < 4; k++) { const j = s + D4[k]; if (b[j] === col) { b[j] = 0; out.push(j); STACK[top++] = j; } } } }
  // Places p at i if it is legal: returns the points taken (maybe none), or null (occupied, the ko,
  // or a suicide that takes nothing).
  function tryPlay(b, i, p, ko) {
    if (b[i] !== 0 || i === ko) return null;
    b[i] = p; const taken = [], o = 3 - p;
    for (let k = 0; k < 4; k++) { const j = i + D4[k]; if (b[j] === o && !hasLib(b, j)) removeGroup(b, j, taken); }
    if (!taken.length && !hasLib(b, i)) { b[i] = 0; return null; }
    return taken;
  }
  // The ko left by a move at i that took `taken`: a single stone that took a single stone and has one liberty.
  function koAfter(b, i, taken) {
    if (taken.length !== 1) return -1;
    let libs = 0; for (let k = 0; k < 4; k++) { const j = i + D4[k], v = b[j]; if (v === 0) libs++; else if (v === b[i]) return -1; }
    return libs === 1 ? taken[0] : -1;
  }
  const legal = (g, i) => { const b = g.b.slice(); return !g.over && tryPlay(b, i, g.turn, g.ko) !== null; };
  function play(g, i) {
    const p = g.turn, taken = tryPlay(g.b, i, p, g.ko);
    if (g.over || taken === null) throw new Error('move not allowed: ' + i);
    g.prisoners[p] += taken.length;
    // the ko: a single stone that took a single stone, alone with one liberty, cannot be taken back at once
    g.ko = koAfter(g.b, i, taken);
    g.history.push({ p, i, taken }); g.passes = 0; g.turn = other(p);
    return taken;
  }
  function pass(g) { g.history.push({ p: g.turn, pass: true }); g.passes++; g.ko = -1; g.turn = other(g.turn); if (g.passes >= 2) g.over = true; }
  // Chinese area count: stones on the board (dead ones removed first) plus empty regions that touch
  // one colour only. Returns {area: [0, brass, ivory], owner: per point 0/1/2, score: brass - ivory - komi}.
  function count(g, dead = new Set()) {
    const b = g.b.slice(); for (const i of dead) b[i] = 0;
    const owner = new Uint8Array(S * S), area = [0, 0, 0], seen = new Uint8Array(S * S);
    for (const i of POINTS) {
      if (b[i]) { owner[i] = b[i]; area[b[i]]++; continue; }
      if (seen[i]) continue;
      const reg = [i]; seen[i] = 1; let touch = 0;
      for (let h = 0; h < reg.length; h++) for (const d of D4) { const j = reg[h] + d; if (b[j] === 0 && !seen[j]) { seen[j] = 1; reg.push(j); } else if (b[j] === 1 || b[j] === 2) touch |= b[j]; }
      if (touch === 1 || touch === 2) { for (const j of reg) owner[j] = touch; area[touch] += reg.length; }
    }
    return { area, owner, score: area[1] - area[2] - g.komi };
  }

  // ---- Fast random playouts (for the computer and the dead stones) -----------------------------------
  // A point is p's eye when its four neighbours are p (or the edge) and enough diagonals are too.
  function isEye(b, i, p) {
    for (const d of D4) { const v = b[i + d]; if (v !== p && v !== EDGE) return false; }
    let bad = 0, edge = 0; for (const d of DIAG) { const v = b[i + d]; if (v === EDGE) edge = 1; else if (v === other(p)) bad++; }
    return bad + edge < 2;
  }
  // Plays a whole game out at random from board b (p to move), never filling one's own eyes; returns
  // the final board. `amaf` (if given) records the first player to play each point.
  function playout(b, p, ko, rnd, amaf) {
    const free = []; for (const i of POINTS) if (b[i] === 0) free.push(i);
    let passes = 0, moves = 0;
    while (passes < 2 && moves < 160) {
      let played = -1;
      for (let n = free.length; n > 0; n--) {
        const k = Math.floor(rnd() * n), i = free[k];
        free[k] = free[n - 1]; free[n - 1] = i; // try it, then set it aside
        if (b[i] !== 0) continue;
        if (isEye(b, i, p)) continue;
        const taken = tryPlay(b, i, p, ko);
        if (taken === null) continue;
        played = i; ko = koAfter(b, i, taken);
        for (const s of taken) free.push(s);
        if (amaf && !amaf[i]) amaf[i] = p;
        break;
      }
      if (played < 0) passes++; else passes = 0;
      // keep only empty points in the list now and then
      if ((moves & 15) === 0) { let w = 0; for (let k = 0; k < free.length; k++) if (b[free[k]] === 0) free[w++] = free[k]; free.length = w; }
      p = other(p); moves++;
    }
    return b;
  }
  // Area score of a played-out board (every empty point is an eye or neutral).
  function finalScore(b, komi) {
    let s = 0;
    for (const i of POINTS) { if (b[i] === 1) s++; else if (b[i] === 2) s--; else { let a = 0, c = 0; for (const d of D4) { if (b[i + d] === 1) a++; else if (b[i + d] === 2) c++; } if (a && !c) s++; else if (c && !a) s--; } }
    return s - komi;
  }
  // Which stones are dead: from many random games played out from here, a stone whose point ends
  // up the other side's most of the time is dead; whole groups are decided together.
  function deadStones(g, rnd, n = 200) {
    const own = new Float32Array(S * S);
    for (let k = 0; k < n; k++) { const b = playout(g.b.slice(), g.turn, g.ko, rnd); for (const i of POINTS) { let o = b[i]; if (!o) { let a = 0, c = 0; for (const d of D4) { if (b[i + d] === 1) a++; else if (b[i + d] === 2) c++; } o = a && !c ? 1 : c && !a ? 2 : 0; } own[i] += o === 1 ? 1 : o === 2 ? -1 : 0; } }
    const dead = new Set(), seen = new Set();
    for (const i of POINTS) {
      if (!g.b[i] || seen.has(i)) continue;
      const gr = group(g.b, i); gr.stones.forEach(s => seen.add(s));
      const sign = g.b[i] === 1 ? 1 : -1, avg = gr.stones.reduce((a, s) => a + own[s], 0) / gr.stones.length / n;
      if (avg * sign < -0.2) gr.stones.forEach(s => dead.add(s));
    }
    return dead;
  }
  // The moves worth trying: legal points that are not one's own eye.
  function candidates(g) { const out = []; for (const i of POINTS) if (g.b[i] === 0 && i !== g.ko && !isEye(g.b, i, g.turn) && legal(g, i)) out.push(i); return out; }

  // Débutant: a random sensible point; a capture when there is one (two times out of three).
  function moveBeginner(g, rnd) {
    const c = candidates(g); if (!c.length) return -1;
    const takes = c.filter(i => { const b = g.b.slice(); const t = tryPlay(b, i, g.turn, g.ko); return t && t.length; });
    const pool = takes.length && rnd() < 0.67 ? takes : c;
    return pool[Math.floor(rnd() * pool.length)];
  }
  // Malin: flat Monte Carlo: each candidate tried in `per` random games, the best average kept.
  const MALIN_PLAYOUTS = 3000;
  function moveClever(g, rnd) {
    const c = candidates(g); if (!c.length) return -1;
    const per = Math.max(4, Math.floor(MALIN_PLAYOUTS / c.length)), me = g.turn, sign = me === 1 ? 1 : -1;
    let best = -1, bv = -Infinity;
    for (const i of c) {
      let wins = 0;
      for (let k = 0; k < per; k++) { const b = g.b.slice(); const t = tryPlay(b, i, me, g.ko); if (t === null) break; const f = playout(b, other(me), -1, rnd); if (finalScore(f, g.komi) * sign > 0) wins++; }
      const v = wins / per + rnd() * 1e-3; if (v > bv) { bv = v; best = i; }
    }
    return best;
  }
  // Expert: a Monte Carlo search tree (UCT) with all-moves-as-first statistics (RAVE): each random
  // game teaches every move played in it, so few thousand games give a good shape.
  const EXPERT_PLAYOUTS = 12000;
  function moveExpert(g, rnd, budget = EXPERT_PLAYOUTS) {
    const mk = (b, turn, ko, move) => ({ b, turn, ko, move, n: 0, w: 0, kids: null, rn: null, rw: null });
    const root = mk(g.b.slice(), g.turn, g.ko, -1);
    const expand = nd => {
      nd.kids = []; nd.rn = new Float32Array(S * S); nd.rw = new Float32Array(S * S);
      for (const i of POINTS) { if (nd.b[i] !== 0 || i === nd.ko || isEye(nd.b, i, nd.turn)) continue; const b = nd.b.slice(), t = tryPlay(b, i, nd.turn, nd.ko); if (t === null) continue; nd.kids.push(mk(b, 3 - nd.turn, koAfter(b, i, t), i)); }
    };
    expand(root); if (!root.kids.length) return -1;
    const amaf = new Uint8Array(S * S);
    for (let it = 0; it < budget; it++) {
      let node = root; const path = [root];
      while (node.kids && node.kids.length) {
        let best = null, bv = -Infinity; const ln = Math.log(node.n + 1);
        for (const k of node.kids) {
          const rn = node.rn[k.move], rw = node.rw[k.move], beta = rn / (rn + k.n + 1e-6 + rn * k.n / 3000);
          const q = k.n ? k.w / k.n : 0.5, r = rn ? rw / rn : 0.5;
          const v = (1 - beta) * q + beta * r + 0.25 * Math.sqrt(ln / (k.n + 1));
          if (v > bv) { bv = v; best = k; }
        }
        node = best; path.push(node);
        if (!node.kids) { if (node.n >= 2) { expand(node); if (node.kids.length) { node = node.kids[Math.floor(rnd() * node.kids.length)]; path.push(node); } } break; }
      }
      amaf.fill(0);
      const f = playout(node.b.slice(), node.turn, node.ko, rnd, amaf);
      const winner = finalScore(f, g.komi) > 0 ? 1 : 2;
      for (let k = path.length - 1; k >= 0; k--) {
        const nd = path[k], mover = 3 - nd.turn;
        nd.n++; if (winner === mover) nd.w++;
        if (nd.kids) { const p = nd.turn; for (const kid of nd.kids) if (amaf[kid.move] === p) { nd.rn[kid.move]++; if (winner === p) nd.rw[kid.move]++; } }
        if (k > 0 && !amaf[nd.move]) amaf[nd.move] = mover;
      }
    }
    let best = root.kids[0]; for (const k of root.kids) if (k.n > best.n) best = k;
    return best.move;
  }
  // Whether the computer passes: nothing sensible left, or the other passed and the count (with the
  // dead stones it sees) is in its favour.
  function wantsPass(g, rnd) {
    if (!candidates(g).length) return true;
    if (g.passes === 0) return false;
    const c = count(g, deadStones(g, rnd, 120)).score;
    return g.turn === 1 ? c > 0 : c < 0;
  }
  const LEVELS = ['Débutant', 'Malin', 'Expert'];
  const MOVERS = [moveBeginner, moveClever, moveExpert];
  function decide(g, level, rnd) { if (wantsPass(g, rnd)) return -1; const i = MOVERS[level](g, rnd); return i; }
  const api = { N, S, EDGE, pt, rc, POINTS, STARS, other, newGame, clone, group, legal, play, pass, count, deadStones, candidates, playout, finalScore, decide, LEVELS, MOVERS, isEye };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.GO = api;
})();
