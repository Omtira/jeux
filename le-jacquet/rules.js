// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à un jeu de dés où les choix de placement comptent autant que la chance ?
// Date: 2026-12-03
// The rules of le Jacquet and the computer's three levels. Each player p (0 brass, 1 ivory) counts
// its own road: position 1 is its talon (where all 15 start), 24 the last point, OFF (25) a dame
// borne off. Both roads turn the same way round the 24 points of the table; player 0's position k is
// point k - 1, player 1's is point (k + 11) % 24, so the two talons face each other in opposite
// corners. A point holding any dame of the other side is closed: nobody is ever hit.
// A game: c[p][k] (how many dames p has at position k, k = 1..25), turn, dice (the dice still to play),
// rolled (the two dice thrown), plays (every legal full play for these dice: a list of steps
// [from, die]), done (the steps already played this turn), over, winner, history.
(function () {
  'use strict';
  const OFF = 25, N = 15;
  const point = (p, k) => (p === 0 ? k - 1 : (k + 11) % 24);
  const posOf = (p, pt) => (p === 0 ? pt + 1 : ((pt - 11 + 24) % 24) || 24); // the position of point pt on p's road
  function newGame() { const c = [new Array(26).fill(0), new Array(26).fill(0)]; c[0][1] = N; c[1][1] = N; return { c, turn: 0, dice: [], rolled: [], plays: [], done: [], over: false, winner: -1, history: [] }; }
  const clone = g => JSON.parse(JSON.stringify(g));
  // Is position k on p's road closed by the other side?
  const closed = (c, p, k) => { const q = 1 - p; return c[q][posOf(q, point(p, k))] > 0; };
  const allHome = (c, p) => { let n = c[p][OFF]; for (let k = 19; k <= 24; k++) n += c[p][k]; return n === N; };
  // The courier: while p still has dames on its talon and none has reached the other's talon
  // quarter (positions 13 and beyond), only one dame may be out of the talon.
  function courierFree(c, p) { if (c[p][1] === N) return true; for (let k = 13; k <= OFF; k++) if (c[p][k]) return true; return false; }
  // Where the dame at position `from` goes with die d (OFF to bear off), or -1.
  function dest(c, p, from, d) {
    if (!c[p][from] || from === OFF) return -1;
    if (from === 1 && c[p][1] < N && !courierFree(c, p)) return -1;
    const to = from + d;
    if (to <= 24) return closed(c, p, to) ? -1 : to;
    if (!allHome(c, p)) return -1;
    if (to === OFF) return OFF;
    for (let k = 19; k < from; k++) if (c[p][k]) return -1; // a bigger die bears off only the farthest dame
    return OFF;
  }
  const move = (c, p, from, to) => { c[p][from]--; c[p][to]++; };
  // Every legal full play for these dice: as many dice as can be played, and with one die only, the
  // bigger when it can be. Each play is a list of steps [from, die]; plays reaching the same position
  // are kept once each per order (the UI follows any order).
  function legalPlays(c, p, dice) {
    const all = [];
    const seqDice = dice[0] === dice[1] ? [[dice[0], dice[0], dice[0], dice[0]]] : [[dice[0], dice[1]], [dice[1], dice[0]]];
    for (const ds of seqDice) {
      (function rec(cc, i, steps) {
        let moved = false;
        if (i < ds.length) {
          const seen = new Set();
          for (let k = 1; k <= 24; k++) {
            if (!cc[p][k] || seen.has(k)) continue; seen.add(k);
            const to = dest(cc, p, k, ds[i]); if (to < 0) continue;
            moved = true; move(cc, p, k, to); steps.push([k, ds[i]]); rec(cc, i + 1, steps); steps.pop(); move(cc, p, to, k);
          }
        }
        if (!moved) all.push(steps.slice());
      })(clone({ c }).c, 0, []);
    }
    const most = Math.max(0, ...all.map(s => s.length));
    let plays = all.filter(s => s.length === most);
    if (most === 1 && dice[0] !== dice[1]) { const big = Math.max(...dice); if (plays.some(s => s[0][1] === big)) plays = plays.filter(s => s[0][1] === big); }
    if (most === 0) plays = [[]];
    return plays;
  }
  function roll(g, d1, d2) {
    g.rolled = [d1, d2]; g.dice = d1 === d2 ? [d1, d1, d1, d1] : [d1, d2]; g.done = [];
    g.plays = legalPlays(g.c, g.turn, [d1, d2]);
  }
  // The single steps that continue some legal play from where this turn stands.
  function nextSteps(g) {
    const n = g.done.length, out = [];
    for (const s of g.plays) {
      if (s.length <= n) continue;
      let ok = true; for (let i = 0; i < n; i++) if (s[i][0] !== g.done[i][0] || s[i][1] !== g.done[i][1]) { ok = false; break; }
      if (ok && !out.some(x => x[0] === s[n][0] && x[1] === s[n][1])) out.push(s[n]);
    }
    return out;
  }
  const turnDone = g => !g.plays.some(s => s.length > g.done.length && g.done.every((d, i) => s[i][0] === d[0] && s[i][1] === d[1]));
  // Plays one step (a dame and the die it uses); throws if it is not part of a legal play.
  function step(g, from, d) {
    if (g.over || !nextSteps(g).some(x => x[0] === from && x[1] === d)) throw new Error(`step not allowed: ${from}+${d}`);
    const to = dest(g.c, g.turn, from, d); move(g.c, g.turn, from, to);
    g.done.push([from, d]); const i = g.dice.indexOf(d); g.dice.splice(i, 1);
    if (g.c[g.turn][OFF] === N) { g.over = true; g.winner = g.turn; }
    return to;
  }
  // Ends the turn once no step is left (records it, passes the dice).
  function endTurn(g) {
    g.history.push({ p: g.turn, rolled: g.rolled.slice(), steps: g.done.slice() });
    if (!g.over) g.turn = 1 - g.turn;
    g.dice = []; g.plays = []; g.done = [];
  }
  // Plays a whole play (for the computer and the proofs).
  function playAll(g, steps) { for (const [f, d] of steps) step(g, f, d); endTurn(g); }

  // ---- The computer -------------------------------------------------------------------------------
  const pip = (c, p) => { let s = 0; for (let k = 1; k <= 24; k++) s += c[p][k] * (25 - k); return s; };
  // The value of a position for p: the race, and the points p holds just ahead of the other's dames.
  function evaluate(c, p, W) {
    const q = 1 - p; if (c[p][OFF] === N) return 1e6; if (c[q][OFF] === N) return -1e6;
    let s = (pip(c, q) - pip(c, p)) * W.race;
    if (W.block) {
      // the points of p's road that lie within six points ahead of the other's rearmost dames
      let rear = 0; for (let k = 1; k <= 24; k++) if (c[q][k]) { rear = k; break; }
      let run = 0, best = 0;
      for (let k = 1; k <= 24; k++) {
        if (c[p][k] >= 1) {
          const ahead = (posOf(q, point(p, k)) - rear + 24) % 24;
          if (rear && ahead >= 1 && ahead <= 12) { s += W.block * (ahead <= 6 ? 1 : 0.5); run++; best = Math.max(best, run); }
          else run = 0;
        } else run = 0;
      }
      s += W.prime * best * best;
    }
    if (W.stack) for (let k = 2; k <= 24; k++) if (c[p][k] > 3) s -= W.stack * (c[p][k] - 3);
    if (W.talon) s -= W.talon * c[p][1] * (c[q][1] < N - 2 ? 1 : 0);
    return s;
  }
  function afterPlay(c, p, steps) { const cc = JSON.parse(JSON.stringify(c)); for (const [f, d] of steps) { const to = dest(cc, p, f, d); move(cc, p, f, to); } return cc; }
  // The distinct positions a roll can lead to, with one play for each.
  function outcomes(c, p, d1, d2) {
    const plays = legalPlays(c, p, [d1, d2]), seen = new Map();
    for (const s of plays) { const cc = afterPlay(c, p, s), key = cc[p].join(','); if (!seen.has(key)) seen.set(key, { steps: s, c: cc }); }
    return [...seen.values()];
  }
  const ROLLS = []; for (let a = 1; a <= 6; a++) for (let b = a; b <= 6; b++) ROLLS.push([a, b, a === b ? 1 / 36 : 2 / 36]);
  const W_MALIN = { race: 1, block: 4, prime: 1.5, stack: 2, talon: 0.3 };
  const W_EXPERT = { race: 1, block: 5, prime: 2, stack: 2.5, talon: 0.4 };
  function moveBeginner(g, rnd) { const ps = g.plays; return ps[Math.floor(rnd() * ps.length)]; }
  function greedy(c, p, d1, d2, W, rnd = null) {
    let best = null, bv = -Infinity;
    for (const o of outcomes(c, p, d1, d2)) { const v = evaluate(o.c, p, W) + (rnd ? rnd() * 0.01 : 0); if (v > bv) { bv = v; best = o; } }
    return best;
  }
  function moveClever(g, rnd) { const [d1, d2] = g.rolled; return greedy(g.c, g.turn, d1, d2, W_MALIN, rnd).steps; }
  // Expert: its best few plays by its own view, each weighed against the other's 21 rolls, the other
  // answering with its best play by the same view; the play with the best average wins.
  const EXPERT_CANDS = 6;
  function moveExpert(g, rnd) {
    const [d1, d2] = g.rolled, p = g.turn, q = 1 - p;
    const outs = outcomes(g.c, p, d1, d2).map(o => ({ o, v: evaluate(o.c, p, W_EXPERT) })).sort((a, b) => b.v - a.v);
    if (outs.length === 1 || outs[0].v >= 1e6) return outs[0].o.steps;
    let best = outs[0].o, bv = -Infinity;
    for (const { o } of outs.slice(0, EXPERT_CANDS)) {
      let ev = 0;
      for (const [a, b, pr] of ROLLS) { const r = greedy(o.c, q, a, b, W_EXPERT); ev += pr * evaluate(r ? r.c : o.c, p, W_EXPERT); }
      ev += rnd() * 0.01;
      if (ev > bv) { bv = ev; best = o; }
    }
    return best.steps;
  }
  const LEVELS = ['Débutant', 'Malin', 'Expert'];
  const MOVERS = [moveBeginner, moveClever, moveExpert];
  const api = { OFF, N, point, posOf, newGame, clone, closed, allHome, courierFree, dest, legalPlays, roll, nextSteps, turnDone, step, endTurn, playAll, pip, LEVELS, MOVERS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.JACQUET = api;
})();
