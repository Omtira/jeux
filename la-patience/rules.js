// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à revenir chaque jour pour une donne qu'ils savent gagnable ?
// Date: 2026-12-02
// The rules of la Patience (Klondike) and a solver. A card is a number c: suit s = floor(c / 13)
// (0 spades, 1 hearts, 2 diamonds, 3 clubs; hearts and diamonds are red), rank r = c % 13 + 1.
// A game: cols (7 lists of {c, up}), stock (top last), waste (top last), found (4 counts, one per
// suit), draw (1 or 3). Passes through the stock are unlimited.
// The solver sees the stock and the waste as one row D in drawing order, with p cards already in the
// waste: with draw d, the cards it can reach are D[p-1], D[p-1+d], ... and, after turning the waste
// over, D[d-1], D[2d-1], ...; the last card is always reachable. Playing D[i] removes it and leaves p = i.
(function () {
  'use strict';
  const suit = c => Math.floor(c / 13), rank = c => (c % 13) + 1, red = c => suit(c) === 1 || suit(c) === 2;
  function shuffled(seed) { // Fisher-Yates with mulberry32
    let s = seed | 0; const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const d = []; for (let c = 0; c < 52; c++) d.push(c);
    for (let i = 51; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
    return d;
  }
  function deal(seed, draw = 1) {
    const d = shuffled(seed), cols = [];
    let k = 0;
    for (let i = 0; i < 7; i++) { const col = []; for (let j = 0; j <= i; j++) col.push({ c: d[k++], up: j === i }); cols.push(col); }
    return { cols, stock: d.slice(k).reverse(), waste: [], found: [0, 0, 0, 0], draw, moves: 0, seed };
  }
  const clone = g => ({ cols: g.cols.map(col => col.map(x => ({ c: x.c, up: x.up }))), stock: g.stock.slice(), waste: g.waste.slice(), found: g.found.slice(), draw: g.draw, moves: g.moves, seed: g.seed });
  const fits = (c, onto) => rank(onto) === rank(c) + 1 && red(onto) !== red(c);           // onto a column card
  const toFound = (found, c) => found[suit(c)] === rank(c) - 1;                              // onto its foundation
  const won = g => g.found.every(n => n === 13);
  const flip = col => { if (col.length && !col[col.length - 1].up) { col[col.length - 1].up = true; return true; } return false; };
  // ---- The player's moves, as the game makes them -----------------------------------------------
  // Can the run of column `from` starting at index k (or the waste top, from = 'w'; or a foundation, from = 'f0'..'f3') go to `to` ('f' or a column number)?
  function cardsAt(g, from, k) {
    if (from === 'w') return g.waste.length ? [g.waste[g.waste.length - 1]] : [];
    if (typeof from === 'string' && from[0] === 'f') { const s = +from[1]; return g.found[s] ? [s * 13 + g.found[s] - 1] : []; }
    const col = g.cols[from]; if (k < 0 || k >= col.length || !col[k].up) return [];
    return col.slice(k).map(x => x.c);
  }
  function canMove(g, from, k, to) {
    const cs = cardsAt(g, from, k); if (!cs.length || from === to) return false;
    if (to === 'f') return cs.length === 1 && toFound(g.found, cs[0]) && !(typeof from === 'string' && from[0] === 'f');
    const col = g.cols[to];
    if (!col.length) return rank(cs[0]) === 13;
    const top = col[col.length - 1]; return top.up && fits(cs[0], top.c);
  }
  // Moves the cards; returns true when a hidden card turned over.
  function move(g, from, k, to) {
    const cs = cardsAt(g, from, k);
    if (from === 'w') g.waste.pop();
    else if (typeof from === 'string') g.found[+from[1]]--;
    else g.cols[from].splice(k);
    if (to === 'f') g.found[suit(cs[0])]++;
    else for (const c of cs) g.cols[to].push({ c, up: true });
    g.moves++;
    return typeof from === 'number' ? flip(g.cols[from]) : false;
  }
  // Draws from the stock, or turns the waste over when the stock is empty. Returns false when both are empty.
  function drawCards(g) {
    if (g.stock.length) { for (let i = 0; i < g.draw && g.stock.length; i++) g.waste.push(g.stock.pop()); g.moves++; return true; }
    if (g.waste.length) { g.stock = g.waste.reverse(); g.waste = []; g.moves++; return true; }
    return false;
  }
  const canFinish = g => !g.stock.length && !g.waste.length && g.cols.every(col => col.every(x => x.up));
  // ---- The solver --------------------------------------------------------------------------------
  // Its state: cols as {c, up}, D, p, found. Moves: {t: 'f', col} | {t: 'c', col, k, to} | {t: 's', i, to} ('f' or a column).
  function toSolver(g) { return { cols: g.cols.map(col => col.map(x => ({ c: x.c, up: x.up }))), D: g.waste.concat(g.stock.slice().reverse()), p: g.waste.length, found: g.found.slice(), draw: g.draw }; }
  function reach(S) {
    const n = S.D.length, d = S.draw, out = new Set(); if (!n) return [];
    if (d === 1) { for (let i = 0; i < n; i++) out.add(i); return [...out]; }
    if (S.p > 0) out.add(S.p - 1);
    for (let i = S.p - 1 + d; i < n; i += d) out.add(i);
    for (let i = d - 1; i < n; i += d) out.add(i);
    out.add(n - 1);
    return [...out];
  }
  const key = S => S.cols.map(col => col.map(x => (x.up ? x.c : 'x' + x.c)).join(',')).sort().join('|') + '#' + S.found.join(',') + '#' + S.D.join(',') + '@' + S.p;
  const sclone = S => ({ cols: S.cols.map(col => col.map(x => ({ c: x.c, up: x.up }))), D: S.D.slice(), p: S.p, found: S.found.slice(), draw: S.draw });
  function sapply(S, m) {
    let c;
    if (m.t === 's') { c = S.D[m.i]; S.D.splice(m.i, 1); S.p = m.i; }
    else if (m.t === 'f') { c = S.cols[m.col].pop().c; flip(S.cols[m.col]); }
    if (m.t === 'c') { const run = S.cols[m.col].splice(m.k); flip(S.cols[m.col]); for (const x of run) S.cols[m.to].push({ c: x.c, up: true }); return; }
    if (m.to === 'f' || m.t === 'f') S.found[suit(c)]++; else S.cols[m.to].push({ c, up: true });
  }
  // A foundation move that can never hurt: both foundations of the other colour already hold the card's rank minus one.
  const safe = (S, c) => { const r = rank(c), other = red(c) ? [0, 3] : [1, 2]; return r <= 2 || other.every(s => S.found[s] >= r - 1); };
  function smoves(S) {
    const out = [], hidden = col => col.findIndex(x => x.up);
    for (let a = 0; a < 7; a++) {
      const col = S.cols[a]; if (!col.length) continue;
      const top = col[col.length - 1].c;
      if (toFound(S.found, top)) out.push({ t: 'f', col: a, score: 100 + (col.length > 1 && !col[col.length - 2].up ? 50 : 0) });
      const h = hidden(col);
      for (let k = h; k < col.length; k++) {
        const c = col[k].c;
        for (let b = 0; b < 7; b++) {
          if (b === a) continue; const dst = S.cols[b];
          if (!dst.length) { if (rank(c) !== 13 || k === 0) continue; }
          else if (!fits(c, dst[dst.length - 1].c)) continue;
          if (k === h) out.push({ t: 'c', col: a, k, to: b, score: k > 0 ? 80 + k : (dst.length ? 5 : 1) });     // the whole run: reveals a card or empties the column
          else if (toFound(S.found, col[k - 1].c)) out.push({ t: 'c', col: a, k, to: b, score: 60 });           // part of a run, to free a card for its foundation
        }
      }
    }
    for (const i of reach(S)) {
      const c = S.D[i];
      if (toFound(S.found, c)) out.push({ t: 's', i, to: 'f', score: 70 });
      for (let b = 0; b < 7; b++) { const dst = S.cols[b]; if (dst.length ? fits(c, dst[dst.length - 1].c) : rank(c) === 13) out.push({ t: 's', i, to: b, score: 40 }); }
    }
    return out.sort((x, y) => y.score - x.score);
  }
  // Depth-first search with a memory of the positions seen. Returns the list of moves, or null (no solution found within `limit` positions).
  // `draw` may be 3 in a game drawing one: the cards a three-card draw reaches are reachable drawing one too,
  // so a solution found that way plays in either game, and the search has far fewer branches.
  function solve(g, limit = 200000, draw = g.draw) {
    const start = toSolver(g), seen = new Set(), path = [];
    start.draw = draw;
    let nodes = 0;
    function rec(S) {
      // the safe foundation moves are played at once
      for (;;) {
        let done = false;
        for (let a = 0; a < 7 && !done; a++) { const col = S.cols[a]; if (col.length && toFound(S.found, col[col.length - 1].c) && safe(S, col[col.length - 1].c)) { const m = { t: 'f', col: a }; sapply(S, m); path.push(m); done = true; } }
        if (!done) break;
      }
      if (S.found.every(n => n === 13)) return true;
      const k = key(S); if (seen.has(k)) return false; seen.add(k);
      if (++nodes > limit) return false;
      for (const m of smoves(S)) {
        const T = sclone(S), mark = path.length; sapply(T, m); path.push(m);
        if (rec(T)) return true;
        path.length = mark;
        if (nodes > limit) return false;
      }
      return false;
    }
    const ok = rec(sclone(start));
    return { ok, moves: ok ? path.slice() : null, nodes };
  }
  // The first real step of a solution: a plain move, or a draw when the card is still in the stock.
  function firstStep(g, m) {
    if (!m) return null;
    if (m.t === 'f') return { from: m.col, k: g.cols[m.col].length - 1, to: 'f' };
    if (m.t === 'c') return { from: m.col, k: m.k, to: m.to };
    if (m.i === g.waste.length - 1) return { from: 'w', k: 0, to: m.to };
    return { draw: true };
  }
  const api = { suit, rank, red, shuffled, deal, clone, fits, toFound, won, cardsAt, canMove, move, drawCards, canFinish, solve, firstStep, toSolver };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.PATIENCE = api;
})();
