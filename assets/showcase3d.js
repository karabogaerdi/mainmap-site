import * as THREE from "three";
import { RoomEnvironment } from "./vendor/RoomEnvironment.js";

const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function webgl() {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; }
}

function progressOf(section) {
  const track = section.querySelector(".track") || section;
  const r = track.getBoundingClientRect(), vh = window.innerHeight;
  const sticky = getComputedStyle(section.querySelector(".stick") || section).position === "sticky";
  if (sticky) { const span = r.height - vh; return Math.min(1, Math.max(0, -r.top / (span > 0 ? span : 1))); }
  return Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
}
function ease(t) { return t < 0 ? 0 : t > 1 ? 1 : 1 - Math.pow(1 - t, 3); }
function seg(p, a, b) { return Math.min(1, Math.max(0, (p - a) / (b - a))); }

function stage(fig, aspect, fov, camPos) {
  const canvas = document.createElement("canvas");
  canvas.className = "gl";
  canvas.setAttribute("aria-hidden", "true");
  fig.appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio || 1, 1.5), 2.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  const camera = new THREE.PerspectiveCamera(fov, aspect, 0.1, 400);
  camera.position.copy(camPos);
  function size() {
    const w = fig.clientWidth || 600, h = Math.round(w / aspect);
    renderer.setSize(w, h, false);
    canvas.style.width = "100%"; canvas.style.height = "auto";
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  size();
  window.addEventListener("resize", size);
  return { renderer, scene, camera, canvas };
}

const CUT = Math.PI * 1.5;
const CAPS = {};
function lathe(points, segs, mat, cut, capColor) {
  const pts = points.map(function (p) { return new THREE.Vector2(p[0], p[1]); });
  const g = new THREE.LatheGeometry(pts, segs || 160, 0, cut ? CUT : Math.PI * 2);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  if (cut) {
    const cc = capColor == null ? 0x7c848c : capColor;
    const capMat = CAPS[cc] || (CAPS[cc] = new THREE.MeshStandardMaterial({ color: cc, metalness: 0.25, roughness: 0.7, side: THREE.DoubleSide }));
    const shape = new THREE.Shape(pts.map(function (p) { return new THREE.Vector2(p.x, p.y); }));
    const sg = new THREE.ShapeGeometry(shape);
    [0, CUT].forEach(function (phi) {
      const c = new THREE.Mesh(sg, capMat);
      const holder = new THREE.Group();
      c.rotation.y = -Math.PI / 2;
      holder.add(c);
      holder.rotation.y = phi;
      m.add(holder);
    });
  }
  return m;
}


function roundedRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
function device(w, h, depth, radius, bezel, screenUrl, renderer) {
  const g = new THREE.Group();
  const shell = new THREE.ExtrudeGeometry(roundedRect(w, h, radius), { depth: depth, bevelEnabled: true, bevelThickness: depth * 0.35, bevelSize: depth * 0.35, bevelSegments: 6, curveSegments: 24 });
  shell.translate(0, 0, -depth / 2);
  const alu = new THREE.MeshPhysicalMaterial({ color: 0x9ea6ae, metalness: 1, roughness: 0.32, clearcoat: 0.3 });
  g.add(new THREE.Mesh(shell, alu));
  const glass = new THREE.Mesh(new THREE.ShapeGeometry(roundedRect(w - 0.02, h - 0.02, radius * 0.96), 24), new THREE.MeshPhysicalMaterial({ color: 0x07080a, metalness: 0, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03 }));
  glass.position.z = depth / 2 + depth * 0.36;
  g.add(glass);
  const tex = new THREE.TextureLoader().load(screenUrl);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer ? renderer.capabilities.getMaxAnisotropy() : 8;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter;
  const sw = w - 2 * bezel, sh = h - 2 * bezel;
  const sg = new THREE.ShapeGeometry(roundedRect(sw, sh, Math.max(0.02, radius - bezel)), 24);
  const pos = sg.attributes.position, uv = sg.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / sw + 0.5, pos.getY(i) / sh + 0.5);
  const screen = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  screen.position.z = glass.position.z + 0.003;
  g.add(screen);
  const sheen = new THREE.Mesh(new THREE.ShapeGeometry(roundedRect(w - 0.02, h - 0.02, radius * 0.96), 24), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.06, roughness: 0, metalness: 0, clearcoat: 1, depthWrite: false }));
  sheen.position.z = screen.position.z + 0.003;
  g.add(sheen);
  return g;
}

