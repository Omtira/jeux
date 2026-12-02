// PROTOTYPE - NOT FOR PRODUCTION
// Les 12 tableaux du Taquin Peint, dessinés en code comme des couches de papier découpé
// (chaque couche a son ombre douce). draw(ctx, S) peint un carré S×S.
(function (root) {
  'use strict';
  let c, S;
  // ---- paper helpers --------------------------------------------------------------------
  function paper(fill) { // fill the current path as a sheet of paper with a soft shadow under it
    c.save(); c.shadowColor = 'rgba(60,40,25,0.32)'; c.shadowBlur = S * 0.012; c.shadowOffsetY = S * 0.006;
    c.fillStyle = fill; c.fill(); c.restore();
  }
  function sky(top, bottom) { const g = c.createLinearGradient(0, 0, 0, S); g.addColorStop(0, top); g.addColorStop(1, bottom); c.fillStyle = g; c.fillRect(0, 0, S, S); }
  function hill(y, amp, phase, fill, waves = 1.3) { // a rolling band from height y (share of S) to the bottom
    c.beginPath(); c.moveTo(0, S);
    for (let x = 0; x <= S; x += S / 40) c.lineTo(x, S * y + Math.sin(x / S * Math.PI * 2 * waves + phase) * S * amp);
    c.lineTo(S, S); c.closePath(); paper(fill);
  }
  function disc(x, y, r, fill) { c.beginPath(); c.arc(S * x, S * y, S * r, 0, Math.PI * 2); paper(fill); }
  function cloud(x, y, s) {
    c.beginPath(); const X = S * x, Y = S * y, R = S * s;
    c.moveTo(X - R * 1.6, Y + R * 0.4);
    c.bezierCurveTo(X - R * 1.8, Y - R * 0.4, X - R * 0.9, Y - R * 0.7, X - R * 0.6, Y - R * 0.3);
    c.bezierCurveTo(X - R * 0.4, Y - R * 1.2, X + R * 0.7, Y - R * 1.1, X + R * 0.7, Y - R * 0.3);
    c.bezierCurveTo(X + R * 1.5, Y - R * 0.6, X + R * 1.9, Y + R * 0.3, X + R * 1.5, Y + R * 0.4);
    c.closePath(); paper('#fffaf0');
  }
  function rect(x, y, w, h, fill) { c.beginPath(); c.rect(S * x, S * y, S * w, S * h); paper(fill); }
  function poly(pts, fill) { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(S * x, S * y) : c.moveTo(S * x, S * y)); c.closePath(); paper(fill); }
  function house(x, y, w, h, wall, roof) {
    rect(x, y, w, h, wall);
    poly([[x - w * 0.12, y], [x + w / 2, y - h * 0.7], [x + w * 1.12, y]], roof);
    rect(x + w * 0.38, y + h * 0.45, w * 0.24, h * 0.55, '#8b5a3c');
    rect(x + w * 0.12, y + h * 0.18, w * 0.2, h * 0.2, '#ffe8a3'); rect(x + w * 0.68, y + h * 0.18, w * 0.2, h * 0.2, '#ffe8a3');
  }
  function tree(x, y, s, leaf, trunk = '#8b5a3c') { // a round paper tree, its foot at (x, y)
    rect(x - s * 0.08, y - s * 0.9, s * 0.16, s * 0.9, trunk);
    disc(x - s * 0.22, y - s * 1.05, s * 0.32, leaf); disc(x + s * 0.24, y - s * 1.1, s * 0.3, leaf); disc(x, y - s * 1.4, s * 0.36, leaf);
  }
  function pine(x, y, s, fill) {
    rect(x - s * 0.06, y - s * 0.25, s * 0.12, s * 0.25, '#7a4e33');
    for (let k = 0; k < 3; k++) poly([[x - s * (0.5 - k * 0.1), y - s * (0.2 + k * 0.38)], [x, y - s * (0.85 + k * 0.38)], [x + s * (0.5 - k * 0.1), y - s * (0.2 + k * 0.38)]], fill);
  }
  function waves(y, fill, line) {
    rect(0, y, 1, 1 - y, fill);
    c.strokeStyle = line; c.lineWidth = S * 0.006; c.lineCap = 'round';
    for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) { const wy = S * (y + 0.06 + r * 0.08), wx = S * (k * 0.18 + (r % 2) * 0.09); c.beginPath(); c.moveTo(wx, wy); c.quadraticCurveTo(wx + S * 0.03, wy - S * 0.02, wx + S * 0.06, wy); c.stroke(); }
  }
  function star5(x, y, r, fill) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; c.lineTo(S * x + Math.cos(a) * S * rr, S * y + Math.sin(a) * S * rr); } c.closePath(); paper(fill); }

  // ---- the twelve paintings -----------------------------------------------------------------
  const PAINTINGS = [
    { name: 'Le village', draw() {
      sky('#9fd3f0', '#fdf1d6'); disc(0.8, 0.18, 0.08, '#ffd166'); cloud(0.25, 0.16, 0.05); cloud(0.55, 0.28, 0.035);
      hill(0.52, 0.04, 0.5, '#9bc87a'); house(0.12, 0.5, 0.16, 0.12, '#f6e7c8', '#d9534f'); house(0.62, 0.48, 0.14, 0.11, '#fbe3d2', '#5b7db1');
      hill(0.66, 0.035, 2, '#7fb069'); house(0.36, 0.63, 0.18, 0.14, '#fff3dc', '#e08e45'); tree(0.85, 0.8, 0.14, '#5e9e4f'); tree(0.1, 0.83, 0.12, '#6aab5a');
      hill(0.86, 0.02, 1, '#5c8f4b'); rect(0.44, 0.77, 0.06, 0.23, '#e8d1a6');
    } },
    { name: 'Le phare', draw() {
      sky('#f6a77f', '#fde2c2'); disc(0.3, 0.42, 0.11, '#ffcf6e'); cloud(0.7, 0.18, 0.05);
      waves(0.55, '#3d7ea6', '#a9d3ea'); poly([[0.52, 1], [0.6, 0.62], [0.78, 0.58], [0.95, 0.66], [1, 1]], '#8a8f98'); poly([[0.58, 1], [0.66, 0.7], [0.86, 0.68], [1, 0.8], [1, 1]], '#6f747c');
      poly([[0.68, 0.62], [0.71, 0.26], [0.79, 0.26], [0.82, 0.62]], '#fafafa');
      for (const y of [0.32, 0.44, 0.54]) poly([[0.7 - (y - 0.26) * 0.03, y], [0.8 + (y - 0.26) * 0.03, y], [0.805 + (y - 0.26) * 0.03, y + 0.05], [0.695 - (y - 0.26) * 0.03, y + 0.05]], '#d64545');
      rect(0.705, 0.19, 0.09, 0.07, '#ffe08a'); poly([[0.69, 0.19], [0.75, 0.13], [0.81, 0.19]], '#d64545');
      poly([[0.705, 0.21], [0.2, 0.08], [0.2, 0.2]], 'rgba(255,240,170,0.55)');
    } },
    { name: 'La forêt d\'automne', draw() {
      sky('#f9e3b4', '#fcefd8'); hill(0.42, 0.05, 1, '#e9b36b'); hill(0.55, 0.04, 3, '#d98b4a');
      const cols = ['#e4572e', '#f3a712', '#d1495b', '#f08a24', '#c0392b'];
      [[0.08, 0.62, 0.16], [0.28, 0.6, 0.2], [0.5, 0.64, 0.17], [0.72, 0.6, 0.21], [0.92, 0.63, 0.16]].forEach(([x, y, s], i) => tree(x, y, s, cols[i]));
      hill(0.72, 0.03, 0.2, '#b56b38');
      poly([[0.42, 1], [0.48, 0.72], [0.54, 0.72], [0.66, 1]], '#f1d29b');
      [[0.15, 0.95, 0.15], [0.85, 0.94, 0.17]].forEach(([x, y, s], i) => tree(x, y, s, cols[(i + 2) % 5]));
    } },
    { name: 'La montgolfière', draw() {
      sky('#7cc6e8', '#e6f5fb'); cloud(0.2, 0.25, 0.06); cloud(0.8, 0.55, 0.05); cloud(0.6, 0.12, 0.04);
      hill(0.82, 0.03, 1, '#a7d28d'); hill(0.9, 0.02, 3, '#86bd6f');
      c.save(); c.beginPath(); c.ellipse(S * 0.5, S * 0.36, S * 0.2, S * 0.24, 0, 0, Math.PI * 2); paper('#f25c54'); c.clip();
      ['#f7b267', '#f4845f', '#f27059'].forEach((col, k) => { c.fillStyle = k % 2 ? '#ffe5b4' : col; c.fillRect(S * (0.3 + k * 0.13), 0, S * 0.065, S); });
      c.restore();
      poly([[0.38, 0.55], [0.62, 0.55], [0.56, 0.62], [0.44, 0.62]], '#f25c54');
      c.strokeStyle = '#6b4a2e'; c.lineWidth = S * 0.004; c.beginPath(); c.moveTo(S * 0.44, S * 0.62); c.lineTo(S * 0.46, S * 0.68); c.moveTo(S * 0.56, S * 0.62); c.lineTo(S * 0.54, S * 0.68); c.stroke();
      rect(0.45, 0.68, 0.1, 0.07, '#b07a4a');
    } },
    { name: 'Le lac de montagne', draw() {
      sky('#a8d8f0', '#eef7fb');
      poly([[0, 0.6], [0.25, 0.2], [0.45, 0.55], [0.62, 0.25], [0.88, 0.58], [1, 0.45], [1, 0.62], [0, 0.62]], '#8d9db6');
      poly([[0.19, 0.3], [0.25, 0.2], [0.31, 0.3], [0.27, 0.28], [0.23, 0.31]], '#ffffff'); poly([[0.56, 0.35], [0.62, 0.25], [0.68, 0.35], [0.64, 0.33], [0.6, 0.36]], '#ffffff');
      hill(0.6, 0.015, 1, '#6c9b6b'); rect(0, 0.66, 1, 0.22, '#5aa9d6');
      c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = S * 0.005; for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(S * (0.1 + k * 0.18), S * (0.7 + (k % 3) * 0.05)); c.lineTo(S * (0.18 + k * 0.18), S * (0.7 + (k % 3) * 0.05)); c.stroke(); }
      [[0.08, 0.66, 0.2], [0.16, 0.67, 0.15], [0.86, 0.66, 0.22], [0.94, 0.67, 0.16]].forEach(([x, y, s]) => pine(x, y, s, '#2f6b4f'));
      hill(0.88, 0.015, 2, '#7fae6e');
    } },
    { name: 'Le verger', draw() {
      sky('#bfe3f2', '#f5fbe9'); disc(0.15, 0.15, 0.07, '#ffd166'); hill(0.45, 0.03, 0.4, '#b6d97a'); hill(0.6, 0.03, 2, '#9cc95e');
      [[0.2, 0.72, 0.2], [0.5, 0.7, 0.22], [0.8, 0.72, 0.2]].forEach(([x, y, s]) => { tree(x, y, s, '#4f9a3d'); for (const [dx, dy] of [[-0.06, -0.25], [0.05, -0.29], [0, -0.2], [0.08, -0.2]]) disc(x + dx * s * 5, y + dy * s * 5 * 0.2 - s * 0.9, 0.018, '#e63946'); });
      hill(0.8, 0.015, 1, '#7cb24a');
      for (let k = 0; k < 9; k++) rect(0.04 + k * 0.115, 0.82, 0.025, 0.12, '#f3e2c0'); rect(0, 0.85, 1, 0.02, '#f3e2c0'); rect(0, 0.9, 1, 0.02, '#f3e2c0');
    } },
    { name: 'La plage', draw() {
      sky('#ffd6a5', '#fff3d6'); disc(0.72, 0.36, 0.12, '#ff9f43'); cloud(0.25, 0.2, 0.05);
      waves(0.5, '#2a9d8f', '#bde6df'); poly([[0, 0.72], [0.4, 0.66], [1, 0.74], [1, 1], [0, 1]], '#f4d58d');
      poly([[0.12, 0.46], [0.22, 0.3], [0.22, 0.46]], '#ffffff'); poly([[0.1, 0.47], [0.26, 0.47], [0.23, 0.51], [0.13, 0.51]], '#c0392b');
      c.strokeStyle = '#6b4a2e'; c.lineWidth = S * 0.008; c.beginPath(); c.moveTo(S * 0.6, S * 0.95); c.lineTo(S * 0.66, S * 0.66); c.stroke();
      c.beginPath(); c.moveTo(S * 0.5, S * 0.68); c.quadraticCurveTo(S * 0.66, S * 0.52, S * 0.82, S * 0.68); c.closePath(); paper('#e63946');
      c.beginPath(); c.moveTo(S * 0.58, S * 0.68); c.quadraticCurveTo(S * 0.66, S * 0.55, S * 0.74, S * 0.68); c.closePath(); paper('#ffffff');
      disc(0.3, 0.85, 0.035, '#e76f51'); disc(0.36, 0.88, 0.025, '#f4a261');
    } },
    { name: 'La nuit étoilée', draw() {
      sky('#1b2a4e', '#4b5f9c');
      [[0.1, 0.12], [0.3, 0.08], [0.5, 0.2], [0.65, 0.1], [0.9, 0.25], [0.2, 0.3], [0.42, 0.38], [0.8, 0.42]].forEach(([x, y], i) => star5(x, y, i % 2 ? 0.018 : 0.026, '#ffe08a'));
      c.beginPath(); c.arc(S * 0.78, S * 0.18, S * 0.09, Math.PI * 0.35, Math.PI * 1.65); c.arc(S * 0.81, S * 0.17, S * 0.075, Math.PI * 1.55, Math.PI * 0.45, true); c.closePath(); paper('#fff1b0');
      hill(0.6, 0.05, 1, '#2d3b66'); hill(0.72, 0.04, 3, '#243056');
      house(0.55, 0.62, 0.16, 0.12, '#3a4a7a', '#1d2747'); rect(0.57, 0.65, 0.035, 0.035, '#ffd166'); rect(0.65, 0.65, 0.035, 0.035, '#ffd166');
      [[0.15, 0.85, 0.2], [0.28, 0.86, 0.15], [0.9, 0.86, 0.18]].forEach(([x, y, s]) => pine(x, y, s, '#16213d'));
      hill(0.9, 0.015, 2, '#1a2444');
    } },
    { name: 'Le moulin', draw() {
      sky('#9ad0ec', '#f3f8e8'); cloud(0.2, 0.18, 0.045); cloud(0.75, 0.12, 0.04);
      for (let k = 0; k < 5; k++) hill(0.55 + k * 0.09, 0.02, k, k % 2 ? '#f2c94c' : '#a3c76b', 0.8);
      poly([[0.6, 0.62], [0.64, 0.36], [0.74, 0.36], [0.78, 0.62]], '#f4e3c4'); poly([[0.62, 0.37], [0.69, 0.28], [0.76, 0.37]], '#b5523b');
      rect(0.665, 0.52, 0.05, 0.1, '#8b5a3c');
      c.save(); c.translate(S * 0.69, S * 0.33); c.rotate(0.3);
      for (let k = 0; k < 4; k++) { c.rotate(Math.PI / 2); c.beginPath(); c.rect(S * 0.015, -S * 0.025, S * 0.2, S * 0.05); paper(k % 2 ? '#fdf6e3' : '#e8d8b5'); }
      c.beginPath(); c.arc(0, 0, S * 0.02, 0, Math.PI * 2); paper('#6b4a2e'); c.restore();
    } },
    { name: 'Le pont de pierre', draw() {
      sky('#b9e0d2', '#f4f1de'); hill(0.4, 0.04, 1, '#8fc0a9'); tree(0.12, 0.45, 0.14, '#5a9e6f'); tree(0.88, 0.44, 0.16, '#4c8f60');
      rect(0, 0.55, 1, 0.45, '#5fa8d3'); c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = S * 0.005; for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(S * (0.05 + k * 0.16), S * (0.82 + (k % 2) * 0.06)); c.lineTo(S * (0.12 + k * 0.16), S * (0.82 + (k % 2) * 0.06)); c.stroke(); }
      c.beginPath(); c.moveTo(0, S * 0.5); c.lineTo(S, S * 0.5); c.lineTo(S, S * 0.78); c.lineTo(S * 0.82, S * 0.78); c.quadraticCurveTo(S * 0.5, S * 0.42, S * 0.18, S * 0.78); c.lineTo(0, S * 0.78); c.closePath(); paper('#b9a68f');
      c.strokeStyle = 'rgba(90,70,50,0.45)'; c.lineWidth = S * 0.004;
      for (let r = 0; r < 3; r++) for (let k = 0; k < 8; k++) { c.strokeRect(S * (k * 0.125 + (r % 2) * 0.06), S * (0.5 + r * 0.05), S * 0.125, S * 0.05); }
      rect(0, 0.46, 1, 0.04, '#9c8a73'); poly([[0, 0.8], [0.18, 0.78], [0.1, 1], [0, 1]], '#7fae6e'); poly([[1, 0.8], [0.82, 0.78], [0.9, 1], [1, 1]], '#7fae6e');
    } },
    { name: 'Le château', draw() {
      sky('#c3b1e1', '#fbe9e7'); cloud(0.2, 0.15, 0.05); cloud(0.82, 0.22, 0.04);
      hill(0.62, 0.06, 0.8, '#8fbf7f', 0.8);
      rect(0.3, 0.38, 0.4, 0.26, '#d9d2c5'); for (let k = 0; k < 5; k++) rect(0.3 + k * 0.085, 0.35, 0.05, 0.04, '#d9d2c5');
      for (const x of [0.24, 0.66]) { rect(x, 0.28, 0.1, 0.36, '#cfc6b6'); poly([[x - 0.015, 0.28], [x + 0.05, 0.16], [x + 0.115, 0.28]], '#7b5ea7'); }
      rect(0.43, 0.24, 0.14, 0.4, '#e4ddd0'); poly([[0.42, 0.24], [0.5, 0.1], [0.58, 0.24]], '#6a4c93');
      c.strokeStyle = '#5a4a3a'; c.lineWidth = S * 0.004; c.beginPath(); c.moveTo(S * 0.5, S * 0.1); c.lineTo(S * 0.5, S * 0.04); c.stroke(); poly([[0.5, 0.04], [0.56, 0.055], [0.5, 0.07]], '#e63946');
      c.beginPath(); c.moveTo(S * 0.46, S * 0.64); c.lineTo(S * 0.46, S * 0.55); c.arc(S * 0.5, S * 0.55, S * 0.04, Math.PI, 0); c.lineTo(S * 0.54, S * 0.64); c.closePath(); paper('#6b4a2e');
      for (const [x, y] of [[0.47, 0.32], [0.27, 0.4], [0.69, 0.4]]) rect(x, y, 0.035, 0.05, '#4a3a5a');
      hill(0.8, 0.03, 2, '#6fa860'); tree(0.12, 0.9, 0.12, '#5a9450'); tree(0.9, 0.92, 0.13, '#4f8a46');
    } },
    { name: 'Le petit train', draw() {
      sky('#a0d2eb', '#f6f3e4'); disc(0.85, 0.15, 0.06, '#ffd166');
      hill(0.42, 0.06, 1.2, '#9fc68a'); hill(0.55, 0.04, 2.8, '#86b874');
      rect(0, 0.72, 1, 0.03, '#8b6a4e'); for (let k = 0; k < 14; k++) rect(k * 0.075, 0.745, 0.03, 0.025, '#6b4a2e');
      const wagon = (x, col) => { rect(x, 0.61, 0.16, 0.1, col); rect(x + 0.02, 0.63, 0.05, 0.04, '#fff3c4'); rect(x + 0.09, 0.63, 0.05, 0.04, '#fff3c4'); disc(x + 0.04, 0.72, 0.02, '#3a3a3a'); disc(x + 0.12, 0.72, 0.02, '#3a3a3a'); };
      wagon(0.08, '#457b9d'); wagon(0.26, '#e9c46a');
      rect(0.44, 0.57, 0.2, 0.14, '#e63946'); rect(0.44, 0.52, 0.08, 0.06, '#1d3557'); rect(0.58, 0.5, 0.035, 0.07, '#333333');
      poly([[0.64, 0.71], [0.7, 0.71], [0.64, 0.63]], '#1d3557'); disc(0.48, 0.72, 0.025, '#3a3a3a'); disc(0.6, 0.72, 0.025, '#3a3a3a');
      cloud(0.62, 0.42, 0.025); cloud(0.68, 0.33, 0.032); cloud(0.76, 0.24, 0.04);
      hill(0.85, 0.02, 0.5, '#6fa45f');
    } },
  ];
  function paint(index, size) { // returns a canvas with painting `index` at size×size
    const cv = (typeof OffscreenCanvas !== 'undefined') ? new OffscreenCanvas(size, size) : Object.assign(document.createElement('canvas'), { width: size, height: size });
    c = cv.getContext('2d'); S = size; PAINTINGS[index].draw(); return cv;
  }
  root.PAINTINGS = { list: PAINTINGS, paint };
})(window);
