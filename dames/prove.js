// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les familles comprennent-elles la prise obligatoire et la rafle grâce à la partie d'essai, et prennent-elles plaisir à préparer une grande rafle ?
// Date: 2026-12-02
// Checks the rules on hand-made positions, then the three levels: every move played is legal,
// every game ends, and each level beats the one below it more often than it loses, each side
// starting half the games. Run: node prototypes/dames/prove.js
'use strict';
const fs = require('fs'), path = require('path');
const D = require('./rules.js');
function rngFrom(seed) { let s = seed | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const lines = []; let bad = 0;
const pos = (pieces, turn = 0) => { const g = D.newGame(); g.board.fill(0); for (const [s, v] of pieces) g.board[s] = v; g.turn = turn; return g; };
const cases = [];
{ const g = pos([[55, 1], [66, -1]]), ms = D.moves(g); cases.push(['un pion prend en arrière', ms.length === 1 && ms[0].to === 77 && ms[0].caps[0] === 66]);
  D.apply(g, ms[0]); cases.push(['plus de pièce : la partie est gagnée', g.winner === 0 && g.reason === 'none']); }
{ const g = pos([[63, 1], [52, -1], [32, -1], [54, -1]]), ms = D.moves(g); cases.push(['prise obligatoire de la rafle la plus longue', ms.length === 1 && ms[0].caps.length === 2 && ms[0].to === 23]); }
{ const g = pos([[90, 2], [54, -1], [1, -1]]), ms = D.moves(g); cases.push(['la dame vole : 5 cases d\'arrivée après la prise', ms.length === 5 && ms.every(m => m.caps[0] === 54)]); }
{ const g = pos([[25, 1], [14, -1], [12, -1], [98, -1]]), ms = D.moves(g); D.apply(g, ms[0]); cases.push(['un pion qui traverse la dernière rangée reste pion', ms.length === 1 && ms[0].to === 21 && g.board[21] === 1]); }
{ const g = pos([[63, 1], [3, -1]]); const ms = D.moves(g); cases.push(['un pion avance seulement vers l\'avant', ms.length === 2 && ms.every(m => m.to < 63)]); }
{ const g = pos([[13, 1], [98, -1]]); D.apply(g, D.moves(g).find(m => m.to === 2)); cases.push(['un pion qui finit sur la dernière rangée devient dame', g.board[2] === 2]); }
{ const g = pos([[90, 2], [7, -2]]); g.kq = D.KING_QUIET - 1; D.apply(g, D.moves(g).find(m => m.to === 81)); cases.push(['nul : 25 coups de dames de chaque côté sans prise', g.winner === 2 && g.reason === 'kings']); }
{ const g = pos([[90, 2], [7, -2]]); const m = D.moves(g).find(x => x.to === 81), t = D.clone(g); D.apply(t, m, false); g.seen[D.key(t)] = D.REPEATS - 1; D.apply(g, m); cases.push(['nul : la même position pour la 3e fois', g.winner === 2 && g.reason === 'repeat']); }
for (const [name, ok] of cases) { if (!ok) bad++; lines.push(`règle : ${name}  ${ok ? 'OK' : 'FAUX'}`); }
function match(a, b, seed) {
  const g = D.newGame(), rnd = rngFrom(seed), first = seed % 2, who = p => (p === first ? a : b);
  let guard = 1200;
  while (g.winner < 0 && guard--) {
    const m = D.MOVERS[who(g.turn)](g, rnd), legal = D.moves(g);
    const same = x => x.from === m.from && x.to === m.to && x.caps.join() === m.caps.join();
    if (!legal.some(same)) throw new Error('illegal move');
    D.apply(g, m);
  }
  if (g.winner < 0) throw new Error('game did not end');
  return { r: g.winner === 2 ? 'draw' : g.winner === first ? 'a' : 'b', reason: g.reason, plies: g.plies };
}
const N = Number(process.argv[2] || 60), reasons = {}; let plies = 0, games = 0;
for (const [a, b] of [[1, 0], [2, 0], [2, 1]]) {
  const r = { a: 0, b: 0, draw: 0 };
  for (let i = 0; i < N; i++) { const m = match(a, b, i + 1); r[m.r]++; reasons[m.reason] = (reasons[m.reason] || 0) + 1; plies += m.plies; games++; }
  const ok = r.a > r.b; if (!ok) bad++;
  lines.push(`${D.LEVELS[a].padEnd(8)} contre ${D.LEVELS[b].padEnd(8)} : ${r.a} victoires, ${r.b} défaites, ${r.draw} nuls sur ${N}  ${ok ? 'OK' : 'TOO WEAK'}`);
}
lines.push(`fins de partie : ${Object.entries(reasons).map(([k, v]) => `${k} ${v}`).join(', ')} ; ${Math.round(plies / games)} demi-coups en moyenne`);
lines.push(bad ? `${bad} check(s) failed` : `rules hold in all ${games} games (every move legal, every game ended); each level beats the level below`);
console.log(lines.join('\n'));
fs.writeFileSync(path.join(__dirname, 'evidence', 'levels-proof.txt'), lines.join('\n') + '\n');
process.exitCode = bad ? 1 : 0;
