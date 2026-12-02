// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les familles comprennent-elles le jeu grâce à la partie d'essai, et ont-elles envie de rejouer contre l'ordinateur ou entre elles ?
// Date: 2026-12-02
// Checks the rules and the three levels: every game ends with all boxes owned and the scores
// adding up, and each level beats the one below it more often than not, on each board size.
// Run: node prototypes/pipopipette/prove.js
'use strict';
const fs = require('fs'), path = require('path');
const P = require('./rules.js');
function rngFrom(seed) { let s = seed | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function match(a, b, size, seed) { // a plays first on even seeds, b on odd ones
  const g = P.newGame(size, size), rnd = rngFrom(seed), first = seed % 2;
  const who = p => (p === first ? a : b);
  let guard = 1000;
  while (!P.over(g) && guard--) { const e = P.MOVERS[who(g.turn)](g, rnd); if (P.play(g, e) === null) throw new Error('illegal move'); }
  if (!P.over(g) || g.score[0] + g.score[1] !== size * size) throw new Error('game did not end properly');
  const sa = g.score[first], sb = g.score[1 - first];
  return sa > sb ? 1 : 0;
}
const lines = [], N = 200; let bad = 0;
for (const size of [3, 5, 7]) for (const [a, b] of [[1, 0], [2, 0], [2, 1]]) {
  let wins = 0; for (let i = 0; i < N; i++) wins += match(a, b, size, i + 1);
  const ok = wins > N / 2; if (!ok) bad++;
  lines.push(`${size}x${size}  ${P.LEVELS[a].padEnd(8)} contre ${P.LEVELS[b].padEnd(8)} : ${wins}/${N} victoires (${Math.round(wins / N * 100)} %)  ${ok ? 'OK' : 'TOO WEAK'}`);
}
lines.push(bad ? `${bad} pairing(s) where the stronger level does not win most games` : `rules hold in all ${N * 9} games; each level beats the level below on every board size`);
console.log(lines.join('\n'));
fs.writeFileSync(path.join(__dirname, 'evidence', 'levels-proof.txt'), lines.join('\n') + '\n');
process.exitCode = bad ? 1 : 0;
