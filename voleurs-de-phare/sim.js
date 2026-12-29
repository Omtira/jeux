// PROTOTYPE - NOT FOR PRODUCTION
// Question: Avancer ensemble d'ombre en ombre sous le faisceau du phare donne-t-il envie de préparer un plan à plusieurs ?
// Date: 2026-12-25
// Les règles, sans affichage ni réseau. Un seul téléphone (celui de l'hôte) fait avancer la partie ;
// pack() en donne l'état complet, court, que tous les écrans dessinent, l'hôte compris.
(function (root) {
  const PLAN = root.PLAN, W = 18, H = PLAN.rows.length, STEP = 1 / 60;
  const ROLES = ['meche', 'bosco', 'zephyr', 'perle'];
  const KINDS = ['douanier', 'vigie', 'chien'];
  const tile = (x, y) => (y < 0 || y >= H || x < 0 || x >= W) ? '#' : PLAN.rows[y | 0][x | 0];
  const find = c => { const o = []; PLAN.rows.forEach((r, y) => [...r].forEach((k, x) => { if (k === c) o.push([x, y]); })); return o; };
  const LAMPS = find('L'), LOOT = find('x'), KEYS = find('k'), WHEELS = find('w'), SIDES = find('S'), CAGES = find('C').reverse(), LENS = find('Q')[0];
  const START = ['1', '2', '3'].map(c => find(c)[0]);
  // les objets qu'on touche pour agir ; `at` : où l'on se tient, `n` : numéro stable
  const THINGS = [
    { n: 0, k: 'portail', x: 9, y: 41.5, at: [[8.5, 42.5], [9.5, 42.5]] },
    { n: 1, k: 'porte', x: 9, y: 18.5, at: [[8.5, 19.5], [9.5, 19.5]] },
    { n: 2, k: 'roue', x: WHEELS[0][0] + 0.5, y: WHEELS[0][1] + 0.5, at: [[WHEELS[0][0] + 0.5, WHEELS[0][1] + 0.6]] },
    { n: 3, k: 'roue', x: WHEELS[1][0] + 0.5, y: WHEELS[1][1] + 0.5, at: [[WHEELS[1][0] + 0.5, WHEELS[1][1] + 0.6]] },
    { n: 4, k: 'serrure', x: SIDES[0][0] + 0.5, y: SIDES[0][1] + 0.5, at: [[SIDES[0][0] + 1.5, SIDES[0][1] + 0.5], [SIDES[0][0] - 0.5, SIDES[0][1] + 0.5]] },
    { n: 5, k: 'serrure', x: SIDES[1][0] + 0.5, y: SIDES[1][1] + 0.5, at: [[SIDES[1][0] - 0.5, SIDES[1][1] + 0.5], [SIDES[1][0] + 1.5, SIDES[1][1] + 0.5]] },
    { n: 6, k: 'lentille', x: LENS[0] + 1, y: LENS[1] + 0.3, at: [[LENS[0] + 0.5, LENS[1] + 0.6], [LENS[0] + 1.5, LENS[1] + 0.6]] },
    { n: 7, k: 'cage', x: CAGES[0][0] + 0.5, y: CAGES[0][1] + 0.5 },
    { n: 8, k: 'cage', x: CAGES[1][0] + 0.5, y: CAGES[1][1] + 0.5 },
    { n: 9, k: 'cage', x: CAGES[2][0] + 0.5, y: CAGES[2][1] + 0.5 },
  ];
  // S.open : portail, porte, herse, serrure gauche, serrure droite

  const dist = (a, b, c, d) => Math.hypot(a - c, b - d);
  const turn = (a, b) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
  const rad = d => d * Math.PI / 180;

  // ---- L'ombre des murs : à l'abri si un mur se trouve à moins de `shadow` cases vers la tour ----
  const tall = c => c === '#' || c === 'c' || c === 'C';
  function sheltered(x, y, len) {
    const [tx, ty] = PLAN.tower, d = dist(x, y, tx, ty) || 1, ux = (tx - x) / d, uy = (ty - y) / d;
    for (let s = 0.05; s < Math.min(len, d); s += 0.1) if (tall(tile(x + ux * s, y + uy * s))) return true;
    return false;
  }
  const beamAt = (t, tune) => t / tune.beam_period * 2 * Math.PI; // angle du premier faisceau, l'autre est à l'opposé

  function create(o) { // { seed, players: [{ name, role }], tune }
    const tune = o.tune; let seed = o.seed | 0;
    function rng() { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), seed | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
    const count = o.players.length, spots = KEYS.map((k, i) => i);
    // une clé dans un bâtiment fermé, l'autre dans une alcôve
    const inside = spots.filter(i => KEYS[i][1] < 30), outside = spots.filter(i => KEYS[i][1] >= 30);
    const chosen = [inside[rng() * inside.length | 0], outside[rng() * outside.length | 0]];
    const S = {
      tick: 0, t: 0, phase: 'play', why: '', wait: 0, zone: 0, chances: count < 2 ? tune.chances_solo : tune.chances, count,
      open: [0, 0, 0, 0, 0], work: THINGS.map(() => 0), wheels: [0, 0], turned: 0,
      keys: chosen.map(i => ({ x: KEYS[i][0] + 0.5, y: KEYS[i][1] + 0.5, got: false })),
      loot: LOOT.map(([x, y]) => ({ x: x + 0.5, y: y + 0.5, got: false })),
      lamps: LAMPS.map(() => 0),
      lens: { st: 0, by: -1, x: LENS[0] + 1, y: LENS[1] + 0.5, ban: -1, banT: 0 }, // 0 dans la tour, 1 portée, 2 au sol, 3 à bord
      players: o.players.map((p, i) => ({ seat: i, name: p.name, role: p.role, x: START[0][0] + 0.5 + [0, 1, -0.6, 1.6][i], y: START[0][1] + 0.5 + (i > 1 ? -1 : 0), a: -Math.PI / 2, path: [], run: false, moving: false, caged: -1, act: -1, mask: 0, cool: 0, hidden: false, glare: 0, glareWait: 0, spot: 0, step: 0, away: false, stats: { serrures: 0, gardes: 0, leurres: 0, caches: 0, sauves: 0, pris: 0 } })),
      guards: [], events: [], eid: 0, lostOne: false,
    };
    PLAN.guards.forEach((g, i) => { if (!g.alert && !g.lesson === !o.lesson && (g.min || 1) <= count) S.guards.push(newGuard(g, i)); });

    function newGuard(g, i) {
      const [x, y] = g.path[0];
      const a = g.look !== undefined ? rad(g.look) : 0;
      return { n: i, g, kind: g.kind, x: x + 0.5, y: y + 0.5, a, st: 'ronde', leg: 1 % g.path.length, dir: 1, wait: 1, path: [], sus: 0, tgt: -1, seen: 0, tx: 0, ty: 0, repath: 0, stun: 0, look: 0, base: a, ph: i * 1.7 };
    }
    const say = (k, x, y, s = -1) => { S.events.push({ i: ++S.eid, k, x, y, s, t: S.t }); };

    // ---- Terrain -------------------------------------------------------------------------
    function wall(x, y) { // on n'y marche pas
      const c = tile(x, y);
      if (c === 'G') return !S.open[0]; if (c === 'D') return !S.open[1]; if (c === 'H') return !S.open[2];
      if (c === 'S') return !S.open[x < 9 ? 3 : 4];
      return '#TcL~C'.includes(c);
    }
    function blind(x, y) { // on n'y voit pas au travers
      const c = tile(x, y);
      if (c === 'G') return !S.open[0]; if (c === 'D') return !S.open[1]; if (c === 'S') return !S.open[x < 9 ? 3 : 4];
      return c === '#' || c === 'T' || c === 'c';
    }
    function clear(x0, y0, x1, y1, test) {
      const d = dist(x0, y0, x1, y1), n = Math.ceil(d / 0.12);
      for (let i = 1; i < n; i++) if (test(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false;
      return true;
    }
    const wide = (x, y) => wall(x - 0.28, y - 0.28) || wall(x + 0.28, y - 0.28) || wall(x - 0.28, y + 0.28) || wall(x + 0.28, y + 0.28);
    function nearestFree(x, y) {
      x = Math.max(0.5, Math.min(W - 0.5, x)); y = Math.max(0.5, Math.min(H - 0.5, y));
      if (!wall(x, y)) return [x, y];
      let best = null, bd = 9;
      for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const cx = Math.floor(x + i) + 0.5, cy = Math.floor(y + j) + 0.5; if (!wall(cx, cy)) { const d = dist(x, y, cx, cy); if (d < bd) { bd = d; best = [cx, cy]; } } }
      return best;
    }
    function route(x0, y0, x1, y1) { // le plus court chemin, puis tendu comme une corde ; null s'il n'y en a pas
      const goal = nearestFree(x1, y1); if (!goal) return null;
      const s = (y0 | 0) * W + (x0 | 0), e = (goal[1] | 0) * W + (goal[0] | 0);
      const g = new Float32Array(W * H).fill(1e9), from = new Int32Array(W * H).fill(-1), done = new Uint8Array(W * H), open = [s]; g[s] = 0;
      const ex = e % W, ey = e / W | 0, f = new Float32Array(W * H);
      while (open.length) {
        let b = 0; for (let i = 1; i < open.length; i++) if (f[open[i]] < f[open[b]]) b = i;
        const c = open[b]; open[b] = open[open.length - 1]; open.pop();
        if (c === e) break; if (done[c]) continue; done[c] = 1;
        const cx = c % W, cy = c / W | 0;
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
          if (!i && !j) continue; const nx = cx + i, ny = cy + j;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H || wall(nx, ny)) continue;
          if (i && j && (wall(cx + i, cy) || wall(cx, cy + j))) continue;
          const n = ny * W + nx, v = g[c] + (i && j ? 1.415 : 1);
          if (v < g[n]) { g[n] = v; f[n] = v + dist(nx, ny, ex, ey); from[n] = c; open.push(n); }
        }
      }
      if (s !== e && from[e] < 0) return null;
      const cells = []; for (let c = e; c !== s && c >= 0; c = from[c]) cells.push([c % W + 0.5, (c / W | 0) + 0.5]);
      cells.reverse(); if (!wide(goal[0], goal[1])) cells.push(goal);
      const out = []; let ax = x0, ay = y0, i = 0;
      while (i < cells.length) {
        let j = cells.length - 1;
        while (j > i && !clear(ax, ay, cells[j][0], cells[j][1], wide)) j--;
        out.push(cells[j]); [ax, ay] = cells[j]; i = j + 1;
      }
      return out;
    }
    function follow(o, speed) { // avance le long du chemin ; vrai s'il a bougé
      let left = speed * STEP, moved = false;
      while (left > 0 && o.path.length) {
        const [px, py] = o.path[0], d = dist(o.x, o.y, px, py);
        if (d > 0.001) { o.want = Math.atan2(py - o.y, px - o.x); moved = true; }
        if (d <= left) { o.x = px; o.y = py; left -= d; o.path.shift(); }
        else { o.x += (px - o.x) / d * left; o.y += (py - o.y) / d * left; left = 0; }
      }
      if (moved) o.a += turn(o.a, o.want) * Math.min(1, STEP * 9);
      return moved;
    }
    function steer(p, speed) { // avance dans une direction : glisse le long des murs, et contourne un coin de près
      const d = speed * STEP, stuck = wide(p.x, p.y), free = (x, y) => stuck ? !wall(x, y) : !wide(x, y), x0 = p.x, y0 = p.y, [dx, dy] = p.dir;
      if (free(p.x + dx * d, p.y)) p.x += dx * d; if (free(p.x, p.y + dy * d)) p.y += dy * d;
      if (dist(p.x, p.y, x0, y0) < d * 0.1) for (const s of [0.15, -0.15, 0.3, -0.3, 0.45, -0.45]) { // une porte juste à côté : il s'aligne tout seul
        const nx = -dy, ny = dx, k = Math.sign(s) * d; if (Math.abs(dx * dy) < 0.01 && free(x0 + nx * s + dx * 0.1, y0 + ny * s + dy * 0.1) && free(x0 + nx * k, y0 + ny * k)) { p.x = x0 + nx * k; p.y = y0 + ny * k; break; }
      }
      p.a += turn(p.a, Math.atan2(dy, dx)) * Math.min(1, STEP * 14); return dist(p.x, p.y, x0, y0) > d * 0.1;
    }
    const lampLit = (x, y) => LAMPS.some(([lx, ly], i) => !S.lamps[i] && dist(x, y, lx + 0.5, ly + 0.5) < tune.lamp_reach);
    const beamOn = () => S.lens.st === 0;
    function inBeam(x, y) {
      if (!beamOn()) return false;
      const [tx, ty] = PLAN.tower, d = dist(x, y, tx, ty); if (d > tune.beam_reach) return false;
      const a = Math.atan2(y - ty, x - tx), b = beamAt(S.t, tune), w = rad(tune.beam_angle);
      return (Math.abs(turn(a, b)) < w || Math.abs(turn(a, b + Math.PI)) < w) && !sheltered(x, y, tune.shadow);
    }

    // ---- Ordres des joueurs. Rien n'est cru sur parole : tout est contrôlé ici. -------------
    function order(seat, m) {
      const p = S.players[seat]; if (p && m && Number.isFinite(m.i)) { p.got = m.i; p.gotT = S.t; } // le dernier ordre reçu : le téléphone s'y recale
      if (!p || S.phase !== 'play' || S.wait > 0 || !m) return;
      const at = Number.isFinite(m.x) && Number.isFinite(m.y);
      if (m.k === 'run') { p.run = !!m.on && S.lens.by !== seat; return; }
      if (m.k === 'ping' && at) { if (S.t - (p.pinged || -9) > 0.8) { p.pinged = S.t; say('signal', m.x, m.y, seat); } return; }
      if (p.caged >= 0) return;
      if (m.k === 'dir' && at) { const l = Math.hypot(m.x, m.y); if (l > 0.1) { p.dir = [m.x / l, m.y / l]; p.dirT = tune.steer_hold; p.path = []; p.act = -1; } else p.dir = null; return; } // les flèches ; sans nouvelle du téléphone, il s'arrête
      if (m.k === 'go' || m.k === 'act' || m.k === 'stop') p.dir = null;
      if (m.k === 'go' && at) { const r = route(p.x, p.y, m.x, m.y); if (r) { p.path = r; p.act = -1; } }
      if (m.k === 'stop') { p.path = []; p.act = -1; }
      if (m.k === 'act' && THINGS[m.n]) {
        const th = THINGS[m.n]; if (!useful(th)) return;
        let best = null, bl = 1e9;
        for (const [x, y] of th.at || around(th)) { if (wall(x, y)) continue; const r = route(p.x, p.y, x, y); if (!r) continue; let l = 0, ax = p.x, ay = p.y; for (const q of r) { l += dist(ax, ay, q[0], q[1]); [ax, ay] = q; } if (S.players.some(q => q !== p && q.act === m.n && dist(q.x, q.y, x, y) < 0.5)) l += 3; if (l < bl) { bl = l; best = r; } }
        if (best) { p.path = best; p.act = m.n; }
      }
      if (m.k === 'skill') skill(p, m);
      if (m.k === 'pass' && S.lens.by === seat) {
        const near = S.players.filter(q => q !== p && !q.away && q.caged < 0 && !q.mask && dist(p.x, p.y, q.x, q.y) < 1.8).sort((a, b) => dist(p.x, p.y, a.x, a.y) - dist(p.x, p.y, b.x, b.y))[0];
        Object.assign(S.lens, { ban: seat, banT: 1.5, x: p.x, y: p.y });
        if (near) { S.lens.by = near.seat; near.run = false; say('passe', near.x, near.y, near.seat); } else { S.lens.by = -1; S.lens.st = 2; say('pose', p.x, p.y, seat); }
      }
    }
    const around = th => [[th.x, th.y - 1], [th.x - 1, th.y], [th.x + 1, th.y], [th.x, th.y + 1]];
    function useful(th) { // reste-t-il quelque chose à y faire ?
      if (th.k === 'portail') return !S.open[0]; if (th.k === 'porte') return !S.open[1] && S.keys.every(k => k.got);
      if (th.k === 'roue') return !S.open[2]; if (th.k === 'serrure') return !S.open[th.n - 1];
      if (th.k === 'lentille') return S.lens.st === 0; if (th.k === 'cage') return S.players.some(p => p.caged === th.n - 7 && !p.away);
    }
    function skill(p, m) {
      if (p.cool > 0 || S.lens.by === p.seat) return;
      if (p.role === 'meche') {
        let b = -1, bd = 4.5; LAMPS.forEach(([x, y], i) => { const d = dist(p.x, p.y, x + 0.5, y + 0.5); if (!S.lamps[i] && d < bd) { bd = d; b = i; } });
        if (b < 0) return; S.lamps[b] = tune.lamp_out; p.cool = tune.cool_meche; p.stats.leurres++; say('lampe', LAMPS[b][0] + 0.5, LAMPS[b][1] + 0.5, p.seat);
      } else if (p.role === 'bosco') {
        const g = S.guards.find(g => reach(p, g)); if (!g) return;
        g.st = 'dort'; g.stun = tune.stun_time; g.sus = 0; g.tgt = -1; g.path = []; p.cool = tune.cool_bosco; p.stats.gardes++; say('assomme', g.x, g.y, p.seat);
      } else if (p.role === 'zephyr') {
        if (!Number.isFinite(m.x) || !Number.isFinite(m.y)) return;
        const d = dist(p.x, p.y, m.x, m.y), k = Math.min(1, tune.whistle_far / (d || 1)), at = nearestFree(p.x + (m.x - p.x) * k, p.y + (m.y - p.y) * k); if (!at) return;
        p.cool = tune.cool_zephyr; p.stats.leurres++; say('siffle', at[0], at[1], p.seat); noise(at[0], at[1], tune.whistle);
      } else { p.mask = tune.disguise; p.cool = tune.disguise + tune.cool_perle; p.run = false; p.stats.leurres++; say('masque', p.x, p.y, p.seat); }
    }
    // par derrière : le garde lui tourne le dos et ne le poursuit pas ; les chiens sont trop vifs
    const reach = (p, g) => g.kind !== 'chien' && g.st !== 'dort' && g.st !== 'chasse' && dist(p.x, p.y, g.x, g.y) < 1.35 && Math.abs(turn(g.a, Math.atan2(p.y - g.y, p.x - g.x))) > rad(75) && clear(p.x, p.y, g.x, g.y, wall);

    function noise(x, y, r) {
      for (const g of S.guards) if (g.st !== 'dort' && g.st !== 'chasse' && dist(x, y, g.x, g.y) < r) investigate(g, x, y);
    }
    function investigate(g, x, y) {
      g.tx = x; g.ty = y;
      if (g.kind === 'vigie') { g.st = 'cherche'; g.look = tune.look_time; g.path = []; return; } // elle se tourne, sans quitter son poste
      const r = route(g.x, g.y, x, y); if (!r) { g.st = 'cherche'; g.look = tune.look_time; g.path = []; return; }
      g.st = 'va'; g.path = r;
    }

    // ---- Les gardes ------------------------------------------------------------------------
    const range = g => g.kind === 'chien' ? tune.dog_smell : g.kind === 'vigie' ? tune.watch_see : tune.guard_see;
    const angle = g => g.kind === 'chien' ? Math.PI : rad(g.kind === 'vigie' ? tune.watch_angle : tune.guard_angle);
    function sees(g, p) {
      const d = dist(g.x, g.y, p.x, p.y), chasing = g.st === 'chasse' && g.tgt === p.seat;
      if (p.caged >= 0 || p.away || p.safe > 0 || d > range(g) * (chasing ? 1.35 : 1)) return -1;
      if (p.hidden && !(chasing && d < 1.6)) return -1;
      if (p.mask > 0 && g.kind !== 'chien' && d > 0.9) return -1;
      if (Math.abs(turn(g.a, Math.atan2(p.y - g.y, p.x - g.x))) > (chasing ? Math.PI * 0.6 : angle(g))) return -1;
      return clear(g.x, g.y, p.x, p.y, blind) ? d : -1;
    }
    function guardStep(g) {
      const f = S.lens.st ? tune.alert_factor : 1, dog = g.kind === 'chien';
      if (g.st === 'dort') { if ((g.stun -= STEP) <= 0) { g.st = 'cherche'; g.look = tune.look_time; g.tx = g.x; g.ty = g.y; } return; }
      let near = null, nd = 1e9;
      for (const p of S.players) { const d = sees(g, p); if (d >= 0 && d < nd) { nd = d; near = p; } }
      if (near && g.st !== 'chasse') {
        const full = tune.notice_near + (tune.notice_far - tune.notice_near) * Math.min(1, nd / range(g));
        g.sus += STEP / full * (lampLit(near.x, near.y) || inBeam(near.x, near.y) ? tune.lit_factor : 1); near.spot = Math.max(near.spot, Math.min(1, g.sus)); g.tgt = near.seat;
        g.a += turn(g.a, Math.atan2(near.y - g.y, near.x - g.x)) * Math.min(1, STEP * 3); g.tx = near.x; g.ty = near.y;
        if (g.sus >= 1) { g.st = 'chasse'; g.seen = 0; g.repath = 0; say('alerte', g.x, g.y, near.seat); }
        else if (g.sus > 0.25) return; // il s'arrête et regarde
      } else if (g.st !== 'chasse') { if (g.sus > 0.55 && (g.st === 'ronde')) investigate(g, g.tx, g.ty); g.sus = Math.max(0, g.sus - STEP * 0.5); }
      if (g.st === 'chasse') {
        const p = S.players[g.tgt], d = p ? sees(g, p) : -1;
        if (!p || p.caged >= 0 || p.away) { calm(g); return; }
        if (d >= 0) { g.seen = 0; g.tx = p.x; g.ty = p.y; p.spot = 1; } else g.seen += STEP;
        if (g.seen > tune.lose_time) { g.sus = 0.4; investigate(g, g.tx, g.ty); return; }
        if (dist(g.x, g.y, p.x, p.y) < 0.62 && clear(g.x, g.y, p.x, p.y, wall)) { capture(p); calm(g); return; }
        if (g.kind === 'vigie') { g.a += turn(g.a, Math.atan2(g.ty - g.y, g.tx - g.x)) * Math.min(1, STEP * 5); if ((g.repath -= STEP) <= 0) { g.repath = 1; for (const o of S.guards) if (o !== g && o.kind !== 'vigie' && (o.st === 'ronde' || o.st === 'va') && dist(o.x, o.y, g.tx, g.ty) < 11) investigate(o, g.tx, g.ty); } return; }
        if ((g.repath -= STEP) <= 0) { g.repath = 0.3; const r = route(g.x, g.y, g.tx, g.ty); if (r) g.path = r; }
        follow(g, (dog ? tune.dog_chase : tune.guard_chase) * f); return;
      }
      if (g.st === 'va') { if (!follow(g, (dog ? tune.dog_walk : tune.guard_walk) * 1.35 * f) || !g.path.length) { g.st = 'cherche'; g.look = tune.look_time; g.base = g.a; } return; }
      if (g.st === 'cherche') {
        const goal = g.kind === 'vigie' ? Math.atan2(g.ty - g.y, g.tx - g.x) : g.base + Math.sin((tune.look_time - g.look) * 2.6) * 1.5;
        g.a += turn(g.a, goal) * Math.min(1, STEP * 5);
        if ((g.look -= STEP) <= 0) calm(g); return;
      }
      const path = g.g.path;
      if (g.kind === 'vigie') { const goal = rad(g.g.look) + rad(tune.watch_sweep) * Math.sin(S.t / tune.watch_period * 2 * Math.PI + g.ph); g.a += turn(g.a, goal) * Math.min(1, STEP * 4); return; }
      if (g.wait > 0) { g.wait -= STEP; const [nx, ny] = path[g.leg]; if (g.wait < 0.6) g.a += turn(g.a, Math.atan2(ny + 0.5 - g.y, nx + 0.5 - g.x)) * Math.min(1, STEP * 6); return; }
      if (!g.path.length) { const [x, y] = path[g.leg]; if (dist(g.x, g.y, x + 0.5, y + 0.5) < 0.05) next(g); else g.path = route(g.x, g.y, x + 0.5, y + 0.5) || []; if (!g.path.length && g.wait <= 0) g.wait = 1; }
      else follow(g, (dog ? tune.dog_walk : tune.guard_walk) * f);
    }
    function next(g) {
      const n = g.g.path.length; g.wait = tune.guard_wait / (S.lens.st ? tune.alert_factor : 1);
      if (g.g.loop) { g.leg = (g.leg + 1) % n; return; }
      if (g.leg === n - 1) g.dir = -1; else if (g.leg === 0) g.dir = 1; g.leg += g.dir;
    }
    function calm(g) { g.st = 'ronde'; g.sus = 0; g.tgt = -1; g.path = []; g.wait = 0.4; }

    // ---- Attrapé, délivré, une chance de moins ------------------------------------------------
    function capture(p) {
      if (o.lesson) { say('pris', p.x, p.y, p.seat); [p.x, p.y] = S.back; Object.assign(p, { path: [], dir: null, act: -1, run: false, spot: 0, safe: 2.5 }); S.guards = S.guards.map(g => newGuard(g.g, g.n)); return; } // mission guidée : on reprend juste avant
      if (S.lens.by === p.seat) Object.assign(S.lens, { by: -1, st: 2, x: p.x, y: p.y, ban: -1, banT: 0 });
      say('pris', p.x, p.y, p.seat);
      const cage = p.y > PLAN.zoneTop[0] ? 0 : p.y > PLAN.zoneTop[1] ? 1 : 2;
      p.caged = cage; p.x = THINGS[7 + cage].x; p.y = THINGS[7 + cage].y; p.path = []; p.act = -1; p.mask = 0; p.run = false; p.spot = 0; p.moving = false; p.stats.pris++;
      allCaught();
    }
    function allCaught() {
      const on = S.players.filter(q => !q.away); if (!on.length || on.some(q => q.caged < 0)) return;
      S.chances--; S.lostOne = true;
      if (S.chances <= 0) { finish('perdu', 'chances'); return; }
      S.wait = 3; say('chance', p0().x, p0().y);
    }
    const p0 = () => S.players[0];
    function regroup() { // toute l'équipe repart du début de la zone
      const [sx, sy] = START[S.zone];
      const nook = S.zone ? find('b').sort((a, b) => dist(a[0], a[1], sx + 0.5, sy) - dist(b[0], b[1], sx + 0.5, sy)) : null; // cachés : le temps de refaire un plan
      S.players.forEach((p, i) => { p.caged = -1; [p.x, p.y] = nook ? [nook[i][0] + 0.5, nook[i][1] + 0.5] : nearestFree(sx + 0.5 + [0, 1, -1, 2][i], sy + 0.5); p.a = -Math.PI / 2; p.cool = 0; });
      if (S.lens.st === 2) Object.assign(S.lens, { x: sx + 0.5, y: sy + (S.zone ? -0.5 : 0.5) });
      S.guards = S.guards.map(g => newGuard(g.g, g.n)); S.wheels = [0, 0]; S.turned = 0; S.work.fill(0);
    }
    function finish(phase, why) { S.phase = phase; S.why = why; say(phase, p0().x, p0().y); }

    // ---- Un pas de jeu -----------------------------------------------------------------------
    function step() {
      if (S.phase !== 'play') return;
      S.tick++; S.t += STEP;
      while (S.events.length && S.t - S.events[0].t > 1.6) S.events.shift();
      if (S.wait > 0) { if ((S.wait -= STEP) <= 0) regroup(); return; }
      if (S.t >= tune.dawn && !o.lesson) { finish('perdu', 'aube'); return; }
      S.lamps.forEach((v, i) => { if (v > 0) S.lamps[i] = Math.max(0, v - STEP); });
      if (S.lens.banT > 0) S.lens.banT -= STEP;
      for (const p of S.players) playerStep(p);
      for (const g of S.guards) { if (S.phase !== 'play' || S.wait > 0) return; guardStep(g); }
      workStep(); boatStep();
    }
    function walk(p) { // un pas de marche, et rien d'autre : un ami s'en sert pour bouger sans attendre l'hôte
      const has = S.lens.by === p.seat; if (has) p.run = false;
      if (p.dir && (p.dirT -= STEP) <= 0) p.dir = null;
      p.moving = (p.dir ? steer : follow)(p, (p.run ? tune.run : tune.walk) * (has ? tune.carry : 1)); return has;
    }
    function playerStep(p) {
      p.spot = Math.max(0, p.spot - STEP * 0.7); if (p.cool > 0) p.cool = Math.max(0, p.cool - STEP); if (p.mask > 0) p.mask = Math.max(0, p.mask - STEP);
      if (p.glareWait > 0) p.glareWait -= STEP; if (p.safe > 0) p.safe -= STEP;
      if (p.away) { p.moving = false; p.path = []; p.dir = null; return; }
      if (p.caged >= 0) { p.moving = false; p.dir = null; return; }
      const has = walk(p);
      if (has) { S.lens.x = p.x; S.lens.y = p.y; }
      p.hidden = tile(p.x, p.y) === 'b' && !has;
      if (p.moving && p.run) { p.mask = 0; if ((p.step += STEP) > 0.45) { p.step = 0; say('pas', p.x, p.y, p.seat); noise(p.x, p.y, tune.run_noise); } }
      for (const k of S.keys) if (!k.got && dist(p.x, p.y, k.x, k.y) < 0.6) { k.got = true; p.stats.caches++; say('cle', k.x, k.y, p.seat); }
      for (const k of S.loot) if (!k.got && dist(p.x, p.y, k.x, k.y) < 0.6) { k.got = true; p.stats.caches++; say('caisse', k.x, k.y, p.seat); }
      if (S.lens.st === 2 && !p.mask && !(S.lens.ban === p.seat && S.lens.banT > 0) && dist(p.x, p.y, S.lens.x, S.lens.y) < 0.6) { S.lens.st = 1; S.lens.by = p.seat; p.run = false; say('porte', p.x, p.y, p.seat); }
      if (!p.hidden && !p.mask && !(p.safe > 0) && inBeam(p.x, p.y)) {
        p.glare += STEP; if (p.glare > tune.beam_time && p.glareWait <= 0) {
          p.glareWait = 4; p.glare = 0; p.spot = 1; say('phare', p.x, p.y, p.seat);
          S.guards.filter(g => g.kind !== 'vigie' && g.st !== 'dort' && g.st !== 'chasse' && dist(g.x, g.y, p.x, p.y) < 13).sort((a, b) => dist(a.x, a.y, p.x, p.y) - dist(b.x, b.y, p.x, p.y)).slice(0, 2).forEach(g => investigate(g, p.x, p.y));
        }
      } else p.glare = Math.max(0, p.glare - STEP);
    }
    function workStep() {
      const busy = THINGS.map(() => []);
      for (const p of S.players) {
        if (p.act < 0 || p.caged >= 0 || p.away) continue;
        const th = THINGS[p.act]; if (!useful(th)) { p.act = -1; continue; }
        if (p.path.length) continue;
        if (dist(p.x, p.y, th.x, th.y) > 1.75) { p.act = -1; continue; }
        p.a += turn(p.a, Math.atan2(th.y - p.y, th.x - p.x || 0.001)) * 0.2; busy[p.act].push(p);
      }
      const solo = S.players.filter(p => !p.away).length < 2;
      for (const i of [0, 1]) S.wheels[i] = busy[2 + i].length ? Math.max(S.wheels[i], solo ? tune.wheel_solo : 0.1) : Math.max(0, S.wheels[i] - STEP);
      if (!S.open[2]) {
        if (S.wheels[0] > 0 && S.wheels[1] > 0) { S.turned += STEP / tune.wheel_time; if (S.turned >= 1) { S.turned = 1; S.open[2] = 1; say('herse', 9, 11.5); [...busy[2], ...busy[3]].forEach(p => p.stats.serrures++); } }
        else S.turned = Math.max(0, S.turned - STEP * 0.4);
      }
      THINGS.forEach((th, n) => {
        const b = busy[n]; if (th.k === 'roue') return;
        if (!b.length) { if (th.k !== 'portail' && th.k !== 'serrure') S.work[n] = Math.max(0, S.work[n] - STEP * 0.5); return; }
        const quick = b.some(p => p.role === 'meche'), time = { portail: tune.pick_time, serrure: tune.pick_time, porte: tune.door_time, lentille: tune.lens_time, cage: tune.free_time }[th.k];
        S.work[n] += STEP / time * (quick && th.k !== 'porte' && th.k !== 'lentille' ? tune.pick_skill : 1);
        if (S.work[n] < 1) return; S.work[n] = 0;
        const p = b[0]; for (const q of b) q.act = -1;
        if (th.k === 'portail') { S.open[0] = 1; S.zone = Math.max(S.zone, 1); p.stats.serrures++; say('ouvre', th.x, th.y, p.seat); }
        if (th.k === 'serrure') { S.open[n - 1] = 1; p.stats.serrures++; say('ouvre', th.x, th.y, p.seat); }
        if (th.k === 'porte') { S.open[1] = 1; S.zone = 2; p.stats.serrures++; say('ouvre', th.x, th.y, p.seat); }
        if (th.k === 'cage') { for (const q of S.players) if (q.caged === n - 7) { q.caged = -1; const s = around(th).find(([x, y]) => !wall(x, y) && dist(x, y, p.x, p.y) > 0.3) || [p.x, p.y]; [q.x, q.y] = s; q.safe = tune.free_grace; p.stats.sauves++; } say('libre', th.x, th.y, p.seat); }
        if (th.k === 'lentille') {
          Object.assign(S.lens, { st: 1, by: p.seat }); p.run = false; p.mask = 0; say('noir', p.x, p.y, p.seat);
          PLAN.guards.forEach((g, i) => { if (g.alert && (g.min || 1) <= count) S.guards.push(newGuard(g, i)); });
        }
      });
    }
    const aboard = p => tile(p.x, p.y) === 'B';
    function boatStep() {
      if (S.lens.st !== 1 || !aboard(S.players[S.lens.by])) return;
      const free = S.players.filter(p => !p.away && p.caged < 0); if (!free.every(aboard)) return;
      S.lens.st = 3; finish('gagne', '');
    }
    function setAway(seat, away) {
      const p = S.players[seat]; if (!p) return; p.away = away; p.path = []; p.act = -1;
      if (away && S.lens.by === seat) Object.assign(S.lens, { by: -1, st: 2, x: p.x, y: p.y, ban: -1, banT: 0 });
      if (away && S.phase === 'play' && !S.wait) allCaught();
    }

    // ---- L'état envoyé à tous ------------------------------------------------------------------
    const r2 = v => Math.round(v * 100) / 100, STATES = ['ronde', 'va', 'cherche', 'chasse', 'dort'], PH = ['play', 'gagne', 'perdu'];
    function pack() {
      const L = S.lens;
      const s = {
        n: S.tick, t: r2(S.t), h: PH.indexOf(S.phase), y: S.why, w: r2(S.wait), z: S.zone, c: S.chances, o: S.open.join(''), v: S.work.map(r2), r: r2(S.turned), wh: S.wheels.map(v => v > 0 ? 1 : 0),
        k: S.keys.map(k => [k.x, k.y, k.got ? 1 : 0]), x: S.loot.map(k => k.got ? 1 : 0).join(''), l: S.lamps.map(v => v > 0 ? 1 : 0).join(''),
        q: [L.st, L.by, r2(L.x), r2(L.y)],
        p: S.players.map(p => [r2(p.x), r2(p.y), r2(p.a), (p.moving ? 1 : 0) | (p.run ? 2 : 0) | (p.hidden ? 4 : 0) | (p.away ? 8 : 0) | (p.mask > 0 ? 16 : 0), p.caged, p.path.length ? -1 : p.act, Math.ceil(p.cool), r2(p.spot), Math.ceil(p.mask), p.got || 0, p.got ? r2(S.t - p.gotT) : 0]),
        g: S.guards.map(g => [g.n, r2(g.x), r2(g.y), r2(g.a), STATES.indexOf(g.st), r2(Math.min(1, g.sus))]),
        e: S.events.map(e => [e.i, e.k, r2(e.x), r2(e.y), e.s]),
      };
      if (S.phase !== 'play') s.f = { kept: !S.lostOne, all: S.players.every(p => p.away || p.caged < 0), loot: S.loot.filter(k => k.got).length, stats: S.players.map(p => p.stats) };
      return s;
    }
    return { S, step, walk, order, setAway, pack, route, wall, blind, sees, inBeam, reach };
  }
  const STATES = ['ronde', 'va', 'cherche', 'chasse', 'dort'], PH = ['play', 'gagne', 'perdu'];
  function unpack(s) {
    return {
      n: s.n, t: s.t, phase: PH[s.h], why: s.y, wait: s.w, zone: s.z, chances: s.c, open: [...s.o].map(Number), work: s.v, turned: s.r, wheels: s.wh,
      keys: s.k.map(([x, y, g]) => ({ x, y, got: !!g })), loot: LOOT.map(([x, y], i) => ({ x: x + 0.5, y: y + 0.5, got: s.x[i] === '1' })), lamps: [...s.l].map(v => v === '1'),
      lens: { st: s.q[0], by: s.q[1], x: s.q[2], y: s.q[3] },
      players: s.p.map((p, i) => ({ seat: i, x: p[0], y: p[1], a: p[2], moving: !!(p[3] & 1), run: !!(p[3] & 2), hidden: !!(p[3] & 4), away: !!(p[3] & 8), masked: !!(p[3] & 16), caged: p[4], act: p[5], cool: p[6], spot: p[7], mask: p[8], got: p[9] || 0, age: p[10] || 0 })),
      guards: s.g.map(g => ({ n: g[0], kind: PLAN.guards[g[0]].kind, x: g[1], y: g[2], a: g[3], st: STATES[g[4]], sus: g[5] })),
      events: s.e.map(e => ({ i: e[0], k: e[1], x: e[2], y: e[3], s: e[4] })), end: s.f || null,
    };
  }
  root.SIM = { W, H, STEP, ROLES, KINDS, THINGS, LAMPS, LOOT, create, unpack, sheltered, beamAt, tile, turn, dist, rad };
})(typeof window === 'undefined' ? globalThis : window);
