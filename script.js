(function () {
'use strict';

/* ============================================================
   MODULE 1 — DATA
   radius & distance are stylised (compressed) scene units.
   ============================================================ */
const PLANETS = [
  { name:'Mercury', radius:.38, dist:13, period:88,    rot:.15,  tilt:.0,  accent:'#b5b0aa',
    desc:'The smallest planet and closest to the Sun. A cratered, airless world of scorching days and freezing nights.',
    dia:'4,879 km', distance:'57.9 million km', temp:'167 °C' },
  { name:'Venus',   radius:.95, dist:18, period:225,   rot:-.05, tilt:3.1, accent:'#e8c27a',
    desc:'Wrapped in thick sulfuric clouds, Venus has a runaway greenhouse effect that makes it the hottest planet.',
    dia:'12,104 km', distance:'108.2 million km', temp:'464 °C' },
  { name:'Earth',   radius:1,   dist:24, period:365,   rot:1,    tilt:.41, accent:'#5aa9ff',
    desc:'Our home — the only known world with liquid surface oceans, a protective atmosphere and life.',
    dia:'12,742 km', distance:'149.6 million km', temp:'15 °C' },
  { name:'Mars',    radius:.53, dist:30, period:687,   rot:.97,  tilt:.44, accent:'#e0704a',
    desc:'The Red Planet: a cold desert of iron-rich dust, home to Olympus Mons, the tallest volcano known.',
    dia:'6,779 km', distance:'227.9 million km', temp:'−65 °C' },
  { name:'Jupiter', radius:3.3, dist:44, period:4333,  rot:2.4,  tilt:.05, accent:'#e3b98c',
    desc:'The giant of the Solar System. Its banded clouds and the centuries-old Great Red Spot are storms larger than Earth.',
    dia:'139,820 km', distance:'778.5 million km', temp:'−110 °C' },
  { name:'Saturn',  radius:2.8, dist:59, period:10759, rot:2.2,  tilt:.47, accent:'#ead7a1',
    desc:'Famous for its spectacular ring system of ice and rock, Saturn is a gas giant light enough to float on water.',
    dia:'116,460 km', distance:'1.43 billion km', temp:'−140 °C' },
  { name:'Uranus',  radius:1.7, dist:72, period:30687, rot:-1.4, tilt:1.71, accent:'#8fe3ea',
    desc:'An ice giant that rolls around the Sun on its side, tinted cyan by methane in its atmosphere.',
    dia:'50,724 km', distance:'2.87 billion km', temp:'−195 °C' },
  { name:'Neptune', radius:1.65,dist:84, period:60190, rot:1.5,  tilt:.49, accent:'#4a73ff',
    desc:'The windiest world, a deep-blue ice giant where supersonic storms rage at the edge of the planetary system.',
    dia:'49,244 km', distance:'4.50 billion km', temp:'−200 °C' }
];
const SUN_RADIUS = 6.5;
const HOME_POS = new THREE.Vector3(0, 70, 135);

/* ============================================================
   MODULE 2 — PROCEDURAL TEXTURES (no external images)
   ============================================================ */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * clamp(t));
const hash = (x, y, z) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); };
const lerp = (a, b, t) => a + (b - a) * t;
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = t => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const h = (a, b, c) => hash(xi + a, yi + b, zi + c);
  return lerp(
    lerp(lerp(h(0,0,0), h(1,0,0), u), lerp(h(0,1,0), h(1,1,0), u), v),
    lerp(lerp(h(0,0,1), h(1,0,1), u), lerp(h(0,1,1), h(1,1,1), u), v), w);
}
function fbm(x, y, z, oct) {
  let s = 0, a = .5, tot = 0;
  for (let i = 0; i < oct; i++) { s += a * vnoise(x, y, z); tot += a; x *= 2; y *= 2; z *= 2; a *= .5; }
  return s / tot;
}
// fn(u, v, N) -> [r,g,b,(a)]; N(scale, stretchY, octaves) = seamless sphere noise
function makeTexture(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), img = g.createImageData(w, h);
  let PX, PZ, V;
  const N = (s, sy = 1, o = 4) => fbm(PX * s + 7, V * s * sy * 2 + 7, PZ * s + 7, o);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / h; PX = Math.cos(u * 6.2832); PZ = Math.sin(u * 6.2832); V = v;
    const c4 = fn(u, v, N), i = (y * w + x) * 4;
    img.data[i] = c4[0]; img.data[i+1] = c4[1]; img.data[i+2] = c4[2]; img.data[i+3] = c4[3] === undefined ? 255 : c4[3];
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
function glowTexture(stops) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), gr = g.createRadialGradient(128,128,0,128,128,128);
  stops.forEach(([p, col]) => gr.addColorStop(p, col));
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}
const bands = (v, freq, warp) => Math.sin(v * Math.PI * freq + warp) * .5 + .5;
const TEX = {
  Sun: () => makeTexture(320, 160, (u, v, N) => { const n = N(4,1,5), s = N(14,1,2); return mix([255,120,20],[255,235,150], n * 1.1 - .2 + s * .2); }),
  Mercury: () => makeTexture(320, 160, (u, v, N) => { const k = 85 + N(5,1,5) * 100 - (N(14,1,2) > .6 ? 32 : 0); return [k, k * .97, k * .92]; }),
  Venus: () => makeTexture(320, 160, (u, v, N) => mix([196,150,80],[244,214,155], N(3,.5,5) * 1.2 + N(2,.3,3) * .3 - .2)),
  Earth: () => makeTexture(512, 256, (u, v, N) => {
    if (v < .07 || v > .93) return [238,244,250];
    const n = N(2.2,1,5);
    if (n > .52) { const d = N(7,1,3); return mix(mix([46,120,52],[120,140,70], d), [150,120,80], (n - .52) * 3.2 + (d > .6 ? .25 : 0)); }
    return mix([8,30,90],[28,95,170], (n - .2) * 2.2);
  }),
  EarthClouds: () => makeTexture(512, 256, (u, v, N) => [255,255,255, clamp((N(3.2,1,5) - .5) * 5) * 215]),
  Mars: () => makeTexture(320, 160, (u, v, N) => {
    if (v < .06 || v > .94) return [240,240,245];
    const c = mix([170,80,45],[218,130,78], N(3.5,1,5)); return N(2,1,4) > .58 ? mix(c,[90,48,38],.55) : c;
  }),
  Jupiter: () => makeTexture(512, 256, (u, v, N) => {
    let c = mix([138,88,58],[238,218,182], bands(v, 13, N(4,.4,4) * 4));
    c = mix(c, [196,128,86], N(10,.5,3) * .35);
    const dx = (u - .3) * 2.4, dy = (v - .62) * 7, d = dx*dx + dy*dy;
    return d < 1 ? mix(c, [190,70,45], (1 - d) * 1.2) : c;
  }),
  Saturn: () => makeTexture(320, 160, (u, v, N) => mix([168,142,92],[238,218,168], bands(v, 18, N(3,.3,3) * 2))),
  Uranus: () => makeTexture(256, 128, (u, v, N) => mix([140,210,222],[184,236,240], N(2,.2,3) + Math.sin(v * 30) * .08)),
  Neptune: () => makeTexture(320, 160, (u, v, N) => { const c = mix([28,56,168],[72,112,230], bands(v, 10, N(3,.3,3) * 2)); return N(9,.6,3) > .68 ? mix(c,[200,220,255],.4) : c; }),
  Ring: () => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 2; const g = c.getContext('2d');
    for (let x = 0; x < 512; x++) {
      const t = x / 512; let a = .85 * (.45 + .55 * hash(Math.floor(x / 3), 1, 2));
      if (t < .1) a *= t / .1 * .35; if (t > .52 && t < .58) a = .04; if (t > .94) a *= (1 - t) / .06;
      g.fillStyle = `rgba(${215 - t * 40|0},${190 - t * 40|0},${145 - t * 30|0},${a})`; g.fillRect(x, 0, 1, 2);
    }
    return new THREE.CanvasTexture(c);
  }
};

