// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les familles comprennent-elles le jeu grâce à la partie d'essai, et ont-elles envie de rejouer contre l'ordinateur ou entre elles ?
// Date: 2026-12-02
// The rules of la Pipopipette and the computer's three levels. A board of W by H boxes has
// horizontal edges (H+1 rows of W) then vertical edges (H rows of W+1). Playing the 4th side of
// a box wins it for the player, who then plays again.
(function () {
  'use strict';
  function makeBoard(W, H) {
    const edges = [], boxes = [];
    for (let r = 0; r <= H; r++) for (let c = 0; c < W; c++) edges.push({ kind: 'h', r, c, boxes: [] });
    for (let r = 0; r < H; r++) for (let c = 0; c <= W; c++) edges.push({ kind: 'v', r, c, boxes: [] });
    const hIdx = (r, c) => r * W + c, vIdx = (r, c) => (H + 1) * W + r * (W + 1) + c;
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      const b = boxes.length, sides = [hIdx(r, c), hIdx(r + 1, c), vIdx(r, c), vIdx(r, c + 1)];
      boxes.push({ r, c, sides });
      for (const e of sides) edges[e].boxes.push(b);
    }
    return { W, H, edges, boxes };
  }
  function newGame(W, H) { const B = makeBoard(W, H); return { B, drawn: new Array(B.edges.length).fill(-1), owner: new Array(B.boxes.length).fill(-1), turn: 0, score: [0, 0], moves: 0 }; }
  const sidesOf = (g, b) => g.B.boxes[b].sides.reduce((n, e) => n + (g.drawn[e] >= 0 ? 1 : 0), 0);
  const free = g => g.drawn.map((v, e) => v < 0 ? e : -1).filter(e => e >= 0);
  const over = g => g.owner.every(o => o >= 0);
  const clone = g => ({ B: g.B, drawn: g.drawn.slice(), owner: g.owner.slice(), turn: g.turn, score: g.score.slice(), moves: g.moves });
  // Play an edge; returns the boxes it closed (the same player plays again when there are any).
  function play(g, e) {
    if (g.drawn[e] >= 0) return null;
    g.drawn[e] = g.turn; g.moves++;
    const closed = g.B.edges[e].boxes.filter(b => sidesOf(g, b) === 4);
    for (const b of closed) { g.owner[b] = g.turn; g.score[g.turn]++; }
    if (!closed.length) g.turn = 1 - g.turn;
    return closed;
  }
  const completes = (g, e) => g.B.edges[e].boxes.some(b => sidesOf(g, b) === 3);
  const isSafe = (g, e) => g.B.edges[e].boxes.every(b => sidesOf(g, b) < 2); // gives no box a 3rd side
  // How many boxes the other player can take at once after we play e (they capture greedily).
  function giveaway(g, e) {
    const t = clone(g); play(t, e);
    let n = 0, guard = 200;
    while (!over(t) && guard--) { const c = free(t).find(x => completes(t, x)); if (c === undefined) break; n += play(t, c).length; }
    return n;
  }
  const pick = (list, rnd) => list[Math.floor(rnd() * list.length)];
  // ---- The computer's three levels ------------------------------------------------------------------
  // Débutant: takes any box offered, else plays at random (half the time it avoids giving a box).
  function moveBeginner(g, rnd) {
    const f = free(g), cap = f.filter(e => completes(g, e));
    if (cap.length) return pick(cap, rnd);
    const safe = f.filter(e => isSafe(g, e));
    return safe.length && rnd() < 0.5 ? pick(safe, rnd) : pick(f, rnd);
  }
  // Malin: takes boxes, never gives one while a safe move exists, then gives away as few as it can.
  function moveClever(g, rnd) {
    const f = free(g), cap = f.filter(e => completes(g, e));
    if (cap.length) return pick(cap, rnd);
    const safe = f.filter(e => isSafe(g, e));
    if (safe.length) return pick(safe, rnd);
    let best = Infinity, opts = [];
    for (const e of f) { const n = giveaway(g, e); if (n < best) { best = n; opts = [e]; } else if (n === best) opts.push(e); }
    return pick(opts, rnd);
  }
  // Expert: like Malin, but in the end game it keeps control: when taking a chain would leave it
  // to open the next long chain, it leaves the last two boxes (a "double-dealing" move) so the
  // other player has to open the next chain; and it hands out 2-chains so they cannot do the same.
  function moveExpert(g, rnd) {
    const f = free(g), cap = f.filter(e => completes(g, e));
    if (cap.length) {
      const dd = doubleDeal(g);
      if (dd >= 0) return dd;
      return pick(cap, rnd);
    }
    const safe = f.filter(e => isSafe(g, e));
    if (safe.length) return pick(safe, rnd);
    let best = Infinity, opts = [];
    for (const e of f) {
      const n = giveaway(g, e), t = clone(g); play(t, e);
      const threes = t.owner.filter((o, b) => o < 0 && sidesOf(t, b) === 3).length; // hard-hearted handouts first
      const score = n * 10 - threes;
      if (score < best) { best = score; opts = [e]; } else if (score === best) opts.push(e);
    }
    return pick(opts, rnd);
  }
  // The double-dealing move, when it pays: exactly one box can be taken (A), its missing side leads
  // into B, the last box of the chain; boxes are left to fight for after; and no safe move remains.
  function doubleDeal(g) {
    const open = g.owner.map((o, b) => o < 0 ? b : -1).filter(b => b >= 0);
    const threes = open.filter(b => sidesOf(g, b) === 3);
    if (threes.length !== 1) return -1;
    const A = threes[0], s = g.B.boxes[A].sides.find(e => g.drawn[e] < 0);
    const Bx = g.B.edges[s].boxes.find(b => b !== A);
    if (Bx === undefined || g.owner[Bx] >= 0 || sidesOf(g, Bx) !== 2) return -1;
    const t = g.B.boxes[Bx].sides.find(e => e !== s && g.drawn[e] < 0);
    const C = g.B.edges[t].boxes.find(b => b !== Bx);
    if (C !== undefined && sidesOf(g, C) >= 2) return -1; // B is not the end of the chain
    // after the handout, what is left must be worth more than the 2 boxes given
    const rest = open.length - 2;
    if (rest < 3) return -1;
    const after = clone(g); after.drawn[t] = after.turn; after.drawn[s] = 1 - after.turn; // both boxes taken by the other
    if (free(after).some(e => isSafe(after, e))) return -1; // the game is not in its chain end yet
    return t;
  }
  const LEVELS = ['Débutant', 'Malin', 'Expert'];
  const MOVERS = [moveBeginner, moveClever, moveExpert];
  const api = { makeBoard, newGame, play, free, over, clone, sidesOf, completes, isSafe, giveaway, LEVELS, MOVERS, doubleDeal };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.PIPO = api;
})();
