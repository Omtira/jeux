// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les familles comprennent-elles le semis et la prise grâce à la partie d'essai, et prennent-elles plaisir à préparer une grande récolte ?
// Date: 2026-12-02
// Checks the rules and the three levels: every move played is legal, the 48 seeds are all still
// there after every move, every game ends, and each level beats the one below it more often than it
// loses, each side starting half the games. Also checks the rule cases by hand-made positions.
// Run: node prototypes/awale/prove.js
'use strict';
const fs = require('fs'), path = require('path');
const A = require('./rules.js');
function rngFrom(seed) { let s = seed | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const total = g => g.pits.reduce((s, v) => s + v, 0) + g.store[0] + g.store[1];
function match(a, b, seed) {
  const g = A.newGame(), rnd = rngFrom(seed), first = seed % 2, who = p => (p === first ? a : b);
  let guard = 500;
  while (g.winner < 0 && guard--) { const i = A.MOVERS[who(g.turn)](g, rnd); if (!A.legal(g).includes(i)) throw new Error('illegal move'); A.play(g, i); if (total(g) !== 48) throw new Error('seeds lost'); }
  if (g.winner < 0) throw new Error('game did not end');
  return { r: g.winner === 2 ? 'draw' : g.winner === first ? 'a' : 'b', reason: g.reason };
}
const lines = [], N = 120; let bad = 0;
// hand-made rule cases
const pos = (pits, store = [0, 0], turn = 0) => Object.assign(A.newGame(), { pits, store, turn });
const cases = [];
{ const g = pos([0, 0, 0, 0, 3, 0, 1, 2, 5, 5, 5, 5], [10, 12]); const tr = A.play(g, 4); cases.push(['prise de 2 trous à 2 ou 3', tr.taken === 5 && g.store[0] === 15 && g.pits[6] === 0 && g.pits[7] === 0]); }
{ const g = pos([0, 0, 0, 0, 2, 0, 1, 0, 0, 0, 0, 0], [20, 21]); const tr = A.play(g, 4); cases.push(['prendre tout : permis, rien pris', tr.slam && tr.taken === 0 && g.store[0] === 20]); }
{ const g = pos([1, 0, 0, 0, 0, 3, 0, 0, 0, 0, 0, 0], [20, 24]); cases.push(['nourrir : seul le coup qui donne', JSON.stringify(A.legal(g)) === '[5]']); }
{ const g = pos([14, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [17, 17]); const tr = A.sow(g, 0); cases.push(['12 graines et plus : saute le trou de départ', g.pits[0] === 0 && tr.path.length === 14 && !tr.path.includes(0)]); }
{ const g = pos([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1], [23, 24], 1); A.play(g, 11); cases.push(['ne plus pouvoir nourrir : chacun garde son côté', g.winner === 2 && g.reason === 'starve' && g.store[0] === 24 && g.store[1] === 24]); }
for (const [name, ok] of cases) { if (!ok) bad++; lines.push(`règle : ${name}  ${ok ? 'OK' : 'FAUX'}`); }
const reasons = {};
for (const [a, b] of [[1, 0], [2, 0], [2, 1]]) {
  const r = { a: 0, b: 0, draw: 0 };
  for (let i = 0; i < N; i++) { const m = match(a, b, i + 1); r[m.r]++; reasons[m.reason] = (reasons[m.reason] || 0) + 1; }
  const ok = r.a > r.b; if (!ok) bad++;
  lines.push(`${A.LEVELS[a].padEnd(8)} contre ${A.LEVELS[b].padEnd(8)} : ${r.a} victoires, ${r.b} défaites, ${r.draw} nuls sur ${N}  ${ok ? 'OK' : 'TOO WEAK'}`);
}
lines.push(`fins de partie : ${Object.entries(reasons).map(([k, v]) => `${k} ${v}`).join(', ')}`);
lines.push(bad ? `${bad} check(s) failed` : `rules hold in all ${N * 3} games (every move legal, 48 seeds kept, every game ended); each level beats the level below`);
console.log(lines.join('\n'));
fs.writeFileSync(path.join(__dirname, 'evidence', 'levels-proof.txt'), lines.join('\n') + '\n');
process.exitCode = bad ? 1 : 0;