/* ============================================================
   MODULE 3 — SCENE SETUP
   ============================================================ */
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputEncoding = THREE.sRGBEncoding;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x03040a);
const camera = new THREE.PerspectiveCamera(50, 1, .1, 3000);
camera.position.copy(HOME_POS);
const controls = new THREE.OrbitControls(camera, canvas);
Object.assign(controls, { enableDamping: true, dampingFactor: .06, minDistance: 3, maxDistance: 400, rotateSpeed: .7 });

scene.add(new THREE.AmbientLight(0x1a2240, .9));
const sunLight = new THREE.PointLight(0xfff0d8, 2.2, 0, 0);
scene.add(sunLight);

/* ============================================================
   MODULE 4 — STARFIELD, SUN, ASTEROID BELT
   ============================================================ */
function buildStars() {
  const n = 7000, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const r = 900 + Math.random() * 700, th = Math.random() * 6.2832, ph = Math.acos(2 * Math.random() - 1);
    pos.set([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th)], i * 3);
    const c = new THREE.Color().setHSL(Math.random() < .5 ? .6 : .08, .5, .65 + Math.random() * .35);
    col.set([c.r, c.g, c.b], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ size: 1.7, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: .9 }));
}
function buildSun() {
  const grp = new THREE.Group();
  const sun = new THREE.Mesh(new THREE.SphereGeometry(SUN_RADIUS, 64, 64), new THREE.MeshBasicMaterial({ map: TEX.Sun() }));
  grp.add(sun);
  const mk = (stops, s, o) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(stops), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: o })); sp.scale.setScalar(s); return sp; };
  grp.add(mk([[0,'rgba(255,220,140,1)'],[.25,'rgba(255,150,50,.55)'],[1,'rgba(255,90,0,0)']], 34, 1));
  grp.add(mk([[0,'rgba(255,170,80,.5)'],[.4,'rgba(255,100,40,.12)'],[1,'rgba(255,60,0,0)']], 95, .8));
  return { grp, sun };
}
function buildBelt() {
  const n = 1400, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.2832, r = 34.5 + (Math.random() + Math.random() - 1) * 3;
    pos.set([Math.cos(a) * r, (Math.random() - .5) * 1.2, Math.sin(a) * r], i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ color: 0x9a8f85, size: .22, transparent: true, opacity: .8 }));
}

