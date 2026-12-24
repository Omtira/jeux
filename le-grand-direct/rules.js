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

  function shuffle(list, rng) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // Dix questions jamais posées tant qu'il en reste dans chaque groupe (niveau et thème) ; rend aussi la
  // nouvelle liste des questions posées.
  function pickRound(all, used, rng) {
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

  // cfg : un objet lu à chaque usage (answer_time, points_right...)
  function createMatch({ players, round, rng, cfg }) {
    const seats = players.map((p, i) => ({ ...p, i, score: 0, right: 0, time: 0, gain: 0, choice: null, at: 0, locked: false, away: false }));
    const deck = round.map(q => { const order = shuffle([0, 1, 2, 3], rng); return { ...q, options: order.map(k => q.r[k]), good: order.indexOf(0) }; });
    const m = { index: 0, phase: 'read', t: 0, order: seats.map(s => s.i), before: seats.map(s => s.i) };
    const length = () => ({ read: cfg.read_time, answer: cfg.answer_time, lock: 0.6, dark: cfg.dark_time, reveal: cfg.reveal_time, board: cfg.board_time, done: Infinity })[m.phase];
    const go = phase => { m.phase = phase; m.t = 0; };
    const rank = () => seats.slice().sort((a, b) => b.score - a.score || b.right - a.right || a.time - b.time || a.i - b.i).map(s => s.i);

    function settle() { // au moment de la révélation
      const q = deck[m.index];
      m.before = m.order;
      for (const s of seats) {
        const ok = s.choice === q.good;
        s.gain = ok ? Math.round((cfg.points_right + cfg.points_fast * Math.max(0, 1 - s.at / cfg.answer_time)) / 10) * 10 : 0;
        s.score += s.gain; if (ok) s.right++;
        s.time += s.choice === null ? cfg.answer_time : s.at;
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
        m.index++; for (const s of seats) { s.choice = null; s.locked = false; s.gain = 0; s.at = 0; }
        go('read');
      }
    }
    const settled = () => seats.every(x => x.locked || x.away) && seats.some(x => x.locked);
    return {
      // { type: 'answer', player, choice, at? }, { type: 'away', player, away } ou { type: 'next' } ; rend vrai si le message compte.
      // at : l'instant du choix vu par le téléphone, accepté à une seconde près pour effacer le délai du réseau.
      send(msg) {
        if (msg.type === 'answer') {
          const s = seats[msg.player];
          if (m.phase !== 'answer' || !s || s.locked || ![0, 1, 2, 3].includes(msg.choice)) return false;
          s.choice = msg.choice; s.at = typeof msg.at === 'number' && msg.at >= 0 ? Math.min(m.t, Math.max(m.t - 1, msg.at)) : m.t; s.locked = true;
          if (settled()) go('lock');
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
      host: { get good() { return deck[m.index].good; }, get level() { return deck[m.index].n; } }, // pour l'arbitre et ses joueurs simulés
      view(me) {
        const q = deck[m.index], open = m.phase === 'reveal' || m.phase === 'board' || m.phase === 'done';
        return {
          me, phase: m.phase, t: m.t, length: length(), index: m.index, total: deck.length,
          question: { theme: q.t, level: q.n, text: q.q, options: m.phase === 'read' ? null : q.options, good: open ? q.good : null, why: open ? q.e : null },
          left: m.phase === 'answer' ? Math.max(0, cfg.answer_time - m.t) : m.phase === 'read' ? cfg.answer_time : 0,
          order: m.order.slice(), before: m.before.slice(),
          players: seats.map(s => ({ i: s.i, name: s.name, hero: s.hero, bot: !!s.bot, score: s.score, right: s.right, gain: s.gain, locked: s.locked, away: s.away, choice: open || s.i === me ? s.choice : null })),
        };
      },
    };
  }

  // Un joueur simulé décide au début de chaque question : quand répondre, et s'il trouve.
  function planBot(level, good, qLevel, rng, cfg) {
    const base = [cfg.bot_low, cfg.bot_mid, cfg.bot_high][level], chance = Math.max(0.1, base - cfg.bot_drop * (qLevel - 1));
    const wrong = [0, 1, 2, 3].filter(k => k !== good);
    const choice = rng() < chance ? good : wrong[Math.floor(rng() * 3)];
    const at = cfg.bot_fast + (cfg.bot_slow - cfg.bot_fast) * Math.min(1, rng() * 0.8 + 0.1 * (qLevel - 1));
    return { choice, at };
  }

  const api = { PLAN, shuffle, pickRound, createMatch, planBot };
  if (typeof module !== 'undefined') module.exports = api; else root.RULES = api;
})(this);
