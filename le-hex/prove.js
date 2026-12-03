// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à un duel où l'on avance et barre la route d'un même geste ?
// Date: 2026-12-03
// Checks the rules on hand-made positions, then the three levels against each other on a 9×9 board:
// every move is allowed (rules.js throws otherwise), every game ends with a winner (Hex has no draw),
// and each level wins more games than it loses against the level below, each side starting half
// the games. Games with 7×7 and 11×11 boards are played too, to check they end.
// Run: node prototypes/le-hex/prove.js [games per pairing] [only pairing, e.g. 21]
'use strict';
const fs = require('fs'), path = require('path');
const E = require('./rules.js');
function rngFrom(seed) { let s = seed | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const lines = []; let bad = 0; const cases = [];
const at = (n, r, c) => r * n + c;
{ const g = E.newGame(9); cases.push(['plateau 9×9 vide, le laiton commence', g.board.length === 81 && g.turn === 1 && !g.over]); }
cases.push(['une case touche ses six voisines (deux de moins au bord)', E.neighbours(9, at(9, 4, 4)).length === 6 && E.neighbours(9, at(9, 0, 0)).length === 2 && E.neighbours(9, at(9, 0, 8)).length === 3]);
{ const g = E.newGame(5); for (let r = 0; r < 5; r++) { g.turn = 1; E.play(g, at(5, r, 2)); if (g.over) break; } cases.push(['une colonne de laiton relie le haut et le bas : gagné', g.over && g.winner === 1 && g.chain.length === 5]); }
{ const g = E.newGame(5); for (const [r, c] of [[0, 4], [1, 3], [2, 2], [3, 1], [4, 0]]) { g.turn = 1; E.play(g, at(5, r, c)); } cases.push(['la diagonale qui descend vers la gauche se touche : gagné', g.over && g.winner === 1]); }
{ const g = E.newGame(5); for (const [r, c] of [[0, 0], [1, 1], [2, 2], [3, 3], [4, 4]]) { g.turn = 1; E.play(g, at(5, r, c)); } cases.push(['l\'autre diagonale ne se touche pas : pas gagné', !g.over]); }
{ const g = E.newGame(5); for (let c = 0; c < 5; c++) { g.turn = 2; E.play(g, at(5, 2, c)); } cases.push(['une ligne d\'ivoire relie la gauche et la droite : gagné', g.over && g.winner === 2]); }
{ const g = E.newGame(9); E.play(g, at(9, 2, 6)); const ok1 = E.canSwap(g); E.swap(g); cases.push(['le gâchis : le pion pris devient ivoire sur sa case miroir, le laiton rejoue', ok1 && g.board[at(9, 6, 2)] === 2 && g.board[at(9, 2, 6)] === 0 && g.turn === 1 && !E.canSwap(g)]); }
{ const g = E.newGame(9); E.play(g, at(9, 4, 4)); E.play(g, at(9, 3, 3)); let thrown = false; try { E.swap(g); } catch (e) { thrown = true; } cases.push(['le gâchis n\'est possible qu\'une fois, juste après le premier coup', thrown]); }
{ const g = E.newGame(9); E.play(g, 0); let thrown = false; try { g.turn = 1; E.play(g, 0); } catch (e) { thrown = true; } cases.push(['on ne pose que sur une case vide', thrown]); }
{ const b = new Array(25).fill(0); b[at(5, 2, 1)] = 1; b[at(5, 1, 2)] = 0; b[at(5, 0, 2)] = 1; const br = E.bridgesOf(b, 5, 1); cases.push(['un pont : deux pions avec deux cases communes libres', br.length === 1]); }
for (const [n, okk] of cases) { if (!okk) bad++; lines.push(`règle : ${n}  ${okk ? 'OK' : 'FAUX'}`); }

// Each game starts after two random stones (the same for both orders), so the games differ.
function game(lv, seed, firstIsA, n = 9) {
  const g = E.newGame(n), r = rngFrom(seed);
  const e = E.empties(g.board); const a = e[Math.floor(r() * e.length)]; E.play(g, a);
  const e2 = E.empties(g.board); E.play(g, e2[Math.floor(r() * e2.length)]);
  const rnd = rngFrom(seed * 7 + 3); let guard = n * n + 5;
  while (!g.over && guard--) { const who = firstIsA ? g.turn : E.other(g.turn); E.act(g, E.decide(g, lv[who - 1], rnd)); }
  if (!g.over || !g.winner) throw new Error('game did not end with a winner');
  const n2 = E.winningChain(g.board, n, g.winner); if (!n2.length) throw new Error('winner without a chain');
  return firstIsA ? g.winner : E.other(g.winner); // 1: lv[0] won, 2: lv[1] won
}
const N = Number(process.argv[2] || 200), only = process.argv[3];
const t0 = Date.now();
for (const [a, b] of [[1, 0], [2, 0], [2, 1]]) {
  if (only && only !== `${a}${b}`) continue;
  const r = { a: 0, b: 0 };
  for (let i = 0; i < N; i++) { const w = game([a, b], Math.floor(i / 2) + 1, i % 2 === 0); if (w === 1) r.a++; else r.b++; }
  const okk = r.a > r.b; if (!okk) bad++;
  lines.push(`${E.LEVELS[a].padEnd(8)} contre ${E.LEVELS[b].padEnd(8)} : ${r.a} parties gagnées, ${r.b} perdues sur ${N} (9×9)  ${okk ? 'OK' : 'TOO WEAK'}`);
}
if (!only) for (const n of [7, 11]) { let ended = 0; for (let i = 0; i < 20; i++) { game([2, 1], 900 + i, i % 2 === 0, n); ended++; } lines.push(`${n}×${n} : ${ended} parties Expert contre Malin, toutes finies avec un gagnant`); }
lines.push(bad ? `${bad} check(s) failed` : 'rules hold (every move allowed, every game won by someone); each level beats the level below');
console.log(lines.join('\n'));
console.error(`${((Date.now() - t0) / 1000).toFixed(1)} s`);
if (N > 0 && !only) fs.writeFileSync(path.join(__dirname, 'evidence', 'levels-proof.txt'), lines.join('\n') + '\n');
process.exitCode = bad ? 1 : 0;
