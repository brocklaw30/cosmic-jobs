// Planet Grubulon: cosmic diner chef. Grill, fridge, and one counter spot that swaps between machines.
import * as THREE from 'three';
import { makeJob, one, items, Y } from './job.js';
import { Kit, Screen, font } from '../kit.js';
import { ITEMS, tintPatty, setFill } from '../items.js';
import { dock, flyTo, puff, buzzItem, spawn, removeItem } from '../core.js';
import { sfx, sfx2 } from '../audio.js';

const COOKED_AT = 6, BURNT_AT = 16, FIRE_AT = 24;   // seconds on the grill
const FILLINGS = ['cheese', 'lettuce', 'tomato', 'onion', 'slug'], BLENDABLE = ['starfruit', 'glowberry', 'milk', 'tomato', 'slug'];
const PLATE = new THREE.Vector3(0, Y + 0.022, -0.5), COASTER = new THREE.Vector3(-0.25, Y + 0.014, -0.48), NOZZLE = new THREE.Vector3(-0.62, Y + 0.25, -0.5), GRILL = { x: -0.7, z: -0.08, w: 0.42, d: 0.42 };
const M = new THREE.Vector3(-0.74, Y, 0.49), TAP = new THREE.Vector3(-0.72, Y + 0.41, 0.49);   // machine station, and its tap
const rnd = n => Math.random() * n | 0, pickN = (a, n) => Array.from({ length: n }, () => one(a));
const bun = (...f) => ['bunBottom', ...f, 'bunTop'];
// What each regular likes. k = how fancy (grows with your rank and the time of day)
const TASTE = {
  zib: k => ({ layers: bun('patty', ...pickN(FILLINGS, Math.min(4, k + 1))), drink: { mix: ['starfruit', 'glowberry'] } }),
  morb: k => ({ layers: bun('patty', ...pickN(['onion', 'cheese', 'tomato'], k)), patty: 'burnt', drink: k > 1 ? { k: 'water' } : null }),
  gort: k => ({ layers: bun('patty', 'cheese', 'patty', ...pickN(FILLINGS, k - 1)), drink: k > 1 ? { k: 'fizz' } : null }),
  plip: k => ({ layers: k > 2 ? ['soupHot'] : ['toast'], drink: { k: 'water' } }),
  vex: k => ({ layers: Math.random() < 0.5 ? ['toast', 'cheese'] : bun('patty', one(FILLINGS)), drink: { k: 'fizz' } }),
  dod: k => ({ layers: k > 1 ? ['toast', 'eggNuked'] : ['eggNuked'], drink: { mix: ['milk', one(['starfruit', 'glowberry'])] } }),
  bleep: k => ({ layers: bun('patty', ...pickN(FILLINGS, k + 1)), drink: k > 1 ? { k: 'fizz' } : null }),
  oola: k => ({ layers: k > 1 ? bun('patty', 'lettuce', ...pickN(FILLINGS, k - 1)) : [], drink: { mix: ['starfruit', one(['glowberry', 'milk']), ...(k > 2 ? ['slug'] : [])] } }),
  krog: k => ({ layers: ['patty', 'patty', ...(k > 1 ? ['patty'] : []), ...(k > 2 ? ['slug'] : [])], drink: null }),
  tik: k => ({ layers: k > 1 ? ['soupHot', 'eggNuked'].slice(0, k > 2 ? 2 : 1) : ['eggNuked'], drink: { mix: ['slug', 'glowberry'] } }),
};
const same = (a, b) => [...a].sort().join() === [...b].sort().join();

