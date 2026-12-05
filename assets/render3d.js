/* Üç boyutlu görünüm: parçalar eksen etrafında döndürülerek çizilir, ön üst çeyrek kesilmiştir */
import * as THREE from "three";
import { OrbitControls } from "./vendor/OrbitControls.js";
import { RoomEnvironment } from "./vendor/RoomEnvironment.js";

const PHI0 = 0, ARC = Math.PI * 1.5;
let renderer, scene, camera, controls, host, keyLight, ground, viewKey = "", built = [];

function css(name, fb) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fb;
}

function init(el) {
  host = el;
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  el.appendChild(renderer.domElement);
  scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.62;
  camera = new THREE.PerspectiveCamera(28, 2, 0.1, 100000);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = false;
  controls.addEventListener("change", render);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9aa4aa, 0.5));
  keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight, keyLight.target);
  const rim = new THREE.DirectionalLight(0xffffff, 0.6);
  rim.position.set(-3, 1.2, -2);
  scene.add(rim);
  ground = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ opacity: 0.22 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  new ResizeObserver(resize).observe(el);
  resize();
}

function resize() {
  if (!host) return;
  const w = host.clientWidth || 760, h = host.clientHeight || Math.round(w / 2);
  renderer.setSize(w, h, false);
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "auto";
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  render();
}

function render() { if (renderer) renderer.render(scene, camera); }

let shared = new Set();
function clear() {
  built.forEach(function (o) {
    scene.remove(o);
    o.traverse(function (m) {
      if (m.geometry) m.geometry.dispose();
      if (m.material && !shared.has(m.material)) m.material.dispose();
    });
  });
  built = [];
}

// Malzemeler
const MAT = {};
function metal(color, rough, extra) { return new THREE.MeshPhysicalMaterial(Object.assign({ color: color, metalness: 1, roughness: rough, side: THREE.DoubleSide }, extra || {})); }
function paint(color, rough) { return new THREE.MeshStandardMaterial({ color: color, metalness: 0.2, roughness: rough == null ? 0.7 : rough, side: THREE.DoubleSide }); }
function setupMaterials() {
  MAT.ring = metal(0xa9b0b6, 0.28);
  MAT.race = metal(0xb8bec3, 0.16);
  MAT.el = metal(0xe6e9ec, 0.06);
  MAT.cage = metal(0x9aa1a6, 0.35, { metalness: 0.9 });
  MAT.brass = metal(0xc8a35a, 0.3);
  MAT.shaft = metal(0xa9b0b5, 0.32);
  MAT.dark = metal(0x3a3f43, 0.45, { metalness: 0.8 });
  MAT.nut = metal(0x2f3437, 0.5, { metalness: 0.75 });
  MAT.housing = paint(0x6f7f8a, 0.75);
  MAT.cap = new THREE.MeshStandardMaterial({ color: 0xc3c9cd, metalness: 0.5, roughness: 0.42, side: THREE.DoubleSide });
  MAT.capDark = new THREE.MeshStandardMaterial({ color: 0x8c949a, metalness: 0.4, roughness: 0.6, side: THREE.DoubleSide });
  MAT.capHousing = new THREE.MeshStandardMaterial({ color: 0x95a3ac, metalness: 0.1, roughness: 0.8, side: THREE.DoubleSide });
  MAT.coil = metal(0xb87333, 0.35);
  MAT.yoke = paint(0x4a5257, 0.6);
  MAT.dial = paint(0xf2f2ef, 0.4);
  shared = new Set(Object.values(MAT));
}
function toolMat() { return paint(new THREE.Color(css("--tool", "#f2d79b")), 0.55); }

// Vurgu ve ısı için malzeme kopyası
function variant(base, opts) {
  const m = base.clone();
  m.userData.own = true;
  if (opts.hl) { m.emissive = new THREE.Color(css("--accent", "#0b6b5a")); m.emissiveIntensity = 0.45; }
  if (opts.heat > 0.02) {
    const hc = new THREE.Color(css("--heat", "#e8742a"));
    m.color = m.color.clone().lerp(hc, Math.min(0.7, opts.heat * 0.9));
    m.emissive = hc; m.emissiveIntensity = Math.min(0.6, opts.heat * 0.7);
  }
  return m;
}

