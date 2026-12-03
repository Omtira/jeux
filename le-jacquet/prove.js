// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à un jeu de dés où les choix de placement comptent autant que la chance ?
// Date: 2026-12-03
// Checks the rules on hand-made positions, then the three levels against each other with the same
// dice for both orders: every step is allowed (rules.js throws otherwise), 15 dames each are kept,
// every game ends, and each level wins more games than it loses against the level below.
// Run: node prototypes/le-jacquet/prove.js [games per pairing] [only pairing, e.g. 21]
'use strict';
const fs = require('fs'), path = require('path');
const E = require('./rules.js');
function rngFrom(seed) { let s = seed | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const lines = []; let bad = 0; const cases = [];
const blank = () => { const g = E.newGame(); g.c = [new Array(26).fill(0), new Array(26).fill(0)]; return g; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
{ const g = E.newGame(); cases.push(['15 dames chacun sur son talon, aux coins opposés', g.c[0][1] === 15 && g.c[1][1] === 15 && E.point(0, 1) === 0 && E.point(1, 1) === 12]); }
cases.push(['les deux routes tournent dans le même sens', E.point(0, 2) === 1 && E.point(1, 2) === 13 && E.point(1, 13) === 0 && E.posOf(1, 0) === 13]);
{ const g = blank(); g.c[0][3] = 1; g.c[0][1] = 14; g.c[1][posOf1(4)] = 1; g.c[1][1] = 14;
  cases.push(['une flèche tenue par une seule dame adverse est fermée, sans prise', E.dest(g.c, 0, 3, 1) === -1 && E.dest(g.c, 0, 3, 2) === 5]); }
function posOf1(k0) { return E.posOf(1, E.point(0, k0)); } // the position on ivory's road of brass's position k0
{ const g = E.newGame(); E.roll(g, 3, 5); const firsts = E.nextSteps(g); E.step(g, 1, 3); const after = E.nextSteps(g);
  cases.push(['le courrier : une seule dame quitte le talon tant qu\'elle n\'a pas atteint le quart de l\'autre', same(firsts, [[1, 3], [1, 5]]) && same(after, [[4, 5]])]); }
{ const g = blank(); g.c[0][14] = 1; g.c[0][1] = 14; g.c[1][1] = 15; cases.push(['… une fois le courrier passé, les autres dames partent', E.dest(g.c, 0, 1, 2) === 3]); }
{ const g = blank(); g.c[0][14] = 1; g.c[0][1] = 14; g.c[1][1] = 15; E.roll(g, 2, 2); const four = g.dice.length === 4 && g.plays.every(s => s.length === 4);
  const h = E.newGame(); E.roll(h, 4, 4); // from the start: 1 → 5 → 9, then 13 is the other's talon, closed
  cases.push(["un double se joue quatre fois (au départ, le talon de l'autre arrête le courrier)", four && h.plays.every(s => s.length === 2)]); }
{ const g = blank(); g.c[0][2] = 1; g.c[0][1] = 14; g.c[1][1] = 15; // brass courier at 2; points 8 (=2+6) closed, 3 (=2+1) open, then 9 closed
  g.c[1][posOf1(8)] = 1; g.c[1][posOf1(9)] = 1; g.c[1][1] = 13;
  E.roll(g, 6, 1); cases.push(['si un seul dé se joue, on le joue ; l\'autre est perdu', g.plays.every(s => s.length === 1 && s[0][1] === 1)]); }
{ const g = blank(); g.c[0][20] = 1; g.c[0][1] = 0; g.c[0][22] = 14; g.c[1][1] = 15; cases.push(['pas de sortie tant que les quinze ne sont pas rentrées', E.dest(g.c, 0, 22, 3) === E.OFF && (() => { const h = blank(); h.c[0][22] = 14; h.c[0][10] = 1; h.c[1][1] = 15; return E.dest(h.c, 0, 22, 3) === -1; })()]); }
{ const g = blank(); g.c[0][22] = 2; g.c[0][OFF()] = 13; g.c[1][1] = 15; cases.push(['un dé plus fort sort la dame la plus éloignée', E.dest(g.c, 0, 22, 6) === E.OFF && (() => { const h = blank(); h.c[0][22] = 1; h.c[0][20] = 1; h.c[0][E.OFF] = 13; h.c[1][1] = 15; return E.dest(h.c, 0, 22, 6) === -1 && E.dest(h.c, 0, 20, 6) === E.OFF; })()]); }
function OFF() { return E.OFF; }
{ const g = blank(); g.c[0][24] = 1; g.c[0][E.OFF] = 14; g.c[1][1] = 15; E.roll(g, 1, 2); E.step(g, 24, 2); cases.push(['quinze dames sorties : gagné (un seul dé jouable : le plus fort)', g.over && g.winner === 0]); }
for (const [n, okk] of cases) { if (!okk) bad++; lines.push(`règle : ${n}  ${okk ? 'OK' : 'FAUX'}`); }

// A game: lv[0] plays brass when aFirst, else ivory. The dice come from the seed, so both orders of a
// pairing see the same dice; whoever starts is decided by an opening roll from the same dice.
function game(lv, seed, aIsBrass) {
  const g = E.newGame(), dice = rngFrom(seed), rnd = rngFrom(seed * 7 + 3), d = () => 1 + Math.floor(dice() * 6);
  let a = d(), b = d(); while (a === b) { a = d(); b = d(); }
  g.turn = a > b ? 0 : 1; let first = [a, b], turns = 0;
  while (!g.over && turns++ < 2000) {
    const r = first || [d(), d()]; first = null;
    E.roll(g, r[0], r[1]);
    const who = (g.turn === 0) === aIsBrass ? 0 : 1;
    const steps = g.plays.length === 1 ? g.plays[0] : E.MOVERS[lv[who]](g, rnd);
    E.playAll(g, steps);
    for (const p of [0, 1]) if (g.c[p].reduce((x, y) => x + y, 0) !== 15) throw new Error('dames lost');
  }
  if (!g.over) throw new Error('game did not end');
  return { w: (g.winner === 0) === aIsBrass ? 1 : 2, turns };
}
const N = Number(process.argv[2] || 400), only = process.argv[3];
const t0 = Date.now(); let tt = 0, gn = 0;
for (const [a, b] of [[1, 0], [2, 0], [2, 1]]) {
  if (only && only !== `${a}${b}`) continue;
  const r = { a: 0, b: 0 };
  for (let i = 0; i < N; i++) { const res = game([a, b], Math.floor(i / 2) + 1, i % 2 === 0); tt += res.turns; gn++; if (res.w === 1) r.a++; else r.b++; }
  const okk = r.a > r.b; if (!okk) bad++;
  lines.push(`${E.LEVELS[a].padEnd(8)} contre ${E.LEVELS[b].padEnd(8)} : ${r.a} parties gagnées, ${r.b} perdues sur ${N} (mêmes dés dans les deux sens)  ${okk ? 'OK' : 'TOO WEAK'}`);
}
if (gn) lines.push(`${gn} parties, toutes finies, ${Math.round(tt / gn)} tours en moyenne`);
lines.push(bad ? `${bad} check(s) failed` : 'rules hold (every step allowed, 15 dames kept, every game ended); each level beats the level below');
console.log(lines.join('\n'));
console.error(`${((Date.now() - t0) / 1000).toFixed(1)} s`);
if (N > 0 && !only) fs.writeFileSync(path.join(__dirname, 'evidence', 'levels-proof.txt'), lines.join('\n') + '\n');
process.exitCode = bad ? 1 : 0;
