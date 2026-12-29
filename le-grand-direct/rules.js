// PROTOTYPE - NOT FOR PRODUCTION
// Question: Le suspense entre la réponse et la révélation donne-t-il envie de refaire une partie ?
// Date: 2026-12-24
// Les règles, sans aucun affichage. L'arbitre reçoit des messages (send) et montre à chacun une vue
// (view) qui cache la bonne réponse et les choix des autres jusqu'à la révélation : à l'étape en
// ligne, les mêmes messages pourront venir des téléphones.
(function (root) {
  // Les dix questions d'une partie : [niveau, thème]. Football et géographie d'abord ; l'histoire et la
  // culture générale ont une question chacune, l'une facile, l'autre difficile, et échangent leur place (SWAP).
  const F = 'Football', G = 'Géographie', H = 'Histoire', C = 'Culture générale';
  const PLAN = [[1, F], [1, G], [1, H], [2, F], [2, G], [2, F], [2, G], [3, F], [3, G], [3, C]], SWAP = { [H]: C, [C]: H };
  // Les réglages au choix. SHAPE : combien de questions de niveau 1, 2 et 3, par difficulté puis par longueur.
  const THEMES = [F, G, H, C], COUNTS = [5, 10, 15], TIMES = [0.5, 1, 1.5], WEIGHT = { [F]: 4, [G]: 4, [H]: 1, [C]: 1 };
  const SHAPE = [{ 5: [3, 2, 0], 10: [6, 4, 0], 15: [9, 6, 0] }, { 5: [2, 2, 1], 10: [3, 4, 3], 15: [5, 5, 5] }, { 5: [0, 2, 3], 10: [0, 4, 6], 15: [0, 6, 9] }];
  const JOKERS = ['half', 'double'];

  // Des réglages toujours valables, quoi que le téléphone ait gardé en mémoire.
  function cleanSetup(s) {
    s = s || {}; const themes = THEMES.filter(t => Array.isArray(s.themes) && s.themes.includes(t));
    return { count: COUNTS.includes(s.count) ? s.count : 10, level: SHAPE[s.level] ? s.level : 1, time: TIMES[s.time] ? s.time : 1, themes: themes.length ? themes : THEMES.slice() };
  }
  const limitOf = (time, cfg) => Math.round(cfg.answer_time * TIMES[time]);

  function shuffle(list, rng) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // Dix questions jamais posées tant qu'il en reste dans chaque groupe (niveau et thème) ; rend aussi la
  // nouvelle liste des questions posées.
  function pickRound(all, used, rng, setup) {
    const s = cleanSetup(setup);
    if (s.count !== 10 || s.level !== 1 || s.themes.length < THEMES.length) return pickCustom(all, used, rng, s);
    let seen = used.filter(id => all.some(q => q.id === id));
    const group = ([n, t]) => all.filter(q => q.n === n && q.t === t), left = slot => group(slot).filter(q => !seen.includes(q.id)).length;
    const other = PLAN.map(([n, t]) => [n, SWAP[t] || t]), room = plan => Math.min(...plan.filter(s => SWAP[s[1]]).map(left));
    const gap = room(PLAN) - room(other), plan = gap > 0 || (gap === 0 && rng() < 0.5) ? PLAN : other;
    const chosen = plan.map(slot => {
      let fresh = group(slot).filter(q => !seen.includes(q.id));
      if (!fresh.length) { const ids = group(slot).map(q => q.id); seen = seen.filter(id => !ids.includes(id)); fresh = group(slot); }
      const q = fresh[Math.floor(rng() * fresh.length)]; seen.push(q.id); return q;
    });
    const round = [1, 2, 3].flatMap(n => shuffle(chosen.filter(q => q.n === n), rng)); // l'ordre des thèmes change à chaque partie
    return { round, used: seen };
  }

  // Une partie réglée à la main. Les thèmes choisis gardent leur poids ; une question jamais posée passe avant
  // le niveau exact, à un niveau près, puis les plus anciennes reviennent.
  function pickCustom(all, used, rng, s) {
    let seen = used.filter(id => all.some(q => q.id === id));
    const slots = SHAPE[s.level][s.count].slice(), chosen = [], sum = s.themes.reduce((n, t) => n + WEIGHT[t], 0);
    const share = shuffle(s.themes, rng).map(t => { const x = s.count * WEIGHT[t] / sum; return { t, n: Math.floor(x), rest: x % 1 }; });
    share.slice().sort((a, b) => b.rest - a.rest).slice(0, s.count - share.reduce((n, x) => n + x.n, 0)).forEach(x => { x.n++; });
    const units = share.sort((a, b) => WEIGHT[a.t] - WEIGHT[b.t]).flatMap(x => Array(x.n).fill(x.t)); // l'histoire et la culture d'abord : elles n'ont pas tous les niveaux
    for (const t of units) {
      const free = q => q.t === t && !chosen.includes(q), fresh = q => free(q) && !seen.includes(q.id);
      const open = [1, 2, 3].filter(n => slots[n - 1] > 0), good = open.filter(n => all.some(q => q.n === n && fresh(q)));
      const bag = (good.length ? good : open).flatMap(n => Array(slots[n - 1]).fill(n)), n = bag[Math.floor(rng() * bag.length)]; slots[n - 1]--;
      const near = (ok, most) => { for (let d = 0; d <= most; d++) { const l = all.filter(q => Math.abs(q.n - n) === d && ok(q)); if (l.length) return l; } return []; };
      let from = near(fresh, 1);
      if (!from.length) { from = near(free, 2); const ids = from.map(q => q.id); seen = seen.filter(id => !ids.includes(id)); }
      const q = from[Math.floor(rng() * from.length)]; chosen.push(q); seen.push(q.id);
    }
    return { round: [1, 2, 3].flatMap(n => shuffle(chosen.filter(q => q.n === n), rng)), used: seen };
  }

  // cfg : un objet lu à chaque usage (answer_time, points_right...) ; time : le temps choisi, un rang dans TIMES
  function createMatch({ players, round, rng, cfg, time = 1 }) {
    const seats = players.map((p, i) => ({ ...p, i, score: 0, right: 0, time: 0, gain: 0, choice: null, at: 0, locked: false, away: false, streak: 0, bonus: 0, joker: null, spent: false, out: [] }));
    const limit = limitOf(time, cfg), last = () => m.index === deck.length - 1;
    const deck = round.map(q => { const order = shuffle([0, 1, 2, 3], rng); return { ...q, options: order.map(k => q.r[k]), good: order.indexOf(0) }; });
    const m = { index: 0, phase: 'read', t: 0, order: seats.map(s => s.i), before: seats.map(s => s.i) };
    const length = () => ({ read: cfg.read_time, answer: limit, lock: 0.6, dark: cfg.dark_time, reveal: cfg.reveal_time, board: cfg.board_time, done: Infinity })[m.phase];
    const go = phase => { m.phase = phase; m.t = 0; };
    const rank = () => seats.slice().sort((a, b) => b.score - a.score || b.right - a.right || a.time - b.time || a.i - b.i).map(s => s.i);

    function settle() { // au moment de la révélation
      const q = deck[m.index];
      m.before = m.order;
      for (const s of seats) {
        const ok = s.choice === q.good;
        s.streak = ok ? s.streak + 1 : 0;
        s.bonus = ok ? Math.min(cfg.streak_max, cfg.streak_step * (s.streak - 1)) : 0; // ajouté après, jamais doublé
        const times = (last() ? cfg.last_times : 1) * (s.joker === 'double' ? cfg.joker_times : 1);
        s.gain = ok ? Math.round((cfg.points_right + cfg.points_fast * Math.max(0, 1 - s.at / limit)) * times / 10) * 10 + s.bonus : 0;
        s.score += s.gain; if (ok) s.right++;
        s.time += s.choice === null ? limit : s.at;
      }
      m.order = rank();
    }
    function advance() {
      if (m.phase === 'read') go('answer');
      else if (m.phase === 'answer') go('dark');
      else if (m.phase === 'lock') go('dark');
      else if (m.phase === 'dark') { settle(); go('reveal'); }
      else if (m.phase === 'reveal') go('board');
      else if (m.phase === 'board') {
        if (m.index === deck.length - 1) { go('done'); return; }
        m.index++; for (const s of seats) { s.choice = null; s.locked = false; s.gain = 0; s.at = 0; s.bonus = 0; s.joker = null; s.out = []; }
        go('read');
      }
    }
    const settled = () => seats.every(x => x.locked || x.away) && seats.some(x => x.locked);
    return {
      // { type: 'answer', player, choice, at? }, { type: 'joker', player, joker }, { type: 'away', player, away } ou { type: 'next' } ; rend vrai si le message compte.
      // at : l'instant du choix vu par le téléphone, accepté à une seconde près pour effacer le délai du réseau.
      send(msg) {
        if (msg.type === 'answer') {
          const s = seats[msg.player];
          if (m.phase !== 'answer' || !s || s.locked || ![0, 1, 2, 3].includes(msg.choice) || s.out.includes(msg.choice)) return false;
          s.choice = msg.choice; s.at = typeof msg.at === 'number' && msg.at >= 0 ? Math.min(m.t, Math.max(m.t - 1, msg.at)) : m.t; s.locked = true;
          if (settled()) go('lock');
          return true;
        }
        if (msg.type === 'joker') { // un seul par partie, avant de répondre
          const s = seats[msg.player];
          if (m.phase !== 'answer' || !s || s.locked || s.spent || !JOKERS.includes(msg.joker) || (msg.joker === 'double' && last())) return false;
          s.spent = true; s.joker = msg.joker;
          if (s.joker === 'half') s.out = shuffle([0, 1, 2, 3].filter(k => k !== deck[m.index].good), rng).slice(0, 2);
          return true;
        }
        if (msg.type === 'away') {
          const s = seats[msg.player]; if (!s || s.away === !!msg.away) return false;
          s.away = !!msg.away; if (m.phase === 'answer' && settled()) go('lock');
          return true;
        }
        if (msg.type === 'next' && (m.phase === 'reveal' || m.phase === 'board') && m.t > 0.8) { advance(); return true; }
        return false;
      },
      update(dt) { m.t += dt; if (m.t >= length()) advance(); },
      host: { get good() { return deck[m.index].good; }, get level() { return deck[m.index].n; }, get jokers() { return seats.map(s => s.joker || '-').join(); }, left: i => seats[i].spent ? [] : last() ? ['half'] : JOKERS }, // pour l'arbitre et ses joueurs simulés
      view(me) {
        const q = deck[m.index], open = m.phase === 'reveal' || m.phase === 'board' || m.phase === 'done';
        return {
          me, phase: m.phase, t: m.t, length: length(), index: m.index, total: deck.length, limit, times: last() ? cfg.last_times : 1, out: seats[me].out.slice(),
          question: { theme: q.t, level: q.n, text: q.q, options: m.phase === 'read' ? null : q.options, good: open ? q.good : null, why: open ? q.e : null },
          left: m.phase === 'answer' ? Math.max(0, limit - m.t) : m.phase === 'read' ? limit : 0,
          order: m.order.slice(), before: m.before.slice(),
          players: seats.map(s => ({ i: s.i, name: s.name, hero: s.hero, bot: !!s.bot, score: s.score, right: s.right, gain: s.gain, locked: s.locked, away: s.away, choice: open || s.i === me ? s.choice : null,
            streak: s.streak, bonus: s.bonus, joker: open || s.i === me ? s.joker : null, spent: s.spent && (open || s.i === me || !s.joker) })),
        };
      },
    };
  }

  // Un joueur simulé décide au début de chaque question : quand répondre, s'il trouve, et s'il joue son joker.
  function planBot(level, good, qLevel, rng, cfg, { limit = cfg.answer_time, jokers = [] } = {}) {
    const joker = jokers.length && rng() < cfg.bot_joker ? jokers[Math.floor(rng() * jokers.length)] : null;
    const base = [cfg.bot_low, cfg.bot_mid, cfg.bot_high][level], sure = Math.max(0.1, base - cfg.bot_drop * (qLevel - 1)), chance = joker === 'half' ? (1 + sure) / 2 : sure;
    const wrong = [0, 1, 2, 3].filter(k => k !== good);
    const choice = rng() < chance ? good : wrong[Math.floor(rng() * 3)];
    const at = (cfg.bot_fast + (cfg.bot_slow - cfg.bot_fast) * Math.min(1, rng() * 0.8 + 0.1 * (qLevel - 1))) * Math.min(1, limit / cfg.answer_time);
    return { choice, at, joker };
  }

  const api = { PLAN, THEMES, COUNTS, TIMES, JOKERS, cleanSetup, limitOf, shuffle, pickRound, createMatch, planBot };
  if (typeof module !== 'undefined') module.exports = api; else root.RULES = api;
})(this);