/* ============================================================
   MODULE 5 — PLANET FACTORY
   ============================================================ */
function buildPlanet(d, idx) {
  const orbit = new THREE.Group();                     // rotates around Sun
  const body = new THREE.Group(); body.position.x = d.dist; orbit.add(body);
  const tilt = new THREE.Group(); tilt.rotation.z = d.tilt; body.add(tilt);

  const mat = new THREE.MeshStandardMaterial({ map: TEX[d.name](), roughness: d.name === 'Earth' ? .75 : .95, metalness: 0 });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(d.radius, 64, 64), mat);
  tilt.add(mesh);

  // generous invisible click target so small planets are easy to pick
  const hit = new THREE.Mesh(new THREE.SphereGeometry(Math.max(d.radius * 1.4, 1.6), 12, 12), new THREE.MeshBasicMaterial({ visible: false }));
  hit.userData.planet = d; body.add(hit);
  mesh.userData.planet = d;

  const extra = {};
  if (d.name === 'Earth') {
    extra.clouds = new THREE.Mesh(new THREE.SphereGeometry(d.radius * 1.015, 64, 64),
      new THREE.MeshStandardMaterial({ map: TEX.EarthClouds(), transparent: true, depthWrite: false, roughness: 1 }));
    tilt.add(extra.clouds);
    tilt.add(new THREE.Mesh(new THREE.SphereGeometry(d.radius * 1.12, 48, 48),
      new THREE.MeshBasicMaterial({ color: 0x4aa3ff, transparent: true, opacity: .13, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false })));
    const moonPivot = new THREE.Group();
    const moon = new THREE.Mesh(new THREE.SphereGeometry(.27, 32, 32), new THREE.MeshStandardMaterial({ map: TEX.Mercury(), roughness: 1 }));
    moon.position.x = 2.6; moonPivot.add(moon); body.add(moonPivot); extra.moonPivot = moonPivot;
  }
  if (d.name === 'Saturn') {
    const inner = d.radius * 1.35, outer = d.radius * 2.35;
    const rg = new THREE.RingGeometry(inner, outer, 128, 1), p = rg.attributes.position, uv = rg.attributes.uv, v3 = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v3.fromBufferAttribute(p, i); uv.setXY(i, (v3.length() - inner) / (outer - inner), .5); }
    const ring = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ map: TEX.Ring(), side: THREE.DoubleSide, transparent: true, roughness: .9, depthWrite: false }));
    ring.rotation.x = Math.PI / 2; tilt.add(ring);
  }
  if (d.name === 'Uranus') { // faint ring
    const r = new THREE.Mesh(new THREE.RingGeometry(d.radius * 1.5, d.radius * 1.7, 96), new THREE.MeshBasicMaterial({ color: 0xbfeff5, transparent: true, opacity: .18, side: THREE.DoubleSide }));
    r.rotation.x = Math.PI / 2; tilt.add(r);
  }

  // orbit path
  const pts = []; for (let i = 0; i <= 256; i++) { const a = i / 256 * 6.2832; pts.push(new THREE.Vector3(Math.cos(a) * d.dist, 0, Math.sin(a) * d.dist)); }
  const line = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x6ea8ff, transparent: true, opacity: .2 }));

  orbit.rotation.y = idx * 1.1;                        // stagger start angles
  return { data: d, orbit, body, mesh, hit, line, ...extra,
           angSpeed: .12 * Math.pow(365 / d.period, .55) };
}

/* ============================================================
   MODULE 6 — BUILD WORLD
   ============================================================ */
scene.add(buildStars(), buildBelt());
const sunObj = buildSun(); scene.add(sunObj.grp);
const planets = PLANETS.map(buildPlanet);
planets.forEach(p => { scene.add(p.orbit, p.line); });

