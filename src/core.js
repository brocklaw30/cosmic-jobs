// The engine: rendering, physics, VR hands, mouse controls, teleporting.
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { U, LOOK, useRenderer, softMesh, soft, updateSoft, blots, tunnel } from './look.js';
import { Kit, Labels, dispose, freeze, MATS } from './kit.js';
import { ITEMS, makeItem } from './items.js';
import { COLORS, OUTFITS } from './aliens.js';
import { sfx, sfx2, startAudio, toggleMusic } from './audio.js';
import { save } from './save.js';

const THROW_POWER = 1.3, GRAB_REACH = 0.13, MAX_LOOSE = 30;
const DROP_LIFE = 6, KEEP_LIFE = 25;   // seconds until a dropped item vanishes (longer for things you cooked or made)
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); renderer.xr.setFoveation(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.06; useRenderer(renderer);
document.body.prepend(renderer.domElement);
export const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0, 0.01);
const hemi = new THREE.HemisphereLight(0xffffff, 0x8f7fb5, 1.5); scene.add(hemi);
export const sun = new THREE.DirectionalLight(0xfff2dd, 2.0); sun.position.set(1.7, 4.2, 2.4); sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -2.3, right: 2.3, top: 2.6, bottom: -2.3, near: 0.5, far: 10 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.012; sun.shadow.radius = 3; scene.add(sun);
export const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.03, 420);
export const rig = new THREE.Group(); rig.add(camera); scene.add(rig);
let yaw = 0, pitch = -0.42, heightOff = 0;
const deskCam = () => { pitch = THREE.MathUtils.clamp(pitch, -1.35, 1.1); camera.position.set(Math.sin(yaw) * 0.44, 1.74, 0.1 + Math.cos(yaw) * 0.44); camera.rotation.set(pitch, yaw, 0, 'YXZ'); };   // stand back a little so the counters fit on screen
deskCam();
addEventListener('resize', () => { if (renderer.xr.isPresenting) return; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
export const head = V(0, 1.6, 0.3);

// ---------- Physics ----------
export const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.8, 0) });
world.allowSleep = true; world.defaultContactMaterial.friction = 0.5; world.defaultContactMaterial.restitution = 0.15;
{ const b = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(40, 0.5, 40)) }); b.position.y = -0.5; world.addBody(b); }

