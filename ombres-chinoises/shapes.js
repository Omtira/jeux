// PROTOTYPE - NOT FOR PRODUCTION
// Question: Un joueur de tout âge prend-il plaisir à chercher, et l'animation de l'ombre récompense-t-elle assez pour donner envie de remplir le livre ?
// Date: 2026-12-02
// The tangram on a grid. Every piece sits in its "square tangram" orientations, so every corner
// lands on a whole grid point and every edge runs along the grid or a cell diagonal. The plane is
// then cut into quarter-cells (each unit cell split by its two diagonals), and every piece and
// every silhouette is an exact set of quarters: covering a silhouette is a set comparison.
(function () {
  'use strict';

  // ---- Pieces -------------------------------------------------------------------------------------
  // Canonical outlines (grid units, y down). The full square tangram is 4 by 4, area 16.
  const CANON = {
    L: [[0, 0], [4, 0], [2, 2]],          // large triangle, long side 4
    M: [[0, 0], [2, 0], [0, 2]],          // medium triangle, legs 2
    S: [[0, 0], [2, 0], [1, 1]],          // small triangle, long side 2
    Q: [[1, 0], [2, 1], [1, 2], [0, 1]],  // the square, as a diamond
    P: [[0, 0], [2, 0], [3, 1], [1, 1]],  // the parallelogram
  };
  const SET = ['L', 'L', 'M', 'S', 'S', 'Q', 'P']; // the seven pieces
  const AREA = { L: 4, M: 2, S: 1, Q: 2, P: 2 };

  const norm = pts => {
    const mx = Math.min(...pts.map(p => p[0])), my = Math.min(...pts.map(p => p[1]));
    return pts.map(p => [p[0] - mx, p[1] - my]);
  };
  const keyOf = pts => norm(pts).map(p => p.join(',')).sort().join(' ');
  // Orientations: quarter turns clockwise (x, y) -> (-y, x); the parallelogram also flips.
  // Each piece's list is ordered so that "turn" is index + 1 within the same flip.
  const ORIENT = {};
  for (const t in CANON) {
    const list = [], seen = new Set();
    for (const flip of t === 'P' ? [0, 1] : [0]) {
      let pts = CANON[t].map(p => flip ? [-p[0], p[1]] : p.slice());
      for (let k = 0; k < 4; k++) {
        const n = norm(pts), key = keyOf(n);
        if (!seen.has(key)) { seen.add(key); list.push({ pts: n, flip, turn: k }); }
        pts = pts.map(p => [-p[1], p[0]]);
      }
    }
    ORIENT[t] = list;
  }
  // Next orientation for a turn, and for a flip (the parallelogram only).
  function turned(t, o) {
    const L = ORIENT[t], cur = L[o], same = L.filter(x => x.flip === cur.flip);
    return L.indexOf(same[(same.indexOf(cur) + 1) % same.length]);
  }
  function flipped(t, o) {
    const L = ORIENT[t], cur = L[o];
    if (t !== 'P') return o;
    const other = L.filter(x => x.flip !== cur.flip);
    return L.indexOf(other[cur.turn % other.length]);
  }

  // ---- Quarters -------------------------------------------------------------------------------------
  // Quarter q of cell (i, j): 0 top, 1 right, 2 bottom, 3 left; each has a centroid inside it.
  const QC = [[0.5, 0.2], [0.8, 0.5], [0.5, 0.8], [0.2, 0.5]];
  const OFF = 32, SIZE = 96;
  const qkey = (i, j, q) => ((j + OFF) * SIZE + (i + OFF)) * 4 + q;
  const qcell = k => { const q = k % 4, c = (k - q) / 4; return [c % SIZE - OFF, Math.floor(c / SIZE) - OFF, q]; };
  function inPoly(x, y, poly) {
    let c = false;
    for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) {
      const [xa, ya] = poly[a], [xb, yb] = poly[b];
      if ((ya > y) !== (yb > y) && x < (xb - xa) * (y - ya) / (yb - ya) + xa) c = !c;
    }
    return c;
  }
  // The quarters covered by a set of polygons (even-odd, so a polygon inside another is a hole).
  function quarters(polys) {
    const all = polys.flat(), out = [];
    const x0 = Math.floor(Math.min(...all.map(p => p[0]))), x1 = Math.ceil(Math.max(...all.map(p => p[0])));
    const y0 = Math.floor(Math.min(...all.map(p => p[1]))), y1 = Math.ceil(Math.max(...all.map(p => p[1])));
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) for (let q = 0; q < 4; q++) {
      const x = i + QC[q][0], y = j + QC[q][1];
      let inside = false; for (const p of polys) if (inPoly(x, y, p)) inside = !inside;
      if (inside) out.push(qkey(i, j, q));
    }
    return out.sort((a, b) => a - b);
  }
  for (const t in ORIENT) for (const o of ORIENT[t]) {
    o.q = quarters([o.pts]).map(qcell); // [i, j, q] relative to the piece's corner
    o.w = Math.max(...o.pts.map(p => p[0])); o.h = Math.max(...o.pts.map(p => p[1]));
    o.cx = o.pts.reduce((s, p) => s + p[0], 0) / o.pts.length; o.cy = o.pts.reduce((s, p) => s + p[1], 0) / o.pts.length;
  }
  const placedQuarters = (t, o, x, y) => ORIENT[t][o].q.map(([i, j, q]) => qkey(i + x, j + y, q));
  const placedPoly = (t, o, x, y) => ORIENT[t][o].pts.map(p => [p[0] + x, p[1] + y]);

  // ---- Solver: exact cover of a silhouette's quarters by the seven pieces -----------------------------
  // The first uncovered quarter (in reading order) must be the smallest quarter of the piece that
  // covers it, so each step tries every piece and orientation anchored there.
  function solve(polys, limit = 1) {
    const target = quarters(polys), want = new Set(target), used = new Set(), sols = [];
    const left = { L: 2, M: 1, S: 2, Q: 1, P: 1 }, placed = [];
    const mins = {};
    for (const t in ORIENT) mins[t] = ORIENT[t].map(o => o.q.map(([i, j, q]) => qkey(i, j, q)).sort((a, b) => a - b));
    let nodes = 0;
    function go(from) {
      if (sols.length >= limit) return;
      let k = from; while (k < target.length && used.has(target[k])) k++;
      if (k === target.length) { sols.push(placed.slice()); return; }
      const goal = target[k];
      for (const t in left) {
        if (!left[t]) continue;
        ORIENT[t].forEach((o, oi) => {
          if (sols.length >= limit) return;
          const ks = mins[t][oi], shift = goal - ks[0]; // keys shift linearly with translation
          const placedKs = ks.map(x => x + shift);
          for (const x of placedKs) if (!want.has(x) || used.has(x)) return;
          const [ci, cj] = qcell(goal), [ai, aj] = qcell(ks[0] + qkey(0, 0, 0) - qkey(0, 0, 0));
          const ox = ci - (qcell(ks[0])[0]), oy = cj - (qcell(ks[0])[1]);
          void ai; void aj; nodes++;
          placedKs.forEach(x => used.add(x)); left[t]--; placed.push({ t, o: oi, x: ox, y: oy });
          go(k + 1);
          placed.pop(); left[t]++; placedKs.forEach(x => used.delete(x));
        });
      }
    }
    if (target.length === 64) go(0);
    return { target, solutions: sols, nodes };
  }

  const api = { CANON, SET, AREA, ORIENT, turned, flipped, quarters, qkey, qcell, placedQuarters, placedPoly, solve, inPoly };
  if (typeof module !== 'undefined') module.exports = api; else window.TANGRAM = api;
})();
