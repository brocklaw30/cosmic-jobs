import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { sfx, startAudio, toggleMusic } from './audio.js';
import { INGREDIENTS, makeItemMesh, tintPatty, setCupFill, makeAlien, makeLabel, box, cyl, mat } from './models.js';
import { makeOrder, judge, FILLINGS } from './orders.js';

// ---------- Settings you can tweak ----------
const COOKED_AT = 6;          // seconds on the grill until a patty is cooked
const BURNT_AT = 16;          // seconds until it burns
const CUSTOMERS_PER_SHIFT = 6;
const THROW_POWER = 1.3;
const GRAB_REACH = 0.13;      // metres from your hand
const MAX_LOOSE_ITEMS = 35;

const COUNTER_Y = 0.9;
const PLATE = new THREE.Vector3(0, COUNTER_Y + 0.02, -0.52);
const COASTER = new THREE.Vector3(-0.27, COUNTER_Y + 0.012, -0.5);
const NOZZLE = new THREE.Vector3(-0.66, COUNTER_Y + 0.25, -0.5);
const BELL = new THREE.Vector3(0.3, COUNTER_Y + 0.04, -0.48);
const RADIO = new THREE.Vector3(0.68, COUNTER_Y + 0.09, -0.6);
const GRILL = { x: -0.64, z: 0.15, w: 0.44, d: 0.6 };

// ---------- Scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
renderer.xr.setFoveation(1);
document.body.appendChild(renderer.domElement);
document.body.appendChild(VRButton.createButton(renderer));

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x120b2e);
scene.add(new THREE.HemisphereLight(0xfff4e0, 0x6a5a9a, 2.2));
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(1.5, 4, 2);
scene.add(sun);

const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.03, 200);
const rig = new THREE.Group();
rig.add(camera);
scene.add(rig);
let yaw = 0, pitch = -0.3;
function resetDesktopCamera() {
  camera.position.set(0, 1.62, 0.3);
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
}
resetDesktopCamera();

addEventListener('resize', () => {
  if (renderer.xr.isPresenting) return;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// ---------- Physics ----------
const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.8, 0) });
world.allowSleep = true;
world.defaultContactMaterial.friction = 0.5;
world.defaultContactMaterial.restitution = 0.15;
const surfaces = [];   // meshes the mouse can place things on

function solid(mesh, w, h, d) {
  const b = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)) });
  b.position.copy(mesh.position);
  world.addBody(b);
  surfaces.push(mesh);
  return b;
}
function solidBox(w, h, d, color, x, y, z) {
  const m = box(w, h, d, color);
  m.position.set(x, y, z);
  scene.add(m);
  solid(m, w, h, d);
  return m;
}

// ---------- The truck ----------
solidBox(3, 0.1, 3.2, 0x3d3566, 0, -0.05, 0.4);
for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) {
  const t = box(0.4, 0.004, 0.4, 0x544a85);
  t.position.set(-1 + i * 0.4, 0.002, -0.4 + j * 0.4);
  scene.add(t);
}
const TEAL = 0x2fb5a8, TOP = 0xf3e9d8;
function counter(w, d, x, z) {
  const base = box(w - 0.04, COUNTER_Y - 0.05, d - 0.04, TEAL);
  base.position.set(x, (COUNTER_Y - 0.05) / 2, z);
  scene.add(base);
  solidBox(w, 0.05, d, TOP, x, COUNTER_Y - 0.025, z);
}
counter(1.9, 0.5, 0, -0.6);
counter(0.55, 1.2, -0.675, 0.25);
counter(0.55, 1.2, 0.675, 0.25);
// walls and serving window
const WALL = 0xff8a5c;
solidBox(0.08, 2.6, 2.6, WALL, -1.0, 1.3, 0.45);
solidBox(0.08, 2.6, 2.6, WALL, 1.0, 1.3, 0.45);
solidBox(2.08, 2.6, 0.08, WALL, 0, 1.3, 1.75);
solidBox(2.08, COUNTER_Y - 0.02, 0.06, WALL, 0, (COUNTER_Y - 0.02) / 2, -0.88);
solidBox(2.08, 0.45, 0.08, WALL, 0, 2.38, -0.88);
solidBox(0.12, 2.6, 0.08, WALL, -0.98, 1.3, -0.88);
solidBox(0.12, 2.6, 0.08, WALL, 0.98, 1.3, -0.88);
const roof = box(2.08, 0.06, 2.7, 0xffd166); roof.position.set(0, 2.63, 0.42); scene.add(roof);
for (let i = 0; i < 10; i++) {   // striped awning
  const s = box(0.208, 0.02, 0.6, i % 2 ? 0xffffff : 0xe63975);
  s.position.set(-0.936 + i * 0.208, 2.3, -1.15); s.rotation.x = -0.35; scene.add(s);
}

