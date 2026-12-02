// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les joueurs de tout âge trouvent-ils plaisir à chercher l'ordre des touches, et la guirlande donne-t-elle envie de continuer ?
// Date: 2026-12-02
// The 15 gardens and their solver. A map is rows of: '.' no lantern, 'o' a round lantern (itself
// and its 4 neighbours across), 'x' a diamond lantern (itself and its 4 diagonal neighbours),
// '*' a star lantern (only itself). Each level starts from a garden all lit, then real touches
// (the scramble) turn some off, so it can always be lit again. The solver works in GF(2): a
// touch twice is no touch, so the answer is a set of lanterns, and it finds the smallest one.
(function () {
  'use strict';
  const CHAPTERS = ['Le jardin', 'Les allées', 'Les lanternes magiques'];
  // scramble: how many different lanterns are touched from the lit garden, and the seed that picks them
  const LEVELS = [
    // ---- Le jardin: the cross rule
    { name: 'Trois lanternes', chapter: 0, map: ['ooo'], scramble: [1] },
    { name: 'Le petit carré', chapter: 0, map: ['ooo', 'ooo', 'ooo'], scramble: [4] },
    { name: 'Deux étincelles', chapter: 0, map: ['ooo', 'ooo', 'ooo'], scramble: [0, 8] },
    { name: 'Le grand carré', chapter: 0, map: ['oooo', 'oooo', 'oooo', 'oooo'], count: 3, seed: 7 },
    { name: 'La pelouse', chapter: 0, map: ['ooooo', 'ooooo', 'ooooo', 'ooooo', 'ooooo'], count: 4, seed: 11 },
    // ---- Les allées: gardens with holes
    { name: 'La croisée', chapter: 1, map: ['..o..', '..o..', 'ooooo', '..o..', '..o..'], count: 3, seed: 5 },
    { name: 'La ronde', chapter: 1, map: ['ooo', 'o.o', 'ooo'], count: 2, seed: 3 },
    { name: 'L\'escalier', chapter: 1, map: ['o....', 'oo...', 'ooo..', 'oooo.', 'ooooo'], count: 4, seed: 13 },
    { name: 'Le losange', chapter: 1, map: ['..o..', '.ooo.', 'ooooo', '.ooo.', '..o..'], count: 4, seed: 17 },
    { name: 'Le labyrinthe', chapter: 1, map: ['ooooo', 'o.o.o', 'ooooo', 'o.o.o', 'ooooo'], count: 5, seed: 19 },
    // ---- Les lanternes magiques: diagonal and lonely lanterns
    { name: 'Le losange du milieu', chapter: 2, map: ['ooo', 'oxo', 'ooo'], count: 2, seed: 23 },
    { name: 'Les étoiles', chapter: 2, map: ['o*oo', 'oooo', 'oo*o', 'oooo'], count: 4, seed: 29 },
    { name: 'Le damier', chapter: 2, map: ['oxox', 'xoxo', 'oxox', 'xoxo'], count: 4, seed: 31 },
    { name: 'La fête', chapter: 2, map: ['ooxoo', 'o*o*o', 'xooox', 'o*o*o', 'ooxoo'], count: 5, seed: 37 },
    { name: 'La grande nuit', chapter: 2, map: ['oxooxo', 'oooooo', 'xo*oox', 'xoo*ox', 'oooooo', 'oxooxo'], count: 6, seed: 41 },
  ];
  // ---- Geometry ----------------------------------------------------------------------------------
  function cellsOf(L) { // the lanterns: index, row, column, kind
    const out = [];
    L.map.forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') out.push({ i: out.length, r, c, kind: ch === 'x' ? 'diag' : ch === '*' ? 'solo' : 'cross' }); }));
    return out;
  }
  function effects(L) { // for each lantern, the lanterns its touch toggles (itself first)
    const cells = cellsOf(L), at = new Map(cells.map(k => [k.r + ',' + k.c, k.i]));
    const OFF = { cross: [[-1, 0], [1, 0], [0, -1], [0, 1]], diag: [[-1, -1], [-1, 1], [1, -1], [1, 1]], solo: [] };
    return cells.map(k => [k.i, ...OFF[k.kind].map(([dr, dc]) => at.get((k.r + dr) + ',' + (k.c + dc))).filter(v => v !== undefined)]);
  }
  const press = (E, lit, j) => { for (const k of E[j]) lit[k] = !lit[k]; };
  function rngFrom(seed) { let s = seed | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // The touches that scramble a level: listed, or picked by its seed (different lanterns).
  function scrambleOf(L) {
    if (L.scramble) return L.scramble.slice();
    const n = cellsOf(L).length, rnd = rngFrom(L.seed), pick = new Set();
    while (pick.size < Math.min(L.count, n)) pick.add(Math.floor(rnd() * n));
    return [...pick];
  }
  function startOf(L) { const E = effects(L), lit = new Array(E.length).fill(true); for (const j of scrambleOf(L)) press(E, lit, j); return lit; }
  // The smallest set of touches that lights everything from `lit`, or null.
  function solve(L, lit) {
    const E = effects(L), n = E.length;
    const rows = []; // equation for each lantern k: sum of x_j over touches j that reach k = (k is off)
    for (let k = 0; k < n; k++) { const row = new Array(n + 1).fill(0); for (let j = 0; j < n; j++) if (E[j].includes(k)) row[j] = 1; row[n] = lit[k] ? 0 : 1; rows.push(row); }
    const pivots = []; let r = 0;
    for (let c = 0; c < n && r < n; c++) {
      let p = r; while (p < n && !rows[p][c]) p++;
      if (p === n) continue;
      [rows[r], rows[p]] = [rows[p], rows[r]];
      for (let q = 0; q < n; q++) if (q !== r && rows[q][c]) for (let k = c; k <= n; k++) rows[q][k] ^= rows[r][k];
      pivots.push(c); r++;
    }
    for (let q = r; q < n; q++) if (rows[q][n]) return null; // no way to light it
    const free = [...Array(n).keys()].filter(c => !pivots.includes(c));
    let best = null;
    for (let mask = 0; mask < (1 << free.length); mask++) {
      const x = new Array(n).fill(0);
      free.forEach((c, b) => { x[c] = (mask >> b) & 1; });
      pivots.forEach((c, i) => { let v = rows[i][n]; for (const f of free) if (rows[i][f] && x[f]) v ^= 1; x[c] = v; });
      const w = x.reduce((a, b) => a + b, 0);
      if (!best || w < best.w) best = { w, x };
    }
    return best.x.map((v, j) => v ? j : -1).filter(j => j >= 0);
  }
  const api = { CHAPTERS, LEVELS, cellsOf, effects, press, scrambleOf, startOf, solve };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.LANTERNES = api;
})();