function tabletScene(fig, section) {
  const S = stage(fig, 16 / 10, 30, new THREE.Vector3(0, 0, 25));
  const { scene, camera, renderer } = S;
  const key = new THREE.DirectionalLight(0xffffff, 2.0); key.position.set(-8, 12, 14); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9b98e6, 1.6); rim.position.set(12, -4, -8); scene.add(rim);
  scene.add(new THREE.AmbientLight(0xffffff, 0.2));
  const tab = device(16, 10, 0.5, 0.75, 0.42, "assets/img/ekran-simulator.webp", renderer);
  const holder = new THREE.Group(); holder.add(tab); scene.add(holder);
  let visible = false, clock = 0, t0 = performance.now();
  function frame(now) {
    if (!visible) return;
    const dt = Math.min(0.05, (now - t0) / 1000); t0 = now; if (!reduce) clock += dt;
    const p = progressOf(section);
    const a = ease(seg(p, 0, 0.45)), b = ease(seg(p, 0.45, 1));
    holder.rotation.x = -0.55 * (1 - a) + 0.05 * b;
    holder.rotation.y = 0.75 * (1 - a) + 0.32 * a - 0.12 * b;
    holder.rotation.z = 0.18 * (1 - a) - 0.02 * a;
    holder.position.y = (reduce ? 0 : Math.sin(clock * 0.8) * 0.15) - 1.5 * (1 - a);
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  return function (v) { if (v && !visible) { visible = true; t0 = performance.now(); requestAnimationFrame(frame); } else if (!v) visible = false; };
}

