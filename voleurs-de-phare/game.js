// PROTOTYPE - NOT FOR PRODUCTION
// Question: Avancer ensemble d'ombre en ombre sous le faisceau du phare donne-t-il envie de préparer un plan à plusieurs ?
// Date: 2026-12-25
'use strict';
// L'affichage, les commandes et la boucle. Les règles sont dans sim.js, le salon dans room.js.

// ---- Built to be checked ----------------------------------------------------------------
const params = new URLSearchParams(location.search);
const tune = new Proxy({}, { get: (_, k) => CONFIG[k].value });
const STEP = 1 / 60, T = window.T_, { C, HERO } = ART, U = ART.T;
let W = 1280, H = 720, tall = false;
const TITLE_FONT = "'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif", FONT = "'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
const clock = window.GAME_CLOCK || { now: () => performance.now() / 1000 };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const events = [], JOURNAL = params.get('journal') === '1' ? new Map() : null; // journal : les états vus, pour comparer deux téléphones

// ---- Screen ---------------------------------------------------------------------------
const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
const nameBox = document.getElementById('name'), codeBox = document.getElementById('code');
const veil = document.createElement('canvas'), vx = veil.getContext('2d'); // calque de lumière, à demi-taille
let scale = 1, seenW = 0;
function fit() {
  if ((document.activeElement === nameBox || document.activeElement === codeBox) && seenW === innerWidth) return; // le clavier du téléphone est ouvert
  seenW = innerWidth; tall = innerWidth < innerHeight * 0.85; W = tall ? 720 : 1280; H = tall ? Math.round(Math.max(1080, Math.min(1600, 720 * innerHeight / innerWidth))) : 720;
  scale = Math.min(innerWidth / W, innerHeight / H); const r = scale * Math.min(3, devicePixelRatio || 1);
  canvas.width = Math.round(W * r); canvas.height = Math.round(H * r);
  canvas.style.width = Math.round(W * scale) + 'px'; canvas.style.height = Math.round(H * scale) + 'px'; canvas.style.marginTop = Math.max(0, Math.floor((innerHeight - H * scale) / 2)) + 'px';
  ctx.setTransform(r, 0, 0, r, 0, 0); veil.width = W / 2; veil.height = H / 2; placed.clear();
}
const placed = new Map();
function place(el, x, y, w, h) { // pose un vrai champ de saisie sur le dessin
  const key = [x, y, w, h].join(); if (placed.get(el) === key) return; placed.set(el, key); const b = canvas.getBoundingClientRect();
  Object.assign(el.style, { left: b.left + x * scale + 'px', top: b.top + y * scale + 'px', width: w * scale + 'px', height: h * scale + 'px' });
}
addEventListener('resize', fit); for (const el of [nameBox, codeBox]) el.addEventListener('blur', () => setTimeout(fit, 60));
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
let buttons = [], touch = null;
const typing = () => document.activeElement === nameBox || document.activeElement === codeBox;
addEventListener('keydown', e => { startAudio(); if (typing()) { if (e.key === 'Enter') { const code = document.activeElement === codeBox; document.activeElement.blur(); if (code) joinTyped(); } return; } if (!e.repeat) { down.add(e.code); hit.add(e.code); } if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); });
addEventListener('keyup', e => down.delete(e.code)); addEventListener('blur', () => down.clear());
const at = e => { const b = canvas.getBoundingClientRect(); return [(e.clientX - b.left) / scale, (e.clientY - b.top) / scale]; };
canvas.addEventListener('pointerdown', e => { startAudio(); if (typing()) document.activeElement.blur(); if (touch) return; const [x, y] = at(e); touch = { id: e.pointerId, x, y, x0: x, y0: y, drag: false, b: buttonAt(x, y) }; try { canvas.setPointerCapture(e.pointerId); } catch (_) {} });
canvas.addEventListener('pointermove', e => {
  if (!touch || touch.id !== e.pointerId) return; const [x, y] = at(e);
  if (!touch.drag && Math.hypot(x - touch.x0, y - touch.y0) > 26) touch.drag = true;
  if (touch.drag && !touch.b && scene === 'play') { cam.free = true; cam.x = clamp(cam.x - (x - touch.x) / U, 2, SIM.W - 2); cam.y = clamp(cam.y - (y - touch.y) / U, 2, SIM.H - 2); }
  touch.x = x; touch.y = y;
});
canvas.addEventListener('pointerup', e => {
  if (!touch || touch.id !== e.pointerId) return; const t = touch; touch = null; const [x, y] = at(e);
  if (t.b) { const b = buttonAt(x, y); if (b && b.id === t.b.id && b.fn) { sound('clic'); b.fn(); } return; } // lancé ici : le partage exige un vrai toucher
  if (!t.drag && scene === 'play') tapWorld(x, y);
});
canvas.addEventListener('pointercancel', () => { touch = null; }); canvas.addEventListener('contextmenu', e => e.preventDefault());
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
  if (audio.ac.state === 'suspended') audio.ac.resume();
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
const cam = { x: 9, y: 58, free: false };
let aim = '', mark = null, runOn = false, lastEvent = 0, fx = [], tips = {}, tip = null, note = '', noteT = 0, endT = 0, prev = null, stride = {}, asked = false;
function reset() { state = { t: 0, score: 0, gained: '' }; }
function begin(players, seat, seed) { // seed null : la partie se calcule chez l'hôte
  online = !!ROOM.now; cast = players; me = seat; G = seed === null ? null : SIM.create({ seed, players, tune }); reset();
  view = G ? SIM.unpack(G.pack()) : null; buf = []; off = null; jit = 0; aim = ''; mark = null; runOn = false; lastEvent = 0; fx = []; tips = {}; tip = null; endT = 0; prev = null; stride = {}; asked = false; held = false; note = '';
  cam.free = false; cam.x = 9; cam.y = 58; if (JOURNAL) JOURNAL.clear(); scene = 'play';
}
function soloStart() { const seed = Number(params.get('seed')) || CONFIG.seed + saved.games; saved.games++; keep(); begin([{ name: saved.name || T.roles[saved.role].name, role: saved.role }], 0, seed); }
function journal(s) { if (JOURNAL) { JOURNAL.set(s.n, JSON.stringify(s)); if (JOURNAL.size > 4000) JOURNAL.delete(JOURNAL.keys().next().value); } }
function arrive(s) { // un état de l'hôte ; un état plus vieux que le dernier ne sert plus
  const last = buf[buf.length - 1]; if (last && s.n < last.n) return; journal(s);
  const now = clock.now(), sample = s.t - now; if (off === null || sample > off) off = sample; else off += (sample - off) * 0.02;
  jit = Math.max(jit * 0.98, off - sample); if (last && s.n === last.n) { buf[buf.length - 1] = SIM.unpack(s); return; }
  buf.push(SIM.unpack(s)); if (buf.length > 20) buf.shift();
}
function blend(dt) { // entre deux états reçus, un peu dans le passé : le mouvement reste fluide
  if (!buf.length) return; late += (clamp(Math.max(tune.delay, jit + 1 / tune.send_rate), 0.05, 0.6) - late) * Math.min(1, dt * 2);
  const t = clock.now() + off - late; let i = buf.length - 1; while (i > 0 && buf[i].t > t) i--;
  const a = buf[i], b = buf[i + 1]; if (!b) { view = a; return; }
  const k = clamp((t - a.t) / (b.t - a.t || 1)), mix = (p, q) => Math.hypot(p.x - q.x, p.y - q.y) > 1.5 ? p : { ...p, x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k), a: p.a + SIM.turn(p.a, q.a) * k };
  view = { ...a, t: a.t + (b.t - a.t) * k, players: a.players.map((p, j) => b.players[j] ? mix(p, b.players[j]) : p), guards: a.guards.map(g => { const q = b.guards.find(h => h.n === g.n); return q ? mix(g, q) : g; }) };
}
function order(o) { if (G) G.order(me, o); else ROOM.order(o); }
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
  let best = null, bd = 0.95; for (const th of SIM.THINGS) if (useful(v, th)) { const d = Math.min(SIM.dist(wx, wy, th.x, th.y), SIM.dist(wx, wy, th.x, th.y - 1.05)); if (d < bd) { bd = d; best = th; } }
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
  const p = mine(); if (!p) return; let dx = (down.has('ArrowRight') ? 1 : 0) - (down.has('ArrowLeft') ? 1 : 0), dy = (down.has('ArrowDown') ? 1 : 0) - (down.has('ArrowUp') ? 1 : 0);
  keyT -= dt; if (dx || dy) { if (keyT <= 0) { keyT = 0.12; const l = Math.hypot(dx, dy); order({ k: 'go', x: p.x + dx / l * 1.2, y: p.y + dy / l * 1.2 }); cam.free = false; mark = null; tips.moved = true; keys.on = true; } } else if (keys.on) { keys.on = false; order({ k: 'stop' }); }
  if (pressed('KeyC')) toggleRun();
  if (pressed('Space')) { if (cast[me].role === 'zephyr' && !(view.lens.by === me) && p.cool <= 0) order({ k: 'skill', x: p.x + Math.cos(p.a) * 6, y: p.y + Math.sin(p.a) * 6 }); else useSkill(); }
  if (pressed('KeyE')) { let b = null, bd = 3; for (const th of SIM.THINGS) if (useful(view, th)) { const d = SIM.dist(p.x, p.y, th.x, th.y); if (d < bd) { bd = d; b = th; } } if (b) order({ k: 'act', n: b.n }); }
}

