// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les joueurs de tout âge trouvent-ils la solution du loup, de la chèvre et du chou, et ont-ils envie d'enchaîner les variantes ?
// Date: 2026-12-02
// Proves every level: a breadth-first search from the start finds the shortest crossing plan,
// whose length is the 3-star goal; every crossing of the plan is replayed through the game's rules.
// Run: node prototypes/la-traversee/prove.js
'use strict';
const fs = require('fs'), path = require('path');
const T = require('./levels.js');
const lines = []; let bad = 0;
T.LEVELS.forEach((L, i) => {
  const s = T.solve(L);
  let ok = !!s, st = T.start(L);
  if (s) for (const who of s.path) { const r = T.cross(L, st, who); if (!r.ok) { ok = false; break; } st = r.next; }
  ok = ok && T.done(L, st);
  if (!ok) bad++;
  const names = who => who.map(id => T.KINDS[L.people.find(p => p.id === id).kind]).join(' + ');
  lines.push(`${String(i + 1).padStart(2)} ${L.name.padEnd(32)} ${ok ? 'SOLVED' : 'NO SOLUTION'}  ${s ? s.path.length : '-'} traversées (minimum)  ${s ? s.states : 0} états visités`);
  if (s) lines.push('    ' + s.path.map(names).join('  |  '));
});
lines.push(bad ? `${bad} level(s) not proven` : `all ${T.LEVELS.length} levels proven solvable, each plan replayed through the rules`);
console.log(lines.join('\n'));
fs.writeFileSync(path.join(__dirname, 'evidence', 'levels-proof.txt'), lines.join('\n') + '\n');
process.exitCode = bad ? 1 : 0;
