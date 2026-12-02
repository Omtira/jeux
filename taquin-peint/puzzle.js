// PROTOTYPE - NOT FOR PRODUCTION
// La logique du taquin, partagée par le jeu et par la preuve (evidence/levels-proof.txt).
// Une grille n×n est une liste : la case i contient la tuile board[i] ; la tuile n²-1 est la case vide.
// Le mélange part du tableau rangé et joue de VRAIS coups : il est donc toujours soluble.
(function (root) {
  'use strict';
  // painting: index in PAINTINGS · n: grid size · steps: moves in the shuffle · seed: its randomness
  const LEVELS = [
    { painting: 0, n: 3, steps: 18, seed: 11 }, { painting: 1, n: 3, steps: 24, seed: 12 },
    { painting: 2, n: 3, steps: 30, seed: 13 }, { painting: 3, n: 3, steps: 36, seed: 14 },
    { painting: 4, n: 4, steps: 40, seed: 21 }, { painting: 5, n: 4, steps: 55, seed: 22 },
    { painting: 6, n: 4, steps: 70, seed: 23 }, { painting: 7, n: 4, steps: 80, seed: 24 },
    { painting: 8, n: 5, steps: 90, seed: 31 }, { painting: 9, n: 5, steps: 110, seed: 32 },
    { painting: 10, n: 5, steps: 130, seed: 33 }, { painting: 11, n: 5, steps: 150, seed: 34 },
  ];
  const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  function mulberry(seed) {
    let s = seed | 0;
    return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const solvedBoard = n => Array.from({ length: n * n }, (_, i) => i);
  const emptyOf = (board, n) => board.indexOf(n * n - 1);
  const isSolved = board => board.every((t, i) => t === i);
  // Move the tile at cell p into the empty cell, if they touch. Returns true when it moved.
  function slide(board, n, p) {
    const e = emptyOf(board, n), px = p % n, py = Math.floor(p / n), ex = e % n, ey = Math.floor(e / n);
    if (Math.abs(px - ex) + Math.abs(py - ey) !== 1) return false;
    [board[p], board[e]] = [board[e], board[p]];
    return true;
  }
  // The shuffle: the empty cell wanders `steps` moves, never straight back, never ending solved.
  function shuffle(level) {
    const n = level.n, rnd = mulberry(level.seed);
    for (let attempt = 0; attempt < 50; attempt++) {
      const board = solvedBoard(n), path = [];
      let back = -1;
      for (let k = 0; k < level.steps; k++) {
        const e = emptyOf(board, n), ex = e % n, ey = Math.floor(e / n);
        const opts = DIRS.map((d, i) => i).filter(i => i !== back && ex + DIRS[i][0] >= 0 && ex + DIRS[i][0] < n && ey + DIRS[i][1] >= 0 && ey + DIRS[i][1] < n);
        const di = opts[Math.floor(rnd() * opts.length)], p = (ey + DIRS[di][1]) * n + (ex + DIRS[di][0]);
        slide(board, n, p); path.push(e); back = (di + 2) % 4; // path holds where the empty cell was: undoing it replays them backwards
      }
      if (!isSolved(board)) return { board, undo: path.reverse() };
    }
    throw new Error('no shuffle for seed ' + level.seed);
  }
  // The classic solvability test, independent of how the board was made.
  function solvable(board, n) {
    const tiles = board.filter(t => t !== n * n - 1);
    let inv = 0;
    for (let i = 0; i < tiles.length; i++) for (let j = i + 1; j < tiles.length; j++) if (tiles[i] > tiles[j]) inv++;
    if (n % 2 === 1) return inv % 2 === 0;
    const rowFromBottom = n - Math.floor(emptyOf(board, n) / n);
    return (inv + rowFromBottom) % 2 === 1;
  }
  const api = { LEVELS, shuffle, slide, isSolved, solvable, emptyOf, solvedBoard };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TAQUIN = api;
})(typeof window !== 'undefined' ? window : globalThis);