// Köşeleri yuvarlatılmış profil
function rounded(pts, rad) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], a = pts[(i - 1 + pts.length) % pts.length], b = pts[(i + 1) % pts.length];
    const r = Array.isArray(rad) ? rad[i] : rad;
    if (!r) { out.push(p); continue; }
    const v1 = [a[0] - p[0], a[1] - p[1]], v2 = [b[0] - p[0], b[1] - p[1]];
    const l1 = Math.hypot(v1[0], v1[1]), l2 = Math.hypot(v2[0], v2[1]);
    if (!l1 || !l2) { out.push(p); continue; }
    const rr = Math.min(r, l1 * 0.45, l2 * 0.45);
    const p1 = [p[0] + v1[0] / l1 * rr, p[1] + v1[1] / l1 * rr], p2 = [p[0] + v2[0] / l2 * rr, p[1] + v2[1] / l2 * rr];
    for (let k = 0; k <= 4; k++) {
      const t = k / 4, u = 1 - t;
      out.push([u * u * p1[0] + 2 * u * t * p[0] + t * t * p2[0], u * u * p1[1] + 2 * u * t * p[1] + t * t * p2[1]]);
    }
  }
  return out;
}

// Profil: [r, z] noktaları, kapalı çokgen. Eksen: dünya x.
function revolve(profile, m, capM, opts) {
  const o = opts || {};
  const full = !!o.full;
  const g = new THREE.Group();
  const pts = profile.map(function (p) { return new THREE.Vector2(Math.max(0, p[0]), p[1]); });
  pts.push(pts[0].clone());
  const lathe = new THREE.LatheGeometry(pts, full ? 128 : 96, full ? 0 : PHI0, full ? Math.PI * 2 : ARC);
  lathe.computeVertexNormals();
  const mesh = new THREE.Mesh(lathe, m);
  mesh.castShadow = mesh.receiveShadow = true;
  g.add(mesh);
  if (!full) {
    const shape = new THREE.Shape(profile.map(function (p) { return new THREE.Vector2(Math.max(0, p[0]), p[1]); }));
    [PHI0, PHI0 + ARC].forEach(function (phi) {
      const sg = new THREE.ShapeGeometry(shape, 6);
      const pos = sg.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const r = pos.getX(i), z = pos.getY(i);
        pos.setXYZ(i, r * Math.sin(phi), z, r * Math.cos(phi));
      }
      sg.computeVertexNormals();
      const cm = new THREE.Mesh(sg, capM || MAT.cap);
      cm.receiveShadow = true;
      g.add(cm);
    });
  }
  g.rotation.z = -Math.PI / 2;
  const w = new THREE.Group();
  w.add(g);
  return w;
}

function ring(rIn, rOut, z0, z1, m, capM, opts) {
  const o = opts || {};
  const rr = o.round != null ? o.round : Math.min(rOut - rIn, z1 - z0) * 0.08;
  return revolve(rounded([[rIn, z0], [rOut, z0], [rOut, z1], [rIn, z1]], rr), m, capM, o);
}

function visibleAngle(a) {
  const t = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  return t >= PHI0 - 1e-6 && t <= PHI0 + ARC + 1e-6;
}

function barrelGeom(r, l) {
  const pts = [new THREE.Vector2(0, -l / 2)];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16 - 0.5;
    pts.push(new THREE.Vector2(r * (0.88 + 0.12 * Math.cos(t * Math.PI)) - (Math.abs(t) > 0.46 ? r * 0.05 : 0), t * l));
  }
  pts.push(new THREE.Vector2(0, l / 2));
  return new THREE.LatheGeometry(pts, 28);
}
function rollerGeom(r, l, taper) {
  const e = Math.min(r, l) * 0.12, rt = taper ? r * 0.78 : r;
  const pts = [new THREE.Vector2(0, -l / 2), new THREE.Vector2(r - e, -l / 2), new THREE.Vector2(r, -l / 2 + e), new THREE.Vector2(rt, l / 2 - e), new THREE.Vector2(rt - e, l / 2), new THREE.Vector2(0, l / 2)];
  return new THREE.LatheGeometry(pts, 28);
}

// Yuvarlanma elemanları yerel eksende (x) yerleştirilir
function elements(kind, n, rp, zc, size, m, tilt) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) / n * Math.PI * 2;
    if (!visibleAngle(a)) continue;
    let mesh;
    if (kind === "ball") mesh = new THREE.Mesh(new THREE.SphereGeometry(size.r, 32, 20), m);
    else {
      const gm = kind === "barrel" ? barrelGeom(size.r, size.l) : rollerGeom(size.r, size.l, kind === "taper");
      mesh = new THREE.Mesh(gm, m);
      mesh.rotation.z = Math.PI / 2 + (tilt || 0);
    }
    mesh.castShadow = true;
    const holder = new THREE.Group();
    holder.add(mesh);
    holder.position.set(zc, -rp * Math.sin(a), rp * Math.cos(a));
    holder.rotation.x = a + Math.PI / 2;
    g.add(holder);
  }
  return g;
}

