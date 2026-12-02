// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les joueurs de tout âge comprennent-ils les indices chiffrés et prennent-ils plaisir à voir le dessin apparaître ?
// Date: 2026-12-02
// The 15 hidden pictures, as rows of letters ('.' is an empty cell; a letter is a filled cell and
// its paper colour once the picture is found), and the line-by-line logic solver that proves each
// grid has one solution reachable by reasoning alone (prove.js runs it).
(function () {
  'use strict';
  const COLORS = { r: '#c4553a', o: '#d39a3a', y: '#e2bf4a', g: '#8fb069', G: '#5f8a4f', b: '#5a7591', l: '#8fb8cf', p: '#d58f98', n: '#8a5f38', k: '#3f3a44', w: '#f3ede2', m: '#7b4f78', s: '#e9c39b' };
  const BOOKS = ['Petits', 'Moyens', 'Grands'];
  const LIST = [
    // ---- Petits (5 x 5)
    { name: 'Le cœur', book: 0, rows: ['.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..'] },
    { name: 'Le sapin', book: 0, rows: ['..y..', '.ggg.', 'ggggg', '.GGG.', '..n..'] },
    { name: 'Le champignon', book: 0, rows: ['.rrr.', 'rrwrr', 'rrrrr', '..s..', '.sss.'] },
    { name: 'La maison', book: 0, rows: ['..r..', '.rrr.', 'rrrrr', '.nyn.', '.n.n.'] },
    { name: 'Le chat', book: 0, rows: ['k...k', 'kkkkk', 'k.k.k', 'kkkkk', '.kkk.'] },
    // ---- Moyens (10 x 10)
    { name: 'La tasse', book: 1, rows: ['...l..l...', '....l..l..', '...l..l...', '..........', 'rrrrrrr...', 'rrrrrrrrr.', 'rrrwrrr.r.', 'rrrrrrrrr.', '.rrrrr....', 'nnnnnnnn..'] },
    { name: 'Le voilier', book: 1, rows: ['....r.....', '....rr....', '....rrr...', '....rwrr..', '....rrrrr.', '....n.....', 'nnnnnnnnnn', '.nnnnnnnn.', '..nnnnnn..', 'l.ll.ll.ll'] },
    { name: 'Le papillon', book: 1, rows: ['..k....k..', '...k..k...', 'ppp.kk.ppp', 'ppppkkpppp', 'ppwpkkpwpp', '.pppkkppp.', '..ppkkpp..', '.oooo.ooo.', 'oooo..oooo', '.oo....oo.'] },
    { name: 'La pomme', book: 1, rows: ['....n.g...', '....ngg...', '..rrnrr...', '.rrrrrrrr.', 'rrwrrrrrrr', 'rwrrrrrrrr', 'rrrrrrrrrr', '.rrrrrrrr.', '.rrrrrrrr.', '..rrr.rrr.'] },
    { name: 'Le poisson', book: 1, rows: ['..........', '...bbbb...', '..bbbbbb.b', '.bb.bbbbbb', 'bbbbbbbbb.', 'blbbbbbbb.', '.bbbbbbbbb', '..bbbbbb.b', '...bbbb...', '.....l..l.'] },
    // ---- Grands (15 x 15)
    { name: "L'arbre", book: 2, rows: [
      '.....GGGGG.....', '...GGGGrGGGG...', '..GGGGGGGGGGG..', '.GGrGGGGGGGrGG.', '.GGGGGGGGGGGGG.', 'GGGGGGrGGGGGGGG', 'GGGGGGGGGGGrGGG', '.GGrGGGGGGGGGG.', '..GGGGGGGrGGG..',
      '....GGnnnGG....', '......nnn......', '......nnn......', '.....nnnnn.....', '....nn.n.nn....', 'ggggggggggggggg'] },
    { name: 'Le phare', book: 2, rows: [
      '......kkk......', 'yyy..kyyyk..yyy', '.....kyyyk.....', '.....kkkkk.....', '......rrr......', '......www......', '.....rrrrr.....', '.....wwwww.....', '.....rrrrr.....',
      '....wwwwwww....', '....rrrrrrr....', '....wwnnwww....', '...nnnnnnnnn...', 'lllnnnnnnnnnlll', 'lllllllllllllll'] },
    { name: 'La montgolfière', book: 2, rows: [
      '.....rryrr.....', '...rryyryyrr...', '..ryyrrryrryy..', '.rryrrryrrryrr.', '.ryyrrryrrryyr.', 'rryrrrryrrrryrr', 'ryyrrrryrrrryyr', '.rryrrryrrryrr.', '..ryyrryrryyr..',
      '...rryyryyrr...', '....k.....k....', '....k.....k....', '....nnnnnnn....', '.....nnnnn.....', '......nnn......'] },
    { name: 'Le chat assis', book: 2, rows: [
      '.k...k.........', '.kk.kk.........', '.kkkkk.........', '.k.k.k.........', '.kkkkk.........', '..kpk..........', '.kkkkk.........', 'kkkkkkk....kk..', 'kkkkkkk.....k..',
      'kkwkkkk.....k..', 'kkwkkkkk....k..', 'kkkkkkkkk...k..', 'kkkkkkkkkkkk...', '.kkkkkkkkkk....', '..ooooooooooo..'] },
    { name: 'La tortue', book: 2, rows: [
      '...............', '.....GGGGG.....', '....GgGGGgG....', '...GGGgGgGGG...', '..GgGGGGGGGgG..', '..GGGgGGGgGGG.g', '.GGGGGGGGGGGGgg', '.nnnnnnnnnnnngg', '..gg.......gg..',
      '..gg.......gg..', '...............', '...............', '...............', '...............', '...............'] },
  ];
  // ---- Clues and the line solver -------------------------------------------------------------------
  const filled = (P, r, c) => P.rows[r][c] !== '.';
  function clue(cells) { const out = []; let run = 0; for (const v of cells) { if (v) run++; else if (run) { out.push(run); run = 0; } } if (run) out.push(run); return out.length ? out : [0]; }
  function cluesOf(P) {
    const n = P.rows.length, m = P.rows[0].length;
    return { rows: P.rows.map((_, r) => clue([...Array(m)].map((_, c) => filled(P, r, c)))), cols: [...Array(m)].map((_, c) => clue([...Array(n)].map((_, r) => filled(P, r, c)))) };
  }
  // Every placement of the runs that agrees with what is known (1 filled, 0 empty, -1 unknown);
  // returns the line with the cells all of those placements agree on, or null when none fits.
  function solveLine(cl, cells) {
    const n = cells.length, runs = cl[0] === 0 ? [] : cl, canF = new Array(n).fill(false), canE = new Array(n).fill(false);
    const fitMemo = new Map(), markMemo = new Set();
    const startOk = (i, s, len) => {
      for (let j = i; j < s; j++) if (cells[j] === 1) return false;
      for (let j = s; j < s + len; j++) if (cells[j] === 0) return false;
      return !(s + len < n && cells[s + len] === 1);
    };
    function fits(i, k) {
      const key = i * 64 + k; if (fitMemo.has(key)) return fitMemo.get(key);
      let ok = false;
      if (k === runs.length) { ok = true; for (let j = i; j < n; j++) if (cells[j] === 1) { ok = false; break; } }
      else for (let s = i; s + runs[k] <= n; s++) {
        if (s > i && cells[s - 1] === 1) break; // a filled cell before s would be left out
        if (startOk(i, s, runs[k]) && fits(Math.min(n, s + runs[k] + 1), k + 1)) { ok = true; break; }
      }
      fitMemo.set(key, ok); return ok;
    }
    function mark(i, k) {
      const key = i * 64 + k; if (markMemo.has(key)) return; markMemo.add(key);
      if (k === runs.length) { for (let j = i; j < n; j++) canE[j] = true; return; }
      const len = runs[k];
      for (let s = i; s + len <= n; s++) {
        if (s > i && cells[s - 1] === 1) break;
        if (startOk(i, s, len) && fits(Math.min(n, s + len + 1), k + 1)) {
          for (let j = i; j < s; j++) canE[j] = true;
          for (let j = s; j < s + len; j++) canF[j] = true;
          if (s + len < n) canE[s + len] = true;
          mark(Math.min(n, s + len + 1), k + 1);
        }
      }
    }
    if (!fits(0, 0)) return null;
    mark(0, 0);
    return cells.map((v, j) => v !== -1 ? v : canF[j] && !canE[j] ? 1 : canE[j] && !canF[j] ? 0 : -1);
  }
  // Solve by lines alone: each row and column in turn, until nothing more is certain.
  function logicSolve(C, n, m) {
    const g = [...Array(n)].map(() => new Array(m).fill(-1));
    let changed = true, passes = 0;
    while (changed) {
      changed = false; passes++;
      for (let r = 0; r < n; r++) { const out = solveLine(C.rows[r], g[r]); if (!out) return { solved: false, grid: g, passes, contradiction: true }; out.forEach((v, c) => { if (v !== g[r][c]) { g[r][c] = v; changed = true; } }); }
      for (let c = 0; c < m; c++) { const out = solveLine(C.cols[c], g.map(row => row[c])); if (!out) return { solved: false, grid: g, passes, contradiction: true }; out.forEach((v, r) => { if (v !== g[r][c]) { g[r][c] = v; changed = true; } }); }
    }
    return { solved: g.every(row => row.every(v => v !== -1)), grid: g, passes };
  }
  const api = { COLORS, BOOKS, LIST, cluesOf, clue, solveLine, logicSolve, filled };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.PIXELS = api;
})();
