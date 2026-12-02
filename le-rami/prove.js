// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à une manche de rami où l'on construit sa main en surveillant ce que l'autre ramasse ?
// Date: 2026-12-02
// Checks the rules on hand-made positions, then the three levels against each other: every action
// is one the rules allow (rules.js throws otherwise), the 108 cards are all still there after every
// action, every round ends, and each level wins more rounds than it loses against the level below,
// each side starting half the rounds.
// Run: node prototypes/le-rami/prove.js [rounds per pairing]
'use strict';
const fs = require('fs'), path = require('path');
const E = require('./rules.js');
const C = (r, s, deck = 0) => deck * 52 + s * 13 + r - 1, J = 104; // C(rank, suit): 0 pique, 1 cœur, 2 carreau, 3 trèfle
function rngFrom(seed) { let s = seed | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const lines = []; let bad = 0;
const cases = [];
const ok = ids => !!E.makeMeld(ids);
{ const g = E.newRound(4); cases.push(['13 cartes chacun, deux jeux et 4 jokers, une carte retournée', g.hands.every(h => h.length === 13) && g.discard.length === 1 && g.stock.length === 81 && new Set(g.hands.flat().concat(g.stock, g.discard)).size === 108]); }
cases.push(['suite : 3 cartes qui se suivent dans la même couleur', ok([C(5, 1), C(6, 1), C(7, 1)]) && !ok([C(5, 1), C(6, 1), C(7, 2)]) && !ok([C(5, 1), C(6, 1), C(8, 1)])]);
cases.push(['l\'As en bas (A-2-3) ou en haut (D-R-A), jamais R-A-2', ok([C(1, 0), C(2, 0), C(3, 0)]) && ok([C(12, 0), C(13, 0), C(1, 0)]) && !ok([C(13, 0), C(1, 0), C(2, 0)])]);
cases.push(['brelan et carré : même valeur, couleurs différentes', ok([C(9, 0), C(9, 1), C(9, 3)]) && ok([C(9, 0), C(9, 1), C(9, 2), C(9, 3)]) && !ok([C(9, 0), C(9, 0, 1), C(9, 3)])]);
cases.push(['un joker remplace une carte, un seul par combinaison', ok([C(5, 1), J, C(7, 1)]) && ok([C(4, 2), C(4, 3), J]) && !ok([C(5, 1), J, J + 1])]);
{ const m = E.makeMeld([C(12, 0), C(13, 0), C(1, 0)]), s = E.makeMeld([C(1, 1), C(1, 2), C(1, 3)]), lo = E.makeMeld([C(1, 2), C(2, 2), C(3, 2)]);
  cases.push(['points : figures 10, As 11 en haut et dans un brelan, 1 en bas', m.value === 31 && s.value === 33 && lo.value === 6]); }
{ const g = E.newRound(4); g.phase = 'play'; g.hands[0] = [C(10, 0), C(10, 1), C(10, 2), C(5, 3), C(6, 3), C(7, 3), C(2, 1)];
  cases.push(['ouvrir à 50 est refusé, à 51 accepté', E.whyLay(g, [[C(10, 0), C(10, 1), C(10, 2)], [C(5, 3), C(6, 3), C(7, 3)]]) !== '' ]);
  g.hands[0].push(C(8, 3)); const why = E.whyLay(g, [[C(10, 0), C(10, 1), C(10, 2)], [C(5, 3), C(6, 3), C(7, 3), C(8, 3)]]);
  cases.push(['… 30 + 26 = 56 points ouvrent', why === '']); }
{ const g = E.newRound(4); g.hands[0] = [C(13, 0), C(13, 1), C(12, 2), C(12, 3), C(11, 0), C(11, 1), C(11, 2), C(3, 3)]; g.discard = [C(5, 1), C(13, 2)];
  const can = E.whyTake(g) === ''; E.act(g, { type: 'take' });
  const must = E.whyDiscard(g, C(3, 3)) !== '' && E.whyLay(g, [[C(11, 0), C(11, 1), C(11, 2)], [C(12, 2), C(12, 3), C(3, 3)]]) !== '';
  g.hands[0].push(J); const yes = E.whyLay(g, [[C(13, 0), C(13, 1), C(13, 2)], [C(11, 0), C(11, 1), C(11, 2)]]) === '';
  cases.push(['la défausse prise avant d\'ouvrir doit servir à l\'ouverture', can && must && yes]);
  const g2 = E.newRound(4); g2.hands[0] = [C(2, 0), C(9, 1)]; g2.discard = [C(5, 3)]; cases.push(['… et ne se prend pas si elle ne fait pas ouvrir', E.whyTake(g2) !== '']); }
{ const g = E.newRound(4); g.phase = 'play'; g.opened = [true, true]; g.melds = [Object.assign(E.makeMeld([C(5, 1), J, C(7, 1)]), { o: 1 })]; g.hands[0] = [C(8, 1), C(6, 1), C(2, 2), C(4, 1)];
  const add = E.whyAdd(g, 0, [C(8, 1)]) === '' && E.whyAdd(g, 0, [C(2, 2)]) !== ''; E.act(g, { type: 'add', mi: 0, ids: [C(8, 1)] });
  E.act(g, { type: 'swap', mi: 0, c: C(6, 1) }); const back = g.hands[0].includes(J) && g.owe === J && E.whyDiscard(g, C(2, 2)) !== '';
  E.act(g, { type: 'add', mi: 0, ids: [C(4, 1), J] }); const run = g.melds[0].lo === 4 && g.melds[0].cards.length === 6 && E.isJ(g.melds[0].cards[5]);
  cases.push(['compléter la combinaison de l\'autre, reprendre le joker et le reposer', add && back && run && g.owe === -1]); }
{ const g = E.newRound(4); g.stock = []; g.discard = [C(2, 0), C(3, 0), C(4, 0)]; E.act(g, { type: 'stock' });
  cases.push(['pioche vide : la défausse redevient la pioche', g.discard.length === 1 && g.discard[0] === C(4, 0) && g.hands[0].length === 14]); }
{ const g = E.newRound(4); g.phase = 'play'; g.opened = [true, false]; g.hands[0] = [C(9, 0), C(9, 1), C(9, 2), C(4, 3)]; E.act(g, { type: 'lay', groups: [[C(9, 0), C(9, 1), C(9, 2)]] }); E.act(g, { type: 'discard', c: C(4, 3) });
  cases.push(['main vide : la manche est gagnée', g.winner === 0 && g.reason === 'empty']); }
for (const [name, okk] of cases) { if (!okk) bad++; lines.push(`règle : ${name}  ${okk ? 'OK' : 'FAUX'}`); }

function round(levels, seed, starter) {
  const g = E.newRound(seed, starter), rnd = rngFrom(seed * 31 + 7);
  let guard = 6000;
  while (g.winner === -1 && guard--) {
    E.act(g, E.aiStep(g, levels[g.turn], rnd)); // throws on anything the rules forbid
    const n = g.hands.flat().length + g.stock.length + g.discard.length + g.melds.reduce((a, m) => a + m.cards.length, 0);
    if (n !== 108) throw new Error('cards lost');
  }
  if (g.winner === -1) throw new Error('round did not end');
  return g;
}
const N = Number(process.argv[2] || 600), only = process.argv[3];
const t0 = Date.now();
let turns = 0, rounds = 0, blocked = 0;
for (const [a, b] of [[1, 0], [2, 0], [2, 1]]) {
  if (only && only !== `${a}${b}`) continue;
  const r = { a: 0, b: 0, tie: 0 };
  for (let i = 0; i < N; i++) { const g = round([a, b], i + 1, i % 2); rounds++; turns += g.drops[0].length + g.drops[1].length; if (g.reason === 'blocked') blocked++; if (g.winner === 0) r.a++; else if (g.winner === 1) r.b++; else r.tie++; }
  const okk = r.a > r.b; if (!okk) bad++;
  lines.push(`${E.LEVELS[a].padEnd(8)} contre ${E.LEVELS[b].padEnd(8)} : ${r.a} manches gagnées, ${r.b} perdues, ${r.tie} égalités sur ${N}  ${okk ? 'OK' : 'TOO WEAK'}`);
}
if (rounds) lines.push(`${rounds} manches jouées, toutes finies (${blocked} arrêtées faute de pioche) ; ${Math.round(turns / rounds)} défausses par manche en moyenne`);
lines.push(bad ? `${bad} check(s) failed` : `rules hold (every action allowed, 108 cards kept, every round ended); each level beats the level below`);
console.log(lines.join('\n'));
console.error(`${((Date.now() - t0) / 1000).toFixed(1)} s`);
if (N > 0 && !only) fs.writeFileSync(path.join(__dirname, 'evidence', 'levels-proof.txt'), lines.join('\n') + '\n');
process.exitCode = bad ? 1 : 0;
