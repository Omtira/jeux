// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les familles comprennent-elles les trois phases (poser, déplacer, sauter) grâce à la partie d'essai, et prennent-elles plaisir à fabriquer des moulins ?
// Date: 2026-12-02
// Checks the rules and the three levels: every move played is legal, every game ends, and each
// level beats the one below it more often than it loses, each side starting half the games.
// Run: node prototypes/moulin/prove.js
'use strict';
const fs = require('fs'), path = require('path');
const M = require('./rules.js');
function rngFrom(seed) { let s = seed | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function match(a, b, seed) {
  const g = M.newGame(), rnd = rngFrom(seed), first = seed % 2, who = p => (p === first ? a : b);
  let guard = 700;
  while (g.winner < 0 && guard--) { const m = M.MOVERS[who(g.turn)](g, rnd); if (!M.moves(g).some(x => x.from === m.from && x.to === m.to && x.take === m.take)) throw new Error('illegal move'); M.apply(g, m); }
  if (g.winner < 0) throw new Error('game did not end');
  return g.winner === 2 ? 'draw' : g.winner === first ? 'a' : 'b';
}
const lines = [], N = 120; let bad = 0;
for (const [a, b] of [[1, 0], [2, 0], [2, 1]]) {
  const r = { a: 0, b: 0, draw: 0 }; for (let i = 0; i < N; i++) r[match(a, b, i + 1)]++;
  const ok = r.a > r.b; if (!ok) bad++;
  lines.push(`${M.LEVELS[a].padEnd(8)} contre ${M.LEVELS[b].padEnd(8)} : ${r.a} victoires, ${r.b} défaites, ${r.draw} nuls sur ${N}  ${ok ? 'OK' : 'TOO WEAK'}`);
}
lines.push(bad ? `${bad} pairing(s) where the stronger level does not win more than it loses` : `rules hold in all ${N * 3} games (every move legal, every game ended); each level beats the level below`);
console.log(lines.join('\n'));
fs.writeFileSync(path.join(__dirname, 'evidence', 'levels-proof.txt'), lines.join('\n') + '\n');
process.exitCode = bad ? 1 : 0;
