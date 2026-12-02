// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à des manches courtes où le bon 8 au bon moment fait gagner ?
// Date: 2026-12-02
// Checks the rules on hand-made positions, then the three levels: every card played is allowed,
// the 52 cards are all still there after every action, every round ends, and in one-against-one
// each level wins more rounds than it loses against the level below, each side starting half the
// rounds. Rounds with 3 and 4 players are played too, to check they end.
// Run: node prototypes/le-huit-americain/prove.js [rounds per pairing]
'use strict';
const fs = require('fs'), path = require('path');
const E = require('./rules.js');
const C = (r, s) => s * 13 + r - 1;
function rngFrom(seed) { let s = seed | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const lines = []; let bad = 0;
const cases = [];
{ const g = E.newRound(4, 2); cases.push(['2 joueurs : 8 cartes chacun, une carte retournée', g.hands.every(h => h.length === 8) && g.discard.length === 1 && g.stock.length === 35]); }
{ const g = E.newRound(4, 4); cases.push(['4 joueurs : 7 cartes chacun', g.hands.every(h => h.length === 7) && g.stock.length === 23]); }
{ const g = E.newRound(4, 2); g.discard = [C(5, 1)]; g.suit = 1; g.hands[0] = [C(9, 1), C(5, 3), C(10, 0), C(8, 2)];
  const p = E.playable(g); cases.push(['même couleur, même valeur, ou un 8', p.includes(C(9, 1)) && p.includes(C(5, 3)) && p.includes(C(8, 2)) && !p.includes(C(10, 0))]);
  E.play(g, C(8, 2), 3); cases.push(['le 8 fait choisir la couleur suivante', g.suit === 3 && E.fits(g, C(2, 3)) && !E.fits(g, C(2, 1))]); }
{ const g = E.newRound(4, 2); g.discard = [C(5, 1)]; g.suit = 1; g.hands[0] = [C(10, 0)]; g.stock.push(C(12, 1)); E.draw(g);
  cases.push(['on pioche, et seule la carte piochée peut se jouer', JSON.stringify(E.playable(g)) === JSON.stringify([C(12, 1)]) && !E.canDraw(g)]); }
{ const g = E.newRound(4, 2); g.stock = []; g.discard = [C(2, 0), C(3, 0), C(4, 0)]; g.hands[0] = [C(10, 1)]; g.suit = 0; E.draw(g);
  cases.push(['pioche vide : la défausse redevient la pioche', g.discard.length === 1 && g.discard[0] === C(4, 0) && g.hands[0].length === 2]); }
{ const g = E.newRound(4, 2); g.hands[0] = [C(3, 2)]; g.discard = [C(3, 1)]; g.suit = 1; E.play(g, C(3, 2)); cases.push(['main vide : la manche est gagnée', g.winner === 0 && g.reason === 'empty']); }
for (const [name, ok] of cases) { if (!ok) bad++; lines.push(`règle : ${name}  ${ok ? 'OK' : 'FAUX'}`); }
function round(levels, seed, starter) {
  const g = E.newRound(seed, levels.length), rnd = rngFrom(seed * 31 + 7); g.turn = starter;
  let guard = 3000;
  while (g.winner === -1 && guard--) {
    const d = E.MOVERS[levels[g.turn]](g, rnd);
    if (d.play !== undefined && !E.playable(g).includes(d.play)) throw new Error('card not allowed');
    if (d.draw && !E.canDraw(g)) throw new Error('draw not allowed');
    E.act(g, d);
    const n = g.hands.flat().length + g.stock.length + g.discard.length; if (n !== 52) throw new Error('cards lost');
  }
  if (g.winner === -1) throw new Error('round did not end');
  return g;
}
const N = Number(process.argv[2] || 1000);
for (const [a, b] of [[1, 0], [2, 0], [2, 1]]) {
  const r = { a: 0, b: 0, tie: 0 };
  for (let i = 0; i < N; i++) { const g = round([a, b], i + 1, i % 2); if (g.winner === 0) r.a++; else if (g.winner === 1) r.b++; else r.tie++; }
  const ok = r.a > r.b; if (!ok) bad++;
  lines.push(`${E.LEVELS[a].padEnd(8)} contre ${E.LEVELS[b].padEnd(8)} : ${r.a} manches gagnées, ${r.b} perdues, ${r.tie} égalités sur ${N}  ${ok ? 'OK' : 'TOO WEAK'}`);
}
for (const n of [3, 4]) {
  let ended = 0, blocked = 0, wins = [0, 0, 0, 0];
  for (let i = 0; i < 300; i++) { const lv = n === 3 ? [2, 1, 0] : [2, 1, 0, 0]; const g = round(lv, 5000 + i, i % n); ended++; if (g.reason === 'blocked') blocked++; if (g.winner >= 0) wins[g.winner]++; }
  lines.push(`${n} joueurs (Expert, Malin, Débutant${n === 4 ? ', Débutant' : ''}) : ${ended} manches toutes finies, ${blocked} bloquées ; manches gagnées ${wins.slice(0, n).join(' / ')}`);
}
lines.push(bad ? `${bad} check(s) failed` : `rules hold (every card allowed, 52 cards kept, every round ended); each level beats the level below one against one`);
console.log(lines.join('\n'));
if (N > 0) fs.writeFileSync(path.join(__dirname, 'evidence', 'levels-proof.txt'), lines.join('\n') + '\n');
process.exitCode = bad ? 1 : 0;