// ---------- A place (ship, job or shop) is built with one of these ----------
export class Env {
  constructor() { this.group = new THREE.Group(); this.kit = new Kit(); this.labels = new Labels(); this.bodies = []; this.surfaces = []; this.hovers = []; this.bins = []; this.buttons = []; this.blots = []; }
  solid(w, h, d, x, y, z) {   // invisible collision box; the mouse can put things on it
    const b = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)) }); b.position.set(x, y, z); world.addBody(b); this.bodies.push(b);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d)); m.position.set(x, y, z); m.updateMatrixWorld(); this.surfaces.push(m); b.mesh = m; return b;
  }
  // a spot the mouse can hold things over, without blocking clicks on what is inside
  target(w, h, d, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d)); m.position.set(x, y, z); m.updateMatrixWorld(); this.hovers.push(m); }
  // endless supply of an item. Give w/d to get a tray; label on the side facing you
  bin(type, x, y, z, { w = 0.22, d = 0.24, tray = 0x7a6ff0, side = 'x', reach = 0.15, label, count = 3, ry = 0, live = false } = {}) {
    const k = this.kit, def = ITEMS[type], g = new THREE.Group();
    if (tray) {
      const t2 = new THREE.Color(tray).multiplyScalar(0.8).getHex();
      k.box(w, 0.02, d, t2, x, y + 0.01, z, { r: 0.008 });
      k.box(w, 0.055, 0.016, tray, x, y + 0.028, z + d / 2 - 0.008, { r: 0.007 }); k.box(w, 0.055, 0.016, tray, x, y + 0.028, z - d / 2 + 0.008, { r: 0.007 });
      k.box(0.016, 0.055, d, tray, x + w / 2 - 0.008, y + 0.028, z, { r: 0.007 }); k.box(0.016, 0.055, d, tray, x - w / 2 + 0.008, y + 0.028, z, { r: 0.007 });
    }
    const n = def.h > 0.05 ? 1 : count;
    const pile = new THREE.Group(); for (let i = 0; i < n; i++) { const m = makeItem(type); m.position.set((i % 2 ? 0.008 : 0), (tray ? 0.021 : 0) + def.h * (i + 0.5), i % 2 ? -0.006 : 0); m.rotation.y = ry + i * 0.7; pile.add(m); }
    const solid = freeze(pile, 1, 0); if (live) g.add(solid); else for (const m of [...solid.children]) {   // still things are baked into the room, which keeps this fast
      const kind = Object.keys(MATS).find(q => MATS[q] === m.material); if (!kind && !m.material.vertexColors) { g.add(m); continue; }
      const geo = m.geometry; geo.translate(x, y, z); if (!kind) { const c = geo.attributes.color, t = m.material.color; for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * t.r, c.getY(i) * t.g, c.getZ(i) * t.b); } k.parts[kind || 'gloss'].push(geo);
    }
    if (!live) { const hit = new THREE.Mesh(new THREE.BoxGeometry(def.r * 2, def.h * n, def.r * 2)); hit.visible = false; hit.position.y = 0.021 + def.h * n / 2; g.add(hit); } this.blots.push([x, y + (tray ? 0.0215 : 0.0015), z, def.r * 2.9, def.r * 2.9, 0.5]); if (tray) this.blots.push([x, y + 0.001, z, w * 1.28, d * 1.28, 0.42]);
    g.position.set(x, y, z); this.group.add(g);
    if (label !== '') {
      const s = side === 'x' ? -1 : 1, text = label || def.bin || def.name;
      if (side === 'z') this.labels.add(text, w - 0.01, 0.034, '#fff', '#3d3478', x, y + 0.03, z + d / 2 + 0.002);
      else { this.labels.add(text, d - 0.01, 0.042, '#fff', '#3d3478', x + s * (w / 2 + 0.002), y + 0.03, z, 0, s * Math.PI / 2); }
    }
    const b = this.solid(w * 0.96, 0.05, d * 0.96, x, y + 0.025, z), bin = { type, g, pos: V(x, y + 0.05 + def.h / 2, z), reach, body: b };
    g.traverse(o => { o.userData.bin = bin; }); b.mesh.userData.bin = bin; this.bins.push(bin); return bin;
  }
  button({ x, y, z, r = 0.035, color = 0xe8335a, action, hold = 0, rx = 0, ry = 0, ring = 0x3d3560, hides = false }) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, 0, 'YXZ');
    if (hides) g.add(new Kit().puck(r * 1.3, 0.014, ring, 0, 0, 0, { m: 'gloss' }).build()); else { const old = this.kit.base.clone(); g.updateMatrix(); this.kit.base.multiply(g.matrix); this.kit.puck(r * 1.3, 0.014, ring, 0, 0, 0, { m: 'gloss' }); this.kit.ring(r * 1.12, r * 0.07, new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.35).getHex(), 0, 0.007, 0, { m: 'glow', seg2: 5 }); this.kit.base.copy(old); if (!rx) this.blots.push([x, y - 0.006, z, r * 4, r * 4, 0.4]); }
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.25, r * 1.3, 0.04)); hit.visible = false; g.add(hit);
    const cap = new Kit().lathe([[r, 0], [r, r * 0.3], [r * 0.96, r * 0.44], [r * 0.86, r * 0.56], [r * 0.66, r * 0.65], [r * 0.38, r * 0.7], [0.0001, r * 0.72]], color, 0, 0.004, 0, { m: 'gloss' }).build(); g.add(cap); this.group.add(g);
    const b = { pos: V(x, y, z), r: Math.max(0.045, r + 0.018), action, hold, cap, t: 0, inside: new Set(), press: 0, on: true, g };
    g.traverse(o => { o.userData.button = b; }); this.buttons.push(b); return b;
  }
  // a flat floating panel that works as a button (dialogue choices)
  panel(mesh, w, h, action) {
    const g = new THREE.Group(); g.add(mesh); this.group.add(g); const b = { pos: g.position, box: [w / 2, h / 2], r: 0.06, action, hold: 0, cap: new THREE.Group(), t: 0, inside: new Set(), press: 0, on: false, g, armed: 0 };
    g.visible = false; g.traverse(o => { o.userData.button = b; }); this.buttons.push(b); return b;
  }
  finish() { this.group.add(this.kit.build(true, true), this.labels.build()); if (this.blots.length) this.group.add(blots(this.blots)); return this; }
}
export const G = { place: null, env: null, items: [], hands: [], holders: [], heldBy: i => G.holders.find(h => h.item === i) };

