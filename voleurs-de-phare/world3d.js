// PROTOTYPE - NOT FOR PRODUCTION
// Question: Avancer ensemble d'ombre en ombre sous le faisceau du phare donne-t-il envie de préparer un plan à plusieurs ?
// Date: 2026-12-26
// Le monde en 3D : l'île, les personnages, la lumière. Il lit l'état de la partie et ne le change jamais.
// Une case de la carte = 1 unité ; x de la carte = x, y de la carte = z, la hauteur = y.
(function (root) {
  const THREE = root.THREE, SIM = root.SIM, PLAN = root.PLAN, { C, HERO } = root.ART, { W, H, tile } = SIM;
  const CHEAP = new URLSearchParams(location.search).get('render') === 'cheap';
  THREE.ColorManagement.enabled = false;
  const rgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  const grain = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); }; // un décor fixe, sans hasard de jeu
  const [TX, TZ] = PLAN.tower, LAMP_Y = 7.55, MAXL = 14;

  // ---- La lumière : une seule recette pour tout ce qui est solide ---------------------------------
  const U = {
    uTime: { value: 0 }, uMask: { value: null }, uBeam: { value: new THREE.Vector4(1, 0, 0.2, 30) }, uOn: { value: 1 }, uNight: { value: 1 },
    uL: { value: Array.from({ length: MAXL }, () => new THREE.Vector4()) }, uLC: { value: Array.from({ length: MAXL }, () => new THREE.Vector3()) }, uFog: { value: new THREE.Vector2(60, 90) }, uSway: { value: 1 },
  };
  const VERT = `
    attribute vec3 color; varying vec3 vC, vN, vP; uniform float uTime, uSway;
    void main() {
      vec3 p = position, n = normal; vC = color;
      #ifdef USE_INSTANCING
        vec4 w = instanceMatrix * vec4(p, 1.0); n = mat3(instanceMatrix) * n;
        #ifdef SWAY
          w.x += sin(uTime * 1.4 + instanceMatrix[3].x + instanceMatrix[3].z) * 0.05 * p.y * uSway;
        #endif
        w = modelMatrix * w;
      #else
        vec4 w = modelMatrix * vec4(p, 1.0);
      #endif
      vP = w.xyz; vN = normalize(mat3(modelMatrix) * n); gl_Position = projectionMatrix * viewMatrix * w;
    }`;
  const FRAG = `
    precision highp float; varying vec3 vC, vN, vP; uniform float uTime, uOn, uNight, uAlpha, uGlow; uniform vec3 uRim; uniform vec4 uBeam; uniform vec2 uFog; uniform sampler2D uMask;
    uniform vec4 uL[${MAXL}]; uniform vec3 uLC[${MAXL}];
    void main() {
      if (uAlpha < 0.99 && mod(floor(gl_FragCoord.x) + 2.0 * mod(floor(gl_FragCoord.y), 2.0), 4.0) / 4.0 >= uAlpha) discard;
      vec3 n = normalize(vN), base = vC, view = normalize(cameraPosition - vP);
      #ifdef WATER
        float w = sin(vP.x * 1.3 + vP.z * 3.4 + uTime * 0.9) + sin(vP.z * 4.6 - vP.x * 1.1 - uTime * 1.2) + sin(vP.x * 2.1 - vP.z * 1.3 + uTime * 0.6);
        base = mix(base, base * 1.45 + vec3(0.0, 0.03, 0.04), smoothstep(1.5, 1.7, w));
      #endif
      vec2 at = vP.xz + n.xz * 0.28; vec4 m = texture2D(uMask, at / vec2(${W}.0, ${H}.0)); bool inside = at.x > 0.0 && at.y > 0.0 && at.x < ${W}.0 && at.y < ${H}.0;
      float shelter = inside ? smoothstep(0.35, 0.65, m.r) : 0.0; if (vP.y > 1.0 && n.y > 0.5) shelter = 0.0;
      vec3 light = vec3(0.46, 0.52, 0.60) * (0.62 + 0.38 * n.y) + vec3(0.40, 0.44, 0.50) * max(dot(n, normalize(vec3(-0.5, 0.8, 0.45))), 0.0);
      if (inside && vP.y < 0.12 && vP.y > -0.1) light *= mix(0.5, 1.0, m.g);
      light *= mix(1.0, 0.66, shelter * uOn); light *= uNight;
      vec2 d = vP.xz - vec2(${TX.toFixed(1)}, ${TZ.toFixed(1)}); float far = length(d); vec2 u = d / max(far, 0.01);
      float ray = (1.0 - smoothstep(uBeam.z * 0.94, uBeam.z * 1.04, abs(u.x * uBeam.y - u.y * uBeam.x))) * step(far, uBeam.w) * uOn;
      vec3 warm = vec3(1.65, 1.04, 0.38) * ray * (1.0 - shelter) * mix(1.0, 0.45, far / uBeam.w) * (0.55 + 0.45 * max(dot(n, normalize(vec3(-u.x, 0.45, -u.y))), 0.0));
      for (int i = 0; i < ${MAXL}; i++) { float r = uL[i].z; if (r <= 0.0) continue; float q = distance(vP.xz, uL[i].xy) / r; if (q < 1.0) warm += uLC[i] * uL[i].w * ((1.0 - q) * 0.85 + 0.3 * (1.0 - smoothstep(0.9, 1.0, q))); }
      
      #ifdef FOLK
        warm = min(warm, vec3(1.0)); vec3 col = base * (light + warm * 0.75);
      #else
        vec3 col = base * light + warm * (mix(base, vec3(dot(base, vec3(0.3, 0.5, 0.2))), 0.65) + 0.1);
      #endif
      col = col / (1.0 + 0.22 * max(max(col.r, col.g), col.b)) * 1.12; col += base * uGlow + uRim * pow(1.0 - max(dot(n, view), 0.0), 2.5);
      float z = distance(cameraPosition, vP); col = mix(col, vec3(0.03, 0.08, 0.15) * (0.4 + 0.6 * uNight), smoothstep(uFog.x, uFog.y, z));
      gl_FragColor = vec4(col, 1.0);
    }`;
  function paint(o = {}) {
    return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, defines: o.defines || {}, uniforms: { ...U, uAlpha: { value: 1 }, uGlow: { value: o.glow || 0 }, uRim: { value: new THREE.Vector3(...(o.rim || [0, 0, 0])) } } });
  }

  // ---- Assembler des formes simples en un seul objet -----------------------------------------------
  const flat = g => (g.index ? g.toNonIndexed() : g).attributes.position.array;
  const SHAPE = { box: flat(new THREE.BoxGeometry(1, 1, 1)), cyl: flat(new THREE.CylinderGeometry(0.5, 0.5, 1, 10)), taper: flat(new THREE.CylinderGeometry(0.36, 0.5, 1, 10)), bell: flat(new THREE.CylinderGeometry(0.2, 0.5, 1, 10)), cone: flat(new THREE.ConeGeometry(0.5, 1, 10)), ball: flat(new THREE.IcosahedronGeometry(0.5, 1)), rock: flat(new THREE.IcosahedronGeometry(0.5, 0)), gem: flat(new THREE.OctahedronGeometry(0.5, 0)), ring: flat(new THREE.TorusGeometry(0.42, 0.08, 5, 14)), tower: flat(new THREE.CylinderGeometry(0.5, 0.5, 1, 28)), roof: flat(new THREE.ConeGeometry(0.5, 1, 28)), tri: flat(new THREE.CylinderGeometry(0.5, 0.5, 1, 3)) };
  const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), eu = new THREE.Euler(), va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  class Bag {
    constructor() { this.p = []; this.n = []; this.c = []; }
    add(shape, col, x, y, z, sx, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0, skip = null) {
      const a = typeof shape === 'string' ? SHAPE[shape] : shape, k = Array.isArray(col) ? col : rgb(col); m4.compose(va.set(x, y, z), qt.setFromEuler(eu.set(rx, ry, rz)), vb.set(sx, sy, sz)).elements.slice(); const m = m4.clone();
      for (let i = 0; i < a.length; i += 9) {
        va.set(a[i], a[i + 1], a[i + 2]).applyMatrix4(m); vb.set(a[i + 3], a[i + 4], a[i + 5]).applyMatrix4(m); vc.set(a[i + 6], a[i + 7], a[i + 8]).applyMatrix4(m);
        const nn = e1.subVectors(vb, va).cross(e2.subVectors(vc, va)).normalize(); if (skip && skip(nn)) continue;
        for (const v of [va, vb, vc]) { this.p.push(v.x, v.y, v.z); this.n.push(nn.x, nn.y, nn.z); this.c.push(k[0], k[1], k[2]); }
      }
      return this;
    }
    geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.computeBoundingSphere(); return g; }
  }
  const tint = (h, k) => rgb(h).map(v => Math.min(1, v * k));
  const bag = list => { const b = new Bag(); for (const a of list) b.add(...a); return b.geometry(); };

  // ---- Les personnages : tournés vers +x, les pieds à 0 ---------------------------------------------
  const EYES = (x, y, w = 0.075) => [['box', C.ink, x, y, -w, 0.03, 0.07, 0.045], ['box', C.ink, x, y, w, 0.03, 0.07, 0.045]];
  const LEG = (col, h, w = 0.13) => [['box', col, 0, -h / 2, 0, w, h, w], ['box', C.ink, 0.04, -h + 0.04, 0, w + 0.1, 0.09, w + 0.03]];
  const ARM = (col, hand, l = 0.36, w = 0.12) => [['box', col, 0, -l / 2, 0, w, l, w], ['ball', hand, 0, -l, 0, 0.14]];
  const BODY = {
    meche: { hip: 0.3, gap: 0.1, leg: LEG('#1c4a52', 0.3), sh: [0.72, 0.21], arm: ARM('#2fa596', '#f3cda8'),
      body: [['bell', HERO.meche, 0, 0.55, 0, 0.72, 0.62, 0.72], ['ball', HERO.meche, -0.03, 0.98, 0, 0.56, 0.54, 0.56], ['cone', HERO.meche, -0.16, 1.24, 0, 0.3, 0.3, 0.3, 0, 0, 0.7], ['ball', '#f3cda8', 0.1, 0.96, 0, 0.42, 0.4, 0.42], ...EYES(0.305, 0.98), ['box', '#7a3f2a', 0.2, 1.1, 0, 0.18, 0.08, 0.34], ['ball', '#7a3f2a', -0.3, 0.8, 0.02, 0.2], ['ball', '#7a3f2a', -0.36, 0.64, 0.02, 0.17], ['ball', '#7a3f2a', -0.38, 0.5, 0.02, 0.14], ['ball', C.amber, -0.38, 0.41, 0.02, 0.09], ['cyl', C.cream, 0.02, 0.8, 0, 0.36, 0.06, 0.36]],
      hold: [['cyl', C.cream, 0.14, -0.34, 0, 0.04, 0.34, 0.04, 0, 0, 1.4], ['box', C.cream, 0.3, -0.27, 0, 0.04, 0.12, 0.04]] },
    bosco: { hip: 0.32, gap: 0.17, leg: LEG('#33405c', 0.32, 0.2), sh: [0.86, 0.42], arm: ARM(HERO.bosco, '#e8b48a', 0.46, 0.2),
      body: [['box', HERO.bosco, 0, 0.62, 0, 0.5, 0.62, 0.74], ['box', '#a8521f', 0, 0.52, 0, 0.51, 0.09, 0.75], ['box', '#a8521f', 0, 0.72, 0, 0.51, 0.09, 0.75], ['box', C.ink, 0, 0.36, 0, 0.52, 0.08, 0.76], ['ball', '#e8b48a', 0.05, 1.1, 0, 0.44], ['ball', '#5a3020', 0.12, 1.0, 0, 0.4, 0.34, 0.42], ...EYES(0.26, 1.16, 0.08), ['ball', '#e8b48a', 0.28, 1.09, 0, 0.11], ['ball', '#2f6f8f', 0.02, 1.25, 0, 0.47, 0.34, 0.47], ['cyl', '#4d93b5', 0.02, 1.2, 0, 0.49, 0.09, 0.49], ['ball', C.cream, 0, 1.44, 0, 0.13]] },
    zephyr: { hip: 0.46, gap: 0.09, leg: LEG('#3a2f63', 0.46, 0.11), sh: [0.94, 0.2], arm: ARM(HERO.zephyr, '#c98d62', 0.4, 0.1),
      body: [['taper', HERO.zephyr, 0, 0.7, 0, 0.42, 0.56, 0.42], ['cyl', C.amber, 0, 0.98, 0, 0.32, 0.12, 0.32], ['box', C.amber, -0.32, 0.96, 0.03, 0.42, 0.13, 0.05, 0, 0.15, 0.25], ['box', C.amber, -0.55, 0.88, 0.07, 0.24, 0.15, 0.05, 0, 0.3, 0.5], ['ball', '#c98d62', 0.02, 1.18, 0, 0.36, 0.38, 0.36], ...EYES(0.195, 1.2), ['cyl', '#6a4fc0', 0, 1.34, 0, 0.72, 0.05, 0.72], ['taper', '#6a4fc0', 0, 1.47, 0, 0.36, 0.26, 0.36], ['cyl', C.amber, 0, 1.38, 0, 0.38, 0.05, 0.38], ['box', C.cream, -0.2, 1.62, 0.12, 0.34, 0.1, 0.04, 0, 0, -0.9]] },
    perle: { hip: 0.2, gap: 0.09, leg: LEG('#5a2a44', 0.2, 0.1), sh: [0.76, 0.2], arm: ARM(HERO.perle, '#a86a48', 0.36, 0.1),
      body: [['bell', HERO.perle, 0, 0.43, 0, 0.9, 0.6, 0.9], ['cyl', C.cream, 0, 0.16, 0, 0.92, 0.06, 0.92], ['taper', '#d9608f', 0, 0.74, 0, 0.32, 0.24, 0.34], ['ball', '#b87a56', 0.05, 1.01, 0, 0.38, 0.4, 0.38], ...EYES(0.235, 1.02), ['ball', '#3a1f33', -0.05, 1.11, 0, 0.42, 0.36, 0.42], ['ball', '#3a1f33', -0.06, 1.33, 0, 0.26], ['cyl', C.amber, -0.05, 1.24, 0, 0.16, 0.05, 0.16], ['ball', C.amber, 0.04, 0.93, 0.18, 0.06], ['ball', C.amber, 0.04, 0.93, -0.18, 0.06]],
      hold: [['tri', C.amber, 0.14, -0.4, 0, 0.42, 0.03, 0.42, Math.PI / 2, 0, 0]] },
    masque: { hip: 0.2, gap: 0.09, leg: LEG('#5a2a44', 0.2, 0.1), sh: [0.8, 0.22], arm: ARM(C.brick, '#a86a48', 0.38, 0.12),
      body: [['bell', C.brick, 0, 0.5, 0, 0.84, 0.72, 0.84], ['box', C.amber, 0.12, 0.72, 0, 0.12, 0.3, 0.05], ['ball', '#a86a48', 0.03, 1.02, 0, 0.38, 0.4, 0.38], ...EYES(0.215, 1.03), ['ball', HERO.perle, -0.18, 1.0, 0, 0.2], ['tri', C.brickDark, 0, 1.24, 0, 0.92, 0.14, 0.92, 0, Math.PI / 2, 0], ['ball', C.brickDark, 0, 1.3, 0, 0.36, 0.24, 0.36]] },
    douanier: { hip: 0.36, gap: 0.12, leg: LEG('#3b1a1e', 0.36, 0.14), sh: [0.88, 0.27], arm: ARM(C.brick, '#e2b795', 0.4, 0.14),
      body: [['taper', C.brick, 0, 0.62, 0, 0.62, 0.68, 0.62], ['box', C.cream, 0.02, 0.72, 0, 0.5, 0.1, 0.5, 0.6, 0, 0], ['box', C.amber, 0.22, 0.52, 0, 0.1, 0.09, 0.12], ['ball', '#e2b795', 0.03, 1.12, 0, 0.38, 0.38, 0.38], ...EYES(0.215, 1.15), ['box', '#4a2a1e', 0.22, 1.05, 0, 0.06, 0.05, 0.22], ['tri', C.brickDark, 0, 1.32, 0, 0.94, 0.15, 0.94, 0, Math.PI / 2, 0], ['ball', C.brickDark, 0, 1.38, 0, 0.36, 0.26, 0.36], ['ball', C.amber, 0.2, 1.37, 0, 0.09]],
      hold: [['cyl', C.brickDark, 0.1, -0.44, 0, 0.18, 0.04, 0.18], ['cyl', C.brickDark, 0.1, -0.68, 0, 0.2, 0.04, 0.2]], glow: [['cyl', '#ffd98a', 0.1, -0.56, 0, 0.15, 0.2, 0.15]] },
    vigie: { hip: 0.32, gap: 0.1, up: 0.42, leg: LEG('#3b1a1e', 0.32, 0.13), sh: [0.86, 0.25], arm: ARM('#e0a23a', '#e2b795', 0.36, 0.13), aim: true,
      stand: [['box', '#7b5c3a', 0, 0.21, 0, 0.74, 0.42, 0.74], ['box', '#a27a4d', 0, 0.4, 0, 0.78, 0.06, 0.78]],
      body: [['taper', '#e0a23a', 0, 0.6, 0, 0.56, 0.62, 0.56], ['box', C.brickDark, 0.14, 0.62, 0, 0.2, 0.5, 0.1], ['ball', '#e2b795', 0.03, 1.1, 0, 0.36, 0.38, 0.36], ...EYES(0.205, 1.12), ['taper', C.brickDark, 0, 1.44, 0, 0.4, 0.46, 0.4], ['box', C.amber, 0.14, 1.24, 0, 0.3, 0.04, 0.38], ['gem', C.amber, 0.17, 1.46, 0, 0.12]],
      hold: [['cyl', C.cream, 0.02, -0.42, -0.14, 0.11, 0.34, 0.11], ['cyl', C.cream, 0.02, -0.66, -0.14, 0.15, 0.22, 0.15]] },
    chien: { hip: 0.3, gap: 0.12, dog: true, leg: [['box', '#6d4c33', 0, -0.15, 0, 0.1, 0.3, 0.1]], sh: [0, 0], arm: null,
      body: [['box', '#9a7250', -0.05, 0.42, 0, 0.72, 0.28, 0.3], ['ball', '#9a7250', 0.24, 0.46, 0, 0.36], ['ball', '#a98059', 0.44, 0.66, 0, 0.34], ['box', '#a98059', 0.62, 0.62, 0, 0.22, 0.13, 0.15], ['ball', C.ink, 0.74, 0.65, 0, 0.08], ['cone', '#6d4c33', 0.38, 0.88, -0.1, 0.12, 0.2, 0.08], ['cone', '#6d4c33', 0.38, 0.88, 0.1, 0.12, 0.2, 0.08], ['box', C.ink, 0.585, 0.72, -0.08, 0.03, 0.05, 0.04], ['box', C.ink, 0.585, 0.72, 0.08, 0.03, 0.05, 0.04], ['cyl', C.brick, 0.31, 0.56, 0, 0.33, 0.08, 0.33, 0, 0, 0.7], ['box', '#6d4c33', -0.5, 0.62, 0, 0.08, 0.34, 0.08, 0, 0, 0.6]] },
  };
  const geo = new Map(), once = (k, f) => { if (!geo.has(k)) geo.set(k, f()); return geo.get(k); };
  function makeFigure(who, rim) { // un pantin : corps, jambes et bras qui balancent
    const d = BODY[who], mat = paint({ rim, defines: { FOLK: 1 } }), g = new THREE.Group(), in2 = new THREE.Group(), mesh = (k, list, m = mat) => new THREE.Mesh(once(who + k, () => bag(list)), m), legs = [], arms = [];
    in2.position.y = d.up || 0; g.add(in2); if (d.stand) g.add(mesh('stand', d.stand)); in2.add(mesh('body', d.body));
    for (const [x, s] of d.dog ? [[0.22, 1], [0.22, -1], [-0.32, 1], [-0.32, -1]] : [[0, 1], [0, -1]]) { const l = mesh('leg', d.leg); l.position.set(x, d.hip, s * d.gap); in2.add(l); legs.push([l, x < 0 ? -s : s]); }
    if (d.arm) for (const s of [1, -1]) { const a = new THREE.Group(); a.add(mesh('arm', d.arm)); a.position.set(0, d.sh[0], s * d.sh[1]); a.rotation.x = -s * 0.22; if (s > 0 && d.hold) { a.add(mesh('hold', d.hold)); if (d.glow) a.add(mesh('glow', d.glow, glowMat)); } in2.add(a); arms.push([a, s]); }
    return { who, g, in2, mat, legs, arms, d };
  }
  const glowMat = paint({ glow: 0.55 }), litMat = paint({ glow: 0.6 }), coldMat = paint();
  function pose(f, x, z, a, o = {}) {
    f.g.visible = true; f.g.position.set(x, 0, z); f.g.rotation.y = -a; f.mat.uniforms.uAlpha.value = o.alpha === undefined ? 1 : o.alpha; const w = o.moving ? Math.sin(o.walk) : 0, up = f.d.up || 0;
    f.in2.position.y = up + (o.moving ? Math.abs(Math.cos(o.walk)) * 0.06 : 0); f.in2.rotation.set(0, 0, 0); if (o.flat) { f.in2.position.y = 0.24; f.in2.rotation.x = Math.PI / 2; } else if (o.moving) f.in2.rotation.z = -0.07;
    for (const [l, s] of f.legs) l.rotation.z = w * s * 0.7;
    for (const [r, s] of f.arms) r.rotation.z = f.d.aim && !o.flat ? (s > 0 ? 1.5 : 0.1) : o.carry ? 2.9 : f.d.glow && s > 0 ? 0.75 + w * 0.1 : -w * s * 0.6 + (s > 0 && f.d.hold ? 0.35 : 0);
  }

  // ---- L'île -------------------------------------------------------------------------------------
  let gl, cv, cam, scene, ok = false, ratio = 1, sized = [0, 0], view2 = [1, 1], mask = null, maskKey = '';
  const bits = { lamps: [], gates: [], wheels: [], keys: [], loot: [] }, folk = new Map();
  const WALL = 1.05;
  function island() {
    const chunks = Array.from({ length: 4 }, () => new Bag()), at = y => chunks[Math.max(0, Math.min(3, y >> 4))], dock = (x, y) => y > 52 && tile(x, y) !== '~' && tile(x, y) !== '#', solid = (x, y) => tile(x, y) === '#' && x >= 0 && y >= 0 && x < W && y < H;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = tile(x, y), b = at(y), g = grain(x, y), cx = x + 0.5, cz = y + 0.5; if (k === '~' || k === 'B') continue;
      const edge = nn => nn.y < -0.5;
      if (dock(x, y)) { for (const s of [0, 1]) b.add('box', tint(C.plank, 1.25 + grain(x + s * 7, y) * 0.45), cx, -0.06, y + 0.25 + s * 0.5, 0.99, 0.12, 0.45, 0, 0, 0, edge); b.add('box', '#1a2738', cx, -0.13, cz, 1, 0.1, 1, 0, 0, 0, edge); if (tile(x, y + 1) === '~' || tile(x + 1, y) === '~' || tile(x - 1, y) === '~') b.add('cyl', '#3f342c', cx, -0.5, cz, 0.22, 0.9, 0.22); }
      const onDock = dock(x, y), grass = !onDock && ',b'.includes(k); if (!onDock) b.add('box', grass ? tint('#1f5c5a', 0.95 + g * 0.25) : tint('#24506f', 0.92 + g * 0.24), cx, -0.5, cz, 1, 1, 1, 0, 0, 0, nn => nn.y < 0.5 && !(nn.z > 0.5 && !solid(x, y + 1) && tile(x, y + 1) === '~'));
      if (!onDock && !grass && k !== '#') { b.add('box', tint('#183a55', 1), cx, 0.001, y + 0.01, 1, 0.004, 0.035, 0, 0, 0, nn => nn.y < 0.5); b.add('box', tint('#183a55', 1), x + 0.01, 0.001, cz, 0.035, 0.004, 1, 0, 0, 0, nn => nn.y < 0.5); }
      if (grass) for (let i = 0; i < 3; i++) { const a = x + 0.15 + grain(x + i * 3, y) * 0.7, c = y + 0.15 + grain(x, y + i * 5) * 0.7; b.add('cone', tint('#2f8a7c', 0.8 + grain(x + i, y) * 0.5), a, 0.09, c, 0.07, 0.2, 0.07, 0, 0, 0.3 - grain(y, i) * 0.6); }
      if (k === '#') {
        const hid = nn => nn.y < -0.5 || (nn.z > 0.5 && solid(x, y + 1)) || (nn.z < -0.5 && solid(x, y - 1)) || (nn.x > 0.5 && solid(x + 1, y)) || (nn.x < -0.5 && solid(x - 1, y));
        for (let r = 0; r < 3; r++) for (let s = 0; s < 2; s++) { const v = grain(x * 2 + s, y * 3 + r), sh = r % 2 * 0.12; b.add('box', tint('#3a6c8c', 0.78 + v * 0.38), x + 0.25 + s * 0.5, 0.16 + r * 0.32, cz, 0.5, 0.31, 1 - 0.02 * (r % 2), 0, 0, 0, nn => hid(nn) || nn.y > 0.5 || (s === 0 && nn.x > 0.5) || (s === 1 && nn.x < -0.5)); if (!solid(x, y + 1)) b.add('box', '#1b3f59', x + 0.25 + s * 0.5 + sh, 0.16 + r * 0.32, y + 1.003, 0.03, 0.3, 0.01, 0, 0, 0, nn => nn.z < 0.5); }
        b.add('box', tint('#69a9bf', 0.92 + g * 0.16), cx, WALL - 0.04, cz, solid(x + 1, y) && solid(x - 1, y) ? 1 : 1.08, 0.14, solid(x, y + 1) && solid(x, y - 1) ? 1 : 1.08);
        if (x === 0 || x === W - 1 || y === 0) { const s = x === 0 ? -1 : 1, up = y === 0 ? 1 : 0; b.add('rock', tint('#2b5068', 0.7 + g * 0.5), up ? cx : cx + s * (0.7 + g * 0.5), -0.5, up ? -0.5 - g * 0.5 : cz, 1.5 + g, 1.1 + g * 1.2, 1.5, g * 6, g * 4, 0); if (g > 0.6) b.add('rock', tint('#24455c', 0.9), up ? cx : cx + s * (1.9 + g), -0.8, up ? -2 - g : cz + g, 1.3 * g + 0.4, 1.1, 1.2, g * 9, g * 5, 0); }
      }
      if (k === 'c') { const t = (g - 0.5) * 0.12, w = 0.9; b.add('box', tint('#8a6540', 0.9 + g * 0.3), cx, 0.41, cz, w, 0.82, w, 0, t); b.add('box', tint('#b98d5b', 0.95 + g * 0.15), cx, 0.84, cz, w + 0.04, 0.06, w + 0.04, 0, t); for (const h of [0.1, 0.7]) b.add('box', '#5a3f27', cx, h, cz, w + 0.03, 0.09, w + 0.03, 0, t); for (const s of [-1, 1]) b.add('box', '#5a3f27', cx + s * 0.4, 0.4, cz, 0.09, 0.8, w + 0.05, 0, t); }
      if (k === 'L') { b.add('cyl', '#16293d', cx, 0.06, cz, 0.36, 0.12, 0.36); b.add('cyl', '#1d3650', cx, 0.8, cz, 0.09, 1.5, 0.09); b.add('cyl', '#16293d', cx, 1.52, cz, 0.36, 0.05, 0.36); b.add('cone', '#8a6a3a', cx, 2.06, cz, 0.34, 0.18, 0.34); }
      if (k === 'w') { b.add('box', '#3b6078', cx, 0.42, cz, 0.7, 0.84, 0.4); b.add('box', C.wallTop, cx, 0.86, cz, 0.78, 0.08, 0.48); }
      if (k === 'C') { for (const [i, j] of [[-1, -1], [-0.34, -1], [0.34, -1], [1, -1], [-1, 1], [-0.34, 1], [0.34, 1], [1, 1], [-1, -0.34], [-1, 0.34], [1, -0.34], [1, 0.34]]) b.add('cyl', '#a9bec6', cx + i * 0.46, 0.8, cz + j * 0.46, 0.05, 1.6, 0.05); for (const h of [0.06, 1.6]) for (const s of [-1, 1]) { b.add('box', '#6f8792', cx, h, cz + s * 0.46, 1.02, 0.09, 0.09); b.add('box', '#6f8792', cx + s * 0.46, h, cz, 0.09, 0.09, 1.02); } }
    }
    // le phare
    const t = chunks[0], band = (y0, y1, r, col) => t.add('tower', col, TX, (y0 + y1) / 2, TZ, r * 2, y1 - y0, r * 2);
    band(0, 0.5, 2.75, '#3f7590'); band(0.5, 0.62, 2.85, '#69a9bf'); for (let i = 0; i < 6; i++) { const r = 2.05 - i * 0.11; band(0.62 + i, 1.62 + i, r, i % 2 ? C.brick : C.cream); band(1.58 + i, 1.66 + i, r + 0.03, i % 2 ? C.brickDark : '#d8c9a3'); }
    band(6.62, 6.82, 2.05, C.brickDark); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; t.add('cyl', '#c9d6d8', TX + Math.cos(a) * 1.95, 7.02, TZ + Math.sin(a) * 1.95, 0.05, 0.42, 0.05); } t.add('ring', '#c9d6d8', TX, 7.24, TZ, 4.64, 4.64, 0.5, Math.PI / 2);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; t.add('cyl', C.ink, TX + Math.cos(a) * 1.05, LAMP_Y, TZ + Math.sin(a) * 1.05, 0.08, 1.5, 0.08); } t.add('roof', C.brickDark, TX, 8.85, TZ, 2.9, 1.1, 2.9); t.add('ball', C.amber, TX, 9.5, TZ, 0.3);
    t.add('box', '#16293d', TX, 0.95, TZ + 2.0, 1.5, 1.9, 0.5); t.add('box', C.amber, TX, 1.95, TZ + 2.02, 1.7, 0.12, 0.56); for (const s of [-1, 1]) t.add('box', C.amber, TX + s * 0.8, 0.95, TZ + 2.02, 0.12, 1.95, 0.56); for (const [y, s] of [[3.1, -0.3], [5.1, 0.35]]) t.add('box', '#ffd98a', TX + s, y, TZ + 1.78, 0.34, 0.55, 0.2);
    // les montants des passages
    const post = (x, z) => { const b = at(z | 0); b.add('box', '#7a5a34', x, 0.72, z, 0.16, 1.44, 0.24); b.add('box', C.amber, x, 1.46, z, 0.22, 0.07, 0.3); };
    for (const y of [41.5, 18.5, 11.5]) for (const x of [8.04, 9.96]) post(x, y); for (const x of [7.5, 10.5]) for (const z of [24.02, 24.98]) post(x, z);
    // la barque
    const hull = new THREE.Shape(); [[-1.85, -1.0], [1.85, -1.0], [1.95, 0.1], [1.3, 0.9], [0, 1.45], [-1.3, 0.9], [-1.95, 0.1]].forEach(([a, b], i) => i ? hull.lineTo(a, b) : hull.moveTo(a, b)); const hg = flat(new THREE.ExtrudeGeometry(hull, { depth: 1, bevelEnabled: false })), s = chunks[3];
    s.add(hg, '#6d452c', 9, 0.02, 62.0, 1, 1, 0.55, Math.PI / 2); s.add(hg, '#a9744a', 9, 0.03, 62.0, 0.9, 0.9, 0.05, Math.PI / 2); for (const [x, z, a, l] of [[7.1, 61.6, 1.62, 1.3], [10.9, 61.6, 1.52, 1.3], [7.75, 62.55, -0.89, 1.0], [10.25, 62.55, 0.89, 1.0]]) s.add('box', C.cream, x, 0.14, z, l, 0.26, 0.1, 0, a); for (const [x, r] of [[8.32, 0.4], [9.68, -0.4]]) s.add('box', C.cream, x, 0.14, 63.15, 1.5, 0.26, 0.1, 0, -r); s.add('box', '#5b3a26', 9, 0.12, 61.95, 3.4, 0.08, 0.3); s.add('cyl', '#5b3a26', 9, 0.9, 63.0, 0.1, 1.8, 0.1); s.add('box', C.cream, 9, 1.62, 63.0, 1.7, 0.16, 0.16);
    for (const [x, z, r] of [[-3, 57, 1.8], [21, 59, 2.2], [3, 66, 1.4], [16.5, 67, 1.8], [-5, 40, 2], [23, 34, 2.4], [-4, 18, 1.7], [22.5, 10, 2]]) s.add('rock', '#234358', x, -0.7, z, r * 1.4, r, r * 1.3, r, r * 2, 0);
    const m = paint(); chunks.forEach(c => scene.add(new THREE.Mesh(c.geometry(), m)));
    // la mer
    const sea = new Bag(); sea.add('box', '#123a56', 9, -1.05, 30, 220, 0.5, 220, 0, 0, 0, nn => nn.y < 0.5); scene.add(new THREE.Mesh(sea.geometry(), paint({ defines: { WATER: 1 } })));
    // les buissons
    const spots = []; PLAN.rows.forEach((r, y) => [...r].forEach((k, x) => { if (k === 'b') spots.push([x, y]); }));
    const bush = new THREE.InstancedMesh(bag([['ball', '#2a8078', -0.2, 0.28, 0.05, 0.62, 0.56, 0.6], ['ball', '#349488', 0.2, 0.32, -0.06, 0.62, 0.64, 0.6], ['ball', '#46ab98', 0.02, 0.5, 0.02, 0.52, 0.44, 0.5], ['ball', '#25716c', 0.05, 0.2, 0.28, 0.6, 0.42, 0.4], ['ball', '#8fe0c0', 0.24, 0.6, 0.1, 0.1], ['ball', '#8fe0c0', -0.2, 0.52, 0.22, 0.09]]), paint({ defines: { SWAY: 1 } }), spots.length);
    spots.forEach(([x, y], i) => bush.setMatrixAt(i, m4.compose(va.set(x + 0.5, 0, y + 0.5), qt.setFromEuler(eu.set(0, grain(x, y) * 6, 0)), vb.setScalar(1.05)))); bush.frustumCulled = false; scene.add(bush);
  }
  function movers() {
    SIM.LAMPS.forEach(([x, y]) => { const m = new THREE.Mesh(once('bulb', () => bag([['taper', '#ffd27a', 0, 0, 0, 0.4, 0.42, 0.4, Math.PI]])), litMat); m.position.set(x + 0.5, 1.74, y + 0.5); scene.add(m); bits.lamps.push(m); });
    const wood = paint(), leaf = (col, w, side) => { const b = new Bag(); for (let i = 0; i < 4; i++) b.add('box', tint(col, 0.9 + (i % 2) * 0.2), side * (i + 0.5) * w / 4, 0.55, 0, w / 4 - 0.015, 1.1, 0.12); for (const h of [0.22, 0.86]) b.add('box', C.amber, side * w / 2, h, 0, w, 0.08, 0.16); return b.geometry(); };
    const door = (x, z, ry, col, w, side, n, swing) => { const g = new THREE.Group(), m = new THREE.Mesh(leaf(col, w, side), wood); g.position.set(x, 0, z); g.rotation.y = ry; g.add(m); scene.add(g); bits.gates.push({ m, n, swing, k: 0 }); };
    door(8.08, 41.5, 0, '#8d6a3f', 0.92, 1, 0, 1.75); door(9.92, 41.5, 0, '#8d6a3f', 0.92, -1, 0, -1.75); door(8.08, 18.5, 0, '#a3452f', 0.92, 1, 1, 1.75); door(9.92, 18.5, 0, '#a3452f', 0.92, -1, 1, -1.75);
    door(7.5, 24.04, -Math.PI / 2, '#8d6a3f', 0.92, 1, 3, 1.6); door(10.5, 24.04, -Math.PI / 2, '#8d6a3f', 0.92, 1, 4, -1.6);
    const h = new Bag(); for (let i = 0; i < 7; i++) { h.add('box', '#a9bec6', -0.84 + i * 0.28, 0.62, 0, 0.08, 1.24, 0.08); h.add('cone', '#a9bec6', -0.84 + i * 0.28, 1.32, 0, 0.12, 0.18, 0.12); } for (const y of [0.3, 0.85]) h.add('box', '#7f97a1', 0, y, 0, 1.8, 0.08, 0.1); bits.herse = new THREE.Mesh(h.geometry(), wood); bits.herse.position.set(9, 0, 11.5); scene.add(bits.herse);
    const wheel = new Bag(); wheel.add('ring', C.amber, 0, 0, 0, 0.8); for (let i = 0; i < 3; i++) wheel.add('box', '#ffdc9a', 0, 0, 0, 0.92, 0.07, 0.07, 0, 0, i * Math.PI / 3); wheel.add('cyl', C.brickDark, 0, 0, 0.05, 0.18, 0.14, 0.18, Math.PI / 2); const wg = wheel.geometry(); for (const n of [2, 3]) { const t = SIM.THINGS[n], m = new THREE.Mesh(wg, paint({ glow: 0.25 })); m.position.set(t.x, 0.98, t.y + 0.3); scene.add(m); bits.wheels.push(m); }
    const key = bag([['ring', C.amber, -0.16, 0, 0, 0.36], ['box', C.amber, 0.14, 0, 0, 0.4, 0.08, 0.08], ['box', C.amber, 0.22, -0.09, 0, 0.07, 0.14, 0.07], ['box', C.amber, 0.32, -0.07, 0, 0.06, 0.12, 0.07]]), box = bag([['box', '#b9793f', 0, 0, 0, 0.56, 0.4, 0.42], ['box', C.amber, 0, 0.02, 0, 0.6, 0.08, 0.46], ['box', C.amber, 0, 0.02, 0, 0.1, 0.44, 0.46]]);
    for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(key, glowMat); scene.add(m); bits.keys.push(m); } for (let i = 0; i < SIM.LOOT.length; i++) { const m = new THREE.Mesh(box, paint({ glow: 0.35 })); scene.add(m); bits.loot.push(m); }
    bits.lens = new THREE.Mesh(bag([['gem', '#dff6ee', 0, 0, 0, 0.62, 0.8, 0.62], ['cyl', C.amber, 0, 0, 0, 0.62, 0.08, 0.62]]), litMat); scene.add(bits.lens); bits.glass = new THREE.Mesh(bag([['tower', '#ffcf7a', 0, 0, 0, 1.9, 1.4, 1.9]]), litMat); bits.glass.position.set(TX, LAMP_Y, TZ); scene.add(bits.glass);
    // le faisceau dans l'air
    const p = [], q = [], n = 6; for (const s of [1, -1]) for (const h of [-1, 1]) for (let i = 0; i < n; i++) { const e = j => [s * 17, h * 0.9 - 4.6, s * 17 * (j / n * 2 - 1)]; for (const v of [[0, 0, 0], e(i), e(i + 1)]) { p.push(...v); q.push(v[0] ? 0 : 1); } }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); bg.setAttribute('k', new THREE.Float32BufferAttribute(q, 1));
    bits.air = new THREE.Mesh(bg, new THREE.ShaderMaterial({ uniforms: { uW: { value: 0.2 } }, vertexShader: 'attribute float k; varying float v; uniform float uW; void main() { v = k; vec3 p = position; p.z *= uW; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }', fragmentShader: 'precision mediump float; varying float v; void main() { gl_FragColor = vec4(vec3(1.0, 0.78, 0.42) * (0.03 + 0.42 * v * v), 1.0); }', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); bits.air.position.set(TX, LAMP_Y, TZ); bits.air.frustumCulled = false; bits.air.renderOrder = 5; scene.add(bits.air);
  }
  function bake(len, reach) { // où le faisceau ne passe pas (rouge), et le pied des murs (vert) ; le même calcul que les règles
    const key = len + '/' + reach; if (key === maskKey) return; maskKey = key; const k = 10, w = W * k, h = H * k, d = new Uint8Array(w * h * 4), wall = (a, b) => '#cT'.includes(tile(a, b));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = (x + 0.5) / k, b = (y + 0.5) / k, i = (y * w + x) * 4, in1 = wall(a, b); let ao = 1; if (!in1) for (const [r, v] of [[0.12, 0.35], [0.26, 0.2], [0.42, 0.12]]) if (wall(a - r, b) || wall(a + r, b) || wall(a, b - r) || wall(a, b + r)) ao -= v; d[i] = !in1 && Math.hypot(a - TX, b - TZ) < reach && SIM.sheltered(a, b, len) ? 255 : 0; d[i + 1] = ao * 255; d[i + 3] = 255; }
    if (mask) mask.dispose(); mask = new THREE.DataTexture(d, w, h); mask.magFilter = mask.minFilter = THREE.LinearFilter; mask.needsUpdate = true; U.uMask.value = mask;
  }

  // ---- Ce qui se dessine au sol : regards, ombres, cercles ----------------------------------------------
  function sheet(max, attrs, vs, fs, order) {
    const g = new THREE.BufferGeometry(), a = { position: new THREE.BufferAttribute(new Float32Array(max * 3), 3) }; for (const [k, n] of attrs) a[k] = new THREE.BufferAttribute(new Float32Array(max * n), n); for (const k in a) { a[k].setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a[k]); }
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = order; scene.add(m);
    return { n: 0, max, start() { this.n = 0; }, put(x, y, z, ...v) { if (this.n >= max) return; const i = this.n++; a.position.setXYZ(i, x, y, z); let j = 0; for (const [k, n] of attrs) { for (let q = 0; q < n; q++) a[k].array[i * n + q] = v[j++]; } }, end() { g.setDrawRange(0, this.n); for (const k in a) a[k].needsUpdate = true; } };
  }
  let sight, rings;
  function ground() {
    sight = sheet(3 * 30 * 16, [['col', 3], ['uv2', 3]], 'attribute vec3 col, uv2; varying vec3 c, u; void main() { c = col; u = uv2; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
      'precision mediump float; varying vec3 c, u; void main() { float side = min(u.y, 1.0 - u.y) * u.x; float a = mix(0.62, 0.24, u.x); if (u.z > 0.5) { a = 0.16; if (u.x > 0.94 && fract(u.y * 16.0) < 0.6) a = 0.85; } else if (u.x > 0.965 || side < 0.012) a = 0.85; gl_FragColor = vec4(c, a); }', 2);
    rings = sheet(6 * 90, [['uv2', 2], ['col', 4], ['par', 2]], 'attribute vec2 uv2, par; attribute vec4 col; varying vec2 u, p; varying vec4 c; void main() { u = uv2; c = col; p = par; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
      'precision mediump float; varying vec2 u, p; varying vec4 c; void main() { float d = length(u); if (d > 1.0 || d < p.x) discard; if (p.y < 1.0 && atan(u.x, -u.y) / 6.2832 + 0.5 > p.y) discard; float a = p.x > 0.0 ? 1.0 : 1.0 - smoothstep(0.35, 1.0, d); gl_FragColor = vec4(c.rgb, c.a * a); }', 3);
  }
  function ring(x, z, r, col, alpha = 1, thick = 0.07, sweep = 1, y = 0.05) { const i = thick ? Math.max(0.001, 1 - thick / Math.max(r, 0.01)) : 0; for (const [a, b] of [[-1, -1], [-1, 1], [1, 1], [-1, -1], [1, 1], [1, -1]]) rings.put(x + a * r, y, z + b * r, a, b, col[0], col[1], col[2], alpha, i, sweep); }
  function cone(v, g, tune, blind) {
    const hot = g.st === 'chasse' ? 1 : g.sus, col = [1, (205 - 135 * hot) / 255, (120 - 60 * hot) / 255];
    if (g.kind === 'chien') { const r = tune.dog_smell, n = 28; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; sight.put(g.x, 0.035, g.y, ...col, 0, i / n, 1); sight.put(g.x + Math.cos(a) * r, 0.035, g.y + Math.sin(a) * r, ...col, 1, i / n, 1); sight.put(g.x + Math.cos(b) * r, 0.035, g.y + Math.sin(b) * r, ...col, 1, (i + 1) / n, 1); } return; }
    const r = g.kind === 'vigie' ? tune.watch_see : tune.guard_see, half = SIM.rad(g.kind === 'vigie' ? tune.watch_angle : tune.guard_angle), n = 28; let last = null;
    for (let i = 0; i <= n; i++) { const a = g.a - half + 2 * half * i / n, dx = Math.cos(a), dy = Math.sin(a); let d = 0.2; while (d < r && !blind(v, g.x + dx * d, g.y + dy * d)) d += 0.1; d = Math.min(d, r); const p = [g.x + dx * d, g.y + dy * d, i / n]; if (last) { sight.put(g.x, 0.035, g.y, ...col, 0, (last[2] + p[2]) / 2, 0); sight.put(last[0], 0.035, last[1], ...col, 1, last[2], 0); sight.put(p[0], 0.035, p[1], ...col, 1, p[2], 0); } last = p; }
  }

  // ---- Mettre en route -----------------------------------------------------------------------------
  function start(canvas) {
    cv = canvas; try { gl = new THREE.WebGLRenderer({ canvas, antialias: !CHEAP, powerPreference: 'high-performance' }); } catch (e) { return false; }
    gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.setClearColor(0x071526, 1); ratio = CHEAP ? 0.5 : Math.min(2, root.devicePixelRatio || 1); cam = new THREE.PerspectiveCamera(30, 1, 1, 200); scene = new THREE.Scene(); island(); movers(); ground(); ok = true; return true;
  }
  function size(w, h) { if (!ok) return; sized = [w, h]; gl.setPixelRatio(ratio); gl.setSize(Math.max(1, w), Math.max(1, h), false); }
  let slow = 0, seen = 0; // un téléphone qui peine dessine moins fin
  function pace(ms) { if (CHEAP || !ok || ms > 250) return; seen++; slow = slow * 0.96 + ms * 0.04; if (seen > 90 && slow > 25 && ratio > 0.8) { ratio = Math.max(0.8, ratio * 0.8); seen = 0; slow = 16; size(...sized); } }

  // ---- La caméra ------------------------------------------------------------------------------------
  const ray = new THREE.Vector3(), eye = new THREE.Vector3(); let VW = 1, VH = 1;
  function aim(c, w, h, tune) { // penchée, elle regarde le point (c.x, c.y) du sol
    if (!ok) return; VW = w; VH = h; const tilt = SIM.rad(tune.cam_tilt), wide = w < h ? tune.cam_tall : tune.cam_wide; cam.fov = 30; cam.aspect = w / h; cam.near = 2; cam.far = 220; const d = wide / 2 / (Math.tan(SIM.rad(15)) * cam.aspect);
    cam.position.set(c.x, Math.sin(tilt) * d, c.y + Math.cos(tilt) * d); cam.lookAt(c.x, 0, c.y); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); U.uFog.value.set(d * 1.5, d * 2.6);
  }
  function toScreen(x, y, h = 0) { // un point de la carte, à la hauteur h, sur l'écran
    ray.set(x, h, y).applyMatrix4(cam.matrixWorldInverse); if (ray.z > -2) return [VW / 2 + (x - cam.position.x) * 60, VH + 4000]; ray.applyMatrix4(cam.projectionMatrix); return [(ray.x + 1) / 2 * VW, (1 - ray.y) / 2 * VH];
  }
  function toWorld(px, py) { ray.set(px / VW * 2 - 1, 1 - py / VH * 2, 0.5).unproject(cam).sub(cam.position); if (ray.y > -0.02) ray.y = -0.02; const k = cam.position.y / -ray.y; return [cam.position.x + ray.x * k, cam.position.z + ray.z * k]; }

  // ---- Une image ------------------------------------------------------------------------------------
  function beam(t, tune, on) { const a = SIM.beamAt(t, tune), w = SIM.rad(tune.beam_angle); U.uBeam.value.set(Math.cos(a), Math.sin(a), Math.sin(w), tune.beam_reach); U.uOn.value = on ? 1 : 0; bits.air.visible = bits.glass.visible = on; bits.air.rotation.y = -a; bits.air.material.uniforms.uW.value = Math.tan(w); }
  function lights(list, x, z) { list.sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z)); for (let i = 0; i < MAXL; i++) { const l = list[i]; if (l) { U.uL.value[i].set(l[0], l[1], l[2], l[3]); U.uLC.value[i].set(...l[4]); } else U.uL.value[i].set(0, 0, 0, 0); } }
  const WARM = [1.1, 0.76, 0.34], MOON = [0.42, 0.62, 0.78], person = (k, who, rim) => { let f = folk.get(k); if (!f || f.who !== who) { if (f) scene.remove(f.g); folk.set(k, f = makeFigure(who, rim)); scene.add(f.g); } return f; };
  let shownT = -9; const ease = (dt, k) => 1 - Math.exp(-k * dt);
  function render(s) { // { v, cast, me, t, dt, calm, tune, stride, mark, aimSkill, fx, blind, at }
    if (!ok) return; const { v, cast, tune } = s, on = v.lens.st === 0, bob = s.calm ? 0 : Math.sin(s.t * 3) * 0.07; U.uTime.value = s.calm ? 0 : s.t; U.uSway.value = s.calm ? 0 : 1; bake(tune.shadow, tune.beam_reach); beam(v.t, tune, on); const gap = s.t - shownT, dt = gap < 0 || gap > 1 || s.calm ? 99 : gap; shownT = s.t; U.uNight.value += ((on ? 1 : 0.2) - U.uNight.value) * ease(dt, 3);
    const L = []; SIM.LAMPS.forEach(([x, y], i) => { bits.lamps[i].material = v.lamps[i] ? coldMat : litMat; if (!v.lamps[i]) L.push([x + 0.5, y + 0.5, tune.lamp_reach, 1, WARM]); });
    bits.gates.forEach(g => { const to = v.open[g.n] ? 1 : 0; g.k += (to - g.k) * ease(dt, 7); g.m.rotation.y = g.swing * g.k; }); bits.herse.position.y += ((v.open[2] ? -1.5 : -v.turned * 0.8) - bits.herse.position.y) * ease(dt, 8); bits.wheels.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (v.wheels[i] && !v.open[2] ? s.t * 3 : v.turned * 6); });
    v.keys.forEach((k, i) => { const m = bits.keys[i]; m.visible = !k.got; m.position.set(k.x, 0.6 + bob, k.y); m.rotation.y = s.calm ? 0.4 : s.t * 1.5; if (!k.got) L.push([k.x, k.y, 1.3, 0.8, WARM]); }); v.loot.forEach((k, i) => { bits.loot[i].visible = !k.got; bits.loot[i].position.set(k.x, 0.26, k.y); if (!k.got) L.push([k.x, k.y, 1.1, 0.5, WARM]); });
    sight.start(); rings.start(); folk.forEach(f => { f.g.visible = false; });
    for (const g of v.guards) { const f = person('g' + g.n, g.kind, [0.35, 0.12, 0.06]), w = s.stride['g' + g.n] || { a: 0, on: 0 }, out = g.st === 'dort'; pose(f, g.x, g.y, g.a, { moving: w.on > 0, walk: w.a, flat: out }); ring(g.x, g.y, 0.5, [0, 0.02, 0.06], 0.6, 0, 1, 0.03); if (!out) { cone(v, g, tune, s.blind); L.push([g.x, g.y, on ? 1.5 : g.kind === 'chien' ? 2.2 : 3.6, on ? 0.35 : 0.9, WARM]); } }
    v.players.forEach((p, i) => {
      const role = cast[i].role, who = p.masked ? 'masque' : role, hc = rgb(HERO[role]), f = person('p' + i, who, hc.map(c => c * 0.55)), mine = i === s.me, carry = v.lens.st === 1 && v.lens.by === i; pose(f, p.x, p.y, p.a, { moving: p.moving, walk: s.stride[i] || 0, carry, alpha: p.away ? 0.3 : p.hidden ? 0.6 : 1 }); ring(p.x, p.y, 0.5, [0, 0.02, 0.06], 0.6, 0, 1, 0.03);
      if (p.caged < 0) { ring(p.x, p.y, mine ? 0.56 : 0.48, hc, mine ? 1 : 0.55, mine ? 0.1 : 0.05); if (p.spot > 0.05) ring(p.x, p.y, 0.74, [1, 0.35, 0.28], 0.5 + p.spot * 0.5, 0.12, p.spot); } if (!on && p.caged < 0 && !p.away) L.push([p.x, p.y, 5, 0.75, MOON]);
      if (carry) { bits.lens.position.set(p.x, 1.95, p.y); L.push([p.x, p.y, 2, 0.6, WARM]); }
    });
    bits.lens.visible = v.lens.st > 0; bits.lens.rotation.y = s.calm ? 0 : s.t; if (v.lens.st === 2) { bits.lens.position.set(v.lens.x, 0.55 + bob, v.lens.y); L.push([v.lens.x, v.lens.y, 2.4, 1, WARM]); } if (v.lens.st === 3) bits.lens.position.set(9, 0.6, 61.5); if (!on) L.push([9, 62, 4, 0.8, WARM]);
    if (s.aimSkill) ring(...s.aimSkill, [1, 0.76, 0.35], 0.9, 0.09); if (s.mark) { const k = s.mark.t / 0.7; ring(s.mark.x, s.mark.y, 0.5 - k * 0.25, [0.96, 0.92, 0.82], 1 - k, 0.09); }
    for (const r of s.fx) ring(...r); sight.end(); rings.end(); lights(L, s.at.x, s.at.y); gl.render(scene, cam);
  }
  const HOME = { t: 0 };
  function menu(t, low, w, h, tune) { // l'île vue de la mer, derrière les menus
    if (!ok) return; bake(tune.shadow, tune.beam_reach); U.uTime.value = t; U.uSway.value = 1; U.uNight.value = 0.8; beam(t * 1.2 + 3, tune, true); folk.forEach(f => { f.g.visible = false; }); bits.lens.visible = false; bits.lamps.forEach(m => { m.material = litMat; }); bits.keys.forEach(m => { m.visible = false; }); sight.start(); sight.end(); rings.start(); rings.end(); lights(SIM.LAMPS.map(([x, y]) => [x + 0.5, y + 0.5, tune.lamp_reach, 1, WARM]), TX, 20);
    if (!low) SIM.ROLES.forEach((r, i) => { const f = person('m' + r, r, rgb(HERO[r]).map(c => c * 0.4)), x = [5.2, 6.9, 11.1, 12.8][i]; pose(f, x, 11.5, Math.PI / 2 - 0.25 + Math.sin(t * 0.7 + i * 2) * 0.25, {}); f.g.position.y = WALL + 0.03; f.g.scale.setScalar(1.45); });
    const tall = w < h, a = Math.sin(t * 0.08) * 0.22 + 0.25, d = tall ? 40 : 30; eye.set(TX + Math.sin(a) * d, tall ? 11 : 9, TZ + Math.cos(a) * d); cam.fov = tall ? 42 : 34; cam.aspect = w / h; cam.near = 1; cam.far = 220; cam.position.copy(eye); cam.lookAt(TX, tall ? 1.5 : 3.6, TZ); if (tall) cam.setViewOffset(w, h, -w * 0.2, h * 0.06, w, h); else cam.setViewOffset(w, h, -w * 0.24, 0, w, h); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); U.uFog.value.set(45, 130); gl.render(scene, cam); cam.clearViewOffset(); HOME.t = t;
  }

  // ---- Les portraits des menus ---------------------------------------------------------------------
  const pics = new Map();
  function portrait(who, left) {
    const key = who + (left ? '<' : ''), up = who === 'vigie' ? 0.42 : 0; if (pics.has(key)) return pics.get(key); if (!ok) return null; const w = 288, h = 352, rt = new THREE.WebGLRenderTarget(w, h, { samples: CHEAP ? 0 : 4 }), sc = new THREE.Scene(), f = makeFigure(who, rgb(HERO[who] || C.hot).map(c => c * 0.4)), c = new THREE.PerspectiveCamera(20, w / h, 0.5, 50); if (!U.uMask.value) bake(2.4, 30);
    pose(f, -40, -40, left ? Math.PI * 0.68 : Math.PI * 0.32); sc.add(f.g); c.position.set(-40, 2.3 + up / 2, -40 + 6.3 + up * 3.2); c.lookAt(-40, 0.86 + up / 2, -40); const keep = [U.uOn.value, U.uNight.value, U.uFog.value.clone()]; U.uOn.value = 0; U.uNight.value = 1.25; U.uFog.value.set(500, 600);
    gl.setRenderTarget(rt); gl.setClearColor(0, 0); gl.clear(); gl.render(sc, c); const px = new Uint8Array(w * h * 4); gl.readRenderTargetPixels(rt, 0, 0, w, h, px); gl.setRenderTarget(null); gl.setClearColor(0x071526, 1); rt.dispose(); U.uOn.value = keep[0]; U.uNight.value = keep[1]; U.uFog.value.copy(keep[2]);
    const out = document.createElement('canvas'); out.width = w; out.height = h; const x = out.getContext('2d'), im = x.createImageData(w, h); for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); x.putImageData(im, 0, 0); pics.set(key, out); return out;
  }
  function figure(c, who, x, y, s, o = {}) { if (o.mask) who = 'masque'; const p = portrait(who, o.left); if (!p) return; const h = 126 * s, w = h * p.width / p.height; c.drawImage(p, x - w / 2, y - h * 0.9, w, h); }
  root.WORLD = { start, size, pace, aim, toScreen, toWorld, render, menu, figure, get ok() { return ok; }, get info() { return ok ? { calls: gl.info.render.calls, tris: gl.info.render.triangles, ratio } : null; } };
})(window);