// ---------- Space outside ----------
{
  const pts = [];
  for (let i = 0; i < 900; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(70 + Math.random() * 30);
    pts.push(v.x, v.y, v.z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.35 })));
  const planet = new THREE.Mesh(new THREE.SphereGeometry(9, 32, 20), mat(0xb57bff));
  planet.position.set(-16, 9, -45); scene.add(planet);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(14, 0.9, 6, 60), mat(0xffd6f0));
  ring.scale.z = 0.12; ring.rotation.set(1.25, 0.3, 0); ring.position.copy(planet.position); scene.add(ring);
  const ground = cyl(14, 14, 0.4, 0x4b3f8f, 40); ground.position.set(0, -0.4, -6); scene.add(ground);
  for (let i = 0; i < 14; i++) {
    const c = cyl(0.4 + Math.random() * 0.7, 0.6 + Math.random(), 0.15, 0x5f52ad, 18);
    c.position.set((Math.random() - 0.5) * 18, -0.17, -4.5 - Math.random() * 10); scene.add(c);
  }
}

{ // invisible ground so thrown food lands outside instead of falling forever
  const b = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(14, 0.5, 14)) });
  b.position.set(0, -0.7, -15); world.addBody(b);
}

// ---------- Kitchen gear ----------
const grillMesh = solidBox(GRILL.w, 0.03, GRILL.d, 0x2b2b33, GRILL.x, COUNTER_Y + 0.015, GRILL.z);
for (let i = 0; i < 7; i++) {
  const bar = box(GRILL.w - 0.04, 0.006, 0.014, 0xff5a36, true);
  bar.position.set(GRILL.x, COUNTER_Y + 0.031, GRILL.z - 0.24 + i * 0.08); scene.add(bar);
}
const plateMesh = cyl(0.13, 0.09, 0.02, 0xffffff, 28);
plateMesh.position.set(PLATE.x, COUNTER_Y + 0.01, PLATE.z); scene.add(plateMesh); surfaces.push(plateMesh);
const coaster = cyl(0.06, 0.06, 0.012, 0x6a4c93, 24);
coaster.position.set(COASTER.x, COUNTER_Y + 0.006, COASTER.z); scene.add(coaster); surfaces.push(coaster);

// drink machine
solidBox(0.26, 0.42, 0.2, 0x5b6cff, NOZZLE.x, COUNTER_Y + 0.21, NOZZLE.z - 0.2);
{
  const arm = box(0.12, 0.07, 0.16, 0x3f4bd1); arm.position.set(NOZZLE.x, NOZZLE.y + 0.06, NOZZLE.z - 0.04); scene.add(arm);
  const n = cyl(0.014, 0.014, 0.04, 0xdddddd, 10); n.position.copy(NOZZLE); scene.add(n);
  const l = makeLabel('FIZZ', 0.2, 0.08, '#ffffff', '#3f4bd1'); l.position.set(NOZZLE.x, COUNTER_Y + 0.38, NOZZLE.z - 0.098); scene.add(l);
}
const stream = cyl(0.007, 0.007, 1, 0x7dffb0, 8, true); stream.visible = false; scene.add(stream);

// bell
const bell = new THREE.Group();
{
  const base = cyl(0.055, 0.06, 0.02, 0x333344, 20); base.position.y = -0.03; bell.add(base);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xffd23f)); dome.position.y = -0.02; bell.add(dome);
  const knob = cyl(0.01, 0.01, 0.025, 0xeeeeee, 10); knob.position.y = 0.038; bell.add(knob);
  bell.position.copy(BELL); scene.add(bell);
  const l = makeLabel('SERVE', 0.14, 0.05, '#222', '#ffd23f'); l.rotation.x = -Math.PI / 2; l.position.set(BELL.x, COUNTER_Y + 0.003, BELL.z + 0.1); scene.add(l);
}
// radio
const radio = new THREE.Group();
{
  radio.add(box(0.24, 0.15, 0.1, 0xe63975));
  for (const x of [-0.065, 0.065]) { const s = cyl(0.04, 0.04, 0.01, 0x222233, 18); s.rotation.x = Math.PI / 2; s.position.set(x, 0, 0.052); radio.add(s); }
  const ant = cyl(0.004, 0.004, 0.2, 0xdddddd, 6); ant.position.set(0.1, 0.16, 0); ant.rotation.z = -0.3; radio.add(ant);
  radio.position.copy(RADIO); radio.rotation.y = -0.35; scene.add(radio);
}

