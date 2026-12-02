// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à revenir chaque jour pour une donne qu'ils savent gagnable ?
// Date: 2026-12-02
// Checks the rules on hand-made positions, then proves deals winnable: for each seed, the solver
// looks for a win with the stock turned three cards at a time, and the win is replayed move by move
// with the game's own rules (draws included) until the 52 cards are home, once drawing three cards and
// once drawing one. Only the deals proven both ways go into deals.js.
// Run: node prototypes/la-patience/prove.js [seeds to try]
'use strict';
const fs = require('fs'), path = require('path');
const P = require('./rules.js');
const C = (r, s) => s * 13 + r - 1; // rank 1-13, suit 0 spades 1 hearts 2 diamonds 3 clubs
const lines = []; let bad = 0;
const cases = [];
{ const g = P.deal(7); const n = g.cols.reduce((s, c) => s + c.length, 0); cases.push(['donne : 7 colonnes de 1 à 7 cartes, la dernière retournée, 24 à la pioche', n === 28 && g.stock.length === 24 && g.cols.every((c, i) => c.length === i + 1 && c.every((x, j) => x.up === (j === i)))]); }
{ const g = P.deal(7); g.cols[0] = [{ c: C(9, 0), up: true }]; g.cols[1] = [{ c: C(10, 1), up: true }]; g.cols[2] = [{ c: C(10, 3), up: true }];
  cases.push(['on descend en alternant rouge et noir', P.canMove(g, 0, 0, 1) && !P.canMove(g, 0, 0, 2)]); }
{ const g = P.deal(7); g.cols[3] = []; g.cols[0] = [{ c: C(12, 1), up: true }]; g.cols[1] = [{ c: C(13, 0), up: true }];
  cases.push(['seul un Roi va sur une colonne vide', !P.canMove(g, 0, 0, 3) && P.canMove(g, 1, 0, 3)]); }
{ const g = P.deal(7); g.found = [0, 0, 0, 0]; g.cols[0] = [{ c: C(2, 0), up: true }]; g.cols[1] = [{ c: C(1, 0), up: true }];
  const a = P.canMove(g, 0, 0, 'f'); P.move(g, 1, 0, 'f'); cases.push(['les fondations montent de l\'As au Roi', !a && P.canMove(g, 0, 0, 'f')]); }
{ const g = P.deal(7); g.cols[0] = [{ c: C(5, 0), up: false }, { c: C(9, 0), up: true }]; g.cols[1] = [{ c: C(10, 1), up: true }];
  P.move(g, 0, 1, 1); cases.push(['la carte cachée se retourne', g.cols[0][0].up === true]); }
{ const g = P.deal(7, 3); P.drawCards(g); const a = g.waste.length === 3; while (g.stock.length) P.drawCards(g); P.drawCards(g);
  cases.push(['la pioche tire 3 cartes, puis la défausse se retourne', a && g.waste.length === 0 && g.stock.length === 24]); }
for (const [name, ok] of cases) { if (!ok) bad++; lines.push(`règle : ${name}  ${ok ? 'OK' : 'FAUX'}`); }
// Replays a solver solution with the game's rules; returns true when all 52 cards are home.
function replay(seed, moves, draw) {
  const g = P.deal(seed, draw);
  for (const m of moves) {
    if (m.t === 's') {
      const target = P.toSolver(g).D[m.i]; let guard = 60;
      while ((!g.waste.length || g.waste[g.waste.length - 1] !== target) && guard--) P.drawCards(g);
      if (!P.canMove(g, 'w', 0, m.to)) return false; P.move(g, 'w', 0, m.to);
    } else if (m.t === 'f') { const k = g.cols[m.col].length - 1; if (!P.canMove(g, m.col, k, 'f')) return false; P.move(g, m.col, k, 'f'); }
    else { if (!P.canMove(g, m.col, m.k, m.to)) return false; P.move(g, m.col, m.k, m.to); }
  }
  return P.won(g);
}
const N = Number(process.argv[2] || 600), proven = []; let tried = 0, nodes = 0, longest = 0;
for (let seed = 1; seed <= N; seed++) {
  const r = P.solve(P.deal(seed, 3), 60000); tried++; nodes += r.nodes;
  if (r.ok) { if (replay(seed, r.moves, 3) && replay(seed, r.moves, 1)) { proven.push(seed); longest = Math.max(longest, r.moves.length); } else { bad++; lines.push(`donne ${seed} : solution refusée au rejeu  FAUX`); } }
}
lines.push(`donnes essayées : ${tried} ; prouvées gagnables (solution rejouée jusqu'à la victoire en tirant 3 cartes, puis en tirant 1 carte) : ${proven.length} ; la plus longue solution : ${longest} coups`);
lines.push(bad ? `${bad} check(s) failed` : `rules hold; ${proven.length} deals proven winnable, each replayed to a win with the game's own rules, drawing three and drawing one`);
console.log(lines.join('\n'));
if (N > 0) {
  fs.writeFileSync(path.join(__dirname, 'evidence', 'deals-proof.txt'), lines.join('\n') + '\n');
  fs.writeFileSync(path.join(__dirname, 'deals.js'), '// PROTOTYPE - NOT FOR PRODUCTION\n// The deals proven winnable by prove.js (drawing three, so drawing one too). Written by prove.js; do not edit by hand.\nwindow.PATIENCE_DEALS = [' + proven.join(',') + '];\n');
}
process.exitCode = bad ? 1 : 0;
