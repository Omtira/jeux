// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les familles comprennent-elles la prise par approche et par éloignement grâce à la partie d'essai, et prennent-elles plaisir aux longues suites de prises ?
// Date: 2026-12-02
// Checks the rules on hand-made positions, then the three levels: every step played is legal,
// every game ends, and each level beats the one below it more often than it loses, each side
// starting half the games. Run: node prototypes/fanorona/prove.js [games per pairing]
'use strict';
const fs = require('fs'), path = require('path');
const F = require('./rules.js');
function rngFrom(seed) { let s = seed | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const lines = []; let bad = 0;
const pos = (pieces, turn = 0) => { const g = F.newGame(); g.board.fill(-1); for (const [i, v] of pieces) g.board[i] = v; g.turn = turn; return g; };
const P = (r, c) => r * 9 + c;
const same = (a, b) => JSON.stringify(a.slice().sort((x, y) => x - y)) === JSON.stringify(b.slice().sort((x, y) => x - y));
const cases = [];
{ const g = F.newGame(); cases.push(['départ : 22 pierres chacun, le centre vide', F.count(g, 0) === 22 && F.count(g, 1) === 22 && g.board[P(2, 4)] === -1]); }
{ const g = pos([[P(2, 2), 0], [P(2, 4), 1], [P(2, 5), 1], [P(2, 6), 1], [P(2, 7), 0], [P(0, 0), 1]]), s = F.steps(g).find(x => x.to === P(2, 3) && x.kind === 'A');
  cases.push(['approche : toute la file est prise', !!s && same(s.caps, [P(2, 4), P(2, 5), P(2, 6)])]); }
{ const g = pos([[P(2, 3), 0], [P(2, 2), 1], [P(2, 1), 1], [P(0, 8), 1]]), s = F.steps(g).find(x => x.to === P(2, 4) && x.kind === 'W');
  cases.push(['éloignement : la file quittée est prise', !!s && same(s.caps, [P(2, 2), P(2, 1)])]); }
{ const g = pos([[P(2, 3), 0], [P(2, 2), 1], [P(2, 5), 1], [P(0, 8), 1]]), ss = F.steps(g).filter(x => x.from === P(2, 3) && x.to === P(2, 4));
  cases.push(['les deux prises possibles : deux choix', ss.length === 2 && ss.some(x => x.kind === 'A') && ss.some(x => x.kind === 'W')]); }
{ const g = pos([[P(2, 2), 0], [P(2, 4), 1], [P(4, 8), 0], [P(0, 0), 1]]); cases.push(['prise obligatoire : aucun coup simple', F.steps(g).every(x => x.kind !== 'P')]); }
{ const g = pos([[P(1, 0), 0], [P(4, 8), 1]]); cases.push(['point faible : pas de diagonale', F.steps(g).filter(x => x.from === P(1, 0)).every(x => x.dir[0] === 0 || x.dir[1] === 0)]); }
{ // a run: a withdrawal moving right; the only capture after it would move right again: forbidden
  const g = pos([[P(2, 1), 0], [P(2, 0), 1], [P(2, 4), 1], [P(0, 8), 1]]);
  const t = F.clone(g); t.board[P(2, 1)] = -1; t.board[P(2, 2)] = 0; t.board[P(2, 0)] = -1; const exists = F.capturesFrom(t, P(2, 2), null).some(x => x.dir[1] === 1);
  F.step(g, F.steps(g).find(x => x.to === P(2, 2) && x.kind === 'W'));
  cases.push(['suite : jamais deux fois la même direction', exists && g.chain === null && g.turn === 1]); }
{ // a run that may go on: up after a capture to the right, then it can stop
  const g = pos([[P(3, 1), 0], [P(3, 3), 1], [P(1, 2), 1], [P(0, 8), 1]]);
  F.step(g, F.steps(g).find(x => x.to === P(3, 2) && x.kind === 'A'));
  const more = F.steps(g); const ok = !!g.chain && more.some(x => x.to === P(2, 2));
  F.stop(g); cases.push(['suite : on peut continuer, ou s\'arrêter', ok && g.chain === null && g.turn === 1]); }
{ const g = pos([[P(2, 2), 0], [P(2, 4), 1]]); F.step(g, F.steps(g).find(x => x.to === P(2, 3))); cases.push(['plus de pierre : la partie est gagnée', g.winner === 0 && g.reason === 'none']); }
{ const g = pos([[P(0, 0), 0], [P(4, 8), 1]]); g.quiet = F.QUIET - 1; F.step(g, F.steps(g)[0]); cases.push(['nul : 50 coups de suite sans prise', g.winner === 2 && g.reason === 'quiet']); }
for (const [name, ok] of cases) { if (!ok) bad++; lines.push(`règle : ${name}  ${ok ? 'OK' : 'FAUX'}`); }
function match(a, b, seed) {
  const g = F.newGame(), rnd = rngFrom(seed), first = seed % 2, who = p => (p === first ? a : b);
  let guard = 600;
  while (g.winner < 0 && guard--) {
    const seq = F.MOVERS[who(g.turn)](g, rnd), me = g.turn;
    for (const s of seq) {
      if (g.turn !== me || !F.steps(g).some(x => x.from === s.from && x.to === s.to && x.kind === s.kind)) throw new Error('illegal step');
      F.step(g, s);
    }
    if (g.turn === me) F.stop(g);
  }
  if (g.winner < 0) throw new Error('game did not end');
  return { r: g.winner === 2 ? 'draw' : g.winner === first ? 'a' : 'b', reason: g.reason, plies: g.plies };
}
const N = Number(process.argv[2] || 60), reasons = {}; let plies = 0, games = 0;
for (const [a, b] of [[1, 0], [2, 0], [2, 1]]) {
  const r = { a: 0, b: 0, draw: 0 };
  for (let i = 0; i < N; i++) { const m = match(a, b, i + 1); r[m.r]++; reasons[m.reason] = (reasons[m.reason] || 0) + 1; plies += m.plies; games++; }
  const ok = r.a > r.b; if (!ok) bad++;
  lines.push(`${F.LEVELS[a].padEnd(8)} contre ${F.LEVELS[b].padEnd(8)} : ${r.a} victoires, ${r.b} défaites, ${r.draw} nuls sur ${N}  ${ok ? 'OK' : 'TOO WEAK'}`);
}
lines.push(`fins de partie : ${Object.entries(reasons).map(([k, v]) => `${k} ${v}`).join(', ')} ; ${games ? Math.round(plies / games) : 0} tours en moyenne`);
lines.push(bad ? `${bad} check(s) failed` : `rules hold in all ${games} games (every step legal, every game ended); each level beats the level below`);
console.log(lines.join('\n'));
if (N > 0) fs.writeFileSync(path.join(__dirname, 'evidence', 'levels-proof.txt'), lines.join('\n') + '\n');
process.exitCode = bad ? 1 : 0;