// ---- Une fois par pas : ce qui s'anime ---------------------------------------------------------
function watch(dt) {
  const v = view; if (!v) return;
  for (const e of v.events) if (e.i > lastEvent) { lastEvent = e.i; events.push({ step: Math.round(state.t * 60), name: e.k }); fx.push({ ...e, t: 0 }); const p = mine(); if (e.k !== 'pas' || SIM.dist(p.x, p.y, e.x, e.y) < 9) sound(e.k); if (e.k === 'noir') say(T.dark); if (e.k === 'gagne' || e.k === 'perdu') state.gained = e.k; }
  if (events.length > 400) events.splice(0, 200);
  fx = fx.filter(f => (f.t += dt) < (f.k === 'signal' ? 4 : 1.3)); if (mark && (mark.t += dt) > 0.7) mark = null; if (noteT > 0 && (noteT -= dt) <= 0) note = '';
  v.players.forEach((p, i) => { stride[i] = (stride[i] || 0) + (p.moving ? dt * (p.run ? 15 : 10) : 0); }); v.guards.forEach(g => { const q = prev && prev.get(g.n), m = q ? Math.hypot(g.x - q.x, g.y - q.y) : 0; const w = stride['g' + g.n] || { a: 0, on: 0 }; w.a += m * 5; w.on = m > 0.002 ? 0.15 : Math.max(0, w.on - dt); stride['g' + g.n] = w; });
  prev = new Map(v.guards.map(g => [g.n, { x: g.x, y: g.y }]));
  const p = mine(); if (!cam.free) { const k = Math.min(1, dt * 5); cam.x += (p.x - cam.x) * k; cam.y += (p.y - 0.8 - cam.y) * k; } cam.x = tall ? clamp(cam.x, 6 - 0.4, SIM.W - 6 + 0.4) : SIM.W / 2;
  if (runOn && !p.run && v.lens.by === me) runOn = false; if (v.wait > 0 || p.caged >= 0) aim = '';
  coach(p, v); state.score = v.zone; if (v.phase !== 'play' && (endT += dt) > 1.6) { scene = 'results'; state.gained = v.phase; }
}
function coach(p, v) { // les conseils, un à la fois, au moment où ils servent
  if (tip && (tip.t += STEP) > 6) tip = null; const near = (k, d) => v.guards.some(g => g.kind === k && SIM.dist(p.x, p.y, g.x, g.y) < d);
  if (tip && tip.k === 'move' && tips.moved && tip.t > 1) tip = null; if (tip) return;
  const give = (k, on) => { if (!tip && on && !tips['_' + k]) { tips['_' + k] = true; tip = { k, t: 0 }; } };
  give('move', !tips.moved); give('gate', v.zone === 0 && p.y < 47); give('cone', near('douanier', 9)); give('bush', SIM.dist(p.x, p.y, 5.5, 55.5) < 5 && near('douanier', 14)); give('beam', v.zone === 1 && v.lens.st === 0); give('watch', near('vigie', 9)); give('dog', near('chien', 6)); give('carry', v.lens.by === me && cast.length > 1);
}

