// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les adultes prennent-ils plaisir à une manche de rami où l'on construit sa main en surveillant ce que l'autre ramasse ?
// Date: 2026-12-02
// The rules of le Rami 51 and the computer's three levels. Two decks and four jokers: a card is an
// id 0..107; ids 104..107 are jokers, the others show the face id % 52 (suit floor(face / 13):
// 0 spades, 1 hearts, 2 diamonds, 3 clubs; rank face % 13 + 1). A round: hands (player 0 is the
// person), stock (top last), discard (top last), melds on the felt ({o owner, kind 'run' | 'set',
// cards in order, s and lo for a run: card i stands for rank lo + i, 14 being the high ace; r for
// a set}), opened (each player's first lay of 51 points done), turn, phase ('draw' then 'play'),
// took (a discard taken before opening, which the opening must use), fromDiscard (the card taken
// from the discard this turn, which may not go straight back), owe (a joker won back from the felt,
// to be laid again this turn), winner (-1 while playing, -2 a draw).
(function () {
  'use strict';
  const OPEN = 51, MAX_RESHUFFLES = 3;
  const isJ = id => id >= 104;
  const face = id => (isJ(id) ? 52 : id % 52);
  const suit = id => Math.floor(face(id) / 13), rank = id => (face(id) % 13) + 1;
  const pv = r => (r === 1 || r === 14 ? 11 : r > 10 ? 10 : r); // a rank's points (an ace 11)
  const runPv = r => (r === 1 ? 1 : pv(r)); // in a run the low ace is worth 1
  const handPts = id => (isJ(id) ? 25 : pv(rank(id))); // what a card left in hand counts at the end
  const mul = s => { let t = s; return () => { t = (t + 0x6D2B79F5) | 0; let x = Math.imul(t ^ (t >>> 15), t | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return [((x ^ (x >>> 14)) >>> 0) / 4294967296, t]; }; };
  function rand(g) { const f = mul(g.rs); const [v, t] = f(); g.rs = t; return v; } // the round's own seeded randomness (the deal, reshuffles)
  function shuffle(g, a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand(g) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function newRound(seed, starter = 0) {
    const g = { hands: [[], []], stock: [], discard: [], melds: [], opened: [false, false], turn: starter, phase: 'draw', took: -1, fromDiscard: -1, owe: -1, winner: -1, reason: '', rs: seed * 7919 + 13, moves: 0, reshuffles: 0, picks: [[], []], drops: [[], []] };
    const d = []; for (let c = 0; c < 108; c++) d.push(c); shuffle(g, d);
    g.hands[0] = d.splice(0, 13); g.hands[1] = d.splice(0, 13);
    g.discard.push(d.pop()); g.stock = d;
    return g;
  }
  const clone = g => JSON.parse(JSON.stringify(g));
  const top = g => g.discard[g.discard.length - 1];

  // ---- Melds ----------------------------------------------------------------------------------
  // A run from naturals ns (all one suit) and at most one joker, the aces counted as rk says: the
  // joker fills the one gap, or goes on the high end (the low end when the high one is full).
  function layRun(ns, js, rk) {
    const sorted = ns.slice().sort((a, b) => rk(a) - rk(b));
    let lo = rk(sorted[0]), hi = rk(sorted[sorted.length - 1]), jr = -1;
    const gaps = hi - lo + 1 - sorted.length;
    if (gaps > js.length) return null;
    if (gaps === 1) { for (let r = lo; r <= hi; r++) if (!sorted.some(c => rk(c) === r)) jr = r; }
    else if (js.length === 1) { if (hi < 14 && !(lo === 1 && hi === 13)) jr = ++hi; else if (lo > 1 && !(hi === 14 && lo === 2)) jr = --lo; else return null; }
    if (lo < 1 || hi > 14 || (lo === 1 && hi === 14)) return null;
    const cards = []; let value = 0;
    for (let r = lo; r <= hi; r++) { cards.push(r === jr ? js[0] : sorted.find(x => rk(x) === r)); value += runPv(r); }
    return { kind: 'run', s: suit(ns[0]), lo, cards, value };
  }
  // The best meld these cards make (at least 3, at most one joker, two naturals or more), or null.
  function makeMeld(ids) {
    if (ids.length < 3 || new Set(ids).size !== ids.length) return null;
    const js = ids.filter(isJ), ns = ids.filter(c => !isJ(c));
    if (js.length > 1 || ns.length < 2) return null;
    let best = null;
    const r0 = rank(ns[0]);
    if (ids.length <= 4 && ns.every(c => rank(c) === r0) && new Set(ns.map(suit)).size === ns.length)
      best = { kind: 'set', r: r0, cards: ns.slice().sort((a, b) => suit(a) - suit(b)).concat(js), value: pv(r0) * ids.length };
    if (ns.every(c => suit(c) === suit(ns[0]))) {
      for (const high of [false, true]) {
        const rk = c => (rank(c) === 1 && high ? 14 : rank(c));
        if (new Set(ns.map(rk)).size !== ns.length) continue;
        const run = layRun(ns, js, rk);
        if (run && (!best || run.value > best.value)) best = run;
      }
    }
    return best;
  }
  const meldValue = m => (m.kind === 'set' ? pv(m.r) * m.cards.length : m.cards.reduce((v, c, i) => v + runPv(m.lo + i), 0));
  // The meld m with the cards ids added (the cards already there keep their place), or null.
  function extendMeld(m, ids) {
    if (!ids.length) return null;
    const js = ids.filter(isJ), ns = ids.filter(c => !isJ(c)), hasJ = m.cards.some(isJ);
    if (js.length + (hasJ ? 1 : 0) > 1) return null;
    if (m.kind === 'set') {
      const all = m.cards.concat(ids); if (all.length > 4 || !ns.every(c => rank(c) === m.r)) return null;
      const nat = all.filter(c => !isJ(c)); if (new Set(nat.map(suit)).size !== nat.length) return null;
      const out = { o: m.o, kind: 'set', r: m.r, cards: nat.sort((a, b) => suit(a) - suit(b)).concat(all.filter(isJ)) }; out.value = meldValue(out); return out;
    }
    if (!ns.every(c => suit(c) === m.s)) return null;
    const aces = ns.filter(c => rank(c) === 1).length;
    for (const high of aces ? [true, false] : [false]) {
      const pos = new Map(); m.cards.forEach((c, i) => pos.set(m.lo + i, c));
      let ok = true;
      for (const c of ns) { const r = rank(c) === 1 && high ? 14 : rank(c); if (pos.has(r)) { ok = false; break; } pos.set(r, c); }
      if (!ok) continue;
      let mn = Math.min(...pos.keys()), mx = Math.max(...pos.keys());
      const missing = []; for (let r = mn; r <= mx; r++) if (!pos.has(r)) missing.push(r);
      const jl = js.slice();
      if (missing.length > jl.length) continue;
      if (missing.length === 1) pos.set(missing[0], jl.pop());
      if (jl.length) { if (mx < 14 && !(mn === 1 && mx === 13)) pos.set(++mx, jl.pop()); else if (mn > 1 && !(mx === 14 && mn === 2)) pos.set(--mn, jl.pop()); else continue; }
      if (mn < 1 || mx > 14 || (mn === 1 && mx === 14)) continue;
      const cards = []; for (let r = mn; r <= mx; r++) cards.push(pos.get(r));
      const out = { o: m.o, kind: 'run', s: m.s, lo: mn, cards }; out.value = meldValue(out); return out;
    }
    return null;
  }
  // Natural card c put in the place of the meld's joker: {meld, joker}, or null.
  function swapInto(m, c) {
    const k = m.cards.findIndex(isJ); if (k < 0 || isJ(c)) return null;
    if (m.kind === 'run') { const r = m.lo + k; if (suit(c) !== m.s || !(rank(c) === r || (r === 14 && rank(c) === 1))) return null; }
    else if (rank(c) !== m.r || m.cards.some(x => !isJ(x) && suit(x) === suit(c))) return null;
    const cards = m.cards.slice(); const joker = cards[k]; cards[k] = c;
    const meld = Object.assign({}, m, { cards }); if (meld.kind === 'set') meld.cards = cards.slice().sort((a, b) => suit(a) - suit(b));
    meld.value = meldValue(meld); return { meld, joker };
  }

  // ---- The best melds in a hand (for the computer, the Combinaisons button and the opening) ----------
  // Every meld the hand could make, as faces: sets of 3-4 suits (or 2-3 and a joker), runs of 3 or
  // more with at most one joker in a gap or at an end.
  function candidates(ids, useJ) {
    const has = new Set(ids.filter(c => !isJ(c)).map(face)), jk = useJ && ids.some(isJ) ? 1 : 0, out = [];
    for (let r = 1; r <= 13; r++) {
      const suits = [0, 1, 2, 3].filter(s => has.has(s * 13 + r - 1));
      for (let mask = 1; mask < 1 << suits.length; mask++) {
        const sub = suits.filter((_, i) => mask & (1 << i)), faces = sub.map(s => s * 13 + r - 1);
        if (sub.length >= 3) out.push({ faces, j: 0, value: pv(r) * sub.length });
        if (jk && sub.length >= 2 && sub.length <= 3) out.push({ faces, j: 1, value: pv(r) * (sub.length + 1) });
      }
    }
    for (let s = 0; s < 4; s++) {
      const fOf = r => s * 13 + (r === 14 ? 0 : r - 1);
      for (let lo = 1; lo <= 12; lo++) {
        let miss = 0, value = 0; const faces = [];
        for (let hi = lo; hi <= 14; hi++) {
          if (lo === 1 && hi === 14) break;
          if (has.has(fOf(hi))) faces.push(fOf(hi)); else miss++;
          if (miss > jk) break;
          value += runPv(hi);
          if (hi - lo >= 2 && faces.length >= 2) out.push({ faces: faces.slice(), j: miss, value });
        }
      }
    }
    return out;
  }
  // The melds to lay from hand ids: o.open maximizes the points (for an opening), otherwise the
  // cards laid; o.need is a card that must be in them; o.useJ false keeps the jokers out.
  // Returns {groups: [[ids]], value, n} (groups may be empty).
  function bestMelds(ids, o = {}) {
    const useJ = o.useJ !== false, cands = candidates(ids, useJ);
    const cnt = new Map(); for (const c of ids) if (!isJ(c)) cnt.set(face(c), (cnt.get(face(c)) || 0) + 1);
    let J = useJ ? ids.filter(isJ).length : 0;
    const needF = o.need >= 0 ? face(o.need) : -1, keys = [...cnt.keys()].sort((a, b) => a - b);
    const byF = new Map(); cands.forEach(cd => cd.faces.forEach(f => { if (!byF.has(f)) byF.set(f, []); byF.get(f).push(cd); }));
    let best = null, bs = -1, nodes = 0; const chosen = [];
    const score = (v, n) => (o.open ? v * 100 + n : n * 1000 + v);
    function rec(ki, v, n) {
      if (++nodes > 40000) return;
      while (ki < keys.length && cnt.get(keys[ki]) === 0) ki++;
      if (ki >= keys.length) {
        if (needF >= 0 && !(needF === 52 ? chosen.some(cd => cd.j) : chosen.some(cd => cd.faces.includes(needF)))) return;
        const s = score(v, n); if (s > bs) { bs = s; best = { list: chosen.slice(), value: v, n }; } return;
      }
      const f = keys[ki];
      for (const cd of byF.get(f) || []) {
        if (cd.j > J || !cd.faces.every(x => cnt.get(x) > 0)) continue;
        cd.faces.forEach(x => cnt.set(x, cnt.get(x) - 1)); J -= cd.j; chosen.push(cd);
        rec(ki, v + cd.value, n + cd.faces.length + cd.j);
        chosen.pop(); J += cd.j; cd.faces.forEach(x => cnt.set(x, cnt.get(x) + 1));
      }
      cnt.set(f, cnt.get(f) - 1); rec(ki, v, n); cnt.set(f, cnt.get(f) + 1); // this copy stays in hand
    }
    rec(0, 0, 0);
    if (!best) return { groups: [], value: 0, n: 0 };
    const pool = ids.slice().sort((a, b) => (b === o.need) - (a === o.need)), jokers = pool.filter(isJ);
    const groups = best.list.map(cd => { const gr = cd.faces.map(f => { const i = pool.findIndex(c => !isJ(c) && face(c) === f); return pool.splice(i, 1)[0]; }); if (cd.j) gr.push(jokers.shift()); return gr; });
    return { groups, value: best.value, n: best.n };
  }
  const canOpenWith = (ids, need) => bestMelds(ids, { open: true, need }).value >= OPEN;
  // Every way the selected cards split into melds, the best one (most points), or null.
  function splitMelds(ids) {
    let best = null;
    (function rec(rest, groups, v) {
      if (!rest.length) { if (!best || v > best.value) best = { groups: groups.slice(), value: v }; return; }
      const first = rest.find(c => !isJ(c)); if (first === undefined) return; // a joker never stands alone
      const others = rest.filter(c => c !== first), pick = others.filter(c => isJ(c) || rank(c) === rank(first) || suit(c) === suit(first));
      for (let mask = 1; mask < 1 << pick.length; mask++) {
        const part = [first].concat(pick.filter((_, i) => mask & (1 << i))); if (part.length < 3) continue;
        const m = makeMeld(part); if (!m) continue;
        groups.push(part); rec(rest.filter(c => !part.includes(c)), groups, v + m.value); groups.pop();
      }
    })(ids.slice(), [], 0);
    return best;
  }

  // ---- The turn --------------------------------------------------------------------------------
  const canStock = g => g.stock.length > 0 || g.discard.length > 1;
  function whyTake(g) { // '' when the player to move may take the top of the discard
    const p = g.turn;
    if (g.phase !== 'draw') return 'Tu as déjà pris ta carte : pose, puis jette.';
    if (!g.discard.length) return 'La défausse est vide.';
    if (!g.opened[p] && !canOpenWith(g.hands[p].concat([top(g)]), top(g))) return 'Avant d\'ouvrir, tu ne prends la défausse que si elle te fait ouvrir à 51 tout de suite.';
    return '';
  }
  function whyLay(g, groups) {
    const p = g.turn, h = g.hands[p], all = groups.flat();
    if (g.phase !== 'play') return 'Prends d\'abord une carte, à la pioche ou à la défausse.';
    if (!all.length) return 'Soulève les cartes de ta combinaison.';
    if (new Set(all).size !== all.length || !all.every(c => h.includes(c))) return 'Ces cartes ne sont pas dans ta main.';
    const ms = groups.map(makeMeld); if (ms.some(m => !m)) return 'Ce n\'est ni une suite ni un brelan.';
    const v = ms.reduce((a, m) => a + m.value, 0);
    if (!g.opened[p] && v < OPEN) return `Pour ouvrir, il faut 51 points : tu en as ${v}.`;
    if (!g.opened[p] && g.took >= 0 && !all.includes(g.took)) return 'La carte prise à la défausse doit servir à ton ouverture.';
    return '';
  }
  function whyAdd(g, mi, ids) {
    const p = g.turn, m = g.melds[mi];
    if (g.phase !== 'play') return 'Prends d\'abord une carte, à la pioche ou à la défausse.';
    if (!g.opened[p]) return 'Tu compléteras les combinaisons posées une fois ouvert.';
    if (!m || !ids.length || !ids.every(c => g.hands[p].includes(c))) return 'Soulève la carte à ajouter, puis touche la combinaison.';
    if (!extendMeld(m, ids)) return 'Cette carte ne complète pas cette combinaison.';
    return '';
  }
  function jokerCanGo(g, h, j) { return g.melds.some(m => extendMeld(m, [j])) || bestMelds(h, { need: j }).groups.length > 0; }
  function whySwap(g, mi, c) {
    const p = g.turn, m = g.melds[mi];
    if (g.phase !== 'play') return 'Prends d\'abord une carte, à la pioche ou à la défausse.';
    if (!g.opened[p]) return 'Tu reprendras un joker une fois ouvert.';
    if (g.owe >= 0) return 'Pose d\'abord le joker que tu as repris.';
    if (!m || !g.hands[p].includes(c)) return 'Soulève la vraie carte, puis touche le joker.';
    const s = swapInto(m, c); if (!s) return 'Ce n\'est pas la carte que remplace ce joker.';
    const t = clone(g); t.melds[mi] = Object.assign(s.meld, { o: m.o }); const h = t.hands[p]; h.splice(h.indexOf(c), 1); h.push(s.joker);
    if (!jokerCanGo(t, h, s.joker)) return 'Le joker repris n\'aurait nulle part où aller.';
    return '';
  }
  function whyDiscard(g, c) {
    const p = g.turn, h = g.hands[p];
    if (g.phase !== 'play') return 'Prends d\'abord une carte, à la pioche ou à la défausse.';
    if (!h.includes(c)) return 'Soulève la carte à jeter.';
    if (g.took >= 0) return 'La carte prise à la défausse t\'oblige à ouvrir à 51 ce tour-ci.';
    if (g.owe >= 0 && jokerCanGo(g, h, g.owe)) return 'Pose d\'abord le joker que tu as repris.';
    if (c === g.fromDiscard && h.length > 1) return 'Tu ne peux pas rejeter la carte que tu viens de prendre.';
    return '';
  }
  function endBlocked(g) {
    const pts = g.hands.map(h => h.reduce((a, c) => a + handPts(c), 0));
    g.winner = pts[0] < pts[1] ? 0 : pts[1] < pts[0] ? 1 : -2; g.reason = 'blocked';
  }
  function win(g) { if (!g.hands[g.turn].length) { g.winner = g.turn; g.reason = 'empty'; } }
  // Plays one action: {type: 'stock' | 'take' | 'lay' (groups) | 'add' (mi, ids) | 'swap' (mi, c) |
  // 'discard' (c)}. Throws on an action the rules forbid. Returns the card drawn, when one is.
  function act(g, a) {
    const p = g.turn, h = g.hands[p];
    let why = '';
    if (a.type === 'stock') why = g.phase === 'draw' ? '' : 'phase';
    else if (a.type === 'take') why = whyTake(g);
    else if (a.type === 'lay') why = whyLay(g, a.groups);
    else if (a.type === 'add') why = whyAdd(g, a.mi, a.ids);
    else if (a.type === 'swap') why = whySwap(g, a.mi, a.c);
    else if (a.type === 'discard') why = whyDiscard(g, a.c);
    else why = 'unknown';
    if (why) throw new Error(`${a.type}: ${why}`);
    g.moves++;
    const out = c => h.splice(h.indexOf(c), 1);
    if (a.type === 'stock') {
      if (!g.stock.length) {
        if (g.discard.length < 2 || g.reshuffles >= MAX_RESHUFFLES) { endBlocked(g); return -1; }
        const t = g.discard.pop(); g.stock = shuffle(g, g.discard); g.discard = [t]; g.reshuffles++;
      }
      const c = g.stock.pop(); h.push(c); g.phase = 'play'; return c;
    }
    if (a.type === 'take') { const c = g.discard.pop(); h.push(c); g.fromDiscard = c; if (!g.opened[p]) g.took = c; g.picks[p].push(face(c)); g.phase = 'play'; return c; }
    if (a.type === 'lay') {
      for (const gr of a.groups) { const m = makeMeld(gr); m.o = p; g.melds.push(m); gr.forEach(out); if (gr.includes(g.owe)) g.owe = -1; }
      g.opened[p] = true; g.took = -1; win(g); return;
    }
    if (a.type === 'add') { const m = extendMeld(g.melds[a.mi], a.ids); g.melds[a.mi] = m; a.ids.forEach(out); if (a.ids.includes(g.owe)) g.owe = -1; win(g); return; }
    if (a.type === 'swap') { const s = swapInto(g.melds[a.mi], a.c); g.melds[a.mi] = Object.assign(s.meld, { o: g.melds[a.mi].o }); out(a.c); h.push(s.joker); g.owe = s.joker; return; }
    if (a.type === 'discard') {
      out(a.c); g.discard.push(a.c); g.drops[p].push(face(a.c)); g.owe = -1;
      if (!h.length) { win(g); return; }
      g.turn = 1 - p; g.phase = 'draw'; g.took = -1; g.fromDiscard = -1; return;
    }
  }

  // ---- The computer's three levels: each returns the next action of its turn ----------------------
  function placeCard(g, c) { for (let mi = 0; mi < g.melds.length; mi++) if (extendMeld(g.melds[mi], [c])) return { type: 'add', mi, ids: [c] }; return null; }
  // How much a card helps the hand: partners of the same rank, neighbours of the same suit.
  function usefulness(h, c) {
    let u = 0;
    for (const x of h) if (x !== c && !isJ(x)) {
      if (rank(x) === rank(c) && suit(x) !== suit(c)) u += 3;
      if (suit(x) === suit(c)) { const d = Math.abs(rank(x) - rank(c)); if (d === 1 || d === 12) u += 3; else if (d === 2 || d === 11) u += 1.5; }
    }
    return u;
  }
  // What a card is worth to the other player, from what they took and threw (Expert only).
  function danger(g, c, op) {
    let d = 0;
    if (g.opened[op] && g.melds.some(m => extendMeld(m, [c]))) d += 5;
    for (const f of g.picks[op]) { const r = (f % 13) + 1, s = Math.floor(f / 13); if (r === rank(c) && s !== suit(c)) d += 2.5; else if (s === suit(c) && Math.abs(r - rank(c)) <= 2) d += 2; }
    for (const f of g.drops[op]) { const r = (f % 13) + 1, s = Math.floor(f / 13); if (r === rank(c)) d -= 1; else if (s === suit(c) && Math.abs(r - rank(c)) === 1) d -= 0.5; }
    return g.hands[op].length <= 4 ? d * 2 : d;
  }
  // Débutant: a lone card at random. Malin: the card that helps its hand least (the highest when two
  // tie). Expert: the same, minus the cards the other player seems to want; then, of its few best
  // discards, the one that leaves the most unseen cards that would let it lay next turn.
  function chooseDiscard(g, level, rnd) {
    const p = g.turn, h = g.hands[p];
    let pool = h.filter(c => !isJ(c) && (c !== g.fromDiscard || h.length === 1));
    if (!pool.length) pool = h.filter(c => c !== g.fromDiscard); if (!pool.length) pool = h.slice();
    if (level === 0) { const lone = pool.filter(c => usefulness(h, c) < 3); const from = lone.length ? lone : pool; return from[Math.floor(rnd() * from.length)]; }
    const key = c => usefulness(h, c) * 10 - handPts(c) + (level === 2 ? danger(g, c, 1 - p) * 10 : 0);
    const ranked = pool.map(c => [key(c) + rnd() * 0.5, c]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    if (level < 2 || ranked.length < 2) return ranked[0];
    const cands = []; for (const c of ranked) if (cands.length < EXPERT_TRIES && !cands.some(x => face(x) === face(c))) cands.push(c);
    let best = cands[0], bv = -Infinity;
    cands.forEach((c, i) => { const v = outs(g, h.filter(x => x !== c), p) - i * 0.3; if (v > bv) { bv = v; best = c; } });
    return best;
  }
  const EXPERT_TRIES = 5;
  // How many of the cards a player has not seen would let hand h lay something next turn (open at
  // 51 before opening; a new meld or a card on the felt after).
  function outs(g, h, p) {
    const seen = new Map(); for (const x of g.discard.concat(g.melds.flatMap(m => m.cards), h)) seen.set(face(x), (seen.get(face(x)) || 0) + 1);
    const opened = g.opened[p], base = opened ? bestMelds(h).n : 0;
    let n = 0;
    for (let f = 0; f <= 52; f++) {
      const left = (f === 52 ? 4 : 2) - (seen.get(f) || 0); if (left <= 0) continue;
      const c = f === 52 ? 104 + h.filter(isJ).length : (h.some(x => face(x) === f) ? f + 52 : f), hh = h.concat([c]);
      const good = opened ? g.melds.some(m => extendMeld(m, [c])) || bestMelds(hh).n > base : bestMelds(hh, { open: true, need: c }).value >= OPEN;
      if (good) n += left;
    }
    return n;
  }
  function wantDiscard(g, level) {
    const p = g.turn, h = g.hands[p], c = top(g);
    if (!g.opened[p]) return canOpenWith(h.concat([c]), c);
    if (isJ(c)) return true;
    return g.melds.some(m => extendMeld(m, [c])) || bestMelds(h.concat([c]), { need: c }).groups.length > 0;
  }
  function aiStep(g, level, rnd) {
    const p = g.turn, h = g.hands[p];
    // Débutant always draws from the stock; Malin takes the discard only to open with it; Expert also
    // when, opened, it lays it at once (on the felt or in a new meld).
    if (g.phase === 'draw') return level >= 1 && g.discard.length && (level === 2 || !g.opened[p]) && wantDiscard(g, level) ? { type: 'take' } : { type: 'stock' };
    if (g.owe >= 0) { const a = placeCard(g, g.owe); if (a) return a; const b = bestMelds(h, { need: g.owe }); if (b.groups.length) return { type: 'lay', groups: b.groups }; }
    if (!g.opened[p]) {
      let b = level === 2 ? bestMelds(h, { open: true, need: g.took, useJ: false }) : null; // the Expert keeps its jokers when it can
      if (!b || b.value < OPEN) b = bestMelds(h, { open: true, need: g.took });
      if (b.value >= OPEN) return { type: 'lay', groups: b.groups };
    } else {
      const keepJ = level === 2 && h.length > 4; // the Expert keeps its jokers for later
      const b = bestMelds(h, { useJ: !keepJ });
      if (b.groups.length) return { type: 'lay', groups: b.groups };
      for (const c of h) if (!isJ(c)) { const a = placeCard(g, c); if (a) return a; }
      if (!keepJ) for (const c of h) if (isJ(c)) { const a = placeCard(g, c); if (a) return a; }
      if (level >= 1) for (let mi = 0; mi < g.melds.length; mi++) for (const c of h) if (!whySwap(g, mi, c)) return { type: 'swap', mi, c };
    }
    return { type: 'discard', c: chooseDiscard(g, level, rnd) };
  }
  const LEVELS = ['Débutant', 'Malin', 'Expert'];
  const api = { OPEN, isJ, face, suit, rank, handPts, newRound, clone, top, makeMeld, extendMeld, swapInto, bestMelds, splitMelds, canOpenWith, canStock, whyTake, whyLay, whyAdd, whySwap, whyDiscard, act, aiStep, LEVELS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.RAMI = api;
})();
