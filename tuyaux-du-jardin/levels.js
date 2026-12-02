// PROTOTYPE - NOT FOR PRODUCTION
// Les 15 niveaux des Tuyaux du Jardin. Chaque niveau est construit À PARTIR D'UNE SOLUTION :
// un arbre de tuyaux part du puits et couvre la grille, chaque bout de branche devient une fleur,
// puis les tuyaux sont tournés au hasard. La solution existe donc par construction ;
// evidence/levels-proof.txt la vérifie en rejouant la solution avec la règle de victoire du jeu.
// Tout est déterministe : la même graine donne toujours le même niveau.
(function (root) {
  'use strict';
  // Openings: N=1, E=2, S=4, W=8.
  const N = 1, E = 2, S = 4, Wd = 8, DIRS = [[N, 0, -1, S], [E, 1, 0, Wd], [S, 0, 1, N], [Wd, -1, 0, E]];
  const rot = m => ((m << 1) | (m >> 3)) & 15; // a quarter turn clockwise

  const GARDENS = ['Le potager', 'Le verger', 'Le jardin de pierre'];
  // n: grid size · fill: share of cells the pipes cover · seed: the level's own randomness
  const SPECS = [ // n: grid size · fill: share of cells covered · flowers: branches from the well · seed
    { g: 0, n: 3, fill: 0.8, flowers: 2, seed: 101 }, { g: 0, n: 3, fill: 1.0, flowers: 2, seed: 102 }, { g: 0, n: 4, fill: 0.8, flowers: 3, seed: 103 },
    { g: 0, n: 4, fill: 0.9, flowers: 3, seed: 104 }, { g: 0, n: 4, fill: 1.0, flowers: 3, seed: 105 },
    { g: 1, n: 5, fill: 0.8, flowers: 3, seed: 201 }, { g: 1, n: 5, fill: 0.88, flowers: 4, seed: 202 }, { g: 1, n: 5, fill: 0.92, flowers: 4, seed: 203 },
    { g: 1, n: 5, fill: 1.0, flowers: 5, seed: 204 }, { g: 1, n: 5, fill: 1.0, flowers: 5, seed: 205 },
    { g: 2, n: 6, fill: 0.8, flowers: 4, seed: 301 }, { g: 2, n: 6, fill: 0.85, flowers: 5, seed: 302 }, { g: 2, n: 7, fill: 0.8, flowers: 5, seed: 303 },
    { g: 2, n: 7, fill: 0.85, flowers: 6, seed: 304 }, { g: 2, n: 7, fill: 0.9, flowers: 6, seed: 305 },
  ];

  function mulberry(seed) {
    let s = seed | 0;
    return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // Grow the tree as long winding branches: each branch starts at the well or at a pipe already
  // in the tree (making a T), walks until it has its share of cells, and ends in a flower.
  function growTree(n, wantFlowers, fill, rnd, maxDeg) {
    const cells = n * n, want = Math.max(4, Math.round(cells * fill));
    const mask = new Array(cells).fill(0), inTree = new Array(cells).fill(false);
    const src = Math.floor(n / 2) * n + Math.floor(rnd() * n);
    inTree[src] = true; let count = 1;
    const free = c => DIRS.filter(([, dx, dy]) => { const x = c % n + dx, y = Math.floor(c / n) + dy; return x >= 0 && y >= 0 && x < n && y < n && !inTree[y * n + x]; });
    for (let b = 0; b < wantFlowers; b++) {
      // where the branch starts: the well first, then a pipe with room beside it (never a flower)
      const starts = [];
      for (let c = 0; c < cells; c++) if (inTree[c] && free(c).length && (c === src || popcount(mask[c]) >= 2) && popcount(mask[c]) < maxDeg) starts.push(c);
      if (!starts.length) return null;
      let c = b === 0 ? src : starts[Math.floor(rnd() * starts.length)], lastBit = 0, len = 0;
      const share = Math.max(1, Math.round((want - count) / (wantFlowers - b)));
      while (len < share) {
        const opts = free(c);
        if (!opts.length) break;
        const straight = opts.find(o => o[0] === lastBit);
        const [bit, dx, dy, back] = straight && rnd() < 0.45 ? straight : opts[Math.floor(rnd() * opts.length)];
        const nc = (Math.floor(c / n) + dy) * n + (c % n + dx);
        mask[c] |= bit; mask[nc] |= back; inTree[nc] = true; count++; len++; c = nc; lastBit = bit;
      }
      if (len === 0) return null;
    }
    return { mask, inTree, src };
  }
  const popcount = m => (m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1) + ((m >> 3) & 1);

  function build(spec, index) {
    // retry with a derived seed until the tree has at least two flowers and the well branches out
    for (let attempt = 0; attempt < 200; attempt++) {
      const rnd = mulberry(spec.seed + attempt * 7919);
      const tree = growTree(spec.n, spec.flowers, spec.fill, rnd, spec.g >= 1 ? 4 : 3); // crosses from the orchard on
      if (!tree) continue;
      const { mask, inTree, src } = tree;
      const tiles = [];
      let flowers = 0;
      for (let i = 0; i < spec.n * spec.n; i++) {
        if (!inTree[i]) { tiles.push({ kind: spec.g === 2 ? 'stone' : 'grass', sol: 0, mask: 0 }); continue; }
        if (i === src) { tiles.push({ kind: 'well', sol: mask[i], mask: mask[i] }); continue; }
        if (popcount(mask[i]) === 1) { tiles.push({ kind: 'flower', sol: mask[i], mask: mask[i], petal: flowers++ % 4 }); continue; }
        tiles.push({ kind: 'pipe', sol: mask[i], mask: mask[i] });
      }
      if (flowers !== spec.flowers) continue; // exactly the flowers asked for
      if (spec.g >= 1 && !tiles.some(t => t.kind === 'pipe' && t.sol === 15)) continue; // the orchard and the stone garden have a cross
      // turn the pipes: most of them start wrong
      let par = 0;
      for (const t of tiles) {
        if (t.kind !== 'pipe') continue;
        let k = 0, m = t.sol;
        for (let tries = 0; tries < 6; tries++) { k = Math.floor(rnd() * 4); m = t.sol; for (let r = 0; r < k; r++) m = rot(m); if (m !== t.sol || rnd() < 0.15) break; }
        t.mask = m;
        par += cwTurns(m, t.sol); // counted the way a tap turns (clockwise): fair on a phone, easy with right-click
      }
      if (par < 2) continue;
      return { index, garden: spec.g, gardenName: GARDENS[spec.g], n: spec.n, strict: spec.g === 2, tiles, par, flowers };
    }
    throw new Error('no level for seed ' + spec.seed);
  }
  // clockwise quarter turns that bring mask m onto mask target
  function cwTurns(m, target) { let x = m; for (let k = 0; k < 4; k++) { if (x === target) return k; x = rot(x); } return 0; }
  // the fewest quarter turns, either way, that bring mask m onto mask target
  function turnsTo(m, target) {
    let best = 9, x = m;
    for (let k = 0; k < 4; k++) { if (x === target) best = Math.min(best, k, 4 - k === 4 ? 0 : 4 - k); x = rot(x); }
    return best;
  }

  // The game's rule: water flows from the well through openings that face each other.
  // Won when every flower is watered and, in a strict garden, no watered pipe opens onto nothing.
  function flow(level, masks) {
    const n = level.n, wet = new Array(n * n).fill(false), src = level.tiles.findIndex(t => t.kind === 'well');
    const dist = new Array(n * n).fill(-1), q = [src]; wet[src] = true; dist[src] = 0;
    let leaks = 0;
    while (q.length) {
      const c = q.shift(), x = c % n, y = Math.floor(c / n);
      for (const [bit, dx, dy, back] of DIRS) {
        if (!(masks[c] & bit)) continue;
        const nx = x + dx, ny = y + dy, nc = ny * n + nx;
        if (nx < 0 || ny < 0 || nx >= n || ny >= n || !(masks[nc] & back)) { leaks++; continue; }
        if (!wet[nc]) { wet[nc] = true; dist[nc] = dist[c] + 1; q.push(nc); }
      }
    }
    const flowers = level.tiles.map((t, i) => t.kind === 'flower' ? i : -1).filter(i => i >= 0);
    const watered = flowers.filter(i => wet[i]).length;
    const won = watered === flowers.length && (!level.strict || leaks === 0);
    return { wet, dist, leaks, watered, total: flowers.length, won };
  }

  const LEVELS = SPECS.map(build);
  const api = { LEVELS, GARDENS, rot, flow, turnsTo, DIRS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TUYAUX = api;
})(typeof window !== 'undefined' ? window : globalThis);
