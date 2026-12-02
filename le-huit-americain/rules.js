// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à des manches courtes où le bon 8 au bon moment fait gagner ?
// Date: 2026-12-02
// The rules of le Huit américain (only the 8 is special) and the computer's three levels. A card is
// a number c: suit floor(c / 13) (0 spades, 1 hearts, 2 diamonds, 3 clubs), rank c % 13 + 1. A round:
// hands (one per player, player 0 is the person), stock (top last), discard (top last), suit (the
// suit to follow: the top card's, or the one an 8 chose), turn, drawn (the card just drawn, which
// alone may still be played this turn), passes (turns in a row without a card played), winner.
(function () {
  'use strict';
  const suit = c => Math.floor(c / 13), rank = c => (c % 13) + 1;
  const mul = s => { let t = s; return () => { t = (t + 0x6D2B79F5) | 0; let x = Math.imul(t ^ (t >>> 15), t | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return [((x ^ (x >>> 14)) >>> 0) / 4294967296, t]; }; };
  function rand(g) { const f = mul(g.rs); const [v, t] = f(); g.rs = t; return v; } // the round's own seeded randomness (reshuffles)
  function shuffle(g, a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand(g) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function newRound(seed, players = 2) {
    const g = { hands: [], stock: [], discard: [], suit: 0, turn: 0, drawn: -1, passes: 0, winner: -1, reason: '', rs: seed * 7919 + players, n: players, lacks: [], played: [], moves: 0 };
    const d = []; for (let c = 0; c < 52; c++) d.push(c); shuffle(g, d);
    const k = players === 2 ? 8 : 7;
    for (let p = 0; p < players; p++) { g.hands.push(d.splice(0, k)); g.lacks.push({ suits: [], ranks: [] }); }
    g.discard.push(d.pop()); g.stock = d; g.suit = suit(g.discard[0]);
    return g;
  }
  const clone = g => JSON.parse(JSON.stringify(g));
  const top = g => g.discard[g.discard.length - 1];
  const fits = (g, c) => rank(c) === 8 || suit(c) === g.suit || rank(c) === rank(top(g));
  // The cards the player to move may play now (after a draw, only the card drawn).
  function playable(g) { const h = g.hands[g.turn]; if (g.drawn >= 0) return fits(g, g.drawn) ? [g.drawn] : []; return h.filter(c => fits(g, c)); }
  const canDraw = g => g.drawn < 0 && (g.stock.length > 0 || g.discard.length > 1);
  function next(g) { g.turn = (g.turn + 1) % g.n; g.drawn = -1; }
  // Plays card c (with the suit chosen for an 8). Returns true when the round is won.
  function play(g, c, chosen) {
    const h = g.hands[g.turn]; h.splice(h.indexOf(c), 1); g.discard.push(c); g.played.push(c);
    g.suit = rank(c) === 8 ? chosen : suit(c); g.passes = 0; g.moves++;
    if (!h.length) { g.winner = g.turn; g.reason = 'empty'; return true; }
    next(g); return false;
  }
  // Draws one card (the discard, but its top card, is shuffled into a new stock when the stock is empty).
  function draw(g) {
    if (!g.stock.length) { const t = g.discard.pop(); g.stock = shuffle(g, g.discard); g.discard = [t]; }
    const c = g.stock.pop(); g.hands[g.turn].push(c); g.drawn = c; g.moves++;
    const l = g.lacks[g.turn]; if (!l.suits.includes(g.suit)) l.suits.push(g.suit); const r = rank(top(g)); if (!l.ranks.includes(r)) l.ranks.push(r); // they had nothing for this: everyone saw it
    return c;
  }
  // Passes the turn: after a draw that does not fit, or when nothing can be played nor drawn.
  function pass(g) {
    g.passes++; g.moves++;
    if (g.passes >= g.n && !canDrawAny(g)) { // nobody can play nor draw: the smallest hand wins
      const m = Math.min(...g.hands.map(h => h.length)), best = g.hands.map((h, i) => (h.length === m ? i : -1)).filter(i => i >= 0);
      g.winner = best.length === 1 ? best[0] : -2; g.reason = 'blocked'; return;
    }
    next(g);
  }
  const canDrawAny = g => g.stock.length > 0 || g.discard.length > 1;
  // ---- The computer's three levels: each returns {play: c, suit} or {draw: true} or {pass: true} ----
  const countBy = (cards, f) => { const m = {}; for (const c of cards) m[f(c)] = (m[f(c)] || 0) + 1; return m; };
  const bestSuit = (cards, bonus = () => 0) => { const m = countBy(cards.filter(c => rank(c) !== 8), suit); let b = 0, bv = -Infinity; for (let s = 0; s < 4; s++) { const v = (m[s] || 0) + bonus(s); if (v > bv) { bv = v; b = s; } } return b; };
  function fallback(g) { return canDraw(g) ? { draw: true } : { pass: true }; }
  // Débutant: any card it may play, an 8 as soon as it likes, a random suit.
  function moveBeginner(g, rnd) {
    const ps = playable(g); if (!ps.length) return fallback(g);
    const c = ps[Math.floor(rnd() * ps.length)]; return { play: c, suit: Math.floor(rnd() * 4) };
  }
  // Malin: keeps its 8s for when nothing else goes, plays what leaves it the most cards of one suit, picks the suit it holds most.
  function moveClever(g, rnd) {
    const ps = playable(g); if (!ps.length) return fallback(g);
    const h = g.hands[g.turn], plain = ps.filter(c => rank(c) !== 8);
    if (!plain.length) { const c = ps[0]; return { play: c, suit: bestSuit(h.filter(x => x !== c)) }; }
    let best = null, bv = -Infinity;
    for (const c of plain) { const rest = h.filter(x => x !== c), v = rest.filter(x => suit(x) === suit(c)).length * 2 + rest.filter(x => rank(x) === rank(c)).length + rnd() * 0.5; if (v > bv) { bv = v; best = c; } }
    return { play: best, suit: suit(best) };
  }
  // Expert: for each card it may play (and each suit, for an 8), it deals the cards it cannot see at
  // random many times, plays each imagined round to its end as Malin would, and keeps the move that
  // wins most often. It never looks at the real hidden cards.
  const SAMPLES = 80;
  function moveExpert(g, rnd) {
    const ps = playable(g); if (!ps.length) return fallback(g);
    if (ps.length === 1 && rank(ps[0]) !== 8) return { play: ps[0], suit: suit(ps[0]) };
    const me = g.turn, cands = [];
    for (const c of ps) { if (rank(c) === 8) for (let s = 0; s < 4; s++) cands.push({ play: c, suit: s }); else cands.push({ play: c, suit: suit(c) }); }
    const seen = new Set(g.hands[me].concat(g.discard)), unseen = []; for (let c = 0; c < 52; c++) if (!seen.has(c)) unseen.push(c);
    let best = cands[0], bv = -1;
    for (const m of cands) {
      let wins = 0;
      for (let k = 0; k < SAMPLES; k++) {
        const t = clone(g), pool = unseen.slice();
        for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
        for (let p = 0; p < t.n; p++) if (p !== me) t.hands[p] = pool.splice(0, t.hands[p].length);
        t.stock = pool; t.rs = (rnd() * 2147483647) | 0;
        act(t, m);
        let guard = 400;
        while (t.winner === -1 && guard--) act(t, moveClever(t, rnd));
        if (t.winner === me) wins++;
      }
      const v = wins + rnd() * 0.1; if (v > bv) { bv = v; best = m; }
    }
    return best;
  }
  const LEVELS = ['Débutant', 'Malin', 'Expert'];
  const MOVERS = [moveBeginner, moveClever, moveExpert];
  // Plays one decision for the player to move: a computer's, or any decision given.
  function act(g, d) { if (d.play !== undefined) play(g, d.play, d.suit); else if (d.draw) draw(g); else pass(g); }
  const api = { suit, rank, newRound, clone, top, fits, playable, canDraw, play, draw, pass, act, LEVELS, MOVERS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.HUIT = api;
})();
