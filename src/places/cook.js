// Planet Grubulon: burger truck cook
import * as THREE from 'three';
import { makeJob, one, items, Y } from './job.js';
import { Kit } from '../kit.js';
import { ITEMS, tintPatty, setFill } from '../items.js';
import { dock, flyTo, puff, buzzItem } from '../core.js';
import { sfx, sfx2 } from '../audio.js';

const COOKED_AT = 6, BURNT_AT = 16;   // seconds on the grill
const FILLINGS = ['cheese', 'lettuce', 'tomato', 'onion', 'slug'];
const PLATE = new THREE.Vector3(0, Y + 0.022, -0.5), COASTER = new THREE.Vector3(-0.25, Y + 0.014, -0.48), NOZZLE = new THREE.Vector3(-0.62, Y + 0.25, -0.5), GRILL = { x: -0.68, z: 0.2, w: 0.42, d: 0.6 };

export default env => {
  const stack = []; let drink = null, stream;
  const top = () => stack.reduce((y, i) => y + i.def.h, PLATE.y);
  return makeJob(env, {
    id: 'cook', title: 'BURGER TRUCK', emptyLine: 'Um... the plate is empty.', welcome: 'Welcome to the Burger Truck! Stack what they ask for, then ring the bell. I will be watching.',
    theme: { base: 0x2fb5a8, top: 0xfff1d6, trim: 0xff7a4d, metal: 0xd4d6e4, wall: 0xffa36b, wall2: 0xffb585, roof: 0xe8447a, awn: 0xe8447a, tileA: 0xfff1d6, tileB: 0x54c6ba, dark: 0x2d2740 },
    world: { top: 0x2b1a6b, low: 0xff9a8a, ground: 0xff9f7a, ground2: 0xf2738c, moons: [[13, 0xffd28a, -42, 30, -90, 0xffb3d9], [5, 0xb98bff, 40, 34, -80]], props: k => {
      for (let i = 0; i < 26; i++) { const a = i * 2.4, d = 6 + i * 0.9, x = Math.cos(a) * d, z = Math.sin(a) * d - 3, s = 0.8 + (i * 7 % 5) * 0.35; if (Math.abs(x) < 3.2 && z > -4) continue;
        k.at(x, 0, z, a, s, () => { if (i % 3 === 0) { k.cyl(0.18, 0.28, 1.5, 0xfff1d6, 0, 0.7, 0); k.dome(0.75, 0xe8447a, 0, 1.35, 0, { sy: 0.8 }); for (let j = 0; j < 7; j++) k.ball(0.1, 0xffffff, Math.cos(j * 2.4) * (0.15 + j * 0.07), 1.35 + 0.6 * Math.sqrt(1 - ((0.15 + j * 0.07) / 0.75) ** 2), Math.sin(j * 2.4) * (0.15 + j * 0.07), { sy: 0.5, seg: 8, seg2: 6 }); } else if (i % 3 === 1) { k.ball(0.5, 0xd9594c, 0, 0.1, 0, { sy: 0.7, seg: 9, seg2: 6 }); k.ball(0.3, 0xe8776a, 0.5, 0.05, 0.2, { seg: 8, seg2: 5 }); } else for (let j = 0; j < 5; j++) k.cyl(0.01, 0.07, 0.8 + j * 0.1, 0x4fd9b0, (j - 2) * 0.12, 0.4, (j % 2) * 0.1, { rz: -(j - 2) * 0.2, seg: 7 }); }); } } },
    setup(env, api) {
      const k = env.kit;
      // grill
      k.box(GRILL.w + 0.06, 0.05, GRILL.d + 0.06, 0xc9ccda, GRILL.x, Y + 0.02, GRILL.z, { r: 0.02, m: 'gloss' }); k.box(GRILL.w, 0.02, GRILL.d, 0x2b2a35, GRILL.x, Y + 0.038, GRILL.z, { r: 0.008 }); env.solid(GRILL.w + 0.05, 0.058, GRILL.d + 0.05, GRILL.x, Y + 0.029, GRILL.z);
      for (let i = 0; i < 11; i++) k.box(GRILL.w - 0.04, 0.008, 0.012, i % 2 ? 0xff5a2a : 0x55535f, GRILL.x, Y + 0.05, GRILL.z - 0.26 + i * 0.052, { r: 0.003, m: i % 2 ? 'glow' : 'gloss' });
      for (const z of [-0.15, 0.05, 0.25, 0.45]) { k.puck(0.03, 0.03, 0xe8335a, -0.41, Y - 0.12, z, { rz: Math.PI / 2, m: 'gloss' }); k.box(0.01, 0.034, 0.008, 0xffffff, -0.392, Y - 0.115, z, { r: 0.002 }); }
      env.labels.add('GRILL', 0.2, 0.05, '#fff', '#e8335a', -0.68, Y + 0.004, 0.58, -Math.PI / 2, Math.PI / 2);
      for (let i = 0; i < 2; i++) { const c = [0xe8335a, 0xffc21a][i]; k.lathe([[0.03, 0], [0.034, 0.02], [0.034, 0.1], [0.014, 0.13], [0.006, 0.17], [0.0001, 0.17]], c, -0.88 + i * 0.09, Y, 0.8, { m: 'gloss' }); }
      k.cyl(0.055, 0.045, 0.13, 0xc9ccda, -0.62, Y + 0.065, 0.8, { m: 'gloss' }); for (let i = 0; i < 4; i++) k.cyl(0.006, 0.006, 0.2, 0xa9672f, -0.62 + Math.cos(i * 1.6) * 0.022, Y + 0.17, 0.8 + Math.sin(i * 1.6) * 0.022, { rz: -Math.cos(i * 1.6) * 0.2, rx: Math.sin(i * 1.6) * 0.2, seg: 8 });
      // plate and coaster
      k.lathe([[0.0001, 0.006], [0.085, 0.006], [0.125, 0.02], [0.13, 0.018], [0.09, 0], [0.0001, 0]].reverse(), 0xffffff, PLATE.x, Y + 0.002, PLATE.z, { m: 'gloss' }); k.puck(0.085, 0.012, 0xffffff, PLATE.x, Y + 0.012, PLATE.z); k.ring(0.108, 0.003, 0x4fbcf5, PLATE.x, Y + 0.0165, PLATE.z);
      k.puck(0.058, 0.014, 0x7a4fd0, COASTER.x, Y + 0.007, COASTER.z); k.ring(0.043, 0.003, 0xffd23f, COASTER.x, Y + 0.014, COASTER.z);
      // drink machine
      const N = NOZZLE; env.solid(0.26, 0.44, 0.2, N.x, Y + 0.22, N.z - 0.2);
      k.box(0.27, 0.42, 0.2, 0x5b6cff, N.x, Y + 0.21, N.z - 0.2, { r: 0.04, m: 'gloss' }); k.box(0.13, 0.08, 0.17, 0x3f4bd1, N.x, N.y + 0.055, N.z - 0.045, { r: 0.025, m: 'gloss' }); k.cyl(0.014, 0.011, 0.035, 0xe4e6f0, N.x, N.y + 0.002, N.z, { m: 'gloss' });
      k.puck(0.07, 0.012, 0x2d2740, N.x, Y + 0.006, N.z); k.cyl(0.07, 0.07, 0.09, 0x58e89a, N.x, Y + 0.455, N.z - 0.2, { m: 'gloss' }); k.puck(0.075, 0.025, 0xe4e6f0, N.x, Y + 0.505, N.z - 0.2, { m: 'gloss' }); for (let i = 0; i < 6; i++) k.ball(0.009, 0xd0ffe4, N.x + Math.sin(i * 2) * 0.05, Y + 0.43 + i * 0.011, N.z - 0.2 + 0.052, { m: 'glow', seg: 7, seg2: 5 });
      env.labels.add('FIZZ', 0.17, 0.065, '#fff', '#3f4bd1', N.x, Y + 0.375, N.z - 0.098);
      stream = new Kit().cyl(0.007, 0.007, 1, 0x7dffb0, 0, 0, 0, { m: 'glow', seg: 8 }).build(); stream.visible = false; env.group.add(stream);
      env.bin('cup', -0.38, Y, -0.72, { w: 0.09, d: 0.09, tray: 0, label: '', reach: 0.12 }); for (let i = 1; i < 3; i++) k.cyl(0.039, 0.036, 0.02, 0xffffff, -0.38, Y + 0.108 + i * 0.012, -0.72);
      ['bunBottom', 'bunTop', 'patty', 'cheese', 'lettuce', 'tomato', 'onion', 'slug'].forEach((t, i) => env.bin(t, i % 2 ? 0.84 : 0.57, Y, -0.2 + (i >> 1) * 0.275));
      this.api = api;
    },
    order(rank, n) {
      const c = n === 0 && rank === 0 ? 1 : Math.min(5, 1 + Math.floor(Math.random() * (1.4 + rank + n * 0.4))), f = ['patty']; while (f.length < c + 1) f.push(Math.random() < 0.12 ? 'patty' : one(FILLINGS));
      return { layers: ['bunBottom', ...f, 'bunTop'], drink: (rank > 0 || n > 0) && Math.random() < 0.5 };
    },
    rows: o => [...[...o.layers].reverse().map(t => ({ css: ITEMS[t].css, text: ITEMS[t].name, top: t === 'bunTop' })), ...(o.drink ? [{ css: ITEMS.cup.css, text: '+ Fizz drink', wide: 60 }] : [])],
    judge(o) {
      if (!stack.length && !drink) return null; const m = [], got = stack.map(i => i.type), want = [...o.layers];
      const extra = []; for (const g of got) { const i = want.indexOf(g); i >= 0 ? want.splice(i, 1) : extra.push(g); }
      for (const i of stack) if (i.type === 'patty') { if (i.stage === 'raw') m.push('It mooed at me!', ''); if (i.stage === 'burnt') m.push('Crunchy. Too crunchy.'); }
      want.forEach(t => m.push(`Where is my ${ITEMS[t].name.toLowerCase()}?`)); extra.forEach(t => m.push(`I did not order ${t === 'slug' ? 'a slug!' : 'extra ' + ITEMS[t].name.toLowerCase()}!`.replace('!!', '!')));
      if (!want.length && !extra.length && got.join() !== o.layers.join()) m.push('Tasty, but the layers are jumbled.');
      if (o.drink && !(drink?.fill > 0.6)) m.push('And my fizz?'); if (!o.drink && drink) m.push('I did not order a drink.'); return m;
    },
    deliver(to) { [...stack, drink].filter(Boolean).forEach((i, n) => flyTo(i, to, n * 0.08)); stack.length = 0; drink = null; },
    canGrab: it => it === drink || it === stack.at(-1), onTake(it) { if (it === drink) drink = null; else { const i = stack.indexOf(it); if (i >= 0) stack.splice(i, 1); } },
    hover(it, v) { if (it.type !== 'cup' && Math.hypot(v.x - PLATE.x, v.z - PLATE.z) < 0.13) v.y = Math.max(v.y, top() + 0.05); },
    snap(it) {
      const p = it.mesh.position;
      if (it.type === 'cup') { if (drink || Math.hypot(p.x - COASTER.x, p.z - COASTER.z) > 0.085 || p.y > Y + 0.28 || p.y < Y) return false; dock(it); drink = it; p.set(COASTER.x, COASTER.y + 0.055, COASTER.z); it.mesh.quaternion.identity(); return true; }
      const y = top(); if (stack.length >= 12 || Math.hypot(p.x - PLATE.x, p.z - PLATE.z) > 0.115 || p.y < PLATE.y - 0.04 || p.y > y + 0.2) return false;
      dock(it); stack.push(it); p.set(PLATE.x, y + it.def.h / 2, PLATE.z); it.mesh.rotation.set(0, Math.random() * 6, 0); return true;
    },
    update(dt) {
      let siz = false, pour = false;
      for (const it of items) {
        const p = it.mesh.position; if (it.state !== 'loose' && it.state !== 'held') continue;
        if (it.type === 'patty' && Math.abs(p.x - GRILL.x) < GRILL.w / 2 && Math.abs(p.z - GRILL.z) < GRILL.d / 2 && p.y > Y && p.y < Y + 0.11) {
          it.cook += dt; siz = true; tintPatty(it.mesh, it.cook, COOKED_AT, BURNT_AT); const s = it.cook > BURNT_AT ? 'burnt' : it.cook > COOKED_AT ? 'cooked' : 'raw';
          if (s !== it.stage) { it.stage = s; if (s === 'cooked') { sfx.ding(); puff(p, 0xffe45c, 8, { speed: 0.3 }); } else { sfx.sad(); this.api.bossSay('Do I smell SMOKE?', -1); } }
          if (Math.random() < dt * (s === 'burnt' ? 7 : 3)) puff(p, s === 'burnt' ? 0x333333 : 0xffffff);
        }
        if (it.type === 'cup' && it.fill < 1 && Math.hypot(p.x - NOZZLE.x, p.z - NOZZLE.z) < 0.09 && p.y < NOZZLE.y && p.y > Y) { it.fill = Math.min(1, it.fill + dt / 2); setFill(it.mesh, it.fill); pour = true; buzzItem(it, 0.1, 20); const l = NOZZLE.y - p.y; stream.scale.y = l; stream.position.set(NOZZLE.x, NOZZLE.y - l / 2, NOZZLE.z); if (it.fill >= 1) sfx.ding(); }
      }
      stream.visible = pour; sfx.sizzle(siz); sfx.pour(pour);
    },
  });
};