/* ============================================================
   MODULE 7 — UI
   ============================================================ */
const $ = id => document.getElementById(id);
const UI = {
  chips: [],
  init() {
    planets.forEach(p => {
      const b = document.createElement('button'); b.className = 'chip'; b.textContent = p.data.name.toUpperCase();
      b.onclick = () => State.select(p); $('chips').appendChild(b); this.chips.push(b);
    });
    $('close').onclick = () => State.deselect();
    $('reset').onclick = () => State.reset();
    $('pause').onclick = () => { State.paused = !State.paused; $('pause').textContent = State.paused ? 'Resume' : 'Pause'; };
    $('speed').oninput = e => { State.speed = +e.target.value; $('speedOut').textContent = '×' + State.speed.toFixed(1); };
    $('begin').onclick = () => { $('intro').classList.add('gone'); };
  },
  show(p) {
    const d = p.data;
    $('i-name').textContent = d.name; $('i-desc').textContent = d.desc;
    $('i-dia').textContent = d.dia; $('i-dist').textContent = d.distance; $('i-temp').textContent = d.temp;
    $('info').style.setProperty('--accent', d.accent);
    $('info').classList.add('show');
    this.mark(p);
  },
  hide() { $('info').classList.remove('show'); this.mark(null); },
  mark(sel) {
    planets.forEach((p, i) => { this.chips[i].classList.toggle('on', p === sel); p.line.material.opacity = p === sel ? .75 : .2; });
  }
};

/* ============================================================
   MODULE 8 — STATE & CAMERA FOCUS
   ============================================================ */
const State = {
  paused: false, speed: 1, scale: 1, selected: null, focusing: false, resetting: false,
  select(p) { this.selected = p; this.focusing = true; this.resetting = false; UI.show(p); },
  deselect() { this.selected = null; this.focusing = false; UI.hide(); },
  reset() { this.deselect(); this.resetting = true; }
};
controls.addEventListener('start', () => { State.focusing = false; State.resetting = false; });

const tmp = new THREE.Vector3(), off = new THREE.Vector3();
function updateCamera(dt) {
  const k = Math.min(1, dt * 3);
  if (State.selected) {
    State.selected.body.getWorldPosition(tmp);
    camera.position.add(off.copy(tmp).sub(controls.target));    // follow the moving planet
    controls.target.copy(tmp);
    if (State.focusing) {
      const want = State.selected.data.radius * 3.6 + 5;
      off.copy(camera.position).sub(controls.target);
      const len = off.length(); off.setLength(len + (want - len) * k);
      camera.position.copy(controls.target).add(off);
      if (Math.abs(want - len) < .1) State.focusing = false;
    }
  } else if (State.resetting) {
    controls.target.lerp(tmp.set(0, 0, 0), k);
    camera.position.lerp(HOME_POS, k);
    if (camera.position.distanceTo(HOME_POS) < .3 && controls.target.length() < .05) State.resetting = false;
  }
}

/* ============================================================
   MODULE 9 — PICKING
   ============================================================ */
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
const hitMeshes = planets.map(p => p.hit);
function pick(e) {
  const r = canvas.getBoundingClientRect();
  mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(mouse, camera);
  const hits = ray.intersectObjects(hitMeshes, false);
  return hits.length ? planets.find(p => p.hit === hits[0].object) : null;
}
let down = null;
canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointerup', e => {
  if (!down) return;
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y); down = null;
  if (moved > 5) return;                                 // it was a drag, not a click
  const p = pick(e); if (p) State.select(p);
});
canvas.addEventListener('pointermove', e => { if (e.buttons === 0 && e.pointerType === 'mouse') canvas.style.cursor = pick(e) ? 'pointer' : 'grab'; });

/* ============================================================
   MODULE 10 — LOOP
   ============================================================ */
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), .05);
  State.scale += ((State.paused ? 0 : State.speed) - State.scale) * Math.min(1, dt * 5);   // eased pause/resume
  const s = State.scale * dt;

  sunObj.sun.rotation.y += s * .05;
  planets.forEach(p => {
    p.orbit.rotation.y += p.angSpeed * s;
    p.mesh.rotation.y += p.data.rot * .5 * s;
    if (p.clouds) p.clouds.rotation.y += s * .12;
    if (p.moonPivot) p.moonPivot.rotation.y += s * 1.6;
  });

  updateCamera(dt);
  controls.update();
  renderer.render(scene, camera);
}
UI.init();
animate();
requestAnimationFrame(() => { const l = $('loading'); l.style.opacity = 0; setTimeout(() => l.remove(), 700); });
})();
