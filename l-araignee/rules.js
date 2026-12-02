// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à monter de 1 à 4 enseignes sur des donnes qu'ils savent gagnables ?
// Date: 2026-12-02
// The rules of l'Araignée (Spider, two decks) and a solver. The 104 cards have ids 0-103; with n suits
// in play (1, 2 or 4), card id has rank id % 13 + 1 and suit SUITS[n][floor(id / 13) % n], so that
// every suit appears 104 / (13 n) times. A game: cols (10 lists of {id, up}), stock (ids, top last),
// done (the suits of the runs gone), n, moves. A run moves as one only when it is one suit, in order.
(function () {
  'use strict';
  const SUITS = { 1: [0], 2: [0, 1], 4: [0, 1, 2, 3] }; // spades; spades and hearts; all four
  const face = (n, id) => SUITS[n][Math.floor(id / 13) % n] * 13 + (id % 13); // the card drawn: suit × 13 + rank − 1
  const rank = id => (id % 13) + 1;
  const suit = c => Math.floor(c / 13); // the suit of a drawn face (0-51), as the card drawing reads it
  function shuffled(seed) {
    let s = (seed * 2654435761) | 0; const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const d = []; for (let i = 0; i < 104; i++) d.push(i);
    for (let i = 103; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
    return d;
  }
  function deal(seed, n = 1) {
    const d = shuffled(seed + n * 100003), cols = []; let k = 0;
    for (let i = 0; i < 10; i++) { const col = [], len = i < 4 ? 6 : 5; for (let j = 0; j < len; j++) col.push({ id: d[k++], up: j === len - 1 }); cols.push(col); }
    return { cols, stock: d.slice(k), done: [], doneIds: [], n, moves: 0, seed };
  }
  const clone = g => ({ cols: g.cols.map(col => col.map(x => ({ id: x.id, up: x.up }))), stock: g.stock.slice(), done: g.done.slice(), doneIds: g.doneIds.map(r => r.slice()), n: g.n, moves: g.moves, seed: g.seed });
  const suitOf = (g, id) => Math.floor(face(g.n, id) / 13);
  const follows = (g, a, b) => rank(a) === rank(b) - 1 && suitOf(g, a) === suitOf(g, b); // a sits on b in one suit
  // Is the run of column a from index k face up and one suit in order?
  function inRun(g, col, k) { if (k < 0 || k >= col.length || !col[k].up) return false; for (let i = k + 1; i < col.length; i++) if (!follows(g, col[i].id, col[i - 1].id)) return false; return true; }
  const runStart = (g, col) => { let s = col.length - 1; if (s < 0) return -1; while (s > 0 && col[s - 1].up && follows(g, col[s].id, col[s - 1].id)) s--; return s; };
  function canMove(g, from, k, to) {
    if (from === to) return false;
    const src = g.cols[from], dst = g.cols[to];
    if (!src || !dst || !inRun(g, src, k)) return false;
    if (!dst.length) return true;
    const top = dst[dst.length - 1]; return top.up && rank(top.id) === rank(src[k].id) + 1;
  }
  const flip = col => { if (col.length && !col[col.length - 1].up) { col[col.length - 1].up = true; return true; } return false; };
  // A whole suit, King down to Ace, on top of column a: it leaves. Returns its suit, or -1.
  function complete(g, a) {
    const col = g.cols[a]; if (col.length < 13) return -1;
    const k = col.length - 13; if (rank(col[k].id) !== 13 || !inRun(g, col, k)) return -1;
    const s = suitOf(g, col[k].id); g.doneIds.push(col.splice(k).map(x => x.id)); g.done.push(s); flip(col); return s;
  }
  // Moves the run; returns {flipped, gone} for the game to show.
  function move(g, from, k, to) {
    const run = g.cols[from].splice(k); for (const x of run) g.cols[to].push(x);
    const flipped = flip(g.cols[from]); g.moves++;
    const gone = complete(g, to);
    return { flipped, gone };
  }
  const canDeal = g => g.stock.length > 0 && g.cols.every(col => col.length > 0);
  // Ten cards from the reserve, one face up on each column. Returns the suits that left.
  function dealRow(g) {
    for (let i = 0; i < 10; i++) g.cols[i].push({ id: g.stock.pop(), up: true });
    g.moves++;
    const gone = []; for (let i = 0; i < 10; i++) { const s = complete(g, i); if (s >= 0) gone.push(s); }
    return gone;
  }
  const won = g => g.done.length === 8;
  // ---- The solver: best-first search over whole positions --------------------------------------
  // Moves: {from, k, to} or {deal: true}. It knows the hidden cards: it proves that a deal can be won.
  function moves(g) {
    const out = [], empty = g.cols.findIndex(col => !col.length);
    for (let a = 0; a < 10; a++) {
      const col = g.cols[a]; if (!col.length) continue;
      const s = runStart(g, col);
      for (let k = s; k < col.length; k++) {
        const c = col[k].id, below = k > 0 ? col[k - 1] : null;
        for (let b = 0; b < 10; b++) {
          if (b === a) continue; const dst = g.cols[b];
          if (!dst.length) { if (b === empty && k === s && k > 0) out.push({ from: a, k, to: b }); continue; }
          const top = dst[dst.length - 1]; if (!top.up || rank(top.id) !== rank(c) + 1) continue;
          const better = suitOf(g, top.id) === suitOf(g, c);                       // it joins a run of its own suit
          const frees = k === s && (!below || !below.up || rank(below.id) !== rank(c) + 1); // it uncovers or empties something
          if (better || (k === s && frees)) out.push({ from: a, k, to: b });
        }
      }
    }
    if (canDeal(g)) out.push({ deal: true });
    return out;
  }
  function apply(g, m) { if (m.deal) dealRow(g); else move(g, m.from, m.k, m.to); }
  // Two copies of a card are the same card: positions are compared by faces, not ids (hidden cards keep their ids, since they differ in what lies below).
  const key = g => g.cols.map(col => col.map(x => (x.up ? face(g.n, x.id) : '~' + x.id)).join('.')).sort().join('|') + '#' + g.stock.length;
  function score(g) { // lower is closer to a win
    let h = 60 * (8 - g.done.length) + 2 * g.stock.length;
    for (const col of g.cols) {
      if (!col.length) { h -= 6; continue; }
      for (let i = 0; i < col.length; i++) {
        if (!col[i].up) { h += 9; continue; }
        if (i > 0 && col[i - 1].up) h += follows(g, col[i].id, col[i - 1].id) ? -2 : rank(col[i].id) === rank(col[i - 1].id) - 1 ? 2 : 6; // a run of one suit is rewarded; a break is paid
      }
    }
    return h;
  }
  function solve(g0, limit = 200000) {
    const start = clone(g0), seen = new Set(), heap = [];
    const push = n => { heap.push(n); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p].f <= heap[i].f) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l].f < heap[m].f) m = l; if (r < heap.length && heap[r].f < heap[m].f) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    seen.add(key(start)); push({ g: start, f: score(start), parent: null, move: null, depth: 0 });
    let nodes = 0;
    while (heap.length && nodes < limit) {
      const n = pop(); nodes++;
      if (won(n.g)) { const path = []; for (let x = n; x.parent; x = x.parent) path.push(x.move); return { ok: true, moves: path.reverse(), nodes }; }
      for (const m of moves(n.g)) {
        const t = clone(n.g); apply(t, m);
        const k = key(t); if (seen.has(k)) continue; seen.add(k);
        push({ g: t, f: score(t) + n.depth * 0.02, parent: n, move: m, depth: n.depth + 1 });
      }
    }
    return { ok: false, moves: null, nodes };
  }
  const api = { SUITS, face, rank, suit, shuffled, deal, clone, suitOf, follows, inRun, runStart, canMove, move, canDeal, dealRow, won, complete, solve, moves, apply };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.ARAIGNEE = api;
})();
