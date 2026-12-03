// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à des duels courts où un coin pris au bon moment retourne la partie ?
// Date: 2026-12-03
// Checks the rules on hand-made positions, then the three levels against each other: every move is
// allowed (rules.js throws otherwise), every game ends with 64 pieces at most, and each level wins
// more games than it loses against the level below, each side playing brass half the games.
// Run: node prototypes/le-reversi/prove.js [games per pairing] [only pairing, e.g. 21]
'use strict';
const fs = require('fs'), path = require('path');
const E = require('./rules.js');
const sq = s => (Number(s[1]) - 1) * 8 + s.charCodeAt(0) - 97; // 'd3' → square
function rngFrom(seed) { let s = seed | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const lines = []; let bad = 0; const cases = [];
const same = (a, b) => JSON.stringify(a.slice().sort((x, y) => x - y)) === JSON.stringify(b.slice().sort((x, y) => x - y));
{ const g = E.newGame(); cases.push(['départ en croix, le laiton commence, 4 coups permis', E.count(g.board, 1) === 2 && E.count(g.board, 2) === 2 && g.turn === 1 && same(E.movesOf(g.board, 1), ['d3', 'c4', 'f5', 'e6'].map(sq))]); }
{ const g = E.newGame(); const f = E.play(g, sq('d3')); cases.push(['encadrer retourne la ligne, puis c\'est à l\'ivoire', same(f, [sq('d4')]) && g.board[sq('d4')] === 1 && g.turn === 2 && E.count(g.board, 1) === 4]); }
{ const b = new Array(64).fill(0); b[sq('a1')] = 1; b[sq('b2')] = 2; b[sq('c3')] = 2; b[sq('d4')] = 0; b[sq('d1')] = 1; b[sq('d2')] = 2; b[sq('d3')] = 2; b[sq('a4')] = 1; b[sq('b4')] = 2; b[sq('c4')] = 2;
  cases.push(['plusieurs directions à la fois', same(E.flipsOf(b, sq('d4'), 1), ['b2', 'c3', 'd2', 'd3', 'b4', 'c4'].map(sq))]); }
{ const b = new Array(64).fill(0); b[sq('a1')] = 2; b[sq('b1')] = 2; cases.push(['un coup qui ne retourne rien est interdit', E.flipsOf(b, sq('c1'), 1).length === 0 && E.movesOf(b, 1).length === 0]); }
{ const b = new Array(64).fill(0); b[sq('a1')] = 1; b[sq('b1')] = 2; b[sq('h8')] = 2; b[sq('h7')] = 2; const g = { board: b, turn: 1, over: false, history: [] };
  E.play(g, sq('c1')); cases.push(['l\'autre ne peut pas jouer : il passe, partie finie si personne ne peut', g.over && E.winner(g) === 1]); }
{ const b = new Array(64).fill(0); b[sq('a1')] = 1; b[sq('b1')] = 2; b[sq('a2')] = 2; b[sq('h8')] = 2; const g = { board: b, turn: 1, over: false, history: [] };
  E.play(g, sq('c1')); cases.push(['la passe est notée et le même joueur rejoue', !g.over && g.turn === 1 && g.history[g.history.length - 1].pass === true]); }
for (const [n, okk] of cases) { if (!okk) bad++; lines.push(`règle : ${n}  ${okk ? 'OK' : 'FAUX'}`); }

// Each game starts after a few random opening moves (the same for both orders), so games differ.
function game(lv, seed, brassFirst) {
  const g = E.newGame(), r = rngFrom(seed);
  for (let k = 0; k < 4 && !g.over; k++) { const ms = E.movesOf(g.board, g.turn); E.play(g, ms[Math.floor(r() * ms.length)]); }
  const rnd = rngFrom(seed * 7 + 3); let guard = 100;
  while (!g.over && guard--) { const who = brassFirst ? g.turn : E.other(g.turn); E.play(g, E.MOVERS[lv[who - 1]](g, rnd)); }
  if (!g.over) throw new Error('game did not end');
  const w = E.winner(g); return w === 0 ? 0 : (brassFirst ? w : E.other(w)); // 1: lv[0] won, 2: lv[1] won
}
const N = Number(process.argv[2] || 200), only = process.argv[3];
const t0 = Date.now();
for (const [a, b] of [[1, 0], [2, 0], [2, 1]]) {
  if (only && only !== `${a}${b}`) continue;
  const r = { a: 0, b: 0, tie: 0 };
  for (let i = 0; i < N; i++) { const w = game([a, b], Math.floor(i / 2) + 1, i % 2 === 0); if (w === 1) r.a++; else if (w === 2) r.b++; else r.tie++; }
  const okk = r.a > r.b; if (!okk) bad++;
  lines.push(`${E.LEVELS[a].padEnd(8)} contre ${E.LEVELS[b].padEnd(8)} : ${r.a} parties gagnées, ${r.b} perdues, ${r.tie} égalités sur ${N}  ${okk ? 'OK' : 'TOO WEAK'}`);
}
lines.push(bad ? `${bad} check(s) failed` : 'rules hold (every move allowed, every game ended); each level beats the level below');
console.log(lines.join('\n'));
console.error(`${((Date.now() - t0) / 1000).toFixed(1)} s`);
if (N > 0 && !only) fs.writeFileSync(path.join(__dirname, 'evidence', 'levels-proof.txt'), lines.join('\n') + '\n');
process.exitCode = bad ? 1 : 0;
