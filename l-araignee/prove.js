// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à monter de 1 à 4 enseignes sur des donnes qu'ils savent gagnables ?
// Date: 2026-12-02
// Checks the rules on hand-made positions, then proves deals winnable at each level (1, 2 and 4
// suits): the solver looks for a win, and the win is replayed move by move with the game's own rules
// (the deals from the reserve and the runs that leave included) until the 8 runs are gone. Only the
// deals proven this way go into deals.js.
// Run: node prove.js level 1 200 ; node prove.js level 2 200 ; node prove.js level 4 150 ; node prove.js merge
'use strict';
const fs = require('fs'), path = require('path');
const A = require('./rules.js');
const lines = []; let bad = 0;
// a hand-made position: ids chosen for their rank (id % 13 + 1) and, with n = 4, their suit (floor(id / 13))
const id = (r, s) => s * 13 + r - 1;
const empty = n => ({ cols: [[], [], [], [], [], [], [], [], [], []], stock: [], done: [], doneIds: [], n, moves: 0 });
const cases = [];
{ const g = A.deal(3, 1); cases.push(['donne : 10 colonnes, 4 de 6 et 6 de 5, la dernière retournée, 50 en réserve', g.cols.map(c => c.length).join('') === '6666555555' && g.stock.length === 50 && g.cols.every(c => c.every((x, i) => x.up === (i === c.length - 1)))]); }
{ const g = A.deal(3, 4), all = g.cols.flat().map(x => x.id).concat(g.stock); cases.push(['deux paquets : 104 cartes, chaque carte deux fois', new Set(all).size === 104 && [0, 1, 2, 3].every(s => all.filter(i => A.suitOf(g, i) === s).length === 26)]); }
{ const g = empty(4); g.cols[0] = [{ id: id(6, 1), up: true }]; g.cols[1] = [{ id: id(7, 0), up: true }]; g.cols[2] = [{ id: id(7, 2), up: true }];
  cases.push(['on pose sur une valeur au-dessus, quelle que soit l\'enseigne', A.canMove(g, 0, 0, 1) && A.canMove(g, 0, 0, 2)]); }
{ const g = empty(4); g.cols[0] = [{ id: id(8, 0), up: true }, { id: id(7, 1), up: true }]; g.cols[1] = [{ id: id(9, 2), up: true }]; g.cols[2] = [{ id: id(8, 0), up: true }, { id: id(7, 0), up: true }];
  cases.push(['seule une suite de même enseigne se déplace d\'un bloc', !A.canMove(g, 0, 0, 1) && A.canMove(g, 2, 0, 1)]); }
{ const g = empty(4); for (let r = 13; r >= 2; r--) g.cols[0].push({ id: id(r, 3), up: true }); g.cols[0].unshift({ id: id(5, 1), up: false }); g.cols[1] = [{ id: id(1, 3), up: true }];
  const res = A.move(g, 1, 0, 0); cases.push(['une suite du Roi à l\'As part toute seule', res.gone === 3 && g.done.length === 1 && g.cols[0].length === 1 && g.cols[0][0].up]); }
{ const g = A.deal(3, 1); const a = A.canDeal(g); g.cols[9] = []; cases.push(['pas de distribution avec une colonne vide', a && !A.canDeal(g)]); }
{ const g = A.deal(3, 1); A.dealRow(g); cases.push(['une distribution : une carte retournée sur chaque colonne', g.stock.length === 40 && g.cols.every(c => c[c.length - 1].up)]); }
for (const [name, ok] of cases) { if (!ok) bad++; lines.push(`règle : ${name}  ${ok ? 'OK' : 'FAUX'}`); }
function replay(seed, n, moves) {
  const g = A.deal(seed, n);
  for (const m of moves) {
    if (m.deal) { if (!A.canDeal(g)) return false; A.dealRow(g); }
    else { if (!A.canMove(g, m.from, m.k, m.to)) return false; A.move(g, m.from, m.k, m.to); }
  }
  return A.won(g);
}
// Usage: node prove.js level <n> <seeds> [positions]  proves one level into evidence/deals-n<n>.json
//        node prove.js merge                           writes deals.js and evidence/deals-proof.txt from the three
const mode = process.argv[2] || 'merge';
if (mode === 'level') {
  const n = Number(process.argv[3]), tries = Number(process.argv[4] || 100), limit = Number(process.argv[5] || 100000), proven = [];
  let longest = 0, refused = 0;
  for (let seed = 1; seed <= tries; seed++) {
    const r = A.solve(A.deal(seed, n), limit);
    if (r.ok) { if (replay(seed, n, r.moves)) { proven.push(seed); longest = Math.max(longest, r.moves.length); } else refused++; }
  }
  fs.writeFileSync(path.join(__dirname, 'evidence', `deals-n${n}.json`), JSON.stringify({ n, tries, limit, proven, longest, refused }) + '\n');
  console.log(`${n} suit(s): ${proven.length} of ${tries} proven, ${refused} refused at replay`);
} else {
  const proven = {};
  for (const n of [1, 2, 4]) {
    const f = path.join(__dirname, 'evidence', `deals-n${n}.json`);
    if (!fs.existsSync(f)) { bad++; lines.push(`${n} enseigne(s) : pas encore prouvé (lance: node prove.js level ${n} <seeds>)  FAUX`); proven[n] = []; continue; }
    const r = JSON.parse(fs.readFileSync(f, 'utf8')); proven[n] = r.proven; if (r.refused) { bad++; lines.push(`${n} enseigne(s) : ${r.refused} solution(s) refusée(s) au rejeu  FAUX`); }
    lines.push(`${n} enseigne${n > 1 ? 's' : ''} : donnes essayées ${r.tries} ; prouvées gagnables (solution rejouée jusqu'à la victoire) : ${r.proven.length} ; la plus longue solution : ${r.longest} coups ; recherche limitée à ${r.limit} positions`);
  }
  lines.push(bad ? `${bad} check(s) failed` : `rules hold; ${proven[1].length + proven[2].length + proven[4].length} deals proven winnable, each replayed to a win with the game's own rules`);
  console.log(lines.join('\n'));
  fs.writeFileSync(path.join(__dirname, 'evidence', 'deals-proof.txt'), lines.join('\n') + '\n');
  fs.writeFileSync(path.join(__dirname, 'deals.js'), '// PROTOTYPE - NOT FOR PRODUCTION\n// The deals proven winnable by prove.js, by number of suits. Written by prove.js; do not edit by hand.\nwindow.ARAIGNEE_DEALS = ' + JSON.stringify(proven) + ';\n');
  process.exitCode = bad ? 1 : 0;
}
