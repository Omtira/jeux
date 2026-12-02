// PROTOTYPE - NOT FOR PRODUCTION
// Question: Un joueur de tout âge prend-il plaisir à chercher, et l'animation de l'ombre récompense-t-elle assez pour donner envie de remplir le livre ?
// Date: 2026-12-02
// Proves every silhouette: area 16, the drawn pieces (when drawn as pieces) are the seven tangram
// pieces without overlap, and the solver finds a cover of the shadow alone. Writes solutions.js
// (one solution per silhouette, for hints and the figures scene) and evidence/levels-proof.txt.
// Run: node prototypes/ombres-chinoises/prove.js
'use strict';
const fs = require('fs'), path = require('path');
const T = require('./shapes.js'), F = require('./figures.js');

const area = poly => Math.abs(poly.reduce((s, p, i) => { const q = poly[(i + 1) % poly.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const lines = [], sols = [];
let bad = 0;
F.LIST.forEach((f, i) => {
  const quarters = T.quarters(f.polys);
  const res = T.solve(f.polys, 1);
  const many = T.solve(f.polys, 500).solutions.length;
  const ok = quarters.length === 64 && res.solutions.length > 0;
  if (!ok) bad++;
  const xs = f.polys.flat().map(p => p[0]), ys = f.polys.flat().map(p => p[1]);
  const size = `${Math.max(...xs) - Math.min(...xs)}x${Math.max(...ys) - Math.min(...ys)}`;
  lines.push(`${String(i + 1).padStart(2)} ${f.name.padEnd(22)} quarters ${quarters.length}/64 area ${(quarters.length / 4).toFixed(2)} size ${size}  ${ok ? 'SOLVED' : 'NO SOLUTION'}  solutions found ${many >= 500 ? '500+' : many}`);
  // the reference cover (hints, help lines): the pieces as drawn when the figure was drawn as pieces
  let ref = ok ? res.solutions[0] : null;
  if (ok && f.polys.ref) ref = f.polys.ref.map(([t, name, x, y]) => {
    const sig = pts => pts.map(p => p.join(',')).sort().join(' ');
    const o = T.ORIENT[t].findIndex(z => sig(z.pts) === sig(F.NAMED[t][name]));
    if (o < 0) throw new Error(`${f.name}: ${t} ${name} is not a known orientation`);
    return { t, o, x, y };
  });
  sols.push(ref);
});
lines.push(bad ? `${bad} silhouette(s) not proven` : `all ${F.LIST.length} silhouettes proven solvable`);
console.log(lines.join('\n'));
const here = __dirname;
fs.writeFileSync(path.join(here, 'evidence', 'levels-proof.txt'), lines.join('\n') + '\n');
fs.writeFileSync(path.join(here, 'solutions.js'), '// PROTOTYPE - NOT FOR PRODUCTION\n// Written by prove.js: one cover of each silhouette by the seven pieces (type, orientation index, grid x, y).\nwindow.SOLUTIONS = ' + JSON.stringify(sols) + ';\n');
process.exitCode = bad ? 1 : 0;
