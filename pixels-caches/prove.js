// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les joueurs de tout âge comprennent-ils les indices chiffrés et prennent-ils plaisir à voir le dessin apparaître ?
// Date: 2026-12-02
// Proves every grid: square, the right size for its book, and solved by line logic alone from its
// clues to exactly its picture, which makes the solution unique.
// Run: node prototypes/pixels-caches/prove.js
'use strict';
const fs = require('fs'), path = require('path');
const X = require('./pictures.js');
const SIZE = [5, 10, 15], lines = []; let bad = 0;
X.LIST.forEach((P, i) => {
  const n = P.rows.length, m = P.rows[0].length, shape = P.rows.every(r => r.length === m) && n === m && n === SIZE[P.book];
  const C = X.cluesOf(P), res = shape ? X.logicSolve(C, n, m) : { solved: false, passes: 0 };
  const same = res.solved && P.rows.every((row, r) => [...row].every((ch, c) => (ch !== '.') === (res.grid[r][c] === 1)));
  const unknown = res.grid ? res.grid.flat().filter(v => v === -1).length : '-';
  const ok = shape && same; if (!ok) bad++;
  const cells = P.rows.join('').replace(/\./g, '').length;
  lines.push(`${String(i + 1).padStart(2)} ${P.name.padEnd(18)} ${n}x${m}  ${cells} cases  ${ok ? 'SOLVED BY LOGIC' : shape ? 'NOT SOLVED (' + unknown + ' unknown)' : 'BAD SHAPE'}  ${res.passes} passes`);
});
lines.push(bad ? `${bad} grid(s) not proven` : `all ${X.LIST.length} grids solved by line logic alone: one solution each`);
console.log(lines.join('\n'));
fs.writeFileSync(path.join(__dirname, 'evidence', 'levels-proof.txt'), lines.join('\n') + '\n');
process.exitCode = bad ? 1 : 0;