// ---- Dessiner le monde ------------------------------------------------------------------------
const midY = () => tall ? H * 0.5 : H * 0.52;
const toWorld = (x, y) => [(x - W / 2) / U + cam.x, (y - midY()) / U + cam.y], toScreen = (x, y) => [(x - cam.x) * U + W / 2, (y - cam.y) * U + midY()];
function blindAt(v, x, y) { const c = SIM.tile(x, y); if (c === 'G') return !v.open[0]; if (c === 'D') return !v.open[1]; if (c === 'S') return !v.open[x < 9 ? 3 : 4]; return c === '#' || c === 'T' || c === 'c'; }
function sightPath(c, v, g) {
  const r = g.kind === 'vigie' ? tune.watch_see : tune.guard_see, half = SIM.rad(g.kind === 'vigie' ? tune.watch_angle : tune.guard_angle), n = 18; c.beginPath(); c.moveTo(g.x * U, g.y * U);
  for (let i = 0; i <= n; i++) { const a = g.a - half + 2 * half * i / n, dx = Math.cos(a), dy = Math.sin(a); let d = 0.2; while (d < r && !blindAt(v, g.x + dx * d, g.y + dy * d)) d += 0.12; d = Math.min(d, r); c.lineTo((g.x + dx * d) * U, (g.y + dy * d) * U); } c.closePath(); return r;
}
function glow(c, x, y, r, col, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
function drawWorld() {
  const v = view, ox = W / 2 - cam.x * U, oy = midY() - cam.y * U, beams = v.lens.st === 0; const seen = (x, y, m = 2) => { const [a, b] = toScreen(x, y); return a > -m * U && a < W + m * U && b > -m * U && b < H + m * U; };
  ctx.fillStyle = C.water; ctx.fillRect(0, 0, W, H); ctx.save(); ctx.translate(ox, oy);
  const sy = Math.max(0, -oy), sh = Math.min(SIM.H * U - sy, H + Math.min(0, -oy) + U); if (sh > 0) ctx.drawImage(ART.world, 0, sy, SIM.W * U, sh, 0, sy, SIM.W * U, sh);
  if (beams) { ctx.globalAlpha = 0.34; ctx.drawImage(ART.shade(tune.shadow, tune.beam_reach), 0, 0, SIM.W * U, SIM.H * U); ctx.globalAlpha = 1; } // l'ombre où le phare ne passe pas
  SIM.LAMPS.forEach(([x, y], i) => { if (!v.lamps[i] && seen(x, y, 4)) glow(ctx, (x + 0.5) * U, (y + 0.4) * U, tune.lamp_reach * U * 1.1, '255,195,90', 0.42); });
  ctx.restore();
  if (beams) { // le faisceau : un calque dont on découpe les ombres
    vx.setTransform(1, 0, 0, 1, 0, 0); vx.globalCompositeOperation = 'source-over'; vx.clearRect(0, 0, veil.width, veil.height); vx.setTransform(0.5, 0, 0, 0.5, ox / 2, oy / 2);
    const [tx, ty] = PLAN.tower, a = SIM.beamAt(v.t, tune), w = SIM.rad(tune.beam_angle), R = tune.beam_reach * U;
    for (const b of [a, a + Math.PI]) { const g = vx.createRadialGradient(tx * U, ty * U, 0, tx * U, ty * U, R); g.addColorStop(0, 'rgba(255,205,110,.75)'); g.addColorStop(0.7, 'rgba(255,205,110,.5)'); g.addColorStop(1, 'rgba(255,205,110,.12)'); vx.fillStyle = g; vx.beginPath(); vx.moveTo(tx * U, ty * U); vx.arc(tx * U, ty * U, R, b - w, b + w); vx.closePath(); vx.fill(); }
    vx.globalCompositeOperation = 'destination-out'; vx.drawImage(ART.shade(tune.shadow, tune.beam_reach), 0, 0, SIM.W * U, SIM.H * U); ctx.drawImage(veil, 0, 0, W, H);
  }
  ctx.save(); ctx.translate(ox, oy);
  for (const g of v.guards) if (g.st !== 'dort' && seen(g.x, g.y, 7)) {
    const hot = g.st === 'chasse' ? 1 : g.sus, col = `${255},${Math.round(lerp(205, 70, hot))},${Math.round(lerp(120, 60, hot))}`;
    if (g.kind === 'chien') { ctx.beginPath(); ctx.arc(g.x * U, g.y * U, tune.dog_smell * U, 0, 7); ctx.fillStyle = `rgba(${col},.16)`; ctx.fill(); ctx.setLineDash([14, 12]); ctx.strokeStyle = `rgba(${col},.75)`; ctx.lineWidth = 4; ctx.stroke(); ctx.setLineDash([]); }
    else { const r = sightPath(ctx, v, g), gr = ctx.createRadialGradient(g.x * U, g.y * U, 0, g.x * U, g.y * U, r * U); gr.addColorStop(0, `rgba(${col},.55)`); gr.addColorStop(1, `rgba(${col},.2)`); ctx.fillStyle = gr; ctx.fill(); ctx.strokeStyle = `rgba(${col},.7)`; ctx.lineWidth = 2.5; ctx.stroke(); }
  }
  ART.gate(ctx, 8, 10, 41, v.open[0], 'portail'); ART.gate(ctx, 8, 10, 18, v.open[1], 'porte'); ART.gate(ctx, 8, 10, 11, v.open[2] ? 1 : v.turned, 'herse'); ART.gate(ctx, 7, 8, 24, v.open[3], 'portail'); ART.gate(ctx, 10, 11, 24, v.open[4], 'portail');
  for (const n of [2, 3]) { const th = SIM.THINGS[n]; ctx.save(); ctx.translate(th.x * U, th.y * U - 4); ctx.rotate((n === 2 ? 1 : -1) * (v.wheels[n - 2] && !v.open[2] ? v.t * 3 : v.turned * 6)); ART.prop(ctx, 'roue', 0, 0, 1); ctx.restore(); }
  const bob = calm ? 0 : Math.sin(state.t * 3) * 3; for (const k of v.keys) if (!k.got) { glow(ctx, k.x * U, k.y * U, 50, '255,195,90', 0.5); ART.prop(ctx, 'cle', k.x * U, k.y * U + bob, 1.2); } for (const k of v.loot) if (!k.got) { glow(ctx, k.x * U, k.y * U, 46, '255,195,90', 0.3); ART.prop(ctx, 'caisse', k.x * U, k.y * U, 1); }
  const all = []; // du plus loin au plus proche
  if (seen(9, 3, 6)) all.push([6.2, () => ART.tower(ctx, v.t, beams)]);
  SIM.LAMPS.forEach(([x, y], i) => { if (seen(x, y)) all.push([y + 0.7, () => ART.lamp(ctx, (x + 0.5) * U, (y + 0.5) * U, !v.lamps[i])]); });
  for (const b of BUSHES) if (seen(...b)) all.push([b[1] + 0.85, () => ART.bush(ctx, (b[0] + 0.5) * U, (b[1] + 0.62) * U, calm ? 0 : Math.sin(state.t * 1.3 + b[0]) * 0.03)]);
  for (const g of v.guards) if (seen(g.x, g.y)) { const w = stride['g' + g.n] || { a: 0, on: 0 }; all.push([g.y, () => { ART.figure(ctx, g.kind, g.x * U, g.y * U + 14, 1.02, { left: Math.cos(g.a) < 0, moving: w.on > 0, walk: w.a, flat: g.st === 'dort', out: g.st === 'dort' }); guardMark(g); }]); }
  v.players.forEach((p, i) => { if (!seen(p.x, p.y)) return; all.push([p.y + 0.01, () => { ART.figure(ctx, cast[i].role, p.x * U, p.y * U + 14, 1.02, { left: Math.cos(p.a) < -0.05, moving: p.moving, walk: stride[i], mask: p.masked, alpha: p.away ? 0.35 : p.hidden ? 0.6 : 1 }); if (v.lens.st === 1 && v.lens.by === i) ART.prop(ctx, 'lentille', p.x * U, p.y * U - 74, 1.05); }]); });
  if (v.lens.st === 2) all.push([v.lens.y, () => { glow(ctx, v.lens.x * U, v.lens.y * U, 80, '255,195,90', 0.6); ART.prop(ctx, 'lentille', v.lens.x * U, v.lens.y * U + bob, 1.15); }]);
  CAGES.forEach(th => all.push([th.y + 0.35, () => cageBars(th, v)])); all.sort((a, b) => a[0] - b[0]).forEach(a => a[1]()); ctx.restore();
  if (!beams) { // le phare est éteint : on ne voit plus qu'autour des amis et des lanternes
    vx.setTransform(1, 0, 0, 1, 0, 0); vx.globalCompositeOperation = 'source-over'; vx.clearRect(0, 0, veil.width, veil.height); vx.fillStyle = 'rgba(3,8,18,.8)'; vx.fillRect(0, 0, veil.width, veil.height); vx.globalCompositeOperation = 'destination-out'; vx.setTransform(0.5, 0, 0, 0.5, ox / 2, oy / 2);
    for (const p of v.players) if (p.caged < 0 && !p.away) { glow(vx, p.x * U, p.y * U, 5.2 * U, '0,0,0', 1); glow(vx, p.x * U, p.y * U, 3.4 * U, '0,0,0', 0.9); } for (const g of v.guards) if (g.st !== 'dort') glow(vx, g.x * U, g.y * U, (g.kind === 'chien' ? 2.4 : 3.8) * U, '0,0,0', 0.9); SIM.LAMPS.forEach(([x, y], i) => { if (!v.lamps[i]) glow(vx, (x + 0.5) * U, (y + 0.5) * U, 3.4 * U, '0,0,0', 0.9); }); glow(vx, 9 * U, 62 * U, 4 * U, '0,0,0', 0.8);
    ctx.drawImage(veil, 0, 0, W, H);
  }
  ctx.save(); ctx.translate(ox, oy); overWorld(v); ctx.restore();
}
const BUSHES = []; PLAN.rows.forEach((r, y) => [...r].forEach((k, x) => { if (k === 'b') BUSHES.push([x, y]); })); const CAGES = SIM.THINGS.filter(t => t.k === 'cage');
function cageBars(th, v) { const x = th.x * U, y = th.y * U; ctx.strokeStyle = '#a9bec6'; ctx.lineWidth = 5; ctx.beginPath(); for (let i = -27; i <= 27; i += 13.5) { ctx.moveTo(x + i, y - 60); ctx.lineTo(x + i, y + 24); } ctx.stroke(); ART.cut(ctx, `M${x - 33},${y - 66} l66,0 l0,9 l-66,0Z M${x - 33},${y + 20} l66,0 l0,9 l-66,0Z`, '#6f8792', C.ink); }
function guardMark(g) { // ce qu'il pense, au-dessus de sa tête
  const x = g.x * U, y = g.y * U - (g.kind === 'vigie' ? 102 : g.kind === 'chien' ? 52 : 82);
  if (g.st === 'dort') { text('z', x + 4, y + 44, 26, C.soft, 'center', 700); text('z', x + 20, y + 28, 32, C.soft, 'center', 700); return; }
  if (g.st === 'chasse') { ART.cut(ctx, `M${x - 7},${y - 28} l14,0 l-3,20 l-8,0Z M${x - 5},${y - 3} l10,0 l0,9 l-10,0Z`, C.red, C.cream, 5); return; }
  if (g.sus > 0.05) { ctx.fillStyle = C.ink; ctx.fillRect(x - 24, y - 12, 48, 12); ctx.fillStyle = g.sus > 0.6 ? C.red : C.amber; ctx.fillRect(x - 21, y - 9, 42 * g.sus, 6); return; }
  if (g.st === 'va' || g.st === 'cherche') text('?', x, y - 8, 38, C.amber, 'center', 800);
}
const ICON = { portail: 'serrure', porte: 'cle', serrure: 'serrure', roue: 'roue', lentille: 'lentille', cage: 'cage' };
function overWorld(v) {
  const p = mine(), pulse = calm ? 1 : 1 + Math.sin(state.t * 4) * 0.05;
  for (const th of SIM.THINGS) if (useful(v, th)) { // l'icône à toucher, et l'avancement
    if (th.k === 'cage' && p.caged === th.n - 7) continue; const d = SIM.dist(p.x, p.y, th.x, th.y); if (d > (th.k === 'cage' ? 30 : 7)) continue;
    const x = th.x * U, y = (th.y - 1.05) * U, w = th.k === 'roue' ? v.turned : v.work[th.n]; ctx.save(); ctx.translate(x, y); ctx.scale(pulse, pulse); slipAt(-34, -34, 68, 68, 'rgba(13,32,56,.92)', C.amber); ART.prop(ctx, ICON[th.k], 0, 0, th.k === 'lentille' ? 1 : 1.15); ctx.restore();
    if (w > 0) { ctx.fillStyle = C.ink; ctx.fillRect(x - 46, y + 40, 92, 16); ctx.fillStyle = C.good; ctx.fillRect(x - 43, y + 43, 86 * Math.min(1, w), 10); }
  }
  v.players.forEach((q, i) => {
    const x = q.x * U, y = q.y * U; if (i === me && q.caged < 0) { ctx.strokeStyle = HERO[cast[i].role]; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(x, y + 14, 31, 12, 0, 0, 7); ctx.stroke(); }
    if (i !== me) { const n = cast[i].name; ctx.font = `700 25px ${FONT}`; const w = ctx.measureText(n).width + 18; ctx.fillStyle = 'rgba(7,19,38,.8)'; ctx.fillRect(x - w / 2, y + 27, w, 32); text(n, x, y + 44, 25, HERO[cast[i].role], 'center', 700); }
    if (q.spot > 0.05 && q.caged < 0) { ctx.strokeStyle = `rgba(255,90,72,${0.4 + q.spot * 0.6})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(x, y + 14, 38, 17, 0, -Math.PI / 2, -Math.PI / 2 + q.spot * Math.PI * 2); ctx.stroke(); }
  });
  if (cast[me].role === 'bosco' && p.caged < 0 && p.cool <= 0) { const g = backOf(p); if (g) ART.prop(ctx, 'bosco', g.x * U, g.y * U - 112, 1.2 * pulse); }
  if (aim === 'skill') { ctx.setLineDash([16, 14]); ctx.strokeStyle = C.amber; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x * U, p.y * U, tune.whistle_far * U, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
  if (mark) { const k = mark.t / 0.7; ctx.strokeStyle = `rgba(246,236,210,${1 - k})`; ctx.lineWidth = 5; const s = 26 - k * 12; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; ctx.beginPath(); ctx.moveTo(mark.x * U + Math.cos(a) * s, mark.y * U + Math.sin(a) * s); ctx.lineTo(mark.x * U + Math.cos(a) * (s - 12), mark.y * U + Math.sin(a) * (s - 12)); ctx.stroke(); } }
  for (const f of fx) {
    const x = f.x * U, y = f.y * U, ring = (r, col, w = 5) => { const k = f.t / 1.3; ctx.strokeStyle = `rgba(${col},${Math.max(0, 1 - k)})`; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, r * U * Math.min(1, k * 1.8), 0, 7); ctx.stroke(); };
    if (f.k === 'pas') ring(tune.run_noise, '185,211,220', 3); if (f.k === 'siffle') { ring(tune.whistle, '182,156,255', 6); ART.prop(ctx, 'zephyr', x, y - 20, 1); } if (f.k === 'phare' || f.k === 'alerte') ring(2.4, '255,90,72', 7); if (f.k === 'assomme') ring(1.2, '255,157,74', 8); if (f.k === 'libre' || f.k === 'ouvre' || f.k === 'herse') ring(1.6, '127,227,160', 6); if (f.k === 'lampe' || f.k === 'masque') ring(1.4, '255,195,90', 5); if (f.k === 'cle' || f.k === 'caisse') ART.prop(ctx, f.k, x, y - 60 - f.t * 40, 1.2);
    if (f.k === 'signal') { const h = Math.abs(Math.sin(f.t * 4)) * 14, col = HERO[cast[f.s] ? cast[f.s].role : 'meche']; ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(x, y, 34, 14, 0, 0, 7); ctx.stroke(); ART.cut(ctx, `M${x},${y - 6 - h} l-20,-30 l12,0 l0,-26 l16,0 l0,26 l12,0Z`, col, C.ink, 5); }
  }
}
function slipAt(x, y, w, h, f, e) { slip(x, y, w, h, f, e, 3, 10); }

// ---- L'habillage de la partie ----------------------------------------------------------------
const mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
function goal(v) { // la phrase d'objectif, et l'endroit qu'une flèche montre
  const L = v.lens, g = T.goal; if (L.st === 1) { if (L.by === me) { const free = v.players.some((p, i) => i !== me && !p.away && p.caged < 0 && SIM.tile(p.x, p.y) !== 'B'); return [SIM.tile(v.players[me].x, v.players[me].y) === 'B' && free ? g.wait : g.bring, 9, 62]; } return [SIM.tile(v.players[L.by].x, v.players[L.by].y) === 'B' ? g.board : g.guard(cast[L.by].name), v.players[L.by].x, v.players[L.by].y]; }
  if (L.st === 2) return [g.pick, L.x, L.y]; if (v.zone === 0) return [g.gate, 9, 41.5]; const n = v.keys.filter(k => k.got).length;
  if (v.zone === 1) return n < 2 ? [g.keys(n)] : [g.door, 9, 18.5]; if (!v.open[2]) return [cast.filter((c, i) => !v.players[i].away).length < 2 ? g.wheelsSolo : g.wheels, v.players[me].x < 9 ? 1.5 : 16.5, 13.5]; return [g.lens, 9, 6];
}
let msgH = 0; // hauteur du conseil affiché : les flèches restent au-dessus
function edgeArrow(wx, wy, col, draw) { // montre ce qui est hors de l'écran
  const [x, y] = toScreen(wx, wy), l = 56, t = tall ? 250 : 190, r = W - 56, b = H - (msgH ? (tall ? 290 : 230) + msgH : tall ? 270 : 70); if (x > 10 && x < W - 10 && y > t - 40 && y < b + 30) return;
  const cx = W / 2, cy = (t + b) / 2, dx = x - cx, dy = y - cy, k = Math.min(Math.abs((dx > 0 ? r - cx : cx - l) / (dx || 0.01)), Math.abs((dy > 0 ? b - cy : cy - t) / (dy || 0.01))), px = cx + dx * k, py = cy + dy * k, a = Math.atan2(dy, dx);
  ctx.save(); ctx.translate(px, py); ctx.rotate(a); ART.cut(ctx, 'M58,0 L30,-20 L30,20Z', col, C.ink, 4); ctx.restore(); slip(px - 30, py - 30, 60, 60, C.ink, col, 3, 8); draw(px, py);
}
function hud() {
  const v = view, p = mine(), role = cast[me].role, w = T.roles[role], big = tall ? 172 : 128, small = tall ? 140 : 104, carrying = v.lens.st === 1 && v.lens.by === me;
  slip(12, 12, W - 24, 92, 'rgba(10,25,46,.92)', '#2f5b78', 3); const lives = cast.length < 2 ? tune.chances_solo : tune.chances, lg = Math.min(34, 102 / lives + 2); for (let i = 0; i < lives; i++) ART.prop(ctx, 'chance', 40 + i * lg, 58, lives > 3 ? 0.8 : 1.05, i >= v.chances);
  const [say1, gx, gy] = goal(v), cx = tall ? 336 : W / 2; para(p.caged >= 0 ? T.caged : say1, cx, 58, tall ? 28 : 30, p.caged >= 0 ? C.amber : C.cream, tall ? 330 : 700, 'center', 700);
  const left = tune.dawn - v.t; text(mmss(left), W - 160, 58, 32, left < 90 ? C.red : C.cream, 'center', 700); zone('menu', W - 104, 8, 100, 100, () => { scene = 'pause'; if (G) held = true; }); ART.prop(ctx, 'menu', W - 56, 58, 1.15);
  let x = 16; const y = 116; v.players.forEach((q, i) => { // l'équipe
    if (i === me) return; const ww = tall ? 222 : 230, col = HERO[cast[i].role]; slip(x, y, ww, 70, 'rgba(10,25,46,.86)', q.caged >= 0 ? C.amber : '#2f5b78', 3, 8); ctx.save(); ctx.beginPath(); ctx.rect(x, y, 60, 68); ctx.clip(); ART.figure(ctx, cast[i].role, x + 32, y + 66, 0.72, {}); ctx.restore();
    const st = q.away ? T.left : q.caged >= 0 ? T.inCage : v.lens.st === 1 && v.lens.by === i ? null : ''; fitText(cast[i].name, x + 66, st ? y + 22 : y + 35, 26, ww - (st === null ? 116 : 78), col, 'left', 700); if (st) text(st, x + 66, y + 50, 24, C.amber, 'left'); if (st === null) ART.prop(ctx, 'lentille', x + ww - 28, y + 35, 0.9); x += ww + 11;
  });
  if (gx !== undefined && p.caged < 0) edgeArrow(gx, gy, C.amber, (a, b) => ART.prop(ctx, v.lens.st ? 'lentille' : 'serrure', a, b, 0.95));
  v.players.forEach((q, i) => { if (i !== me && !q.away) edgeArrow(q.x, q.y, HERO[cast[i].role], (a, b) => { ctx.save(); ctx.beginPath(); ctx.rect(a - 28, b - 28, 56, 56); ctx.clip(); ART.figure(ctx, cast[i].role, a, b + 28, 0.66, {}); ctx.restore(); }); });
  const by = H - big - (tall ? 30 : 16), sy = H - small - (tall ? 30 : 16);
  round('run', 18, sy, small, small, 'bottes', runOn ? T.run : T.walk, runOn, carrying ? null : toggleRun); round('signal', 18 + small + 14, sy, small, small, 'signal', T.signal, aim === 'signal', () => { aim = aim === 'signal' ? '' : 'signal'; });
  const can = p.caged < 0 && (carrying || p.cool <= 0); round('skill', W - big * 1.25 - 18, by, big * 1.25, big, carrying ? 'passe' : role, carrying ? T.pass : w.button, aim === 'skill' || (role === 'bosco' && can && !carrying && !!backOf(p)), can ? useSkill : null, !carrying && p.cool > 0 ? p.mask > 0 ? p.mask : p.cool : 0, p.mask > 0);
  const msg = v.wait > 0 ? '' : aim === 'signal' ? T.aimSignal : aim === 'skill' ? w.aim : note || (tip ? T.tips[tip.k] : ''); msgH = 0; if (msg) { const mw = tall ? W - 60 : 760, n = lines(msg, 29, mw - 50).length, mh = 34 + n * 38, my = by - mh - 22; msgH = mh; slip((W - mw) / 2, my, mw, mh, 'rgba(246,236,210,.96)', C.amber, 4); para(msg, W / 2, my + mh / 2, 29, C.ink, mw - 50, 'center', 700); }
  const room = ROOM.now; let stop = ''; if (online && room && room.role === 'guest') { if (room.hold === 2) stop = T.hostAway; else if (room.quiet > 2.5) stop = T.weak; else if (room.hold === 1) stop = T.hostPaused; }
  if (v.wait > 0 || stop) { ctx.fillStyle = 'rgba(5,14,28,.72)'; ctx.fillRect(0, 190, W, H - 190); if (stop) para(stop, W / 2, H * 0.45, 40, C.cream, W - 100, 'center', 700); else { para(T.allCaught, W / 2, H * 0.4, 50, C.amber, W - 80, 'center', 700); para(T.chancesLeft(v.chances), W / 2, H * 0.4 + 70, 36, C.cream, W - 80); para(T.regroup, W / 2, H * 0.4 + 120, 30, C.soft, W - 80); } }
}
function round(id, x, y, w, h, icon, label, on, fn, cool = 0, active = false) {
  const p = zone(id, x, y, w, h, fn); slip(x, y + (p ? 3 : 0), w, h, on ? '#6b4a16' : 'rgba(17,46,74,.95)', !fn && !cool ? '#33536b' : on || active ? C.amber : C.moon, 4, 16); ctx.globalAlpha = fn ? 1 : 0.35; ART.prop(ctx, icon, x + w / 2 + (icon === 'bottes' ? 5 : 0), y + h * 0.39, h / 92); ctx.globalAlpha = 1; fitText(label, x + w / 2, y + h - 25, tall ? 27 : 24, w - 14, fn ? C.cream : C.soft, 'center', 700); if (cool) text(String(cool), x + w / 2, y + h * 0.39, h * 0.38, active ? C.amber : C.cream, 'center', 800);
}

// ---- Décor des menus -----------------------------------------------------------------------
function backdrop(low = false) { // la mer, le rocher, le phare et son faisceau
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#081528'); g.addColorStop(0.7, '#143a56'); g.addColorStop(1, '#0c2238'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const x = tall ? W * 0.74 : W * 0.8, y = tall ? H * 0.43 : H * 0.74, s = tall ? 0.8 : 1.05, ly = y - 318 * s, a = calm ? 2.6 : state.t * 0.35; ctx.globalAlpha = low ? 0.35 : 1;
  for (const b of [a, a + Math.PI]) { const q = Math.cos(b), gr = ctx.createLinearGradient(x, ly, x + (q > 0 ? 1 : -1) * W, ly); gr.addColorStop(0, `rgba(255,205,110,${0.75 * Math.abs(q)})`); gr.addColorStop(1, 'rgba(255,205,110,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x, ly); ctx.lineTo(x + q * W * 1.4, ly - 130 * Math.abs(q) - 30); ctx.lineTo(x + q * W * 1.4, ly + 150 * Math.abs(q) + 30); ctx.fill(); }
  ART.cut(ctx, `M${x - 300},${y + 90} L${x - 190},${y + 6} L${x - 120},${y - 8} L${x + 130},${y - 8} L${x + 230},${y + 24} L${x + 420},${y + 100}Z`, '#0e2a40', C.wall, 4); ctx.save(); ctx.translate(x - 9 * U * s, y - 6 * U * s); ctx.scale(s, s); ART.tower(ctx, 0, true); ctx.restore();
  ctx.globalAlpha = 1; for (let i = 0; i < 5; i++) { ctx.fillStyle = ['#12344f', '#102e47', '#0d273d', '#0b2135', '#091b2d'][i]; ctx.beginPath(); const by = y + 50 + i * (tall ? 46 : 32); ctx.moveTo(0, H); for (let j = 0; j <= 12; j++) ctx.lineTo(j * W / 12, by + Math.sin(j * 1.4 + i * 2 + (calm ? 0 : state.t * 0.6)) * 9); ctx.lineTo(W, H); ctx.fill(); }
}
function head(title) { text(title, W / 2, tall ? 92 : 58, tall ? 56 : 46, C.cream, 'center', 700, TITLE_FONT); }
const crew = (x, y, s, gap) => SIM.ROLES.forEach((r, i) => ART.figure(ctx, r, x + i * gap, y, s, { left: i > 1 }));
function roleCards(y, taken, chosen, pick) { // quatre cartes à toucher ; renvoie le bas
  const cw = tall ? 326 : 286, ch = tall ? 284 : 262, gap = 16, cols = tall ? 2 : 4, x0 = (W - cols * cw - (cols - 1) * gap) / 2;
  SIM.ROLES.forEach((r, i) => { const x = x0 + (i % cols) * (cw + gap), yy = y + Math.floor(i / cols) * (ch + gap), on = r === chosen, by = taken(r), shut = !!by && !on; zone('role-' + r, x, yy, cw, ch, shut ? null : () => pick(r)); slip(x, yy, cw, ch, on ? '#24506d' : 'rgba(13,32,56,.94)', on ? HERO[r] : '#2f5b78', on ? 6 : 3); ctx.globalAlpha = shut ? 0.45 : 1; ART.figure(ctx, r, x + 58, yy + 116, 1.12, {}); text(T.roles[r].name, x + 116, yy + 44, 34, HERO[r], 'left', 700, TITLE_FONT); text(T.roles[r].job, x + 116, yy + 80, 25, C.soft, 'left'); para(T.roles[r].what, x + cw / 2, yy + 180, 24, C.cream, cw - 30); ctx.globalAlpha = 1; const foot = by || (online || ROOM.now ? T.free : ''); if (foot) fitText(foot, x + cw / 2, yy + ch - 24, 26, cw - 24, on ? C.amber : by ? C.cream : C.good, 'center', 700); });
  return y + (tall ? 2 : 1) * (ch + gap);
}
function joinTyped() { state.note = ''; ROOM.shut(); state.busy = T.joining; ROOM.enter(codeBox.value || invited, saved.name); }
function openRoom() { state.note = ''; state.busy = T.opening; ROOM.open(saved.name, saved.role); }

// ---- Scenes -------------------------------------------------------------------------------
const scenes = {
  figures: { // chaque silhouette, côte à côte
    update(dt) { state.t += dt; },
    draw() { ctx.fillStyle = C.ground; ctx.fillRect(0, 0, W, H); const l = [...SIM.ROLES, 'masque', ...SIM.KINDS], cols = tall ? 3 : 4; l.forEach((k, i) => { const x = W / (cols * 2) * (1 + 2 * (i % cols)), y = (tall ? 330 : 280) + Math.floor(i / cols) * (tall ? 380 : 320); ART.figure(ctx, k === 'masque' ? 'perle' : k, x, y, 2.1, { mask: k === 'masque' }); text(k === 'masque' ? 'Perle déguisée' : T.roles[k] ? T.roles[k].name : T.guards[k], x, y + 44, 30); }); },
  },
  title: {
    update(dt) { state.t += dt; if (pressed('Enter')) scene = 'roles'; },
    draw() {
      backdrop(); if (tall) { text('Voleurs', 44, 120, 92, C.cream, 'left', 700, TITLE_FONT); text('de Phare', 44, 212, 92, C.amber, 'left', 700, TITLE_FONT); para(T.tag, 44, 330, 30, C.soft, 330, 'left'); crew(120, H * 0.56, 1.35, 125); }
      else { text(T.title, 70, 130, 84, C.cream, 'left', 700, TITLE_FONT); text(T.tag, 74, 200, 30, C.soft, 'left'); crew(660, 600, 1.4, 105); }
      const x = tall ? 60 : 74, w = tall ? 600 : 460; let y = tall ? H * 0.6 : 250; show(nameBox, x, y, w, 76); y += 96; button('friends', T.friends, x, y, w, 92, () => { state.note = ''; scene = 'friends'; }); y += 108; button('solo', T.solo, x, y, w, 80, () => { scene = 'roles'; }, 'side'); y += 96; button('how', T.how, x, y, tall ? 440 : 330, 74, () => { state.from = 'title'; scene = 'help'; }, 'side'); sound2(x + (tall ? 456 : 346), y, tall ? 144 : 114);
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
      const say1 = state.note || state.busy; if (say1) para(say1, W / 2, y + 480, 30, state.note ? C.amber : C.cream, 600); button('back', T.back, W / 2 - 150, H - (tall ? 140 : 96), 300, 74, () => { ROOM.shut(); state.busy = ''; state.note = ''; scene = 'title'; }, 'side');
    },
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
    update(dt) { if (pressed('KeyP') || pressed('Escape')) { scene = 'pause'; if (G) held = true; return; } state.t += dt; advance(dt); if (view && scene === 'play') { keys(dt); watch(dt); } },
    draw() { if (!view) { ctx.fillStyle = C.deep; ctx.fillRect(0, 0, W, H); text(T.joining, W / 2, H / 2, 34); return; } drawWorld(); hud(); },
  },
  pause: {
    update(dt) { if (!G) { state.t += dt; advance(dt); if (view) watch(dt); } if (scene === 'pause' && (pressed('KeyP') || pressed('Escape'))) unpause(); },
    draw() { if (!view) { scenes.play.draw(); return; } drawWorld(); buttons = []; ctx.fillStyle = 'rgba(5,14,28,.8)'; ctx.fillRect(0, 0, W, H); const x = W / 2 - 260, y = H / 2 - 230; text(T.paused, W / 2, y - 40, 64, C.cream, 'center', 700, TITLE_FONT); button('resume', T.resume, x, y + 20, 520, 96, unpause); button('how', T.how, x, y + 134, 520, 80, () => { state.from = 'pause'; scene = 'help'; }, 'side'); button('mute', muted ? T.soundOff : T.sound, x, y + 232, 520, 80, () => setMuted(!muted), 'side'); button('quit', T.quit, x, y + 330, 520, 80, leave, 'side'); },
  },
  results: {
    update(dt) { state.t += dt; if (pressed('Enter')) replay(); if (!G) advance(dt); },
    draw() {
      const v = view; if (!v || !v.end) { backdrop(true); return; } const won = v.phase === 'gagne', e = v.end, r = ROOM.now, host = !online || (r && r.role === 'host'); backdrop(true);
      para(won ? T.won : v.why === 'aube' ? T.lostDawn : T.lostCage, W / 2, tall ? 120 : 56, tall ? 48 : 46, won ? C.amber : C.cream, W - 60, 'center', 700); let y = tall ? 190 : 96;
      const st = [won && e.all, won && e.kept, won && e.loot === 3]; if (won) { st.forEach((on, i) => { const x = W / 2 + (i - 1) * (tall ? 220 : 300); ART.prop(ctx, 'etoile', x, y + 40, 1.7, !on); para(i === 2 ? `${T.stars[2]} : ${e.loot}` : T.stars[i], x, y + 116, 25, on ? C.cream : C.soft, tall ? 205 : 280); }); y += 170; } else { para(T.lostHint[v.why] || '', W / 2, y + 40, 30, C.soft, W - 100); y += 100; }
      text(`${T.time} ${mmss(v.t)}`, W / 2, y + 14, 30, C.cream); y += 46; const cw = tall ? 640 : 590, ch = tall ? 136 : 112; cast.forEach((c, i) => { const x = tall ? 40 : 40 + (i % 2) * 610, yy = y + (tall ? i : Math.floor(i / 2)) * (ch + 12), s = e.stats[i]; slip(x, yy, cw, ch, 'rgba(13,32,56,.95)', HERO[c.role]); ART.figure(ctx, c.role, x + 62, yy + ch - 14, 1.02, {}); text(c.name + (i === me && online ? ` (${T.you})` : ''), x + 126, yy + 32, 31, HERO[c.role], 'left', 700); const did = Object.keys(T.did).filter(k => k !== 'rien' && s[k] > 0).map(k => T.did[k](s[k])); para(did.length ? did.slice(0, 5).join(', ') : T.did.rien, x + 126, yy + (tall ? 86 : 74), 24, C.cream, cw - 146, 'left'); });
      const by = H - (tall ? 220 : 180); if (host) { const n = online ? r.members.filter(m => m.again).length : 0; if (n) text(T.wants(n), W / 2, by - 26, 28, C.amber); button('again', T.again, W / 2 - 300, by, 600, 92, replay); if (online) button('room', T.backRoom, W / 2 - 300, by + 106, 390, 74, () => ROOM.toLobby(), 'side'); button('quit', T.quit, online ? W / 2 + 106 : W / 2 - 150, by + 106, online ? 194 : 300, 74, leave, 'side'); }
      else { button('again', asked ? T.againSent : T.againGuest, W / 2 - 300, by, 600, 92, asked ? null : replay); button('quit', T.quit, W / 2 - 150, by + 106, 300, 74, leave, 'side'); }
    },
  },
};
function advance(dt) { if (G) { G.step(); view = SIM.unpack(G.pack()); } else blend(dt); }
function unpause() { held = false; scene = 'play'; }
function replay() { if (!online) soloStart(); else if (ROOM.now && ROOM.now.role === 'host') ROOM.start(); else if (ROOM.now) { asked = true; ROOM.again(); } }
function leave() { ROOM.shut(); G = null; view = null; held = false; online = false; reset(); scene = 'title'; }
let qr = { url: '', q: null };
function qrCode(x, y, s) { const url = ROOM.link(); if (qr.url !== url) { const q = qrcode(0, 'M'); q.addData(url); q.make(); qr = { url, q }; } const n = qr.q.getModuleCount(), k = s / (n + 8); ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, s, s); ctx.fillStyle = '#000000'; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (qr.q.isDark(i, j)) ctx.fillRect(x + (j + 4) * k, y + (i + 4) * k, k + 0.4, k + 0.4); }
function sound2(x, y, w) { const p = zone('mute', x, y, w, 74, () => setMuted(!muted)); slip(x, y + (p ? 3 : 0), w, 74, '#17395a', C.moon); ART.prop(ctx, 'son', x + w / 2 - 3, y + 37, 1.2, muted); }
const wanted = new Set(); function show(el, x, y, w, h) { wanted.add(el); el.hidden = false; place(el, x, y, w, h); }

// ---- Loop: fixed step, frame time clamped ---------------------------------------------
function step() { if (pressed('KeyM')) { setMuted(!muted); hit.delete('KeyM'); } ROOM.beat(STEP); scenes[scene].update(STEP); hit.clear(); }
let last, acc = 0;
function tick() { const now = clock.now(); acc += Math.min(now - last, 0.25); last = now; while (acc >= STEP) { step(); acc -= STEP; } drawFrame(); }
function drawFrame() { buttons = []; wanted.clear(); scenes[scene].draw(); for (const el of [nameBox, codeBox]) if (!wanted.has(el) && !el.hidden) { el.blur(); el.hidden = true; } }
function frame() { if (document.visibilityState === 'visible') tick(); requestAnimationFrame(frame); }
function timer() { if (document.visibilityState === 'visible' && clock.now() - last > 0.1) tick(); }

// ---- What a check can read and drive (?manual=1 stops the loop; players never see it) ----
window.game = {
  get scene() { return scene; }, get state() { return { ...state, zone: view ? view.zone : 0, chances: view ? view.chances : 0, x: view ? mine().x : 0, y: view ? mine().y : 0 }; },
  press(code) { hit.add(code); }, hold(code, on) { on ? down.add(code) : down.delete(code); }, get events() { return events; },
  get view() { return view; }, get match() { return G; }, get me() { return me; }, get buttons() { return buttons.map(b => ({ id: b.id, on: !!b.fn, x: (b.x + b.w / 2) * scale, y: (b.y + b.h / 2) * scale + canvas.offsetTop })); }, get journal() { return JOURNAL; },
  point(x, y) { const [a, b] = toScreen(x, y); return { x: a * scale + canvas.getBoundingClientRect().left, y: b * scale + canvas.getBoundingClientRect().top }; },
  step(n = 1, draw = true) { for (let i = 0; i < n; i++) step(); if (draw) drawFrame(); },
};
fit(); reset(); scene = params.get('scene') || (invited ? 'friends' : 'title'); if (scene === 'play') soloStart(); last = clock.now();
if (params.get('manual') === '1') drawFrame(); else { requestAnimationFrame(frame); setInterval(timer, 50); }
