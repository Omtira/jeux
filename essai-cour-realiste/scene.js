// PROTOTYPE - NOT FOR PRODUCTION
// La cour du phare en rendu réaliste : une scène d'essai pour juger l'image et la fluidité sur téléphone.
(() => {
const T = THREE, C = k => CONFIG[k].value, $ = id => document.getElementById(id), PI = Math.PI;
let s = CONFIG.seed; const rng = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wait = $('wait');
let R; try { R = new T.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' }); } catch (e) { wait.textContent = "Ce navigateur n'affiche pas la 3D. Essaie avec Chrome ou Safari à jour."; return; }
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = C('exposure');
const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, 0.1, 160);
scene.fog = new T.FogExp2(0x141b23, C('fog'));
const V = (x, y, z) => new T.Vector3(x, y, z), ANISO = Math.min(4, R.capabilities.getMaxAnisotropy());

// ---------- fichiers ----------
const bytes = k => { const b = atob(PACK[k].split(',')[1]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
const jobs = [];
const tex = (k, color, tile) => { const t = new T.Texture(); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = ANISO; t.flipY = !!tile; if (color) t.colorSpace = T.SRGBColorSpace; const i = new Image(); jobs.push(new Promise((ok, no) => { i.onload = () => { t.image = i; t.needsUpdate = true; ok(); }; i.onerror = () => no(Error('image ' + k)); })); i.src = PACK[k]; return t; };
const pbr = (n, o = {}, tile) => { const arm = PACK[n + '_arm'] && tex(n + '_arm', 0, tile); return new T.MeshStandardMaterial({ map: tex(n + '_Diffuse', 1, tile), normalMap: tex(n + '_nor_gl', 0, tile), ...(arm ? { aoMap: arm, roughnessMap: arm, metalnessMap: arm, metalness: 1, roughness: 1 } : { roughness: 0.85 }), ...o }); };
const glb = k => new T.GLTFLoader().parseAsync(bytes(k), '');

const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.28+vn(p*4.3+3.)*.17;}`;

// ---------- formes ----------
// plusieurs boîtes en une seule géométrie, avec les matières à l'échelle du monde
const bag = () => { const P = [], N = [], U = []; return {
  add(g, m, k) { g = g.index ? g.toNonIndexed() : g; if (m) g.applyMatrix4(m); const p = g.attributes.position.array, n = g.attributes.normal.array, u = g.attributes.uv.array;
    for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i + 1], p[i + 2]); N.push(n[i], n[i + 1], n[i + 2]); if (k) { const ax = Math.abs(n[i]), ay = Math.abs(n[i + 1]), az = Math.abs(n[i + 2]); if (ay > ax && ay > az) U.push(p[i] / k, p[i + 2] / k); else if (ax > az) U.push(p[i + 2] / k, p[i + 1] / k); else U.push(p[i] / k, p[i + 1] / k); } else U.push(u[i / 3 * 2], u[i / 3 * 2 + 1]); } return this; },
  box(x, y, z, w, h, d, k, ry) { const m = new T.Matrix4().makeRotationY(ry || 0).setPosition(x, y, z); return this.add(new T.BoxGeometry(w, h, d), m, k); },
  mesh(mat, cast = true) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); const o = new T.Mesh(g, mat); o.castShadow = cast; o.receiveShadow = true; scene.add(o); return o; } }; };
const solids = [], posts = []; // ce qui arrête les pas, et la caméra pour les murs
const solid = (x0, z0, x1, z1, h) => solids.push({ x0, z0, x1, z1, h });

const X = 8.5, ZB = -10, ZF = 11; // l'intérieur de la cour
const stone = pbr('medieval_blocks_03', {}, true), plaster = pbr('painted_plaster_wall', {}, true), wood = pbr('weathered_planks', {}, true);
const walls = bag(), caps = bag();
const wall = (x0, z0, x1, z1, h) => { const w = x1 - x0, d = z1 - z0; walls.box((x0 + x1) / 2, h / 2, (z0 + z1) / 2, w, h, d, 2.4); solid(x0, z0, x1, z1, h);
  const long = w > d, L = long ? w : d; for (let a = 0; a < L;) { const l = Math.min(L - a, mix(0.45, 0.8, rng())), t = 0.13 + rng() * 0.05, c = a + l / 2; caps.box(long ? x0 + c : (x0 + x1) / 2 + (rng() - 0.5) * 0.03, h + t / 2, long ? (z0 + z1) / 2 + (rng() - 0.5) * 0.03 : z0 + c, long ? l - 0.004 : w + 0.14, t, long ? d + 0.14 : l - 0.004, 2.4, (rng() - 0.5) * 0.02); a += l; } };
wall(-X - 0.6, ZB, -X, ZF, 2.5); wall(X, ZB, X + 0.6, ZF, 2.5); wall(-X - 0.6, ZF, X + 0.6, ZF + 0.6, 2.5);
wall(-X - 0.6, ZB - 0.6, -6.6, ZB, 2.8); wall(-3.6, ZB - 0.6, X + 0.6, ZB, 2.8); // l'ouverture reçoit la grille
wall(-3.4, 1.6, 0.4, 2.1, 1.25); wall(3.2, -3.4, 3.7, 0.2, 1.25); // murets pour se cacher
for (const x of [-6.75, -3.45]) { walls.box(x, 1.65, ZB - 0.3, 0.7, 3.3, 0.8, 2.4); caps.box(x, 3.4, ZB - 0.3, 0.86, 0.2, 0.96, 2.4); }
walls.mesh(stone); caps.mesh(stone);

// ---------- le sol : pavés mouillés, flaques, herbe au pied des murs ----------
const floor = pbr('cobblestone_floor_08', {}, true), wet = { value: C('wet') }, grass = { value: tex('leafy_grass_Diffuse', 1, true) }, time = { value: 0 };
floor.onBeforeCompile = q => { Object.assign(q.uniforms, { uWet: wet, uGrass: grass, uTime: time });
  q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
  q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform float uWet,uTime;uniform sampler2D uGrass;float gM,pM;' + NOISE)
    .replace('#include <map_fragment>', `#include <map_fragment>
      float edge=min(min(${X.toFixed(1)}-abs(vW.x),vW.z-(${ZB.toFixed(1)})),${ZF.toFixed(1)}-vW.z);
      float n=fbm(vW.xz*.9);gM=smoothstep(.12,-.12,edge-.25-n*1.5+.35);
      pM=smoothstep(.62-uWet*.22,.72-uWet*.2,fbm(vW.xz*.42+11.))*(1.-gM);
      vec3 gr=texture2D(uGrass,vW.xz*.55).rgb;diffuseColor.rgb=mix(diffuseColor.rgb*mix(1.,.62,uWet)*(.75+.5*n),gr*.8,gM);diffuseColor.rgb*=mix(1.,.5,pM);`)
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor*mix(1.,.5,uWet),.95,gM);roughnessFactor=mix(roughnessFactor,.1,pM);`)
    .replace('#include <opaque_fragment>', 'outgoingLight=outgoingLight/(1.+max(0.,max(outgoingLight.r,outgoingLight.g)-.9)*.75);\n#include <opaque_fragment>') // les reflets mouillés n'éblouissent pas
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      vec2 rp=vW.xz*9.;vec3 flatN=normalize((viewMatrix*vec4(normalize(vec3((vn(rp+uTime*1.7)-.5)*.05,1.,(vn(rp.yx-uTime*1.4)-.5)*.05)),0.)).xyz);normal=normalize(mix(normal,flatN,pM*.94));`); };
{ const g = new T.PlaneGeometry(2 * X + 1.2, ZF - ZB + 1.2); g.rotateX(-PI / 2); g.translate(0, 0, (ZF + ZB) / 2); const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 2.6, -p.getZ(i) / 2.6); const m = new T.Mesh(g, floor); m.receiveShadow = true; scene.add(m); }
{ const far = new T.Mesh(new T.CircleGeometry(150, 40).rotateX(-PI / 2), new T.MeshStandardMaterial({ color: 0x0a1118, roughness: 0.35 })); far.position.y = -0.35; scene.add(far); }

// ---------- le phare ----------
const TOP = V(0, 14.1, ZB - 3.6);
{ const paint = c => { const m = plaster.clone(); m.color.set(c); return m; }, white = paint(0xd9d4c8), red = paint(0x8a1c14), rad = y => mix(3.1, 2.05, Math.pow(y / 12, 0.85));
  const a = bag(), b = bag(), N = 6; for (let i = 0; i < N; i++) { const y0 = i * 12 / N, y1 = (i + 1) * 12 / N, g = new T.CylinderGeometry(rad(y1), rad(y0), y1 - y0, 40, 1, true), u = g.attributes.uv; for (let j = 0; j < u.count; j++) u.setXY(j, u.getX(j) * 6, u.getY(j) + i); (i % 2 ? b : a).add(g, new T.Matrix4().setPosition(TOP.x, (y0 + y1) / 2, TOP.z)); } a.mesh(white); b.mesh(red);
  const st = bag(); st.add(new T.CylinderGeometry(3.5, 3.7, 0.7, 40), new T.Matrix4().setPosition(TOP.x, 0.35, TOP.z), 2.4); st.add(new T.CylinderGeometry(2.85, 2.3, 0.45, 40), new T.Matrix4().setPosition(TOP.x, 12.1, TOP.z), 2.4); st.mesh(stone);
  const iron = new T.MeshStandardMaterial({ color: 0x14171b, roughness: 0.45, metalness: 0.8 }), ir = bag(), at = (x, y, z) => new T.Matrix4().setPosition(TOP.x + x, y, TOP.z + z);
  for (let i = 0; i < 28; i++) { const t = i / 28 * 2 * PI; ir.add(new T.CylinderGeometry(0.025, 0.025, 1, 5), at(Math.cos(t) * 2.72, 12.8, Math.sin(t) * 2.72)); } for (const y of [12.8, 13.3]) ir.add(new T.TorusGeometry(2.72, 0.035, 6, 48).rotateX(PI / 2), at(0, y, 0));
  for (let i = 0; i < 8; i++) { const t = i / 8 * 2 * PI; ir.add(new T.CylinderGeometry(0.05, 0.05, 2.3, 6), at(Math.cos(t) * 1.4, 13.45, Math.sin(t) * 1.4)); } ir.add(new T.ConeGeometry(1.9, 1.3, 24), at(0, 15.25, 0)); ir.add(new T.SphereGeometry(0.2, 12, 8), at(0, 16, 0)); ir.mesh(iron, false);
  const lens = new T.Mesh(new T.CylinderGeometry(0.62, 0.62, 1.5, 20), new T.MeshBasicMaterial({ color: new T.Color(9, 7.4, 4.6) })); lens.position.copy(TOP); scene.add(lens); }

// ---------- la remise du gardien ----------
{ const x = -6.1, z = -4.6, w = 4.8, d = 4.2, h = 2.7, body = bag().box(x, h / 2, z, w, h, d, 2), pm = plaster.clone(); pm.color.set(0xb9ad98); 
  const tri = new T.BufferGeometry(); { const p = [], n = [], u = []; for (const sx of [-1, 1]) { const q = [[-d / 2, 0], [d / 2, 0], [0, 1.5]]; if (sx < 0) q.reverse(); q.reverse(); for (const [a, b] of q) { p.push(x + sx * w / 2, h + b, z + a); n.push(sx, 0, 0); u.push(0, 0); } } tri.setAttribute('position', new T.Float32BufferAttribute(p, 3)); tri.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); tri.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); } body.add(tri, null, 2); body.mesh(pm); solid(x - w / 2, z - d / 2, x + w / 2, z + d / 2, h + 1);
  const rf = bag(), sl = Math.hypot(d / 2 + 0.35, 1.75); for (const k of [-1, 1]) for (let i = 0; i < 7; i++) { const g = new T.BoxGeometry(w + 0.5, 0.05, sl / 7 + 0.06), m = new T.Matrix4().makeRotationX(k * Math.atan2(1.75, d / 2 + 0.35) + k * 0.05), f = (i + 0.5) / 7; m.setPosition(x, h + 1.6 - f * 1.75, z + k * f * (d / 2 + 0.35)); const u = g.attributes.uv; for (let j = 0; j < u.count; j++) u.setXY(j, u.getX(j) * 3, u.getY(j) * 0.25 + i * 0.27); rf.add(g, m); }
  const rm = wood.clone(); rm.color.set(0xc4bcb2); rf.mesh(rm);
  const fr = bag(); const fx = x + w / 2; fr.box(fx + 0.03, 1.05, z + 0.6, 0.1, 2.1, 1, 1.4);
  fr.box(fx + 0.04, 2.02, z - 1.1, 0.12, 0.1, 1.1, 1.4); fr.box(fx + 0.04, 1.0, z - 1.1, 0.16, 0.1, 1.2, 1.4); for (const q of [-0.5, 0, 0.5]) fr.box(fx + 0.04, 1.5, z - 1.1 + q, 0.1, 1.0, 0.07, 1.4); fr.box(fx + 0.04, 1.5, z - 1.1, 0.09, 0.05, 1.0, 1.4); fr.mesh(wood);
  const pane = new T.Mesh(new T.PlaneGeometry(1, 1).rotateY(PI / 2), new T.MeshBasicMaterial({ color: new T.Color(1.9, 1.05, 0.4) })); pane.position.set(fx + 0.02, 1.5, z - 1.1); scene.add(pane);
  const l = new T.PointLight(0xffa04a, 9, 7, 2); l.position.set(fx + 0.7, 1.4, z - 1.1); scene.add(l); }

// ---------- lumières ----------
const moon = new T.DirectionalLight(0x9db8ff, C('moon')); moon.position.set(9, 15, 8); moon.target.position.set(0, 0, 0); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -15, right: 15, top: 15, bottom: -17, near: 1, far: 45 }); moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.03; moon.shadow.autoUpdate = false; scene.add(moon, moon.target);
const spot = (c, p, dist, ang, pen, size) => { const l = new T.SpotLight(c, p, dist, ang, pen, 2); l.castShadow = true; l.shadow.mapSize.set(size, size); l.shadow.bias = -0.0008; l.shadow.normalBias = 0.02; scene.add(l, l.target); return l; };
const beam = spot(0xffe2ae, C('beam_power'), 60, 0.2, 0.55, 1024); beam.position.copy(TOP); beam.shadow.camera.near = 4; beam.shadow.camera.far = 45;
const LAMPS = [[4.6, 4.4], [-1.6, -7.2]], lampL = LAMPS.map(([x, z], i) => { const l = spot(0xffa552, C('lamp_power'), 13, 1.15, 0.7, 512); l.position.set(x, 3.35, z); l.target.position.set(x, 0, z + 0.01); l.shadow.camera.near = 0.5; return l; });
const torch = spot(0xffb25e, C('lantern_power'), 14, 0.62, 0.8, 512); torch.shadow.camera.near = 0.35; const halo = new T.PointLight(0xffa552, 2.2, 4, 2); scene.add(halo);

const soft = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.38)'); r.addColorStop(0.6, 'rgba(255,255,255,.08)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
const glow = (c, k, size, x, y, z) => { const m = new T.Sprite(new T.SpriteMaterial({ map: soft, color: new T.Color(c).multiplyScalar(k), blending: T.AdditiveBlending, depthWrite: false, fog: false })); m.scale.setScalar(size); m.position.set(x, y, z); scene.add(m); return m; };
for (const [x, z] of LAMPS) glow(0xff9d45, 0.55, 2.6, x, 3.4, z); glow(0xffd9a0, 0.9, 9, TOP.x, TOP.y, TOP.z + 0.8); const torchGlow = glow(0xffa552, 0.7, 1.1, 0, 0, 0);

// les deux faisceaux visibles dans la brume
const RAY = 26, rayM = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { uTime: time }, vertexShader: 'varying vec3 vN,vV;varying float vL;varying vec3 vP;void main(){vL=uv.y;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: 'varying vec3 vN,vV;varying float vL;varying vec3 vP;uniform float uTime;' + NOISE + 'void main(){float f=pow(abs(dot(normalize(vN),vV)),2.2);float d=1.-vL;float n=.65+.7*fbm(vP.xz*.35+vec2(uTime*.12,vP.y*.4));float a=f*(.02+.26*exp(-d*4.2))*n*smoothstep(0.,.25,vL)*smoothstep(0.,2.,vP.y)*smoothstep(3.,13.,distance(vP,cameraPosition));gl_FragColor=vec4(vec3(1.,.86,.62)*a,1.);}' });
const rays = [0, 1].map(() => { const g = new T.CylinderGeometry(0.55, RAY * Math.tan(0.17), RAY, 32, 1, true); g.translate(0, -RAY / 2, 0); g.rotateX(-PI / 2); const m = new T.Mesh(g, rayM); m.position.copy(TOP); m.frustumCulled = false; scene.add(m); return m; }); // l'axe du cône suit +z

// brume basse et bruine
const mist = [...Array(9)].map((_, i) => { const m = new T.Sprite(new T.SpriteMaterial({ map: soft, color: 0x5d7898, opacity: 0.05, transparent: true, depthWrite: false })); m.scale.set(9, 2.4, 1); m.position.set((rng() - 0.5) * 16, 0.6 + rng() * 0.5, mix(ZB, ZF, i / 8)); m.userData.v = 0.1 + rng() * 0.15; scene.add(m); return m; });
const DROPS = 420, drops = (() => { const p = new Float32Array(DROPS * 6), k = new Float32Array(DROPS * 4); for (let i = 0; i < DROPS; i++) { const x = rng(), y = rng(), z = rng(); p.set([x, y, z, x, y, z], i * 6); k.set([0, rng(), 1, k[i * 4 + 1]], i * 4); k[i * 4 + 3] = k[i * 4 + 1]; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('k', new T.BufferAttribute(k, 2));
  const m = new T.LineSegments(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: time, uC: { value: V(0, 0, 0) } }, vertexShader: 'attribute vec2 k;uniform float uTime;uniform vec3 uC;varying float a;void main(){vec3 b=vec3(12.,7.,12.);vec3 q=position*b;q.y-=uTime*(6.+k.y*2.);q=mod(q-uC,b)-b*.5+uC;q.y+=k.x*.13;q.x+=k.x*.012;a=.2*k.x*smoothstep(1.2,3.,distance(q,cameraPosition));gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}', fragmentShader: 'varying float a;void main(){gl_FragColor=vec4(.62,.72,.85,a);}' })); m.frustumCulled = false; scene.add(m); return m; })();

// ---------- objets ----------
const put = (geo, mat, list, cast = true) => { const m = new T.InstancedMesh(geo, mat, list.length), o = new T.Object3D(); list.forEach(([x, y, z, ry = 0, sc = 1, rx = 0], i) => { o.position.set(x, y, z); o.rotation.set(rx, ry, 0); o.scale.setScalar(sc); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = cast; m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); return m; };
const props = async () => {
  const [crate, barrel, lantern, lamp, shrub, rock, gate] = await Promise.all(['wooden_crate_02', 'wine_barrel_01', 'wooden_lantern_01', 'street_lamp_01', 'shrub_03', 'rock_moss_set_01', 'large_iron_gate'].map(async k => { const o = {}; (await glb(k)).scene.traverse(m => { if (m.isMesh) o[m.name] = m.geometry; }); return o; }));
  const size = g => { g.computeBoundingBox(); return g.boundingBox.getSize(V(0, 0, 0)); };
  { const g = crate.wooden_crate_02, z = size(g), k = 1.35, h = z.y * k, L = []; for (const [x, zz, n, r] of [[5.9, 1.2, 2, 0.1], [5.8, 2.6, 1, -0.2], [-6.6, 5.6, 2, 1.5], [-5.2, 6.1, 1, 0.5], [6.9, -7.6, 2, 1.62], [6.6, -6.0, 1, 1.4], [-0.9, 5.4, 1, 0.35]]) { for (let i = 0; i < n; i++) L.push([x + i * 0.05, i * h, zz, r + i * 0.25, k]); const a = Math.abs(Math.cos(r)), b = Math.abs(Math.sin(r)), hx = (z.x * a + z.z * b) * k / 2, hz = (z.x * b + z.z * a) * k / 2; solid(x - hx, zz - hz, x + hx, zz + hz, h * n); } put(g, pbr('wooden_crate_02'), L); }
  { const L = [[7.6, 0, 3.6], [7.4, 0, 4.5, 1], [6.7, 0, 3.9, 2], [-7.7, 0, 0.2, 1], [-7.6, 0, 1.2, 3], [1.9, 0, -8.9, 2], [2.8, 0, -9.1, 0.6], [-7.4, 0, 8.6, 4]]; put(barrel.wine_barrel_01, pbr('wine_barrel_01'), L); for (const [x, , z] of L) posts.push([x, z, 0.4]); }
  { const m = pbr('street_lamp_01'), L = LAMPS.map(([x, z]) => [x, 0, z, 0.4]); put(lamp.street_lamp_01, m, L, false); put(lamp.street_lamp_01_bulb, new T.MeshBasicMaterial({ color: new T.Color(9, 5, 1.9) }), L, false); for (const [x, z] of LAMPS) posts.push([x, z, 0.25]); }
  { const m = pbr('shrub_03', { alphaTest: 0.4, side: T.DoubleSide, roughness: 1, metalness: 0 }); m.metalnessMap = null; const L = []; for (let i = 0; i < 15; i++) { const e = rng(), a = rng(); let x, z; if (e < 0.38) { x = -X + 0.4 + a * 0.5; z = mix(3, ZF - 0.6, rng()); } else if (e < 0.8) { x = X - 0.35 - a * 0.6; z = mix(ZB + 0.8, ZF - 0.6, rng()); } else { x = mix(-X + 1, X - 1, rng()); z = ZF - 0.4 - a * 0.5; } L.push([x, 0, z, rng() * 6.3, 1.5 + rng() * 1.5]); } put(shrub.shrub_03, m, L, false); }
  { const m = pbr('rock_moss_set_01'), g = Object.values(rock); g.forEach(q => { q.center(); q.computeBoundingBox(); q.translate(0, -q.boundingBox.min.y - 0.12, 0); }); put(g[0], m, [[7.5, 0, 8.6, 0.6, 0.8], [-7.6, 0, 10, 2, 0.6]]); put(g[1], m, [[6.7, 0, 9.9, 1.2, 0.9], [7.6, 0, -2.6, 0.3, 0.55]]); put(g[2], m, [[-6.4, 0, 9.9, 0.2, 0.55]]); posts.push([7.5, 8.6, 1], [6.7, 9.9, 0.8], [-7.6, 10, 0.8], [-6.4, 9.9, 0.6]); }
  put(gate.large_iron_gate, pbr('large_iron_gate'), [[-5.1, 0, ZB - 0.3]]); solid(-6.6, ZB - 0.6, -3.6, ZB, 0);
  const lm = new T.Group(), a = new T.Mesh(lantern.wooden_lantern_01, pbr('wooden_lantern_01')), b = new T.Mesh(new T.CylinderGeometry(0.045, 0.05, 0.13, 10), new T.MeshBasicMaterial({ color: new T.Color(7, 3.7, 1.2) })); b.position.y = 0.16; lm.add(a, b); scene.add(lm); return lm;
};

// ---------- personnages ----------
const clips = JSON.parse(new TextDecoder().decode(bytes('moves'))), CLIP = {}; for (const k in clips) CLIP[k] = new T.AnimationClip(k, clips[k].d, clips[k].t.map(([b, p, t, v]) => p === 'p' ? new T.VectorKeyframeTrack(b + '.position', t, v) : new T.QuaternionKeyframeTrack(b + '.quaternion', t, v)));
const blob = new T.MeshBasicMaterial({ map: soft, color: 0x000000, transparent: true, opacity: 0.75, depthWrite: false });
const person = async (file, x, z, dir) => { const g = (await glb(file)).scene, o = new T.Group(); g.scale.multiplyScalar(0.01); o.add(g); scene.add(o);
  g.traverse(m => { if (!m.isMesh) return; const n = m.material.name, hair = /opacity/.test(n); m.material = new T.MeshStandardMaterial({ map: tex(n + '_color', 1, true), ...(hair ? { alphaTest: 0.5, side: T.DoubleSide } : { normalMap: tex(n + '_normal', 0, true) }), roughness: hair ? 1 : /head/.test(n) ? 0.8 : 0.82 }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; });
  const sh = new T.Mesh(new T.PlaneGeometry(1.1, 1.1).rotateX(-PI / 2), blob); sh.position.y = 0.015; o.add(sh); o.position.set(x, 0, z); o.rotation.y = dir;
  const mx = new T.AnimationMixer(g), act = {}; for (const k in CLIP) act[k] = mx.clipAction(CLIP[k]); const p = { o, g, mx, act, now: null, path: [], dir, play(k) { if (this.now === k) return; const a = act[k].reset().play(); if (this.now) { act[this.now].fadeOut(0.28); a.fadeIn(0.28); } this.now = k; }, bone: n => g.getObjectByName(n) }; p.play('idle'); return p; };

// ---------- déplacements ----------
const CELL = 0.35, GW = Math.ceil(2 * X / CELL), GH = Math.ceil((ZF - ZB) / CELL); let grid;
const free = (x, z, r = 0.32) => Math.abs(x) < X - r && z > ZB + r && z < ZF - r && !solids.some(b => x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) && !posts.some(p => Math.hypot(x - p[0], z - p[1]) < p[2] + r);
const mid = i => [(i % GW + 0.5) * CELL - X, ((i / GW | 0) + 0.5) * CELL + ZB], near = (x, z) => { let b = -1, d = 1e9; for (let i = 0; i < grid.length; i++) if (grid[i]) { const [a, c] = mid(i), e = (a - x) ** 2 + (c - z) ** 2; if (e < d) { d = e; b = i; } } return b; };
const clear = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.12); for (let i = 1; i <= n; i++) if (!free(mix(a[0], b[0], i / n), mix(a[1], b[1], i / n), 0.3)) return false; return true; };
const route = (x0, z0, x1, z1) => { if (!free(x1, z1) || !grid[Math.min(GH - 1, (z1 - ZB) / CELL | 0) * GW + Math.min(GW - 1, (x1 + X) / CELL | 0)]) [x1, z1] = mid(near(x1, z1)); const a = near(x0, z0), b = near(x1, z1), from = new Int32Array(grid.length).fill(-1), q = [a]; from[a] = a; for (let h = 0; h < q.length && from[b] < 0; h++) { const c = q[h], cx = c % GW, cy = c / GW | 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = cx + i, y = cy + j, n = y * GW + x; if (x < 0 || y < 0 || x >= GW || y >= GH || !grid[n] || from[n] >= 0 || (i && j && (!grid[cy * GW + x] || !grid[y * GW + cx]))) continue; from[n] = c; q.push(n); } }
  if (from[b] < 0) return []; const pts = [[x1, z1]]; for (let c = b; c !== a; c = from[c]) pts.push(mid(c)); pts.push([x0, z0]); pts.reverse(); const out = []; let i = 0; while (i < pts.length - 1) { let j = pts.length - 1; while (j > i + 1 && !clear(pts[i], pts[j])) j--; out.push(pts[j]); i = j; } return out; };
const step = (p, speed, dt) => { let go = speed * dt; const o = p.o.position; while (p.path.length && go > 0) { const [x, z] = p.path[0], d = Math.hypot(x - o.x, z - o.z); if (d > 1e-3) p.dir = Math.atan2(x - o.x, z - o.z); if (d <= go) { o.x = x; o.z = z; go -= d; p.path.shift(); } else { o.x += (x - o.x) / d * go; o.z += (z - o.z) / d * go; go = 0; } } let e = p.dir - p.o.rotation.y; e = Math.atan2(Math.sin(e), Math.cos(e)); p.o.rotation.y += e * Math.min(1, dt * 9); };

// ---------- image ----------
const LEVEL = [{ n: 'haute', px: 1.75, aa: 4, sh: 3, bloom: 1 }, { n: 'moyenne', px: 1.25, aa: 2, sh: 2, bloom: 1 }, { n: 'basse', px: 0.9, aa: 0, sh: 1, bloom: 0 }];
let lv = 0, scale = 1, comp, bloom, W = 1, H = 1;
const setup = () => { const q = LEVEL[lv]; W = innerWidth; H = innerHeight; const pr = Math.min(devicePixelRatio || 1, q.px) * scale; R.setPixelRatio(pr); R.setSize(W, H, false); if (comp) { comp.renderTarget1.dispose(); comp.renderTarget2.dispose(); }
  const rt = new T.WebGLRenderTarget(W * pr, H * pr, { type: T.HalfFloatType, samples: q.aa }); comp = new T.EffectComposer(R, rt); comp.setPixelRatio(pr); comp.setSize(W, H); comp.addPass(new T.RenderPass(scene, cam)); if (q.bloom) { bloom = new T.UnrealBloomPass(new T.Vector2(W / 2, H / 2), C('bloom'), 0.5, 1.15); comp.addPass(bloom); } comp.addPass(new T.OutputPass());
  cam.aspect = W / H; cam.fov = W < H ? 54 : 42; cam.updateProjectionMatrix(); $('res').textContent = Math.round(W * pr) + ' × ' + Math.round(H * pr); $('fine').textContent = 'Finesse : ' + q.n; };
const setLevel = n => { lv = n; const k = LEVEL[lv].sh; lampL.forEach(l => l.castShadow = k > 2); torch.castShadow = k > 1; setup(); };

// ---------- vue et doigt ----------
const view = { yaw: 0, pitch: -0.05, intro: 1, at: V(1.7, 1.2, 4.6), d: C('cam_far') }; let thief, guard, lantern;
const aim = dt => { if (view.intro && clock > 1.6) { view.pitch += (C('cam_pitch') - view.pitch) * Math.min(1, dt * 1.1); if (C('cam_pitch') - view.pitch < 0.01) view.intro = 0; } const t = thief.o.position, k = 1 - Math.exp(-dt * 6); view.at.lerp(V(t.x, sneak ? 0.95 : 1.25, t.z), k); const dir = V(Math.sin(view.yaw) * Math.cos(view.pitch), Math.sin(view.pitch), Math.cos(view.yaw) * Math.cos(view.pitch)); let d = C('cam_far') * (W < H ? 1.1 : 1);
  for (let r = 0.4; r < d; r += 0.15) { const x = view.at.x + dir.x * r, y = view.at.y + dir.y * r, z = view.at.z + dir.z * r; if (Math.abs(x) > X - 0.3 || z > ZF - 0.3 || z < ZB + 0.3 || solids.some(b => y < b.h + 0.25 && x > b.x0 - 0.2 && x < b.x1 + 0.2 && z > b.z0 - 0.2 && z < b.z1 + 0.2)) { d = Math.max(1.5, r - 0.15); break; } }
  view.d += (d - view.d) * (d < view.d ? Math.min(1, dt * 10) : Math.min(1, dt * 2.5)); cam.position.copy(view.at).addScaledVector(dir, view.d); cam.position.y = Math.max(0.35, cam.position.y); cam.lookAt(view.at.x - dir.x * 1.4, view.at.y + 0.75, view.at.z - dir.z * 1.4); };
let sneak = false, helpT = 9; const ray = new T.Raycaster(), ground = new T.Plane(V(0, 1, 0), 0), mark = new T.Mesh(new T.RingGeometry(0.2, 0.26, 32).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: 0xfff0d0, transparent: true, depthWrite: false })); mark.position.y = 0.03; mark.visible = false; scene.add(mark);
const tap = (x, y) => { ray.setFromCamera(new T.Vector2(x / W * 2 - 1, 1 - y / H * 2), cam); const p = ray.ray.intersectPlane(ground, V(0, 0, 0)); if (!p) return; p.x = clamp(p.x, -X + 0.4, X - 0.4); p.z = clamp(p.z, ZB + 0.4, ZF - 0.4); const o = thief.o.position; thief.path = route(o.x, o.z, p.x, p.z); const e = thief.path[thief.path.length - 1]; if (e) { mark.position.set(e[0], 0.03, e[1]); mark.visible = true; mark.userData.t = 0; } helpT = Math.min(helpT, 1.5); };
let ptr = null; const cv = $('view');
cv.addEventListener('pointerdown', e => { if (!ptr) { ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, m: 0 }; cv.setPointerCapture(e.pointerId); } });
cv.addEventListener('pointermove', e => { if (!ptr || ptr.id !== e.pointerId) return; const dx = e.clientX - ptr.x, dy = e.clientY - ptr.y; ptr.m += Math.hypot(dx, dy); if (ptr.m > 10) { view.intro = 0; view.yaw -= dx * 0.006; view.pitch = clamp(view.pitch + dy * 0.004, -0.06, 1.2); } ptr.x = e.clientX; ptr.y = e.clientY; });
const up = e => { if (ptr && ptr.id === e.pointerId) { if (ptr.m <= 10 && e.type === 'pointerup') tap(e.clientX, e.clientY); ptr = null; } }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());
$('sneak').onclick = () => { sneak = !sneak; $('sneak').setAttribute('aria-pressed', sneak); }; $('fine').onclick = () => { scale = 1; slow = 0; setLevel((lv + 1) % 3); };
addEventListener('resize', () => thief && setup());

// ---------- vie de la scène ----------
const ROUND = [[2.2, -6.8], [5.2, -1.2], [1.9, 3.4], [2.6, 7.6], [-3.2, 7.4], [-4.6, 3.4], [-1.2, -0.6], [-2.4, -5.6]]; let gi = 0, gw = 1, clock = 0, slow = 0;
const tick = dt => { clock += dt; time.value = clock;
  if (thief.path.length) { let L = 0, a = [thief.o.position.x, thief.o.position.z]; for (const b of thief.path) { L += Math.hypot(b[0] - a[0], b[1] - a[1]); a = b; } if (sneak) thief.run = false; else if (L > 4.5) thief.run = true; else if (L < 0.8) thief.run = false; thief.play(sneak ? 'slow' : thief.run ? 'run' : 'walk'); step(thief, C(sneak ? 'sneak' : thief.run ? 'run' : 'walk'), dt); } else { thief.run = false; thief.play(sneak ? 'crouch' : 'idle'); step(thief, 0, dt); }
  if (guard.path.length) { guard.play('walk'); step(guard, C('walk'), dt); if (!guard.path.length) gw = 4.6; } else { guard.play('look'); if ((gw -= dt) < 0) { gi = (gi + 1) % ROUND.length; guard.path = route(guard.o.position.x, guard.o.position.z, ...ROUND[gi]); gw = 4.6; } }
  thief.mx.update(dt); guard.mx.update(dt);
  const hand = guard.bone('Bip01_R_Finger1').getWorldPosition(V(0, 0, 0)), gd = guard.o.rotation.y; lantern.position.set(hand.x, hand.y - 0.36, hand.z); lantern.rotation.y = gd; lantern.rotation.x = Math.sin(clock * 5.9) * 0.06; const fl = 0.93 + 0.07 * Math.sin(clock * 11) * Math.sin(clock * 7.3);
  torch.position.set(hand.x + Math.sin(gd) * 0.22, hand.y - 0.12, hand.z + Math.cos(gd) * 0.22); torch.target.position.set(hand.x + Math.sin(gd) * 5, 0.35, hand.z + Math.cos(gd) * 5); torch.intensity = C('lantern_power') * fl; halo.position.set(hand.x + Math.sin(gd) * 0.25, hand.y - 0.1, hand.z + Math.cos(gd) * 0.25); halo.intensity = 2.2 * fl; torchGlow.position.set(hand.x, hand.y - 0.2, hand.z);
  const a = (clock / C('beam_period') + 0.12) % 1 * PI - PI / 2, foot = 15; // deux faisceaux opposés : l'un entre dans la cour quand l'autre en sort
  beam.target.position.set(TOP.x + Math.sin(a) * foot, 0, TOP.z + Math.cos(a) * foot); rays.forEach((m, i) => { m.lookAt(TOP.x + Math.sin(a + i * PI) * foot, 0, TOP.z + Math.cos(a + i * PI) * foot); });
  for (const m of mist) { m.position.x += m.userData.v * dt; if (m.position.x > 12) m.position.x = -12; } drops.material.uniforms.uC.value.copy(cam.position);
  if (mark.visible) { const t = (mark.userData.t += dt); mark.material.opacity = clamp(1.2 - t * 1.4, 0, 1); mark.scale.setScalar(1 + t * 0.5); if (t > 0.9) mark.visible = false; }
  if (helpT > 0 && (helpT -= dt) <= 0) $('help').classList.add('off'); aim(dt); };
let last = 0, n = 0, t0 = 0, hold = false; const frame = t => { requestAnimationFrame(frame); if (hold) return; const dt = Math.min(0.05, (t - last) / 1000); last = t; tick(dt); comp.render(); n++;
  if (t - t0 > 1000) { const f = Math.round(n * 1000 / (t - t0)); $('fps').textContent = f + ' images/s'; SCENE.fps.push(f); n = 0; t0 = t; slow = f < 28 ? slow + 1 : 0; if (slow >= 3 && scale > 0.65 && !document.hidden) { scale -= 0.15; slow = 0; setup(); } } };
document.addEventListener('visibilitychange', () => { n = 0; t0 = last = performance.now(); slow = 0; });

window.SCENE = { fps: [], ready: false, R, scene, cam, view, setLevel, tap, get thief() { return thief; }, get guard() { return guard; }, get clock() { return clock; }, set hold(v) { hold = v; }, shot(t) { hold = true; while (clock < t) tick(0.05); R.info.autoReset = false; R.info.reset(); comp.render(); const i = { calls: R.info.render.calls, tris: R.info.render.triangles }; R.info.autoReset = true; return i; }, free, route };
(async () => { try {
  const h = new T.HDRLoader().parse(bytes('sky')), e = new T.DataTexture(h.data, h.width, h.height, T.RGBAFormat, h.type); e.mapping = T.EquirectangularReflectionMapping; e.minFilter = e.magFilter = T.LinearFilter; e.flipY = true; e.needsUpdate = true; const pm = new T.PMREMGenerator(R); scene.environment = pm.fromEquirectangular(e).texture; scene.background = e; scene.environmentIntensity = C('sky'); scene.backgroundIntensity = C('sky_seen');
  [lantern, thief, guard] = await Promise.all([props(), person('Male_Adult_08', 1.7, 4.6, PI), person('Security_Male_01', 2.2, -6.8, 0)]); await Promise.all(jobs);
  grid = new Uint8Array(GW * GH); for (let i = 0; i < grid.length; i++) grid[i] = free(...mid(i)) ? 1 : 0;
  { const ok = new Uint8Array(grid.length), q = [near(1.7, 4.6)]; ok[q[0]] = 1; for (const c of q) for (const d of [1, -1, GW, -GW]) { const k = c + d; if (k < 0 || k >= ok.length || (Math.abs(d) === 1 && (k / GW | 0) !== (c / GW | 0)) || ok[k] || !grid[k]) continue; ok[k] = 1; q.push(k); } grid = ok; } // seulement ce qu'on atteint à pied
  moon.shadow.needsUpdate = true; setLevel(0); aim(1); tick(0.01); SCENE.ready = true; wait.classList.add('off'); last = t0 = performance.now(); requestAnimationFrame(frame);
} catch (e) { wait.textContent = "La scène n'a pas pu se charger (" + e.message + ')'; throw e; } })();
})();
