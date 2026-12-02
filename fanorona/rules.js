// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les familles comprennent-elles la prise par approche et par éloignement grâce à la partie d'essai, et prennent-elles plaisir aux longues suites de prises ?
// Date: 2026-12-02
// The rules of Fanorona (5 by 9 points) and the computer's three levels. Points are r * 9 + c, row
// 0 at the top; a point where r + c is even is a strong point, joined to its diagonal neighbours too.
// Player 0 (limestone) starts on rows 3-4, player 1 (slate) on rows 0-1, the middle row alternates
// and the centre is empty. A step moves a stone to a free neighbour; it takes by approach (the line
// of the other's stones just beyond where it lands) or by withdrawal (the line just behind where it
// left). Capturing is compulsory; after a capture the same stone may go on capturing, never twice in
// the same direction in a row and never onto a point it has visited; the player may stop at any time.
(function () {
  'use strict';
  const QUIET = 50; // turns in a row without a capture: a draw
  const ROWS = 5, COLS = 9;
  const strong = i => ((Math.floor(i / COLS) + (i % COLS)) % 2) === 0;
  const at = (i, dr, dc) => { const r = Math.floor(i / COLS) + dr, c = (i % COLS) + dc; return r < 0 || r >= ROWS || c < 0 || c >= COLS ? -1 : r * COLS + c; };
  const ALL_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]];
  const dirsOf = i => (strong(i) ? ALL_DIRS : ALL_DIRS.slice(0, 4));
  function newGame() {
    const board = new Array(ROWS * COLS).fill(-1);
    for (let i = 0; i < board.length; i++) {
      const r = Math.floor(i / COLS), c = i % COLS;
      if (r < 2) board[i] = 1; else if (r > 2) board[i] = 0;
      else if (c !== 4) board[i] = (c < 4 ? c % 2 === 0 : c % 2 === 1) ? 1 : 0;
    }
    return { board, turn: 0, winner: -1, reason: '', quiet: 0, plies: 0, chain: null };
  }
  const clone = g => ({ board: g.board.slice(), turn: g.turn, winner: g.winner, reason: g.reason, quiet: g.quiet, plies: g.plies, chain: g.chain ? { pos: g.chain.pos, visited: g.chain.visited.slice(), dir: g.chain.dir.slice(), taken: g.chain.taken } : null });
  const line = (b, start, dr, dc, foe) => { const out = []; for (let k = start; k >= 0 && b[k] === foe; k = at(k, dr, dc)) out.push(k); return out; };
  // The capture steps of the stone at f: {from, to, dir, kind: 'A' approach | 'W' withdrawal, caps}.
  function capturesFrom(g, f, chain) {
    const b = g.board, p = b[f], foe = 1 - p, out = [];
    for (const [dr, dc] of dirsOf(f)) {
      const t = at(f, dr, dc); if (t < 0 || b[t] !== -1) continue;
      if (chain && (chain.visited.includes(t) || (chain.dir[0] === dr && chain.dir[1] === dc))) continue;
      const a = at(t, dr, dc), w = at(f, -dr, -dc);
      if (a >= 0 && b[a] === foe) out.push({ from: f, to: t, dir: [dr, dc], kind: 'A', caps: line(b, a, dr, dc, foe) });
      if (w >= 0 && b[w] === foe) out.push({ from: f, to: t, dir: [dr, dc], kind: 'W', caps: line(b, w, -dr, -dc, foe) });
    }
    return out;
  }
  // The steps the player may take now: in the middle of a capturing run, only its stone's captures;
  // otherwise every capture if there is one, else every plain move ('P').
  function steps(g) {
    if (g.chain) return capturesFrom(g, g.chain.pos, g.chain);
    const b = g.board, p = g.turn; let caps = [];
    for (let i = 0; i < b.length; i++) if (b[i] === p) caps = caps.concat(capturesFrom(g, i, null));
    if (caps.length) return caps;
    const out = [];
    for (let i = 0; i < b.length; i++) if (b[i] === p) for (const [dr, dc] of dirsOf(i)) { const t = at(i, dr, dc); if (t >= 0 && b[t] === -1) out.push({ from: i, to: t, dir: [dr, dc], kind: 'P', caps: [] }); }
    return out;
  }
  const count = (g, p) => g.board.reduce((s, v) => s + (v === p ? 1 : 0), 0);
  // Plays one step. A capture opens (or continues) a run; the turn ends by itself when no capture can follow.
  function step(g, s) {
    const b = g.board, p = b[s.from];
    b[s.to] = p; b[s.from] = -1; for (const c of s.caps) b[c] = -1;
    if (s.kind === 'P') { endTurn(g, false); return; }
    g.chain = { pos: s.to, visited: (g.chain ? g.chain.visited : [s.from]).concat(s.to), dir: s.dir.slice(), taken: (g.chain ? g.chain.taken : 0) + s.caps.length };
    if (!count(g, 1 - p)) { endTurn(g, true); return; }
    if (!capturesFrom(g, s.to, g.chain).length) endTurn(g, true);
  }
  // Ends the turn (the player stops, or nothing more to take).
  function endTurn(g, captured) {
    const p = g.turn; g.chain = null; g.turn = 1 - p; g.plies++;
    g.quiet = captured ? 0 : g.quiet + 1;
    if (!count(g, 1 - p)) { g.winner = p; g.reason = 'none'; }
    else if (!steps(g).length) { g.winner = p; g.reason = 'blocked'; }
    else if (g.quiet >= QUIET) { g.winner = 2; g.reason = 'quiet'; }
  }
  const stop = g => { if (g.chain) endTurn(g, true); };
  // Every whole turn from here, as lists of steps. With all=false only the runs that go as far as they can.
  function turns(g, all = true) {
    const out = [];
    (function rec(h, seq) {
      for (const s of steps(h)) {
        const t = clone(h); step(t, s); const sq = seq.concat([s]);
        if (t.chain) { if (all) out.push(sq); rec(t, sq); } else out.push(sq);
      }
    })(g, []);
    return out;
  }
  function playTurn(g, seq) { for (const s of seq) step(g, s); stop(g); }
  // ---- The computer's three levels ------------------------------------------------------------------
  const pick = (list, rnd) => list[Math.floor(rnd() * list.length)];
  const taken = seq => seq.reduce((n, s) => n + s.caps.length, 0);
  // Débutant: a random first step, then goes on taking at random but stops half the time.
  function moveBeginner(g, rnd) {
    const t = clone(g), seq = [];
    let s = pick(steps(t), rnd); seq.push(s); step(t, s);
    while (t.chain && rnd() < 0.5) { s = pick(steps(t), rnd); seq.push(s); step(t, s); }
    return seq;
  }
  // Malin: the run that takes the most stones.
  function moveClever(g, rnd) {
    let best = -1, opts = [];
    for (const seq of turns(g, false)) { const n = taken(seq) + rnd() * 0.5; if (n > best) { best = n; opts = [seq]; } }
    return opts[0];
  }
  // Expert: looks three turns ahead (alpha-beta over whole runs) on the stones each side has left.
  const evaluate = (g, p) => (g.winner === p ? 1000 : g.winner === 1 - p ? -1000 : g.winner === 2 ? 0 : count(g, p) - count(g, 1 - p));
  function search(g, depth, alpha, beta, p) {
    if (depth === 0 || g.winner >= 0) return evaluate(g, p);
    const ts = turns(g, false);
    if (g.turn === p) { let v = -Infinity; for (const seq of ts) { const t = clone(g); playTurn(t, seq); v = Math.max(v, search(t, depth - 1, alpha, beta, p)); alpha = Math.max(alpha, v); if (alpha >= beta) break; } return v; }
    let v = Infinity; for (const seq of ts) { const t = clone(g); playTurn(t, seq); v = Math.min(v, search(t, depth - 1, alpha, beta, p)); beta = Math.min(beta, v); if (alpha >= beta) break; } return v;
  }
  function moveExpert(g, rnd) {
    const ts = turns(g, false); if (ts.length === 1) return ts[0];
    const scored = ts.map(seq => ({ seq, n: taken(seq) })).sort((a, b) => b.n - a.n); // best runs first, for faster cut-offs
    let best = -Infinity, opt = null;
    for (const { seq } of scored) { const t = clone(g); playTurn(t, seq); const v = search(t, 2, best, Infinity, g.turn) + rnd() * 0.4; if (v > best) { best = v; opt = seq; } }
    return opt;
  }
  const LEVELS = ['Débutant', 'Malin', 'Expert'];
  const MOVERS = [moveBeginner, moveClever, moveExpert];
  const api = { ROWS, COLS, QUIET, strong, at, dirsOf, newGame, clone, capturesFrom, steps, step, stop, endTurn, count, turns, playTurn, LEVELS, MOVERS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.FANORONA = api;
})();