// ---------- Items ----------
export const items = G.items;
export function spawn(type, pos) {
  const d = ITEMS[type], mesh = makeItem(type); mesh.position.copy(pos); scene.add(mesh);
  const body = new CANNON.Body({ mass: 0.2, shape: new CANNON.Box(new CANNON.Vec3(d.r * 0.82, d.h / 2, d.r * 0.82)), linearDamping: 0.05, angularDamping: 0.45, allowSleep: true, sleepSpeedLimit: 0.12, sleepTimeLimit: 0.6, collisionFilterGroup: 2, collisionFilterMask: 1 });   // items ignore each other
  body.position.copy(pos); world.addBody(body);
  const it = { type, def: d, mesh, body, state: 'loose', age: 0, size: 1, cook: 0, stage: 'raw', fill: 0 };
  if (d.breaks) body.addEventListener('collide', e => { if (it.state === 'loose' && !it.smashed && Math.abs(e.contact.getImpactVelocityAlongNormal()) > 3) it.smashed = true; });   // thrown hard? smash!
  body.item = it; mesh.traverse(o => { o.userData.item = it; }); items.push(it);
  const loose = items.filter(i => i.state === 'loose'); if (loose.length > MAX_LOOSE) removeItem(loose[0]);
  return it;
}
export function removeItem(it) {
  for (const h of G.holders) if (h.item === it) h.item = null;
  dispose(it.mesh); if (it.body.world) world.removeBody(it.body);
  const i = items.indexOf(it); if (i >= 0) items.splice(i, 1); it.state = 'gone';
}
export function dock(it) { it.state = 'docked'; it.mesh.scale.setScalar(it.size); if (it.body.world) world.removeBody(it.body); }
// food (or parcels) fly to the customer
export function flyTo(it, target, delay = 0) { dock(it); it.state = 'flying'; it.fly = { from: it.mesh.position.clone(), to: target.clone(), t: -delay }; }
const canGrab = it => it.state === 'loose' || (it.state === 'docked' && G.place.canGrab?.(it));
export function take(h, it) {
  if (it.state === 'docked') G.place.onTake?.(it);
  for (const o of G.holders) if (o.item === it) o.item = null;
  if (it.body.world) world.removeBody(it.body);
  it.state = 'held'; it.wild = false; it.age = 0; it.mesh.scale.setScalar(it.size); h.item = it; h.history = []; sfx.grab(); G.place.onGrab?.(it); it.fresh = clock;
}
export function release(h) {
  const it = h.item; if (!it) return; h.item = null;
  if (G.place.snap?.(it)) { sfx.plop(); return; }
  it.state = 'loose'; const b = it.body, a = h.history[0], z = h.history.at(-1), v = V(0, 0, 0);
  b.position.copy(it.mesh.position); b.quaternion.copy(it.mesh.quaternion); b.previousPosition.copy(b.position); b.interpolatedPosition.copy(b.position);
  if (a && z.t - a.t > 0.01) v.copy(z.p).sub(a.p).divideScalar(z.t - a.t).multiplyScalar(THROW_POWER).clampLength(0, 9);
  b.velocity.copy(v); b.angularVelocity.set((Math.random() - 0.5) * v.length() * 2, 0, (Math.random() - 0.5) * v.length() * 2); world.addBody(b); b.wakeUp();
}
function track(h, t) { h.history.push({ t, p: h.item.mesh.position.clone() }); while (h.history.length > 2 && t - h.history[0].t > 0.1) h.history.shift(); }
const d3 = c => Array.isArray(c) ? c : [c];
function updateItems(dt) {
  for (const it of [...items]) {
    const m = it.mesh;
    if (it.state === 'loose') {
      m.position.copy(it.body.interpolatedPosition); m.quaternion.copy(it.body.interpolatedQuaternion);
      if (it.smashed) { sfx2.smash(); puff(m.position, d3(it.def.breaks), 22, { speed: 1.1, up: 0.8, grav: 5, size: 0.014, life: 0.8 }); G.place.smash?.(it); removeItem(it); continue; }
      if (!it.wild && it.body.velocity.length() < 2.5 && G.place.snap?.(it)) { sfx.plop(); continue; }
      it.age = G.place.keep?.(it) ? 0 : it.age + dt * (m.position.y < 0.3 ? 2 : 1); const left = (it.made ? KEEP_LIFE : DROP_LIFE) - it.age;
      m.scale.setScalar(it.size * THREE.MathUtils.clamp(left / 0.35, 0.02, 1));
      if (left <= 0 || Math.abs(m.position.x) + Math.abs(m.position.z) > 30) { puff(m.position, 0xffffff, 4); removeItem(it); }
    } else if (it.state === 'flying') {
      it.fly.t += dt * 2.2; const k = THREE.MathUtils.clamp(it.fly.t, 0, 1); m.position.lerpVectors(it.fly.from, it.fly.to, k); m.position.y += Math.sin(k * Math.PI) * 0.25; m.scale.setScalar(it.size * (1 - k * 0.6)); m.rotation.y += dt * 8;
      if (k >= 1) removeItem(it);
    }
  }
}