// Rulman: yerel x ekseni boyunca, merkezi 0
function bearing(it, P, o) {
  const fam = it.fam === "carb" ? "barrel" : it.fam, g = new THREE.Group();
  const B = o.w, rIn = P.rIn, rOut = P.rOut, h = rOut - rIn;
  const tI = h * (fam === "needle" || fam === "drawncup" ? 0.22 : fam === "track" ? 0.24 : 0.3);
  const tO = h * (fam === "track" ? 0.42 : fam === "needle" ? 0.22 : fam === "trb" ? 0.24 : 0.28);
  const sep = it.__sep;
  const showIR = o.only !== "or" || !sep;
  const showEl = o.only !== "or" || fam === "drawncup" || !sep;
  const mOR = o.hl.indexOf("or") >= 0 ? variant(MAT.ring, { hl: 1 }) : MAT.ring;
  const mIR = (o.hl.indexOf("ir") >= 0 || o.heat > 0.02) ? variant(MAT.race, { hl: o.hl.indexOf("ir") >= 0, heat: o.heat }) : MAT.race;
  const mEl = o.hl.indexOf("el") >= 0 ? variant(MAT.el, { hl: 1 }) : MAT.el;
  const orG = new THREE.Group(), irG = new THREE.Group(), elG = new THREE.Group();
  const zl = -B / 2, zr = B / 2;
  const bore = function (z) { return o.taper ? rIn + (zr - z) * o.taper : rIn; };
  const rIrO = rIn + tI, rOrI = rOut - tO;
  const ch = Math.min(h * 0.07, B * 0.07);

  if (fam === "drawncup") {
    const t = h * 0.12;
    orG.add(revolve(rounded([[rIn + h * 0.35, zl], [rOut, zl], [rOut, zr], [rOut - t, zr], [rOut - t, zl + t], [rIn + h * 0.35, zl + t]], [t * 0.3, t * 0.6, t * 0.4, 0, 0, 0]), mOR));
    elG.add(elements("roller", Math.max(10, Math.round(2 * Math.PI * (rIn + rOut - t) / 2 / (h * 0.55))), (rIn + rOut - t) / 2, 0, { r: (rOut - t - rIn) * 0.42, l: B * 0.72 }, mEl));
    g.add(orG, elG);
    return { g: g, ir: irG, or: orG, tO: t, rIrO: rIn };
  }
  if (fam === "plain") {
    const mid = (rIn + rOut) / 2, R = mid + h * 0.1;
    const sph = [];
    for (let i = 0; i <= 16; i++) { const z = zl + (zr - zl) * i / 16; sph.push([Math.sqrt(Math.max(0, R * R - z * z)), z]); }
    const inside = sph.filter(function (p) { return Math.abs(p[1]) <= zr * 0.8; });
    orG.add(revolve([[rOut, zl * 0.8], [rOut, zr * 0.8]].concat(inside.slice().reverse()), mOR));
    if (showIR) irG.add(revolve([[rIn, zl], [rIn, zr]].concat(sph.slice().reverse().map(function (p) { return [p[0] - 0.3, p[1]]; })), mIR));
    g.add(orG, irG);
    return { g: g, ir: irG, or: orG, tO: rOut - mid, rIrO: mid };
  }

  // Dış bilezik
  if (fam === "sabb" || fam === "srb" || fam === "barrel") {
    const Rs = rOrI + tO * 0.25, prof = [[rOut, zl], [rOut, zr]];
    for (let i = 0; i <= 24; i++) { const z = zr - (zr - zl) * i / 24; prof.push([Math.sqrt(Math.max(0, Rs * Rs - z * z)), z]); }
    orG.add(revolve(rounded(prof, [ch, ch].concat(new Array(25).fill(0))), mOR));
  } else if (fam === "insert") {
    const ow = B * 0.58, prof = [];
    for (let i = 0; i <= 16; i++) { const z = -ow / 2 + ow * i / 16; prof.push([rOut + h * 0.06 * Math.cos(z / ow * Math.PI), z]); }
    prof.push([rOrI, ow / 2], [rOrI, -ow / 2]);
    orG.add(revolve(prof, mOR));
  } else if (fam === "trb") {
    orG.add(revolve(rounded([[rOut, zl], [rOut, zr], [rOrI + tO * 0.15, zr], [rOrI - tO * 0.25, zl]], ch), mOR));
  } else {
    orG.add(ring(rOrI, rOut, zl, zr, mOR, null, { round: ch }));
  }

  // İç bilezik
  if (showIR) {
    const wI = B, zIl = -wI / 2, zIr = wI / 2;
    if (fam === "trb") irG.add(revolve(rounded([[bore(zIl), zIl], [rIrO - tI * 0.1, zIl], [rIrO + tI * 0.3, zIr], [bore(zIr), zIr]], ch), mIR));
    else if (fam === "srb") irG.add(revolve(rounded([[bore(zIl), zIl], [rIrO, zIl], [rIrO + tI * 0.12, -B * 0.06], [rIrO + tI * 0.3, -B * 0.03], [rIrO + tI * 0.3, B * 0.03], [rIrO + tI * 0.12, B * 0.06], [rIrO, zIr], [bore(zIr), zIr]], [ch, ch, 0, ch * 0.4, ch * 0.4, 0, ch, ch]), mIR));
    else irG.add(revolve(rounded([[bore(zIl), zIl], [rIrO, zIl], [rIrO, zIr], [bore(zIr), zIr]], ch), mIR));
  }

  // Yuvarlanma elemanları ve kafes
  if (showEl) {
    const rp = (rIrO + rOrI) / 2, De = (rOrI - rIrO) * 0.92;
    const cageM = MAT.cage;
    if (fam === "sabb") {
      const r = Math.min(De / 2, B * 0.24);
      const n = Math.max(8, Math.floor(2 * Math.PI * rp / (2 * r * 1.12)));
      elG.add(elements("ball", n, rp - r * 0.05, -B / 4.2, { r: r }, mEl));
      elG.add(elements("ball", n, rp - r * 0.05, B / 4.2, { r: r }, mEl));
    } else if (fam === "srb" || fam === "barrel") {
      const l = B * (fam === "barrel" ? 0.62 : 0.36), r = De * 0.42;
      const n = Math.max(8, Math.floor(2 * Math.PI * rp / (2 * r * 1.15)));
      if (fam === "barrel") elG.add(elements("barrel", n, rp, 0, { r: r, l: l }, mEl));
      else {
        elG.add(elements("barrel", n, rp, -B / 4.4, { r: r, l: l }, mEl, 0.18));
        elG.add(elements("barrel", n, rp, B / 4.4, { r: r, l: l }, mEl, -0.18));
        elG.add(ring(rp - r * 0.35, rp + r * 0.25, -B * 0.07, B * 0.07, cageM, MAT.capDark));
      }
    } else if (fam === "crb" || fam === "needle" || fam === "track") {
      const r = De * (fam === "needle" ? 0.5 : 0.48), l = B * 0.72;
      const n = Math.max(8, Math.floor(2 * Math.PI * rp / (2 * r * 1.12)));
      elG.add(elements("roller", n, rp, 0, { r: r, l: l }, mEl));
      if (fam === "crb") [-1, 1].forEach(function (sg) { elG.add(ring(rp - r * 0.6, rp + r * 0.6, sg * (l / 2 + B * 0.02) - B * 0.03, sg * (l / 2 + B * 0.02) + B * 0.03, MAT.brass, MAT.capDark)); });
    } else if (fam === "trb") {
      const r = De * 0.46, l = B * 0.72;
      const n = Math.max(8, Math.floor(2 * Math.PI * rp / (2 * r * 1.15)));
      elG.add(elements("taper", n, rp, 0, { r: r, l: l }, mEl, (o.tilt || 1) * 0.22));
    } else {
      const r = Math.min(De / 2, B * 0.42);
      const n = Math.max(7, Math.floor(2 * Math.PI * rp / (2 * r * 1.35)));
      elG.add(elements("ball", n, rp, 0, { r: r }, mEl));
      elG.add(ring(rp - r * 0.25, rp + r * 0.25, -r * 1.05, -r * 0.85, cageM, MAT.capDark, { round: 0 }));
      elG.add(ring(rp - r * 0.25, rp + r * 0.25, r * 0.85, r * 1.05, cageM, MAT.capDark, { round: 0 }));
    }
  }
  g.add(orG, irG, elG);
  return { g: g, ir: irG, or: orG, el: elG, tO: tO, rIrO: rIrO };
}

