// PROTOTYPE - NOT FOR PRODUCTION
// Question: Avancer ensemble d'ombre en ombre sous le faisceau du phare donne-t-il envie de préparer un plan à plusieurs ?
// Date: 2026-12-26
// Le monde en 3D réaliste : l'île, les personnages, la lumière. Il lit l'état de la partie et ne le change jamais.
// Une case de la carte = 1 unité ; x de la carte = x, y de la carte = z, la hauteur = y.
(function (root) {
  const T = root.THREE, SIM = root.SIM, PLAN = root.PLAN, { HERO } = root.ART, { W, H, tile } = SIM, PI = Math.PI;
  const CHEAP = new URLSearchParams(location.search).get('render') === 'cheap', K = k => root.CONFIG[k].value;
  const grain = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); }; // un décor fixe, sans hasard de jeu
  const V = (x, y, z) => new T.Vector3(x, y, z), rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), mix = (a, b, t) => a + (b - a) * t, ease = (dt, k) => 1 - Math.exp(-k * dt);
  const [TX, TZ] = PLAN.tower, LAMP_Y = 9.7, WALL = 1.15, MAXL = 9, MEN = 0.9;
  let gl, cam, scene, ok = false, ready = false, failed = '';

  // ---- La lumière du jeu, ajoutée aux matières réalistes : le faisceau et les ombres suivent exactement les règles ----
  const win = new T.Vector4(0, 0, 30, 44);
  const U = {
    uTime: { value: 0 }, uMask: { value: null }, uTile: { value: null }, uGrass: { value: null }, uCone: { value: null }, uWin: { value: win }, uBeam: { value: new T.Vector4(1, 0, 0.2, 30) }, uOn: { value: 1 }, uPow: { value: V(1, 1, 1) }, uWet: { value: 0.8 },
    uL: { value: Array.from({ length: MAXL }, () => new T.Vector4()) }, uLC: { value: Array.from({ length: MAXL }, () => V(0, 0, 0)) },
  };
  const NOISE = `
    float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.28+vn(p*4.3+3.)*.17;}`;
  const PARS = `
    varying vec3 vW; uniform float uTime,uOn,uAlpha,uGlow,uWet; uniform vec3 uRim,uPow; uniform vec4 uBeam,uWin; uniform sampler2D uMask,uTile,uGrass,uCone; uniform vec4 uL[${MAXL}]; uniform vec3 uLC[${MAXL}];
    float gM,pM; ${NOISE}`;
  const LIT = `
    vec3 nW=normalize((vec4(normal,0.)*viewMatrix).xyz),eW=normalize(cameraPosition-vW),alb=diffuseColor.rgb*(1.-metalnessFactor),f0=mix(vec3(.04),diffuseColor.rgb,metalnessFactor);
    float shn=clamp(2./pow(max(roughnessFactor,.2),4.)-2.,1.,420.);
    #define SHINE(l,ndl) (f0*(shn+8.)*.04*pow(max(dot(nW,normalize((l)+eW)),0.),shn)*(ndl))
    float side=smoothstep(.02,.15,vW.y); vec2 at=vW.xz+nW.xz*.28*side; bool inside=at.x>0.&&at.y>0.&&at.x<${W}.&&at.y<${H}.; vec4 m0=texture2D(uMask,at/vec2(${W}.,${H}.));
    float shelter=inside?smoothstep(.3,.7,m0.r):0.; if(vW.y>1.&&nW.y>.5)shelter=0.;
    float ao=(inside&&vW.y<.12&&vW.y>-.1)?mix(.45,1.,m0.g):1.; float dim=mix(1.,.5,shelter*uOn)*ao;
    reflectedLight.directDiffuse*=dim; reflectedLight.directSpecular*=dim; 
    vec2 bd=vW.xz-vec2(${TX.toFixed(1)},${TZ.toFixed(1)}); float far=length(bd); vec2 bu=bd/max(far,.01);
    float ray=(1.-smoothstep(uBeam.z*.86,uBeam.z*1.05,abs(bu.x*uBeam.y-bu.y*uBeam.x)))*step(far,uBeam.w)*uOn*(1.-shelter)*mix(1.,.5,far/uBeam.w);
    if(ray>.001){vec3 l=normalize(vec3(-bu.x,.55,-bu.y));float d=max(dot(nW,l),0.);vec3 c=vec3(1.,.83,.55)*uPow.x*ray;reflectedLight.directDiffuse+=alb*c*(.25+.75*d);reflectedLight.directSpecular+=c*SHINE(l,d)*.5;}
    for(int i=0;i<${MAXL};i++){float r=uL[i].w;if(r<=0.)continue;vec3 v=uL[i].xyz-vW;float q=length(v.xz)/r;if(q>=1.)continue;vec3 l=normalize(v);float d=max(dot(nW,l),0.),a=(1.-smoothstep(.72,1.,q))/(1.+3.*q*q);vec3 c=uLC[i]*uPow.y*a;reflectedLight.directDiffuse+=alb*c*(.18+.82*d);reflectedLight.directSpecular+=c*SHINE(l,d)*.6;}
    {vec2 q=(vW.xz+nW.xz*.2*side-uWin.xy)/uWin.zw+.5;if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.&&vW.y<2.){vec4 c=texture2D(uCone,q);reflectedLight.directDiffuse+=alb*c.rgb*uPow.z*(vW.y>.15?.7:1.);if(vW.y<.15)totalEmissiveRadiance+=c.rgb*(.13+min(c.a,1.)*.42);}}`;
  function patch(m, o = {}) { // o : floor, water, folk, sway
    const own = m.userData.own = { uAlpha: { value: 1 }, uGlow: { value: o.glow || 0 }, uRim: { value: V(...(o.rim || [0, 0, 0])) } };
    m.customProgramCacheKey = () => Object.keys(o).filter(k => o[k] && k !== 'glow' && k !== 'rim').join();
    m.onBeforeCompile = q => {
      Object.assign(q.uniforms, U, own);
      q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform float uTime;')
        .replace('#include <project_vertex>', `${o.sway ? 'transformed.x+=sin(uTime*1.4+instanceMatrix[3].x*2.+instanceMatrix[3].z)*.05*transformed.y;' : ''}
          #include <project_vertex>
          {vec4 w0=vec4(transformed,1.);
          #ifdef USE_INSTANCING
            w0=instanceMatrix*w0;
          #endif
          vW=(modelMatrix*w0).xyz;}`);
      let f = q.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS).replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{' + LIT + '\nreflectedLight.indirectDiffuse*=dim;reflectedLight.indirectSpecular*=mix(.6,1.,dim);}');
      f = f.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(uAlpha<.99&&mod(floor(gl_FragCoord.x)+2.*mod(floor(gl_FragCoord.y),2.),4.)/4.>=uAlpha)discard;');
      let last = 'outgoingLight=outgoingLight/(1.+max(0.,max(outgoingLight.r,outgoingLight.g)-.8)*.7);outgoingLight+=diffuseColor.rgb*uGlow;'; // rien n'éblouit
      if (o.folk) last += 'outgoingLight+=uRim*pow(1.-max(dot(normal,normalize(vViewPosition)),0.),2.6);';
      f = f.replace('#include <opaque_fragment>', last + '\n#include <opaque_fragment>');
      if (o.floor) f = f.replace('#include <map_fragment>', `#include <map_fragment>
          {float n=fbm(vW.xz*.9),g0=texture2D(uTile,vW.xz/vec2(${W}.,${H}.)).r;gM=smoothstep(.38,.62,g0+(n-.5)*.7);pM=smoothstep(.62-uWet*.2,.74-uWet*.2,fbm(vW.xz*.5+11.))*(1.-gM);
          vec3 gr=texture2D(uGrass,vW.xz*.45).rgb;diffuseColor.rgb=mix(diffuseColor.rgb*mix(1.,.72,uWet)*(.8+.4*n),gr*.95,gM)*mix(1.,.6,pM);}`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor*mix(1.,.55,uWet),.95,gM),.16,pM);')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          {vec2 rp=vW.xz*9.;vec3 fl=normalize((viewMatrix*vec4(normalize(vec3((vn(rp+uTime*1.7)-.5)*.06,1.,(vn(rp.yx-uTime*1.4)-.5)*.06)),0.)).xyz);normal=normalize(mix(normal,fl,pM*.9));}`);
      if (o.water) f = f.replace('*SHINE(l,d)*.6', '*SHINE(l,d)*.04').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          {vec2 p=vW.xz*.8;float t=uTime*.5;float a=fbm(p+vec2(t,t*.6)),b=fbm(p*1.7+vec2(-t*.8,t)+9.),c=fbm(p.yx*.9+vec2(t*.5,-t)+4.);normal=normalize((viewMatrix*vec4(normalize(vec3((a-b)*.9,1.,(c-b)*.9)),0.)).xyz);}`);
      q.fragmentShader = f;
    }; return m;
  }

  // ---- Les fichiers : un paquet d'images et de modèles, chargé pendant que le titre s'affiche --------------------
  let part = null; // l'avancement du chargement, de 0 à 1 ; null tant qu'on ne sait pas le mesurer
  function digits(s, n, c, put) { // relit c colonnes de n entiers : chaque signe est l'écart avec le précédent
    for (let j = 0, p = 0; j < c; j++) for (let i = 0, v = 0; i < n; i++) { const z = s.charCodeAt(p++) - 35; v += z & 1 ? -(z + 1) / 2 : z / 2; put(i, j, v); }
  }
  const KIND = { 5120: Int8Array, 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, WIDE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  function glb({ j, a }) { // refait un fichier GLB ordinaire, que GLTFLoader sait lire
    let end = 0; const index = new Set(j.meshes.flatMap(m => m.primitives.map(p => p.indices))), parts = j.accessors.map((acc, i) => {
      const c = WIDE[acc.type], K = KIND[acc.componentType], size = K.BYTES_PER_ELEMENT, step = index.has(i) ? c : Math.ceil(c * size / 4) * 4 / size, out = new K(acc.count * step), s = a[i];
      if (Array.isArray(s)) out.set(s); else if (typeof s === 'string') digits(s, acc.count, c, (n, k, v) => { out[n * step + k] = v; }); else digits(s.s, acc.count, c, (n, k, v) => { out[n * step + k] = s.o[k] + v * s.k; });
      const at = end; end = Math.ceil((end + out.byteLength) / 4) * 4; return { out, at, stride: index.has(i) || c === 16 ? 0 : step * size };
    });
    const json = { ...j, buffers: [{ byteLength: end }], bufferViews: parts.map(p => ({ buffer: 0, byteOffset: p.at, byteLength: p.out.byteLength, ...(p.stride ? { byteStride: p.stride } : {}) })), accessors: j.accessors.map((acc, i) => ({ ...acc, bufferView: i })) };
    let head = new TextEncoder().encode(JSON.stringify(json)); const pad = Math.ceil(head.length / 4) * 4, u = new Uint8Array(28 + pad + end), d = new DataView(u.buffer); u.fill(32, 20, 20 + pad); u.set(head, 20);
    [0x46546c67, 2, u.length, pad, 0x4e4f534a].forEach((v, i) => d.setUint32(i * 4, v, true)); d.setUint32(20 + pad, end, true); d.setUint32(24 + pad, 0x004e4942, true); parts.forEach(p => u.set(new Uint8Array(p.out.buffer), 28 + pad + p.at)); return u.buffer;
  }
  function hdr({ w, h, s }) { const top = new TextEncoder().encode(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${h} +X ${w}\n`), u = new Uint8Array(top.length + w * h * 4); u.set(top); digits(s, w * h, 4, (i, k, v) => { u[top.length + i * 4 + k] = v; }); return u.buffer; }
  function track([bone, p, t, s, even]) { // une piste : des positions (p) ou des rotations (q)
    const n = even ? t[2] : t.length, c = p === 'p' ? 3 : 4, v = new Float32Array(n * c), time = even ? Array.from({ length: n }, (_, i) => n > 1 ? t[0] + (t[1] - t[0]) * i / (n - 1) : t[0]) : t; digits(s, n, c, (i, k, x) => { v[i * c + k] = x * (c === 3 ? 0.02 : 0.0005); });
    if (c === 3) return new T.VectorKeyframeTrack(bone + '.position', time, v); for (let i = 0; i < n; i++) { const o = i * 4, l = Math.hypot(v[o], v[o + 1], v[o + 2], v[o + 3]); for (let k = 0; k < 4; k++) v[o + k] /= l; } return new T.QuaternionKeyframeTrack(bone + '.quaternion', time, v);
  }
  let jobs = []; const texs = new Map();
  function tex(k, color) { // une seule fois par image
    if (texs.has(k)) return texs.get(k); const t = new T.Texture(), i = new Image(); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = Math.min(4, gl.capabilities.getMaxAnisotropy()); if (color) t.colorSpace = T.SRGBColorSpace; t.flipY = false;
    jobs.push(new Promise((yes, no) => { i.onload = () => { t.image = i; t.needsUpdate = true; yes(); }; i.onerror = () => no(Error('image ' + k)); })); i.src = root.PACK[k]; texs.set(k, t); return t;
  }
  const upright = (k, color) => { const t = tex(k, color); t.flipY = true; return t; };
  function pbr(n, o = {}, how = {}, up = false) { const g = up ? upright : tex, arm = root.PACK[n + '_arm'] && g(n + '_arm'), nor = root.PACK[n + '_nor_gl'] && g(n + '_nor_gl'); return patch(new T.MeshStandardMaterial({ map: g(n + '_Diffuse', 1), ...(nor ? { normalMap: nor } : {}), ...(arm ? { aoMap: arm, roughnessMap: arm, metalnessMap: arm, metalness: 1, roughness: 1 } : { roughness: 0.88 }), ...o }), how); }
  const model = async k => (await new T.GLTFLoader().parseAsync(glb(root.PACK[k]), '')).scene, plain = (c, o = {}, how) => patch(new T.MeshStandardMaterial({ color: c, roughness: 0.6, ...o }), how);
  const shine = (c, k) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) });

  // ---- Assembler des formes, avec les matières à l'échelle du monde -----------------------------------------------
  const m4 = new T.Matrix4(), qt = new T.Quaternion(), eu = new T.Euler();
  function bag() {
    const P = [], N = [], X = [];
    return {
      add(g, m, k) { g = g.index ? g.toNonIndexed() : g.clone(); if (m) g.applyMatrix4(m); const p = g.attributes.position.array, n = g.attributes.normal.array, u = g.attributes.uv && g.attributes.uv.array;
        for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i + 1], p[i + 2]); N.push(n[i], n[i + 1], n[i + 2]); if (k || !u) { const s = k || 1, a = Math.abs(n[i]), b = Math.abs(n[i + 1]), c = Math.abs(n[i + 2]); if (b > a && b > c) X.push(p[i] / s, p[i + 2] / s); else if (a > c) X.push(p[i + 2] / s, p[i + 1] / s); else X.push(p[i] / s, p[i + 1] / s); } else X.push(u[i / 3 * 2], u[i / 3 * 2 + 1]); } return this; },
      box(x, y, z, w, h, d, k, rx = 0, ry = 0, rz = 0) { return this.add(new T.BoxGeometry(w, h, d), new T.Matrix4().compose(V(x, y, z), qt.setFromEuler(eu.set(rx, ry, rz)), V(1, 1, 1)), k); },
      rod(x, y, z, r, h, rx = 0, rz = 0, n = 8, r2 = r) { return this.add(new T.CylinderGeometry(r2, r, h, n), new T.Matrix4().compose(V(x, y, z), qt.setFromEuler(eu.set(rx, 0, rz)), V(1, 1, 1))); },
      at(g, x, y, z) { return this.add(g, new T.Matrix4().setPosition(x, y, z)); },
      geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(X, 2)); return g; },
      mesh(mat, cast = true, to = scene) { if (!P.length) return null; const o = new T.Mesh(this.geo(), mat); o.castShadow = cast; o.receiveShadow = true; to.add(o); return o; },
    };
  }
  function many(geo, mat, list, cast = true) { // le même objet à plusieurs endroits, par tranches de la carte
    const out = []; for (let c = 0; c < 4; c++) { const l = list.filter(a => Math.max(0, Math.min(3, a[2] >> 4)) === c); if (!l.length) continue; const m = new T.InstancedMesh(geo, mat, l.length); l.forEach(([x, y, z, ry = 0, s = 1, sy = s], i) => m.setMatrixAt(i, m4.compose(V(x, y, z), qt.setFromEuler(eu.set(0, ry, 0)), V(s, sy, s)))); m.castShadow = cast; m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); out.push(m); } return out;
  }

  function leaves() { // un buisson rond et touffu, feuille à feuille : on doit voir où se cacher
    const P = [], N = [], X = [], edge = [[0, 0], [0.42, 0.06], [0.5, 0.32], [0.26, 0.7], [0, 1], [-0.26, 0.7], [-0.5, 0.32], [-0.42, 0.06]], art = [[0.17, 0.32, 0.27, 0.28], [0.612, 0.61, 0.26, 0.27], [0.41, 0.125, 0.185, 0.2]], m = new T.Matrix4(), p = V(0, 0, 0);
    for (let i = 0; i < 170; i++) { const h = 1 - (i + 0.5) / 170, a = i * 2.39996, w = Math.sqrt(1 - h * h), out = V(Math.cos(a) * w, h, Math.sin(a) * w), k = 0.86 + grain(i, 3) * 0.2, at = V(out.x * 0.52 * k, 0.1 + out.y * 0.74 * k, out.z * 0.52 * k), face = V(out.x + (grain(i, 5) - 0.5) * 0.8, out.y + 0.35, out.z + (grain(i, 6) - 0.5) * 0.8).normalize(), tip = V(out.x, -0.5 + grain(i, 8) * 0.8, out.z).addScaledVector(face, -V(out.x, 0, out.z).dot(face)).normalize(), side = V(0, 0, 0).crossVectors(tip, face).normalize(), s = 0.2 + grain(i, 9) * 0.13, [u, v, du, dv] = art[i % 3];
      m.makeBasis(side, tip, face).setPosition(at); for (let j = 1; j < 7; j++) for (const q of [0, j, j + 1]) { const [x, y] = edge[q]; p.set(x * s, y * s, -Math.abs(x) * s * 0.3 - y * y * s * 0.25).applyMatrix4(m); P.push(p.x, p.y, p.z); N.push(mix(face.x, out.x, 0.5), mix(face.y, out.y, 0.5), mix(face.z, out.z, 0.5)); X.push(u + x * du, v + dv / 2 - y * dv); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(X, 2)); return g;
  }

  // ---- L'île ---------------------------------------------------------------------------------------------------
  const bits = { lamps: [], gates: [], wheels: [], keys: [], loot: [], rays: [] }, folk = new Map(); let mats, soft, moon;
  const dockAt = (x, y) => y > 52 && '=bc1'.includes(tile(x, y)), landAt = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !'~B'.includes(tile(x, y)) && !dockAt(x, y);
  function island(props) {
    const { stone, floor, wood, plaster, iron, brass } = mats, four = () => [bag(), bag(), bag(), bag()], walls = four(), caps = four(), ground = four(), deck = four(), rails = bag(), of = (b, y) => b[Math.max(0, Math.min(3, y >> 4))];
    const grass = new Uint8Array(W * H * 4), crates = [], barrels = [], bushes = [], posts = [];
    let q = 0; const rnd = () => grain(++q * 0.73, q * 0.19);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = tile(x, y), cx = x + 0.5, cz = y + 0.5, g = grain(x, y); if (',b'.includes(k)) grass[(y * W + x) * 4] = 255; if (k === '#' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => ',b'.includes(tile(x + i, y + j)))) grass[(y * W + x) * 4] = 255;
      if (dockAt(x, y)) { for (const s of [0, 1]) of(deck, y).box(cx, -0.06 - rnd() * 0.012, y + 0.25 + s * 0.5, 1, 0.12, 0.475, 1.1, 0, (rnd() - 0.5) * 0.012); if ([[0, 1], [1, 0], [-1, 0]].some(([i, j]) => tile(x + i, y + j) === '~')) { rails.rod(cx, -0.7, cz, 0.13, 1.3); if ((x + y) % 3 === 0) { const i = tile(x + 1, y) === '~' ? 0.4 : tile(x - 1, y) === '~' ? -0.4 : 0; rails.rod(cx + i, 0.2, cz + (i ? 0 : 0.4), 0.09, 0.55, 0, 0, 10, 0.075); } } }
      else if (landAt(x, y)) { of(ground, y).at(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), cx, 0, cz); if (!landAt(x - 1, y) || !landAt(x + 1, y) || !landAt(x, y + 1) || !landAt(x, y - 1)) of(walls, y).box(cx, -0.76, cz, 1, 1.5, 1, 2.2); }
      if (k === 'c') { if (g > 0.7) barrels.push([cx, 0, cz, g * 60, 1.1, 1.02]); else { const t = g > 0.35, o = 0.24; for (const s of [-1, 1]) crates.push([cx + (t ? s * o : 0), 0, cz + (t ? 0 : s * o), (grain(x + s, y) - 0.5) * 0.12 + (t ? PI / 2 : 0) + (s > 0 ? PI : 0), 0.9 + grain(y, x + s) * 0.2]); } }
      if (k === 'b') { bushes.push([cx, 0, cz, g * 6, 1.0 + g * 0.12, 0.95 + g * 0.2]); }
      if (k === 'w') { of(walls, y).box(cx, 0.42, cz, 0.62, 0.84, 0.42, 1.4); of(caps, y).box(cx, 0.88, cz, 0.72, 0.09, 0.52, 1.4); }
      if (k === 'C') { for (const [i, j] of [[-1, -1], [-0.5, -1], [0, -1], [0.5, -1], [1, -1], [-1, 1], [-0.5, 1], [0, 1], [0.5, 1], [1, 1], [-1, -0.5], [-1, 0], [-1, 0.5], [1, -0.5], [1, 0], [1, 0.5]]) posts.push([cx + i * 0.46, 1.0, cz + j * 0.46]); }
    }
    // les murs, par longueurs entières, avec leurs pierres de couronnement
    const done = new Set(), solid = (x, y) => x >= 0 && y >= 0 && x < W && y < H && tile(x, y) === '#' && !done.has(x + y * W);
    const run = (x, y, w, d) => { for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) done.add(x + i + (y + j) * W); for (let j = 0; j < d; j += 16) { const l = Math.min(16, d - j); of(walls, y + j).box(x + w / 2, WALL / 2, y + j + l / 2, w - 0.06, WALL, l - (d > 1 ? 0 : 0.06), 2.2); }
      const long = w >= d, L = long ? w : d; for (let a = 0; a < L;) { let l = Math.min(L - a, 0.45 + rnd() * 0.3); if (L - a - l < 0.2) l = L - a; const t = 0.12 + rnd() * 0.05, c = a + l / 2; of(caps, long ? y : y + c | 0).box(long ? x + c : x + w / 2 + (rnd() - 0.5) * 0.03, WALL + t / 2 - 0.02, long ? y + d / 2 + (rnd() - 0.5) * 0.03 : y + c, long ? l - 0.012 : w + 0.05, t, long ? d + 0.05 : l - 0.012, 2.2, 0, (rnd() - 0.5) * 0.02); a += l; } };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (solid(x, y)) { let w = 1; while (solid(x + w, y)) w++; if (w > 1) run(x, y, w, 1); }
    for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) if (solid(x, y)) { let d = 1; while (solid(x, y + d)) d++; run(x, y, 1, d); }
    walls.forEach(b => b.mesh(stone)); caps.forEach(b => b.mesh(stone)); const quay = pbr('weathered_planks', { color: 0xfff0dc }, { glow: 0.08 }, true); quay.color.multiplyScalar(1.7); deck.forEach(b => b.mesh(quay)); rails.mesh(quay);
    for (const b of ground) { const m = b.mesh(floor, false); if (!m) continue; const p = m.geometry.attributes.position, u = m.geometry.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 2.6, -p.getZ(i) / 2.6); }
    const t = new T.DataTexture(grass, W, H); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; U.uTile.value = t;
    { const size = props.crate.boundingBox.getSize(V(0, 0, 0)), s = 0.94 / Math.max(size.x, size.z); many(props.crate, props.crateM, crates.map(([x, y, z, r, h]) => [x, y, z, r, s, h / size.y])); many(props.barrel, props.barrelM, barrels.map(a => [a[0], 0, a[2], a[3], 0.9 / (props.barrel.boundingBox.max.x * 2), 1.08 / props.barrel.boundingBox.max.y])); }
    many(props.shrub, props.shrubM, bushes); many(new T.SphereGeometry(0.47, 14, 8, 0, 2 * PI, 0, PI / 2), plain(0x1a2c10, { roughness: 1 }), bushes.map(([x, y, z]) => [x, 0, z, 0, 1, 1.45]), false); 
    { const c = bag(); for (const p of posts) c.rod(p[0], p[1], p[2], 0.028, 2, 0, 0, 6); PLAN.rows.forEach((r, y) => [...r].forEach((k, x) => { if (k === 'C') for (const h of [0.05, 1.0, 1.98]) for (const s of [-1, 1]) { c.box(x + 0.5, h, y + 0.5 + s * 0.46, 1, 0.06, 0.06); c.box(x + 0.5 + s * 0.46, h, y + 0.5, 0.06, 0.06, 1); } })); c.mesh(iron); }
    // les rochers, autour
    const R = [[], [], []]; for (let y = -1; y < 54; y++) for (const s of [-1, 1]) { const g = grain(s * 3, y); R[(g * 3) | 0].push([s < 0 ? -0.7 - g * 0.9 : W + 0.7 + g * 0.9, -1.0 + g * 0.2, y + g, g * 20, 1.0 + g * 0.7]); if (g > 0.6) R[(g * 7 | 0) % 3].push([s < 0 ? -2.6 - g : W + 2.6 + g, -1.1, y, g * 40, 0.9 + g * 0.6]); }
    for (let x = 0; x < W; x += 1.2) { const g = grain(x, 5); R[(g * 3) | 0].push([x, -1.0, -1 - g, g * 20, 1.2 + g * 0.6]); } for (const [x, z, s] of [[-4, 57, 1.6], [21, 59, 2], [2.4, 66, 1.3], [16, 67, 1.5], [1, 54.5, 1], [16.6, 54, 1.1]]) R[(z | 0) % 3].push([x, -1, z, x, s]);
    R.forEach((l, i) => many(props.rocks[i], props.rockM, l));
    // le phare
    const paint = c => { const m = pbr('painted_plaster_wall', { color: new T.Color(c) }, {}, true); return m; }, rad = y => mix(2.45, 1.6, Math.pow(y / 8.4, 0.85)), a = bag(), b = bag();
    for (let i = 0; i < 6; i++) { const y0 = i * 1.4, y1 = y0 + 1.4, g = new T.CylinderGeometry(rad(y1), rad(y0), 1.4, 40, 1, true), u = g.attributes.uv; for (let j = 0; j < u.count; j++) u.setXY(j, u.getX(j) * 5, u.getY(j) * 0.8 + i * 0.8); (i % 2 ? b : a).at(g, TX, (y0 + y1) / 2 + 0.3, TZ); } a.mesh(paint(0xd9d4c8)); b.mesh(paint(0x8f2118));
    const st = bag(); st.add(new T.CylinderGeometry(2.62, 2.75, 0.6, 40), new T.Matrix4().setPosition(TX, 0.3, TZ), 2.2); st.add(new T.CylinderGeometry(2.15, 1.75, 0.35, 40), new T.Matrix4().setPosition(TX, 8.75, TZ), 2.2); st.mesh(stone);
    const ir = bag(); for (let i = 0; i < 24; i++) { const c = i / 24 * 2 * PI; ir.rod(TX + Math.cos(c) * 2.05, 9.25, TZ + Math.sin(c) * 2.05, 0.02, 0.7, 0, 0, 5); } for (const y of [9.25, 9.6]) ir.at(new T.TorusGeometry(2.05, 0.028, 6, 40).rotateX(PI / 2), TX, y, TZ);
    for (let i = 0; i < 8; i++) { const c = i / 8 * 2 * PI; ir.rod(TX + Math.cos(c) * 1.05, LAMP_Y, TZ + Math.sin(c) * 1.05, 0.04, 1.7, 0, 0, 6); } ir.at(new T.ConeGeometry(1.45, 1, 24), TX, LAMP_Y + 1.35, TZ); ir.at(new T.SphereGeometry(0.16, 12, 8), TX, LAMP_Y + 1.95, TZ); ir.at(new T.CylinderGeometry(1.15, 1.15, 0.1, 24), TX, LAMP_Y - 0.85, TZ); ir.mesh(iron, false);
    const dr = bag(); dr.box(TX, 1.05, TZ + 2.42, 1.1, 1.9, 0.3, 1.1); dr.mesh(wood); const fr = bag(); for (const s of [-1, 1]) fr.box(TX + s * 0.68, 1.05, TZ + 2.46, 0.24, 2.1, 0.42, 1.6); fr.box(TX, 2.2, TZ + 2.46, 1.7, 0.26, 0.46, 1.6); fr.mesh(stone); const pane = bag(); for (const [y, s] of [[3.9, -0.3], [6.3, 0.3]]) pane.box(TX + s, y, TZ + rad(y) - 0.02, 0.32, 0.6, 0.12); pane.mesh(shine(0xffa548, 1.6), false);
    // les montants des passages, la barque
    const po = bag(); for (const y of [41.5, 18.5, 11.5]) for (const x of [8.03, 9.97]) { po.box(x, 0.85, y, 0.2, 1.7, 0.34, 1.1); po.box(x, 1.74, y, 0.3, 0.09, 0.44, 1.1); } for (const x of [7.5, 10.5]) for (const z of [24.02, 24.98]) po.box(x, 0.75, z, 0.3, 1.5, 0.16, 1.1); po.mesh(wood);
    boat();
    const sea = new T.Mesh(new T.PlaneGeometry(320, 320).rotateX(-PI / 2), patch(new T.MeshStandardMaterial({ color: 0x07131d, roughness: 0.16 }), { water: 1 })); sea.position.set(9, -0.8, 30); scene.add(sea);
  }
  function boat() { // une coque galbée, des bancs, un mât, un fanal
    const N = 16, M = 10, at = (i, j, k) => { const u = i / N, v = j / M * 2 - 1, w = 1.02 * k * Math.pow(Math.sin(PI * mix(0.2, 1, u)), 0.6), dp = 0.62 * k; return V(9 + v * w, 0.42 + 0.22 * Math.pow(Math.abs(u - 0.35), 2) * 4 - dp * (1 - Math.pow(Math.abs(v), 2.6)), mix(60.75, 63.6, u)); };
    const hull = (k, flip) => { const p = [], u = []; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const c = [at(i, j, k), at(i + 1, j, k), at(i + 1, j + 1, k), at(i, j + 1, k)], o = flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]; for (const n of o) { p.push(c[n].x * 1, c[n].y, c[n].z); u.push(c[n].z / 1.2, (n > 1 ? j + 1 : j) * 0.17); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); return g; };
    const m = mats.wood.clone(); patch(m); m.color.set(0xb98a5e); m.side = T.DoubleSide; const b = new T.Mesh(hull(1.9, false), m); b.castShadow = b.receiveShadow = true; scene.add(b);
    const o = bag(); for (const z of [61.35, 62.2]) o.box(9, 0.2, z, 3.1, 0.07, 0.34, 1.1); o.box(9, -0.1, 61.55, 2.2, 0.06, 1.3, 1.1); o.rod(9, 1.4, 62.75, 0.06, 2.9, 0, 0, 10, 0.045); o.rod(9, 2.3, 62.75, 0.035, 2.4, 0, PI / 2); for (const s of [-1, 1]) o.rod(9 + s * 1.2, 0.42, 61.7, 0.03, 2.2, PI / 2 - 0.12, 0, 6); o.mesh(mats.wood); const f = new T.Mesh(new T.SphereGeometry(0.09, 12, 8), shine(0xffa552, 6)); f.position.set(9, 1.75, 62.62); scene.add(f); glow(0xff9d45, 0.45, 1.5, 9, 1.75, 62.62);
  }
  function glow(c, k, s, x, y, z) { const m = new T.Sprite(new T.SpriteMaterial({ map: soft, color: new T.Color(c).multiplyScalar(k), blending: T.AdditiveBlending, depthWrite: false, fog: false })); m.scale.setScalar(s); m.position.set(x, y, z); scene.add(m); return m; }
  function movers(props) {
    const { wood, iron, brass } = mats, bulb = shine(0xffa552, 7), cold = plain(0x2a2a2c, { roughness: 0.3 });
    SIM.LAMPS.forEach(([x, y]) => { const s = 0.74, p = new T.Mesh(props.lamp, props.lampM), b = new T.Mesh(props.bulb, bulb); for (const m of [p, b]) { m.position.set(x + 0.5, 0, y + 0.5); m.rotation.y = 0.4; m.scale.setScalar(s); scene.add(m); } p.castShadow = false; bits.lamps.push({ b, on: bulb, off: cold, g: glow(0xff9d45, 0.45, 1.9, x + 0.5, 3.4 * s, y + 0.5) }); });
    const leaf = (w, side, band) => { const g = new T.Group(), b = bag(); for (let i = 0; i < 4; i++) b.box(side * (i + 0.5) * w / 4, 0.68, 0, w / 4 - 0.012, 1.34, 0.09, 1.1); b.mesh(wood, true, g); const r = bag(); for (const h of [0.28, 1.06]) r.box(side * w / 2, h, 0, w, 0.07, 0.115); r.at(new T.TorusGeometry(0.06, 0.013, 6, 14), side * w * 0.86, 0.68, 0.06); r.mesh(band, false, g); return g; };
    const door = (x, z, ry, w, side, n, swing, band = iron) => { const g = new T.Group(), m = leaf(w, side, band); g.position.set(x, 0, z); g.rotation.y = ry; g.add(m); scene.add(g); bits.gates.push({ m, n, swing, k: 0 }); };
    door(8.1, 41.5, 0, 0.9, 1, 0, 1.75); door(9.9, 41.5, 0, 0.9, -1, 0, -1.75); door(8.1, 18.5, 0, 0.9, 1, 1, 1.75, brass); door(9.9, 18.5, 0, 0.9, -1, 1, -1.75, brass); door(7.5, 24.06, -PI / 2, 0.9, 1, 3, 1.6); door(10.5, 24.06, -PI / 2, 0.9, 1, 4, -1.6);
    { const h = bag(); for (let i = 0; i < 9; i++) { const x = -0.84 + i * 0.21; h.rod(x, 0.75, 0, 0.026, 1.5, 0, 0, 8); h.at(new T.ConeGeometry(0.045, 0.16, 8), x, 1.56, 0); } for (const y of [0.2, 0.75, 1.3]) h.box(0, y, 0, 1.8, 0.055, 0.07); const g = new T.Group(); h.mesh(iron, true, g); g.position.set(9, 0, 11.5); scene.add(g); bits.herse = g; }
    { const w = bag().at(new T.TorusGeometry(0.34, 0.035, 8, 28), 0, 0, 0); for (let i = 0; i < 3; i++) { w.box(0, 0, 0, 0.9, 0.045, 0.045, 0, 0, 0, i * PI / 3); } w.rod(0, 0, 0.02, 0.07, 0.14, PI / 2); const geo = w.geo(); for (const n of [2, 3]) { const t = SIM.THINGS[n], m = new T.Mesh(geo, plain(0xc79a4a, { metalness: 0.85, roughness: 0.35 }, { glow: 0.1 })); m.position.set(t.x, 1.02, t.y + 0.3); scene.add(m); bits.wheels.push(m); } }
    { const k = bag().at(new T.TorusGeometry(0.13, 0.032, 8, 20), -0.16, 0, 0); k.rod(0.14, 0, 0, 0.03, 0.42, 0, PI / 2); k.box(0.24, -0.08, 0, 0.05, 0.13, 0.03); k.box(0.33, -0.065, 0, 0.045, 0.1, 0.03); const geo = k.geo(), m = plain(0xffc45e, { metalness: 0.7, roughness: 0.3 }, { glow: 0.5 }); for (let i = 0; i < 2; i++) { const o = new T.Mesh(geo, m); scene.add(o); bits.keys.push(o); } }
    { const c = bag(); c.box(0, 0.17, 0, 0.62, 0.34, 0.42, 0.7); c.at(new T.CylinderGeometry(0.21, 0.21, 0.62, 14, 1, false, 0, PI).rotateZ(PI / 2).rotateX(-PI / 2), 0, 0.34, 0); const f = bag(); for (const x of [-0.24, 0.24]) { f.box(x, 0.17, 0, 0.05, 0.35, 0.44); f.at(new T.TorusGeometry(0.212, 0.02, 6, 14, PI).rotateY(PI / 2), x, 0.34, 0); } f.box(0, 0.32, 0.22, 0.12, 0.14, 0.03); const cg = c.geo(), fg = f.geo(), gold = plain(0xffc45e, { metalness: 0.8, roughness: 0.3 }, { glow: 0.25 }), wd = patch(mats.wood.clone(), { glow: 0.12 }); for (let i = 0; i < SIM.LOOT.length; i++) { const g = new T.Group(); g.add(new T.Mesh(cg, wd), new T.Mesh(fg, gold)); scene.add(g); bits.loot.push(g); } }
    { const g = new T.Group(), b = bag(); for (const [y, r] of [[-0.3, 0.2], [-0.2, 0.27], [-0.1, 0.31], [0, 0.33], [0.1, 0.31], [0.2, 0.27], [0.3, 0.2]]) b.at(new T.TorusGeometry(r, 0.035, 6, 24).rotateX(PI / 2), 0, y, 0); b.mesh(new T.MeshStandardMaterial({ color: 0xcfeee6, roughness: 0.05, metalness: 0.1, emissive: 0xbfeee2, emissiveIntensity: 0.55, envMapIntensity: 4 }), false, g); g.add(new T.Mesh(new T.CylinderGeometry(0.15, 0.15, 0.62, 16), shine(0xffd79a, 1.7))); const m = bag(); for (const y of [-0.37, 0.37]) m.rod(0, y, 0, 0.24, 0.06, 0, 0, 20); for (let i = 0; i < 4; i++) m.rod(Math.cos(i * PI / 2) * 0.33, 0, Math.sin(i * PI / 2) * 0.33, 0.015, 0.74); m.mesh(brass, false, g); g.scale.setScalar(0.85); scene.add(g); bits.lens = g; bits.lensGlow = glow(0xffd79a, 0.5, 1.7, 0, 0, 0); }
    bits.glass = new T.Mesh(new T.CylinderGeometry(0.6, 0.6, 1.3, 20), shine(0xffdfa8, 8)); bits.glass.position.set(TX, LAMP_Y, TZ); scene.add(bits.glass); bits.star = glow(0xffd9a0, 0.8, 8, TX, LAMP_Y, TZ);
    // les deux faisceaux dans l'air
    const RAY = 28, rm = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { uTime: U.uTime, uK: { value: 1 } }, vertexShader: 'varying vec3 vN,vV,vP;varying float vL;void main(){vL=uv.y;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: 'varying vec3 vN,vV,vP;varying float vL;uniform float uTime,uK;' + NOISE + 'void main(){float f=pow(abs(dot(normalize(vN),vV)),2.2),d=1.-vL,n=.65+.7*fbm(vP.xz*.35+vec2(uTime*.12,vP.y*.4));float a=f*(.02+.26*exp(-d*4.2))*n*smoothstep(0.,.25,vL)*smoothstep(0.,2.,vP.y)*uK;gl_FragColor=vec4(vec3(1.,.86,.62)*a,1.);}' });
    for (let i = 0; i < 2; i++) { const g = new T.CylinderGeometry(0.45, RAY * 0.14, RAY, 32, 1, true); g.translate(0, -RAY / 2, 0); g.rotateX(-PI / 2); const m = new T.Mesh(g, rm); m.position.set(TX, LAMP_Y, TZ); m.frustumCulled = false; scene.add(m); bits.rays.push(m); } bits.rayK = rm.uniforms.uK;
    // la bruine
    const n = 320, p = new Float32Array(n * 6), k = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const a = [grain(i, 1), grain(i, 2), grain(i, 3)]; p.set([...a, ...a], i * 6); k.set([0, grain(i, 4), 1, grain(i, 4)], i * 4); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('k', new T.BufferAttribute(k, 2));
    bits.rain = new T.LineSegments(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uC: { value: V(0, 0, 0) } }, vertexShader: 'attribute vec2 k;uniform float uTime;uniform vec3 uC;varying float a;void main(){vec3 b=vec3(16.,8.,24.);vec3 q=position*b;q.y-=uTime*(6.+k.y*2.);q=mod(q-uC,b)-b*.5+uC;q.y+=k.x*.22;q.x+=k.x*.02;a=.22*k.x;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}', fragmentShader: 'varying float a;void main(){gl_FragColor=vec4(.62,.72,.85,a);}' })); bits.rain.frustumCulled = false; scene.add(bits.rain);
  }

  // ---- Les personnages : des corps humains animés, tournés vers l'angle a -------------------------------------------
  const FILE = { meche: 'Female_Adult_04', bosco: 'Delivery_Male_01', zephyr: 'Male_Adult_18', perle: 'Female_Adult_15', masque: 'Security_Female_01', douanier: 'Security_Male_01', vigie: 'Security_Male_01', chien: 'Dog_GermanShepard_01' }, HER = { meche: 1, perle: 1, masque: 1 };
  const proto = {}, CLIP = {}; let props3;
  function copy(src) { // une copie qui partage la forme mais a ses propres os
    const to = src.clone(true), a = [], b = []; src.traverse(o => a.push(o)); to.traverse(o => b.push(o)); const twin = new Map(a.map((o, i) => [o, b[i]]));
    a.forEach((o, i) => { if (!o.isSkinnedMesh) return; const s = o.skeleton.clone(); s.bones = o.skeleton.bones.map(x => twin.get(x)); b[i].bind(s, o.bindMatrix); }); return to;
  }
  function makeFigure(who, rim = [0.1, 0.1, 0.1]) {
    const o = new T.Group(), g = copy(proto[FILE[who]]), own = [], dog = who === 'chien', bone = {}; g.scale.multiplyScalar(0.01 * (dog ? 0.95 : who === 'bosco' ? MEN * 1.06 : MEN)); o.add(g);
    g.traverse(m => { if (m.isBone) bone[m.name.replace(/^(Bip01|dog)_/, '')] = m; if (!m.isMesh) return; const n = m.material.name, hair = /opacity/.test(n), nor = root.PACK[n + '_normal']; m.material = patch(new T.MeshStandardMaterial({ map: upright(n + '_color', 1), ...(hair ? { alphaTest: 0.5, side: T.DoubleSide } : nor ? { normalMap: upright(n + '_normal') } : {}), roughness: hair ? 0.9 : /head/.test(n) ? 0.62 : 0.78 }), { folk: 1, rim, glow: 0.1 }); own.push(m.material.userData.own); m.receiveShadow = false; m.frustumCulled = false; });
    const f = { who, o, g, own, bone, dog, her: HER[who], now: '', v: 0, px: 0, pz: 0, seen: -9, gait: 0, rest: {} }; if (dog) for (const k in bone) f.rest[k] = bone[k].quaternion.clone();
    else { f.mx = new T.AnimationMixer(g); f.act = {}; }
    if (who === 'douanier') { f.lamp = new T.Group(); f.lamp.add(new T.Mesh(props3.lantern, props3.lanternM), new T.Mesh(props3.flame, props3.flameM)); f.lamp.scale.setScalar(0.92); o.add(f.lamp); }
    if (who === 'vigie') { const s = new T.Mesh(props3.crate, props3.crateM), z = props3.crate.boundingBox.getSize(V(0, 0, 0)); s.scale.set(0.78 / z.x, 0.42 / z.y, 0.78 / z.z); o.add(s); g.position.y = 0.42; const b = bag(); b.rod(0, 0, 0.12, 0.035, 0.26, PI / 2, 0, 12); b.rod(0, 0, 0.36, 0.045, 0.26, PI / 2, 0, 12); b.rod(0, 0, 0.5, 0.052, 0.04, PI / 2, 0, 12); f.spy = b.mesh(mats.brass, false, o); }
    f.up = g.position.y; return f;
  }
  const wp = b => b.getWorldPosition(V(0, 0, 0)), qa = new T.Quaternion(), qb = new T.Quaternion(), qc = new T.Quaternion();
  function turnBone(b, q) { b.parent.getWorldQuaternion(qa); b.getWorldQuaternion(qb); b.quaternion.copy(qa.invert().multiply(q).multiply(qb)); b.updateMatrixWorld(true); }
  function aimBone(f, b, child, side, up, fwd) { // oriente un os vers une direction du corps
    const c = Math.cos(f.o.rotation.y), s = Math.sin(f.o.rotation.y), d = V(side * c + fwd * s, up, -side * s + fwd * c).normalize(); turnBone(b, qc.setFromUnitVectors(wp(child).sub(wp(b)).normalize(), d));
  }
  function arm(f, k, a, b) { const B = f.bone; aimBone(f, B[k + '_UpperArm'], B[k + '_Forearm'], ...a); aimBone(f, B[k + '_Forearm'], B[k + '_Hand'], ...b); }
  function play(f, k, rate) { let a = f.act[k]; if (!a) a = f.act[k] = f.mx.clipAction(CLIP[k]); a.timeScale = rate; if (f.now === k) return; a.reset().play(); a.timeScale = rate; if (f.now) { f.act[f.now].fadeOut(0.22); a.fadeIn(0.22); } else a.time = grain(f.o.position.x, f.o.position.z) * CLIP[k].duration; f.now = k; }
  function pose(f, x, z, a, t, dt, o = {}) {
    f.o.visible = true; const gap = Math.hypot(x - f.px, z - f.pz); if (dt > 0 && gap < 1.2 && t - f.seen < 0.5) f.v += (Math.min(6, gap / dt) - f.v) * ease(dt, 9); else if (dt > 0) f.v = 0; if (o.moving === false && f.v < 0.6) f.v *= 0.6; f.px = x; f.pz = z; f.seen = t;
    f.o.position.set(x, 0, z); f.o.rotation.y = PI / 2 - a; for (const u of f.own) u.uAlpha.value = o.alpha === undefined ? 1 : o.alpha; const moving = f.v > 0.25; f.gait += f.v * dt;
    if (f.dog) { for (const k in f.rest) f.bone[k].quaternion.copy(f.rest[k]); f.o.updateMatrixWorld(true); const side = V(Math.cos(f.o.rotation.y), 0, -Math.sin(f.o.rotation.y)), w = f.gait * (f.v > 2.6 ? 4.2 : 6.5), s = moving ? (f.v > 2.6 ? 0.75 : 0.5) : 0, r = (k, q) => turnBone(f.bone[k], qc.setFromAxisAngle(side, q)); for (const [k, h] of [['L_UpperArm', 0], ['R_Thigh', 0.4], ['R_UpperArm', PI], ['L_Thigh', PI + 0.4]]) { r(k, Math.sin(w + h) * s); r(k.replace('UpperArm', 'Forearm').replace('Thigh', 'Calf'), (k.includes('Arm') ? 1 : -1) * -Math.max(0, Math.cos(w + h)) * s * 0.9); } r('Neck', moving ? 0.25 + Math.sin(w * 2) * 0.05 : 0.15 + Math.sin(t * 0.9 + x) * 0.18); f.bone.Tail && turnBone(f.bone.Tail, qc.setFromAxisAngle(V(0, 1, 0), Math.sin(t * 5 + z) * 0.35)); f.g.position.y = moving ? Math.abs(Math.sin(w)) * 0.03 : 0; return; }
    const her = f.her; f.g.rotation.x = 0; f.g.position.set(0, f.up, 0);
    if (o.flat) { play(f, her ? 'fidle' : 'idle', 0); f.g.rotation.x = -PI / 2; f.g.position.set(0, 0.13, 0.7); }
    else if (moving) { if (o.guard && f.v < 2.4) play(f, 'mfast', f.v / 1.55); else play(f, her ? 'frun' : 'run', f.v / 2.55); }
    else if (o.crouch) play(f, 'crouch', 1); else play(f, o.guard ? 'look' : her ? 'fidle' : 'idle', 1);
    f.mx.update(dt); f.o.updateMatrixWorld(true);
    if (o.flat) { if (f.lamp) { f.lamp.position.set(0.7, 0, 0.2); f.lamp.rotation.set(0, 0, 0); } if (f.spy) f.spy.position.set(0.5, 0.05, 0.3); return; }
    if (o.sneak && moving) for (const k of ['Spine1', 'Spine2']) if (f.bone[k]) turnBone(f.bone[k], qc.setFromAxisAngle(V(Math.cos(f.o.rotation.y), 0, -Math.sin(f.o.rotation.y)), 0.2)); // penché en avant : il se fait petit
    if (o.carry) { arm(f, 'L', [0.35, -0.75, 0.5], [-0.35, 0.25, 1]); arm(f, 'R', [-0.35, -0.75, 0.5], [0.35, 0.25, 1]); }
    else if (o.act) { const w = Math.sin(t * 7) * 0.12; arm(f, 'L', [0.2, -0.6, 0.7], [-0.25, 0.15 + w, 1]); arm(f, 'R', [-0.2, -0.6, 0.7], [0.25, 0.15 - w, 1]); }
    if (f.lamp) { arm(f, 'R', [-0.28, -0.85, 0.35], [-0.05, 0.05, 1]); const h = f.o.worldToLocal(wp(f.bone.R_Hand)); f.lamp.position.set(h.x, h.y - 0.33, h.z + 0.09); f.lamp.rotation.x = Math.sin(t * 5.3 + x) * (moving ? 0.12 : 0.03); }
    if (f.spy) { const h = f.o.worldToLocal(wp(f.bone.Head)); arm(f, 'R', [-0.55, 0.05, 0.85], [0.5, 0.45, 0.5]); f.spy.position.set(h.x - 0.03, h.y + 0.09, h.z + 0.1); }
  }

  // ---- Où le faisceau ne passe pas (rouge), et le pied des murs (vert) ; le même calcul que les règles -------------------
  let mask = null, maskKey = '';
  function bake(len, reach) {
    const key = len + '/' + reach; if (key === maskKey) return; maskKey = key; const k = 10, w = W * k, h = H * k, d = new Uint8Array(w * h * 4), wall = (a, b) => '#cT'.includes(tile(a, b));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = (x + 0.5) / k, b = (y + 0.5) / k, i = (y * w + x) * 4, in1 = wall(a, b); let ao = 1; if (!in1) for (const [r, v] of [[0.12, 0.35], [0.26, 0.2], [0.42, 0.12]]) if (wall(a - r, b) || wall(a + r, b) || wall(a, b - r) || wall(a, b + r)) ao -= v; d[i] = !in1 && Math.hypot(a - TX, b - TZ) < reach && SIM.sheltered(a, b, len) ? 255 : 0; d[i + 1] = ao * 255; d[i + 3] = 255; }
    if (mask) mask.dispose(); mask = new T.DataTexture(d, w, h); mask.magFilter = mask.minFilter = T.LinearFilter; mask.needsUpdate = true; U.uMask.value = mask;
  }

  // ---- Ce qui se dessine au sol : la lumière des gardes (dans une image vue de dessus), les ombres et les cercles ----------
  function sheet(max, attrs, mat, to) {
    const g = new T.BufferGeometry(), a = { position: new T.BufferAttribute(new Float32Array(max * 3), 3) }; for (const [k, n] of attrs) a[k] = new T.BufferAttribute(new Float32Array(max * n), n); for (const k in a) { a[k].setUsage(T.DynamicDrawUsage); g.setAttribute(k, a[k]); }
    const m = new T.Mesh(g, new T.ShaderMaterial({ depthWrite: false, side: T.DoubleSide, transparent: true, ...mat })); m.frustumCulled = false; m.renderOrder = 3; to.add(m);
    return { n: 0, max, start() { this.n = 0; }, put(x, y, z, ...v) { if (this.n >= max) return; const i = this.n++; a.position.setXYZ(i, x, y, z); let j = 0; for (const [k, n] of attrs) { for (let q = 0; q < n; q++) a[k].array[i * n + q] = v[j++]; } }, end() { g.setDrawRange(0, this.n); for (const k in a) a[k].needsUpdate = true; } };
  }
  let sight, rings, coneRT, coneScene, flatCam;
  function ground() {
    coneScene = new T.Scene(); flatCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); coneRT = new T.WebGLRenderTarget(960, 1408, { depthBuffer: false }); U.uCone.value = coneRT.texture;
    sight = sheet(3 * 30 * 16, [['col', 3], ['uv2', 2]], { depthTest: false, blending: T.AdditiveBlending, uniforms: { uWin: U.uWin }, vertexShader: 'attribute vec3 col;attribute vec2 uv2;uniform vec4 uWin;varying vec3 c;varying vec2 u;void main(){c=col;u=uv2;gl_Position=vec4((position.xz-uWin.xy)/uWin.zw*2.,0.,1.);}', fragmentShader: 'varying vec3 c;varying vec2 u;void main(){float s=min(u.y,1.-u.y),e=max(smoothstep(.965,.98,u.x),1.-smoothstep(0.,.05/max(u.x*3.,.3),s));gl_FragColor=vec4(c*mix(1.,.6,u.x),e);}' }, coneScene);
    rings = sheet(6 * 120, [['uv2', 2], ['col', 4], ['par', 2]], { vertexShader: 'attribute vec2 uv2,par;attribute vec4 col;varying vec2 u,p;varying vec4 c;void main(){u=uv2;c=col;p=par;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u,p;varying vec4 c;void main(){float d=length(u);if(d>1.||d<p.x)discard;if(p.y<1.&&atan(u.x,-u.y)/6.2832+.5>p.y)discard;float a=p.x>0.?1.:1.-smoothstep(.2,1.,d);gl_FragColor=vec4(c.rgb*c.rgb,c.a*a);}' }, scene);
  }
  const CORNER = [[-1, -1], [-1, 1], [1, 1], [-1, -1], [1, 1], [1, -1]];
  function ring(x, z, r, col, alpha = 1, thick = 0.07, sweep = 1, y = 0.05) { const i = thick ? Math.max(0.001, 1 - thick / Math.max(r, 0.01)) : 0; for (const [a, b] of CORNER) rings.put(x + a * r, y, z + b * r, a, b, col[0], col[1], col[2], alpha, i, sweep); }
  function shade(x, z, from, len, wide, alpha) { const c = Math.cos(from), s = Math.sin(from); for (const [a, b] of CORNER) { const p = (a + 0.72) * len, q = b * wide; rings.put(x + c * p - s * q, 0.03, z + s * p + c * q, a, b, 0, 0, 0, alpha, 0, 1); } }
  function shadow(x, z, on, lit, size = 1) { // l'ombre portée du personnage : elle fuit la lumière la plus forte
    ring(x, z, 0.42 * size, [0, 0, 0], 0.75, 0, 1, 0.025); const d = Math.hypot(x - TX, z - TZ), a = Math.atan2(z - TZ, x - TX), b = U.uBeam.value, off = Math.abs((x - TX) / d * b.y - (z - TZ) / d * b.x); if (on && off < b.z && !SIM.sheltered(x, z, K('shadow'))) { shade(x, z, a, 1.5 * size, 0.3 * size, 0.85); return; }
    let best = null, bd = 1; for (const l of lit) { const q = Math.hypot(x - l[0], z - l[1]); if (q > 0.35 && q / l[2] < bd) { bd = q / l[2]; best = l; } } if (best) shade(x, z, Math.atan2(z - best[1], x - best[0]), (0.6 + bd) * size, 0.28 * size, 0.7 * (1 - bd * 0.6));
  }
  function cone(v, g, tune, blind) {
    const hot = g.st === 'chasse' ? 1 : g.sus, col = [1, mix(0.72, 0.2, hot), mix(0.36, 0.1, hot)];
    if (g.kind === 'chien') { const c = [1, mix(0.8, 0.27, hot), mix(0.5, 0.24, hot)]; ring(g.x, g.y, tune.dog_smell, c, 0.2, 0); ring(g.x, g.y, tune.dog_smell, c, 0.75, 0.05); return; }
    const r = g.kind === 'vigie' ? tune.watch_see : tune.guard_see, half = SIM.rad(g.kind === 'vigie' ? tune.watch_angle : tune.guard_angle), n = 28; let last = null;
    for (let i = 0; i <= n; i++) { const a = g.a - half + 2 * half * i / n, dx = Math.cos(a), dy = Math.sin(a); let d = 0.2; while (d < r && !blind(v, g.x + dx * d, g.y + dy * d)) d += 0.1; d = Math.min(d, r); const p = [g.x + dx * d, g.y + dy * d, i / n]; if (last) { sight.put(g.x, 0, g.y, ...col, 0, (last[2] + p[2]) / 2); sight.put(last[0], 0, last[1], ...col, 1, last[2]); sight.put(p[0], 0, p[1], ...col, 1, p[2]); } last = p; }
  }

  // ---- Mettre en route -----------------------------------------------------------------------------------------
  const LEVEL = [{ px: 1.75, aa: 4, bloom: 1 }, { px: 1.25, aa: 2, bloom: 1 }, { px: 0.85, aa: 0, bloom: 0 }]; let lv = 0, fine = 1, sized = [1, 1], comp = null, ratio = 1;
  function start(canvas, level = 0) {
    try { gl = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); } catch (e) { return false; }
    lv = CHEAP ? 2 : level; gl.info.autoReset = false; gl.setClearColor(0x05080e, 1); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.toneMapping = T.ACESFilmicToneMapping; cam = new T.PerspectiveCamera(38, 1, 1, 240); scene = new T.Scene(); scene.fog = new T.FogExp2(0x0e161f, 0.006); ok = true; load(); return true;
  }
  const script = src => new Promise((yes, no) => { const s = document.createElement('script'); s.onload = yes; s.onerror = () => no(Error('fichier ' + src)); s.src = src; document.head.append(s); });
  async function pack(src, quiet) { // lit le fichier morceau par morceau pour savoir où on en est ; sa première ligne donne sa taille, car le serveur le compresse
    let r; try { r = await fetch(src, quiet ? { priority: 'low' } : {}); } catch (e) { return script(src); } // ouvert depuis le disque, fetch est refusé
    if (!r.ok) throw Error('fichier ' + src); if (!r.body || !r.body.getReader) return script(src);
    const read = r.body.getReader(), got = []; let n = 0, total = 0; for (;;) { const { done, value } = await read.read(); if (done) break; got.push(value); n += value.length; if (!total) total = +(new TextDecoder().decode(got[0].subarray(0, 40)).match(/\d+/) || [0])[0]; if (total && !quiet) part = Math.min(1, n / total) * 0.9; }
    const u = URL.createObjectURL(new Blob(got, { type: 'text/javascript;charset=utf-8' })); try { await script(u); } finally { URL.revokeObjectURL(u); }
  }
  const step = v => { if (part !== null) part = v; return new Promise(r => setTimeout(r)); }; // laisse la barre se dessiner
  let sharp = 0; // combien d'images fines sont posées
  async function sharpen() { // le jeu tourne déjà : les images fines remplacent les réduites, une à la fois pour ne pas le faire sauter
    const rest = ms => new Promise(r => setTimeout(r, ms));
    for (let go = 0; !root.FINE; go++) try { await pack('assets/pack-fine.js?v=3', true); } catch (e) { if (go > 2) return; await rest(8000 * (go + 1)); } // sans elles, on joue avec les réduites
    for (const k in root.FINE) { const t = texs.get(k), i = new Image(); i.src = root.FINE[k]; delete root.FINE[k]; if (!t) continue; try { await i.decode(); } catch (e) { continue; } t.dispose(); t.image = i; t.needsUpdate = true; sharp++; await rest(80); }
  }
  async function load() {
    try {
      if (!root.PACK) await pack('assets/pack.js?v=3'); await step(0.91);
      { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [a, b] of [[0, 1], [0.25, 0.38], [0.6, 0.08], [1, 0]]) r.addColorStop(a, `rgba(255,255,255,${b})`); g.fillStyle = r; g.fillRect(0, 0, 128, 128); soft = new T.CanvasTexture(c); }
      U.uGrass.value = upright('leafy_grass_Diffuse', 1);
      mats = { stone: pbr('medieval_blocks_03', {}, {}, true), floor: pbr('cobblestone_floor_08', {}, { floor: 1 }, true), wood: pbr('weathered_planks', { color: 0xd8c4ac }, {}, true), iron: plain(0x5a636e, { metalness: 0.3, roughness: 0.5 }, { glow: 0.12 }), brass: plain(0xc79a4a, { metalness: 0.85, roughness: 0.35 }) };
      const people = [...new Set(Object.values(FILE))], things = ['wooden_crate_02', 'wine_barrel_01', 'wooden_lantern_01', 'street_lamp_01', 'rock_moss_set_01'], got = await Promise.all([...people, ...things].map(model)); await step(0.94); people.forEach((k, i) => { proto[k] = got[i]; });
      const geo = {}; got.slice(people.length).forEach((s, i) => { geo[things[i]] = {}; s.traverse(m => { if (m.isMesh) { m.geometry.computeBoundingBox(); geo[things[i]][m.name] = m.geometry; } }); });
      const rocks = Object.values(geo.rock_moss_set_01); rocks.forEach(g => { g.center(); g.computeBoundingBox(); g.translate(0, -g.boundingBox.min.y, 0); });
      props3 = { crate: geo.wooden_crate_02.wooden_crate_02, crateM: pbr('wooden_crate_02'), barrel: geo.wine_barrel_01.wine_barrel_01, barrelM: pbr('wine_barrel_01'), lantern: geo.wooden_lantern_01.wooden_lantern_01, lanternM: pbr('wooden_lantern_01'), flame: new T.CylinderGeometry(0.045, 0.05, 0.13, 10).translate(0, 0.16, 0), flameM: shine(0xffa552, 7), lamp: geo.street_lamp_01.street_lamp_01, bulb: geo.street_lamp_01.street_lamp_01_bulb, lampM: pbr('street_lamp_01'), shrub: leaves(), shrubM: patch(new T.MeshStandardMaterial({ map: tex('shrub_03_Diffuse', 1), color: 0x9fb878, side: T.DoubleSide, roughness: 0.9 }), { sway: 1 }), rocks, rockM: pbr('rock_moss_set_01') };
      const clips = root.PACK.moves; for (const k in clips) CLIP[k] = new T.AnimationClip(k, clips[k].d, clips[k].t.map(track));
      const h = new T.HDRLoader().parse(hdr(root.PACK.sky)), e = new T.DataTexture(h.data, h.width, h.height, T.RGBAFormat, h.type); e.mapping = T.EquirectangularReflectionMapping; e.minFilter = e.magFilter = T.LinearFilter; e.flipY = true; e.needsUpdate = true; const sky = () => { const pm = new T.PMREMGenerator(gl); scene.environment = pm.fromEquirectangular(e).texture; pm.dispose(); }; sky(); scene.background = e;
      gl.domElement.addEventListener('webglcontextrestored', () => { sky(); if (moon) moon.userData.key = ''; build(); }); // un téléphone peut reprendre la carte graphique quand on change d'application
      moon = new T.DirectionalLight(0x9db8ff, 1); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -20, right: 20, top: 24, bottom: -24, near: 1, far: 70 }); moon.shadow.bias = -0.0008; moon.shadow.normalBias = 0.03; moon.shadow.autoUpdate = false; scene.add(moon, moon.target);
      island(props3); movers(props3); ground(); await Promise.all(jobs); await step(0.97); const all = Object.keys(FILE).map(k => makeFigure(k)); await Promise.all(jobs); jobs = []; all.forEach(f => scene.add(f.o)); composer(); gl.setRenderTarget(comp.renderTarget1); const compiled = gl.compileAsync(scene, cam); gl.setRenderTarget(null); await compiled; all.forEach(f => scene.remove(f.o)); // tout est prêt avant la première image
      ready = true; build(); sharpen();
    } catch (e) { failed = e.message; console.error(e); }
  }
  function build() { // l'image et ses effets, à la finesse voulue
    const q = LEVEL[lv], [w, h] = sized; ratio = (CHEAP ? 0.5 : Math.min(q.px, root.devicePixelRatio || 1)) * fine; gl.setPixelRatio(ratio); gl.setSize(w, h, false); if (ready) composer();
  }
  function composer() { // les effets de lumière ; les matières se préparent pour cette cible, sinon la première image fige le jeu
    const q = LEVEL[lv], [w, h] = sized; if (comp) { comp.renderTarget1.dispose(); comp.renderTarget2.dispose(); comp.passes.forEach(p => p.dispose && p.dispose()); }
    comp = new T.EffectComposer(gl, new T.WebGLRenderTarget(w * ratio, h * ratio, { type: T.HalfFloatType, samples: q.aa })); comp.setPixelRatio(ratio); comp.setSize(w, h); comp.addPass(new T.RenderPass(scene, cam)); if (q.bloom) comp.addPass(new T.UnrealBloomPass(new T.Vector2(w / 2, h / 2), K('bloom'), 0.5, 1.1)); comp.addPass(new T.OutputPass());
  }
  function size(w, h) { if (!ok) return; sized = [Math.max(1, w), Math.max(1, h)]; build(); }
  function setLevel(n) { lv = n; fine = 1; seen = slow = was = flat = rest = past.length = 0; build(); }
  // Un téléphone qui peine dessine moins fin, tant que ça sert. Si deux baisses n'y changent rien, le frein est ailleurs
  // (mode économie d'énergie, par exemple) : on rend la finesse, et on revérifie plus tard.
  let slow = 0, seen = 0, was = 0, flat = 0, rest = 0; const past = [];
  function pace(ms) {
    if (CHEAP || !ready || ms > 1500) return; seen++; slow += Math.min(ms, 100); if (slow < 1200 || seen < 6) return; const mean = slow / seen; seen = slow = 0;
    if (rest > 0) { rest -= 1.2; return; } if (mean <= 21 || (lv > 1 && fine <= 0.56)) { was = flat = past.length = 0; return; }
    flat = was && mean > was * 0.93 ? flat + 1 : 0; was = mean; if (flat >= 2) { [lv, fine] = past[past.length - 2]; was = flat = past.length = 0; rest = 90; build(); return; }
    past.push([lv, fine]); if (lv < 2) lv++; else fine = Math.max(0.55, fine - 0.15); build();
  }

  // ---- La caméra -------------------------------------------------------------------------------------------------
  const ray = V(0, 0, 0); let VW = 1, VH = 1;
  function aim(c, w, h, tune) { // penchée, elle regarde le point (c.x, c.y) du sol
    if (!ok) return; VW = w; VH = h; const tilt = SIM.rad(tune.cam_tilt), wide = w < h ? tune.cam_tall : tune.cam_wide; cam.fov = 38; cam.aspect = w / h; cam.near = 2; cam.far = 260; const d = wide / 2 / (Math.tan(SIM.rad(19)) * cam.aspect);
    cam.position.set(c.x, Math.sin(tilt) * d, c.y + Math.cos(tilt) * d); cam.lookAt(c.x, 0, c.y); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  function toScreen(x, y, h = 0) { // un point de la carte, à la hauteur h, sur l'écran
    ray.set(x, h, y).applyMatrix4(cam.matrixWorldInverse); if (ray.z > -2) return [VW / 2 + (x - cam.position.x) * 60, VH + 4000]; ray.applyMatrix4(cam.projectionMatrix); return [(ray.x + 1) / 2 * VW, (1 - ray.y) / 2 * VH];
  }
  function toWorld(px, py) { ray.set(px / VW * 2 - 1, 1 - py / VH * 2, 0.5).unproject(cam).sub(cam.position); if (ray.y > -0.02) ray.y = -0.02; const k = cam.position.y / -ray.y; return [cam.position.x + ray.x * k, cam.position.z + ray.z * k]; }

  // ---- Une image -------------------------------------------------------------------------------------------------
  let night = 1, doors = '', shownT = -9; const lit = [];
  function beam(t, tune, on, air) { const a = SIM.beamAt(t, tune), w = SIM.rad(tune.beam_angle); U.uBeam.value.set(Math.cos(a), Math.sin(a), Math.sin(w), tune.beam_reach); U.uOn.value = on ? 1 : 0; bits.glass.visible = bits.star.visible = on; bits.rayK.value = air; bits.rays.forEach((m, i) => { m.visible = on; m.lookAt(TX + Math.cos(a + i * PI) * 38, 0, TZ + Math.sin(a + i * PI) * 38); }); }
  function lights(list, x, z) { list.sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z)); for (let i = 0; i < MAXL; i++) { const l = list[i]; if (l) { U.uL.value[i].set(l[0], l[5] || 2.2, l[1], l[2]); U.uLC.value[i].set(...l[4]).multiplyScalar(l[3]); } else U.uL.value[i].set(0, 0, 0, 0); } }
  function mood(x, z, k, sky) { // la lune, le ciel, et ce que l'ombre de la lune doit couvrir
    gl.toneMappingExposure = K('exposure'); U.uPow.value.set(K('beam_light'), K('lamp_light'), K('lantern_light')); U.uWet.value = K('wet'); moon.intensity = K('moon') * k; scene.environmentIntensity = K('sky') * k; scene.backgroundIntensity = sky; const b = comp.passes.find(p => p.strength !== undefined); if (b) b.strength = K('bloom');
    const cx = 9, cz = Math.round(z / 8) * 8, key = cz + doors; if (moon.userData.key !== key) { moon.userData.key = key; moon.target.position.set(cx, 0, cz); moon.position.set(cx - 14, 26, cz + 12); moon.shadow.needsUpdate = true; }
    bits.rain.material.uniforms.uC.value.set(x, 4, z);
  }
  function show() { gl.info.reset(); coneScene.visible = true; gl.setRenderTarget(coneRT); gl.setClearColor(0, 0); gl.clear(); gl.render(coneScene, flatCam); gl.setRenderTarget(null); gl.setClearColor(0x05080e, 1); comp.render(); }
  const WARM = [1, 0.62, 0.27], MOON = [0.3, 0.45, 0.7], person = (k, who, rim) => { const id = k + who; let f = folk.get(id); if (!f) { folk.set(id, f = makeFigure(who, rim)); scene.add(f.o); } return f; };
  function render(s) { // { v, cast, me, t, calm, tune, stride, mark, aimSkill, fx, blind, at }
    if (!ok) return; if (!ready) { gl.setRenderTarget(null); gl.clear(); return; } const { v, cast, tune } = s, on = v.lens.st === 0, bob = s.calm ? 0 : Math.sin(s.t * 3) * 0.07; U.uTime.value = s.calm ? 0 : s.t; bake(tune.shadow, tune.beam_reach); beam(v.t, tune, on, 0.55); const gap = s.t - shownT, dt = gap < 0 || gap > 1 ? 0 : Math.min(gap, 0.1), jump = gap < 0 || gap > 1 || s.calm ? 99 : gap; shownT = s.t; night += ((on ? 1 : 0.42) - night) * ease(jump, 3);
    const near = (x, z, r = 0) => Math.abs(z - s.at.y) < 24 + r, L = lit; L.length = 0; SIM.LAMPS.forEach(([x, y], i) => { const b = bits.lamps[i], l = !v.lamps[i]; b.b.material = l ? b.on : b.off; b.g.visible = l; if (l) L.push([x + 0.5, y + 0.5, tune.lamp_reach * 1.12, 1, WARM, 2.3]); });
    bits.gates.forEach(g => { const to = v.open[g.n] ? 1 : 0; g.k += (to - g.k) * ease(jump, 7); g.m.rotation.y = g.swing * g.k; }); bits.herse.position.y += ((v.open[2] ? -1.75 : -v.turned * 0.9) - bits.herse.position.y) * ease(jump, 8); doors = v.open.join('') + bits.gates.map(g => g.k > 0.95 ? 1 : 0).join(''); bits.wheels.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (v.wheels[i] && !v.open[2] ? s.t * 3 : v.turned * 6); });
    v.keys.forEach((k, i) => { const m = bits.keys[i]; m.visible = !k.got; m.position.set(k.x, 0.6 + bob, k.y); m.rotation.y = s.calm ? 0.4 : s.t * 1.5; if (!k.got) L.push([k.x, k.y, 1.5, 0.9, WARM, 0.9]); }); v.loot.forEach((k, i) => { bits.loot[i].visible = !k.got; bits.loot[i].position.set(k.x, 0, k.y); bits.loot[i].rotation.y = 0.3 + i; if (!k.got) L.push([k.x, k.y, 1.2, 0.5, WARM, 1.1]); });
    const lamps = L.filter(l => l[5] === 2.3); sight.start(); rings.start(); folk.forEach(f => { f.o.visible = false; });
    for (const g of v.guards) { const out = g.st === 'dort'; if (!near(g.x, g.y)) continue; pose(person('g' + g.n, g.kind, [0.09, 0.07, 0.05]), g.x, g.y, g.a, s.t, dt, { guard: true, flat: out }); shadow(g.x, g.y, on, lamps, g.kind === 'chien' ? 0.8 : 1); if (!out) { cone(v, g, tune, s.blind); if (g.kind === 'douanier') L.push([g.x + Math.cos(g.a) * 0.45, g.y + Math.sin(g.a) * 0.45, on ? 1.5 : 2.4, 0.55, WARM, 0.9]); } }
    v.players.forEach((p, i) => {
      const role = cast[i].role, who = p.masked ? 'masque' : role, hc = rgb(HERO[role]), mine = i === s.me, carry = v.lens.st === 1 && v.lens.by === i, f = person('p' + i, who, hc.map(c => c * c * 0.4)); if (!near(p.x, p.y)) return;
      pose(f, p.x, p.y, p.a, s.t, dt, { moving: p.moving, sneak: !p.run && !carry, carry, act: p.act >= 0 && !p.moving, crouch: p.hidden, alpha: p.away ? 0.3 : p.hidden ? 0.75 : 1 }); shadow(p.x, p.y, on, lamps);
      if (p.caged < 0) { ring(p.x, p.y, mine ? 0.52 : 0.44, hc, mine ? 0.95 : 0.5, mine ? 0.06 : 0.035); if (p.spot > 0.05) ring(p.x, p.y, 0.7, [1, 0.35, 0.28], 0.5 + p.spot * 0.5, 0.1, p.spot); } if (!on && p.caged < 0 && !p.away) L.push([p.x, p.y, 5.5, 0.5, MOON, 5]); else L.push([p.x, p.y, 1.8, mine ? 0.3 : 0.2, MOON, 3]);
      if (carry) { bits.lens.position.set(p.x + Math.cos(p.a) * 0.5, 1.12, p.y + Math.sin(p.a) * 0.5); L.push([p.x, p.y, 2.4, 0.7, WARM, 1.2]); }
    });
    bits.lens.visible = bits.lensGlow.visible = v.lens.st > 0; bits.lens.rotation.y = s.calm ? 0 : s.t; if (v.lens.st === 2) { bits.lens.position.set(v.lens.x, 0.5 + bob, v.lens.y); L.push([v.lens.x, v.lens.y, 2.4, 1, WARM, 1.2]); } if (v.lens.st === 3) bits.lens.position.set(9, 0.6, 61.6); bits.lensGlow.position.copy(bits.lens.position); L.push([9, 61.6, 3.6, 0.7, WARM, 1.7]); // le fanal de la barque
    if (s.aimSkill) ring(...s.aimSkill, [1, 0.76, 0.35], 0.9, 0.09); if (s.mark) { const k = s.mark.t / 0.7; ring(s.mark.x, s.mark.y, 0.5 - k * 0.25, [0.96, 0.92, 0.82], 1 - k, 0.08); }
    for (const r of s.fx) ring(...r); sight.end(); rings.end(); win.set(s.at.x, s.at.y - 2, 30, 44); lights(L, s.at.x, s.at.y); scene.fog.density = 0.004; mood(s.at.x, s.at.y, night, K('sky_seen') * 0.6); show();
  }
  function menu(t, low, w, h, tune) { // la cour vue de tout près, derrière les menus
    if (!ok) return; if (!ready) { gl.setRenderTarget(null); gl.clear(); return; } const dt = Math.max(0, Math.min(0.1, t - shownT)); shownT = t; bake(tune.shadow, tune.beam_reach); U.uTime.value = t; beam(t * 1.2 + 3, tune, true, 1.1); folk.forEach(f => { f.o.visible = false; }); bits.lens.visible = bits.lensGlow.visible = false; bits.lamps.forEach(m => { m.b.material = m.on; m.g.visible = true; }); bits.keys.forEach(m => { m.visible = false; }); sight.start(); sight.end(); rings.start(); const L = SIM.LAMPS.map(([x, y]) => [x + 0.5, y + 0.5, 4.2, 1.1, WARM, 2.3]);
    const tall = w < h; SIM.ROLES.forEach((r, i) => { const x = (tall ? [7.75, 8.6, 9.42, 10.25] : [9.2, 9.85, 10.5, 11.15])[i], z = (tall ? 12.4 : 14.9) + [0, 0.35, 0.3, -0.05][i]; pose(person('m' + r, r, rgb(HERO[r]).map(c => c * c * 0.3)), x, z, PI / 2 + [0.35, 0.1, -0.12, -0.35][i], t, dt, {}); shadow(x, z, false, L); });
    L.push([9, 16.2, 6, 0.75, [1, 0.72, 0.45], 2.6]); rings.end(); lights(L, 9, 14); const sway = Math.sin(t * 0.1) * 0.5; cam.fov = tall ? 66 : 48; cam.aspect = w / h; cam.near = 0.5; cam.far = 260; cam.position.set(9 + sway * (tall ? 0.5 : 1), tall ? 1.0 : 1.3, 18.1); cam.lookAt(9 + sway * 0.3, tall ? 0.85 : 2.1, 12); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); win.set(9, 14, 30, 44); scene.fog.density = 0.014; mood(9, 14, 1, K('sky_seen')); show();
  }

  // ---- Les portraits des menus -------------------------------------------------------------------------------------
  const pics = new Map();
  function portrait(who) {
    if (pics.has(who)) return pics.get(who); if (!ready) return null; const w = 288, h = 352, rt = new T.WebGLRenderTarget(w, h, { samples: CHEAP ? 0 : 4 }), sc = new T.Scene(), f = makeFigure(who, rgb(HERO[who === 'masque' ? 'perle' : who] || '#ff8a3c').map(c => c * c * 0.4)), c = new T.PerspectiveCamera(20, w / h, 0.5, 50), up = who === 'vigie' ? 0.42 : 0, dog = who === 'chien'; if (!U.uMask.value) bake(2.4, 30);
    sc.add(f.o); sc.environment = scene.environment; sc.environmentIntensity = 0.5; pose(f, -40, -40, dog ? PI * 0.2 : PI * 0.4, 1, 0.01); c.position.set(-40, 1.35 + up, -40 + 5.6 + up * 2.6); c.lookAt(-40, (dog ? 0.55 : 0.82) + up / 2, -40);
    const keep = [U.uOn.value, U.uPow.value.clone(), U.uL.value.map(v => v.clone()), U.uLC.value.map(v => v.clone()), gl.toneMapping]; U.uOn.value = 0; U.uPow.value.set(1, 1, 0); U.uL.value.forEach(v => v.set(0, 0, 0, 0)); [[-38.4, 2.6, -37.2, 2.6, 1.9, 1.4], [-42, 2.4, -39.4, 0.7, 1.1, 1.7]].forEach(([x, y, z, r, g, b], i) => { U.uL.value[i].set(x, y, z, 9); U.uLC.value[i].set(r, g, b); });
    gl.toneMapping = T.NoToneMapping; gl.setRenderTarget(rt); gl.setClearColor(0, 0); gl.clear(); gl.render(sc, c); const px = new Uint8Array(w * h * 4); gl.readRenderTargetPixels(rt, 0, 0, w, h, px); gl.setRenderTarget(null); gl.setClearColor(0x05080e, 1); rt.dispose(); [U.uOn.value, , , , gl.toneMapping] = keep; U.uPow.value.copy(keep[1]); keep[2].forEach((v, i) => { U.uL.value[i].copy(v); U.uLC.value[i].copy(keep[3][i]); });
    const curve = Uint8Array.from({ length: 256 }, (_, i) => Math.min(255, Math.pow(i / 255, 1 / 2.2) * 255)), out = document.createElement('canvas'); out.width = w; out.height = h; const x = out.getContext('2d'), im = x.createImageData(w, h); for (let y = 0; y < h; y++) for (let i = 0; i < w * 4; i++) { const v = px[(h - 1 - y) * w * 4 + i]; im.data[y * w * 4 + i] = i % 4 === 3 ? v : curve[v]; } x.putImageData(im, 0, 0); pics.set(who, out); return out;
  }
  function figure(c, who, x, y, s, o = {}) { if (o.mask) who = 'masque'; const p = portrait(who); if (!p) return; const h = 126 * s, w = h * p.width / p.height; c.drawImage(p, x - w / 2, y - h * 0.9, w, h); }
  root.WORLD = { start, size, pace, aim, toScreen, toWorld, render, menu, figure, setLevel, get level() { return lv; }, get ready() { return ready; }, get failed() { return failed; }, get progress() { return part; }, get sharp() { return sharp; }, get ok() { return ok; }, get info() { return ready ? { calls: gl.info.render.calls, tris: gl.info.render.triangles, ratio, lv } : null; }, get debug() { return { scene, cam, folk, moon, bits }; } };
})(window);
