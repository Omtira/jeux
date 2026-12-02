// PROTOTYPE - NOT FOR PRODUCTION
// Question: Un joueur de tout âge prend-il plaisir à chercher, et l'animation de l'ombre récompense-t-elle assez pour donner envie de remplir le livre ?
// Date: 2026-12-02
// The 20 silhouettes. Each is drawn either as its seven pieces (pc) or as an outline; either way
// prove.js solves it again from its shadow alone and writes the solution it finds to solutions.js.
(function () {
  'use strict';
  const NAMED = {
    L: { d: [[0, 0], [4, 0], [2, 2]], u: [[2, 0], [4, 2], [0, 2]], l: [[2, 0], [2, 4], [0, 2]], r: [[0, 0], [0, 4], [2, 2]] },
    M: { tl: [[0, 0], [2, 0], [0, 2]], tr: [[0, 0], [2, 0], [2, 2]], br: [[2, 0], [2, 2], [0, 2]], bl: [[0, 0], [2, 2], [0, 2]] },
    S: { d: [[0, 0], [2, 0], [1, 1]], u: [[1, 0], [2, 1], [0, 1]], l: [[1, 0], [1, 2], [0, 1]], r: [[0, 0], [0, 2], [1, 1]] },
    Q: { q: [[1, 0], [2, 1], [1, 2], [0, 1]] },
    P: { hR: [[0, 0], [2, 0], [3, 1], [1, 1]], hL: [[1, 0], [3, 0], [2, 1], [0, 1]], vD: [[0, 0], [1, 1], [1, 3], [0, 2]], vU: [[0, 1], [1, 0], [1, 2], [0, 3]] },
  };
  const pc = (t, o, x, y) => NAMED[t][o].map(p => [p[0] + x, p[1] + y]);
  const pieces = list => { const polys = list.map(a => pc(...a)); polys.ref = list; return polys; }; // ref: the pieces as drawn

  const THEMES = ['Formes et objets', 'Animaux', 'Bateaux et voyages', 'Personnages'];
  const LIST = [
    // ---- Formes et objets
    { name: 'Le carré', anim: { sway: 4 }, theme: 0, polys: pieces([['L', 'd', 0, 0], ['L', 'r', 0, 0], ['M', 'br', 2, 2], ['S', 'l', 3, 0], ['Q', 'q', 2, 1], ['S', 'u', 1, 2], ['P', 'hL', 0, 3]]) },
    { name: 'La maison', anim: { parts: [{ box: [1.5, -3.5, 4.5, -0.6], kind: 'float', amp: 0.5 }] }, theme: 0, polys: pieces([['L', 'u', 0, 0], ['L', 'd', 0, 2], ['M', 'bl', 0, 2], ['S', 'l', 3, 2], ['S', 'u', 2, 3], ['P', 'vD', 3, -1], ['Q', 'q', 2, -3]]) },
    { name: 'Le cœur', anim: { beat: 0.06 }, theme: 0, polys: [[[0, 2], [2, 0], [3, 1], [4, 0], [6, 2], [3, 5]]] },
    { name: 'Le grand triangle', anim: { sway: 5 }, theme: 0, polys: [[[0, 0], [8, 0], [4, 4]]] },
    { name: 'Le sapin', anim: { parts: [{ box: [1.5, -1.5, 4.5, 0.9], kind: 'beat', amp: 0.25 }], sway: 2 }, theme: 0, polys: [[[3, -1], [4, 0], [3, 1], [2, 0]], [[3, 1], [5, 3], [1, 3]], [[2, 3], [4, 3], [6, 5], [0, 5]], [[2, 5], [4, 5], [3, 6], [1, 6]]] },
    // ---- Animaux
    { name: 'Le chat', anim: { parts: [{ box: [4, 3.5, 6, 7], kind: 'wiggle', pivot: [4, 6.5], amp: 14 }] }, theme: 1, polys: pieces([['Q', 'q', 1, 1], ['S', 'r', 1, 0], ['S', 'l', 2, 0], ['L', 'r', 2, 3], ['L', 'l', 0, 3], ['M', 'br', 2, 5], ['P', 'vU', 4, 4]]) },
    { name: 'Le lapin', anim: { parts: [{ box: [3, -0.5, 5.5, 2.1], kind: 'wiggle', pivot: [4, 2.2], amp: 9 }] }, theme: 1, polys: pieces([['P', 'vU', 3, 0], ['S', 'r', 4, 0], ['Q', 'q', 3, 2], ['L', 'u', 3, 3], ['L', 'd', 3, 5], ['M', 'bl', 3, 5], ['S', 'l', 6, 5]]) },
    { name: 'Le poisson', anim: { parts: [{ box: [4.4, -0.5, 6.5, 4.5], kind: 'wiggle', pivot: [4, 2], amp: 12 }, { box: [-2.5, 0.5, 0, 3.5], kind: 'float', amp: 0.6 }], bob: 0.12 }, theme: 1, polys: pieces([['L', 'l', 0, 0], ['L', 'r', 2, 0], ['M', 'br', 4, 0], ['S', 'd', 4, 2], ['S', 'l', 5, 2], ['P', 'hR', 2, 0], ['Q', 'q', -2, 1]]) },
    { name: 'Le canard', anim: { parts: [{ box: [-1, -3, 3, 0.2], kind: 'wiggle', pivot: [1.5, 0.5], amp: 7 }], bob: 0.15 }, theme: 1, polys: pieces([['L', 'd', 1, 3], ['L', 'u', 2, 1], ['P', 'vU', 1, 0], ['Q', 'q', 1, -2], ['S', 'l', 0, -2], ['S', 'd', 5, 2], ['M', 'br', 3, 3]]) },
    { name: 'La tortue', anim: { parts: [{ box: [4.2, 0.5, 6.5, 3.5], kind: 'wiggle', pivot: [4, 2], amp: 10 }] }, theme: 1, polys: pieces([['L', 'l', 0, 0], ['L', 'r', 2, 0], ['Q', 'q', 4, 1], ['S', 'd', 2, 0], ['S', 'u', 2, 3], ['P', 'hL', -2, 1], ['M', 'bl', 0, 2]]) },
    // ---- Bateaux et voyages
    { name: 'Le bateau', anim: { rock: [4, 4, 5], bob: 0.12 }, theme: 2, polys: [[[0, 2], [8, 2], [6, 4], [2, 4]], [[4, 0], [4, 2], [6, 2]], [[4, 0], [4, 2], [2, 2]]] },
    { name: 'Le voilier', anim: { rock: [2, 6, 4], bob: 0.1 }, theme: 2, polys: [[[0, 5], [4, 5], [3, 6], [1, 6]], [[2, 0], [2, 5], [7, 5]], [[2, 4], [2, 5], [1, 5]]] },
    { name: 'La montgolfière', anim: { bob: 0.35 }, theme: 2, polys: [[[1, 0], [3, 0], [4, 1], [4, 3], [2, 5], [0, 3], [0, 1]], [[1, 5], [3, 5], [2, 6]]] },
    { name: 'Le cerf-volant', anim: { rock: [2, 0, 6], parts: [{ box: [0.5, 4.2, 5, 10], kind: 'wiggle', pivot: [2.5, 4.2], amp: 10 }] }, theme: 2, polys: pieces([['L', 'u', 0, 0], ['L', 'd', 0, 2], ['P', 'vD', 2, 4], ['S', 'l', 1, 5], ['S', 'r', 3, 5], ['M', 'tl', 2, 7], ['Q', 'q', -1, 0]]) },
    { name: 'La fusée', anim: { bob: 0.3, shake: 0.03 }, theme: 2, polys: [[[2, -1], [3, 0], [3, 1], [1, 1], [1, 0]], [[1, 1], [3, 1], [3, 7], [1, 7]], [[1, 6], [1, 7], [0, 7]], [[3, 6], [3, 7], [4, 7]]] },
    // ---- Personnages
    { name: 'La danseuse', anim: { rock: [3, 8, 6] }, theme: 3, polys: pieces([['Q', 'q', 2, 0], ['S', 'l', 1, 0], ['S', 'r', 4, 0], ['L', 'd', 1, 2], ['L', 'u', 1, 4], ['M', 'tl', 2, 6], ['P', 'hR', 4, 6]]) },
    { name: 'Le marcheur', anim: { parts: [{ box: [3.8, 2, 6, 5], kind: 'wiggle', pivot: [4.6, 2.6], amp: 16 }, { box: [-1.5, 1.8, 1, 4.2], kind: 'wiggle', pivot: [1, 2.3], amp: -12 }], bob: 0.08 }, theme: 3, polys: pieces([['Q', 'q', 2, 0], ['L', 'd', 1, 2], ['L', 'u', 1, 4], ['P', 'vU', 4, 2], ['M', 'tr', -1, 2], ['S', 'u', 5, 5], ['S', 'u', -1, 5]]) },
    { name: "L'enfant assis", anim: { parts: [{ box: [0.5, -1.5, 3.5, 2.1], kind: 'wiggle', pivot: [2, 2], amp: 8 }] }, theme: 3, polys: pieces([['Q', 'q', 1, 0], ['S', 'u', 1, -1], ['L', 'l', 0, 2], ['L', 'u', 2, 4], ['S', 'r', 2, 4], ['M', 'tr', 2, 2], ['P', 'hR', 5, 5]]) },
    { name: 'Le coureur', anim: { parts: [{ box: [6.8, -0.5, 9.5, 2.1], kind: 'wiggle', pivot: [7, 2], amp: 16 }], bob: 0.15 }, theme: 3, polys: pieces([['Q', 'q', 4, 0], ['L', 'd', 3, 2], ['L', 'u', 3, 4], ['M', 'bl', 7, 0], ['P', 'hL', 0, 2], ['S', 'u', 7, 5], ['S', 'u', 1, 5]]) },
    { name: 'Le bonhomme de neige', anim: { parts: [{ box: [2.8, 1.5, 6.5, 3.2], kind: 'wiggle', pivot: [2.5, 2.5], amp: -14 }] }, theme: 3, polys: pieces([['Q', 'q', 1, 0], ['S', 'u', 1, -1], ['L', 'l', 0, 2], ['L', 'r', 2, 2], ['P', 'hR', 2, 2], ['M', 'tl', 0, 2], ['S', 'd', 1, 6]]) },
  ];

  const api = { NAMED, THEMES, LIST, pc };
  if (typeof module !== 'undefined') module.exports = api; else window.FIGURES = api;
})();
