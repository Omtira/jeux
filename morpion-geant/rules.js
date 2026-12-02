// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les familles comprennent-elles la règle de l'envoi grâce à la partie d'essai, et prennent-elles plaisir à la jouer en stratège ?
// Date: 2026-12-02
// The rules of le Morpion géant and the computer's three levels. Cell m = board * 9 + cell, boards
// and cells numbered 0..8 left to right, top to bottom. The cell you play names the board the
// other player must play in next; a board already won or full lets them play anywhere.
(function () {
  'use strict';
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const newGame = () => ({ cells: new Array(81).fill(-1), small: new Array(9).fill(-1), next: -1, turn: 0, winner: -1, moves: 0 });
  const clone = g => ({ cells: g.cells.slice(), small: g.small.slice(), next: g.next, turn: g.turn, winner: g.winner, moves: g.moves });
  const lineWinner = (get) => { for (const [a, b, c] of LINES) { const v = get(a); if (v >= 0 && v < 2 && v === get(b) && v === get(c)) return v; } return -1; };
  // small[b]: -1 open, 0 or 1 won by that player, 2 full with no winner
  function legal(g) {
    if (g.winner >= 0) return [];
    const boards = g.next >= 0 && g.small[g.next] === -1 ? [g.next] : [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(b => g.small[b] === -1);
    const out = [];
    for (const b of boards) for (let c = 0; c < 9; c++) if (g.cells[b * 9 + c] < 0) out.push(b * 9 + c);
    return out;
  }
  function play(g, m) {
    const b = Math.floor(m / 9), c = m % 9, p = g.turn;
    g.cells[m] = p; g.moves++;
    let wonSmall = false;
    if (g.small[b] === -1) {
      if (lineWinner(i => g.cells[b * 9 + i]) === p) { g.small[b] = p; wonSmall = true; }
      else if ([...Array(9).keys()].every(i => g.cells[b * 9 + i] >= 0)) g.small[b] = 2;
    }
    if (lineWinner(i => g.small[i]) === p) g.winner = p;
    g.next = g.small[c] === -1 ? c : -1;
    g.turn = 1 - p;
    if (g.winner < 0 && !legal(g).length) g.winner = 2; // no move left: a draw
    return wonSmall;
  }
  // ---- Helpers for the computer ---------------------------------------------------------------------
  // Can player p win board b in one move?
  function threatens(g, b, p) {
    if (g.small[b] !== -1) return false;
    for (const [x, y, z] of LINES) { const v = [x, y, z].map(i => g.cells[b * 9 + i]); if (v.filter(q => q === p).length === 2 && v.includes(-1)) return true; }
    return false;
  }
  const pick = (list, rnd) => list[Math.floor(rnd() * list.length)];
  // Débutant: wins a small board when it can, else plays anywhere allowed.
  function moveBeginner(g, rnd) {
    const ms = legal(g), wins = ms.filter(m => { const t = clone(g); return play(t, m); });
    return wins.length ? pick(wins, rnd) : pick(ms, rnd);
  }
  // Malin: wins the game or a board, blocks, and never sends the other player where they can win a board.
  function moveClever(g, rnd) {
    const ms = legal(g), p = g.turn; let best = -Infinity, opts = [];
    for (const m of ms) {
      const t = clone(g), won = play(t, m);
      let s = 0;
      if (t.winner === p) s += 1000;
      if (won) s += 30;
      { const u = clone(g); u.turn = 1 - p; if (play(u, m)) s += 18; } // would the other player have won this board here? then it blocks
      if (t.next === -1) s -= 12; else if (threatens(t, t.next, 1 - p)) s -= 25;
      if (m % 9 === 4) s += 2;
      s += rnd() * 0.5;
      if (s > best) { best = s; opts = [m]; } else if (s === best) opts.push(m);
    }
    return pick(opts, rnd);
  }
  // Expert: looks four moves ahead (alpha-beta) with a board evaluation.
  const W_BOARD = [3, 2, 3, 2, 4, 2, 3, 2, 3];
  function evaluate(g, p) {
    if (g.winner === p) return 100000; if (g.winner === 1 - p) return -100000; if (g.winner === 2) return 0;
    let s = 0;
    for (let b = 0; b < 9; b++) {
      if (g.small[b] === p) s += 40 * W_BOARD[b]; else if (g.small[b] === 1 - p) s -= 40 * W_BOARD[b];
      else if (g.small[b] === -1) for (const line of LINES) {
        const v = line.map(i => g.cells[b * 9 + i]), mine = v.filter(q => q === p).length, theirs = v.filter(q => q === 1 - p).length;
        if (!theirs) s += [0, 1, 6][mine] * W_BOARD[b] || 0; if (!mine) s -= [0, 1, 6][theirs] * W_BOARD[b] || 0;
      }
    }
    for (const line of LINES) { // the big board's lines
      const v = line.map(i => g.small[i]), mine = v.filter(q => q === p).length, theirs = v.filter(q => q === 1 - p).length, dead = v.includes(2);
      if (!theirs && !dead) s += [0, 30, 160][mine] || 0; if (!mine && !dead) s -= [0, 30, 160][theirs] || 0;
    }
    if (g.next === -1) s += g.turn === p ? 20 : -20; // a free choice is worth something
    return s;
  }
  function search(g, depth, alpha, beta, p) {
    if (depth === 0 || g.winner >= 0) return evaluate(g, p);
    const ms = legal(g);
    if (g.turn === p) { let v = -Infinity; for (const m of ms) { const t = clone(g); play(t, m); v = Math.max(v, search(t, depth - 1, alpha, beta, p)); alpha = Math.max(alpha, v); if (alpha >= beta) break; } return v; }
    let v = Infinity; for (const m of ms) { const t = clone(g); play(t, m); v = Math.min(v, search(t, depth - 1, alpha, beta, p)); beta = Math.min(beta, v); if (alpha >= beta) break; } return v;
  }
  function moveExpert(g, rnd) {
    const ms = legal(g), p = g.turn, depth = ms.length > 20 ? 3 : 4; let best = -Infinity, opts = [];
    for (const m of ms) { const t = clone(g); play(t, m); const v = search(t, depth - 1, -Infinity, Infinity, p) + rnd() * 0.5; if (v > best) { best = v; opts = [m]; } }
    return opts[0];
  }
  const LEVELS = ['Débutant', 'Malin', 'Expert'];
  const MOVERS = [moveBeginner, moveClever, moveExpert];
  const api = { LINES, newGame, clone, legal, play, threatens, LEVELS, MOVERS, lineWinner };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.MORPION = api;
})();
