// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à une patience où tout se voit et où chaque donne se gagne en réfléchissant ?
// Date: 2026-12-02
// The rules of la Cellule libre (FreeCell) and a solver. A card is a number c: suit s = floor(c / 13)
// (0 spades, 1 hearts, 2 diamonds, 3 clubs; hearts and diamonds are red), rank r = c % 13 + 1.
// A game: cols (8 lists of cards, all face up), cells (4, a card or -1), found (4 counts), moves.
// A place is a column number 0-7, 'c0'-'c3' (a cell) or 'f' (the foundations).
(function () {
  'use strict';
  const CELLS = 4;
  const suit = c => Math.floor(c / 13), rank = c => (c % 13) + 1, red = c => suit(c) === 1 || suit(c) === 2;
  function shuffled(seed) { // Fisher-Yates with mulberry32
    let s = seed | 0; const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const d = []; for (let c = 0; c < 52; c++) d.push(c);
    for (let i = 51; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
    return d;
  }
  function deal(seed) {
    const d = shuffled(seed + 7919), cols = [[], [], [], [], [], [], [], []]; // another shuffle than la Patience's for the same number
    d.forEach((c, i) => cols[i % 8].push(c));
    return { cols, cells: new Array(CELLS).fill(-1), found: [0, 0, 0, 0], moves: 0, seed };
  }
  const clone = g => ({ cols: g.cols.map(col => col.slice()), cells: g.cells.slice(), found: g.found.slice(), moves: g.moves, seed: g.seed });
  const fits = (c, onto) => rank(onto) === rank(c) + 1 && red(onto) !== red(c);
  const toFound = (found, c) => found[suit(c)] === rank(c) - 1;
  const won = g => g.found.every(n => n === 13);
  const freeCells = g => g.cells.filter(c => c < 0).length;
  const emptyCols = g => g.cols.filter(col => !col.length).length;
  // How many cards may move as one run: (free cells + 1) × 2 ^ (empty columns, not counting the one it goes to).
  const maxRun = (g, toEmpty) => (freeCells(g) + 1) * Math.pow(2, emptyCols(g) - (toEmpty ? 1 : 0));
  // Is the run of column a from index k in order (each card one lower, the other colour)?
  const ordered = (col, k) => { for (let i = k + 1; i < col.length; i++) if (!fits(col[i], col[i - 1])) return false; return true; };
  function cardsAt(g, from, k) {
    if (typeof from === 'string' && from[0] === 'c') { const c = g.cells[+from[1]]; return c >= 0 ? [c] : []; }
    const col = g.cols[from]; if (!col || k < 0 || k >= col.length || !ordered(col, k)) return [];
    return col.slice(k);
  }
  function canMove(g, from, k, to) {
    const cs = cardsAt(g, from, k); if (!cs.length || from === to) return false;
    if (to === 'f') return cs.length === 1 && toFound(g.found, cs[0]);
    if (typeof to === 'string' && to[0] === 'c') { if (cs.length !== 1) return false; return to === 'c' ? freeCells(g) > 0 : g.cells[+to[1]] < 0; }
    const col = g.cols[to];
    if (col.length && !fits(cs[0], col[col.length - 1])) return false;
    return cs.length <= maxRun(g, !col.length);
  }
  function move(g, from, k, to) {
    const cs = cardsAt(g, from, k);
    if (typeof from === 'string') g.cells[+from[1]] = -1; else g.cols[from].splice(k);
    if (to === 'f') g.found[suit(cs[0])]++;
    else if (typeof to === 'string') g.cells[to === 'c' ? g.cells.indexOf(-1) : +to[1]] = cs[0];
    else for (const c of cs) g.cols[to].push(c);
    g.moves++;
  }
  // A card no other card will ever need: both foundations of the other colour already hold its rank minus one.
  const useless = (g, c) => { const r = rank(c), other = red(c) ? [0, 3] : [1, 2]; return toFound(g.found, c) && (r <= 2 || other.every(s => g.found[s] >= r - 1)); };
  // Sends up every useless card, one after another; returns them, for the game to show.
  function autoUp(g) {
    const out = [];
    for (let again = true; again;) {
      again = false;
      for (let i = 0; i < CELLS; i++) { const c = g.cells[i]; if (c >= 0 && useless(g, c)) { g.cells[i] = -1; g.found[suit(c)]++; out.push({ c, from: 'c' + i }); again = true; } }
      for (let a = 0; a < 8; a++) { const col = g.cols[a]; if (col.length && useless(g, col[col.length - 1])) { const c = col.pop(); g.found[suit(c)]++; out.push({ c, from: a }); again = true; } }
    }
    return out;
  }
  // Everything left can go up by itself: no column holds a card above a lower one.
  const canFinish = g => !won(g) && g.cols.every(col => ordered(col, 0) || col.every((c, i) => !i || rank(c) < rank(col[i - 1])));
  // ---- The solver: best-first search over whole positions ------------------------------------
  // Moves are {from, k, to}; after each one the useless cards go up, as in the game.
  function moves(g) {
    const out = [], free = g.cells.indexOf(-1);
    for (let i = 0; i < CELLS; i++) {
      const c = g.cells[i]; if (c < 0) continue;
      if (toFound(g.found, c)) out.push({ from: 'c' + i, k: 0, to: 'f' });
      let emptyDone = false;
      for (let b = 0; b < 8; b++) { const col = g.cols[b]; if (!col.length) { if (!emptyDone) { out.push({ from: 'c' + i, k: 0, to: b }); emptyDone = true; } } else if (fits(c, col[col.length - 1])) out.push({ from: 'c' + i, k: 0, to: b }); }
    }
    for (let a = 0; a < 8; a++) {
      const col = g.cols[a]; if (!col.length) continue;
      const top = col[col.length - 1];
      if (toFound(g.found, top)) out.push({ from: a, k: col.length - 1, to: 'f' });
      let s = col.length - 1; while (s > 0 && fits(col[s], col[s - 1])) s--;
      for (let b = 0; b < 8; b++) {
        if (b === a) continue; const dst = g.cols[b];
        if (!dst.length) { // to an empty column: the longest run that may go, unless it is the whole column
          let k = Math.max(s, col.length - maxRun(g, true)); if (k === 0) { if (col.length === 1) continue; k = 1; } if (b === g.cols.findIndex(x => !x.length)) out.push({ from: a, k, to: b });
          continue;
        }
        for (let k = s; k < col.length; k++) if (fits(col[k], dst[dst.length - 1]) && col.length - k <= maxRun(g, false)) out.push({ from: a, k, to: b });
      }
      if (free >= 0) out.push({ from: a, k: col.length - 1, to: 'c' + free });
    }
    return out;
  }
  const key = g => g.cols.map(col => col.join('.')).sort().join('|') + '#' + g.cells.filter(c => c >= 0).sort((x, y) => x - y).join('.') + '#' + g.found.join('');
  function score(g) { // lower is closer to a win
    let h = 3 * (52 - g.found.reduce((s, n) => s + n, 0));
    for (let s = 0; s < 4; s++) { // the next card each foundation needs, and how deep it lies
      if (g.found[s] === 13) continue; const c = s * 13 + g.found[s];
      for (const col of g.cols) { const i = col.indexOf(c); if (i >= 0) { h += 2 * (col.length - 1 - i); break; } }
    }
    for (const col of g.cols) { let s = col.length - 1; while (s > 0 && fits(col[s], col[s - 1])) s--; h += s; } // cards not yet in order
    h += 2 * (CELLS - freeCells(g)) - 3 * emptyCols(g);
    return h;
  }
  function solve(g0, limit = 200000) {
    const start = clone(g0); autoUp(start);
    const seen = new Map(), heap = [];
    const push = n => { heap.push(n); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p].f <= heap[i].f) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l].f < heap[m].f) m = l; if (r < heap.length && heap[r].f < heap[m].f) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    const k0 = key(start); seen.set(k0, true);
    push({ g: start, f: score(start), parent: null, move: null, depth: 0 });
    let nodes = 0;
    while (heap.length && nodes < limit) {
      const n = pop(); nodes++;
      if (won(n.g)) { const path = []; for (let x = n; x.parent; x = x.parent) path.push(x.move); return { ok: true, moves: path.reverse(), nodes }; }
      for (const m of moves(n.g)) {
        const t = clone(n.g); move(t, m.from, m.k, m.to); autoUp(t);
        const k = key(t); if (seen.has(k)) continue; seen.set(k, true);
        push({ g: t, f: score(t) + n.depth * 0.05, parent: n, move: m, depth: n.depth + 1 });
      }
    }
    return { ok: false, moves: null, nodes };
  }
  const api = { CELLS, suit, rank, red, shuffled, deal, clone, fits, toFound, won, freeCells, emptyCols, maxRun, ordered, cardsAt, canMove, move, autoUp, useless, canFinish, solve };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.CELLULE = api;
})();