// ingredient bins: reach in and grab, they never run out
const bins = [];
const BIN_TYPES = ['bunBottom', 'bunTop', 'patty', 'cheese', 'lettuce', 'tomato', 'onion', 'slug'];
BIN_TYPES.forEach((type, i) => {
  const x = i % 2 ? 0.8 : 0.55, z = -0.2 + Math.floor(i / 2) * 0.27;
  const g = new THREE.Group(); g.position.set(x, COUNTER_Y, z);
  const base = box(0.22, 0.02, 0.22, 0x7a6ff0); base.position.y = 0.01; g.add(base);
  for (const [w, d, px, pz] of [[0.22, 0.012, 0, 0.104], [0.22, 0.012, 0, -0.104], [0.012, 0.22, 0.104, 0], [0.012, 0.22, -0.104, 0]]) {
    const s = box(w, 0.06, d, 0x7a6ff0); s.position.set(px, 0.03, pz); g.add(s);
  }
  for (let k = 0; k < 2; k++) { const m = makeItemMesh(type); m.position.set(0, 0.035 + k * INGREDIENTS[type].h, 0); m.rotation.y = k; g.add(m); }
  const label = makeLabel(type === 'patty' ? 'Raw patty' : INGREDIENTS[type].name, 0.2, 0.045, '#fff', '#4a3fc0');
  label.rotation.set(0, -Math.PI / 2, 0); label.position.set(-0.112, 0.03, 0); g.add(label);
  scene.add(g);
  addBin(type, g, new THREE.Vector3(x, COUNTER_Y + 0.05, z), 0.22, 0.06, 0.22);
});
{
  const g = new THREE.Group(); g.position.set(-0.4, COUNTER_Y, -0.72);
  for (let k = 0; k < 3; k++) { const c = makeItemMesh('cup'); c.position.y = 0.06 + k * 0.025; g.add(c); }
  scene.add(g);
  addBin('cup', g, new THREE.Vector3(-0.4, COUNTER_Y + 0.08, -0.72), 0.08, 0.16, 0.08);
}
function addBin(type, group, pos, w, h, d) {
  const b = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)) });
  b.position.set(pos.x, COUNTER_Y + h / 2, pos.z); world.addBody(b);
  const bin = { type, group, pos };
  group.traverse(o => { o.userData.bin = bin; });
  bins.push(bin);
}

// ---------- Items ----------
const items = [];
function spawn(type, pos) {
  const def = INGREDIENTS[type];
  const mesh = makeItemMesh(type);
  mesh.position.copy(pos); scene.add(mesh);
  const body = new CANNON.Body({
    mass: 0.2, shape: new CANNON.Box(new CANNON.Vec3(def.r * 0.85, def.h / 2, def.r * 0.85)),
    linearDamping: 0.05, angularDamping: 0.4, allowSleep: true, sleepSpeedLimit: 0.12, sleepTimeLimit: 0.6,
  });
  body.position.copy(pos); world.addBody(body);
  const item = { type, mesh, body, state: 'loose', cook: 0, fill: 0, floorTime: 0, stage: 'raw' };
  body.item = item;
  mesh.traverse(o => { o.userData.item = item; });
  items.push(item);
  const loose = items.filter(i => i.state === 'loose');
  if (loose.length > MAX_LOOSE_ITEMS) removeItem(loose[0]);
  return item;
}
function removeItem(item) {
  scene.remove(item.mesh);
  item.mesh.traverse(o => { if (o.isMesh && o.material.userData.own) o.material.dispose(); });
  if (item.body.world) world.removeBody(item.body);
  const i = items.indexOf(item); if (i >= 0) items.splice(i, 1);
  item.state = 'gone';
}