// ---------- Particles: steam, sparkles, confetti ----------
const P = 90, pm = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), new THREE.MeshBasicMaterial(), P), ps = Array.from({ length: P }, () => ({ l: 0, p: V(0, 0, 0), v: V(0, 0, 0), s: 0 }));
pm.frustumCulled = false; const pc = new THREE.Color(), pM = new THREE.Matrix4(); for (let i = 0; i < P; i++) pm.setColorAt(i, pc.set(0xffffff)); scene.add(pm); let pi = 0;
export function puff(pos, color, n = 1, { speed = 0.12, up = 0.25, size = 0.018, life = 1, grav = 0 } = {}) {
  if (!grav) return soft(pos, color, n, { speed, up, size, life });   // steam, fire, sparkles; things that fall stay solid
  for (let i = 0; i < n; i++) { const q = ps[pi]; q.l = q.L = life * (0.7 + Math.random() * 0.5); q.p.copy(pos); q.v.randomDirection().multiplyScalar(speed); q.v.y += up; q.s = size * (0.6 + Math.random() * 0.8); q.g = grav; pm.setColorAt(pi, pc.set(Array.isArray(color) ? color[Math.random() * color.length | 0] : color)); pm.instanceColor.needsUpdate = true; pi = (pi + 1) % P; }
}
export const confetti = pos => puff(pos, [0xff5fa8, 0xffd23f, 0x59b8ff, 0x5de06a, 0xb98bff], 45, { speed: 1.5, up: 1.4, size: 0.017, life: 1.8, grav: 2.6 });
scene.add(softMesh);
function updateParticles(dt) { updateSoft(dt); ps.forEach((q, i) => { if (q.l > 0) { q.l -= dt; q.v.y -= q.g * dt; q.p.addScaledVector(q.v, dt); } const s = q.l > 0 ? q.s * Math.sin(Math.min(1, q.l / q.L * 1.3) * 1.57) : 0; pm.setMatrixAt(i, pM.makeScale(s, s, s).setPosition(q.p)); }); pm.instanceMatrix.needsUpdate = true; }