function bearingScene(fig, section) {
  const S = stage(fig, 16 / 10, 26, new THREE.Vector3(24, 20, 42));
  const { scene, camera, renderer } = S;
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(10, 16, 12); scene.add(key);
  const rim = new THREE.DirectionalLight(0xaab0ff, 1.4); rim.position.set(-14, 6, -10); scene.add(rim);
  scene.add(new THREE.AmbientLight(0xffffff, 0.15));

  const steel = new THREE.MeshPhysicalMaterial({ color: 0xc3c9cf, metalness: 1, roughness: 0.26, clearcoat: 0.4, clearcoatRoughness: 0.25 });
  const steelRace = new THREE.MeshPhysicalMaterial({ color: 0xe8ebee, metalness: 1, roughness: 0.12 });
  const roller = new THREE.MeshPhysicalMaterial({ color: 0xc8cdd2, metalness: 1, roughness: 0.16, clearcoat: 0.6 });
  const brass = new THREE.MeshPhysicalMaterial({ color: 0xc89a4a, metalness: 1, roughness: 0.3 });
  const shaftM = new THREE.MeshPhysicalMaterial({ color: 0x5f676f, metalness: 0.85, roughness: 0.5 });
  const nutM = new THREE.MeshPhysicalMaterial({ color: 0x1c2026, metalness: 0.4, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.35 });
  const nutEdge = new THREE.MeshPhysicalMaterial({ color: 0xb4bbc2, metalness: 1, roughness: 0.28 });

  const root = new THREE.Group();
  root.rotation.z = -Math.PI / 2;
  const world = new THREE.Group();
  world.add(root);
  scene.add(world);

  const rIn = 5.5, B2 = 2.65, taper = 1 / 24;
  const rb = function (z) { return rIn + (B2 - z) * taper; };

  const shaft = [];
  shaft.push([0, -15], [5.0, -15], [5.0, -10.2], [5.25, -10]);
  shaft.push([rb(-10), -10]);
  shaft.push([rb(5.2), 5.2]);
  for (let z = 5.4, i = 0; z < 11; z += 0.18, i++) shaft.push([i % 2 ? 4.82 : 4.98, z]);
  shaft.push([4.9, 11.2], [4.6, 11.5], [0, 11.5]);
  const shaftMesh = lathe(shaft, 128, shaftM, true, 0x3b4148);
  root.add(shaftMesh);

  const brg = new THREE.Group();
  root.add(brg);
  const ir = [[rb(B2), B2], [7.55, B2], [7.55, B2 - 0.45], [7.25, B2 - 0.6]];
  for (let i = 0; i <= 16; i++) { const z = B2 - 0.6 - i * (B2 - 0.6 - 0.3) / 16; ir.push([7.25 - 0.08 * Math.sin(Math.PI * i / 16), z]); }
  ir.push([7.45, 0.25], [7.45, -0.25]);
  for (let i = 0; i <= 16; i++) { const z = -0.3 - i * (B2 - 0.6 - 0.3) / 16; ir.push([7.25 - 0.08 * Math.sin(Math.PI * i / 16), z]); }
  ir.push([7.25, -B2 + 0.6], [7.55, -B2 + 0.45], [7.55, -B2], [rb(-B2), -B2], [rb(B2), B2]);
  brg.add(lathe(ir, 160, steelRace, true, 0xd99a1c));

  const Rs = 9.42, orP = [[10, -B2]];
  orP.push([10, B2]);
  for (let i = 0; i <= 30; i++) { const z = B2 - (2 * B2) * i / 30; orP.push([Math.sqrt(Rs * Rs - z * z), z]); }
  orP.push([10, -B2]);
  brg.add(lathe(orP, 160, steel, true, 0xd99a1c));

  const rollers = new THREE.Group();
  brg.add(rollers);
  const L = 2.05, R0 = 0.82, rp = 8.35, n = 19;
  const bp = [];
  for (let i = 0; i <= 14; i++) { const y = -L / 2 + L * i / 14; bp.push([R0 - 0.13 * Math.pow(2 * y / L, 2), y]); }
  const barrelG = new THREE.LatheGeometry([new THREE.Vector2(0, -L / 2)].concat(bp.map(function (p) { return new THREE.Vector2(p[0], p[1]); })).concat([new THREE.Vector2(0, L / 2)]), 40);
  barrelG.computeVertexNormals();
  [-1, 1].forEach(function (row) {
    for (let k = 0; k < n; k++) {
      const a = (k + (row > 0 ? 0.5 : 0)) / n * Math.PI * 2;
      const phi = (a + Math.PI / 2) % (Math.PI * 2);
      if (phi > CUT + 0.12 && phi < Math.PI * 2 - 0.12) continue;
      const holder = new THREE.Group();
      holder.rotation.y = a;
      const m = new THREE.Mesh(barrelG, roller);
      m.position.set(rp, row * 1.28, 0);
      m.rotation.z = row * 0.17;
      holder.add(m);
      rollers.add(holder);
    }
  });
  const cage = lathe([[7.62, -0.2], [8.0, -0.2], [8.0, 0.2], [7.62, 0.2], [7.62, -0.2]], 120, brass, true, 0x9c7432);
  rollers.add(cage);

  const piston = lathe([[rb(B2) + 0.2, 0], [8.0, 0], [8.0, 1.1], [rb(B2) + 0.2, 1.1], [rb(B2) + 0.2, 0]], 140, nutEdge, true, 0x6b737b);
  const nut = lathe([[4.98, 0], [9.6, 0], [9.6, 3.6], [4.98, 3.6], [4.98, 0]], 140, nutM, true, 0x2a2f35);
  const nutFace = lathe([[8.2, 3.6], [9.2, 3.6], [9.2, 3.66], [8.2, 3.66], [8.2, 3.6]], 140, nutEdge, true, 0x6b737b);
  root.add(piston); root.add(nut); root.add(nutFace);
  const port = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.2, 24), nutEdge);
  port.rotation.z = Math.PI / 2; port.position.set(9.9, 2.4, 0);
  root.add(port);

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.0 }));
  scene.add(shadow);

  let t0 = performance.now(), visible = false, spin = 0;
  function frame(now) {
    if (!visible) return;
    const dt = Math.min(0.05, (now - t0) / 1000); t0 = now;
    const p = progressOf(section);
    const drive = ease(seg(p, 0.12, 0.62));
    const z = 1.6 * (1 - drive);
    brg.position.y = z;
    piston.position.y = B2 + z;
    nut.position.y = B2 + 1.1 + 1.6;
    nutFace.position.y = B2 + 1.1 + 1.6;
    port.position.y = B2 + 1.1 + 1.6 + 1.8;
    if (!reduce) spin += dt;
    world.rotation.y = -0.45 + 0.6 * ease(seg(p, 0, 1)) + (reduce ? 0 : Math.sin(spin * 0.35) * 0.05);
    world.rotation.x = 0.08 - 0.1 * ease(seg(p, 0, 1));
    world.position.y = reduce ? 0 : Math.sin(now / 1400) * 0.12;
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  return function (v) { if (v && !visible) { visible = true; t0 = performance.now(); requestAnimationFrame(frame); } else if (!v) visible = false; };
}

