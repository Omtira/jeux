// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à une patience courte où chaque paire se calcule, sur des donnes qu'ils savent gagnables ?
// Date: 2026-12-02
// Checks the rules on hand-made positions, then proves deals winnable: for each seed the solver
// looks for a way to clear the pyramid with 3 passes through the stock, and the win is replayed move
// by move with the game's own rules. Only the deals proven this way go into deals.js.
// Run: node prototypes/la-pyramide/prove.js [seeds to try]
'use strict';
const fs = require('fs'), path = require('path');
const P = require('./rules.js');
const C = (r, s) => s * 13 + r - 1;
const lines = []; let bad = 0;
const cases = [];
{ const g = P.deal(3); cases.push(['donne : 28 cartes en 7 rangées, 24 à la pioche', g.pyr.length === 28 && g.stock.length === 24 && new Set(g.pyr.concat(g.stock)).size === 52]); }
{ const g = P.deal(3); cases.push(['seule la rangée du bas est libre au départ', P.sources(g).filter(s => s[0] === 'p').length === 7]); }
{ const g = P.deal(3); g.pyr[21] = C(8, 0); g.pyr[22] = C(5, 1); g.pyr[23] = C(6, 2); const a = P.canPair(g, 'p21', 'p22'), b = P.canPair(g, 'p21', 'p23');
  P.pair(g, 'p21', 'p22'); cases.push(['deux cartes libres qui font 13 partent', a && !b && P.free(g, 15)]); }
{ const g = P.deal(3); g.pyr[24] = C(13, 3); cases.push(['le Roi part seul', P.canKing(g, 'p24')]); }
{ const g = P.deal(3); g.pyr[25] = C(11, 0); g.stock.push(C(2, 1)); cases.push(['la carte du dessus de la pioche se joue', P.canPair(g, 'p25', 's')]); }
{ const g = P.deal(3); let n = 0; while (P.canDraw(g)) P.draw(g); while (P.canTurn(g)) { P.turn(g); n++; while (P.canDraw(g)) P.draw(g); } cases.push(['la pioche se retourne 2 fois : 3 passages', n === 2 && !P.canTurn(g)]); }
for (const [name, ok] of cases) { if (!ok) bad++; lines.push(`règle : ${name}  ${ok ? 'OK' : 'FAUX'}`); }
function replay(seed, moves) {
  const g = P.deal(seed);
  for (const m of moves) {
    if (m.king) { if (!P.canKing(g, m.king)) return false; P.king(g, m.king); }
    else if (m.pair) { if (!P.canPair(g, m.pair[0], m.pair[1])) return false; P.pair(g, m.pair[0], m.pair[1]); }
    else if (m.draw) { if (!P.canDraw(g)) return false; P.draw(g); }
    else { if (!P.canTurn(g)) return false; P.turn(g); }
  }
  return P.won(g);
}
const N = Number(process.argv[2] || 600), proven = []; let longest = 0, tried = 0;
for (let seed = 1; seed <= N; seed++) {
  const r = P.solve(P.deal(seed), 300000); tried++;
  if (r.ok) { if (replay(seed, r.moves)) { proven.push(seed); longest = Math.max(longest, r.moves.length); } else { bad++; lines.push(`donne ${seed} : solution refusée au rejeu  FAUX`); } }
}
lines.push(`donnes essayées : ${tried} ; prouvées gagnables avec 3 passages (solution rejouée jusqu'à la victoire) : ${proven.length} ; la plus longue solution : ${longest} coups`);
lines.push(bad ? `${bad} check(s) failed` : `rules hold; ${proven.length} deals proven winnable, each replayed to a win with the game's own rules`);
console.log(lines.join('\n'));
if (N > 0) {
  fs.writeFileSync(path.join(__dirname, 'evidence', 'deals-proof.txt'), lines.join('\n') + '\n');
  fs.writeFileSync(path.join(__dirname, 'deals.js'), '// PROTOTYPE - NOT FOR PRODUCTION\n// The deals proven winnable with 3 passes by prove.js. Written by prove.js; do not edit by hand.\nwindow.PYRAMIDE_DEALS = [' + proven.join(',') + '];\n');
}
process.exitCode = bad ? 1 : 0;