export default env => {
  const stack = [], mc = { cur: 0, busy: 0, in: [], out: null }; let drink = null, stream, water, groups = [], blade, glowBox, blendBtn, door, fridge = [], open = false, screen, api, swing = 0;
  const top = () => stack.reduce((y, i) => y + i.def.h, PLATE.y), NAMES = ['NUKE-O-WAVE', 'BLENDATRON', 'TOASTINATOR', 'SPACE SINK'];
  const emptyMachine = () => { [...mc.in, mc.out].filter(Boolean).forEach(i => { puff(i.mesh.position, 0xffffff, 5); removeItem(i); }); mc.in = []; mc.out = null; mc.busy = 0; };
  const status = t => screen.draw((c, w, h) => { c.fillStyle = '#1b1440'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#9dff3a'; c.font = font(58); c.fillText(NAMES[mc.cur], w / 2, 52, w - 30); c.fillStyle = '#fff'; c.font = font(36, 700); c.fillText(t, w / 2, 120, w - 30); });
  const HELP = ['Drop in an egg or goop. Or anything!', 'Drop in 2 or 3 things, press BLEND', 'Drop in bread', 'Hold a cup under the tap'];
  function swap(i) { if (i === mc.cur) return; emptyMachine(); mc.cur = i; sfx2.swap(); puff(new THREE.Vector3(M.x, Y + 0.1, M.z), 0x6cf5ff, 16, { speed: 0.6 }); status(HELP[i]); blendBtn.on = blendBtn.g.visible = i === 1; }
  function place(it, y) { dock(it); it.mesh.position.set(M.x, Y + y + it.def.h / 2, M.z); it.mesh.rotation.set(0, Math.PI / 2, 0); }
  function accept(it) {
    const p = it.mesh.position; if (Math.abs(p.x - M.x) > 0.23 || Math.abs(p.z - M.z) > 0.2 || p.y < Y || p.y > Y + 0.46 || mc.busy > 0 || mc.out) return false;
    if (mc.cur === 0 && it.type !== 'foam' && it.type !== 'cup' && it.type !== 'smoothie') { mc.in = [it]; place(it, 0.035); mc.busy = 2.6; status('NUKING! Do not lick the glass'); return true; }
    if (mc.cur === 1 && BLENDABLE.includes(it.type) && mc.in.length < 3) { mc.in.push(it); place(it, 0.13 + (mc.in.length - 1) * 0.055); status(`${mc.in.length} in the jar. Press BLEND!`); return true; }
    if (mc.cur === 2 && it.type === 'bread') { mc.in = [it]; place(it, 0.15); it.mesh.rotation.set(Math.PI / 2, 0, Math.PI / 2, 'YXZ'); mc.busy = 2.4; status('Toasting...'); return true; }
    return false;
  }
  function finish() {
    const it = mc.in[0]; let out; mc.busy = 0;
    if (mc.cur === 0) {
      const t = { egg: 'eggNuked', soup: 'soupHot' }[it.type]; if (t) { removeItem(it); out = spawn(t, M); } else { out = it; if (it.type === 'patty' && it.cook < COOKED_AT) { it.cook = COOKED_AT + 0.1; it.stage = 'cooked'; tintPatty(it.mesh, it.cook, COOKED_AT, BURNT_AT); } if (!it.nuked) { it.nuked = true; it.size *= 1.25; const g = new Kit().ring(it.def.r * 1.1, 0.004, 0x9dff3a, 0, 0, 0, { m: 'glow' }).build(false); it.mesh.add(g); } }
      place(out, 0.035); out.mesh.position.x += 0.05; status('Done! It is only a little radioactive'); puff(out.mesh.position, 0x9dff3a, 14, { speed: 0.5 });
    } else if (mc.cur === 1) {
      const mix = mc.in.map(i => i.type), c = new THREE.Color(0); mix.forEach(t => c.add(new THREE.Color(ITEMS[t].css))); c.multiplyScalar(1 / mix.length); mc.in.forEach(removeItem); out = spawn('smoothie', M); out.mix = mix; out.mesh.getObjectByName('juice').material.color.copy(c); place(out, 0.39); status('One smoothie, fresh and wobbly!'); puff(out.mesh.position, c.getHex(), 14, { speed: 0.5 });
    } else { removeItem(it); out = spawn('toast', M); place(out, 0.24); status('POP! Toast!'); sfx.boing(); puff(out.mesh.position, 0xffffff, 6); }
    out.made = true; mc.in = []; mc.out = out; sfx.ding();
  }
  return makeJob(env, {
    id: 'cook', title: 'COSMIC DINER', emptyLine: 'Um... there is nothing here.', welcome: 'Welcome to the Cosmic Diner! The fridge is behind you, and the machine on your left changes shape. Do not ask how.', back: false,
    posters: [{ big: 'WASH ALL YOUR HANDS', small: 'Yes, all six of them', bg: '#2fb5a8', at: [-0.75, 1.6, 1.4, Math.PI] }, { big: 'EAT HERE. LIVE FOREVER?*', small: '*Not a promise. Ask your blob.', bg: '#e8447a', at: [0.75, 1.75, 1.4, Math.PI] }],
    theme: { base: 0x2fb5a8, top: 0xfff1d6, trim: 0xff7a4d, metal: 0xd4d6e4, wall: 0xffa36b, wall2: 0xffb585, roof: 0xe8447a, awn: 0xe8447a, tileA: 0xfff1d6, tileB: 0x54c6ba, dark: 0x2d2740 },
    world: { mid: 0x7a2a8a, nebA: 0xff5a9a, nebB: 0xffb050, neb: 0.55, cloud: 0.75, sun: 0xffc27a, seed: 4, rimA: 0xff6fc0, rimB: 0xffc070, crystal: 0x7af5e0, motes: { color: 0xffb35a, color2: 0xff5fa8, size: 0.07, fall: 0.16, n: 160 }, top: 0x1c0f52, low: 0xff7a62, ground: 0xd9607a, ground2: 0x9a3a86, moons: [[13, 0xffd28a, -42, 30, -90, 0xffb3d9], [5, 0xb98bff, 40, 34, -80]], props: k => {
      for (let i = 0; i < 26; i++) { const a = i * 2.4, d = 6 + i * 0.9, x = Math.cos(a) * d, z = Math.sin(a) * d - 3, s = 0.8 + (i * 7 % 5) * 0.35; if (Math.abs(x) < 3.2 && z > -4) continue;
        k.at(x, 0, z, a, s, () => { if (i % 3 === 0) { k.cyl(0.18, 0.28, 1.5, 0xfff1d6, 0, 0.7, 0); k.dome(0.75, 0xe8447a, 0, 1.35, 0, { sy: 0.8 }); for (let j = 0; j < 7; j++) k.ball(0.1, 0xffffff, Math.cos(j * 2.4) * (0.15 + j * 0.07), 1.35 + 0.6 * Math.sqrt(1 - ((0.15 + j * 0.07) / 0.75) ** 2), Math.sin(j * 2.4) * (0.15 + j * 0.07), { sy: 0.5, seg: 8, seg2: 6 }); } else if (i % 3 === 1) { k.ball(0.5, 0xd9594c, 0, 0.1, 0, { sy: 0.7, seg: 9, seg2: 6 }); k.ball(0.3, 0xe8776a, 0.5, 0.05, 0.2, { seg: 8, seg2: 5 }); } else for (let j = 0; j < 5; j++) k.cyl(0.01, 0.07, 0.8 + j * 0.1, 0x4fd9b0, (j - 2) * 0.12, 0.4, (j % 2) * 0.1, { rz: -(j - 2) * 0.2, seg: 7 }); }); } } },
    setup(e, a) {
      api = a; const k = e.kit;
      // grill
      k.box(GRILL.w + 0.06, 0.05, GRILL.d + 0.06, 0xc9ccda, GRILL.x, Y + 0.02, GRILL.z, { r: 0.02, m: 'gloss' }); k.box(GRILL.w, 0.02, GRILL.d, 0x2b2a35, GRILL.x, Y + 0.038, GRILL.z, { r: 0.008 }); e.solid(GRILL.w + 0.05, 0.058, GRILL.d + 0.05, GRILL.x, Y + 0.029, GRILL.z);
      for (let i = 0; i < 8; i++) k.box(GRILL.w - 0.04, 0.008, 0.012, i % 2 ? 0xff5a2a : 0x55535f, GRILL.x, Y + 0.05, GRILL.z - 0.18 + i * 0.052, { r: 0.003, m: i % 2 ? 'glow' : 'gloss' }); k.box(0.03, 0.14, GRILL.d + 0.06, 0xe8335a, -0.93, Y + 0.09, GRILL.z, { m: 'gloss' }); e.labels.add('GRILL', 0.2, 0.055, '#ffe45c', '#2d2740', -0.914, Y + 0.115, GRILL.z, 0, Math.PI / 2);
      for (const z of [-0.2, -0.04, 0.12]) { k.puck(0.03, 0.03, 0xe8335a, -0.41, Y - 0.12, z, { rz: Math.PI / 2, m: 'gloss' }); k.box(0.01, 0.034, 0.008, 0xffffff, -0.392, Y - 0.115, z, { r: 0.002 }); }
      // plate, coaster, fizz machine, cups
      k.lathe([[0.0001, 0.006], [0.085, 0.006], [0.125, 0.02], [0.13, 0.018], [0.09, 0], [0.0001, 0]].reverse(), 0xffffff, PLATE.x, Y + 0.002, PLATE.z, { m: 'gloss' }); k.puck(0.085, 0.012, 0xffffff, PLATE.x, Y + 0.012, PLATE.z); k.ring(0.108, 0.003, 0x4fbcf5, PLATE.x, Y + 0.0165, PLATE.z); k.puck(0.058, 0.014, 0x7a4fd0, COASTER.x, Y + 0.007, COASTER.z); k.ring(0.043, 0.003, 0xffd23f, COASTER.x, Y + 0.014, COASTER.z); e.labels.add('DRINK', 0.09, 0.03, '#fff', '#7a4fd0', COASTER.x, Y + 0.003, COASTER.z + 0.085, -Math.PI / 2);
      const N = NOZZLE; e.solid(0.26, 0.44, 0.2, N.x, Y + 0.22, N.z - 0.2); k.box(0.27, 0.42, 0.2, 0x5b6cff, N.x, Y + 0.21, N.z - 0.2, { r: 0.04, m: 'gloss' }); k.box(0.13, 0.08, 0.17, 0x3f4bd1, N.x, N.y + 0.055, N.z - 0.045, { r: 0.025, m: 'gloss' }); k.cyl(0.014, 0.011, 0.035, 0xe4e6f0, N.x, N.y + 0.002, N.z, { m: 'gloss' }); k.puck(0.07, 0.012, 0x2d2740, N.x, Y + 0.006, N.z); k.cyl(0.07, 0.07, 0.09, 0x58e89a, N.x, Y + 0.455, N.z - 0.2, { m: 'gloss' }); k.puck(0.075, 0.025, 0xe4e6f0, N.x, Y + 0.505, N.z - 0.2, { m: 'gloss' }); e.labels.add('FIZZ', 0.17, 0.065, '#fff', '#3f4bd1', N.x, Y + 0.375, N.z - 0.098);
      const jet = c => { const s = new Kit().cyl(0.007, 0.007, 1, c, 0, 0, 0, { m: 'glow', seg: 8 }).build(false); s.visible = false; e.group.add(s); return s; }; stream = jet(0x7dffb0); water = jet(0x7dd0ff);
      e.bin('cup', -0.38, Y, -0.72, { w: 0.09, d: 0.09, tray: 0, label: '', reach: 0.12 }); for (let i = 1; i < 3; i++) k.cyl(0.039, 0.036, 0.02, 0xffffff, -0.38, Y + 0.108 + i * 0.012, -0.72);
      ['bunBottom', 'bunTop', 'patty', 'cheese', 'lettuce', 'tomato', 'onion', 'slug'].forEach((t, i) => e.bin(t, i % 2 ? 0.84 : 0.57, Y, -0.2 + (i >> 1) * 0.275)); e.bin('mug', 0.2, Y, -0.76, { w: 0.09, d: 0.09, tray: 0, label: '', reach: 0.1 }); e.bin('donut', 0.42, Y, -0.7, { w: 0.1, d: 0.1, tray: 0, label: '', count: 1, reach: 0.1 }); k.puck(0.06, 0.008, 0xffffff, 0.42, Y, -0.7);

      // ---- the machine station ----
      k.puck(0.2, 0.012, 0x2d2740, M.x, Y + 0.006, M.z); k.ring(0.2, 0.012, 0x9dff3a, M.x, Y + 0.012, M.z, { m: 'glow', seg: 36 }); for (let i = 0; i < 8; i++) k.box(0.05, 0.004, 0.02, i % 2 ? 0xffd23f : 0x2d2740, M.x + Math.cos(i * 0.785) * 0.16, Y + 0.013, M.z + Math.sin(i * 0.785) * 0.16, { ry: -i * 0.785, r: 0.001 }); const pad = e.solid(0.3, 0.02, 0.28, M.x, Y + 0.01, M.z); e.surfaces.splice(e.surfaces.indexOf(pad.mesh), 1); e.target(0.38, 0.32, 0.32, M.x, Y + 0.16, M.z);
      const machine = fn => { const q = new Kit(), g = new THREE.Group(); fn(q, g); g.add(q.build()); g.position.set(M.x, Y - 0.6, M.z); g.rotation.y = Math.PI / 2; g.visible = false; e.group.add(g); groups.push(g); return g; };
      const glass = new THREE.MeshPhongMaterial({ color: 0xbff6ff, transparent: true, opacity: 0.22, shininess: 100, side: THREE.DoubleSide, depthWrite: false });
      machine((q, g) => {   // radioactive microwave
        q.box(0.36, 0.03, 0.26, 0x3f8a3a, 0, 0.018, 0); q.box(0.36, 0.03, 0.26, 0x6fd04a, 0, 0.255, 0, { m: 'gloss' }); q.box(0.03, 0.24, 0.26, 0x6fd04a, -0.17, 0.135, 0, { m: 'gloss' }); q.box(0.08, 0.24, 0.26, 0x6fd04a, 0.145, 0.135, 0, { m: 'gloss' }); q.box(0.34, 0.24, 0.02, 0x2d4a2a, -0.01, 0.135, -0.12);
        [0xe8335a, 0xffd23f, 0x6cf5ff].forEach((c, i) => q.puck(0.013, 0.01, c, 0.147, 0.2 - i * 0.045, 0.132, { rx: Math.PI / 2, m: 'glow' })); for (let i = 0; i < 3; i++) q.cyl(0.014, 0.004, 0.035, 0x2d2740, Math.sin(i * 2.094) * 0.036, 0.275, Math.cos(i * 2.094) * 0.036, { rx: Math.PI / 2, ry: i * 2.094, seg: 3 }); q.puck(0.065, 0.012, 0xffd23f, 0, 0.272, 0, { m: 'gloss' }); q.ball(0.011, 0x2d2740, 0, 0.28, 0);
        for (const s of [-1, 1]) { q.pill(0.012, 0.07, 0x8f94ab, s * 0.13, 0.31, -0.06, { rz: -s * 0.3 }); q.ball(0.022, 0x9dff3a, s * 0.145, 0.36, -0.06, { m: 'glow' }); } glowBox = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.22), new THREE.MeshBasicMaterial({ color: 0x9dff3a, transparent: true, opacity: 0, depthWrite: false })); glowBox.userData.ownMat = true; glowBox.position.set(-0.025, 0.14, 0); g.add(glowBox);
      });
      machine((q, g) => {   // blender
        q.lathe([[0.0001, 0], [0.13, 0], [0.12, 0.03], [0.09, 0.1], [0.075, 0.11], [0.0001, 0.11]], 0xe8447a, 0, 0, 0, { m: 'gloss' }); q.ring(0.092, 0.008, 0xffd23f, 0, 0.098, 0, { m: 'gloss' }); const j = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.075, 0.26, 24, 1, true), glass); j.position.y = 0.24; j.renderOrder = 6; g.add(j); q.ring(0.115, 0.007, 0xffffff, 0, 0.37, 0, { m: 'gloss' }); q.ring(0.05, 0.012, 0xe8447a, 0.13, 0.25, 0, { rx: 0, sy: 1.5 });
        blade = new Kit().box(0.11, 0.004, 0.018, 0xd4d6e4, 0, 0, 0, { rz: 0.2, m: 'gloss' }).box(0.018, 0.004, 0.11, 0xd4d6e4, 0, 0.004, 0, { rx: 0.2, m: 'gloss' }).build(); blade.position.y = 0.122; g.add(blade);
      });
      machine(q => {   // toaster
        q.box(0.3, 0.2, 0.2, 0xffb52e, 0, 0.11, 0, { r: 0.05, m: 'gloss' }); q.box(0.302, 0.05, 0.202, 0x8a5cf0, 0, 0.05, 0, { r: 0.02, m: 'gloss' }); for (const z of [-0.035, 0.035]) { q.box(0.2, 0.012, 0.035, 0x2d2740, 0, 0.207, z); q.box(0.19, 0.008, 0.012, 0xff5a2a, 0, 0.211, z, { m: 'glow' }); } q.box(0.02, 0.05, 0.05, 0x2d2740, 0.158, 0.14, 0); for (const s of [-1, 1]) { q.ball(0.028, 0xffffff, s * 0.055, 0.14, 0.09, { m: 'gloss' }); q.ball(0.014, 0x241540, s * 0.055, 0.14, 0.113); q.cyl(0.02, 0.028, 0.02, 0x2d2740, s * 0.1, 0.008, 0.06); } q.ring(0.04, 0.007, 0x3a1030, 0, 0.105, 0.1, { rx: 0, rz: Math.PI, arc: Math.PI });
      });
      machine(q => {   // sink
        q.lathe([[0.0001, 0.02], [0.12, 0.02], [0.15, 0.06], [0.16, 0.1], [0.175, 0.1], [0.17, 0.05], [0.13, 0], [0.0001, 0]].reverse(), 0xe4e8f5, 0, 0, 0, { m: 'gloss' }); q.puck(0.11, 0.008, 0x7dd0ff, 0, 0.032, 0, { m: 'gloss' }); q.puck(0.025, 0.01, 0x59617d, 0, 0.038, 0);
        q.cyl(0.018, 0.024, 0.36, 0xc9ccda, 0, 0.24, -0.15, { m: 'gloss' }); q.ring(0.075, 0.017, 0xc9ccda, 0, 0.42, -0.085, { rx: 0, ry: Math.PI / 2, arc: Math.PI, m: 'gloss' }); q.cyl(0.02, 0.017, 0.03, 0x4fbcf5, 0, 0.415, -0.01, { m: 'gloss' }); for (const s of [-1, 1]) { q.cyl(0.008, 0.008, 0.06, 0xc9ccda, s * 0.05, 0.14, -0.15, { rz: Math.PI / 2 }); q.ball(0.022, s < 0 ? 0xe8335a : 0x4fbcf5, s * 0.085, 0.14, -0.15, { m: 'gloss' }); }
      });
      ['NUKE', 'BLEND', 'TOAST', 'SINK'].forEach((n, i) => { const z = 0.33 + i * 0.115; e.button({ x: -0.47, y: Y + 0.008, z, r: 0.026, color: [0x6fd04a, 0xe8447a, 0xffb52e, 0x4fbcf5][i], action: () => swap(i) }); e.labels.add(n, 0.1, 0.034, '#fff', '#3d3478', -0.53, Y + 0.004, z, -Math.PI / 2, Math.PI / 2); });
      blendBtn = e.button({ hides: true, x: M.x + 0.15, y: Y + 0.05, z: M.z, r: 0.026, color: 0x9dff3a, rx: 0.9, ry: Math.PI / 2, action() { if (mc.busy > 0 || mc.out) return; if (mc.in.length < 2) { sfx2.nope(); return status('Needs at least 2 things!'); } mc.busy = 2.2; status('BLENDING! Hold on to something'); } }); blendBtn.on = blendBtn.g.visible = false;
      screen = new Screen(0.44, 0.15, 512); screen.mesh.position.set(-0.93, Y + 0.56, M.z); screen.mesh.rotation.y = Math.PI / 2; e.group.add(screen.mesh); k.box(0.03, 0.19, 0.48, 0x3d3560, -0.955, Y + 0.56, M.z, { m: 'gloss' }); k.cyl(0.015, 0.015, 0.5, 0x8f94ab, -0.965, Y + 0.25, M.z); mc.cur = 0; status(HELP[0]);

      // ---- fridge, behind you ----
      const FZ = 1.2, F = 0xb07cf0, F2 = 0x7a4fd0; k.box(0.86, 0.5, 0.42, F, 0, 0.25, FZ, { m: 'gloss', r: 0.04 }); k.box(0.86, 0.36, 0.42, F, 0, 1.82, FZ, { m: 'gloss', r: 0.06 }); for (const s of [-1, 1]) k.box(0.06, 1.2, 0.42, F, s * 0.4, 1.06, FZ, { m: 'gloss' }); k.box(0.76, 1.18, 0.03, 0xdff6ff, 0, 1.06, 1.39); for (const y of [0.52, 0.86, 1.24]) k.box(0.74, 0.02, 0.36, 0xbfe6ff, 0, y, FZ + 0.01, { m: 'gloss' }); k.box(0.72, 0.03, 0.03, 0xe4fbff, 0, 1.62, 1.06, { m: 'glow' }); for (const s of [-1, 1]) { k.pill(0.02, 0.1, F2, s * 0.25, 2.06, FZ, { rz: -s * 0.3 }); k.ball(0.04, 0x6cf5ff, s * 0.28, 2.15, FZ, { m: 'glow' }); } e.solid(0.86, 0.5, 0.42, 0, 0.25, FZ);
      e.labels.add('FRIDGE-O-TRON', 0.5, 0.075, '#fff', '#7a4fd0', 0, 1.9, FZ - 0.213, 0, Math.PI); e.labels.add('touch to open', 0.24, 0.035, '#fff', '#7a4fd0', -0.04, 1.77, FZ - 0.213, 0, Math.PI);
      [['starfruit', -0.24, 1.25], ['glowberry', 0, 1.25], ['milk', 0.24, 1.25], ['egg', -0.24, 0.87], ['soup', 0, 0.87], ['bread', 0.24, 0.87], ['egg', -0.24, 0.53], ['donut', 0, 0.53], ['slug', 0.24, 0.53]].forEach(([t, x, y]) => { fridge.push(e.bin(t, x, y, FZ - 0.03, { w: 0.2, d: 0.2, tray: 0, label: '', reach: 0.16, live: true, count: t === 'bread' ? 3 : 1, ry: Math.PI })); e.labels.add(ITEMS[t].name, 0.2, 0.034, '#fff', '#3d3478', x, y - 0.012, FZ - 0.175, 0, Math.PI); }); e.bins = e.bins.filter(b => !fridge.includes(b)); fridge.forEach(b => e.surfaces.splice(e.surfaces.indexOf(b.body.mesh), 1));
      door = new THREE.Group(); const d = new Kit(); d.box(0.82, 1.14, 0.05, F2, 0.41, 0, 0, { m: 'gloss', r: 0.03 }); d.box(0.7, 1.02, 0.02, F, 0.41, 0, -0.026, { m: 'gloss' }); d.ring(0.17, 0.028, 0xffd23f, 0.41, 0.22, -0.04, { rx: 0, m: 'gloss' }); d.puck(0.165, 0.02, 0x9fe8ff, 0.41, 0.22, -0.035, { rx: Math.PI / 2, m: 'gloss' }); d.pill(0.018, 0.3, 0xe4e6f0, 0.75, -0.1, -0.06, { m: 'gloss' }); [[0.2, -0.25, 0xe8335a], [0.4, -0.33, 0xffd23f], [0.55, -0.2, 0x9dff3a]].forEach(([x, y, c]) => { d.ball(0.03, c, x, y, -0.04, { sz: 0.4 }); d.ball(0.009, 0x111111, x, y, -0.053); }); door.add(d.build()); door.position.set(-0.41, 1.06, FZ - 0.235); e.group.add(door);
      e.button({ x: 0.3, y: 1.77, z: FZ - 0.217, r: 0.04, color: 0x9dff3a, rx: -Math.PI / 2, action() { open = !open; sfx2.swap(); if (open) { e.bins.push(...fridge); puff(new THREE.Vector3(0, 1.1, 0.95), 0xdff6ff, 14, { speed: 0.3, up: -0.1, size: 0.035 }); } else e.bins = e.bins.filter(b => !fridge.includes(b)); } });
      e.bin('foam', 0.62, 0.92, 1.28, { w: 0.12, d: 0.12, tray: 0, label: '', reach: 0.18 }); k.box(0.2, 0.03, 0.2, 0x8f94ab, 0.62, 0.905, 1.31, { m: 'gloss' }); e.labels.add('IN CASE OF OOPS', 0.26, 0.045, '#fff', '#e8335a', 0.62, 1.24, 1.405, 0, Math.PI);
      // the machine board and pendant lamps
      const L = new Kit(); for (const x of [-0.55, 0.55]) { L.cyl(0.006, 0.006, 0.3, 0x2d2740, x, 2.35, -0.4); L.lathe([[0.1, -0.06], [0.05, 0.03], [0.012, 0.05]], 0xe8447a, x, 2.18, -0.4, { m: 'gloss' }); L.ball(0.035, 0xfff6c8, x, 2.12, -0.4, { m: 'glow' }); } e.group.add(L.build(false, true));
    },
    order: (rank, n, who) => ({ patty: 'cooked', ...TASTE[who](Math.min(4, 1 + rnd(1.3 + rank * 0.8 + n * 0.25))) }),
    rows: o => [...[...o.layers].reverse().map(t => ({ type: t, css: t === 'patty' && o.patty === 'burnt' ? '#1a1412' : ITEMS[t].css, text: t === 'patty' && o.patty === 'burnt' ? 'BURNT patty' : ITEMS[t].name, top: t === 'bunTop' })), ...(o.drink?.k ? [{ css: o.drink.k === 'water' ? '#59b8ff' : '#58e89a', text: o.drink.k === 'water' ? 'Drink: sink water' : 'Drink: fizz', wide: 60 }] : []), ...(o.drink?.mix ? [{ css: '#ff86dc', text: 'Smoothie made of:', wide: 60 }, ...o.drink.mix.map(t => ({ type: t, css: ITEMS[t].css, text: `   ${ITEMS[t].name}`, wide: 60 }))] : [])],
    judge(o) {
      if (!stack.length && !drink) return null; const m = [], got = stack.map(i => i.type), want = [...o.layers], extra = [];
      for (const g of got) { const i = want.indexOf(g); i >= 0 ? want.splice(i, 1) : extra.push(g); }
      for (const i of stack) if (i.type === 'patty' && i.stage !== o.patty) { if (i.stage === 'raw') m.push('It mooed at me!', ''); else m.push(i.stage === 'burnt' ? 'Crunchy. Too crunchy.' : 'I said BURNT. I can still taste hope.'); }
      want.forEach(t => m.push(`Where is my ${ITEMS[t].name.toLowerCase()}?`)); extra.forEach(t => m.push(t === 'egg' || t === 'soup' || t === 'bread' ? `This ${ITEMS[t].name.toLowerCase()} is raw!` : `I did not order ${ITEMS[t].name.toLowerCase()}!`));
      if (!want.length && !extra.length && got.join() !== o.layers.join()) m.push('Tasty, but the layers are jumbled.');
      if (o.drink?.k) { if (!drink) m.push('And my drink?'); else if (drink.type !== 'cup' || drink.kind !== o.drink.k || drink.fill < 0.6) m.push('Wrong drink!'); } else if (o.drink?.mix) { if (!drink) m.push('Where is my smoothie?'); else if (!drink.mix || !same(drink.mix, o.drink.mix)) m.push('That is not my smoothie!'); } else if (drink) m.push('I did not order a drink.'); return m;
    },
    effects() {
      const t = stack.map(i => i.type), f = []; if (stack.some(i => i.stage === 'burnt')) f.push('smoke'); if (t.includes('eggNuked') || stack.some(i => i.nuked)) f.push('glow', 'grow'); if (t.includes('soupHot')) f.push('fire'); if (t.includes('slug')) f.push('bubbles'); if (drink?.kind === 'fizz') f.push('float', 'burp'); if (drink?.mix) f.push('spin'); return f.length ? f : ['bounce'];
    },
    deliver(to) { [...stack, drink].filter(Boolean).forEach((i, n) => flyTo(i, to, n * 0.08)); stack.length = 0; drink = null; },
    canGrab: it => it === drink || it === stack.at(-1) || it === mc.out || (!mc.busy && it === mc.in.at(-1)),
    onTake(it) { if (it === drink) drink = null; else if (it === mc.out) { mc.out = null; status(HELP[mc.cur]); } else if (mc.in.includes(it)) mc.in.splice(mc.in.indexOf(it), 1); else { const i = stack.indexOf(it); if (i >= 0) stack.splice(i, 1); } },
    hover(it, v) {   // the mouse snaps to the spots that matter
      if (Math.abs(v.x - M.x) < 0.27 && Math.abs(v.z - M.z) < 0.24 && v.y > Y) return it.type === 'cup' && mc.cur === 3 ? v.set(TAP.x, Y + 0.17, TAP.z) : v.set(M.x, Y + [0.42, 0.44, 0.34, 0.3][mc.cur], M.z);
      if (it.type === 'cup' && Math.hypot(v.x - NOZZLE.x, v.z - NOZZLE.z) < 0.17) return v.set(NOZZLE.x, Y + 0.1, NOZZLE.z);
      if ((it.type === 'cup' || it.type === 'smoothie') && Math.hypot(v.x - COASTER.x, v.z - COASTER.z) < 0.12) return v.set(COASTER.x, Y + 0.13, COASTER.z);
      if (!['cup', 'smoothie'].includes(it.type) && Math.hypot(v.x - PLATE.x, v.z - PLATE.z) < 0.13) { v.x = PLATE.x; v.z = PLATE.z; v.y = top() + it.def.h / 2 + 0.05; }
    },
    keep: it => it.type === 'patty' && it.grilling,
    snap(it) {
      const p = it.mesh.position; if (it.type === 'foam') return false; if (accept(it)) return true;
      if (it.type === 'cup' || it.type === 'smoothie') { if (drink || Math.hypot(p.x - COASTER.x, p.z - COASTER.z) > 0.085 || p.y > Y + 0.28 || p.y < Y) return false; dock(it); drink = it; p.set(COASTER.x, COASTER.y + it.def.h / 2, COASTER.z); it.mesh.quaternion.identity(); return true; }
      const y = top(); if (stack.length >= 12 || Math.hypot(p.x - PLATE.x, p.z - PLATE.z) > 0.115 || p.y < PLATE.y - 0.04 || p.y > y + 0.2) return false;
      dock(it); stack.push(it); p.set(PLATE.x, y + it.def.h / 2, PLATE.z); it.mesh.rotation.set(0, it.type === 'eggNuked' || it.type === 'toast' ? 0 : Math.random() * 6, 0); return true;
    },
    exit() { for (const n of ['hum', 'whirr', 'foam']) sfx2[n](false); sfx.sizzle(false); sfx.pour(false); },
    update(dt, t) {
      let siz = false, pour = false, foam = false; stream.visible = water.visible = false;
      groups.forEach((g, i) => { const to = i === mc.cur ? Y + 0.012 : Y - 0.6; g.position.y += (to - g.position.y) * Math.min(1, dt * 7); g.visible = g.position.y > Y - 0.5; });
      swing += ((open ? 1 : 0) - swing) * Math.min(1, dt * 6); door.position.y = 1.06 - swing * 1.13; for (const b of fridge) b.g.visible = swing > 0.02;
      if (mc.busy > 0) { mc.busy -= dt; if (mc.cur === 0) { mc.in[0].mesh.rotation.y += dt * 4; if (Math.random() < dt * 12) puff(new THREE.Vector3(M.x + 0.1, Y + 0.2, M.z), 0x9dff3a, 1); } if (mc.cur === 1) { blade.rotation.y += dt * 40; mc.in.forEach((i, n) => { i.mesh.position.set(M.x + Math.cos(t * 22 + n * 2) * 0.035, Y + 0.18 + n * 0.05 + Math.sin(t * 31 + n) * 0.02, M.z + Math.sin(t * 22 + n * 2) * 0.035); i.mesh.rotation.y += dt * 20; i.mesh.scale.setScalar(Math.max(0.3, mc.busy / 2.2)); }); groups[1].rotation.z = Math.sin(t * 60) * 0.02; } if (mc.busy <= 0) finish(); }
      glowBox.material.opacity = mc.cur === 0 ? (mc.busy > 0 ? 0.45 + Math.sin(t * 14) * 0.2 : 0.08) : 0; sfx2.hum(mc.busy > 0 && mc.cur !== 1); sfx2.whirr(mc.busy > 0 && mc.cur === 1);
      for (const it of [...items]) {
        const p = it.mesh.position; it.grilling = false; if (it.state !== 'loose' && it.state !== 'held') continue;
        if (it.type === 'patty' && Math.abs(p.x - GRILL.x) < GRILL.w / 2 && Math.abs(p.z - GRILL.z) < GRILL.d / 2 && p.y > Y && p.y < Y + 0.11) {
          it.grilling = true; it.cook += dt; siz = true; it.made = true; tintPatty(it.mesh, it.cook, COOKED_AT, BURNT_AT); const s = it.cook > BURNT_AT ? 'burnt' : it.cook > COOKED_AT ? 'cooked' : 'raw';
          if (s !== it.stage) { it.stage = s; if (s === 'cooked') { sfx.ding(); puff(p, 0xffe45c, 8, { speed: 0.3 }); } else { sfx.sad(); api.bossSay('Do I smell SMOKE?', -1); } }
          if (it.cook > FIRE_AT && !it.doused) { if (!it.fire) { it.fire = true; api.bossSay('FIRE! Fire blaster! By the fridge!', -1); } if (Math.random() < dt * 26) puff(p, [0xff5a2a, 0xffb347, 0xffe45c], 1, { up: 0.55, speed: 0.12, size: 0.032, life: 0.6 }); }
          if (Math.random() < dt * (s === 'burnt' ? 7 : 3)) puff(p, s === 'burnt' ? 0x333333 : 0xffffff);
        }
        if (it.type === 'foam' && it.state === 'held') { foam = true; if (Math.random() < dt * 40) { const o = new THREE.Vector3(0, 0.095, -0.12).applyQuaternion(it.mesh.quaternion).add(p); puff(o, [0xffffff, 0xd0f4ff], 1, { speed: 0.3, up: -0.2, size: 0.03, life: 0.7 }); } for (const f of items) if (f.fire && !f.doused && f.mesh.position.distanceTo(p) < 0.6) { f.doused = true; f.fire = false; sfx.happy(); puff(f.mesh.position, 0xffffff, 25, { speed: 0.4, size: 0.035 }); api.bossSay('Phew. My eyebrows are safe.', 1); } }
        if (it.type === 'cup') for (const [nz, kind, jet, r] of [[NOZZLE, 'fizz', stream, 0.09], [TAP, 'water', water, 0.12]]) {
          if ((kind === 'water' && mc.cur !== 3) || Math.hypot(p.x - nz.x, p.z - nz.z) > r || p.y > nz.y || p.y < Y) continue;
          if (it.kind !== kind) { it.dwell = (it.dwell || 0) + dt; if (it.dwell < 0.3) continue; it.fill = 0; it.kind = kind; } it.dwell = 0; if (it.fill >= 1) continue; it.made = true; it.fill = Math.min(1, it.fill + dt / 2); setFill(it.mesh, it.fill, kind); pour = true; buzzItem(it, 0.1, 20); const l = nz.y - p.y; jet.visible = true; jet.scale.y = l; jet.position.set(nz.x, nz.y - l / 2, nz.z); if (it.fill >= 1) sfx.ding();
        }
      }
      sfx.sizzle(siz); sfx.pour(pour); sfx2.foam(foam);
    },
    api: () => ({ mc, swap, blend: blendBtn, stack, status }),
  });
};
