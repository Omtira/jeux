// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à une patience où tout se voit et où chaque donne se gagne en réfléchissant ?
// Date: 2026-12-02
// Checks the rules on hand-made positions, then proves deals winnable: for each seed the solver
// looks for a win with 4 cells, and the win is replayed move by move with the game's own rules
// (the run limit and the automatic moves included) until the 52 cards are home. Only the deals
// proven this way go into deals.js. Run: node prototypes/la-cellule-libre/prove.js [seeds to try]
'use strict';
const fs = require('fs'), path = require('path');
const F = require('./rules.js');
const C = (r, s) => s * 13 + r - 1; // rank 1-13, suit 0 spades 1 hearts 2 diamonds 3 clubs
const lines = []; let bad = 0;
const empty = () => ({ cols: [[], [], [], [], [], [], [], []], cells: [-1, -1, -1, -1], found: [0, 0, 0, 0], moves: 0 });
const cases = [];
{ const g = F.deal(5); cases.push(['donne : 8 colonnes, 4 de 7 cartes et 4 de 6, les 52 cartes', g.cols.map(c => c.length).join('') === '77776666' && new Set(g.cols.flat()).size === 52]); }
{ const g = empty(); g.cols[0] = [C(9, 0)]; g.cols[1] = [C(10, 1)]; g.cols[2] = [C(10, 3)]; cases.push(['on descend en alternant rouge et noir', F.canMove(g, 0, 0, 1) && !F.canMove(g, 0, 0, 2)]); }
{ const g = empty(); g.cols[0] = [C(5, 1), C(9, 0)]; for (let i = 1; i < 8; i++) g.cols[i] = [C(13, i % 4)]; g.cols[1] = []; cases.push(['n\'importe quelle carte va sur une colonne vide', F.canMove(g, 0, 1, 1)]); }
{ const g = empty(); g.cells = [C(4, 0), -1, -1, -1]; cases.push(['une cellule garde une seule carte', F.canMove(g, 'c0', 0, 'c1') && !F.canMove(g, 'c1', 0, 'c2')]); }
{ // a run of 5 needs (cells + 1) × 2^(empty columns): with 4 cells and no empty column, 5 cards move; with 3 cells, not
  const g = empty(); g.cols[0] = [C(13, 2), C(10, 0), C(9, 1), C(8, 0), C(7, 1), C(6, 0)]; g.cols[1] = [C(11, 1)];
  for (let i = 2; i < 8; i++) g.cols[i] = [C(13, i % 4)];
  const a = F.canMove(g, 0, 1, 1); g.cells = [C(1, 3), -1, -1, -1]; const b = F.canMove(g, 0, 1, 1);
  cases.push(['une suite se déplace selon les cellules et colonnes libres', a && !b && F.maxRun(g, false) === 4]); }
{ const g = empty(); g.cols[0] = [C(2, 0), C(1, 0)]; for (let i = 1; i < 8; i++) g.cols[i] = [C(13, i % 4)]; const up = F.autoUp(g); cases.push(['les cartes devenues inutiles montent seules', up.length === 2 && g.found[0] === 2]); }
{ const g = empty(); g.found = [3, 3, 0, 0]; g.cols[0] = [C(4, 0)]; for (let i = 1; i < 8; i++) g.cols[i] = [C(13, i % 4)]; const up = F.autoUp(g); cases.push(['une carte encore utile reste en place', up.length === 0]); }
for (const [name, ok] of cases) { if (!ok) bad++; lines.push(`règle : ${name}  ${ok ? 'OK' : 'FAUX'}`); }
function replay(seed, moves) {
  const g = F.deal(seed); F.autoUp(g);
  for (const m of moves) { if (!F.canMove(g, m.from, m.k, m.to)) return false; F.move(g, m.from, m.k, m.to); F.autoUp(g); }
  return F.won(g);
}
const N = Number(process.argv[2] || 600), proven = []; let tried = 0, longest = 0, nodes = 0;
for (let seed = 1; seed <= N; seed++) {
  const r = F.solve(F.deal(seed), 100000); tried++; nodes += r.nodes;
  if (r.ok) { if (replay(seed, r.moves)) { proven.push(seed); longest = Math.max(longest, r.moves.length); } else { bad++; lines.push(`donne ${seed} : solution refusée au rejeu  FAUX`); } }
}
lines.push(`donnes essayées : ${tried} ; prouvées gagnables avec 4 cellules (solution rejouée jusqu'à la victoire) : ${proven.length} ; la plus longue solution : ${longest} coups`);
lines.push(bad ? `${bad} check(s) failed` : `rules hold; ${proven.length} deals proven winnable, each replayed to a win with the game's own rules`);
console.log(lines.join('\n'));
if (N > 0) {
  fs.writeFileSync(path.join(__dirname, 'evidence', 'deals-proof.txt'), lines.join('\n') + '\n');
  fs.writeFileSync(path.join(__dirname, 'deals.js'), '// PROTOTYPE - NOT FOR PRODUCTION\n// The deals proven winnable with 4 cells by prove.js. Written by prove.js; do not edit by hand.\nwindow.CELLULE_DEALS = [' + proven.join(',') + '];\n');
}
process.exitCode = bad ? 1 : 0;
