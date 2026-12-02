// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les joueurs de tout âge trouvent-ils plaisir à chercher l'ordre des touches, et la guirlande donne-t-elle envie de continuer ?
// Date: 2026-12-02
// Proves every level: its start is not already lit, the solver finds the fewest touches that
// light it, and replaying those touches through the game's toggle lights every lantern.
// Run: node prototypes/allume-les-tous/prove.js
'use strict';
const fs = require('fs'), path = require('path');
const T = require('./levels.js');
const lines = []; let bad = 0;
T.LEVELS.forEach((L, i) => {
  const E = T.effects(L), lit = T.startOf(L), off = lit.filter(v => !v).length, sol = T.solve(L, lit);
  let ok = off > 0 && !!sol;
  if (sol) { const t = lit.slice(); for (const j of sol) T.press(E, t, j); ok = ok && t.every(Boolean); }
  if (!ok) bad++;
  const kinds = [...new Set(T.cellsOf(L).map(k => k.kind))].join('+');
  lines.push(`${String(i + 1).padStart(2)} ${L.name.padEnd(22)} ${String(E.length).padStart(2)} lanternes (${kinds})  ${off} éteintes au départ  ${ok ? 'SOLVED' : 'NOT SOLVED'}  minimum ${sol ? sol.length : '-'} touches`);
});
lines.push(bad ? `${bad} level(s) not proven` : `all ${T.LEVELS.length} levels proven: scrambled from a lit garden by real touches, fewest touches found and replayed`);
console.log(lines.join('\n'));
fs.writeFileSync(path.join(__dirname, 'evidence', 'levels-proof.txt'), lines.join('\n') + '\n');
process.exitCode = bad ? 1 : 0;
