// PROTOTYPE - NOT FOR PRODUCTION
// Question: Les joueurs de tout âge trouvent-ils la solution du loup, de la chèvre et du chou, et ont-ils envie d'enchaîner les variantes ?
// Date: 2026-12-02
// The passengers, drawn as cut paper: each draw(ctx, kind, x, y, s, opt) puts the figure's feet at
// (x, y), about 66 px tall at s = 1, facing right (opt.flip faces left). opt.ink draws it as a
// faint pencil sketch for the notebook pages not yet done.
(function () {
  'use strict';
  const EDGE = 'rgba(58,40,28,0.55)';
  function draw(ctx, kind, x, y, s, opt = {}) {
    const ink = opt.ink;
    ctx.save(); ctx.translate(x, y); ctx.scale(s * (opt.flip ? -1 : 1), s);
    // soft ground shadow
    ctx.fillStyle = 'rgba(60,40,25,0.18)'; ctx.beginPath(); ctx.ellipse(0, 1, 22, 4, 0, 0, Math.PI * 2); ctx.fill();
    const part = (fill, build, line = 1.6) => {
      ctx.beginPath(); build(); ctx.closePath();
      if (ink) { ctx.fillStyle = 'rgba(244,232,210,0.9)'; ctx.fill(); ctx.strokeStyle = 'rgba(120,95,70,0.55)'; ctx.lineWidth = line; ctx.stroke(); return; }
      ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = EDGE; ctx.lineWidth = line; ctx.stroke();
    };
    const eye = (ex, ey, r = 1.9) => { ctx.fillStyle = ink ? 'rgba(120,95,70,0.7)' : '#2a1d14'; ctx.beginPath(); ctx.ellipse(ex, ey, r, r * 1.15, 0, 0, Math.PI * 2); ctx.fill(); };
    const stroke = (col, w, build) => { ctx.beginPath(); build(); ctx.strokeStyle = ink ? 'rgba(120,95,70,0.6)' : col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke(); };
    const leg = (lx, top, col, w = 4) => stroke(col, w, () => { ctx.moveTo(lx, top); ctx.lineTo(lx, -1); });
    const F = FIG[kind];
    if (F) F({ part, eye, stroke, leg, ctx, ink });
    ctx.restore();
  }
  // Four-legged animals share a body plan: body, legs, head, ears, tail; only the shapes change.
  const FIG = {
    passeur({ part, eye, stroke, ctx }) {
      stroke('#6b4a2e', 3.5, () => { ctx.moveTo(19, -48); ctx.lineTo(27, 0); }); // the punt pole
      part('#5b4636', () => { ctx.moveTo(-9, -24); ctx.lineTo(-2, -24); ctx.lineTo(-3, 0); ctx.lineTo(-11, 0); });
      part('#5b4636', () => { ctx.moveTo(2, -24); ctx.lineTo(9, -24); ctx.lineTo(11, 0); ctx.lineTo(3, 0); });
      part('#4f7aa8', () => { ctx.moveTo(-13, -48); ctx.quadraticCurveTo(0, -53, 13, -48); ctx.lineTo(11, -22); ctx.lineTo(-11, -22); });
      part('#4f7aa8', () => { ctx.moveTo(11, -46); ctx.lineTo(20, -38); ctx.lineTo(18, -34); ctx.lineTo(10, -40); }, 1.2); // arm on the pole
      part('#e9c39b', () => { ctx.moveTo(-7, -51); ctx.bezierCurveTo(-9, -66, 9, -66, 7, -51); ctx.quadraticCurveTo(0, -47, -7, -51); });
      eye(3, -57);
      part('#d9b45a', () => { ctx.moveTo(-15, -61); ctx.quadraticCurveTo(0, -57, 15, -61); ctx.quadraticCurveTo(0, -64, -15, -61); }); // brim
      part('#d9b45a', () => { ctx.moveTo(-7, -62); ctx.quadraticCurveTo(-6, -71, 0, -71); ctx.quadraticCurveTo(6, -71, 7, -62); });
      stroke('#a8432f', 2, () => { ctx.moveTo(-7, -63); ctx.quadraticCurveTo(0, -61, 7, -63); });
    },
    loup(k) { wolf(k, '#8d929c', '#c9ccd2'); },
    loupm(k) { wolf(k, '#7f848f', '#bfc3ca'); },
    renard(k) { wolf(k, '#d9743a', '#f6ead8', true); },
    chevre({ part, eye, stroke, leg, ctx }) {
      for (const lx of [-13, -7, 7, 13]) leg(lx, -16, '#8a7a66', 3.5);
      part('#f1e8d6', () => { ctx.moveTo(-19, -27); ctx.bezierCurveTo(-20, -36, 10, -38, 14, -30); ctx.bezierCurveTo(17, -22, 12, -14, 0, -14); ctx.bezierCurveTo(-14, -13, -20, -18, -19, -27); });
      part('#f1e8d6', () => { ctx.moveTo(-19, -28); ctx.lineTo(-24, -34); ctx.lineTo(-18, -32); }, 1.2); // tail
      part('#f1e8d6', () => { ctx.moveTo(10, -30); ctx.lineTo(16, -44); ctx.bezierCurveTo(22, -48, 29, -43, 27, -37); ctx.lineTo(19, -30); });
      stroke('#9c8462', 2.6, () => { ctx.moveTo(17, -45); ctx.quadraticCurveTo(13, -54, 6, -52); }); // horns
      stroke('#9c8462', 2.6, () => { ctx.moveTo(20, -46); ctx.quadraticCurveTo(18, -55, 11, -55); });
      part('#d8cdb6', () => { ctx.moveTo(23, -36); ctx.lineTo(25, -28); ctx.lineTo(21, -33); }, 1); // beard
      part('#e6dac2', () => { ctx.moveTo(14, -43); ctx.lineTo(7, -41); ctx.lineTo(13, -39); }, 1); // ear
      eye(21, -41);
    },
    chou({ part, ctx }) {
      part('#8fb069', () => { ctx.moveTo(-20, -6); ctx.bezierCurveTo(-26, -24, -14, -36, 0, -34); ctx.bezierCurveTo(14, -36, 26, -24, 20, -6); ctx.quadraticCurveTo(0, 2, -20, -6); });
      part('#a6c47c', () => { ctx.moveTo(-14, -8); ctx.bezierCurveTo(-18, -22, -8, -30, 0, -28); ctx.bezierCurveTo(8, -30, 18, -22, 14, -8); ctx.quadraticCurveTo(0, -3, -14, -8); });
      part('#c3d99a', () => { ctx.moveTo(-8, -12); ctx.bezierCurveTo(-10, -22, 10, -22, 8, -12); ctx.quadraticCurveTo(0, -9, -8, -12); });
      ctx.strokeStyle = 'rgba(80,110,50,0.5)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, -26); ctx.moveTo(-12, -10); ctx.quadraticCurveTo(-14, -18, -9, -25); ctx.moveTo(12, -10); ctx.quadraticCurveTo(14, -18, 9, -25); ctx.stroke();
    },
    poule({ part, eye, stroke, ctx }) {
      stroke('#d08a2a', 2.4, () => { ctx.moveTo(-3, -12); ctx.lineTo(-4, -1); ctx.moveTo(4, -12); ctx.lineTo(5, -1); });
      part('#f5efe4', () => { ctx.moveTo(-16, -30); ctx.lineTo(-21, -42); ctx.lineTo(-12, -34); ctx.lineTo(-15, -44); ctx.lineTo(-7, -33); }, 1.2); // tail feathers
      part('#f5efe4', () => { ctx.moveTo(-16, -24); ctx.bezierCurveTo(-16, -36, 2, -36, 6, -30); ctx.lineTo(9, -40); ctx.bezierCurveTo(12, -48, 20, -45, 18, -36); ctx.bezierCurveTo(17, -24, 10, -11, -2, -11); ctx.bezierCurveTo(-12, -11, -17, -16, -16, -24); });
      part('#d9493a', () => { ctx.moveTo(10, -45); ctx.quadraticCurveTo(11, -51, 14, -47); ctx.quadraticCurveTo(16, -52, 18, -45); }, 1); // comb
      part('#e8a13a', () => { ctx.moveTo(18, -41); ctx.lineTo(24, -39); ctx.lineTo(18, -37); }, 1); // beak
      part('#d9493a', () => { ctx.moveTo(17, -36); ctx.quadraticCurveTo(19, -31, 16, -32); }, 1);
      part('#e9e1d2', () => { ctx.moveTo(-9, -24); ctx.quadraticCurveTo(-2, -29, 4, -22); ctx.quadraticCurveTo(-3, -18, -9, -24); }, 1); // wing
      eye(14, -41);
    },
    grain({ part, stroke, ctx }) {
      for (const [a, b] of [[-5, -46], [0, -49], [5, -46]]) { stroke('#c99a2e', 1.6, () => { ctx.moveTo(0, -34); ctx.quadraticCurveTo(a * 0.5, -40, a, b); }); part('#e6c25a', () => { ctx.ellipse(a, b, 2.2, 4, a * 0.05, 0, Math.PI * 2); }, 1); }
      part('#c9a46a', () => { ctx.moveTo(-15, -1); ctx.bezierCurveTo(-20, -16, -16, -28, -6, -33); ctx.lineTo(6, -33); ctx.bezierCurveTo(16, -28, 20, -16, 15, -1); ctx.quadraticCurveTo(0, 2, -15, -1); });
      part('#b98f55', () => { ctx.moveTo(-7, -33); ctx.lineTo(-9, -38); ctx.lineTo(9, -38); ctx.lineTo(7, -33); }, 1.2);
      stroke('#7a5230', 1.8, () => { ctx.moveTo(-7, -33); ctx.lineTo(7, -33); });
      ctx.strokeStyle = 'rgba(120,85,45,0.45)'; ctx.lineWidth = 1; ctx.beginPath(); for (let i = -10; i <= 10; i += 5) { ctx.moveTo(i, -28); ctx.lineTo(i * 1.2, -4); } ctx.stroke();
    },
    chien({ part, eye, leg, ctx }) {
      for (const lx of [-13, -7, 8, 14]) leg(lx, -14, '#8a5f38', 4);
      part('#b07d4f', () => { ctx.moveTo(-17, -24); ctx.lineTo(-25, -33); ctx.lineTo(-20, -24); }, 1.2); // tail up
      part('#b07d4f', () => { ctx.moveTo(-18, -22); ctx.bezierCurveTo(-18, -31, 12, -31, 16, -24); ctx.bezierCurveTo(18, -16, 12, -12, 0, -12); ctx.bezierCurveTo(-14, -12, -18, -15, -18, -22); });
      part('#b07d4f', () => { ctx.moveTo(10, -26); ctx.lineTo(13, -38); ctx.bezierCurveTo(19, -45, 27, -41, 29, -35); ctx.lineTo(30, -30); ctx.lineTo(19, -28); });
      part('#2a1d14', () => { ctx.ellipse(30, -33, 2.4, 2, 0, 0, Math.PI * 2); }, 1); // nose
      part('#7a5232', () => { ctx.moveTo(15, -40); ctx.quadraticCurveTo(9, -38, 11, -28); ctx.quadraticCurveTo(15, -32, 17, -38); }, 1.2); // floppy ear
      part('#c4553a', () => { ctx.moveTo(11, -28); ctx.lineTo(18, -27); ctx.lineTo(17, -24); ctx.lineTo(10, -25); }, 1); // collar
      eye(22, -37);
    },
    chat({ part, eye, stroke, ctx, ink }) {
      stroke('#55525e', 4, () => { ctx.moveTo(-10, -3); ctx.bezierCurveTo(-24, -4, -24, -20, -16, -24); });
      part('#5f5b69', () => { ctx.moveTo(-12, -1); ctx.bezierCurveTo(-16, -16, -10, -28, 2, -30); ctx.bezierCurveTo(12, -28, 12, -12, 10, -1); ctx.quadraticCurveTo(0, 1, -12, -1); });
      part('#5f5b69', () => { ctx.moveTo(-6, -36); ctx.lineTo(-6, -48); ctx.lineTo(0, -42); ctx.lineTo(6, -42); ctx.lineTo(12, -48); ctx.lineTo(12, -36); ctx.bezierCurveTo(12, -28, -6, -28, -6, -36); });
      part('#efe5d4', () => { ctx.moveTo(-2, -24); ctx.quadraticCurveTo(3, -10, 8, -24); ctx.quadraticCurveTo(3, -27, -2, -24); }, 1); // chest
      if (!ink) { ctx.fillStyle = '#9fd36a'; ctx.beginPath(); ctx.ellipse(0, -38, 1.8, 2.4, 0, 0, Math.PI * 2); ctx.ellipse(7, -38, 1.8, 2.4, 0, 0, Math.PI * 2); ctx.fill(); }
      eye(0, -38, 1); eye(7, -38, 1);
    },
    souris({ part, eye, stroke, ctx }) {
      stroke('#b38c8c', 1.6, () => { ctx.moveTo(-11, -5); ctx.bezierCurveTo(-24, -4, -22, -16, -28, -14); });
      part('#a3a2ad', () => { ctx.moveTo(-12, -4); ctx.bezierCurveTo(-13, -16, 4, -18, 10, -10); ctx.lineTo(15, -7); ctx.lineTo(9, -3); ctx.quadraticCurveTo(-2, 0, -12, -4); });
      part('#e7b8bd', () => { ctx.ellipse(3, -16, 4.5, 5, -0.3, 0, Math.PI * 2); }, 1); // ear
      part('#2a1d14', () => { ctx.ellipse(15, -7, 1.6, 1.4, 0, 0, Math.PI * 2); }, 0.5);
      eye(8, -11, 1.4);
    },
    fromage({ part, ctx }) {
      part('#f2c94c', () => { ctx.moveTo(-18, -2); ctx.lineTo(18, -2); ctx.lineTo(18, -18); ctx.lineTo(-18, -26); });
      part('#f7da7a', () => { ctx.moveTo(-18, -26); ctx.lineTo(18, -18); ctx.lineTo(14, -16); ctx.lineTo(-18, -23); }, 1);
      ctx.fillStyle = 'rgba(176,128,30,0.55)';
      for (const [hx, hy, r] of [[-9, -12, 3], [4, -8, 2.4], [10, -13, 1.8], [-2, -17, 1.6]]) { ctx.beginPath(); ctx.ellipse(hx, hy, r, r * 0.8, 0, 0, Math.PI * 2); ctx.fill(); }
    },
    mouton({ part, eye, leg, ctx }) {
      for (const lx of [-11, -5, 6, 12]) leg(lx, -12, '#3a3238', 3.5);
      part('#fbf7ee', () => { // a woolly cloud: scallops all round
        const cx = -1, cy = -24, rx = 18, ry = 11, n = 11;
        for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, b = (i + 0.5) / n * Math.PI * 2; const x1 = cx + Math.cos(a) * rx, y1 = cy + Math.sin(a) * ry; const xm = cx + Math.cos(b) * (rx + 5), ym = cy + Math.sin(b) * (ry + 5); if (!i) ctx.moveTo(x1, y1); else ctx.quadraticCurveTo(xm0, ym0, x1, y1); var xm0 = xm, ym0 = ym; }
      });
      part('#3a3238', () => { ctx.moveTo(12, -32); ctx.bezierCurveTo(20, -38, 28, -32, 26, -24); ctx.bezierCurveTo(24, -18, 16, -18, 13, -22); });
      part('#3a3238', () => { ctx.moveTo(14, -31); ctx.lineTo(9, -33); ctx.lineTo(13, -28); }, 1); // ear
      ctx.fillStyle = '#fbf7ee'; ctx.beginPath(); ctx.ellipse(22, -28, 2, 2.3, 0, 0, Math.PI * 2); ctx.fill(); eye(22.5, -28, 1.1);
    },
  };
  function wolf({ part, eye, leg, ctx }, fur, belly, fox) {
    for (const lx of [-12, -6, 8, 13]) leg(lx, -15, fox ? '#7a3a1c' : '#5f636c', 4);
    part(fur, () => { ctx.moveTo(-15, -22); ctx.bezierCurveTo(-26, -24, -34, -30, -33, -38); ctx.bezierCurveTo(-26, -32, -20, -30, -16, -28); }, 1.4); // bushy tail
    if (fox) part('#f6ead8', () => { ctx.moveTo(-33, -38); ctx.lineTo(-29, -33); ctx.lineTo(-34, -33); }, 1);
    part(fur, () => { ctx.moveTo(-17, -21); ctx.bezierCurveTo(-17, -32, 12, -33, 16, -25); ctx.bezierCurveTo(18, -17, 12, -13, 0, -13); ctx.bezierCurveTo(-14, -13, -17, -15, -17, -21); });
    part(belly, () => { ctx.moveTo(-6, -15); ctx.quadraticCurveTo(4, -20, 12, -15); ctx.quadraticCurveTo(4, -12, -6, -15); }, 1);
    part(fur, () => { ctx.moveTo(9, -27); ctx.lineTo(12, -38); ctx.lineTo(14, -47); ctx.lineTo(18, -40); ctx.lineTo(22, -46); ctx.lineTo(23, -38); ctx.lineTo(33, -33); ctx.lineTo(31, -29); ctx.lineTo(19, -27); });
    part(belly, () => { ctx.moveTo(22, -32); ctx.lineTo(32, -32); ctx.lineTo(29, -29); ctx.lineTo(20, -28); }, 1);
    part('#2a1d14', () => { ctx.ellipse(33, -33, 2, 1.6, 0, 0, Math.PI * 2); }, 0.5);
    eye(20, -38, 1.7);
  }
  const NAMES = { passeur: 'Le passeur', loup: 'Le loup', loupm: 'Le loup', chevre: 'La chèvre', chou: 'Le chou', renard: 'Le renard', poule: 'La poule', grain: 'Le grain', chien: 'Le chien', chat: 'Le chat', souris: 'La souris', fromage: 'Le fromage', mouton: 'Le mouton' };
  window.PEOPLE = { draw, NAMES, KINDS: Object.keys(FIG) };
})();
