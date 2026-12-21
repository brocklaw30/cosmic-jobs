// Planet Postopia: parcel post clerk
import * as THREE from 'three';
import { makeJob, one, items, Y } from './job.js';
import { Kit } from '../kit.js';
import { ITEMS } from '../items.js';
import { dock, flyTo, puff, buzzItem } from '../core.js';
import { sfx } from '../audio.js';

const GOODS = ['gem', 'sock', 'globe', 'cactus', 'rock', 'toot'], STAMPS = ['stampStar', 'stampMoon', 'stampLeaf'], RIBBONS = ['ribbonGold', 'ribbonPink'];
const B = new THREE.Vector3(0, Y, -0.5), W = 0.34, H = 0.13, D = 0.26, SLOT = [[-0.078, -0.055], [0.078, -0.055], [-0.078, 0.055], [0.078, 0.055]];

export default env => {
  const inside = [null, null, null, null]; let box, marks = {}, stamp = null, ribbon = null, api, fly = -1;
  const clear = () => { stamp = ribbon = null; Object.values(marks).forEach(m => { m.visible = false; }); };
  return makeJob(env, {
    id: 'post', title: 'PARCEL POST', emptyLine: 'You want me to mail... air?', welcome: 'Welcome to Parcel Post! Pack the box, stamp it, then ring the bell. Lost parcels make me sweat.',
    theme: { base: 0x8a5cf0, top: 0xf2f6ff, trim: 0x4fbcf5, metal: 0xc9d4e8, wall: 0x7fc8f0, wall2: 0x94d6f8, roof: 0x5b3fc0, awn: 0x4fbcf5, tileA: 0xf2f6ff, tileB: 0xa9d8f5, dark: 0x2d2740 },
    world: { top: 0x1d2a78, low: 0xa8e6ff, ground: 0xf4fbff, ground2: 0xb5dcf5, moons: [[10, 0xc8b6ff, 40, 36, -90, 0xffffff], [4, 0xffc4ec, -40, 40, -80]], props: k => {
      for (let i = 0; i < 26; i++) { const a = i * 2.4, d = 6 + i * 0.9, x = Math.cos(a) * d, z = Math.sin(a) * d - 3, s = 0.8 + (i * 7 % 5) * 0.35; if (Math.abs(x) < 3.2 && z > -4) continue;
        k.at(x, 0, z, a, s, () => { if (i % 3 === 0) for (let j = 0; j < 5; j++) k.cyl(0.0001, 0.16 - j * 0.015, 1.5 - j * 0.2, j % 2 ? 0x8fd8ff : 0xc9f0ff, Math.cos(j * 1.4) * 0.2, 0.6, Math.sin(j * 1.4) * 0.2, { seg: 5, rz: -Math.cos(j * 1.4) * 0.3, rx: Math.sin(j * 1.4) * 0.3, m: 'gloss' }); else if (i % 3 === 1) { k.cyl(0.07, 0.07, 0.8, 0x7a4a28, 0, 0.4, 0); for (let j = 0; j < 3; j++) { k.cyl(0.02, 0.55 - j * 0.13, 0.6, 0x4fb8a8, 0, 0.8 + j * 0.35, 0, { seg: 10 }); k.cyl(0.015, 0.3 - j * 0.07, 0.3, 0xffffff, 0, 0.97 + j * 0.35, 0, { seg: 10 }); } } else { k.box(0.6, 0.45, 0.5, 0xd9a066, 0, 0.18, 0, { ry: 0.3 }); k.box(0.61, 0.46, 0.09, 0xe8447a, 0, 0.18, 0, { ry: 0.3 }); k.box(0.4, 0.3, 0.35, 0xc98d52, 0.1, 0.54, 0, { ry: 0.9 }); } }); } } },
    setup(e, a) {
      api = a; const k = e.kit;
      GOODS.forEach((t, i) => e.bin(t, i % 2 ? 0.84 : 0.57, Y, -0.17 + (i >> 1) * 0.29, { tray: 0x4fbcf5, count: 1 }));
      STAMPS.forEach((t, i) => { const z = -0.2 + i * 0.19; e.bin(t, -0.55, Y, z, { w: 0.2, d: 0.17, tray: 0x5b3fc0, side: 'l', label: ITEMS[t].name.replace(' stamp', '') }); });
      RIBBONS.forEach((t, i) => e.bin(t, -0.55, Y, 0.4 + i * 0.21, { w: 0.2, d: 0.18, tray: 0xe8447a, side: 'l', count: 1 }));
      // scale, parcels piled behind
      for (let i = 0; i < 6; i++) k.box(0.16, 0.1 + (i % 2) * 0.04, 0.2, [0xd9a066, 0xc98d52][i % 2], -0.85, Y + 0.06 + (i > 3 ? 0.13 : 0), -0.2 + (i % 4) * 0.24, { ry: i * 0.3 });
      k.box(0.24, 0.06, 0.18, 0xe8447a, -0.62, Y + 0.03, -0.66, { m: 'gloss' }); k.puck(0.1, 0.014, 0xe4e6f0, -0.62, Y + 0.075, -0.68, { m: 'gloss' }); k.puck(0.035, 0.012, 0xffffff, -0.62, Y + 0.035, -0.568, { rx: Math.PI / 2 }); k.box(0.004, 0.026, 0.004, 0xe8335a, -0.62, Y + 0.043, -0.561, { rz: 0.5, r: 0.001 });
      k.puck(0.22, 0.008, 0xffd23f, B.x, Y + 0.004, B.z); k.ring(0.2, 0.004, 0xffffff, B.x, Y + 0.009, B.z);
      // the parcel
      const c = new Kit(), C = 0xdba468, C2 = 0xc98d52; c.box(W, 0.012, D, C2, 0, 0.008, 0, { r: 0.004 }); for (const s of [-1, 1]) { c.box(W, H, 0.012, C, 0, H / 2, s * D / 2, { r: 0.004 }); c.box(0.012, H, D, C, s * W / 2, H / 2, 0, { r: 0.004 }); c.box(0.09, 0.008, D, C, s * (W / 2 + 0.038), H - 0.018, 0, { rz: -s * 0.5, r: 0.003 }); }
      box = new THREE.Group(); box.add(c.build()); box.position.copy(B); e.group.add(box); box.traverse(o => { if (o.isMesh) e.surfaces.push(o); });
      for (const s of [[W, H, 0.02, 0, H / 2, D / 2], [W, H, 0.02, 0, H / 2, -D / 2], [0.02, H, D, W / 2, H / 2, 0], [0.02, H, D, -W / 2, H / 2, 0], [W, 0.02, D, 0, 0.01, 0]]) { e.solid(s[0], s[1], s[2], B.x + s[3], B.y + s[4], B.z + s[5]); e.surfaces.pop(); }
      const z = D / 2 + 0.008, mark = (n, fn) => { const q = new Kit(); fn(q); marks[n] = q.build(); marks[n].visible = false; box.add(marks[n]); };
      mark('stampStar', q => { for (let i = 0; i < 5; i++) q.cyl(0.0005, 0.02, 0.044, 0xe8335a, 0.1 + Math.sin(i * 1.2566) * 0.018, 0.065 + Math.cos(i * 1.2566) * 0.018, z, { rz: -i * 1.2566, sz: 0.2, seg: 6 }); q.ring(0.048, 0.004, 0xe8335a, 0.1, 0.065, z, { rx: 0 }); });
      mark('stampMoon', q => { q.ring(0.024, 0.01, 0x3a7dff, 0.1, 0.065, z, { rx: 0, rz: 0.9, arc: 4.2, sz: 0.5 }); q.ring(0.048, 0.004, 0x3a7dff, 0.1, 0.065, z, { rx: 0 }); });
      mark('stampLeaf', q => { q.ball(0.03, 0x37b24d, 0.1, 0.065, z, { sx: 0.55, sz: 0.2, rz: -0.6 }); q.cyl(0.003, 0.003, 0.07, 0x2b8a3e, 0.1, 0.06, z + 0.002, { rz: -0.6, seg: 6 }); q.ring(0.048, 0.004, 0x37b24d, 0.1, 0.065, z, { rx: 0 }); });
      for (const [n, col] of [['ribbonGold', 0xffc21a], ['ribbonPink', 0xff5fa8]]) mark(n, q => { for (const s of [-1, 1]) { q.box(0.034, H + 0.004, 0.006, col, -0.06, H / 2, s * z, { r: 0.002, m: 'gloss' }); q.ring(0.026, 0.009, col, -0.06 + s * 0.028, H - 0.02, z + 0.006, { rx: 0, m: 'gloss', sy: 0.7 }); } q.ball(0.013, col, -0.06, H - 0.02, z + 0.01, { m: 'gloss' }); });
    },
    order(rank, n) { const c = n === 0 && rank === 0 ? 1 : Math.min(4, 1 + Math.floor(Math.random() * (1.5 + rank * 0.8 + n * 0.3))); return { goods: Array.from({ length: c }, () => one(GOODS)), stamp: one(STAMPS), ribbon: (rank > 0 || n > 1) && Math.random() < 0.55 ? one(RIBBONS) : null }; },
    rows: o => [...Object.entries(o.goods.reduce((m, g) => (m[g] = (m[g] || 0) + 1, m), {})).map(([g, n]) => ({ css: ITEMS[g].css, text: `${n} x ${ITEMS[g].name}`, wide: 60 })), { css: ITEMS[o.stamp].css, text: ITEMS[o.stamp].name, wide: 60 }, ...(o.ribbon ? [{ css: ITEMS[o.ribbon].css, text: ITEMS[o.ribbon].name, wide: 60 }] : [])],
    arrive: clear,
    judge(o) {
      const got = inside.filter(Boolean).map(i => i.type); if (!got.length) return null; const m = [], want = [...o.goods]; for (const g of got) { const i = want.indexOf(g); i >= 0 ? want.splice(i, 1) : m.push(`Who ordered a ${ITEMS[g].name.toLowerCase()}?`); }
      want.forEach(g => m.unshift(`You forgot a ${ITEMS[g].name.toLowerCase()}!`)); if (stamp !== o.stamp) m.push(stamp ? 'Wrong stamp! It will go to the sun!' : 'No stamp? It will never arrive!'); if (ribbon !== o.ribbon) m.push(!o.ribbon ? 'Fancy ribbon. Did not ask.' : ribbon ? 'Wrong ribbon!' : 'Where is my ribbon?'); return m;
    },
    deliver(to) { inside.forEach((it, i) => { if (it) flyTo(it, to, 0.05); inside[i] = null; }); fly = 0; this.to = to; },
    canGrab: it => inside.includes(it), onTake(it) { const i = inside.indexOf(it); if (i >= 0) inside[i] = null; },
    snap(it) {
      const p = it.mesh.position, i = inside.indexOf(null); if (fly >= 0 || i < 0 || !GOODS.includes(it.type) || Math.abs(p.x - B.x) > W / 2 || Math.abs(p.z - B.z) > D / 2 || p.y < Y || p.y > Y + 0.32) return false;
      dock(it); inside[i] = it; p.set(B.x + SLOT[i][0], Y + 0.016 + it.def.h / 2, B.z + SLOT[i][1]); it.mesh.rotation.set(0, Math.random() - 0.5, 0); return true;
    },
    update(dt) {
      if (fly >= 0) { fly += dt; const u = Math.min(1, fly * 2.2); box.position.lerpVectors(B, this.to, u); box.position.y += Math.sin(u * Math.PI) * 0.25; box.scale.setScalar(fly < 1.6 ? Math.max(0.001, 1 - u) : Math.min(1, (fly - 1.6) * 4)); if (fly >= 1.6) { if (stamp || ribbon) clear(); box.position.copy(B); if (fly > 1.9) { fly = -1; box.scale.setScalar(1); } } return; }
      for (const it of items) if (it.state === 'held' && (it.def.stamp || it.def.ribbon)) {
        const p = it.mesh.position, near = Math.abs(p.x - B.x) < W / 2 + 0.05 && Math.abs(p.z - B.z) < D / 2 + 0.06 && p.y < Y + H + it.def.h / 2 + 0.07;
        if (near && !it.used) { it.used = true; const st = it.def.stamp; if ((st ? stamp : ribbon) !== it.type) { if (st) { STAMPS.forEach(s => { marks[s].visible = s === it.type; }); stamp = it.type; } else { RIBBONS.forEach(s => { marks[s].visible = s === it.type; }); ribbon = it.type; } sfx.plop(); buzzItem(it, 0.8, 60); puff(p, it.def.stamp || it.def.ribbon, 8, { speed: 0.4 }); } } else if (!near) it.used = false;
      }
    },
  });
};