function thrust(it, P, o) {
  const g = new THREE.Group(), B = o.w, rIn = P.rIn, rOut = P.rOut, t = B * 0.3;
  const open = o.open || 0;
  g.add(ring(rIn, rOut * 0.96, -B / 2 - open, -B / 2 + t - open, o.hl.indexOf("ir") >= 0 ? variant(MAT.race, { hl: 1 }) : MAT.race));
  g.add(ring(rIn * 1.04, rOut, B / 2 - t + open, B / 2 + open, o.hl.indexOf("or") >= 0 ? variant(MAT.ring, { hl: 1 }) : MAT.ring));
  const rp = (rIn + rOut) / 2, r = Math.min((rOut - rIn) * 0.3, (B - 2 * t) * 0.5 + 0.2);
  g.add(elements("ball", Math.max(8, Math.floor(2 * Math.PI * rp / (2 * r * 1.2))), rp, 0, { r: r }, MAT.el));
  return g;
}

function box(w, h, d, m) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.castShadow = b.receiveShadow = true; return b; }

function draw(el, ctx) {
  if (!renderer) { setupMaterials(); init(el); }
  clear();
  const it = Object.assign({}, ctx.it), st = ctx.st, live = ctx.live || {};
  const G = window.RENDER.geom(it), k = G.k;
  const fam = it.fam;
  it.__sep = !!(window.CORE.FAMILY[fam] && window.CORE.FAMILY[fam].separable);
  const tools = st.tools || [], hl = st.hl || [];
  const has = function (t) { return tools.indexOf(t) >= 0; };
  const isHl = function (key) { return hl.indexOf(key) >= 0; };
  const pick = function (m, key) { return isHl(key) ? variant(m, { hl: 1 }) : m; };
  const P = { rIn: G.rIn, rOut: G.rOut };
  const h = P.rOut - P.rIn;
  const B = G.Bpx / k;
  const root = new THREE.Group();
  const add = function (o) { root.add(o); return o; };
  const TM = toolMat();

  const seat = st.seat || "cyl";
  const s = it.k30 ? 1 / 60 : 1 / 24;
  const heat = st.temp ? Math.max(0, (live.temp != null && ctx.ctl === "temp" ? live.temp : st.temp) - 25) / 100 : 0;
  const bx = (st.bx || 0) / k;
  const zl = -B / 2, zr = B / 2;
  const L = Math.max(B * 3.6, h * 4.5);
  const xs0 = -L * 0.5, xs1 = L * 0.55;

  // Konik sürme (iki boyutlu çizimdeki büyütülmüş yol)
  let dvis = 0;
  const td = ctx.calc && ctx.calc.taper;
  const taperSeat = seat === "adapter" || seat === "withdrawal" || seat === "taper";
  if (taperSeat) {
    const nom = td ? td.sNom : Math.max(0.2, it.d * 0.006);
    const x0 = ctx.mid === "adapter" ? 12 * ((ctx.calc && ctx.calc.shaftGap) || 0) / 1000 : 0;
    const sdrive = ctx.ctl === "drive" && live.drive != null ? live.drive : (st.drive || 0) * nom;
    const travel = (st.drive || st.zero || ctx.ctl === "drive") ? sdrive + x0 : 0;
    dvis = Math.min(46, travel / Math.max(nom * 1.4, 0.01) * 34) / k;
  }
  const hideShaft = st.housing && st.only;
  const sleeveT = h * 0.2;
  const F = { full: true };

  // Mil
  if (!hideShaft && !st.thrustOnlyHousing) {
    const sh = pick(MAT.shaft, "shaft"), e = h * 0.04;
    if (seat === "adapter") {
      add(revolve(rounded([[0, xs0], [P.rIn - sleeveT, xs0], [P.rIn - sleeveT, xs1], [0, xs1]], [0, e, e, 0]), sh, null, F));
    } else if (seat === "withdrawal") {
      add(revolve(rounded([[0, xs0], [P.rIn + h * 0.35, xs0], [P.rIn + h * 0.35, zl - 2], [P.rIn - sleeveT, zl - 2], [P.rIn - sleeveT, xs1], [0, xs1]], [0, e, e, 0, e, 0]), sh, null, F));
    } else if (seat === "taper") {
      const t0 = zl - B * 0.35, t1 = zr + B * 0.2, rAt = function (x) { return P.rIn + (zr - x) * s; };
      add(revolve([[0, xs0], [rAt(t0), xs0], [rAt(t0), t0], [rAt(t1), t1], [rAt(t1) - h * 0.08, t1], [rAt(t1) - h * 0.08, xs1], [0, xs1]], sh, null, F));
    } else if (st.track === "stud") {
      add(revolve(rounded([[0, zl - B * 1.3 + bx], [P.rIn, zl - B * 1.3 + bx], [P.rIn, zr + bx], [P.rIn + h * 0.42, zr + bx], [P.rIn + h * 0.42, zr + B * 0.08 + bx], [0, zr + B * 0.08 + bx]], [0, e, 0, e, e, 0]), sh, null, F));
    } else {
      const shoulder = !st.insert && !st.track && !st.plain && !st.pair && fam !== "thrust";
      const xsh = st.pair ? -B * 1.15 : zl;
      if (shoulder || st.pair || fam === "thrust") add(revolve(rounded([[0, xs0], [P.rIn + h * 0.33, xs0], [P.rIn + h * 0.33, xsh], [P.rIn, xsh], [P.rIn, xs1], [0, xs1]], [0, e, e, e * 0.5, e, 0]), sh, null, F));
      else add(revolve(rounded([[0, xs0], [P.rIn, xs0], [P.rIn, xs1], [0, xs1]], [0, e, e, 0]), sh, null, F));
    }
  }

  // Muhafaza
  if (st.housing && !st.insert) {
    const rH = P.rOut + h * 0.9;
    const x1 = st.pair ? B * 1.6 : zr + B * 0.9;
    const xa = st.pair ? -B * 1.15 : zl;
    add(revolve(rounded([[P.rOut, xs0 * 0.7], [rH, xs0 * 0.7], [rH, x1], [P.rOut, x1], [P.rOut, xa], [P.rOut - h * 0.16, xa], [P.rOut - h * 0.16, xs0 * 0.7]], [h * 0.03, h * 0.08, h * 0.08, h * 0.03, 0, 0, h * 0.03]), pick(MAT.housing, "housing"), MAT.capHousing));
  }

  // Germe / çekme manşonu
  if (seat === "adapter") {
    const a = zl - B * 0.15, b = zr + B * 0.1, e = zr + B * 0.75;
    const rA = function (x) { return P.rIn + (zr - x) * s; };
    const prof = [[P.rIn - sleeveT, a], [rA(a), a], [rA(b), b], [rA(b) - h * 0.03, b]];
    const pitch = Math.max(0.8, h * 0.05);
    for (let x = b; x < e - pitch; x += pitch) prof.push([rA(b) - h * 0.03, x], [rA(b) - h * 0.03 - pitch * 0.5, x + pitch / 2]);
    prof.push([rA(b) - h * 0.03, e], [P.rIn - sleeveT, e]);
    add(revolve(prof, pick(MAT.dark, "sleeve"), MAT.capDark));
  }
  if (seat === "withdrawal") {
    const wx = (st.sleeveX || 0) / k - dvis;
    const a = zl - B * 0.05 + wx, b = zr + B * 0.08 + wx, e = zr + B * 0.45 + wx;
    add(revolve([[P.rIn - sleeveT, a], [P.rIn + 0.2, a], [P.rIn + B * s, b], [P.rIn + B * s, e], [P.rIn - sleeveT, e]], pick(MAT.dark, "sleeve"), MAT.capDark));
  }

  // Rulman
  let xb = bx, xR;
  if (seat === "adapter" || seat === "taper") xb = bx - dvis;
  const o = { w: B, hl: hl, heat: heat, only: st.only || "", taper: (seat === "adapter" || seat === "taper") ? s : 0 };
  if (fam === "thrust") {
    const tg = thrust(it, P, Object.assign({}, o, { open: (st.thrustOpen || 0) / k }));
    tg.position.x = xb; add(tg);
    xR = xb + B / 2;
  } else if (st.pair) {
    const w2 = Math.min(B, 118 / k), gap = 14 / k;
    const ax = ctx.ctl === "axial" && live.axial != null ? live.axial : (st.axial || 0);
    const dxR = Math.max(-6, Math.min(16, ax * 60)) / k;
    const arrO = (st.arr || "O düzeni") === "O düzeni";
    const b1 = bearing(it, P, Object.assign({}, o, { w: w2, tilt: arrO ? -1 : 1 }));
    const b2 = bearing(it, P, Object.assign({}, o, { w: w2, tilt: arrO ? 1 : -1 }));
    b1.g.position.x = -w2 / 2 - gap / 2;
    b2.g.position.x = w2 / 2 + gap / 2;
    b2.ir.position.x = dxR;
    add(b1.g); add(b2.g);
    if (st.housing) add(ring(P.rOut - b1.tO, P.rOut, -gap / 2, gap / 2, MAT.housing, MAT.capHousing));
    xR = w2 + gap / 2 + dxR;
  } else {
    const orx = st.only ? (st.orx || 0) / k : 0;
    const b = bearing(it, P, o);
    b.g.position.x = xb + orx;
    add(b.g);
    xR = xb + orx + B / 2;
    if (st.insert && (st.collar || has("collar"))) add(ring(P.rIn, P.rIn + h * 0.42, xb + B / 2, xb + B / 2 + B * 0.32, pick(MAT.ring, "collar")));
    if (st.insert && st.unit) {
      const hm = pick(MAT.housing, "housing");
      add(revolve(rounded([[P.rOut, xb - B * 0.29], [P.rOut + h * 0.5, xb - B * 0.29], [P.rOut + h * 0.5, xb + B * 0.29], [P.rOut, xb + B * 0.29]], h * 0.04), hm, MAT.capHousing));
      const base = box(B * 0.9, h * 0.6, (P.rOut + h * 0.5) * 3, hm);
      base.position.set(xb, -(P.rOut + h * 0.75), 0);
      add(base);
    }
    if (st.washer && (seat === "adapter" || seat === "taper")) { add(ring(P.rIn - 0.5, P.rIn + h * 0.5, xR, xR + 5 / k, MAT.ring, MAT.capDark, { round: 0 })); xR += 5 / k; }
  }

  // Isıtıcı
  if (st.heater) {
    const w = B + 48 / k, ys = P.rIn * 0.55;
    const top = box(w, h * 0.35, h * 0.35, MAT.yoke); top.position.set(xb, ys, 0); add(top);
    [-1, 1].forEach(function (sg) {
      const leg = box(h * 0.35, P.rIn * 1.6 + h, h * 0.35, MAT.yoke);
      leg.position.set(xb + sg * w / 2, ys - (P.rIn * 1.6 + h) / 2, 0); add(leg);
    });
    for (let c = 0; c < 5; c++) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(h * 0.32, h * 0.05, 10, 32), MAT.coil);
      coil.rotation.y = Math.PI / 2; coil.position.set(xb - w / 2 + (c - 2) * h * 0.11, -P.rIn * 0.4, 0); add(coil);
    }
  }

  // Takımlar
  if (has("sleeveTool") || has("sleeveToolO")) {
    const rg = st.ring || (has("sleeveToolO") ? "dış bilezik" : "iç bilezik");
    const x = (st.only ? xb + (st.orx || 0) / k : xb) + B / 2 + 0.5;
    let r0 = P.rIn, r1 = P.rIn + h * 0.3;
    if (rg === "dış bilezik") { r0 = P.rOut - h * 0.28; r1 = P.rOut; }
    else if (rg !== "iç bilezik") { r0 = P.rIn; r1 = P.rOut; }
    add(ring(r0, r1, x, x + B * 1.5, TM, null));
    add(ring(r0 - h * 0.1, r1 + h * 0.15, x + B * 1.5, x + B * 1.65, TM, null));
  }
  if (has("mandrel")) {
    const x = xb + (st.orx || 0) / k + B / 2;
    add(ring(P.rIn * 0.9, P.rOut, x, x + B * 1.4, TM, null));
  }
  if (has("nut") || has("nutR")) {
    const nh = h * 0.62, nw = Math.max(26 / k, B * 0.42);
    const nb = seat === "adapter" ? P.rIn - h * 0.06 : seat === "taper" ? P.rIn - h * 0.08 : P.rIn;
    add(ring(nb, nb + nh, xR, xR + nw, pick(MAT.nut, "nut"), MAT.capDark));
  }
  if (has("nutL")) add(ring(P.rIn, P.rIn + h * 0.5, zl - B * 1.3 + bx - 24 / k, zl - B * 1.3 + bx, pick(MAT.nut, "nut"), MAT.capDark));
  if (has("hydnut")) {
    const hw = Math.max(40 / k, B * 0.55), x = seat === "withdrawal" ? zr + B * 0.45 + (st.sleeveX || 0) / k - dvis : xR;
    const nb = seat === "withdrawal" ? P.rIn - sleeveT : P.rIn - h * 0.08;
    add(ring(nb, nb + h * 0.8, x, x + hw, metal(0x4d6f8a, 0.35), MAT.capDark));
  }
  if (has("feeler")) {
    const pl = box(B * 0.5, 0.3, h * 0.6, metal(0xd8c48a, 0.3));
    pl.position.set(xb + B * 0.1, P.rOut - h * 0.3, h * 0.5);
    pl.rotation.x = -0.3;
    add(pl);
  }
  if (has("dial")) {
    const dx = xR + B * 0.7, dy = P.rOut + h * 0.9;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.45, h * 0.45, h * 0.22, 48), MAT.dial);
    body.rotation.x = Math.PI / 2; body.position.set(dx, dy, 0); body.castShadow = true; add(body);
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(h * 0.45, h * 0.04, 10, 48), metal(0xb9bfc4, 0.25));
    bezel.position.set(dx, dy, h * 0.11); add(bezel);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.05, h * 0.05, dy - P.rIn - h * 0.35, 16), MAT.shaft);
    stem.position.set(dx, (dy + P.rIn + h * 0.35) / 2, 0); add(stem);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.04, h * 0.04, dx - xR, 16), MAT.shaft);
    tip.rotation.z = Math.PI / 2; tip.position.set((dx + xR) / 2, P.rIn + h * 0.35, 0); add(tip);
  }
  if (has("forceL")) {
    const from = new THREE.Vector3(xR + B * 2.6, (P.rIn + P.rOut) / 2, 0), to = new THREE.Vector3(xR + B * 1.75, (P.rIn + P.rOut) / 2, 0);
    const dir = new THREE.Vector3().subVectors(to, from), len = dir.length();
    add(new THREE.ArrowHelper(dir.normalize(), from, len, new THREE.Color(css("--accent", "#0b6b5a")).getHex(), len * 0.28, len * 0.16));
  }
  if (has("rotate")) {
    const tor = new THREE.Mesh(new THREE.TorusGeometry(P.rIn * 0.75, h * 0.05, 8, 40, Math.PI * 1.4), paint(new THREE.Color(css("--accent", "#0b6b5a")), 0.5));
    tor.rotation.y = Math.PI / 2; tor.position.set(xs1 * 0.85, 0, 0); add(tor);
  }
  if (has("grub")) {
    const gs = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.08, h * 0.08, h * 0.35, 12), MAT.nut);
    gs.position.set(xb + (st.collar ? B / 2 + B * 0.16 : B * 0.34), P.rIn + h * (st.collar ? 0.5 : 0.4), 0); add(gs);
  }
  if (st.track === "stud") {
    const pl = box(20 / k, h * 2.4 + P.rIn * 2, h * 3 + P.rIn * 2, pick(MAT.housing, "housing"));
    pl.position.set(zl - B * 0.7 + bx, 0, 0); add(pl);
  }
  if (st.oil) add(ring(P.rIn - 0.15, P.rIn + 0.05, zl, zr, new THREE.MeshStandardMaterial({ color: new THREE.Color(css("--oil", "#2f7fbf")), transparent: true, opacity: 0.8, side: THREE.DoubleSide }), null, { round: 0 }));

  root.traverse(function (m) { if (m.isMesh) m.castShadow = true; });
  scene.add(root);
  built.push(root);

  // Zemin ve gölge ışığı ölçüye göre
  const bb = new THREE.Box3().setFromObject(root), size = bb.getSize(new THREE.Vector3()), ctr = bb.getCenter(new THREE.Vector3());
  const span = Math.max(size.x, size.y, size.z);
  ground.scale.set(span * 8, span * 8, 1);
  ground.position.set(ctr.x, bb.min.y - span * 0.02, ctr.z);
  keyLight.position.set(ctr.x + span * 0.4, ctr.y + span * 1.4, ctr.z + span * 0.9);
  keyLight.target.position.copy(ctr);
  Object.assign(keyLight.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: span * 0.05, far: span * 5 });
  keyLight.shadow.camera.updateProjectionMatrix();

  // Kamera: ürün veya yöntem değişince sıfırlanır
  const vk = it.code + "|" + ctx.mid;
  if (vk !== viewKey) {
    viewKey = vk;
    controls.target.copy(ctr);
    const tv = Math.tan(camera.fov * Math.PI / 360) * Math.min(1, camera.aspect / 2);
    const dist = span / (2 * tv) * (camera.aspect < 2 ? 1.25 : 1.55);
    const dir = new THREE.Vector3(0.42, 0.44, 0.8).normalize();
    camera.position.copy(ctr).addScaledVector(dir, dist);
    camera.near = dist / 100; camera.far = dist * 20;
    camera.updateProjectionMatrix();
    controls.update();
  }
  render();
}

function reset() { viewKey = ""; }

window.RENDER3D = { draw: draw, reset: reset, ok: (function () { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } })() };
window.dispatchEvent(new Event("render3d-ready"));
