// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à une vraie partie d'échecs sur un bel objet, contre un ordinateur dont le niveau se sent ?
// Date: 2026-12-03
// Checks the rules: move counts on five known positions (perft), then hand-made cases (castling, en
// passant, promotion, check, mate, stalemate, repetition, fifty moves, bare material, notation).
// Then the three levels against each other: every move is allowed (rules.js throws otherwise), and each
// level wins more games than it loses against the level below, playing each colour half the games.
// Run: node prototypes/les-echecs/prove.js [games per pairing] [only pairing, e.g. 21] [first game] [log file]
'use strict';
const fs = require('fs'), path = require('path');
const E = require('./rules.js');
function rngFrom(seed) { let s = seed | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const lines = []; let bad = 0; const cases = [];
const sq = n => (n.charCodeAt(0) - 97) + (Number(n[1]) - 1) * 8;
const go = (g, a, b, promo) => E.play(g, { from: sq(a), to: sq(b), promo });
const tries = (g, a, b) => E.movesFor(g, sq(a), sq(b)).length > 0;

for (const [name, fen, d, n] of [
  ['départ', E.START, 4, 197281],
  ['« Kiwipete » (roques, prises en passant, promotions)', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, 97862],
  ['finale de tours et pions', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 4, 43238],
  ['promotions et échecs croisés', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 3, 9467],
  ['roque et promotion avec échec', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 3, 62379],
]) { const got = E.perft(E.fromFEN(fen), d); cases.push([`nombre de suites de ${d} coups, ${name} : ${got} (attendu ${n})`, got === n]); }

{ const g = E.newGame('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  cases.push(['les deux roques permis quand rien ne gêne', tries(g, 'e1', 'g1') && tries(g, 'e1', 'c1')]);
  go(g, 'e1', 'g1'); cases.push(['le petit roque pose la tour en f1, noté O-O', g.pos.b[sq('f1')] === 4 && g.pos.b[sq('g1')] === 6 && g.history[0].san === 'O-O']); }
{ const g = E.newGame('r3k2r/8/8/8/8/8/5r2/R3K2R w KQkq - 0 1'); // the rook on f2 checks nothing, but guards f1
  cases.push(['pas de roque à travers une case attaquée', !tries(g, 'e1', 'g1') && tries(g, 'e1', 'c1')]); }
{ const g = E.newGame('r3k2r/8/8/8/4r3/8/8/R3K2R w KQkq - 0 1');
  cases.push(['pas de roque quand le roi est en échec', !tries(g, 'e1', 'g1') && !tries(g, 'e1', 'c1')]); }
{ const g = E.newGame('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'); go(g, 'h1', 'h2'); go(g, 'a8', 'a7'); go(g, 'h2', 'h1'); go(g, 'a7', 'a8');
  cases.push(['une tour qui a bougé perd son roque', !tries(g, 'e1', 'g1') && tries(g, 'e1', 'c1') && g.pos.castle === (2 | 4)]); }
{ const g = E.newGame(); go(g, 'e2', 'e4'); go(g, 'a7', 'a6'); go(g, 'e4', 'e5'); go(g, 'd7', 'd5');
  const can = tries(g, 'e5', 'd6'); go(g, 'e5', 'd6');
  cases.push(['prise en passant juste après le double pas, notée exd6', can && !g.pos.b[sq('d5')] && g.pos.b[sq('d6')] === 1 && g.history[4].san === 'exd6']); }
{ const g = E.newGame(); go(g, 'e2', 'e4'); go(g, 'a7', 'a6'); go(g, 'e4', 'e5'); go(g, 'd7', 'd5'); go(g, 'h2', 'h3'); go(g, 'h7', 'h6');
  cases.push(['la prise en passant se perd un coup plus tard', !tries(g, 'e5', 'd6')]); }
{ const g = E.newGame('8/P6k/8/8/8/8/8/K7 w - - 0 1');
  cases.push(['la promotion offre dame, tour, fou ou cavalier', E.movesFor(g, sq('a7'), sq('a8')).length === 4]);
  go(g, 'a7', 'a8', 2); cases.push(['promotion en cavalier, notée a8=C', g.pos.b[sq('a8')] === 2 && g.history[0].san === 'a8=C']); }
{ const g = E.newGame('4k3/8/8/8/8/8/3r4/4K3 w - - 0 1');
  cases.push(['le roi ne va pas sur une case attaquée', !tries(g, 'e1', 'd1') && !tries(g, 'e1', 'e2') && tries(g, 'e1', 'd2')]); }
{ const g = E.newGame('4k3/8/8/8/1b6/8/3N4/4K3 w - - 0 1');
  cases.push(['une pièce clouée ne peut pas découvrir son roi', E.targets(g, sq('d2')).length === 0]); }
{ const g = E.newGame(); go(g, 'f2', 'f3'); go(g, 'e7', 'e5'); go(g, 'g2', 'g4'); go(g, 'd8', 'h4');
  cases.push(['le mat du berger inversé : Dh4#, les ivoires gagnent', g.over && g.reason === 'mate' && g.winner === -1 && g.history[3].san === 'Dh4#']); }
{ const g2 = E.newGame('7k/8/5QK1/8/8/8/8/8 w - - 0 1'); go(g2, 'f6', 'f7');
  cases.push(['pat : nulle', g2.over && g2.reason === 'stalemate' && g2.winner === 0]); }
{ const g = E.newGame(); for (let k = 0; k < 2; k++) { go(g, 'g1', 'f3'); go(g, 'g8', 'f6'); go(g, 'f3', 'g1'); go(g, 'f6', 'g8'); }
  cases.push(['la même position trois fois : nulle', g.over && g.reason === 'repeat']); }
{ const g = E.newGame('4k3/8/8/8/8/8/8/R3K3 w - - 98 80'); go(g, 'a1', 'a2'); const before = g.over; go(g, 'e8', 'd8');
  cases.push(['cinquante coups sans prise ni pion : nulle', !before && g.over && g.reason === 'fifty']); }
{ const g = E.newGame('4k3/8/8/8/8/8/3n4/4K3 w - - 0 1'); go(g, 'e1', 'd2');
  cases.push(['roi contre roi : nulle faute de matériel', g.over && g.reason === 'material']);
  cases.push(['roi et fou contre roi : pas de mat possible', E.insufficient(E.fromFEN('4k3/8/8/8/8/8/3B4/4K3 w - - 0 1').b) && !E.insufficient(E.fromFEN('4k3/8/8/8/8/8/3R4/4K3 w - - 0 1').b)]); }
{ const g = E.newGame('4k3/8/8/8/8/8/4K3/R6R w - - 0 1'); go(g, 'a1', 'd1');
  cases.push(['notation : deux tours sur la même case, la colonne les départage (Tad1)', g.history[0].san === 'Tad1']); }
{ let ok = true; try { E.play(E.newGame(), { from: sq('e2'), to: sq('e5') }); ok = false; } catch (e) {}
  cases.push(['un coup interdit est refusé', ok]); }
{ const g = E.newGame('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1'), m = E.decide(g, 1, () => 0.5), m2 = E.decide(g, 2, () => 0.5);
  cases.push(['Malin et Expert voient le mat du couloir Ta8#', E.sqName(E.mTo(m)) === 'a8' && E.sqName(E.mTo(m2)) === 'a8']); }
{ const g = E.newGame('4k3/8/8/3q4/8/8/8/3QK3 w - - 0 1'), m = E.decide(g, 0, () => 0.5);
  cases.push(['le Débutant prend une dame offerte', E.sqName(E.mTo(m)) === 'd5']); }
for (const [n, okk] of cases) { if (!okk) bad++; lines.push(`règle : ${n}  ${okk ? 'OK' : 'FAUX'}`); }

// One game: lv[0] plays the colour `aSide`, lv[1] the other. Two random opening moves make games differ.
const MAX_PLIES = 300;
function game(lv, seed, aSide) {
  const g = E.newGame(), r = rngFrom(seed);
  for (let k = 0; k < 2 && !g.over; k++) { const ms = E.legalMoves(g); E.play(g, ms[Math.floor(r() * ms.length)]); }
  const rnd = rngFrom(seed * 7 + 3); let plies = 0;
  while (!g.over && plies++ < MAX_PLIES) { const who = g.pos.turn === aSide ? 0 : 1; E.play(g, E.decide(g, lv[who], rnd)); }
  if (!g.over || !g.winner) return { w: 0, reason: g.over ? g.reason : 'long', plies: g.history.length };
  return { w: g.winner === aSide ? 1 : 2, reason: g.reason, plies: g.history.length };
}
const N = Number(process.argv[2] || 40), only = process.argv[3], from = Number(process.argv[4] || 0), log = process.argv[5];
const t0 = Date.now();
for (const [a, b] of [[1, 0], [2, 0], [2, 1]]) {
  if (only && only !== `${a}${b}`) continue;
  const r = { a: 0, b: 0, none: 0, asW: 0, asB: 0, why: {} };
  for (let i = from; i < from + N; i++) {
    const side = i % 2 ? -1 : 1, res = game([a, b], Math.floor(i / 2) + 1, side);
    if (res.w === 1) { r.a++; if (side > 0) r.asW++; else r.asB++; } else if (res.w === 2) r.b++; else { r.none++; r.why[res.reason] = (r.why[res.reason] || 0) + 1; }
    if (log) fs.appendFileSync(log, `${a}${b}\t${i}\t${side > 0 ? 'laiton' : 'ivoire'}\t${res.w}\t${res.reason}\t${res.plies}\n`);
  }
  const okk = r.a > r.b; if (!okk) bad++;
  const draws = Object.entries(r.why).map(([k, v]) => `${v} ${k}`).join(', ');
  lines.push(`${E.LEVELS[a].padEnd(8)} contre ${E.LEVELS[b].padEnd(8)} : ${r.a} parties gagnées (${r.asW} avec le laiton, ${r.asB} avec l'ivoire), ${r.b} perdues, ${r.none} nulles${draws ? ' (' + draws + ')' : ''} sur ${N}  ${okk ? 'OK' : 'TOO WEAK'}`);
}
lines.push(bad ? `${bad} check(s) failed` : 'rules hold (every move allowed); each level beats the level below');
console.log(lines.join('\n'));
console.error(`${((Date.now() - t0) / 1000).toFixed(1)} s`);
if (N > 0 && !only && !from) fs.writeFileSync(path.join(__dirname, 'evidence', 'levels-proof.txt'), lines.join('\n') + '\n');
process.exitCode = bad ? 1 : 0;
