// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à une patience courte où chaque paire se calcule, sur des donnes qu'ils savent gagnables ?
// Date: 2026-12-02
// The rules of la Pyramide and a solver. A card is a number c: suit floor(c / 13), rank c % 13 + 1.
// The pyramid has 28 places, row r (0-6) holding r + 1 cards; place p = r (r + 1) / 2 + i is covered
// by the two places below it, and free once both are gone. A game: pyr (28 cards, -1 when gone),
// stock (top last, its top card face up and playable), waste (top last, playable), passes (how many
// times the waste has been turned back into the stock; 2 at most, for 3 passes in all), moves.
// A source is 'p<place>', 's' (the stock's top) or 'w' (the waste's top).
(function () {
  'use strict';
  const PASSES = 3;
  const suit = c => Math.floor(c / 13), rank = c => (c % 13) + 1;
  const place = (r, i) => r * (r + 1) / 2 + i;
  const ROW = [], COL = []; for (let r = 0; r < 7; r++) for (let i = 0; i <= r; i++) { ROW.push(r); COL.push(i); }
  const children = p => (ROW[p] === 6 ? [] : [place(ROW[p] + 1, COL[p]), place(ROW[p] + 1, COL[p] + 1)]);
  function shuffled(seed) {
    let s = (seed * 40503 + 11) | 0; const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const d = []; for (let c = 0; c < 52; c++) d.push(c);
    for (let i = 51; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
    return d;
  }
  function deal(seed) { const d = shuffled(seed); return { pyr: d.slice(0, 28), stock: d.slice(28).reverse(), waste: [], passes: 0, moves: 0, seed }; }
  const clone = g => ({ pyr: g.pyr.slice(), stock: g.stock.slice(), waste: g.waste.slice(), passes: g.passes, moves: g.moves, seed: g.seed });
  const free = (g, p) => g.pyr[p] >= 0 && children(p).every(q => g.pyr[q] < 0);
  function cardAt(g, src) {
    if (src === 's') return g.stock.length ? g.stock[g.stock.length - 1] : -1;
    if (src === 'w') return g.waste.length ? g.waste[g.waste.length - 1] : -1;
    const p = +src.slice(1); return free(g, p) ? g.pyr[p] : -1;
  }
  // The cards that can be played now, as sources.
  function sources(g) { const out = []; for (let p = 0; p < 28; p++) if (free(g, p)) out.push('p' + p); if (g.stock.length) out.push('s'); if (g.waste.length) out.push('w'); return out; }
  const canPair = (g, a, b) => { if (a === b) return false; const x = cardAt(g, a), y = cardAt(g, b); return x >= 0 && y >= 0 && rank(x) + rank(y) === 13; };
  const canKing = (g, a) => { const x = cardAt(g, a); return x >= 0 && rank(x) === 13; };
  function take(g, src) { if (src === 's') return g.stock.pop(); if (src === 'w') return g.waste.pop(); const p = +src.slice(1), c = g.pyr[p]; g.pyr[p] = -1; return c; }
  function pair(g, a, b) { const x = take(g, a), y = take(g, b); g.moves++; return [x, y]; }
  function king(g, a) { const x = take(g, a); g.moves++; return [x]; }
  const canDraw = g => g.stock.length > 0;
  const canTurn = g => !g.stock.length && g.waste.length > 0 && g.passes < PASSES - 1;
  function draw(g) { g.waste.push(g.stock.pop()); g.moves++; }
  function turn(g) { g.stock = g.waste.reverse(); g.waste = []; g.passes++; g.moves++; }
  const won = g => g.pyr.every(c => c < 0);
  // ---- The solver: depth-first, with a memory of positions --------------------------------------
  // Moves: {pair: [a, b]} | {king: a} | {draw: true} | {turn: true}.
  function moves(g) {
    const src = sources(g), out = [];
    for (const a of src) if (canKing(g, a)) out.push({ king: a });
    for (let i = 0; i < src.length; i++) for (let j = i + 1; j < src.length; j++) if (canPair(g, src[i], src[j])) out.push({ pair: [src[i], src[j]] });
    out.sort((m, n) => score(n) - score(m));
    if (canDraw(g)) out.push({ draw: true }); else if (canTurn(g)) out.push({ turn: true });
    return out;
  }
  const score = m => (m.king ? 3 : 0) + (m.pair ? m.pair.filter(s => s[0] === 'p').length : 0); // the pyramid first
  function apply(g, m) { if (m.king) king(g, m.king); else if (m.pair) pair(g, m.pair[0], m.pair[1]); else if (m.draw) draw(g); else turn(g); }
  const key = g => g.pyr.map(c => (c < 0 ? 0 : 1)).join('') + '|' + g.waste.join('.') + '|' + g.stock.join('.') + '|' + g.passes;
  function solve(g0, limit = 300000) {
    const seen = new Set(), path = []; let nodes = 0;
    function rec(g) {
      if (won(g)) return true;
      const k = key(g); if (seen.has(k)) return false; seen.add(k);
      if (++nodes > limit) return false;
      for (const m of moves(g)) { const t = clone(g); apply(t, m); path.push(m); if (rec(t)) return true; path.pop(); if (nodes > limit) return false; }
      return false;
    }
    const ok = rec(clone(g0));
    return { ok, moves: ok ? path.slice() : null, nodes };
  }
  const api = { PASSES, suit, rank, place, ROW, COL, children, shuffled, deal, clone, free, cardAt, sources, canPair, canKing, pair, king, canDraw, canTurn, draw, turn, won, moves, apply, solve };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.PYRAMIDE = api;
})();
