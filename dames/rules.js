// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les familles comprennent-elles la prise obligatoire et la rafle grâce à la partie d'essai, et prennent-elles plaisir à préparer une grande rafle ?
// Date: 2026-12-02
// The rules of international draughts (10 by 10) and the computer's three levels. Squares are
// r * 10 + c, row 0 at the top; the dark squares are those where r + c is odd. Player 0 (light
// limestone, +1 man, +2 king) starts at the bottom and moves first; player 1 (slate, -1, -2) at the
// top. Captures are compulsory, the sequence that takes the most pieces must be played, men take
// backwards too, kings fly, taken pieces leave the board only at the end of the move (and cannot be
// jumped twice), and a man is crowned only when its move ends on the far row.
(function () {
  'use strict';
  const KING_QUIET = 50;          // half-moves in a row of kings only, without a capture: a draw (25 each)
  const REPEATS = 3;              // the same position for the third time: a draw
  const DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const dark = s => ((Math.floor(s / 10) + (s % 10)) % 2) === 1;
  const next = (s, dr, dc) => { const r = Math.floor(s / 10) + dr, c = (s % 10) + dc; return r < 0 || r > 9 || c < 0 || c > 9 ? -1 : r * 10 + c; };
  const owner = v => (v > 0 ? 0 : v < 0 ? 1 : -1);
  const isKing = v => v === 2 || v === -2;
  function newGame() {
    const board = new Array(100).fill(0);
    for (let s = 0; s < 100; s++) if (dark(s)) { const r = Math.floor(s / 10); if (r <= 3) board[s] = -1; else if (r >= 6) board[s] = 1; }
    return { board, turn: 0, winner: -1, reason: '', kq: 0, plies: 0, seen: {} };
  }
  const clone = (g, keepSeen = true) => ({ board: g.board.slice(), turn: g.turn, winner: g.winner, reason: g.reason, kq: g.kq, plies: g.plies, seen: keepSeen && g.seen ? Object.assign({}, g.seen) : null });
  // Every capture sequence that piece s can make: {from, to, path (the landings), caps (the taken squares)}.
  function captures(g, s) {
    const b = g.board, v = b[s], p = owner(v), king = isKing(v), out = [];
    const foe = q => b[q] !== 0 && owner(b[q]) !== p;
    const free = q => b[q] === 0 || q === s; // the moving piece has left its square
    (function dfs(pos, caps, path) {
      let more = false;
      for (const [dr, dc] of DIRS) {
        if (!king) {
          const n = next(pos, dr, dc); if (n < 0 || !foe(n) || caps.includes(n)) continue;
          const l = next(n, dr, dc); if (l < 0 || !free(l)) continue;
          more = true; dfs(l, caps.concat(n), path.concat(l));
        } else {
          let k = next(pos, dr, dc); while (k >= 0 && free(k)) k = next(k, dr, dc);
          if (k < 0 || !foe(k) || caps.includes(k)) continue;
          for (let l = next(k, dr, dc); l >= 0 && free(l); l = next(l, dr, dc)) { more = true; dfs(l, caps.concat(k), path.concat(l)); }
        }
      }
      if (!more && caps.length) out.push({ from: s, to: pos, path, caps });
    })(s, [], []);
    return out;
  }
  // The legal moves of the player to move: the largest captures if any capture exists, else the plain moves.
  function moves(g) {
    const b = g.board, p = g.turn; let caps = [];
    for (let s = 0; s < 100; s++) if (b[s] && owner(b[s]) === p) caps = caps.concat(captures(g, s));
    if (caps.length) {
      const most = Math.max(...caps.map(m => m.caps.length)), seen = new Set(), out = [];
      for (const m of caps) { if (m.caps.length !== most) continue; const key = m.from + '>' + m.to + ':' + m.caps.slice().sort((x, y) => x - y).join(','); if (!seen.has(key)) { seen.add(key); out.push(m); } }
      return out;
    }
    const out = [], fwd = p === 0 ? -1 : 1;
    for (let s = 0; s < 100; s++) {
      const v = b[s]; if (!v || owner(v) !== p) continue;
      for (const [dr, dc] of DIRS) {
        if (!isKing(v)) { if (dr !== fwd) continue; const n = next(s, dr, dc); if (n >= 0 && b[n] === 0) out.push({ from: s, to: n, path: [n], caps: [] }); }
        else for (let n = next(s, dr, dc); n >= 0 && b[n] === 0; n = next(n, dr, dc)) out.push({ from: s, to: n, path: [n], caps: [] });
      }
    }
    return out;
  }
  const key = g => g.board.join('') + g.turn;
  // Plays move m. With check (the real game), it also decides the end: no move left, the kings-only
  // count, or a position seen for the third time. Returns true when a man was crowned.
  function apply(g, m, check = true) {
    const b = g.board, v = b[m.from];
    b[m.from] = 0; for (const c of m.caps) b[c] = 0;
    const row = Math.floor(m.to / 10), crown = !isKing(v) && ((v > 0 && row === 0) || (v < 0 && row === 9));
    b[m.to] = crown ? v * 2 : v;
    g.kq = !m.caps.length && isKing(v) ? g.kq + 1 : 0;
    g.turn = 1 - g.turn; g.plies++;
    if (check) {
      if (!moves(g).length) { g.winner = 1 - g.turn; g.reason = b.some(x => x && owner(x) === g.turn) ? 'blocked' : 'none'; }
      else if (g.kq >= KING_QUIET) { g.winner = 2; g.reason = 'kings'; }
      else if (g.seen) { const k = key(g); g.seen[k] = (g.seen[k] || 0) + 1; if (g.seen[k] >= REPEATS) { g.winner = 2; g.reason = 'repeat'; } }
    }
    return crown;
  }
  const count = (g, p) => { let men = 0, kings = 0; for (const v of g.board) if (v && owner(v) === p) isKing(v) ? kings++ : men++; return { men, kings }; };
  // ---- The computer's three levels ------------------------------------------------------------------
  const pick = (list, rnd) => list[Math.floor(rnd() * list.length)];
  const worth = v => (isKing(v) ? 3 : 1);
  const loot = (g, m) => m.caps.reduce((s, c) => s + worth(g.board[c]), 0);
  // Débutant: any legal move, at random.
  function moveBeginner(g, rnd) { return pick(moves(g), rnd); }
  // Malin: what the move takes, minus the most the other could take straight after, plus a crown.
  function moveClever(g, rnd) {
    let best = -Infinity, opts = [];
    for (const m of moves(g)) {
      const t = clone(g, false), crown = apply(t, m, false);
      const replies = moves(t);
      let s = loot(g, m) * 10 + (crown ? 20 : 0);
      if (!replies.length) s += 1000; else s -= 10 * Math.max(0, ...replies.map(r => loot(t, r)));
      s += rnd() * 2;
      if (s > best) { best = s; opts = [m]; } else if (s === best) opts.push(m);
    }
    return pick(opts, rnd);
  }
  // Expert: looks four half-moves ahead (alpha-beta) on material, advance and the centre.
  function evaluate(g, p) {
    let s = 0;
    for (let q = 0; q < 100; q++) {
      const v = g.board[q]; if (!v) continue;
      const r = Math.floor(q / 10), c = q % 10, mine = owner(v) === p ? 1 : -1;
      let val = isKing(v) ? 320 : 100 + (v > 0 ? 9 - r : r) * 3 + (c >= 2 && c <= 7 ? 4 : 0);
      if (!isKing(v) && (v > 0 ? r === 9 : r === 0)) val += 6; // a man kept on the back row guards the crown squares
      s += mine * val;
    }
    return s;
  }
  function search(g, depth, alpha, beta, p) {
    const ms = moves(g);
    if (!ms.length) return g.turn === p ? -100000 - depth : 100000 + depth;
    if (depth <= 0 && !ms[0].caps.length) return evaluate(g, p); // never stop in the middle of an exchange
    if (depth <= -4) return evaluate(g, p);
    if (g.turn === p) { let v = -Infinity; for (const m of ms) { const t = clone(g, false); apply(t, m, false); v = Math.max(v, search(t, depth - 1, alpha, beta, p)); alpha = Math.max(alpha, v); if (alpha >= beta) break; } return v; }
    let v = Infinity; for (const m of ms) { const t = clone(g, false); apply(t, m, false); v = Math.min(v, search(t, depth - 1, alpha, beta, p)); beta = Math.min(beta, v); if (alpha >= beta) break; } return v;
  }
  function moveExpert(g, rnd) {
    const ms = moves(g); if (ms.length === 1) return ms[0];
    let best = -Infinity, opts = [];
    for (const m of ms) { const t = clone(g, false); apply(t, m, false); const v = search(t, 3, -Infinity, Infinity, g.turn) + rnd() * 3; if (v > best) { best = v; opts = [m]; } }
    return opts[0];
  }
  const LEVELS = ['Débutant', 'Malin', 'Expert'];
  const MOVERS = [moveBeginner, moveClever, moveExpert];
  const api = { DIRS, KING_QUIET, REPEATS, dark, next, owner, isKing, newGame, clone, captures, moves, apply, count, key, LEVELS, MOVERS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.DAMES = api;
})();