// plate stack + drink spot
const stack = [];
let drink = null;
const stackTop = () => stack.reduce((y, i) => y + INGREDIENTS[i.type].h, PLATE.y);
function layoutStack() {
  let y = PLATE.y;
  for (const it of stack) {
    const h = INGREDIENTS[it.type].h;
    it.mesh.position.set(PLATE.x, y + h / 2, PLATE.z);
    it.mesh.quaternion.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, it.spin || 0);
    y += h;
  }
}
function trySnap(item) {
  const p = item.mesh.position;
  if (item.type === 'cup') {
    if (drink || Math.hypot(p.x - COASTER.x, p.z - COASTER.z) > 0.09 || p.y > COUNTER_Y + 0.3 || p.y < COUNTER_Y) return false;
    dock(item); drink = item;
    item.mesh.position.set(COASTER.x, COASTER.y + INGREDIENTS.cup.h / 2, COASTER.z); item.mesh.quaternion.identity();
  } else {
    const top = stackTop();
    if (stack.length >= 12 || Math.hypot(p.x - PLATE.x, p.z - PLATE.z) > 0.12 || p.y < PLATE.y - 0.04 || p.y > top + 0.22) return false;
    dock(item); item.spin = Math.random() * 6; stack.push(item); layoutStack();
  }
  sfx.plop();
  return true;
}
function dock(item) { item.state = 'docked'; if (item.body.world) world.removeBody(item.body); }
function grabbable(item) { return item.state === 'loose' || item === drink || (item.state === 'docked' && item === stack[stack.length - 1]); }

// ---------- Grabbing (shared by VR hands and the mouse) ----------
function take(holder, item) {
  if (item === drink) drink = null;
  const s = stack.indexOf(item); if (s >= 0) stack.splice(s, 1);
  for (const h of holders) if (h.item === item) h.item = null;
  if (item.body.world) world.removeBody(item.body);
  item.state = 'held'; item.floorTime = 0; holder.item = item; holder.history = [];
  sfx.grab();
}
function release(holder) {
  const item = holder.item; if (!item) return;
  holder.item = null;
  if (trySnap(item)) return;
  item.state = 'loose';
  const b = item.body;
  b.position.copy(item.mesh.position); b.quaternion.copy(item.mesh.quaternion);
  b.previousPosition.copy(b.position); b.interpolatedPosition.copy(b.position);
  const h = holder.history, v = new THREE.Vector3();
  if (h.length > 1) {
    const a = h[0], z = h[h.length - 1];
    if (z.t - a.t > 0.01) v.copy(z.p).sub(a.p).divideScalar(z.t - a.t).multiplyScalar(THROW_POWER).clampLength(0, 9);
  }
  b.velocity.copy(v);
  b.angularVelocity.set((Math.random() - 0.5) * v.length() * 2, 0, (Math.random() - 0.5) * v.length() * 2);
  world.addBody(b); b.wakeUp();
}
function track(holder, t) {
  holder.history.push({ t, p: holder.item.mesh.position.clone() });
  while (holder.history.length > 2 && t - holder.history[0].t > 0.1) holder.history.shift();
}