// ---------- VR hands ----------
function gloveKit(grab) {
  const c = COLORS[save.me.color][1], k = new Kit(), m = save.me.color === 8 ? 'gloss' : 'matte';
  k.ball(0.036, c, 0, 0, 0, { sx: 1, sy: 0.72, sz: 1.15, m }); k.cyl(0.028, 0.033, 0.03, OUTFITS[save.me.outfit][2] || 0x3d3560, 0, 0, 0.047, { rx: Math.PI / 2 }); k.ring(0.031, 0.006, 0xffd23f, 0, 0, 0.04, { rx: 0, m: 'gloss' });
  for (const f of [-1, 0, 1]) { if (grab) k.pill(0.0125, 0.03, c, f * 0.024, -0.016, -0.042, { rx: 0.35, m }); else { k.pill(0.0125, 0.042, c, f * 0.026, 0.002, -0.056, { rx: Math.PI / 2, rz: 0, ry: 0, m }); k.ball(0.015, c, f * 0.026, 0.002, -0.084, { m }); } }
  return k;
}
export const hands = G.hands = [0, 1].map(i => {
  const grip = renderer.xr.getControllerGrip(i), ray = renderer.xr.getController(i); rig.add(grip, ray);
  const h = { grip, ray, glove: new THREE.Group(), item: null, history: [], offset: new THREE.Matrix4(), pos: V(0, -9, 0), tip: V(0, -9, 0), source: null, pressed: 0, turned: false, vr: true };
  grip.add(h.glove);
  ray.addEventListener('connected', e => { h.source = e.data; dressHands(); });
  ray.addEventListener('disconnected', () => { release(h); h.source = null; h.pressed = 0; });
  for (const n of ['select', 'squeeze']) {   // trigger and grip button both grab
    ray.addEventListener(n + 'start', () => { if (h.pressed++ === 0) handGrab(h); });
    ray.addEventListener(n + 'end', () => { h.pressed = Math.max(0, h.pressed - 1); if (!h.pressed) release(h); });
  }
  G.holders.push(h); return h;
});
export function dressHands() {
  for (const h of hands) { [...h.glove.children].forEach(dispose); const o = gloveKit(false).build(), c = gloveKit(true).build(), s = h.source?.handedness === 'left' ? 1 : -1; for (const g of [o, c]) { const t = new Kit().pill(0.0125, 0.026, COLORS[save.me.color][1], s * 0.04, 0.004, -0.018, { rx: 1.3, rz: -s * 0.7 }).build(); g.add(t); h.glove.add(g); } h.open = o; h.shut = c; }
}
dressHands();
// Point at something out of reach: a dot shows what the trigger will grab or press
const dots = hands.map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), new THREE.MeshBasicMaterial({ color: 0x6cf5ff, depthTest: false, transparent: true })); m.renderOrder = 50; m.visible = false; scene.add(m); return m; });
const rO = V(), rD = V(), rP = V();
function pointed(h) {
  h.ray.updateWorldMatrix(true, false); h.ray.getWorldPosition(rO); rD.set(0, 0, -1).transformDirection(h.ray.matrixWorld);
  let best = null, bs = 0.24;
  const test = (o, kind, pos) => {
    if (o.box && Math.abs(rD.z) > 0.05) { const k = (pos.z - rO.z) / rD.z; if (k > 0) pos = V(THREE.MathUtils.clamp(rO.x + rD.x * k, pos.x - o.box[0], pos.x + o.box[0]), THREE.MathUtils.clamp(rO.y + rD.y * k, pos.y - o.box[1], pos.y + o.box[1]), pos.z); }
    rP.copy(pos).sub(rO); const d = rP.length(); if (d > 1.1 || d < 0.1) return; const a = rP.angleTo(rD); if (a < bs) { bs = a; best = { o, kind, pos }; } };
  for (const it of items) if (canGrab(it)) test(it, 'item', it.mesh.position);
  for (const b of G.env.bins) test(b, 'bin', b.pos);
  for (const b of G.env.buttons) if (b.on && !b.hold && b !== G.place.bell) test(b, 'button', b.pos);
  return best;
}
const buzz = (h, s = 0.4, ms = 40) => h.source?.gamepad?.hapticActuators?.[0]?.pulse?.(s, ms);
export const buzzItem = (it, s, ms) => { const h = G.heldBy(it); if (h?.vr) buzz(h, s, ms); };
function handGrab(h) {
  startAudio(); if (h.item || !G.place) return;
  h.grip.updateWorldMatrix(true, false); h.grip.getWorldPosition(h.pos); h.tip.set(0, 0, -0.06).applyMatrix4(h.grip.matrixWorld);
  const near = p => Math.min(p.distanceTo(h.pos), p.distanceTo(h.tip));
  let best = null, bd = GRAB_REACH;
  for (const it of items) if (canGrab(it) || it.state === 'held') { const d = near(it.mesh.position); if (d < bd) { bd = d; best = it; } }
  if (!best) { let bin = null; bd = 9; for (const b of G.env.bins) { const d = near(b.pos); if (d < b.reach && d < bd) { bd = d; bin = b; } } if (bin) best = spawn(bin.type, h.tip.clone()); }
  if (!best) {
    const f = pointed(h); if (!f) return; buzz(h);
    if (f.kind === 'button') return press(f.o);
    best = f.kind === 'bin' ? spawn(f.o.type, h.tip.clone()) : f.o;
    take(h, best); best.mesh.position.copy(h.tip); best.mesh.quaternion.identity();
  } else take(h, best);
  best.mesh.updateMatrixWorld(); h.offset.copy(h.grip.matrixWorld).invert().multiply(best.mesh.matrixWorld); buzz(h);
}
const gap = (b, p) => Math.abs(p.x - b.pos.x) < b.box[0] && Math.abs(p.y - b.pos.y) < b.box[1] && Math.abs(p.z - b.pos.z) < 0.045 ? 0 : 1;
export const now = () => clock;
const tM = new THREE.Matrix4(), tS = V(), tV = V();
function updateHands(t, dt) {
  for (const h of hands) {
    const dot = dots[hands.indexOf(h)]; dot.visible = false; h.glove.visible = !!h.source; if (!h.source) { h.pos.y = h.tip.y = -9; continue; }
    h.grip.updateWorldMatrix(true, false); h.grip.getWorldPosition(h.pos); h.tip.set(0, 0, -0.075).applyMatrix4(h.grip.matrixWorld);
    h.open.visible = !h.pressed; h.shut.visible = !!h.pressed;
    if (h.item) { tM.multiplyMatrices(h.grip.matrixWorld, h.offset).decompose(h.item.mesh.position, h.item.mesh.quaternion, tS); track(h, t);
      if (h.item.type === 'toot') { const near = tV.copy(head).setY(head.y - 0.09).distanceTo(h.item.mesh.position) < 0.16; if (near && !h.item.blown) { sfx2.toot(); buzz(h, 1, 200); puff(h.item.mesh.position, [0xff5fa8, 0xffd23f, 0x59b8ff], 14, { speed: 0.9, grav: 1 }); } h.item.blown = near; }
      if (h.item.def.food && clock - h.item.fresh > 0.4 && tV.copy(head).setY(head.y - 0.09).distanceTo(h.item.mesh.position) < 0.13) { const it = h.item; sfx2.munch(); puff(it.mesh.position, it.def.css, 8, { speed: 0.4, grav: 2 }); buzz(h, 0.7, 90); removeItem(it); G.place.ate?.(it); } }
    if (!h.item) { const f = pointed(h); if (f && f.pos.distanceTo(h.tip) > 0.14) { dot.visible = true; dot.position.copy(f.pos); } }
    for (const b of G.env.buttons) {
      if (!b.on) continue; const d = b.box ? gap(b, h.tip) : Math.min(h.tip.distanceTo(b.pos), h.pos.distanceTo(b.pos));
      if (d < b.r) { if (!b.inside.has(h)) { b.inside.add(h); if (b.box && clock < b.armed) continue; if (!b.hold) { press(b); buzz(h, 0.8, 50); } } if (b.hold) { b.t += dt; buzz(h, 0.15, 20); if (b.t > b.hold) { b.t = -99; press(b); buzz(h, 1, 100); } } }
      else if (d > b.r + 0.02 && b.inside.delete(h)) b.t = 0;
    }
    const ax = h.source.gamepad?.axes || [], sx = ax[2] || 0, sy = ax[3] || 0;
    if (h.source.handedness === 'left' && Math.abs(sy) > 0.5) { heightOff = THREE.MathUtils.clamp(heightOff - sy * dt * 0.45, -0.6, 1); rig.position.y = heightOff; }   // left stick: height
    if (Math.abs(sx) > 0.7) { if (!h.turned) { h.turned = true; snapTurn(sx > 0 ? -Math.PI / 6 : Math.PI / 6); } } else if (Math.abs(sx) < 0.3) h.turned = false;
  }
}
export function press(b) { if (!b.on || travelling) return; startAudio(); b.press = 1; sfx2.click(); b.action(); }
function snapTurn(a) { camera.getWorldPosition(tV); const o = rig.position.clone().sub(tV); o.y = 0; o.applyAxisAngle(THREE.Object3D.DEFAULT_UP, a); rig.position.set(tV.x + o.x, heightOff, tV.z + o.z); rig.rotation.y += a; }
export function recenter() {   // stand at the work spot, facing the window
  const e = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ'), p = V(camera.position.x, 0, camera.position.z); rig.rotation.y = -e.y; p.applyAxisAngle(THREE.Object3D.DEFAULT_UP, -e.y); rig.position.set(-p.x, heightOff, 0.08 - p.z);
}
let settle = 0, slow = 0, frames = 0, clock = 0;
renderer.xr.addEventListener('sessionstart', () => { release(mouse); settle = 0.6; startAudio(); document.body.classList.add('playing'); });
renderer.xr.addEventListener('sessionend', () => { hands.forEach(h => { release(h); h.pressed = 0; }); dots.forEach(d => { d.visible = false; }); rig.position.set(0, 0, 0); rig.rotation.y = 0; deskCam(); });

