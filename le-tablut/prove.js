// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à un duel asymétrique où l'un fuit et l'autre encercle ?
// Date: 2026-12-03
// Checks the rules on hand-made positions, then the three levels against each other: every move is
// allowed (rules.js throws otherwise), and each level wins more games than it loses against the level
// below, playing each side half the games. Also reports how often each side wins between equals.
// Run: node prototypes/le-tablut/prove.js [games per pairing] [only pairing, e.g. 21]
'use strict';
const fs = require('fs'), path = require('path');
const E = require('./rules.js');
const at = E.at;
function rngFrom(seed) { let s = seed | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const lines = []; let bad = 0; const cases = [];
const board = put => { const b = new Array(81).fill(0); for (const [r, c, v] of put) b[at(r, c)] = v; return b; };
const gameOn = (put, turn) => { const g = E.newGame(); g.board = board(put); g.turn = turn; g.seen = {}; return g; };
const has = (list, r, c) => list.includes(at(r, c));
{ const g = E.newGame(); cases.push(['départ : roi au trône, 8 défenseurs, 16 assaillants ; les assaillants commencent', g.board[40] === 2 && E.count(g.board, 1) === 8 && E.count(g.board, 3) === 16 && g.turn === 'A']); }
{ const t = E.targets(board([[2, 2, 1], [2, 5, 3], [6, 2, 2]]), at(2, 2));
  cases.push(['déplacement en ligne droite, sans sauter', has(t, 2, 4) && !has(t, 2, 6) && has(t, 5, 2) && !has(t, 6, 2) && !has(t, 7, 2)]); }
{ const d = E.targets(board([[4, 6, 1]]), at(4, 6)), k = E.targets(board([[4, 6, 2]]), at(4, 6));
  cases.push(['seul le roi passe par le trône', has(d, 4, 5) && !has(d, 4, 4) && !has(d, 4, 3) && has(k, 4, 4) && has(k, 4, 3)]); }
{ const d = E.targets(board([[2, 3, 1]]), at(2, 3)), a = E.targets(board([[0, 3, 3]]), at(0, 3)), out = E.targets(board([[2, 3, 3]]), at(2, 3));
  cases.push(['les camps : interdits aux défenseurs et aux assaillants sortis, ouverts à ceux qui y sont', has(d, 1, 3) && !has(d, 0, 3) && has(a, 0, 4) && has(a, 0, 6) && !has(out, 0, 3)]); }
{ const g = gameOn([[2, 2, 3], [2, 3, 1], [2, 7, 3], [7, 7, 2]], 'A'); E.play(g, at(2, 7), at(2, 4));
  cases.push(['prise par encadrement', g.board[at(2, 3)] === 0 && g.history[0].taken.length === 1]); }
{ const g = gameOn([[2, 2, 3], [2, 4, 3], [6, 3, 1], [7, 7, 2], [0, 0, 3]], 'D'); E.play(g, at(6, 3), at(2, 3));
  cases.push(['se placer soi-même entre deux ennemis ne fait pas prendre', g.board[at(2, 3)] === 1]); }
{ const g = gameOn([[4, 3, 1], [6, 2, 3], [7, 7, 2]], 'A'); E.play(g, at(6, 2), at(4, 2));
  cases.push(['le trône vide aide à prendre', g.board[at(4, 3)] === 0]); }
{ const b = board([[4, 4, 2], [3, 4, 3], [5, 4, 3], [4, 3, 3]]); const three = E.kingTaken(b); b[at(4, 5)] = 3;
  cases.push(['sur le trône, le roi n\'est pris qu\'à quatre côtés', !three && E.kingTaken(b)]); }
{ const b = board([[3, 4, 2], [2, 4, 3], [3, 3, 3]]); const two = E.kingTaken(b); b[at(3, 5)] = 3;
  cases.push(['à côté du trône, trois côtés et le trône', !two && E.kingTaken(b)]); }
{ const b = board([[6, 6, 2], [6, 5, 3]]); const one = E.kingTaken(b); b[at(6, 7)] = 3;
  cases.push(['ailleurs, deux assaillants suffisent', !one && E.kingTaken(b)]); }
{ const g = gameOn([[6, 6, 2], [0, 0, 3]], 'D'); E.play(g, at(6, 6), at(8, 6));
  cases.push(['le roi gagne sur n\'importe quelle case du bord', g.over && g.winner === 'D' && g.reason === 'escape']); }
{ const g = gameOn([[6, 6, 2], [6, 5, 3], [6, 8, 3], [0, 0, 1]], 'A'); E.play(g, at(6, 8), at(6, 7));
  cases.push(['les assaillants gagnent en prenant le roi', g.over && g.winner === 'A' && g.reason === 'king']); }
{ const g = E.newGame(); E.play(g, at(0, 3), at(0, 2)); E.play(g, at(2, 4), at(2, 3));
  let a = at(0, 2), d = at(2, 3);
  for (let k = 0; k < 6 && !g.over; k++) { const a2 = a === at(0, 2) ? at(0, 1) : at(0, 2); E.play(g, a, a2); a = a2; if (g.over) break; const d2 = d === at(2, 3) ? at(2, 2) : at(2, 3); E.play(g, d, d2); d = d2; }
  cases.push(['la troisième répétition fait perdre celui qui la joue', g.over && g.reason === 'repeat']); }
for (const [n, okk] of cases) { if (!okk) bad++; lines.push(`règle : ${n}  ${okk ? 'OK' : 'FAUX'}`); }

// One game: lv[0] plays the side `aSide`, lv[1] the other. Two random opening moves make games differ.
const MAX_PLIES = 400;
function game(lv, seed, aSide) {
  const g = E.newGame(), r = rngFrom(seed);
  for (let k = 0; k < 2 && !g.over; k++) { const ms = E.movesOf(g.board, g.turn); const [f, t] = ms[Math.floor(r() * ms.length)]; E.play(g, f, t); }
  const rnd = rngFrom(seed * 7 + 3); let plies = 0;
  while (!g.over && plies++ < MAX_PLIES) { const who = g.turn === aSide ? 0 : 1; const m = E.MOVERS[lv[who]](g, rnd); E.play(g, m.from, m.to); }
  if (!g.over) return { w: 0, side: '' };
  return { w: g.winner === aSide ? 1 : 2, side: g.winner, reason: g.reason };
}
const N = Number(process.argv[2] || 100), only = process.argv[3];
const t0 = Date.now();
for (const [a, b] of [[1, 0], [2, 0], [2, 1]]) {
  if (only && only !== `${a}${b}`) continue;
  const r = { a: 0, b: 0, none: 0, asD: 0, asA: 0 };
  for (let i = 0; i < N; i++) { const side = i % 2 ? 'A' : 'D', res = game([a, b], Math.floor(i / 2) + 1, side); if (res.w === 1) { r.a++; if (side === 'D') r.asD++; else r.asA++; } else if (res.w === 2) r.b++; else r.none++; }
  const okk = r.a > r.b; if (!okk) bad++;
  lines.push(`${E.LEVELS[a].padEnd(8)} contre ${E.LEVELS[b].padEnd(8)} : ${r.a} parties gagnées (${r.asD} avec le roi, ${r.asA} avec les assaillants), ${r.b} perdues, ${r.none} sans fin en ${MAX_PLIES} coups sur ${N}  ${okk ? 'OK' : 'TOO WEAK'}`);
}
if (!only) for (const lv of [1, 2]) {
  const r = { D: 0, A: 0, none: 0 }; for (let i = 0; i < 20; i++) { const res = game([lv, lv], 700 + i, 'D'); if (res.side) r[res.side]++; else r.none++; }
  lines.push(`${E.LEVELS[lv]} contre lui-même, 20 parties : le roi gagne ${r.D}, les assaillants ${r.A}, ${r.none} sans fin`);
}
lines.push(bad ? `${bad} check(s) failed` : 'rules hold (every move allowed); each level beats the level below');
console.log(lines.join('\n'));
console.error(`${((Date.now() - t0) / 1000).toFixed(1)} s`);
if (N > 0 && !only) fs.writeFileSync(path.join(__dirname, 'evidence', 'levels-proof.txt'), lines.join('\n') + '\n');
process.exitCode = bad ? 1 : 0;