// ---------- VR hands ----------
const holders = [];
const hands = [0, 1].map(i => {
  const grip = renderer.xr.getControllerGrip(i), ray = renderer.xr.getController(i);
  rig.add(grip, ray);
  const glove = new THREE.Group();
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 12), mat(0xffffff)); palm.scale.set(0.8, 0.7, 1.1); glove.add(palm);
  const cuff = cyl(0.032, 0.036, 0.04, 0xe63975, 16); cuff.rotation.x = Math.PI / 2; cuff.position.z = 0.055; glove.add(cuff);
  const fingers = [];
  for (let f = 0; f < 3; f++) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.035, 3, 8), mat(0xffffff)); m.rotation.x = Math.PI / 2; m.position.set(-0.022 + f * 0.022, 0.004, -0.055); glove.add(m); fingers.push(m); }
  grip.add(glove);
  const hand = { grip, glove, fingers, item: null, history: [], offset: new THREE.Matrix4(), pos: new THREE.Vector3(), last: new THREE.Vector3(), source: null, pressed: 0, turned: false, inBell: false, inRadio: false };
  ray.addEventListener('connected', e => { hand.source = e.data; });
  ray.addEventListener('disconnected', () => { release(hand); hand.source = null; });
  // either the trigger or the grip button grabs
  for (const n of ['select', 'squeeze']) {
    ray.addEventListener(n + 'start', () => { if (hand.pressed++ === 0) handGrab(hand); });
    ray.addEventListener(n + 'end', () => { hand.pressed = Math.max(0, hand.pressed - 1); if (!hand.pressed) release(hand); });
  }
  holders.push(hand);
  return hand;
});
function buzz(hand, strength = 0.4, ms = 40) { hand.source?.gamepad?.hapticActuators?.[0]?.pulse?.(strength, ms); }
function handGrab(hand) {
  startAudio();
  if (hand.item) return;
  hand.grip.getWorldPosition(hand.pos);
  let best = null, bd = GRAB_REACH;
  for (const it of items) if (grabbable(it) || it.state === 'held') {
    const d = it.mesh.position.distanceTo(hand.pos); if (d < bd) { bd = d; best = it; }
  }
  if (!best) {
    let bin = null; bd = 0.16;
    for (const b of bins) { const d = b.pos.distanceTo(hand.pos); if (d < bd) { bd = d; bin = b; } }
    if (bin) best = spawn(bin.type, hand.pos.clone());
  }
  if (!best) return;
  take(hand, best);
  hand.offset.copy(hand.grip.matrixWorld).invert().multiply(best.mesh.matrixWorld.compose(best.mesh.position, best.mesh.quaternion, best.mesh.scale));
  buzz(hand);
}
const tmpM = new THREE.Matrix4(), tmpS = new THREE.Vector3(), tmpV = new THREE.Vector3();
function updateHands(t) {
  for (const h of hands) {
    if (!h.source) { h.glove.visible = false; continue; }
    h.glove.visible = true;
    h.grip.updateWorldMatrix(true, false);
    h.grip.getWorldPosition(h.pos);
    for (const f of h.fingers) f.rotation.x = Math.PI / 2 + (h.pressed ? -1.1 : 0);
    if (h.item) {
      tmpM.multiplyMatrices(h.grip.matrixWorld, h.offset).decompose(h.item.mesh.position, h.item.mesh.quaternion, tmpS);
      track(h, t);
    }
    const nearBell = h.pos.distanceTo(BELL) < 0.1;
    if (nearBell && !h.inBell) { ringBell(); buzz(h, 0.8, 60); }
    h.inBell = nearBell;
    const nearRadio = h.pos.distanceTo(RADIO) < 0.15;
    if (nearRadio && !h.inRadio && !h.item) { startAudio(); toggleMusic(); buzz(h); }
    h.inRadio = nearRadio;
    // right stick: snap turn. left stick up/down: adjust height (handy when sitting)
    const ax = h.source.gamepad?.axes || [], sx = ax[2] || 0, sy = ax[3] || 0;
    if (h.source.handedness === 'left') {
      if (Math.abs(sy) > 0.5) rig.position.y = THREE.MathUtils.clamp(rig.position.y - sy * 0.006, -0.5, 0.8);
    } else if (Math.abs(sx) > 0.7) {
      if (!h.turned) { h.turned = true; snapTurn(sx > 0 ? -Math.PI / 6 : Math.PI / 6); }
    } else if (Math.abs(sx) < 0.3) h.turned = false;
  }
}
function snapTurn(a) {   // turn around your head, not the room centre
  camera.getWorldPosition(tmpV); tmpV.y = 0;
  const off = rig.position.clone().sub(tmpV); const y = rig.position.y; off.y = 0;
  off.applyAxisAngle(THREE.Object3D.DEFAULT_UP, a);
  rig.position.set(tmpV.x + off.x, y, tmpV.z + off.z);
  rig.rotation.y += a;
}
renderer.xr.addEventListener('sessionstart', () => { release(mouse); rig.position.set(0, 0, 0.05); rig.rotation.y = 0; startAudio(); document.body.classList.add('playing'); });
renderer.xr.addEventListener('sessionend', () => { hands.forEach(h => { release(h); h.pressed = 0; }); rig.position.set(0, 0, 0); rig.rotation.y = 0; resetDesktopCamera(); });