// ---------- Mouse / touch ----------
const mouse = { item: null, history: [], look: null, pos: V(0, -9, 0), tip: V(0, -9, 0) }; G.holders.push(mouse);
const caster = new THREE.Raycaster(), ptr = new THREE.Vector2(), canvas = renderer.domElement; canvas.style.touchAction = 'none';
const aim = e => { ptr.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); caster.setFromCamera(ptr, camera); };
const pick = () => caster.intersectObjects([...items.filter(canGrab).map(i => i.mesh), ...G.env.bins.map(b => b.g), ...G.env.buttons.filter(b => b.on).map(b => b.g), ...G.env.surfaces], true)[0];
canvas.addEventListener('pointerdown', e => {
  if (renderer.xr.isPresenting) return; startAudio(); document.body.classList.add('playing'); canvas.setPointerCapture(e.pointerId); aim(e);
  const hit = pick(), u = hit?.object.userData || {};
  if (u.item) take(mouse, u.item); else if (u.bin && G.env.bins.includes(u.bin)) take(mouse, spawn(u.bin.type, hit.point.clone())); else if (u.button) press(u.button); else mouse.look = { x: e.clientX, y: e.clientY };
});
canvas.addEventListener('pointermove', e => {
  if (renderer.xr.isPresenting) return; aim(e);
  if (mouse.look) { yaw += (e.clientX - mouse.look.x) * 0.004; pitch = THREE.MathUtils.clamp(pitch + (e.clientY - mouse.look.y) * 0.004, -1.4, 1.2); mouse.look = { x: e.clientX, y: e.clientY }; deskCam(); }
  else if (!mouse.item) { const u = pick()?.object.userData || {}; canvas.style.cursor = u.item || u.bin ? 'grab' : u.button ? 'pointer' : 'default'; }
});
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { mouse.look = null; release(mouse); });
const keys = new Set();
addEventListener('keydown', e => { keys.add(e.code); if (e.code === 'Space') { e.preventDefault(); if (!e.repeat && G.place?.bell) press(G.place.bell); } const n = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code); if (n >= 0) G.place?.choose?.(n); if (e.code === 'KeyM') { startAudio(); toggleMusic(); } });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
function updateMouse(t, dt) {
  for (const h of hands) h.glove.visible = false;
  const turn = (keys.has('ArrowLeft') || keys.has('KeyA')) - (keys.has('ArrowRight') || keys.has('KeyD')); let tilt = (keys.has('ArrowUp') || keys.has('KeyW')) - (keys.has('ArrowDown') || keys.has('KeyS')), pan = turn;
  if (mouse.item) {   // dragging something to the edge of the screen turns your head
    const e = v => Math.sign(v) * THREE.MathUtils.smoothstep(Math.abs(v), 0.72, 1); pan -= e(ptr.x); if (!(ptr.y < 0 && pitch < -0.95) && !(ptr.y > 0 && pitch > 0.1)) tilt += e(ptr.y);
  }
  if (pan || tilt) { yaw += pan * dt * 1.8; pitch += tilt * dt * 1.2; deskCam(); camera.updateMatrixWorld(); caster.setFromCamera(ptr, camera); }
  if (!mouse.item) return;
  const m = mouse.item.mesh, h = mouse.item.def.h, hit = caster.intersectObjects([...G.env.surfaces, ...G.env.hovers], false)[0];
  if (hit && hit.distance < 2.4) { tV.copy(hit.point); tV.y += h / 2 + 0.05; if (hit.face && Math.abs(hit.face.normal.y) < 0.5) tV.addScaledVector(hit.face.normal, 0.05); } else caster.ray.at(1.2, tV);
  G.place.hover?.(mouse.item, tV, caster.ray); m.position.lerp(tV, 1 - Math.exp(-22 * dt)); m.quaternion.slerp(new THREE.Quaternion(), 1 - Math.exp(-12 * dt)); track(mouse, t);
}

