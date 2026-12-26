// PROTOTYPE - NOT FOR PRODUCTION
// Question: Avancer ensemble d'ombre en ombre sous le faisceau du phare donne-t-il envie de préparer un plan à plusieurs ?
// Date: 2026-12-25
// Les couleurs et les icônes de l'interface, en papier découpé. Le monde en 3D est dans world3d.js.
(function (root) {
  const T = 60;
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

  root.ART = { T, C, HERO, cut, prop, PROP };
})(window);