// ---------- Mouse / touch: drag food to move it, drag empty space to look ----------
const mouse = { item: null, history: [], look: null };
holders.push(mouse);
const caster = new THREE.Raycaster(), ptr = new THREE.Vector2();
const canvas = renderer.domElement;
canvas.style.touchAction = 'none';
function aim(e) { ptr.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); caster.setFromCamera(ptr, camera); }
function pick() {
  const targets = [...items.filter(grabbable).map(i => i.mesh), ...bins.map(b => b.group), bell, radio, ...surfaces];
  return caster.intersectObjects(targets, true)[0];
}
const under = (o, g) => { for (; o; o = o.parent) if (o === g) return true; return false; };
canvas.addEventListener('pointerdown', e => {
  if (renderer.xr.isPresenting) return;
  startAudio(); document.body.classList.add('playing');
  canvas.setPointerCapture(e.pointerId); aim(e);
  const hit = pick(), o = hit?.object;
  if (o?.userData.item) take(mouse, o.userData.item);
  else if (o?.userData.bin) take(mouse, spawn(o.userData.bin.type, hit.point.clone()));
  else if (o && under(o, bell)) ringBell();
  else if (o && under(o, radio)) toggleMusic();
  else mouse.look = { x: e.clientX, y: e.clientY };
});
canvas.addEventListener('pointermove', e => {
  if (renderer.xr.isPresenting) return;
  aim(e);
  if (mouse.look) {
    yaw += (e.clientX - mouse.look.x) * 0.004; pitch = THREE.MathUtils.clamp(pitch + (e.clientY - mouse.look.y) * 0.004, -1.4, 1.2);
    mouse.look = { x: e.clientX, y: e.clientY }; resetDesktopCamera();
  } else if (!mouse.item) canvas.style.cursor = (h => h && (h.userData.item || h.userData.bin || under(h, bell) || under(h, radio)))(pick()?.object) ? 'grab' : 'default';
});
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { mouse.look = null; release(mouse); });
const keys = new Set();
addEventListener('keydown', e => { keys.add(e.code); if (e.code === 'Space') { e.preventDefault(); startAudio(); if (!e.repeat) ringBell(); } });
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
function updateMouse(t, dt) {
  const turn = (keys.has('ArrowLeft') || keys.has('KeyA')) - (keys.has('ArrowRight') || keys.has('KeyD'));
  if (turn) { yaw += turn * dt * 1.8; resetDesktopCamera(); camera.updateMatrixWorld(); caster.setFromCamera(ptr, camera); }
  if (!mouse.item) return;
  const m = mouse.item.mesh, hit = caster.intersectObjects(surfaces, false)[0];
  const goal = tmpV;
  if (hit && hit.distance < 2.2) goal.copy(hit.point).add(new THREE.Vector3(0, INGREDIENTS[mouse.item.type].h / 2 + 0.05, 0));
  else caster.ray.at(1.2, goal);
  if (Math.hypot(goal.x - PLATE.x, goal.z - PLATE.z) < 0.13) goal.y = Math.max(goal.y, stackTop() + 0.05);
  m.position.lerp(goal, 1 - Math.exp(-22 * dt));
  m.quaternion.slerp(new THREE.Quaternion(), 1 - Math.exp(-12 * dt));
  track(mouse, t);
}

// ---------- Cooking, drinks, clean-up ----------
const puffs = Array.from({ length: 16 }, () => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }));
  m.visible = false; scene.add(m); return { m, life: 0 };
});
function puff(pos, color) {
  const p = puffs.find(q => q.life <= 0); if (!p) return;
  p.life = 1; p.m.visible = true; p.m.material.color.set(color); p.m.position.copy(pos); p.m.position.x += (Math.random() - 0.5) * 0.06;
}
function updateItems(dt) {
  let sizzling = false, pouring = false;
  for (const it of [...items]) {
    if (it.state === 'loose') {
      const v = it.body.velocity.length();
      it.mesh.position.copy(it.body.interpolatedPosition); it.mesh.quaternion.copy(it.body.interpolatedQuaternion);
      if (v < 2.5 && trySnap(it)) continue;
      if (it.mesh.position.y < 0.3) it.floorTime += dt;
      if (it.floorTime > 6 || it.mesh.position.y < -3) { puff(it.mesh.position, 0xffffff); removeItem(it); continue; }
    }
    const p = it.mesh.position;
    if (it.type === 'patty' && it.state !== 'docked' && Math.abs(p.x - GRILL.x) < GRILL.w / 2 && Math.abs(p.z - GRILL.z) < GRILL.d / 2 && p.y > COUNTER_Y && p.y < COUNTER_Y + 0.08) {
      it.cook += dt; sizzling = true;
      tintPatty(it.mesh, it.cook, COOKED_AT, BURNT_AT);
      const stage = it.cook > BURNT_AT ? 'burnt' : it.cook > COOKED_AT ? 'cooked' : 'raw';
      if (stage !== it.stage) { it.stage = stage; stage === 'cooked' ? sfx.ding() : sfx.sad(); }
      if (Math.random() < dt * (stage === 'burnt' ? 6 : 2)) puff(p, stage === 'burnt' ? 0x333333 : 0xffffff);
    }
    if (it.type === 'cup' && it.state !== 'docked' && it.fill < 1 && Math.hypot(p.x - NOZZLE.x, p.z - NOZZLE.z) < 0.1 && p.y < NOZZLE.y && p.y > COUNTER_Y - 0.05) {
      it.fill = Math.min(1, it.fill + dt / 2); setCupFill(it.mesh, it.fill); pouring = true;
      const len = NOZZLE.y - p.y; stream.scale.y = len; stream.position.set(NOZZLE.x, NOZZLE.y - len / 2, NOZZLE.z);
      if (it.fill >= 1) sfx.ding();
    }
  }
  stream.visible = pouring;
  sfx.sizzle(sizzling); sfx.pour(pouring);
  for (const p of puffs) if (p.life > 0) {
    p.life -= dt * 0.8; p.m.position.y += dt * 0.25; p.m.scale.setScalar(1.8 - p.life); p.m.material.opacity = Math.max(0, p.life * 0.6);
    if (p.life <= 0) p.m.visible = false;
  }
}

