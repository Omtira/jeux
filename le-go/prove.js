// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à un go court où chaque pierre compte et où l'ordinateur explique son compte ?
// Date: 2026-12-03
// Checks the rules on hand-made positions, then the three levels against each other on 9×9 with a
// komi of 7: every move is legal (rules.js throws otherwise), every game ends (two passes, or 200
// moves) and is counted the Chinese way with the dead stones the computer finds, and each level wins
// more games than it loses against the level below, each side playing brass half the games.
// Run: node prototypes/le-go/prove.js [games per pairing] [only pairing, e.g. 21]
'use strict';
const fs = require('fs'), path = require('path');
const E = require('./rules.js');
const P = E.pt;
function rngFrom(seed) { let s = seed | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const lines = []; let bad = 0; const cases = [];
const game0 = (stones, turn = 1) => { const g = E.newGame(); for (const [r, c, v] of stones) g.b[P(r, c)] = v; g.turn = turn; return g; };
{ const g = E.newGame(); cases.push(['plateau 9×9 vide, le laiton commence, komi 7', E.POINTS.length === 81 && g.turn === 1 && g.komi === 7]); }
{ const g = game0([[0, 1, 1], [1, 0, 1], [0, 0, 2]]); cases.push(['un groupe sans liberté est capturé', (() => { const g2 = game0([[0, 1, 1], [0, 0, 2]]); E.play(g2, P(1, 0)); return g2.b[P(0, 0)] === 0 && g2.prisoners[1] === 1; })()]); }
{ const g = game0([[0, 1, 2], [1, 0, 2]]); cases.push(['le suicide est interdit', !E.legal(g, P(0, 0))]); }
{ const g = game0([[0, 1, 2], [1, 0, 2], [1, 1, 1], [0, 2, 1]]); cases.push(['… sauf s\'il capture', (() => { const g2 = game0([[0, 1, 2], [1, 0, 1], [1, 1, 1], [0, 2, 1]]); return E.legal(g2, P(0, 0)); })()]); }
{ // ko: brass takes one ivory stone, ivory may not take back at once
  const g = game0([[0, 1, 1], [1, 0, 1], [1, 2, 1], [2, 1, 1], [0, 2, 2], [1, 3, 2], [2, 2, 2], [1, 1, 2]], 1);
  // brass plays nothing here; build the classic ko shape instead
  const k = game0([[1, 0, 1], [0, 1, 1], [2, 1, 1], [1, 3, 2], [0, 2, 2], [2, 2, 2], [1, 2, 1]], 2);
  E.play(k, P(1, 1)); // ivory takes the brass stone at (1,2)
  const forbidden = k.ko === P(1, 2) && !E.legal(k, P(1, 2));
  E.play(k, P(5, 5)); E.play(k, P(6, 6)); // elsewhere, then the ko is lifted
  cases.push(['le ko : pas de reprise immédiate, permise un coup plus tard', forbidden && E.legal(k, P(1, 2))]); }
{ const g = E.newGame(); E.pass(g); E.pass(g); cases.push(['deux passes de suite arrêtent la partie', g.over]); }
{ const g = E.newGame(); for (let r = 0; r < 9; r++) { g.b[P(r, 3)] = 1; g.b[P(r, 5)] = 2; } const c = E.count(g);
  cases.push(['compte à la chinoise : pierres + territoire, komi 7', c.area[1] === 36 && c.area[2] === 36 && c.score === -7]); }
{ const g = E.newGame(); for (let r = 0; r < 9; r++) { g.b[P(r, 3)] = 1; g.b[P(r, 5)] = 2; } g.b[P(4, 7)] = 1; const dead = new Set([P(4, 7)]);
  cases.push(['une pierre morte est retirée et son point va à l\'autre', E.count(g, dead).area[2] === 36 && E.count(g).area[2] === 9]); }
{ const g = E.newGame(2); cases.push(['handicap : pierres posées, l\'ivoire commence, komi 0,5', E.count(g).area[1] >= 2 && g.turn === 2 && g.komi === 0.5]); }
for (const [n, okk] of cases) { if (!okk) bad++; lines.push(`règle : ${n}  ${okk ? 'OK' : 'FAUX'}`); }

// A game: lv[0] plays brass when aIsBrass. Two random opening stones make games differ.
function game(lv, seed, aIsBrass) {
  const g = E.newGame(), r = rngFrom(seed), rnd = rngFrom(seed * 7 + 3);
  for (let k = 0; k < 2; k++) { const c = E.candidates(g); E.play(g, c[Math.floor(r() * c.length)]); }
  let moves = 0;
  while (!g.over && moves++ < 200) {
    const who = (g.turn === 1) === aIsBrass ? 0 : 1, i = E.decide(g, lv[who], rnd);
    if (i < 0) E.pass(g); else E.play(g, i);
  }
  const s = E.count(g, E.deadStones(g, rnd, 200)).score;
  const brassWins = s > 0;
  return { w: brassWins === aIsBrass ? 1 : 2, moves, ended: g.over };
}
const N = Number(process.argv[2] || 100), only = process.argv[3], from = Number(process.argv[4] || 0), log = process.argv[5]; // games from..N-1 of the pairing; each game's result appended to `log`
const t0 = Date.now(); let ended = 0, played = 0, mv = 0;
for (const [a, b] of [[1, 0], [2, 0], [2, 1]]) {
  if (only && only !== `${a}${b}`) continue;
  const r = { a: 0, b: 0 };
  for (let i = from; i < N; i++) { const t1 = Date.now(), res = game([a, b], Math.floor(i / 2) + 1, i % 2 === 0); played++; mv += res.moves; if (res.ended) ended++; if (res.w === 1) r.a++; else r.b++; if (log) fs.appendFileSync(log, `${a}${b}	${i}	${res.w}	${res.moves}	${res.ended ? 'fin' : '200'}	${((Date.now() - t1) / 1000).toFixed(1)}
`); }
  const okk = r.a > r.b; if (!okk) bad++;
  lines.push(`${E.LEVELS[a].padEnd(8)} contre ${E.LEVELS[b].padEnd(8)} : ${r.a} parties gagnées, ${r.b} perdues sur ${N - from} (komi 7, chaque niveau au laiton une partie sur deux)  ${okk ? 'OK' : 'TOO WEAK'}`);
}
if (played) lines.push(`${played} parties, ${ended} finies par deux passes, les autres comptées au 200e coup ; ${Math.round(mv / played)} coups en moyenne`);
lines.push(bad ? `${bad} check(s) failed` : 'rules hold (every move legal, every game counted); each level beats the level below');
console.log(lines.join('\n'));
console.error(`${((Date.now() - t0) / 1000).toFixed(1)} s`);
if (N > 0 && !only) fs.writeFileSync(path.join(__dirname, 'evidence', 'levels-proof.txt'), lines.join('\n') + '\n');
process.exitCode = bad ? 1 : 0;