function qrTexture(hot) {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = hot ? "#e2a01b" : "#aba7f2";
  const r = 22; g.beginPath(); g.moveTo(r, 0); g.arcTo(128, 0, 128, 128, r); g.arcTo(128, 128, 0, 128, r); g.arcTo(0, 128, 0, 0, r); g.arcTo(0, 0, 128, 0, r); g.fill();
  g.fillStyle = "#0f1114";
  const cells = [[0, 0], [0, 1], [1, 0], [3, 0], [4, 0], [4, 1], [0, 3], [0, 4], [1, 4], [2, 2], [3, 3], [4, 4], [2, 4], [4, 2], [3, 1]];
  const s = 15, o = 26;
  cells.forEach(function (q) { g.fillRect(o + q[0] * s, o + q[1] * s, s - 2, s - 2); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function atlasScene(fig, section) {
  const S = stage(fig, 16 / 10, 30, new THREE.Vector3(0, 19, 23));
  const { scene, camera, renderer } = S;
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(8, 18, 10); scene.add(key);
  const rim = new THREE.DirectionalLight(0x8f8ae0, 0.9); rim.position.set(-12, 8, -12); scene.add(rim);
  scene.add(new THREE.AmbientLight(0xffffff, 0.25));

  const world = new THREE.Group(); scene.add(world);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(26, 0.3, 17), new THREE.MeshStandardMaterial({ color: 0x0f1216, metalness: 0.2, roughness: 0.85 }));
  floor.position.y = -0.15; world.add(floor);
  const grid = new THREE.GridHelper(26, 26, 0x1e242b, 0x171c22); grid.position.y = 0.01;
  grid.scale.z = 17 / 26; world.add(grid);

  const body = new THREE.MeshStandardMaterial({ color: 0x2b3139, metalness: 0.55, roughness: 0.45 });
  const bright = new THREE.MeshStandardMaterial({ color: 0x9aa3ab, metalness: 0.9, roughness: 0.3 });
  const edgeM = new THREE.LineBasicMaterial({ color: 0x56606b });
  function edged(geo, mat, x, y, z, ry) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (ry) m.rotation.y = ry;
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), edgeM); m.add(e);
    world.add(m); return m;
  }
  for (let i = 0; i < 4; i++) {
    const cyl = edged(new THREE.CylinderGeometry(0.85, 0.85, 4.4, 40), bright, -9 + i * 2.05, 1.25, -4.6);
    cyl.rotation.x = Math.PI / 2;
  }
  edged(new THREE.BoxGeometry(8.6, 0.4, 5.2), body, -5.9, 0.2, -4.6);
  edged(new THREE.BoxGeometry(2.4, 3.2, 2.6), body, 0.4, 1.6, -4.8);
  edged(new THREE.CylinderGeometry(0.7, 0.7, 2.6, 32), bright, 0.4, 3.6, -4.8).rotation.x = Math.PI / 2;
  for (let i = 0; i < 3; i++) {
    edged(new THREE.BoxGeometry(1.5, 1.0, 1.1), body, 4.6 + i * 2.2, 0.5, -5.2);
    edged(new THREE.CylinderGeometry(0.45, 0.45, 1.3, 24), bright, 4.6 + i * 2.2, 0.75, -4.0).rotation.x = Math.PI / 2;
  }
  const fan = edged(new THREE.CylinderGeometry(1.5, 1.5, 1.1, 48), body, -7.5, 1.6, 3.6);
  fan.rotation.x = Math.PI / 2;
  edged(new THREE.BoxGeometry(1.4, 1.0, 1.1), body, -5.3, 0.5, 3.6);
  edged(new THREE.CylinderGeometry(0.5, 0.5, 1.6, 24), bright, -5.3, 1.3, 3.6).rotation.z = Math.PI / 2;
  edged(new THREE.BoxGeometry(8.0, 0.35, 1.5), body, 0.4, 0.95, 4.2);
  for (let i = 0; i < 9; i++) edged(new THREE.CylinderGeometry(0.16, 0.16, 1.6, 12), bright, -3.4 + i * 0.95, 1.18, 4.2).rotation.x = Math.PI / 2;
  edged(new THREE.BoxGeometry(0.3, 0.8, 1.5), body, -3.6, 0.4, 4.2);
  edged(new THREE.BoxGeometry(0.3, 0.8, 1.5), body, 4.4, 0.4, 4.2);
  edged(new THREE.BoxGeometry(2.2, 1.7, 1.8), body, 8.2, 0.85, 3.4);
  edged(new THREE.CylinderGeometry(0.22, 0.22, 2.4, 16), bright, 8.2, 1.1, 3.4).rotation.z = Math.PI / 2;

  const pinTex = qrTexture(false), hotTex = qrTexture(true);
  const pinSpots = [[-5.9, 2.6, -4.6], [0.4, 4.8, -4.8], [6.8, 1.9, -4.6], [-7.5, 3.6, 3.6, 1], [0.4, 2.0, 4.2], [8.2, 2.4, 3.4]];
  const pins = [];
  const stemM = new THREE.LineBasicMaterial({ color: 0x6d6aa8, transparent: true, opacity: 0.8 });
  pinSpots.forEach(function (s, i) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: s[3] ? hotTex : pinTex, transparent: true, depthWrite: false }));
    sp.scale.set(1.1, 1.1, 1);
    sp.position.set(s[0], s[1] + 1.3, s[2]);
    world.add(sp);
    const stem = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(s[0], s[1], s[2]), new THREE.Vector3(s[0], s[1] + 0.8, s[2])]), stemM);
    world.add(stem);
    pins.push({ sp: sp, base: s[1] + 1.3, i: i });
  });
  const ringM = new THREE.MeshBasicMaterial({ color: 0xe2a01b, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false });
  const pulse = new THREE.Mesh(new THREE.RingGeometry(1.8, 1.95, 64), ringM);
  pulse.rotation.x = -Math.PI / 2; pulse.position.set(-7.5, 0.03, 3.6); world.add(pulse);

  const routePts = [[-5.9, -1.6], [-5.9, 0.6], [0.4, 0.6], [0.4, -2.6], [0.4, 0.6], [6.8, 0.6], [6.8, -2.8], [6.8, 0.6], [8.2, 0.6], [8.2, 2.1], [8.2, 0.6], [-7.5, 0.6], [-7.5, 1.9]];
  const pts3 = routePts.map(function (p) { return new THREE.Vector3(p[0], 0.05, p[1]); });
  const route = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts3), new THREE.LineDashedMaterial({ color: 0xe2a01b, dashSize: 0.35, gapSize: 0.25, transparent: true, opacity: 0.75 }));
  route.computeLineDistances(); world.add(route);
  const lens = [0]; for (let i = 1; i < pts3.length; i++) lens.push(lens[i - 1] + pts3[i].distanceTo(pts3[i - 1]));
  const total = lens[lens.length - 1];
  const packet = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), new THREE.MeshBasicMaterial({ color: 0xffd27a }));
  world.add(packet);
  function along(d) {
    d = ((d % total) + total) % total;
    let i = 1; while (i < lens.length && lens[i] < d) i++;
    const a = pts3[i - 1], b = pts3[i], f = (d - lens[i - 1]) / (lens[i] - lens[i - 1] || 1);
    return a.clone().lerp(b, f);
  }

  const phone = device(3.2, 6.93, 0.28, 0.46, 0.14, "assets/img/ekran-atlas.webp", renderer);
  const phoneHolder = new THREE.Group(); phoneHolder.add(phone); scene.add(phoneHolder);
  let visible = false, t0 = performance.now(), clock = 0;
  function frame(now) {
    if (!visible) return;
    const dt = Math.min(0.05, (now - t0) / 1000); t0 = now;
    if (!reduce) clock += dt;
    const p = progressOf(section);
    const ph = ease(seg(p, 0.2, 0.55));
    const a = -0.5 + 0.9 * ease(seg(p, 0, 1));
    camera.position.set(Math.sin(a) * 31, 19 - 3 * ease(seg(p, 0, 1)), Math.cos(a) * 31);
    camera.lookAt(-1.5, 0.5, 0);
    pins.forEach(function (o) {
      const appear = ease(seg(p, 0.15 + o.i * 0.07, 0.3 + o.i * 0.07));
      o.sp.material.opacity = reduce ? 1 : appear;
      o.sp.position.y = o.base + Math.sin(clock * 2 + o.i) * 0.08;
    });
    const k = (clock % 2) / 2;
    pulse.scale.setScalar(0.6 + k * 0.8); ringM.opacity = 0.6 * (1 - k);
    packet.position.copy(along(clock * 3.2));
    const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd);
    const right = new THREE.Vector3().crossVectors(fwd, camera.up).normalize();
    const up = new THREE.Vector3().crossVectors(right, fwd).normalize();
    phoneHolder.position.copy(camera.position).addScaledVector(fwd, 15).addScaledVector(right, 2.9 + (1 - ph) * 3).addScaledVector(up, -0.15 - (1 - ph) * 6 + (reduce ? 0 : Math.sin(clock) * 0.08));
    phoneHolder.quaternion.copy(camera.quaternion);
    phone.rotation.set(0.05, -0.35 + 0.1 * ph, 0.04);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  return function (v) { if (v && !visible) { visible = true; t0 = performance.now(); requestAnimationFrame(frame); } else if (!v) visible = false; };
}

if (webgl()) {
  [["simulator", tabletScene], ["atlas", atlasScene]].forEach(function (pair) {
    const section = document.getElementById(pair[0]);
    if (!section) return;
    const fig = section.querySelector(".sh-vis");
    if (!fig) return;
    let toggle = null;
    const io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting && !toggle) { toggle = pair[1](fig, section); fig.classList.add("is-3d"); }
        if (toggle) toggle(e.isIntersecting);
      });
    }, { rootMargin: "200px 0px" });
    io.observe(section);
  });
}