// ---------- Teleporting ----------
scene.add(tunnel);
const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 3, 32, 8, true), new THREE.MeshBasicMaterial({ color: 0x6cf5ff, side: THREE.DoubleSide, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); beam.visible = false; scene.add(beam);
let travelling = null, builders = {};
export const setPlaces = b => { builders = b; };
export function travel(name) { if (travelling) return; travelling = { name, t: 0, done: false }; tunnel.material.uniforms.hue.value.set({ cook: 0xffa06a, garage: 0xffc25a, post: 0x8fdcff, clinic: 0x7af0c0, shop: 0xff8ae0 }[name] || 0x8f9dff); sfx2.warp(); }
export function enter(name) {
  for (const h of G.holders) h.item = null; [...items].forEach(removeItem);
  if (G.env) { G.place.exit?.(); G.env.bodies.forEach(b => world.removeBody(b)); dispose(G.env.group); }
  G.env = new Env(); G.place = null; G.place = builders[name](G.env); G.place.name = name; G.env.finish(); scene.add(G.env.group); scene.fog.color.copy(LOOK.fog); scene.fog.density = LOOK.density; hemi.intensity = LOOK.power; hemi.color.copy(LOOK.sky); hemi.groundColor.copy(LOOK.bounce); sun.color.copy(LOOK.sun); quality(); dressHands();
  if (renderer.xr.isPresenting) recenter(); else { yaw = 0; pitch = -0.42; deskCam(); }
}
function updateTravel(dt) {
  if (!travelling) return; const T = travelling; T.t += dt;
  const a = T.t < 1.4 ? THREE.MathUtils.smoothstep(T.t, 0.8, 1.35) : 1 - THREE.MathUtils.smoothstep(T.t, 3.0, 3.7); tunnel.visible = a > 0; tunnel.material.uniforms.a.value = a; tunnel.position.copy(head);
  beam.visible = !T.done; beam.position.set(head.x, 1.4, head.z); beam.rotation.y += dt * 5; beam.scale.y = Math.min(1, T.t * 1.6); beam.material.opacity = Math.min(0.4, T.t * 0.5); if (!T.done && Math.random() < 0.7) puff(tV.set(head.x + Math.sin(T.t * 9) * 0.6, T.t * 1.6, head.z + Math.cos(T.t * 9) * 0.6), [0x6cf5ff, 0xff8ae0], 2, { speed: 0.1, size: 0.02 });
  if (!T.done && T.t > 1.4) { T.done = true; T.t = 1.4; enter(T.name); } else if (T.done && T.t > 3.0 && !T.rang) { T.rang = true; sfx2.land(); } if (T.done && T.t > 3.7) { travelling = null; tunnel.visible = false; }
}

// ---------- Main loop ----------
let last = 0, level = 0, odd = 0; renderer.shadowMap.autoUpdate = false;
function quality() { G.env.group.traverse(o => { if (o.userData.fx) o.visible = level < 1; }); if (level > 1) sun.castShadow = false; }
export function tick(ms) {
  const t = ms / 1000, real = t - last, dt = Math.min(0.05, Math.max(0.001, real)); last = t; clock += dt;
  const xr = renderer.xr.isPresenting; camera.getWorldPosition(head);
  if (xr) {
    if (settle > 0 && (settle -= dt) <= 0) { heightOff = camera.position.y < 1.3 ? 1.5 - camera.position.y : 0; recenter(); }   // sitting down? raise you to counter height
    updateHands(t, dt);
    if (!document.hidden && real < 0.5 && settle <= 0) { frames++; slow += real; if (frames === 200) { if (slow / frames > 1 / 58 && level < 2) { level++; quality(); } frames = slow = 0; } }   // simplify a step if the headset struggles
  } else updateMouse(t, dt);
  for (const b of G.env.buttons) { b.press = Math.max(0, b.press - dt * 5); b.cap.position.y = -b.r * 0.35 * Math.max(b.press, b.hold && b.t > 0 ? b.t / b.hold : 0); }
  world.step(1 / 72, dt, 4); updateItems(dt); G.place.update?.(dt, clock); updateParticles(dt); updateTravel(dt);
  U.uTime.value = clock; if (xr) { const l = renderer.xr.getBaseLayer?.(); U.uPx.value = (l?.framebufferHeight || l?.textureHeight || 1800) / 2; } else U.uPx.value = renderer.domElement.height / 2;
  if ((odd ^= 1) || !xr) renderer.shadowMap.needsUpdate = true;   // shadows refresh every other frame in the headset
  renderer.render(scene, camera);
}
export { MATS };

