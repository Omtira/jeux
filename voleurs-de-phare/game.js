// PROTOTYPE - NOT FOR PRODUCTION
// Question: Avancer ensemble d'ombre en ombre sous le faisceau du phare donne-t-il envie de préparer un plan à plusieurs ?
// Date: 2026-12-25
'use strict';
// L'affichage, les commandes et la boucle. Les règles sont dans sim.js, le salon dans room.js.

// ---- Built to be checked ----------------------------------------------------------------
const params = new URLSearchParams(location.search);
const tune = new Proxy({}, { get: (_, k) => CONFIG[k].value });
const MANUAL = params.get('manual') === '1', STEP = 1 / 60, T = window.T_, { C, HERO } = ART, U = ART.T;
let W = 1280, H = 720, tall = false;
const TITLE_FONT = "'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif", FONT = "'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
const clock = window.GAME_CLOCK || { now: () => performance.now() / 1000 };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const events = [], JOURNAL = params.get('journal') === '1' ? new Map() : null; // journal : les états vus, pour comparer deux téléphones

// ---- Screen ---------------------------------------------------------------------------
const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
const nameBox = document.getElementById('name'), codeBox = document.getElementById('code');
const deep = document.getElementById('world'), has3d = WORLD.start(deep, readLevel()); // la 3D est dessous, les textes et boutons dessus
const cam = { x: 9, y: 58, free: false };
function readLevel() { const first = matchMedia('(pointer: coarse)').matches ? 1 : 0; try { const v = JSON.parse(localStorage.getItem('voleurs-de-phare') || '{}').level; return v === undefined ? first : Math.max(0, Math.min(2, v | 0)); } catch (e) { return first; } } // un téléphone commence en « moyenne »
let scale = 1, seenW = 0;
function fit() {
  if ((document.activeElement === nameBox || document.activeElement === codeBox) && seenW === innerWidth) return; // le clavier du téléphone est ouvert
  seenW = innerWidth; tall = innerWidth < innerHeight * 0.85; W = tall ? 720 : 1280; H = tall ? Math.round(Math.max(1080, Math.min(1600, 720 * innerHeight / innerWidth))) : 720;
  scale = Math.min(innerWidth / W, innerHeight / H); const r = scale * Math.min(2, devicePixelRatio || 1); // au-delà de 2, le téléphone peine pour une netteté invisible
  canvas.width = Math.round(W * r); canvas.height = Math.round(H * r);
  canvas.style.width = Math.round(W * scale) + 'px'; canvas.style.height = Math.round(H * scale) + 'px'; canvas.style.marginTop = Math.max(0, Math.floor((innerHeight - H * scale) / 2)) + 'px';
  ctx.setTransform(r, 0, 0, r, 0, 0); placed.clear();
  for (const k of ['width', 'height', 'marginTop']) deep.style[k] = canvas.style[k]; WORLD.size(Math.round(W * scale), Math.round(H * scale)); WORLD.aim(cam, W, H, tune);
}
const placed = new Map();
function place(el, x, y, w, h) { // pose un vrai champ de saisie sur le dessin
  const key = [x, y, w, h].join(); if (placed.get(el) === key) return; placed.set(el, key); const b = canvas.getBoundingClientRect();
  Object.assign(el.style, { left: b.left + x * scale + 'px', top: b.top + y * scale + 'px', width: w * scale + 'px', height: h * scale + 'px' });
}
addEventListener('resize', fit); if (window.visualViewport) visualViewport.addEventListener('resize', fit); // la barre d'adresse du téléphone va et vient
 for (const el of [nameBox, codeBox]) el.addEventListener('blur', () => setTimeout(fit, 60));
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
function text(s, x, y, size, c = C.cream, align = 'center', weight = 600, font = FONT) { ctx.fillStyle = c; ctx.font = `${weight} ${size}px ${font}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); }
function fitText(s, x, y, size, max, c, align, weight, font) { ctx.font = `${weight || 600} ${size}px ${font || FONT}`; const w = ctx.measureText(s).width; text(s, x, y, w > max ? size * max / w : size, c, align, weight, font); }
function lines(s, size, width, weight = 600) {
  ctx.font = `${weight} ${size}px ${FONT}`; const out = []; let line = '';
  for (const w of s.replace(/ ([?!:;»])/g, '\u00a0$1').split(' ')) { if (line && ctx.measureText(line + ' ' + w).width > width) { out.push(line); line = w; } else line = line ? line + ' ' + w : w; }
  out.push(line); return out;
}
function para(s, x, y, size, c, width, align = 'center', weight = 600) { const l = lines(s, size, width, weight); l.forEach((t, i) => text(t, x, y + (i - (l.length - 1) / 2) * size * 1.28, size, c, align, weight)); return l.length * size * 1.28; }
function slip(x, y, w, h, fill, edge, lw = 3, cutc = 12) { // un morceau de papier aux coins coupés
  ctx.beginPath(); ctx.moveTo(x + cutc, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + h - cutc); ctx.lineTo(x + w - cutc, y + h); ctx.lineTo(x, y + h); ctx.lineTo(x, y + cutc); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = lw; ctx.stroke(); }
}

// ---- Input : doigt, souris, clavier --------------------------------------------------------
const down = new Set(), hit = new Set(), pressed = code => hit.has(code);
let buttons = [], touch = null, padBox = null, touched = matchMedia('(pointer: coarse)').matches;
const pad = { id: null, x: 0, y: 0, kx: 0, ky: 0 }; // le joystick : direction, et place du bouton rond ; un doigt à part, pour marcher et agir en même temps
function padMove(x, y) { // toutes les directions ; presque droit compte comme droit, pour viser une porte
  const R = padBox.s * 0.32, dx = x - padBox.x - padBox.s / 2, dy = y - padBox.y - padBox.s / 2, d = Math.hypot(dx, dy), k = d > R ? R / d : 1; pad.kx = dx * k; pad.ky = dy * k;
  if (d < R * tune.stick_dead) { pad.x = pad.y = 0; return; } const q = Math.PI / 2, a = Math.atan2(dy, dx), near = Math.round(a / q) * q, b = Math.abs(a - near) < SIM.rad(tune.stick_snap) ? near : Math.round(a / (Math.PI / 24)) * Math.PI / 24; pad.x = Math.round(Math.cos(b) * 100) / 100 + 0; pad.y = Math.round(Math.sin(b) * 100) / 100 + 0;
}
function padOff() { pad.id = null; pad.x = pad.y = pad.kx = pad.ky = 0; }
const typing = () => document.activeElement === nameBox || document.activeElement === codeBox;
addEventListener('keydown', e => { startAudio(); if (typing()) { if (e.key === 'Enter') { const code = document.activeElement === codeBox; document.activeElement.blur(); if (code) joinTyped(); } return; } if (!e.repeat) { down.add(e.code); hit.add(e.code); } if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); });
addEventListener('keyup', e => down.delete(e.code)); addEventListener('blur', () => { down.clear(); padOff(); touch = null; });
const at = e => { const b = canvas.getBoundingClientRect(); return [(e.clientX - b.left) / scale, (e.clientY - b.top) / scale]; };
canvas.addEventListener('pointerdown', e => { startAudio(); if (typing()) document.activeElement.blur(); if (e.pointerType === 'touch') touched = true; const [x, y] = at(e);
  if (scene === 'play' && padBox && x > padBox.x - 14 && x < padBox.x + padBox.s + 14 && y > padBox.y - 14) { if (pad.id === null) { pad.id = e.pointerId; padMove(x, y); try { canvas.setPointerCapture(e.pointerId); } catch (_) {} } return; }
  if (touch) return; touch = { id: e.pointerId, x, y, x0: x, y0: y, drag: false, b: buttonAt(x, y) }; try { canvas.setPointerCapture(e.pointerId); } catch (_) {} });
canvas.addEventListener('pointermove', e => {
  if (pad.id === e.pointerId) { if (padBox) padMove(...at(e)); return; }
  if (!touch || touch.id !== e.pointerId) return; const [x, y] = at(e);
  if (!touch.drag && Math.hypot(x - touch.x0, y - touch.y0) > 26) touch.drag = true;
  if (touch.drag && !touch.b && scene === 'play') { const a = toWorld(touch.x, touch.y), b = toWorld(x, y); cam.free = true; cam.x = clamp(cam.x - b[0] + a[0], 2, SIM.W - 2); cam.y = clamp(cam.y - b[1] + a[1], 2, SIM.H - 2); WORLD.aim(cam, W, H, tune); }
  touch.x = x; touch.y = y;
});
canvas.addEventListener('pointerup', e => {
  startAudio(); if (pad.id === e.pointerId) { padOff(); return; } // l'iPhone n'autorise le son qu'au lever du doigt
  if (!touch || touch.id !== e.pointerId) return; const t = touch; touch = null; const [x, y] = at(e);
  if (t.b) { const b = buttonAt(x, y); if (b && b.id === t.b.id && b.fn) { sound('clic'); b.fn(); } return; } // lancé ici : le partage exige un vrai toucher
  if (!t.drag && scene === 'play') tapWorld(x, y);
});
canvas.addEventListener('pointercancel', e => { if (pad.id === e.pointerId) padOff(); else touch = null; });
canvas.addEventListener('touchstart', e => { if (scene === 'play') e.preventDefault(); }, { passive: false }); for (const k of ['gesturestart', 'dblclick']) document.addEventListener(k, e => e.preventDefault()); // ni loupe ni zoom sur iPhone
 canvas.addEventListener('contextmenu', e => e.preventDefault());
const buttonAt = (x, y) => { for (let i = buttons.length - 1; i >= 0; i--) { const b = buttons[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b; } return null; };
function zone(id, x, y, w, h, fn) { buttons.push({ id, x, y, w, h, fn }); return touch && touch.b && touch.b.id === id; }
function button(id, label, x, y, w, h, fn, kind = 'main') {
  const p = zone(id, x, y, w, h, fn), main = kind === 'main', off = !fn;
  slip(x, y + (p ? 3 : 0), w, h, off ? '#1a3247' : main ? C.amber : '#17395a', off ? '#33536b' : main ? C.hot : C.moon, 3);
  fitText(label, x + w / 2, y + h / 2 + (p ? 3 : 0), 32, w - 36, off ? '#9db6c4' : main ? C.ink : C.cream, 'center', 700);
}

// ---- Audio ------------------------------------------------------------------------------
let audio = null, muted = false;
function startAudio() {
  if (!audio) { try { const ac = window.GAME_AUDIO || new (window.AudioContext || window.webkitAudioContext)(), out = ac.createGain(); out.gain.value = muted ? 0 : tune.volume; out.connect(ac.destination); audio = { ac, out }; } catch (e) { return; } }
  if (audio.ac.state !== 'running') audio.ac.resume().catch(() => {}); // suspendu, ou interrompu par un appel
}
function setMuted(m) { muted = m; saved.muted = m; keep(); if (audio) audio.out.gain.value = m ? 0 : tune.volume; }
addEventListener('tune', () => { if (audio && !muted) audio.out.gain.value = tune.volume; });
function tone(f, dur, type = 'triangle', vol = 0.25, when = 0, to = f) {
  if (!audio || muted) return; const t = audio.ac.currentTime + when, o = audio.ac.createOscillator(), g = audio.ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g).connect(audio.out); o.start(t); o.stop(t + dur + 0.02);
}
const SOUND = {
  clic: () => tone(520, 0.06, 'triangle', 0.12), pas: () => tone(120, 0.05, 'sine', 0.2, 0, 70),
  siffle: () => { tone(900, 0.18, 'sine', 0.2, 0, 1500); tone(1500, 0.22, 'sine', 0.2, 0.2, 1000); }, alerte: () => { tone(330, 0.12, 'sawtooth', 0.16); tone(440, 0.2, 'sawtooth', 0.16, 0.12); },
  phare: () => { tone(660, 0.5, 'triangle', 0.2); tone(495, 0.6, 'triangle', 0.2, 0.18); }, pris: () => { tone(300, 0.25, 'square', 0.12, 0, 150); tone(150, 0.4, 'square', 0.12, 0.22, 70); },
  libre: () => [392, 523, 659].forEach((f, i) => tone(f, 0.2, 'triangle', 0.2, i * 0.09)), cle: () => [784, 1175].forEach((f, i) => tone(f, 0.18, 'triangle', 0.2, i * 0.08)), caisse: () => [523, 784].forEach((f, i) => tone(f, 0.16, 'triangle', 0.2, i * 0.08)),
  ouvre: () => { tone(180, 0.1, 'square', 0.12); tone(130, 0.35, 'triangle', 0.25, 0.1, 90); }, herse: () => [90, 110, 130].forEach((f, i) => tone(f, 0.3, 'sawtooth', 0.12, i * 0.16)), assomme: () => tone(160, 0.16, 'square', 0.2, 0, 60),
  lampe: () => tone(700, 0.2, 'sine', 0.15, 0, 200), masque: () => tone(400, 0.2, 'sine', 0.15, 0, 800), noir: () => { tone(440, 1.4, 'triangle', 0.25, 0, 55); [0.5, 0.9, 1.3].forEach(w => tone(587, 0.3, 'square', 0.08, w)); },
  signal: () => [880, 880].forEach((f, i) => tone(f, 0.09, 'sine', 0.2, i * 0.13)), passe: () => tone(500, 0.14, 'triangle', 0.2, 0, 700), chance: () => [330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.22, i * 0.2)),
  gagne: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.4, 'triangle', 0.22, i * 0.13)), perdu: () => [330, 294, 262, 196].forEach((f, i) => tone(f, 0.45, 'triangle', 0.2, i * 0.2)),
};
const sound = k => { if (SOUND[k]) SOUND[k](); };

// ---- Ce que le téléphone retient -------------------------------------------------------------
const SAVE = 'voleurs-de-phare', saved = { name: '', role: 'meche', games: 0, muted: false };
try { Object.assign(saved, JSON.parse(localStorage.getItem(SAVE) || '{}')); } catch (e) {} if (!SIM.ROLES.includes(saved.role)) saved.role = 'meche'; muted = !!saved.muted;
function keep() { try { localStorage.setItem(SAVE, JSON.stringify(saved)); } catch (e) {} }
nameBox.value = saved.name || ''; nameBox.addEventListener('input', () => { saved.name = nameBox.value; keep(); });
codeBox.addEventListener('input', () => { codeBox.value = NET.cleanCode(codeBox.value); });
let invited = NET.cleanCode(params.get('salon')); if (!NET.isCode(invited)) invited = '';

// ---- La partie vue d'ici ----------------------------------------------------------------------
let scene, state, G = null, me = 0, cast = [], online = false, view = null, buf = [], off = null, jit = 0, late = 0.14, held = false;
let les = null; // la mission guidée en cours
let aim = '', mark = null, runOn = false, lastEvent = 0, fx = [], tips = {}, tip = null, note = '', noteT = 0, endT = 0, prev = null, stride = {}, asked = false;
function reset() { state = { t: 0, score: 0, gained: '' }; }
function begin(players, seat, seed) { // seed null : la partie se calcule chez l'hôte
  les = null; online = !!ROOM.now; cast = players; me = seat; G = seed === null ? null : SIM.create({ seed, players, tune }); reset();
  view = G ? SIM.unpack(G.pack()) : null; buf = []; off = null; jit = 0; reel = null; late = tune.delay; lags = []; ghost = G ? null : SIM.create({ seed: 1, players, tune }); trail = []; slip2.x = slip2.y = 0; sentAt.clear(); pt = 0; aim = ''; mark = null; runOn = false; lastEvent = 0; fx = []; tips = {}; tip = null; endT = 0; prev = null; stride = {}; asked = false; held = false; note = '';
  cam.free = false; cam.x = 9; cam.y = 58; if (JOURNAL) JOURNAL.clear(); scene = 'play';
}
function soloStart() { const seed = Number(params.get('seed')) || CONFIG.seed + saved.games; saved.games++; keep(); begin([{ name: saved.name || T.roles[saved.role].name, role: saved.role }], 0, seed); }
function guideStart() { // la mission guidée : les vraies règles, un garde, un ami en cage
  const who = LESSON.CAST.map((c, i) => ({ role: c.role, name: (!i && saved.name) || T.roles[c.role].name })); ROOM.shut(); begin(who, 0, 1); les = LESSON.create(who, tune); G = les.G; view = SIM.unpack(G.pack());
}
function guideStep() { const k = LESSON.step(les, tune); if (k) { sound('cle'); if (T.lesson[k + 'Done']) say(T.lesson[k + 'Done']); else note = ''; } if (les.end > 2.6) { les = null; G = null; view = null; reset(); scene = 'guided'; } }
const lesson = () => les && LESSON.STEPS[les.i];
function journal(s) { if (JOURNAL) { JOURNAL.set(s.n, JSON.stringify(s)); if (JOURNAL.size > 4000) JOURNAL.delete(JOURNAL.keys().next().value); } }
function arrive(s) { // un état de l'hôte ; un état plus vieux que le dernier ne sert plus
  const last = buf[buf.length - 1]; if (last && s.n < last.n) return; journal(s);
  const now = clock.now(), sample = s.t - now; lags.push(sample); if (lags.length > 30) lags.shift(); const best = Math.max(...lags);
  if (off === null || best > off) off = best; else off += (best - off) * 0.15; // l'hôte a calé un instant : on se recale sur lui en une ou deux secondes
  jit = Math.max(jit * 0.99, off - sample); if (last && s.n === last.n) { buf[buf.length - 1] = SIM.unpack(s); return; }
  buf.push(SIM.unpack(s)); if (buf.length > 20) buf.shift(); settle(buf[buf.length - 1].players[me]);
}
// Un ami marche tout de suite sur son écran, avec les mêmes règles de marche ; l'hôte garde le dernier mot.
let ghost = null, trail = [], pt = 0, oid = 0, lags = []; let reel = null; const slip2 = { x: 0, y: 0 }; // reel : l'heure de l'hôte affichée ici, qui avance d'un pas régulier
// slip2 : l'écart corrigé qui reste à effacer à l'écran
const sentAt = new Map(), WALKS = ['dir', 'go', 'act', 'stop', 'run'];
const jailed = v => v.players[me].caged >= 0 || v.players[me].away || v.phase !== 'play' || v.wait > 0;
function shift(dx, dy) { const p = ghost.S.players[me]; p.x += dx; p.y += dy; for (const q of trail) { q.x += dx; q.y += dy; } }
function settle(q) { // compare la place donnée par l'hôte à la nôtre au même moment, et corrige l'écart en douceur
  if (!ghost || !q) return; const p = ghost.S.players[me]; if (!trail.length || !sentAt.has(q.got)) { if (!p.dir && !p.path.length) { p.x = q.x; p.y = q.y; p.a = q.a; trail = []; } return; }
  const t = sentAt.get(q.got) + q.age; let i = trail.length - 1; while (i > 0 && trail[i].t > t) i--; const dx = q.x - trail[i].x, dy = q.y - trail[i].y, d = Math.hypot(dx, dy);
  if (d > tune.fix_snap) { shift(dx, dy); slip2.x = slip2.y = 0; } else if (d > 0.03) { const x = dx * tune.fix_soft, y = dy * tune.fix_soft; shift(x, y); slip2.x -= x; slip2.y -= y; }
}
function learn(v) { // ce que l'hôte sait du décor et des autres
  const S = ghost.S; S.wait = 0; S.phase = v.phase; S.open = v.open.slice(); v.keys.forEach((k, i) => { S.keys[i].got = k.got; }); S.lens.st = v.lens.st; S.lens.by = v.lens.by;
  v.players.forEach((q, i) => { const p = S.players[i]; p.caged = q.caged; p.away = q.away; if (i !== me) { p.x = q.x; p.y = q.y; p.act = q.act; } });
}
function predict() {
  const v = buf[buf.length - 1]; if (!ghost || !v || !view) return; pt += SIM.STEP; const q = v.players[me], p = ghost.S.players[me]; learn(v); let own = q;
  if (jailed(v)) { p.x = q.x; p.y = q.y; p.a = q.a; p.dir = null; p.path = []; trail = []; slip2.x = slip2.y = 0; }
  else { slip2.x *= 1 - SIM.STEP * 6; slip2.y *= 1 - SIM.STEP * 6; ghost.walk(p); trail.push({ t: pt, x: p.x, y: p.y }); if (trail.length > 180) trail.shift(); own = { ...q, x: p.x + slip2.x, y: p.y + slip2.y, a: q.act >= 0 && !p.moving ? q.a : p.a, moving: p.moving, run: p.run }; }
  view = { ...view, players: view.players.map((o, i) => i === me ? own : o) };
}
function blend(dt) { // entre deux états reçus, un peu dans le passé : le mouvement reste fluide
  if (!buf.length) return; late += (clamp(Math.max(tune.delay, jit + 1 / tune.send_rate), 0.05, 0.6) - late) * Math.min(1, dt * 2);
  const goal = clock.now() + off - late; reel = reel === null || Math.abs(goal - reel - dt) > 0.4 ? goal : reel + dt + (goal - reel - dt) * 0.06; const t = reel; let i = buf.length - 1; while (i > 0 && buf[i].t > t) i--;
  const a = buf[i], b = buf[i + 1]; if (!b) { view = a; return; }
  view = between(a, b, clamp((t - a.t) / (b.t - a.t || 1)), a);
}
function between(a, b, k, base) { // la scène entre deux instants ; base : celle qui donne tout ce qui ne bouge pas
  const last = base === b, mix = (p, q) => Math.hypot(p.x - q.x, p.y - q.y) > (last ? 0.6 : 1.5) ? (last ? q : p) : { ...(last ? q : p), x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k), a: p.a + SIM.turn(p.a, q.a) * k };
  const pair = (l, m) => (last ? m : l).map(o => { const id = o.n === undefined ? 'seat' : 'n', p = l.find(h => h[id] === o[id]), q = m.find(h => h[id] === o[id]); return p && q ? mix(p, q) : o; });
  return { ...base, t: lerp(a.t, b.t, k), players: pair(a.players, b.players), guards: pair(a.guards, b.guards) };
}
function order(o) {
  if (G) { G.order(me, o); return; } if (!ROOM.now || !ROOM.now.up) return;
  o.i = ++oid; sentAt.set(oid, pt); if (sentAt.size > 80) sentAt.delete(sentAt.keys().next().value); ROOM.order(o);
  const v = buf[buf.length - 1]; if (ghost && v && !jailed(v) && WALKS.includes(o.k)) { learn(v); ghost.order(me, o); }
}
ROOM.ui = {
  go(s) { if (s === 'lobby') { G = null; view = null; reset(); } scene = s; }, scene: () => scene, match: () => G, begin, arrive, note: journal, held: () => held,
  fail(why) { G = null; view = null; reset(); state.note = why; scene = 'friends'; },
};
const useful = (v, th) => th.k === 'portail' ? !v.open[0] : th.k === 'porte' ? !v.open[1] && v.keys.every(k => k.got) : th.k === 'roue' ? !v.open[2] : th.k === 'serrure' ? !v.open[th.n - 1] : th.k === 'lentille' ? v.lens.st === 0 : v.players.some(p => p.caged === th.n - 7 && !p.away);
const mine = () => view && view.players[me];

function tapWorld(x, y) {
  const v = view, p = mine(); if (!p || v.phase !== 'play' || v.wait > 0) return; const [wx, wy] = toWorld(x, y);
  if (aim === 'signal') { aim = ''; order({ k: 'ping', x: wx, y: wy }); return; }
  if (aim === 'skill') { aim = ''; order({ k: 'skill', x: wx, y: wy }); return; }
  if (p.caged >= 0) return;
  let best = null, bd = 0.95; for (const th of SIM.THINGS) if (useful(v, th)) { const [ix, iy] = toScreen(th.x, th.y, ICON_H), d = Math.min(SIM.dist(wx, wy, th.x, th.y), Math.hypot(x - ix, y - iy) / U); if (d < bd) { bd = d; best = th; } }
  cam.free = false; tips.moved = true;
  if (best) { order({ k: 'act', n: best.n }); mark = { x: best.x, y: best.y, t: 0, act: true }; } else { order({ k: 'go', x: wx, y: wy }); mark = { x: wx, y: wy, t: 0 }; }
}
function useSkill() {
  const p = mine(); if (!p || p.caged >= 0 || p.cool > 0) return; const role = cast[me].role, w = T.roles[role];
  if (view.lens.st === 1 && view.lens.by === me) { order({ k: 'pass' }); return; }
  if (role === 'zephyr') { aim = aim === 'skill' ? '' : 'skill'; return; }
  if (role === 'bosco' && !backOf(p)) { say(w.none); return; }
  if (role === 'meche' && !SIM.LAMPS.some(([x, y], i) => !view.lamps[i] && SIM.dist(p.x, p.y, x + 0.5, y + 0.5) < 4.5)) { say(w.none); return; }
  order({ k: 'skill' });
}
const backOf = p => view.guards.find(g => g.kind !== 'chien' && g.st !== 'dort' && g.st !== 'chasse' && SIM.dist(p.x, p.y, g.x, g.y) < 1.35 && Math.abs(SIM.turn(g.a, Math.atan2(p.y - g.y, p.x - g.x))) > SIM.rad(75));
function toggleRun() { const p = mine(); if (!p) return; runOn = !runOn; order({ k: 'run', on: runOn }); if (runOn && !tips.run) { tips.run = true; say(T.tips.run); } }
function say(s) { note = s; noteT = 2.4; }
let keyT = 0;
function keys(dt) {
  const p = mine(); if (!p) return; let dx = (down.has('ArrowRight') || down.has('KeyD') ? 1 : 0) - (down.has('ArrowLeft') || down.has('KeyA') ? 1 : 0), dy = (down.has('ArrowDown') || down.has('KeyS') ? 1 : 0) - (down.has('ArrowUp') || down.has('KeyW') ? 1 : 0);
  if (pad.id !== null) { dx = pad.x; dy = pad.y; } const way = dx + ',' + dy;
  keyT -= dt; if (dx || dy) { if (keyT <= 0 || !keys.on || (way !== keys.on && keyT < 0.15)) { keyT = 0.2; order({ k: 'dir', x: dx, y: dy }); cam.free = false; mark = null; tips.moved = true; keys.on = way; } } else halt();
  if (pressed('KeyC')) toggleRun();
  if (pressed('Space')) { if (cast[me].role === 'zephyr' && !(view.lens.by === me) && p.cool <= 0) order({ k: 'skill', x: p.x + Math.cos(p.a) * 6, y: p.y + Math.sin(p.a) * 6 }); else useSkill(); }
  if (pressed('KeyE')) { const b = nearThing(p); if (b) order({ k: 'act', n: b.n }); }
}
function halt() { if (keys.on) { keys.on = ''; order({ k: 'dir', x: 0, y: 0 }); } } // flèches relâchées
function nearThing(p) { let b = null, bd = 3; if (p.caged < 0) for (const th of SIM.THINGS) if (useful(view, th)) { const d = SIM.dist(p.x, p.y, th.x, th.y); if (d < bd) { bd = d; b = th; } } return b; }

// ---- Une fois par pas : ce qui s'anime ---------------------------------------------------------
function watch(dt) {
  const v = view; if (!v) return;
  for (const e of v.events) if (e.i > lastEvent) { lastEvent = e.i; events.push({ step: Math.round(state.t * 60), name: e.k }); fx.push({ ...e, t: 0 }); const p = mine(); if (e.k !== 'pas' || SIM.dist(p.x, p.y, e.x, e.y) < 9) sound(e.k); if (e.k === 'noir') say(T.dark); if (les && e.s === 0 && e.k === 'pris') { say(T.lesson.caught); runOn = false; } if (les && e.s === 0 && e.k === 'phare') say(T.lesson.lit); if (e.k === 'gagne' || e.k === 'perdu') state.gained = e.k; }
  if (events.length > 400) events.splice(0, 200);
  fx = fx.filter(f => (f.t += dt) < (f.k === 'signal' ? 4 : 1.3)); if (mark && (mark.t += dt) > 0.7) mark = null; if (noteT > 0 && (noteT -= dt) <= 0) note = '';
  v.players.forEach((p, i) => { stride[i] = (stride[i] || 0) + (p.moving ? dt * (p.run ? 15 : 10) : 0); }); v.guards.forEach(g => { const q = prev && prev.get(g.n), m = q ? Math.hypot(g.x - q.x, g.y - q.y) : 0; const w = stride['g' + g.n] || { a: 0, on: 0 }; w.a += m * 5; w.on = m > 0.002 ? 0.15 : Math.max(0, w.on - dt); stride['g' + g.n] = w; });
  prev = new Map(v.guards.map(g => [g.n, { x: g.x, y: g.y }]));
  const p = mine(); if (!cam.free) { const k = Math.min(1, dt * 5); cam.x += (p.x - cam.x) * k; cam.y += (p.y + (padBox && tall ? 0.2 : -0.8) - cam.y) * k; } cam.x = tall ? clamp(cam.x, 6 - 0.4, SIM.W - 6 + 0.4) : SIM.W / 2;
  if (runOn && !p.run && v.lens.by === me) runOn = false; if (v.wait > 0 || p.caged >= 0) aim = '';
  coach(p, v); state.score = v.zone; if (v.phase !== 'play' && (endT += dt) > 1.6) { scene = 'results'; state.gained = v.phase; }
}
function coach(p, v) { // les conseils, un à la fois, au moment où ils servent
  if (les) return;
  if (tip && (tip.t += STEP) > 6) tip = null; const near = (k, d) => v.guards.some(g => g.kind === k && SIM.dist(p.x, p.y, g.x, g.y) < d);
  if (tip && tip.k === 'move' && tips.moved && tip.t > 1) tip = null; if (tip) return;
  const give = (k, on) => { if (!tip && on && !tips['_' + k]) { tips['_' + k] = true; tip = { k, t: 0 }; } };
  give('move', !tips.moved); give('gate', v.zone === 0 && p.y < 47); give('cone', near('douanier', 9)); give('bush', SIM.dist(p.x, p.y, 5.5, 55.5) < 5 && near('douanier', 14)); give('beam', v.zone === 1 && v.lens.st === 0); give('watch', near('vigie', 9)); give('dog', near('chien', 6)); give('carry', v.lens.by === me && cast.length > 1);
}

// ---- Dessiner le monde : la 3D dessous, les repères dessus -----------------------------------------
const ICON_H = 1.75; // hauteur des icônes à toucher, en cases
const toWorld = (x, y) => WORLD.toWorld(x, y), toScreen = (x, y, h) => WORLD.toScreen(x, y, h);
function blindAt(v, x, y) { const c = SIM.tile(x, y); if (c === 'G') return !v.open[0]; if (c === 'D') return !v.open[1]; if (c === 'S') return !v.open[x < 9 ? 3 : 4]; return c === '#' || c === 'T' || c === 'c'; }
const FX = { pas: ['run_noise', '#b9d3dc', 0.05], siffle: ['whistle', '#b69cff', 0.12], phare: [2.4, '#ff5a48', 0.14], alerte: [2.4, '#ff5a48', 0.14], assomme: [1.2, '#ff9d4a', 0.16], libre: [1.6, '#7fe3a0', 0.12], ouvre: [1.6, '#7fe3a0', 0.12], herse: [1.6, '#7fe3a0', 0.12], lampe: [1.4, '#ffc35a', 0.1], masque: [1.4, '#ffc35a', 0.1] };
const paintOf = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
function loadBar(x, y, size) { // le chargement, avec sa barre dès qu'on sait le mesurer
  const v = WORLD.progress, w = Math.min(420, W - 120); text(T.loading + (v === null ? '' : ' ' + Math.floor(v * 100) + ' %'), x, y, size, C.cream); if (v === null) return; ctx.fillStyle = '#1d3f63'; ctx.fillRect(x - w / 2 - 3, y + size * 0.7, w + 6, 16); ctx.fillStyle = C.amber; ctx.fillRect(x - w / 2, y + size * 0.7 + 3, w * v, 10);
}
function waiting() { // l'île se charge encore
  if (!has3d || WORLD.ready) return false; if (WORLD.failed) text(T.loadFailed, W / 2, H - 34, 28, C.amber); else loadBar(H > W ? W / 2 : W * 0.72, H - 96, 28); return true;
}
function drawWorld() {
  const v = view, p = mine(), rings = []; ctx.clearRect(0, 0, W, H); if (!has3d) { ctx.fillStyle = C.deep; ctx.fillRect(0, 0, W, H); para(T.no3d, W / 2, H / 2, 32, C.cream, W - 120); return; }
  for (const f of fx) { if (FX[f.k]) { const [r, col, w] = FX[f.k], k = f.t / 1.3; rings.push([f.x, f.y, (typeof r === 'string' ? tune[r] : r) * Math.min(1, k * 1.8), paintOf(col), Math.max(0, 1 - k), w]); } if (f.k === 'signal') rings.push([f.x, f.y, 0.55, paintOf(HERO[cast[f.s] ? cast[f.s].role : 'meche']), 1, 0.1]); }
  const step = lesson(); if (step && step.thing === undefined) rings.push([...step.at, 0.75 + (calm ? 0 : Math.sin(state.t * 4) * 0.1), paintOf(C.amber), 1, 0.14]);
  WORLD.aim(cam, W, H, tune); WORLD.render({ v, cast, me, t: state.t, calm, tune, stride, mark, aimSkill: aim === 'skill' ? [p.x, p.y, tune.whistle_far] : null, fx: rings, blind: blindAt, at: cam });
  for (const g of v.guards) guardMark(g); overWorld(v);
}
function guardMark(g) { // ce qu'il pense, au-dessus de sa tête
  const [x, y] = toScreen(g.x, g.y, g.st === 'dort' ? 0.6 : g.kind === 'vigie' ? 2.3 : g.kind === 'chien' ? 1.1 : 1.75); if (x < -50 || x > W + 50 || y < -50 || y > H + 50) return;
  if (g.st === 'dort') { text('z', x + 4, y - 4, 26, C.soft, 'center', 700); text('z', x + 20, y - 20, 32, C.soft, 'center', 700); return; }
  if (g.st === 'chasse') { ART.cut(ctx, `M${x - 7},${y - 28} l14,0 l-3,20 l-8,0Z M${x - 5},${y - 3} l10,0 l0,9 l-10,0Z`, C.red, C.cream, 5); return; }
  if (g.sus > 0.05) { ctx.fillStyle = C.ink; ctx.fillRect(x - 24, y - 12, 48, 12); ctx.fillStyle = g.sus > 0.6 ? C.red : C.amber; ctx.fillRect(x - 21, y - 9, 42 * g.sus, 6); return; }
  if (g.st === 'va' || g.st === 'cherche') text('?', x, y - 8, 38, C.amber, 'center', 800);
}
const ICON = { portail: 'serrure', porte: 'cle', serrure: 'serrure', roue: 'roue', lentille: 'lentille', cage: 'cage' };
function overWorld(v) {
  const p = mine(), pulse = calm ? 1 : 1 + Math.sin(state.t * 4) * 0.05;
  for (const th of SIM.THINGS) if (useful(v, th)) { // l'icône à toucher, et l'avancement
    if (th.k === 'cage' && p.caged === th.n - 7) continue; const d = SIM.dist(p.x, p.y, th.x, th.y); if (d > (th.k === 'cage' ? 30 : 7)) continue;
    const [x, y] = toScreen(th.x, th.y, ICON_H), w = th.k === 'roue' ? v.turned : v.work[th.n]; ctx.save(); ctx.translate(x, y); ctx.scale(pulse, pulse); slipAt(-34, -34, 68, 68, 'rgba(13,32,56,.92)', C.amber); ART.prop(ctx, ICON[th.k], 0, 0, th.k === 'lentille' ? 1 : 1.15); ctx.restore();
    if (w > 0) { ctx.fillStyle = C.ink; ctx.fillRect(x - 46, y + 40, 92, 16); ctx.fillStyle = C.good; ctx.fillRect(x - 43, y + 43, 86 * Math.min(1, w), 10); }
  }
  v.players.forEach((q, i) => { if (i === me) return; const [x, y] = toScreen(q.x, q.y + 0.5), n = cast[i].name; ctx.font = `700 25px ${FONT}`; const w = ctx.measureText(n).width + 18; ctx.fillStyle = 'rgba(7,19,38,.8)'; ctx.fillRect(x - w / 2, y + 4, w, 32); text(n, x, y + 21, 25, HERO[cast[i].role], 'center', 700); });
  if (cast[me].role === 'bosco' && p.caged < 0 && p.cool <= 0) { const g = backOf(p); if (g) { const [x, y] = toScreen(g.x, g.y, 2.2); ART.prop(ctx, 'bosco', x, y, 1.2 * pulse); } }
  for (const f of fx) {
    const [x, y] = toScreen(f.x, f.y, 0); if (f.k === 'siffle') ART.prop(ctx, 'zephyr', x, y - 20, 1); if (f.k === 'cle' || f.k === 'caisse') ART.prop(ctx, f.k, x, y - 70 - f.t * 40, 1.2);
    if (f.k === 'signal') { const h = Math.abs(Math.sin(f.t * 4)) * 14, col = HERO[cast[f.s] ? cast[f.s].role : 'meche']; ART.cut(ctx, `M${x},${y - 6 - h} l-20,-30 l12,0 l0,-26 l16,0 l0,26 l12,0Z`, col, C.ink, 5); }
  }
}
function slipAt(x, y, w, h, f, e) { slip(x, y, w, h, f, e, 3, 10); }

// ---- L'habillage de la partie ----------------------------------------------------------------
const mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
function goal(v) { // la phrase d'objectif, et l'endroit qu'une flèche montre
  if (les) { const s = lesson(); return s ? [T.lesson[s.k][0], ...s.at] : [T.guideEnd]; }
  const L = v.lens, g = T.goal; if (L.st === 1) { if (L.by === me) { const free = v.players.some((p, i) => i !== me && !p.away && p.caged < 0 && SIM.tile(p.x, p.y) !== 'B'); return [SIM.tile(v.players[me].x, v.players[me].y) === 'B' && free ? g.wait : g.bring, 9, 62]; } return [SIM.tile(v.players[L.by].x, v.players[L.by].y) === 'B' ? g.board : g.guard(cast[L.by].name), v.players[L.by].x, v.players[L.by].y]; }
  if (L.st === 2) return [g.pick, L.x, L.y]; if (v.zone === 0) return [g.gate, 9, 41.5]; const n = v.keys.filter(k => k.got).length;
  if (v.zone === 1) return n < 2 ? [g.keys(n)] : [g.door, 9, 18.5]; if (!v.open[2]) return [cast.filter((c, i) => !v.players[i].away).length < 2 ? g.wheelsSolo : g.wheels, v.players[me].x < 9 ? 1.5 : 16.5, 13.5]; return [g.lens, 9, 6];
}
let msgH = 0; // hauteur du conseil affiché : les flèches restent au-dessus
function edgeArrow(wx, wy, col, draw) { // montre ce qui est hors de l'écran
  const [x, y] = toScreen(wx, wy), l = 56, t = tall ? 250 : 190, r = W - 56, b = H - (msgH ? (padBox && tall ? 420 : tall ? 290 : 230) + msgH : padBox && tall ? 410 : tall ? 270 : 70); if (x > 10 && x < W - 10 && y > t - 40 && y < b + 30) return;
  const cx = W / 2, cy = (t + b) / 2, dx = x - cx, dy = y - cy, k = Math.min(Math.abs((dx > 0 ? r - cx : cx - l) / (dx || 0.01)), Math.abs((dy > 0 ? b - cy : cy - t) / (dy || 0.01))), px = cx + dx * k, py = cy + dy * k, a = Math.atan2(dy, dx);
  ctx.save(); ctx.translate(px, py); ctx.rotate(a); ART.cut(ctx, 'M58,0 L30,-20 L30,20Z', col, C.ink, 4); ctx.restore(); slip(px - 30, py - 30, 60, 60, C.ink, col, 3, 8); draw(px, py);
}
function hud() {
  const v = view, p = mine(), role = cast[me].role, w = T.roles[role], big = tall ? 172 : 128, small = tall ? 140 : 104, carrying = v.lens.st === 1 && v.lens.by === me;
  slip(12, 12, W - 24, 92, 'rgba(10,25,46,.92)', '#2f5b78', 3); if (les) LESSON.STEPS.forEach((s, i) => { ctx.beginPath(); ctx.arc(34 + i * 19, 58, i === les.i ? 8 : 6, 0, Math.PI * 2); ctx.fillStyle = i < les.i ? C.good : i === les.i ? C.amber : '#33536b'; ctx.fill(); }); const lives = les ? 0 : cast.length < 2 ? tune.chances_solo : tune.chances, lg = Math.min(34, 102 / lives + 2); for (let i = 0; i < lives; i++) ART.prop(ctx, 'chance', 40 + i * lg, 58, lives > 3 ? 0.8 : 1.05, i >= v.chances);
  const [say1, gx, gy] = goal(v), cx = tall ? 336 : W / 2; para(p.caged >= 0 ? T.caged : say1, cx, 58, tall ? 28 : 30, p.caged >= 0 ? C.amber : C.cream, tall ? 330 : 700, 'center', 700);
  const left = tune.dawn - v.t, now = lesson(); if (!les) text(mmss(left), W - 160, 58, 32, left < 90 ? C.red : C.cream, 'center', 700); zone('menu', W - 104, 8, 100, 100, () => { scene = 'pause'; if (G) held = true; }); ART.prop(ctx, 'menu', W - 56, 58, 1.15);
  let x = 16; const y = 116; v.players.forEach((q, i) => { // l'équipe
    if (i === me) return; const ww = tall ? 222 : 230, col = HERO[cast[i].role]; slip(x, y, ww, 70, 'rgba(10,25,46,.86)', q.caged >= 0 ? C.amber : '#2f5b78', 3, 8); ctx.save(); ctx.beginPath(); ctx.rect(x, y, 60, 68); ctx.clip(); WORLD.figure(ctx, cast[i].role, x + 32, y + 66, 0.72, {}); ctx.restore();
    const st = q.away ? T.left : q.caged >= 0 ? T.inCage : v.lens.st === 1 && v.lens.by === i ? null : ''; fitText(cast[i].name, x + 66, st ? y + 22 : y + 35, 26, ww - (st === null ? 116 : 78), col, 'left', 700); if (st) text(st, x + 66, y + 50, 24, C.amber, 'left'); if (st === null) ART.prop(ctx, 'lentille', x + ww - 28, y + 35, 0.9); x += ww + 11;
  });
  if (gx !== undefined && p.caged < 0) edgeArrow(gx, gy, C.amber, (a, b) => ART.prop(ctx, les ? (now && now.k === 'gate' ? 'serrure' : now && now.k === 'friend' ? 'cage' : 'bottes') : v.lens.st ? 'lentille' : 'serrure', a, b, les ? 0.7 : 0.95));
  v.players.forEach((q, i) => { if (i !== me && !q.away) edgeArrow(q.x, q.y, HERO[cast[i].role], (a, b) => { ctx.save(); ctx.beginPath(); ctx.rect(a - 28, b - 28, 56, 56); ctx.clip(); WORLD.figure(ctx, cast[i].role, a, b + 28, 0.66, {}); ctx.restore(); }); });
  const arrows = tall || touched, col = arrows && tall, bw = col ? 230 : big * 1.25, bh = col ? 156 : big, by = H - bh - (tall ? 30 : 16), sx = W - bw - 18, th = nearThing(p);
  padBox = arrows ? { x: tall ? 44 : 30, y: H - (tall ? 336 : 286), s: tall ? 306 : 270 } : null; if (padBox) stick(padBox, p.caged >= 0 || v.wait > 0);
  const sw = col ? 108 : small, sh = col ? 136 : small, sy = col ? by - sh - 14 : H - small - 16, rx = col ? sx : arrows ? sx - 2 * (sw + 14) : 18;
  if (th) round('act', col ? 362 : arrows ? rx - 134 : sx - 134, by, col ? 100 : 120, bh, ICON[th.k], T.thing[th.k], p.act === th.n || (now && now.thing === th.n), () => { order({ k: 'act', n: th.n }); mark = { x: th.x, y: th.y, t: 0, act: true }; });
  round('run', rx, sy, sw, sh, 'bottes', runOn ? T.run : T.walk, runOn, carrying ? null : toggleRun); round('signal', rx + sw + 14, sy, sw, sh, 'signal', T.signal, aim === 'signal', () => { aim = aim === 'signal' ? '' : 'signal'; });
  const can = p.caged < 0 && (carrying || p.cool <= 0); round('skill', sx, by, bw, bh, carrying ? 'passe' : role, carrying ? T.pass : w.button, aim === 'skill' || (now && now.k === 'lamp' && can) || (role === 'bosco' && can && !carrying && !!backOf(p)), can ? useSkill : null, !carrying && p.cool > 0 ? p.mask > 0 ? p.mask : p.cool : 0, p.mask > 0);
  const msg = v.wait > 0 ? '' : aim === 'signal' ? T.aimSignal : aim === 'skill' ? w.aim : note || (now ? T.lesson[now.k === 'walk' && !padBox ? 'walkKeys' : now.k][1] : tip ? T.tips[tip.k === 'move' && padBox ? 'stick' : tip.k] : ''); msgH = 0; if (msg) { const mw = tall ? W - 60 : 760, n = lines(msg, 29, mw - 50).length, mh = 34 + n * 38, my = (col ? padBox.y : by) - mh - 22; const mx = arrows && !tall ? 330 + mw / 2 : W / 2; msgH = mh; slip(mx - mw / 2, my, mw, mh, 'rgba(246,236,210,.96)', C.amber, 4); para(msg, mx, my + mh / 2, 29, C.ink, mw - 50, 'center', 700); }
  const room = ROOM.now; let stop = ''; if (online && room && room.role === 'guest') { if (room.hold === 2) stop = T.hostAway; else if (room.quiet > 2.5) stop = T.weak; else if (room.hold === 1) stop = T.hostPaused; }
  if (v.wait > 0 || stop) { ctx.fillStyle = 'rgba(5,14,28,.72)'; ctx.fillRect(0, 190, W, H - 190); if (stop) para(stop, W / 2, H * 0.45, 40, C.cream, W - 100, 'center', 700); else { para(T.allCaught, W / 2, H * 0.4, 50, C.amber, W - 80, 'center', 700); para(T.chancesLeft(v.chances), W / 2, H * 0.4 + 70, 36, C.cream, W - 80); para(T.regroup, W / 2, H * 0.4 + 120, 30, C.soft, W - 80); } }
}
function stick(b, off) { // le joystick : un socle, un bouton rond qui suit le doigt
  const x = b.x + b.s / 2, y = b.y + b.s / 2, on = pad.id !== null && !off, disc = (cx, cy, r, fill, edge, w) => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = edge; ctx.lineWidth = w; ctx.stroke(); };
  ctx.globalAlpha = off ? 0.35 : 1; disc(x, y, b.s * 0.47, 'rgba(17,46,74,.72)', C.moon, 4);
  for (let i = 0; i < 4; i++) { ctx.save(); ctx.translate(x, y); ctx.rotate(i * Math.PI / 2); ctx.beginPath(); ctx.moveTo(b.s * 0.43, 0); ctx.lineTo(b.s * 0.37, -11); ctx.lineTo(b.s * 0.37, 11); ctx.closePath(); ctx.fillStyle = C.soft; ctx.fill(); ctx.restore(); }
  disc(x + (off ? 0 : pad.kx), y + (off ? 0 : pad.ky), b.s * 0.2, on ? C.amber : '#24506d', on ? C.hot : C.cream, 5); ctx.globalAlpha = 1;
}
function round(id, x, y, w, h, icon, label, on, fn, cool = 0, active = false) {
  const p = zone(id, x, y, w, h, fn); slip(x, y + (p ? 3 : 0), w, h, on ? '#6b4a16' : 'rgba(17,46,74,.95)', !fn && !cool ? '#33536b' : on || active ? C.amber : C.moon, 4, 16); ctx.globalAlpha = fn ? 1 : 0.35; ART.prop(ctx, icon, x + w / 2 + (icon === 'bottes' ? 5 : 0), y + h * 0.39, h / 92); ctx.globalAlpha = 1; fitText(label, x + w / 2, y + h - 25, tall ? 27 : 24, w - 14, fn ? C.cream : C.soft, 'center', 700); if (cool) text(String(cool), x + w / 2, y + h * 0.39, h * 0.38, active ? C.amber : C.cream, 'center', 800);
}

// ---- Décor des menus -----------------------------------------------------------------------
function backdrop(low = false) { // l'île vue de la mer, en 3D ; un voile sombre sous les textes
  ctx.clearRect(0, 0, W, H); if (has3d) WORLD.menu(calm ? 0 : state.t, low, W, H, tune); else { ctx.fillStyle = C.deep; ctx.fillRect(0, 0, W, H); }
  if (low) { ctx.fillStyle = 'rgba(6,16,32,.62)'; ctx.fillRect(0, 0, W, H); return; }
  const g = tall ? ctx.createLinearGradient(0, 0, 0, H) : ctx.createLinearGradient(0, 0, W * 0.62, 0); if (tall) { g.addColorStop(0, 'rgba(6,16,32,.8)'); g.addColorStop(0.26, 'rgba(6,16,32,0)'); g.addColorStop(0.5, 'rgba(6,16,32,0)'); g.addColorStop(0.75, 'rgba(6,16,32,.7)'); } else { g.addColorStop(0, 'rgba(6,16,32,.8)'); g.addColorStop(1, 'rgba(6,16,32,0)'); } ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function head(title) { text(title, W / 2, tall ? 92 : 58, tall ? 56 : 46, C.cream, 'center', 700, TITLE_FONT); }
function roleCards(y, taken, chosen, pick) { // quatre cartes à toucher ; renvoie le bas
  const cw = tall ? 326 : 286, ch = tall ? 284 : 262, gap = 16, cols = tall ? 2 : 4, x0 = (W - cols * cw - (cols - 1) * gap) / 2;
  SIM.ROLES.forEach((r, i) => { const x = x0 + (i % cols) * (cw + gap), yy = y + Math.floor(i / cols) * (ch + gap), on = r === chosen, by = taken(r), shut = !!by && !on; zone('role-' + r, x, yy, cw, ch, shut ? null : () => pick(r)); slip(x, yy, cw, ch, on ? '#24506d' : 'rgba(13,32,56,.94)', on ? HERO[r] : '#2f5b78', on ? 6 : 3); ctx.globalAlpha = shut ? 0.45 : 1; WORLD.figure(ctx, r, x + 60, yy + 114, 0.95, {}); text(T.roles[r].name, x + 116, yy + 44, 34, HERO[r], 'left', 700, TITLE_FONT); text(T.roles[r].job, x + 116, yy + 80, 25, C.soft, 'left'); para(T.roles[r].what, x + cw / 2, yy + 180, 24, C.cream, cw - 30); ctx.globalAlpha = 1; const foot = by || (online || ROOM.now ? T.free : ''); if (foot) fitText(foot, x + cw / 2, yy + ch - 24, 26, cw - 24, on ? C.amber : by ? C.cream : C.good, 'center', 700); });
  return y + (tall ? 2 : 1) * (ch + gap);
}
function joinTyped() { state.note = ''; ROOM.shut(); state.busy = T.joining; ROOM.enter(codeBox.value || invited, saved.name); }
function openRoom() { state.note = ''; state.busy = T.opening; ROOM.open(saved.name, saved.role); }

// ---- Scenes -------------------------------------------------------------------------------
const scenes = {
  figures: { // chaque silhouette, côte à côte
    update(dt) { state.t += dt; },
    draw() { ctx.fillStyle = C.ground; ctx.fillRect(0, 0, W, H); const l = [...SIM.ROLES, 'masque', ...SIM.KINDS], cols = tall ? 3 : 4; l.forEach((k, i) => { const x = W / (cols * 2) * (1 + 2 * (i % cols)), y = (tall ? 330 : 280) + Math.floor(i / cols) * (tall ? 380 : 320); WORLD.figure(ctx, k === 'masque' ? 'perle' : k, x, y, 2.1, { mask: k === 'masque' }); text(k === 'masque' ? 'Perle déguisée' : T.roles[k] ? T.roles[k].name : T.guards[k], x, y + 44, 30); }); },
  },
  title: {
    update(dt) { state.t += dt; if (pressed('Enter')) scene = 'roles'; },
    draw() {
      backdrop(); if (tall) { text('Voleurs', 44, 120, 92, C.cream, 'left', 700, TITLE_FONT); text('de Phare', 44, 212, 92, C.amber, 'left', 700, TITLE_FONT); para(T.tag, 44, 330, 30, C.soft, 330, 'left'); }
      else { text(T.title, 70, 130, 84, C.cream, 'left', 700, TITLE_FONT); text(T.tag, 74, 200, 30, C.soft, 'left'); }
      const x = tall ? 60 : 74, w = tall ? 600 : 460; let y = tall ? Math.min(H * 0.57, H - 500) : 224; show(nameBox, x, y, w, 76); y += 96; button('friends', T.friends, x, y, w, 92, () => { state.note = ''; scene = 'friends'; }); y += 108; button('guide', T.guide, x, y, w, 80, guideStart, saved.guided ? 'side' : 'main'); y += 94; button('solo', T.solo, x, y, w, 80, () => { scene = 'roles'; }, 'side'); y += 96; button('how', T.how, x, y, tall ? 440 : 330, 74, () => { state.from = 'title'; scene = 'help'; }, 'side'); sound2(x + (tall ? 456 : 346), y, tall ? 144 : 114); waiting();
    },
  },
  help: {
    update(dt) { state.t += dt; if (pressed('Enter') || pressed('Escape')) scene = state.from || 'title'; },
    draw() { backdrop(true); head(T.how); const cols = tall ? 1 : 2, w = tall ? 640 : 590; T.help.forEach(([a, b], i) => { const h = tall ? 158 : 150, x = tall ? 40 : 36 + (i % 2) * 618, y = (tall ? 150 : 104) + Math.floor(i / cols) * (h + 14); slip(x, y, w, h, 'rgba(13,32,56,.95)', '#2f5b78'); text(a, x + 24, y + 32, 30, C.amber, 'left', 700, TITLE_FONT); para(b, x + 24, y + 98, 25, C.cream, w - 48, 'left'); }); if (!tall) para(T.keys, 960, 500, 24, C.soft, 520); button('ok', T.ready, W / 2 - 180, H - (tall ? 130 : 100), 360, 80, () => { scene = state.from || 'title'; }); },
  },
  roles: {
    update(dt) { state.t += dt; const i = SIM.ROLES.indexOf(saved.role); if (pressed('ArrowRight')) saved.role = SIM.ROLES[(i + 1) % 4]; if (pressed('ArrowLeft')) saved.role = SIM.ROLES[(i + 3) % 4]; if (pressed('Enter')) soloStart(); if (pressed('Escape')) scene = 'title'; },
    draw() { backdrop(true); head(T.solo); text(T.pick, W / 2, tall ? 160 : 112, 30, C.soft); const y = roleCards(tall ? 210 : 150, () => '', saved.role, r => { saved.role = r; keep(); }); button('go', T.start, W / 2 - 300, y + 24, 600, 96, soloStart); button('back', T.back, W / 2 - 150, y + 138, 300, 74, () => { scene = 'title'; }, 'side'); },
  },
  friends: {
    update(dt) { state.t += dt; if (invited && !state.tried) { state.tried = true; codeBox.value = invited; } if (state.note) state.busy = ''; if (pressed('Escape')) { ROOM.shut(); state.busy = ''; scene = 'title'; } },
    draw() {
      backdrop(true); head(T.friends); const x = W / 2 - 300, y = tall ? 200 : 116; const busy = !!state.busy; show(nameBox, x, y, 600, 76);
      if (invited) { button('join', `${T.join} ${codeBox.value || invited}`, x, y + 110, 600, 100, busy ? null : joinTyped); show(codeBox, x, y + 240, 600, 76); button('open', T.open, x, y + 346, 600, 84, busy ? null : openRoom, 'side'); }
      else { button('open', T.open, x, y + 110, 600, 100, busy ? null : openRoom); text(T.orCode, W / 2, y + 256, 28, C.soft); show(codeBox, x, y + 290, 280, 84); button('join', T.join, x + 300, y + 290, 300, 84, busy ? null : joinTyped, 'side'); }
      const say1 = state.note || state.busy; if (say1) para(say1, W / 2, y + 480, 30, state.note ? C.amber : C.cream, 600); if (invited && !busy) button('guide', T.guide, tall ? W / 2 - 150 : W / 2 + 170, H - (tall ? 236 : 96), 300, 74, guideStart, 'side'); button('back', T.back, W / 2 - 150, H - (tall ? 140 : 96), 300, 74, () => { ROOM.shut(); state.busy = ''; state.note = ''; scene = 'title'; }, 'side');
    },
  },
  guided: { // fin de la mission guidée
    update(dt) { state.t += dt; if (!saved.guided) { saved.guided = true; keep(); } if (pressed('Enter') || pressed('Escape')) scene = 'title'; },
    draw() { backdrop(true); head(T.guideEnd); const w = tall ? 620 : 760, x = W / 2 - 300, y = tall ? H * 0.5 : 360; slip(W / 2 - w / 2, tall ? 180 : 116, w, tall ? 300 : 200, 'rgba(13,32,56,.95)', '#2f5b78'); para(T.guideNext, W / 2, tall ? 330 : 216, 29, C.cream, w - 60); button('friends', T.friends, x, y, 600, 96, () => { scene = 'friends'; }); button('solo', T.solo, x, y + 112, 600, 80, () => { scene = 'roles'; }, 'side'); button('guide', T.guideAgain, x, y + 208, 380, 74, guideStart, 'side'); button('back', T.back, x + 396, y + 208, 204, 74, () => { scene = 'title'; }, 'side'); },
  },
  lobby: {
    update(dt) { state.t += dt; const r = ROOM.now; if (r && r.role === 'host' && pressed('Enter')) ROOM.start(); },
    draw() {
      const r = ROOM.now; if (!r) return; const host = r.role === 'host', you = host ? 0 : r.you, ps = r.members; backdrop(true);
      if (state.qr && host) { qrCode(W / 2 - 280, H / 2 - 320, 560); text(`${T.codeIs} ${r.code}`, W / 2, H / 2 + 300, 44, C.amber, 'center', 700); zone('qr-close', 0, 0, W, H, () => { state.qr = false; }); return; }
      const link = ROOM.link(), y = tall ? 34 : 14, qs = tall ? 210 : 120; if (host && link) { qrCode(40, y, qs); zone('qr', 40, y, qs, qs, () => { state.qr = true; }); } const tx = host && link ? 40 + qs + 26 : 40;
      text(T.room, tx, y + 30, 30, C.soft, 'left'); text(r.code, tx, y + (tall ? 88 : 80), tall ? 74 : 60, C.amber, 'left', 700, TITLE_FONT); if (host) button('share', state.told || (navigator.share && link ? T.send : link ? T.copy : T.copyCode), tall ? tx : 480, y + (tall ? 138 : 20), tall ? W - tx - 40 : 420, 72, () => ROOM.share(s => { state.told = s; }), 'side');
      text(T.pick, tall ? W / 2 : 1090, tall ? y + 256 : y + 56, 30, C.cream, 'center', 700); const by = k => { const i = ps.findIndex(p => p.role === k && !p.away); return i < 0 ? '' : i === you ? `${ps[i].name} (${T.you})` : ps[i].name; };
      const taken = k => by(k), y2 = roleCards(tall ? y + 292 : 150, taken, ps[you] ? ps[you].role : '', k => { ROOM.pickRole(k); saved.role = k; keep(); }); const n = ps.filter(p => !p.away).length;
      if (host) button('go', n < 2 ? T.needTwo : `${T.start} à ${n}`, W / 2 - 300, y2 + 16, 600, 96, n < 2 ? null : () => ROOM.start()); else para(r.playing ? T.running : T.hostStarts, W / 2, y2 + 56, 32, C.amber, 600); button('quit', T.quit, W / 2 - 150, y2 + 130, 300, 72, () => { ROOM.shut(); reset(); scene = 'title'; }, 'side');
    },
  },
  play: {
    update(dt) { if (G && !online && has3d && !WORLD.ready && !WORLD.failed && !MANUAL) return; if (pressed('KeyP') || pressed('Escape')) { scene = 'pause'; if (G) held = true; return; } state.t += dt; advance(dt); if (view && scene === 'play') { keys(dt); watch(dt); if (les) guideStep(); } },
    draw() { if (!view) { ctx.fillStyle = C.deep; ctx.fillRect(0, 0, W, H); text(T.joining, W / 2, H / 2, 34); return; } drawWorld(); hud(); if (has3d && !WORLD.ready) { ctx.fillStyle = 'rgba(5,14,28,.9)'; ctx.fillRect(0, 108, W, H); if (WORLD.failed) para(T.loadFailed, W / 2, H / 2, 34, C.cream, W - 100); else loadBar(W / 2, H / 2, 34); } },
  },
  pause: {
    update(dt) { if (!G) { state.t += dt; advance(dt); if (view) watch(dt); } if (scene === 'pause' && (pressed('KeyP') || pressed('Escape'))) unpause(); },
    draw() { if (!view) { scenes.play.draw(); return; } drawWorld(); buttons = []; ctx.fillStyle = 'rgba(5,14,28,.8)'; ctx.fillRect(0, 0, W, H); const x = W / 2 - 260, y = H / 2 - 270; text(T.paused, W / 2, y - 40, 64, C.cream, 'center', 700, TITLE_FONT); button('resume', T.resume, x, y + 20, 520, 96, unpause); button('how', T.how, x, y + 134, 520, 80, () => { state.from = 'pause'; scene = 'help'; }, 'side'); button('mute', muted ? T.soundOff : T.sound, x, y + 232, 520, 80, () => setMuted(!muted), 'side'); button('fine', T.fine[WORLD.level], x, y + 330, 520, 80, () => { WORLD.setLevel((WORLD.level + 1) % 3); saved.level = WORLD.level; keep(); }, 'side'); button('quit', T.quit, x, y + 428, 520, 80, leave, 'side'); const r = ROOM.now; const net = online && r && r.ms !== undefined; if (net) text(T.healthNet(r.ms, Math.round(jit * 1000)), W / 2, y + 538, 24, C.soft); text(T.health(Math.round(1000 / beatMs), Math.round(worstMs), WORLD.info), W / 2, y + (net ? 568 : 542), 24, C.soft); },
  },
  results: {
    update(dt) { state.t += dt; if (pressed('Enter')) replay(); if (!G) advance(dt); },
    draw() {
      const v = view; if (!v || !v.end) { backdrop(true); return; } const won = v.phase === 'gagne', e = v.end, r = ROOM.now, host = !online || (r && r.role === 'host'); backdrop(true);
      para(won ? T.won : v.why === 'aube' ? T.lostDawn : T.lostCage, W / 2, tall ? 120 : 56, tall ? 48 : 46, won ? C.amber : C.cream, W - 60, 'center', 700); let y = tall ? 190 : 96;
      const st = [won && e.all, won && e.kept, won && e.loot === 3]; if (won) { st.forEach((on, i) => { const x = W / 2 + (i - 1) * (tall ? 220 : 300); ART.prop(ctx, 'etoile', x, y + 40, 1.7, !on); para(i === 2 ? `${T.stars[2]} : ${e.loot}` : T.stars[i], x, y + 116, 25, on ? C.cream : C.soft, tall ? 205 : 280); }); y += 170; } else { para(T.lostHint[v.why] || '', W / 2, y + 40, 30, C.soft, W - 100); y += 100; }
      text(`${T.time} ${mmss(v.t)}`, W / 2, y + 14, 30, C.cream); y += 46; const cw = tall ? 640 : 590, ch = tall ? 136 : 112; cast.forEach((c, i) => { const x = tall ? 40 : 40 + (i % 2) * 610, yy = y + (tall ? i : Math.floor(i / 2)) * (ch + 12), s = e.stats[i]; slip(x, yy, cw, ch, 'rgba(13,32,56,.95)', HERO[c.role]); WORLD.figure(ctx, c.role, x + 62, yy + ch - 14, 1.02, {}); text(c.name + (i === me && online ? ` (${T.you})` : ''), x + 126, yy + 32, 31, HERO[c.role], 'left', 700); const did = Object.keys(T.did).filter(k => k !== 'rien' && s[k] > 0).map(k => T.did[k](s[k])); para(did.length ? did.slice(0, 5).join(', ') : T.did.rien, x + 126, yy + (tall ? 86 : 74), 24, C.cream, cw - 146, 'left'); });
      const by = H - (tall ? 220 : 180); if (host) { const n = online ? r.members.filter(m => m.again).length : 0; if (n) text(T.wants(n), W / 2, by - 26, 28, C.amber); button('again', T.again, W / 2 - 300, by, 600, 92, replay); if (online) button('room', T.backRoom, W / 2 - 300, by + 106, 390, 74, () => ROOM.toLobby(), 'side'); button('quit', T.quit, online ? W / 2 + 106 : W / 2 - 150, by + 106, online ? 194 : 300, 74, leave, 'side'); }
      else { button('again', asked ? T.againSent : T.againGuest, W / 2 - 300, by, 600, 92, asked ? null : replay); button('quit', T.quit, W / 2 - 150, by + 106, 300, 74, leave, 'side'); }
    },
  },
};
function advance(dt) { if (G) { G.step(); view = SIM.unpack(G.pack()); } else { blend(dt); predict(); } }
function unpause() { held = false; scene = 'play'; }
function replay() { if (!online) soloStart(); else if (ROOM.now && ROOM.now.role === 'host') ROOM.start(); else if (ROOM.now) { asked = true; ROOM.again(); } }
function leave() { ROOM.shut(); G = null; view = null; held = false; online = false; les = null; reset(); scene = 'title'; }
let qr = { url: '', q: null };
function qrCode(x, y, s) { const url = ROOM.link(); if (qr.url !== url) { const q = qrcode(0, 'M'); q.addData(url); q.make(); qr = { url, q }; } const n = qr.q.getModuleCount(), k = s / (n + 8); ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, s, s); ctx.fillStyle = '#000000'; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (qr.q.isDark(i, j)) ctx.fillRect(x + (j + 4) * k, y + (i + 4) * k, k + 0.4, k + 0.4); }
function sound2(x, y, w) { const p = zone('mute', x, y, w, 74, () => setMuted(!muted)); slip(x, y + (p ? 3 : 0), w, 74, '#17395a', C.moon); ART.prop(ctx, 'son', x + w / 2 - 3, y + 37, 1.2, muted); }
const wanted = new Set(); function show(el, x, y, w, h) { wanted.add(el); el.hidden = false; place(el, x, y, w, h); }

// ---- Loop: fixed step, frame time clamped ---------------------------------------------
function step() { if (pressed('KeyM')) { setMuted(!muted); hit.delete('KeyM'); } ROOM.beat(STEP); if (scene !== 'play') { padOff(); padBox = null; if (view) halt(); } scenes[scene].update(STEP); hit.clear(); }
let last, acc = 0;
function tick() { const now = clock.now(); let dt = Math.min(now - last, 0.25); if (Math.abs(dt - STEP) < 0.004) dt = STEP; acc += dt; last = now; // un écran à 60 images fait un pas par image, jamais zéro ou deux
  while (acc >= STEP) { before = { view, state, t: state.t, x: cam.x, y: cam.y }; step(); acc -= STEP; } smooth(acc / STEP); }
// Un écran à 90 ou 120 images par seconde, ou qui peine, ne tombe pas juste sur les pas du jeu : on dessine la place exacte entre deux pas.
let before = null, drawn = null;
function smooth(k) {
  const b = before, now = view, t = state.t, x = cam.x, y = cam.y; drawn = view; if (!b || b.state !== state || !b.view || !now || b.view === now) { drawFrame(); return; }
  view = drawn = between(b.view, now, k, now); state.t = lerp(b.t, t, k); if (!cam.free && Math.hypot(x - b.x, y - b.y) < 1) { cam.x = lerp(b.x, x, k); cam.y = lerp(b.y, y, k); }
  try { drawFrame(); } finally { view = now; state.t = t; cam.x = x; cam.y = y; }
}
function drawFrame() { buttons = []; wanted.clear(); scenes[scene].draw(); for (const el of [nameBox, codeBox]) if (!wanted.has(el) && !el.hidden) { el.blur(); el.hidden = true; } }
let shown = 0, beatMs = 17, worstMs = 17; // mesurés pendant le jeu seulement, pour le menu pause
function frame(now) { if (shown && now - shown < 9.5 && document.visibilityState === 'visible') { requestAnimationFrame(frame); return; } // écran à 120 : une image sur deux suffit et le téléphone chauffe moins
  if (document.visibilityState === 'visible') { tick(); if (shown) { const ms = now - shown; WORLD.pace(ms); if (scene === 'play' && WORLD.ready && state.t > 5) { beatMs += (ms - beatMs) * 0.01; worstMs = Math.max(ms, worstMs + (beatMs - worstMs) * 0.002); } } shown = now; } else shown = 0; requestAnimationFrame(frame); }
function timer() { if (document.visibilityState === 'visible' && clock.now() - last > 0.1) tick(); }

// ---- What a check can read and drive (?manual=1 stops the loop; players never see it) ----
window.game = {
  get scene() { return scene; }, get state() { return { ...state, zone: view ? view.zone : 0, chances: view ? view.chances : 0, x: view ? mine().x : 0, y: view ? mine().y : 0 }; },
  press(code) { hit.add(code); }, hold(code, on) { on ? down.add(code) : down.delete(code); }, get events() { return events; },
  get view() { return view; }, get drawn() { return drawn || view; }, get gpu() { return WORLD.info; }, get match() { return G; }, get me() { return me; }, get lesson() { return les; }, get buttons() { return buttons.map(b => ({ id: b.id, on: !!b.fn, x: (b.x + b.w / 2) * scale, y: (b.y + b.h / 2) * scale + canvas.offsetTop })); }, get journal() { return JOURNAL; },
  point(x, y) { const [a, b] = toScreen(x, y); return { x: a * scale + canvas.getBoundingClientRect().left, y: b * scale + canvas.getBoundingClientRect().top }; },
  step(n = 1, draw = true) { for (let i = 0; i < n; i++) step(); if (draw) drawFrame(); },
};
reset(); fit(); scene = params.get('scene') || (invited ? 'friends' : 'title'); if (scene === 'play') soloStart(); last = clock.now();
if (params.get('manual') === '1') drawFrame(); else { requestAnimationFrame(frame); setInterval(timer, 50); }
