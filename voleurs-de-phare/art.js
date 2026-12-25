// PROTOTYPE - NOT FOR PRODUCTION
// Question: Avancer ensemble d'ombre en ombre sous le faisceau du phare donne-t-il envie de préparer un plan à plusieurs ?
// Date: 2026-12-25
// Les dessins : nuit en papier découpé. Tout est tracé ici, rien n'est importé.
(function (root) {
  const T = 60, { W, H, tile, LAMPS, THINGS } = root.SIM;
  const C = {
    deep: '#071326', ink: '#0d2038', ground: '#17344f', ground2: '#1b3b58', grass: '#173f4a', plank: '#3a4a5c', water: '#0a1c33',
    wall: '#2c5672', wallTop: '#4a86a0', wallDark: '#0f2a40', moon: '#8fd6d6', cream: '#f6ecd2', soft: '#b9d3dc', amber: '#ffc35a', hot: '#ff8a3c', brick: '#c8472f', brickDark: '#7e2a22', red: '#ff5a48', good: '#7fe3a0',
  };
  const HERO = { meche: '#4fd8c4', bosco: '#ff9d4a', zephyr: '#b69cff', perle: '#ff8fb8' };
  const cache = new Map();
  const P = d => { let p = cache.get(d); if (!p) cache.set(d, p = new Path2D(d)); return p; };
  function cut(c, d, fill, edge, lw = 3) { // une pièce de papier : une forme, un liseré
    const p = P(d); if (edge) { c.strokeStyle = edge; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(p); } if (fill) { c.fillStyle = fill; c.fill(p); }
  }

  // ---- Personnages : pieds en 0,0, tournés vers la droite ------------------------------------
  function legs(c, w, a, col, h = 12) { // deux jambes qui marchent
    c.strokeStyle = col; c.lineWidth = 7; c.lineCap = 'round';
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * w, -h); c.lineTo(s * w + Math.sin(a) * 7 * s, -2 - Math.max(0, Math.cos(a) * s) * 4); c.stroke(); }
  }
  const FIG = {
    meche(c, a) { // petite, cape à capuche, longue tresse, crochet à la main
      const k = HERO.meche; legs(c, 6, a, '#0d2a33');
      cut(c, 'M-10,-46 C-24,-40 -30,-28 -25,-16 C-24,-12 -30,-9 -29,-5 C-21,-6 -19,-14 -20,-20 C-21,-30 -14,-36 -6,-38Z', '#7a3f2a', C.ink);
      cut(c, 'M2,-60 C-13,-60 -16,-46 -14,-38 L-21,-9 C-8,-4 10,-4 19,-9 L14,-38 C18,-48 14,-60 2,-60Z', k, C.ink);
      cut(c, 'M5,-52 C-4,-52 -5,-40 1,-36 C8,-34 13,-38 13,-45 C13,-49 10,-52 5,-52Z', '#f3cda8');
      cut(c, 'M5,-46 l3,0 l0,4 l-3,0Z M11,-46 l2,0 l0,4 l-2,0Z', C.ink);
      cut(c, 'M-2,-33 L6,-6 L-6,-6Z', '#2fa596');
      c.strokeStyle = C.cream; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(15, -24); c.lineTo(27, -30); c.quadraticCurveTo(32, -32, 29, -37); c.stroke();
    },
    bosco(c, a) { // énorme épaules, bonnet, barbe
      const k = HERO.bosco; legs(c, 10, a, '#2b2430', 14);
      cut(c, 'M-27,-44 C-30,-54 -14,-57 0,-57 C16,-57 31,-54 28,-43 L31,-20 C31,-13 23,-13 21,-19 L19,-10 L-18,-10 L-20,-19 C-23,-12 -31,-14 -30,-21Z', k, C.ink);
      cut(c, 'M-18,-28 L19,-28 L19,-23 L-18,-23Z M-18,-18 L19,-18 L19,-13 L-18,-13Z', '#a8521f');
      cut(c, 'M-8,-68 C-9,-52 -2,-48 5,-48 C14,-48 17,-56 15,-68Z', '#e8b48a', C.ink);
      cut(c, 'M-7,-60 C-8,-47 0,-42 6,-43 C14,-44 17,-52 15,-59 C10,-56 0,-55 -7,-60Z', '#5a3020');
      cut(c, 'M-10,-66 C-11,-80 16,-82 17,-67 C8,-70 -2,-70 -10,-66Z', '#2f6f8f', C.ink);
      cut(c, 'M6,-65 l3,0 l0,4 l-3,0Z M12,-65 l3,0 l0,4 l-3,0Z', C.ink);
    },
    zephyr(c, a) { // long et mince, grand chapeau à plume, écharpe au vent
      const k = HERO.zephyr; legs(c, 5, a, '#241c3d', 22);
      cut(c, 'M-4,-58 C-18,-60 -26,-52 -37,-56 C-32,-48 -22,-45 -4,-50Z', C.amber, C.ink);
      cut(c, 'M-9,-58 L10,-58 L13,-20 L2,-24 L-12,-18Z', k, C.ink);
      cut(c, 'M10,-52 L24,-62 L27,-58 L13,-42Z', k, C.ink);
      cut(c, 'M-7,-74 C-8,-62 -2,-57 4,-57 C10,-57 14,-63 13,-74Z', '#c98d62', C.ink);
      cut(c, 'M5,-70 l3,0 l0,4 l-3,0Z M10,-70 l3,0 l0,4 l-3,0Z', C.ink);
      cut(c, 'M-22,-72 C-12,-78 -9,-76 -7,-86 C0,-92 10,-90 12,-78 C18,-77 24,-76 27,-71 C12,-67 -8,-67 -22,-72Z', '#6a4fc0', C.ink);
      cut(c, 'M-6,-82 C-18,-88 -24,-98 -20,-106 C-12,-102 -5,-94 -2,-84Z', C.cream, C.ink);
    },
    perle(c, a, o) { // robe en cloche, chignon haut, éventail ; déguisée, elle a le manteau et le tricorne
      const k = o.mask ? C.brick : HERO.perle; legs(c, 6, a, '#3a1a2c', 8);
      cut(c, 'M-8,-46 L9,-46 C12,-32 27,-22 29,-8 C12,-2 -12,-2 -27,-8 C-25,-22 -11,-32 -8,-46Z', k, C.ink);
      cut(c, 'M-24,-13 C-10,-7 12,-7 26,-13 L28,-8 C12,-2 -12,-2 -27,-8Z', C.cream);
      cut(c, 'M-7,-60 C-8,-48 -2,-43 4,-43 C11,-43 14,-50 12,-60Z', '#a86a48', C.ink);
      cut(c, 'M4,-56 l3,0 l0,4 l-3,0Z M9,-56 l3,0 l0,4 l-3,0Z', C.ink);
      if (o.mask) cut(c, 'M-22,-58 C-12,-62 -8,-74 2,-74 C12,-74 16,-62 25,-58 C12,-55 -8,-55 -22,-58Z', C.brickDark, C.amber, 4);
      else { cut(c, 'M-10,-54 C-12,-66 0,-68 6,-66 C12,-65 14,-61 13,-58 C4,-61 -4,-60 -10,-54Z M-6,-66 C-14,-72 -8,-84 1,-82 C10,-80 8,-68 1,-66Z', '#2a1626', C.ink); cut(c, 'M14,-30 L30,-46 C36,-40 38,-32 36,-26Z', C.amber, C.ink); }
    },
    douanier(c, a, o) { // tricorne, long manteau, lanterne
      legs(c, 7, a, '#2a1216');
      cut(c, 'M-10,-50 L10,-50 L18,-10 L6,-12 L1,-24 L-4,-12 L-17,-9Z', C.brick, C.ink);
      cut(c, 'M-9,-48 L9,-34 L6,-30 L-11,-43Z', C.cream);
      cut(c, 'M-7,-63 C-8,-51 -2,-47 4,-47 C10,-47 13,-53 12,-63Z', '#e2b795', C.ink);
      cut(c, 'M2,-54 C6,-57 12,-56 16,-52 C11,-51 6,-51 2,-54Z', '#4a2a1e');
      cut(c, 'M-22,-61 C-12,-65 -7,-77 2,-77 C12,-77 15,-65 25,-61 C12,-57 -8,-57 -22,-61Z', C.brickDark, C.ink);
      if (!o.out) { c.strokeStyle = C.amber; c.lineWidth = 3; c.beginPath(); c.moveTo(12, -36); c.lineTo(24, -34); c.stroke(); cut(c, 'M19,-33 L29,-33 L31,-18 L17,-18Z', C.amber, C.ink); cut(c, 'M21,-37 L27,-37 L29,-33 L19,-33Z M17,-18 L31,-18 L31,-15 L17,-15Z', C.brickDark); }
    },
    vigie(c, a) { // haut shako, perchée sur une caisse, longue-vue
      cut(c, 'M-20,-16 L20,-16 L20,0 L-20,0Z', '#6b5136', C.ink); cut(c, 'M-20,-10 L20,-10 L20,-7 L-20,-7Z', '#3f2f20');
      cut(c, 'M-12,-58 L12,-58 L14,-16 L-14,-16Z', '#e0a23a', C.ink); cut(c, 'M-3,-58 L4,-58 L4,-16 L-3,-16Z', C.brickDark);
      cut(c, 'M-8,-72 C-9,-60 -2,-56 4,-56 C10,-56 13,-62 12,-72Z', '#e2b795', C.ink);
      cut(c, 'M-11,-70 L-9,-94 L13,-94 L15,-70Z', C.brickDark, C.ink); cut(c, 'M-10,-76 L14,-76 L20,-69 L-11,-69Z', C.amber);
      cut(c, 'M8,-67 L28,-73 L30,-66 L10,-60Z M28,-76 L42,-79 L44,-66 L31,-63Z', C.cream, C.ink);
    },
    chien(c, a) { // bas et long, oreilles dressées
      c.strokeStyle = '#3a2a2a'; c.lineWidth = 6; c.lineCap = 'round';
      for (const [x, s] of [[-17, 1], [-10, -1], [10, 1], [16, -1]]) { c.beginPath(); c.moveTo(x, -16); c.lineTo(x + Math.sin(a) * 7 * s, -2); c.stroke(); }
      cut(c, 'M-20,-28 C-32,-32 -34,-42 -39,-46 C-41,-36 -34,-24 -22,-20Z M-22,-32 C-10,-37 6,-33 13,-38 L13,-54 L20,-46 L29,-43 C38,-40 42,-36 41,-31 L28,-28 C22,-22 20,-14 12,-13 L-19,-13 C-26,-18 -26,-27 -22,-32Z', '#8d6748', C.ink);
      cut(c, 'M13,-32 L23,-29 L20,-23 L11,-26Z', C.brick); cut(c, 'M25,-40 l4,0 l0,4 l-4,0Z M38,-37 l5,0 l0,5 l-5,0Z', C.ink);
    },
  };
  function figure(c, who, x, y, s, o = {}) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = 'rgba(2,8,18,.45)'; c.beginPath(); c.ellipse(0, 0, who === 'bosco' ? 27 : who === 'chien' ? 30 : 21, 8, 0, 0, 7); c.fill();
    if (o.left) c.scale(-1, 1);
    const w = o.walk || 0; if (o.moving) c.translate(0, -Math.abs(Math.sin(w)) * 3);
    if (o.flat) { c.translate(0, -8); c.rotate(-Math.PI / 2); c.translate(0, 26); }
    if (o.alpha !== undefined) c.globalAlpha = o.alpha;
    FIG[who](c, o.moving ? w : 0.4, o); c.restore();
  }

  // ---- Objets --------------------------------------------------------------------------------
  const PROP = {
    cle(c) { cut(c, 'M-16,-6 A9,9 0 1 1 -1,0 L16,0 L16,8 L11,8 L11,4 L7,4 L7,9 L2,9 L2,4 L-1,4 A9,9 0 0 1 -16,-6Z M-12,-3 a4,4 0 1 0 8,0 a4,4 0 1 0 -8,0Z', C.amber, C.ink, 4); },
    caisse(c) { cut(c, 'M-19,-14 L19,-14 L19,14 L-19,14Z', '#b9793f', C.ink, 4); cut(c, 'M-19,-14 L-12,-14 L19,8 L19,14 L12,14 L-19,-8Z', '#7c4a22'); cut(c, 'M-6,-6 L6,-6 L6,6 L-6,6Z', C.amber, C.ink, 2); },
    lentille(c) { cut(c, 'M0,-26 L16,-16 L20,2 L12,20 L-12,20 L-20,2 L-16,-16Z', '#dff6ee', C.hot, 4); cut(c, 'M0,-18 L8,-6 L0,12 L-8,-6Z', C.amber); cut(c, 'M-16,-16 L0,-18 L-8,-6Z M20,2 L0,12 L8,-6Z', '#8fd6d6'); },
    main(c) { cut(c, 'M-4,-18 C-4,-22 3,-22 3,-18 L3,-5 L13,-2 C17,-1 17,3 16,8 L13,18 L-5,18 L-14,4 C-16,0 -10,-2 -8,1 L-4,6Z', C.cream, C.ink); },
    serrure(c) { cut(c, 'M-12,-4 L-12,-10 C-12,-24 12,-24 12,-10 L12,-4 L16,-4 L16,17 L-16,17 L-16,-4Z M-6,-4 L6,-4 L6,-10 C6,-16 -6,-16 -6,-10Z', C.amber, C.ink); cut(c, 'M-3,3 L3,3 L4,12 L-4,12Z', C.ink); },
    roue(c) { c.strokeStyle = C.amber; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 14, 0, 7); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.moveTo(0, 0); c.lineTo(Math.cos(a) * 20, Math.sin(a) * 20); } c.stroke(); },
    cage(c) { cut(c, 'M-17,-16 L17,-16 L17,16 L-17,16Z', C.ink, C.amber, 4); c.strokeStyle = C.amber; c.lineWidth = 4; c.beginPath(); for (const x of [-8, 0, 8]) { c.moveTo(x, -16); c.lineTo(x, 16); } c.stroke(); },
    bottes(c) { cut(c, 'M-13,-20 L1,-20 L1,2 L17,7 C20,11 19,16 18,17 L-13,17Z', C.cream, C.ink); cut(c, 'M-30,-10 L-18,-10 M-34,0 L-18,0 M-30,10 L-18,10', null, C.cream, 4); },
    signal(c) { cut(c, 'M-14,20 L-14,-20 L-9,-20 L-9,20Z M-9,-19 L18,-13 L-9,-1Z', C.cream, C.ink); },
    meche(c) { cut(c, 'M-10,-6 L10,-6 L13,14 L-13,14Z M-6,-12 L6,-12 L9,-6 L-9,-6Z', '#4d6b7d', C.cream); cut(c, 'M-18,-20 L-13,-24 L18,18 L13,22Z', C.red, C.ink, 2); },
    bosco(c) { cut(c, 'M-16,-8 C-16,-16 -8,-16 -7,-12 C-6,-17 2,-17 2,-12 C4,-17 11,-15 11,-10 C16,-12 18,-6 17,0 L14,12 L-12,14 L-19,4Z', '#e8b48a', C.ink); cut(c, 'M-7,-10 L-7,0 M2,-10 L2,0 M10,-8 L10,1', null, C.ink, 3); },
    zephyr(c) { cut(c, 'M-18,-3 L2,-10 C14,-14 20,-2 14,8 C8,16 -4,14 -6,4 L-17,5Z', C.amber, C.ink); cut(c, 'M-8,-18 L-4,-26 M4,-18 L10,-27 M16,-15 L25,-20', null, C.cream, 4); },
    perle(c) { cut(c, 'M-24,4 C-12,0 -8,-14 2,-14 C12,-14 14,0 25,4 C12,9 -10,9 -24,4Z', C.brick, C.cream); },
    son(c, off) { cut(c, 'M-16,-6 L-8,-6 L2,-15 L2,15 L-8,6 L-16,6Z', C.cream); c.strokeStyle = off ? C.red : C.cream; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); if (off) { c.moveTo(8, -7); c.lineTo(20, 7); c.moveTo(20, -7); c.lineTo(8, 7); } else { c.arc(3, 0, 9, -0.8, 0.8); c.moveTo(3 + 16 * Math.cos(0.8), -16 * Math.sin(0.8)); c.arc(3, 0, 16, -0.8, 0.8); } c.stroke(); },
    menu(c) { cut(c, 'M-15,-12 L15,-12 L15,-7 L-15,-7Z M-15,-2 L15,-2 L15,3 L-15,3Z M-15,8 L15,8 L15,13 L-15,13Z', C.cream); },
    chance(c, off) { cut(c, 'M-9,-8 L9,-8 L12,14 L-12,14Z', off ? C.ink : C.amber, off ? '#48657a' : C.ink, 3); cut(c, 'M-6,-15 L6,-15 L9,-8 L-9,-8Z M-12,14 L12,14 L12,18 L-12,18Z', off ? '#48657a' : C.hot); },
    etoile(c, off) { cut(c, 'M0,-24 L7,-8 L24,-7 L11,4 L15,21 L0,12 L-15,21 L-11,4 L-24,-7 L-7,-8Z', off ? C.ink : C.amber, off ? '#48657a' : C.hot, 4); },
    passe(c) { cut(c, 'M-18,-4 L4,-4 L4,-14 L20,2 L4,18 L4,8 L-18,8Z', C.cream, C.ink); },
  };
  function prop(c, k, x, y, s = 1, o) { c.save(); c.translate(x, y); c.scale(s, s); PROP[k](c, o); c.restore(); }

  // ---- Le décor, dessiné une fois ----------------------------------------------------------------
  const grain = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); }; // un décor fixe, sans hasard de jeu
  let world = null, mask = null, maskLen = 0;
  function build() {
    const cv = document.createElement('canvas'); cv.width = W * T; cv.height = H * T; const c = cv.getContext('2d');
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = tile(x, y), X = x * T, Y = y * T, g = grain(x, y);
      if (k === '~') { c.fillStyle = C.water; c.fillRect(X, Y, T, T); c.strokeStyle = '#1d4260'; c.lineWidth = 3; c.beginPath(); c.moveTo(X + 8 + g * 14, Y + 20 + g * 20); c.quadraticCurveTo(X + 22 + g * 14, Y + 12 + g * 20, X + 36 + g * 14, Y + 20 + g * 20); c.stroke(); continue; }
      if (k === '=' || k === 'B' || (y > 52 && k !== '~')) {
        c.fillStyle = g > 0.5 ? C.plank : '#34445a'; c.fillRect(X, Y, T, T); c.fillStyle = '#1e2b3d'; c.fillRect(X, Y, T, 3); c.fillRect(X, Y + 30, T, 3); c.fillRect(X + (g * 40 | 0) + 8, Y, 3, 30);
        if (tile(x, y + 1) === '~') { c.fillStyle = '#131d2c'; c.fillRect(X, Y + T, T, 12); }
        continue;
      }
      const grass = ',b'.includes(k); c.fillStyle = grass ? C.grass : g > 0.5 ? C.ground : C.ground2; c.fillRect(X, Y, T, T);
      if (grass) { c.strokeStyle = '#25616a'; c.lineWidth = 3; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { const a = X + 10 + grain(x + i, y) * 40, b = Y + 16 + grain(x, y + i * 3) * 36; c.beginPath(); c.moveTo(a, b); c.lineTo(a - 4, b - 9); c.moveTo(a, b); c.lineTo(a + 5, b - 8); c.stroke(); } }
      else { c.strokeStyle = 'rgba(8,24,42,.55)'; c.lineWidth = 2; c.strokeRect(X + 1, Y + 1, T, T); if (g > 0.7) { c.fillStyle = 'rgba(143,214,214,.07)'; c.fillRect(X + 12, Y + 14, 26, 18); } }
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { // ce qui a du relief
      const k = tile(x, y), X = x * T, Y = y * T;
      if (k === '#') { // le dessus, et une face avant là où le mur s'arrête
        c.fillStyle = C.wall; c.fillRect(X, Y, T, T);
        if (tile(x, y + 1) !== '#' && y < H - 1) { c.fillStyle = C.wallDark; c.fillRect(X, Y + 22, T, T - 22); c.strokeStyle = '#1d4560'; c.lineWidth = 2; c.beginPath(); c.moveTo(X, Y + 40); c.lineTo(X + T, Y + 40); c.moveTo(X + 20 + (x % 2) * 20, Y + 22); c.lineTo(X + 20 + (x % 2) * 20, Y + 40); c.moveTo(X + 40 - (x % 2) * 30, Y + 40); c.lineTo(X + 40 - (x % 2) * 30, Y + T); c.stroke(); c.fillStyle = C.wallTop; c.fillRect(X, Y + 18, T, 5); }
        c.fillStyle = C.wallTop; if (tile(x, y - 1) !== '#') c.fillRect(X, Y, T, 4); if (tile(x - 1, y) !== '#') c.fillRect(X, Y, 4, tile(x, y + 1) === '#' ? T : 22); if (tile(x + 1, y) !== '#') c.fillRect(X + T - 4, Y, 4, tile(x, y + 1) === '#' ? T : 22);
      }
      if (k === 'c') { c.fillStyle = 'rgba(2,8,18,.4)'; c.fillRect(X + 4, Y + 52, T, 12); cut(c2(c, X, Y), 'M3,8 L57,8 L57,57 L3,57Z', '#6e5033', C.ink, 4); c.restore(); cut(c2(c, X, Y), 'M3,8 L57,8 L57,26 L3,26Z', '#a27a4d'); c.restore(); cut(c2(c, X, Y), 'M3,38 L57,38 L57,41 L3,41Z M27,26 L32,26 L32,57 L27,57Z', '#432f1d'); c.restore(); }
      if (k === 'w') { cut(c2(c, X + 30, Y + 30), 'M-16,-24 L16,-24 L20,22 L-20,22Z', '#33566b', C.moon, 3); c.restore(); }
    }
    // la barque
    c.save(); c.translate(9 * T, 62 * T); cut(c, 'M-112,-62 L112,-62 C120,-10 92,52 0,66 C-92,52 -120,-10 -112,-62Z', '#5b3a26', C.cream, 5); cut(c, 'M-92,-50 L92,-50 C96,-10 76,32 0,46 C-76,32 -96,-10 -92,-50Z', '#8a5d3b'); cut(c, 'M-94,-26 L94,-26 L93,-12 L-93,-12Z M-80,12 L80,12 L74,25 L-74,25Z', '#5b3a26'); c.restore();
    world = cv;
  }
  function c2(c, x, y) { c.save(); c.translate(x, y); return c; }
  function shade(len, reach) { // où le faisceau ne passe pas : une fois pour toutes, à 10 points par case
    if (mask && maskLen === len) return mask;
    const k = 10, cv = document.createElement('canvas'); cv.width = W * k; cv.height = H * k; const c = cv.getContext('2d'), im = c.createImageData(cv.width, cv.height);
    for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) { const a = (x + 0.5) / k, b = (y + 0.5) / k, i = (y * cv.width + x) * 4; if (tile(a, b) !== '#' && tile(a, b) !== 'c' && tile(a, b) !== '~' && Math.hypot(a - 9, b - 3.5) < reach && root.SIM.sheltered(a, b, len)) im.data[i + 3] = 255; }
    c.putImageData(im, 0, 0); mask = cv; maskLen = len; return mask;
  }

  function lamp(c, x, y, on) { cut(c2(c, x, y), 'M-4,8 L-3,-44 L3,-44 L4,8Z M-10,8 L10,8 L10,14 L-10,14Z', '#0a1a2c', C.wallTop, 2); c.restore(); cut(c2(c, x, y), 'M-11,-62 L11,-62 L8,-44 L-8,-44Z', on ? C.amber : '#33485a', C.ink); c.restore(); cut(c2(c, x, y), 'M-14,-62 L0,-73 L14,-62Z', '#0a1a2c', C.wallTop, 2); c.restore(); }
  function bush(c, x, y, sway) { c.save(); c.translate(x, y); c.rotate(sway); cut(c, 'M-28,20 C-36,2 -28,-10 -18,-10 C-20,-26 0,-32 6,-20 C18,-30 32,-16 26,-4 C36,4 32,18 26,22Z', '#2a7370', C.ink, 4); cut(c, 'M-20,14 C-24,4 -18,-2 -12,0 M0,12 C-4,-2 2,-12 8,-10 M16,14 C14,6 18,0 22,2', null, '#49a295', 4); c.restore(); }
  function gate(c, x0, x1, y, open, kind) { // portail, porte, herse
    const X = x0 * T, w = (x1 - x0) * T, Y = y * T;
    if (open >= 1) { c.fillStyle = '#7a5a34'; c.fillRect(X, Y, 8, T); c.fillRect(X + w - 8, Y, 8, T); return; }
    if (kind === 'herse') { c.save(); c.beginPath(); c.rect(X, Y - 10, w, T + 10); c.clip(); c.translate(0, -open * 44); c.strokeStyle = '#9fb6bf'; c.lineWidth = 7; c.beginPath(); for (let i = X + 12; i < X + w; i += 24) { c.moveTo(i, Y - 10); c.lineTo(i, Y + T); } for (const j of [6, 32]) { c.moveTo(X, Y + j); c.lineTo(X + w, Y + j); } c.stroke(); c.restore(); return; }
    c.fillStyle = kind === 'porte' ? '#8a3b2a' : '#7a5a34'; c.fillRect(X, Y - 6, w, T + 4); c.fillStyle = 'rgba(0,0,0,.3)'; for (let i = X + 15; i < X + w; i += 15) c.fillRect(i, Y - 6, 2, T + 4);
    c.fillStyle = C.amber; c.fillRect(X, Y + 6, w, 5); c.fillRect(X, Y + 38, w, 5); c.fillStyle = C.ink; c.fillRect(X + w / 2 - 1, Y - 6, 3, T + 4);
  }
  function tower(c, t, on) { // le phare, vu de face, posé sur la carte
    const x = 9 * T, y = 6 * T; c.save(); c.translate(x, y);
    cut(c, 'M-176,0 L-150,-60 L150,-60 L176,0Z', '#24465e', C.wallTop, 4);
    cut(c, 'M-112,-18 L-74,-268 L74,-268 L112,-18Z', C.cream, C.ink, 5);
    cut(c, 'M-105,-64 L105,-64 L98,-112 L-98,-112Z M-90,-160 L90,-160 L83,-208 L-83,-208Z', C.brick);
    cut(c, 'M40,-268 L74,-268 L112,-18 L62,-18Z', 'rgba(7,19,38,.28)');
    cut(c, 'M-94,-286 L94,-286 L94,-264 L-94,-264Z', C.brickDark, C.ink, 4);
    cut(c, 'M-54,-350 L54,-350 L54,-286 L-54,-286Z', on ? C.amber : '#1a2f44', C.ink, 5);
    c.strokeStyle = C.ink; c.lineWidth = 4; c.beginPath(); for (const i of [-27, 0, 27]) { c.moveTo(i, -350); c.lineTo(i, -286); } c.stroke();
    cut(c, 'M-68,-350 L0,-396 L68,-350Z', C.brickDark, C.ink, 5);
    cut(c, 'M-30,0 L-30,-50 C-30,-78 30,-78 30,-50 L30,0Z', C.ink, C.amber, 5);
    c.restore();
  }
  root.ART = { T, C, HERO, cut, figure, prop, lamp, bush, gate, tower, shade, get world() { if (!world) build(); return world; }, FIG, PROP };
})(window);