// ---------- Customers and orders ----------
const bubbleCanvas = Object.assign(document.createElement('canvas'), { width: 512, height: 512 });
const bubbleTex = new THREE.CanvasTexture(bubbleCanvas); bubbleTex.colorSpace = THREE.SRGBColorSpace;
const bubble = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshBasicMaterial({ map: bubbleTex, transparent: true }));
bubble.position.set(0.56, 1.56, -1.2); bubble.rotation.y = -0.3; scene.add(bubble);
const boardCanvas = Object.assign(document.createElement('canvas'), { width: 1024, height: 160 });
const boardTex = new THREE.CanvasTexture(boardCanvas); boardTex.colorSpace = THREE.SRGBColorSpace;
const board = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.25), new THREE.MeshBasicMaterial({ map: boardTex }));
board.position.set(0, 2.33, -0.835); scene.add(board);

const game = { phase: 'arriving', shift: 1, served: 0, tips: 0, order: null, alien: null, timer: 0, hitCool: 0 };
const customerBody = new CANNON.Body({ mass: 0, shape: new CANNON.Sphere(0.3) });
customerBody.position.set(0, 1.25, 50); world.addBody(customerBody);
customerBody.addEventListener('collide', e => {
  if (!e.body.item || game.hitCool > 0 || Math.abs(e.contact.getImpactVelocityAlongNormal()) < 1) return;
  game.hitCool = 1; game.alien.userData.squash = 1; sfx.boing();
  if (game.phase === 'waiting') { say(['Hey! I ordered that on a PLATE.', 'Right in the eyeball!', 'Is this the free sample?', 'Rude. Delicious, but rude.'][Math.random() * 4 | 0]); game.talk = 1.8; }
});
function drawBoard() {
  const c = boardCanvas.getContext('2d');
  c.fillStyle = '#241b4d'; c.fillRect(0, 0, 1024, 160);
  c.fillStyle = '#ffd23f'; c.font = 'bold 60px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(game.phase === 'over' ? `SHIFT DONE!  $${game.tips} tips. Ring bell to restart` : `SHIFT ${game.shift}    ${game.served}/${CUSTOMERS_PER_SHIFT} SERVED    TIPS $${game.tips}`, 512, 84, 980);
  boardTex.needsUpdate = true;
}
function bubbleBase() {
  const c = bubbleCanvas.getContext('2d'); c.clearRect(0, 0, 512, 512);
  c.fillStyle = '#fff'; c.beginPath(); c.roundRect(24, 10, 478, 490, 40); c.fill();
  c.beginPath(); c.moveTo(40, 300); c.lineTo(0, 350); c.lineTo(40, 370); c.fill();
  c.fillStyle = '#241b4d'; c.textAlign = 'center'; c.textBaseline = 'middle';
  bubble.visible = true; bubbleTex.needsUpdate = true; return c;
}
function say(text) {
  const c = bubbleBase(); c.font = 'bold 50px sans-serif';
  const lines = ['']; for (const w of text.split(' ')) { const t = lines.at(-1) + w + ' '; if (c.measureText(t).width > 430) lines.push(w + ' '); else lines[lines.length - 1] = t; }
  lines.forEach((l, i) => c.fillText(l.trim(), 262, 255 + (i - (lines.length - 1) / 2) * 60));
}
function showOrder() {
  const c = bubbleBase(), o = game.order, rows = [...o.layers].reverse();
  const h = Math.min(62, 400 / (rows.length + (o.drink ? 1 : 0)));
  let y = 40 + h / 2; c.font = `bold ${Math.min(38, h * 0.62)}px sans-serif`;
  for (const t of rows) {
    const d = INGREDIENTS[t]; c.fillStyle = d.css; c.beginPath();
    c.roundRect(50, y - h * 0.4, 170, h * 0.8, t === 'bunTop' ? [30, 30, 6, 6] : 10); c.fill();
    c.fillStyle = '#241b4d'; c.textAlign = 'left'; c.fillText(d.name, 238, y, 250); y += h;
  }
  if (o.drink) { c.fillStyle = '#7dffb0'; c.fillRect(110, y - h * 0.32, 50, h * 0.7); c.fillStyle = '#241b4d'; c.fillText('+ Fizz drink', 238, y, 250); y += h; }
  c.textAlign = 'center'; c.font = '26px sans-serif'; c.fillText('Stack from the bottom up', 262, 470);
}
function newCustomer() {
  if (game.alien) scene.remove(game.alien);
  game.alien = makeAlien(); game.alien.position.set(3.2, 0, -1.55); scene.add(game.alien);
  game.order = makeOrder(game.shift, game.served); game.phase = 'arriving'; game.talk = 0; bubble.visible = false; drawBoard();
}
function clearPlate() { [...stack].forEach(removeItem); stack.length = 0; if (drink) { removeItem(drink); drink = null; } }
function ringBell() {
  startAudio(); sfx.bell(); bell.scale.y = 0.75;
  if (game.phase === 'over') { game.shift++; game.served = 0; game.tips = 0; newCustomer(); return; }
  if (game.phase !== 'waiting') return;
  if (!stack.length && !drink) { say('Um... the plate is empty.'); game.talk = 2; return; }
  const r = judge(game.order, stack.map(i => ({ type: i.type, stage: i.stage })), drink ? drink.fill : null);
  game.tips += r.tip; game.served++; game.phase = 'reacting'; game.timer = 3; game.happy = r.stars >= 4;
  say('\u2605'.repeat(r.stars) + '\u2606'.repeat(5 - r.stars) + ' ' + r.comment);
  r.stars >= 4 ? sfx.happy() : sfx.sad();
  clearPlate(); drawBoard();
}
function updateCustomer(dt, t) {
  const a = game.alien; game.hitCool -= dt;
  if (game.phase === 'arriving') {
    a.position.x = Math.max(0, a.position.x - dt * 1.8);
    if (a.position.x === 0) { game.phase = 'waiting'; customerBody.position.set(0, 1.25, -1.55); sfx.hello(); showOrder(); }
  } else if (game.phase === 'waiting') {
    if (game.talk > 0 && (game.talk -= dt) <= 0) showOrder();
  } else if (game.phase === 'reacting') {
    if ((game.timer -= dt) <= 0) { game.phase = 'leaving'; bubble.visible = false; customerBody.position.set(0, 1.25, 50); }
  } else if (game.phase === 'leaving') {
    a.position.x -= dt * 2.2;
    if (a.position.x < -3.6) {
      if (game.served >= CUSTOMERS_PER_SHIFT) { game.phase = 'over'; a.visible = false; drawBoard(); sfx.happy(); } else newCustomer();
    }
  }
  const moving = game.phase === 'arriving' || game.phase === 'leaving', joy = game.phase === 'reacting' && game.happy;
  a.position.y = Math.abs(Math.sin(t * (joy ? 9 : 7))) * (joy ? 0.14 : moving ? 0.07 : 0);
  const u = a.userData; u.squash = Math.max(0, (u.squash || 0) - dt * 2);
  const s = 1 + Math.sin(t * 2.5) * 0.015 - Math.sin(u.squash * Math.PI * 3) * u.squash * 0.25;
  a.scale.set(2 - s, s, 2 - s);
  for (const e of u.eyes) e.scale.y = t % 3.7 < 0.12 ? 0.1 : 1;
  bell.scale.y += (1 - bell.scale.y) * Math.min(1, dt * 12);
}

// ---------- Main loop ----------
let last = 0;
function tick(ms) {
  const t = ms / 1000, dt = Math.min(0.05, Math.max(0.001, t - last)); last = t;
  if (renderer.xr.isPresenting) updateHands(t); else { for (const h of hands) h.glove.visible = false; updateMouse(t, dt); }
  world.step(1 / 72, dt, 4);
  updateItems(dt); updateCustomer(dt, t);
  renderer.render(scene, camera);
}
newCustomer();
renderer.setAnimationLoop(tick);

// handy for poking at the game from the browser console
window.cosmicGrub = { tick, game, items, stack, spawn, ringBell, hands, camera, renderer, rig, INGREDIENTS, FILLINGS, get drink() { return drink; } };
