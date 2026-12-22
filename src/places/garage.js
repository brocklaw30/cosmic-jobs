// Planet Rustorb: flying saucer mechanic
import * as THREE from 'three';
import { makeJob, one, items, Y } from './job.js';
import { Kit, MATS } from '../kit.js';
import { ITEMS } from '../items.js';
import { dock, spawn, puff, removeItem, buzzItem } from '../core.js';
import { sfx, sfx2 } from '../audio.js';

const PARTS = ['battery', 'bulb', 'coil', 'thruster', 'dish'], SPOTS = [[-0.29, 0.115, 0.39], [0, 0.115, 0.485], [0.29, 0.115, 0.39]], NAMES = ['Left', 'Middle', 'Right'];
const HULLS = [0xc9ccda, 0xf0e2c0, 0xb9d9c8];
const v = new THREE.Vector3();

export default env => {
  const sock = [null, null, null]; let ship, hull, stream, mud = [], dents = [], fuel = 0, paint = null, paintT = 0, body, hullC = new THREE.Color(), api, scrubT = 0;
  const at = i => v.set(...SPOTS[i]).add(ship.position);
  const put = (i, it) => { dock(it); sock[i] = it; it.mesh.position.copy(at(i)); it.mesh.position.y += it.def.h / 2 - 0.01; it.mesh.rotation.set(0, 0, 0); };
  return makeJob(env, {
    id: 'garage', title: 'SAUCER GARAGE', front: false, bell: [0.52, -0.2], vehicle: true, size: 0.6, emptyLine: 'Hello? Fix my saucer!', welcome: 'Welcome to the Saucer Garage! Pull out broken parts, plug in what they ask for, then ring the bell.',
    posters: [{ big: 'IF IT FLIES, WE TRIES', small: 'No refunds. No survivors. No problem.', bg: '#3f4a8f' }, { big: 'DAYS SINCE LAST EXPLOSION: 0', small: 'New record!', bg: '#ffb52e', fg: '#2d2740' }],
    theme: { base: 0x4a6fd6, top: 0xd9dcea, trim: 0xffb52e, metal: 0x8f94ab, wall: 0x6f86c9, wall2: 0x7f97da, roof: 0x3f4a8f, awn: 0xffb52e, tileA: 0x8b90a8, tileB: 0x9da2ba, dark: 0x2d2740 },
    world: { mid: 0x8a3a5a, nebA: 0xff8a3a, nebB: 0xffd070, neb: 0.4, cloud: 0.9, sun: 0xffe0a0, sunDir: [0.5, 0.2, -0.84], seed: 9, rimA: 0xffa050, rimB: 0x6ac8ff, crystal: 0xffb040, motes: { color: 0xffe0b0, size: 0.05, fall: -0.05, sway: 1.1, n: 200 }, top: 0x2a1648, low: 0xffa04a, ground: 0xc2693c, ground2: 0x86403c, moons: [[8, 0xffe2a8, 38, 38, -90], [4, 0xd98a6a, -46, 30, -80, 0xe9c08a]], props: k => {
      for (let i = 0; i < 24; i++) { const a = i * 2.4, d = 6.5 + i * 0.9, x = Math.cos(a) * d, z = Math.sin(a) * d - 3, s = 0.8 + (i * 7 % 5) * 0.3; if (Math.abs(x) < 3.4 && z > -4.5) continue;
        k.at(x, 0, z, a, s, () => { if (i % 3 === 0) { k.lathe([[0.9, 0], [0.75, 0.6], [0.5, 1.2], [0.62, 1.7], [0.45, 2.1], [0.0001, 2.2]], 0xc46a3a, 0, -0.1, 0, { seg: 9 }); k.lathe([[0.72, 0.62], [0.68, 0.85], [0.6, 0.95]], 0xe89a5c, 0, -0.1, 0, { seg: 9 }); } else if (i % 3 === 1) { k.ring(0.5, 0.14, 0x8f94ab, 0, 0.35, 0, { rx: 0.4, m: 'gloss', seg: 16 }); for (let j = 0; j < 8; j++) k.box(0.18, 0.18, 0.2, 0x8f94ab, Math.cos(j * 0.785) * 0.66, 0.35 + Math.sin(j * 0.785) * 0.6, -Math.sin(j * 0.785) * 0.27, { seg: 1, rz: j * 0.785 }); } else { k.box(0.7, 0.4, 0.5, 0x4a6fd6, 0, 0.15, 0, { ry: 0.4, rz: 0.2 }); k.cyl(0.2, 0.2, 0.6, 0xffb52e, 0.4, 0.2, 0.3, { rx: 1.4, m: 'gloss' }); k.lathe([[0.5, 0], [0.3, 0.12], [0.0001, 0.2]], 0xc9ccda, -0.4, 0.3, 0.2, { rx: 0.7, m: 'gloss' }); } }); } } },
    setup(e, a) {
      api = a; const k = e.kit;
      // landing rail with hazard stripes
      k.box(0.86, 0.1, 0.09, 0xffb52e, 0, 0.77, -0.42, { r: 0.03 }); for (let i = 0; i < 5; i++) k.box(0.06, 0.104, 0.094, 0x2d2740, -0.32 + i * 0.16, 0.77, -0.42, { r: 0.01 }); for (const s of [-1, 1]) k.cyl(0.035, 0.045, 0.75, 0x8f94ab, s * 0.36, 0.37, -0.42, { m: 'gloss' });
      k.puck(0.75, 0.06, 0x59617d, 0, 0.03, -1.15); k.ring(0.66, 0.02, 0x6cf5ff, 0, 0.062, -1.15, { m: 'glow', seg: 40 });
      [...PARTS, 'duck'].forEach((t, i) => e.bin(t, i % 2 ? 0.84 : 0.57, Y, 0.09 + (i >> 1) * 0.28, { tray: 0xffb52e }));
      e.bin('sponge', -0.6, Y, -0.16, { tray: 0x4fbcf5, side: 'l', count: 1, w: 0.24, d: 0.22 }); ['sprayPink', 'sprayBlue', 'sprayGreen'].forEach((t, i) => e.bin(t, -0.57, Y, 0.1 + i * 0.17, { w: 0.18, d: 0.15, tray: 0x8a5cf0, side: 'l' }));
      // toolbox and wrench rack
e.bin('hammer', -0.85, Y, 0.1, { w: 0.2, d: 0.2, tray: 0xe8335a, side: 'l', label: 'Hammer' }); e.bin('fuel', -0.85, Y, 0.38, { w: 0.2, d: 0.2, tray: 0x7a3cff, side: 'l' }); for (let i = 0; i < 4; i++) { k.box(0.02, 0.2, 0.035, 0xc9ccda, -0.972, 1.2, -0.1 + i * 0.2, { m: 'gloss', r: 0.006 }); k.ring(0.032, 0.011, 0xc9ccda, -0.972, 1.32, -0.1 + i * 0.2, { rx: 0, ry: Math.PI / 2, arc: 4.6, m: 'gloss' }); } k.box(0.02, 0.4, 0.9, 0x3f4a8f, -0.985, 1.26, 0.2);
      // the saucer
      ship = new THREE.Group(); hull = new Kit().lathe([[0.0001, -0.16], [0.3, -0.13], [0.57, -0.035], [0.62, 0], [0.61, 0.025], [0.48, 0.105], [0.36, 0.16], [0.3, 0.2], [0.27, 0.2], [0.26, 0.05]], 0xffffff, 0, 0, 0, { m: 'gloss', seg: 48 }).build().children[0];
      hull.material = MATS.gloss.clone(); hull.userData.ownMat = true; ship.add(hull);
      const d = new Kit(); d.ring(0.62, 0.02, 0xffb52e, 0, 0.004, 0, { m: 'gloss', seg: 48 }); d.ring(0.285, 0.02, 0x3d3560, 0, 0.2, 0, { m: 'gloss' }); d.puck(0.26, 0.04, 0x2d2740, 0, 0.07, 0); for (let i = 0; i < 16; i++) d.ball(0.02, i % 2 ? 0x6cf5ff : 0xffe45c, Math.cos(i * 0.3927 + 0.2) * 0.59, -0.035, Math.sin(i * 0.3927 + 0.2) * 0.59, { m: 'glow', seg: 8, seg2: 6 }); d.lathe([[0.2, -0.22], [0.3, -0.13]], 0x3d3560, 0, 0, 0); d.puck(0.16, 0.03, 0x6cf5ff, 0, -0.2, 0, { m: 'glow' });
      for (const [x, y, z] of SPOTS) { d.puck(0.062, 0.03, 0x2d2740, x, y - 0.008, z, { m: 'gloss' }); d.ring(0.058, 0.008, 0xffd23f, x, y + 0.008, z, { m: 'gloss' }); } d.puck(0.045, 0.03, 0x7a3cff, 0.5, 0.085, 0.16, { m: 'gloss' }); d.ring(0.034, 0.007, 0x6cf5ff, 0.5, 0.102, 0.16, { m: 'glow' }); ship.add(d.build()); stream = new Kit().cyl(0.008, 0.008, 1, 0x6cf5ff, 0, 0, 0, { m: 'glow', seg: 8 }).build(false); stream.visible = false; e.group.add(stream); ship.position.set(6, 1, -1.02); e.group.add(ship);
      body = e.solid(1.05, 0.22, 0.95, 0, 50, 0); e.surfaces.pop(); e.surfaces.push(hull);
    },
    order(rank, n, who) {   // each regular breaks things in their own way
      let c = Math.min(3, 1 + Math.floor(Math.random() * (1.2 + rank * 0.6 + n * 0.3))); if (who === 'gort') c = 3; if (who === 'plip') c = 1;
      const love = { morb: 'bulb', vex: 'thruster', tik: 'coil', zib: 'duck', oola: 'dish' }[who], late = rank > 0 || n > 0, paints = ['sprayPink', 'sprayBlue', 'sprayGreen'], parts = [null, null, null];
      [0, 1, 2].sort(() => Math.random() - 0.5).slice(0, c).forEach((i, j) => { parts[i] = love && (j === 0 || who === 'vex') ? love : one(PARTS); });
      return { parts, keep: [0, 1, 2].map(() => one(PARTS)), mud: who === 'dod' || (who !== 'plip' && late && Math.random() < 0.3), dent: who === 'krog' || who === 'gort' || (who !== 'plip' && late && Math.random() < 0.3), fuel: who === 'vex' || (who !== 'plip' && late && Math.random() < 0.3), paint: who === 'zib' || who === 'oola' ? 'sprayPink' : who === 'morb' ? 'sprayBlue' : rank > 0 && who !== 'plip' && Math.random() < 0.3 ? one(paints) : null, hull: one(HULLS) };
    },
    rows: o => [...o.parts.map((p, i) => p ? { type: p, css: ITEMS[p].css, text: `${NAMES[i]}: ${ITEMS[p].name}`, wide: 60 } : { css: '#e6e1f5', text: `${NAMES[i]}: leave it`, wide: 60 }), ...(o.mud ? [{ css: '#8a5a34', text: 'Scrub off mud', wide: 60 }] : []), ...(o.dent ? [{ css: '#8f94ab', text: 'Hammer the dents', wide: 60 }] : []), ...(o.fuel ? [{ css: '#6cf5ff', text: 'Fill with star fuel', wide: 60 }] : []), ...(o.paint ? [{ css: ITEMS[o.paint].css, text: `Paint: ${ITEMS[o.paint].name.split(' ')[0]}`, wide: 60 }] : [])],
    arrive(o) {
      paint = null; paintT = 0; hull.material.color.set(o.hull); hullC.set(o.hull); mud.forEach(m => m.m.removeFromParent()); mud = []; dents.forEach(m => m.removeFromParent()); dents = []; fuel = 0; if (o.dent) [[-0.4, 0.33], [0.13, 0.4], [0.42, 0.3]].forEach(([x, z], i) => { const m = new Kit().ball(0.055, 0x4a4658, 0, 0, 0, { sy: 0.22 }).ball(0.03, 0x2d2a38, 0, 0.007, 0, { sy: 0.2 }).box(0.09, 0.006, 0.01, 0x2d2a38, 0, 0.012, 0, { ry: i }).box(0.06, 0.006, 0.008, 0x2d2a38, 0.02, 0.012, 0.01, { ry: i + 1.2 }).build(); m.position.set(x, 0.12 - (i === 1 ? -0.01 : 0), z); ship.add(m); dents.push(m); });
      o.parts.forEach((p, i) => put(i, spawn(p ? 'broken' : o.keep[i], at(i).clone())));
      if (o.mud) [[-0.52, 0.17], [-0.14, 0.52], [0.16, 0.51], [0.51, 0.2]].forEach(([x, z], i) => { const m = new Kit().ball(0.062, 0x7a4a28, 0, 0, 0, { sy: 0.3 }).ball(0.036, 0x6a3e20, 0.05, 0, 0.018, { sy: 0.35 }).ball(0.03, 0x8a5a34, -0.045, 0.004, -0.02, { sy: 0.35 }).build(); m.position.set(x, 0.08, z); m.rotation.y = i * 2; ship.add(m); mud.push({ m, hp: 1 }); });
    },
    follow(a, t) {   // the driver sits in the saucer
      const bob = Math.sin(t * 2) * 0.006; const S = api.S, q = S.phase === 'leaving' ? a.position.x / 3.8 : 0, good = S.perfect;
      ship.position.set(a.position.x, 1 + bob + (good ? q * 2.2 + Math.sin(q * 9) * 0.35 : Math.sin(t * 25) * 0.03 + q * 0.3), -1.02 - (good ? q * 1.5 : 0)); ship.rotation.set(0, good ? q * 14 : 0, q ? (good ? -q * 0.7 : Math.sin(t * 13) * 0.22) : 0); a.rotation.z = ship.rotation.z;
      if (q > 0) puff(v.copy(ship.position).setY(ship.position.y - 0.2), good ? [0x6cf5ff, 0xffe45c, 0xff5fa8] : [0x333333, 0x666666, 0xff5a2a], good ? 2 : 1, { speed: 0.3, up: -0.4, size: 0.035 }); a.position.y = ship.position.y + 0.06; a.position.z = ship.position.z;
      sock.forEach((it, i) => { if (it) { it.mesh.position.copy(at(i)); it.mesh.position.y += it.def.h / 2 - 0.01; } }); body.position.set(0, ['chat', 'reply', 'waiting'].includes(api.S.phase) ? 1 : 50, -1.02);
    },
    judge(o) {
      const m = []; [0, 1, 2].forEach(i => { const want = o.parts[i] || o.keep[i], got = sock[i]?.type; if (got !== want) m.push(!got ? `The ${NAMES[i].toLowerCase()} socket is empty!` : got === 'broken' ? 'That part is still broken!' : `Wrong part on the ${NAMES[i].toLowerCase()}!`); });
      if (mud.length) m.push('It is still muddy!'); if (dents.length) m.push('I can still see a dent!'); if (o.fuel && fuel < 1) m.push('The tank is empty!'); if (o.paint && paint !== o.paint) m.push(paint ? 'Wrong color!' : 'You forgot the paint job!'); if (!o.paint && paint) m.push('I liked the old color!'); return m;
    },
    exit() { sfx2.spray(false); sfx.pour(false); },
    effects: () => ['bounce'],
    deliver() { sfx2.zap(); }, left() { sock.forEach((it, i) => { if (it) removeItem(it); sock[i] = null; }); ship.position.x = 6; },
    canGrab: it => sock.includes(it) && api.S.phase === 'waiting', onTake(it) { const i = sock.indexOf(it); if (i >= 0) { sock[i] = null; if (it.type === 'broken') { sfx2.zap(); puff(it.mesh.position, [0xffe45c, 0xffffff, 0xff8a3a], 12, { speed: 0.7, grav: 2 }); } } },
    hover(it, p) { SPOTS.forEach((s, i) => { if (!sock[i] && (PARTS.includes(it.type) || it.type === 'duck') && Math.hypot(p.x - at(i).x, p.z - v.z) < 0.09) p.set(v.x, v.y + it.def.h / 2 + 0.03, v.z); }); },
    snap(it) {
      if (api.S.phase !== 'waiting' || !(PARTS.includes(it.type) || it.type === 'duck' || it.type === 'broken')) return false; const p = it.mesh.position;
      for (let i = 0; i < 3; i++) if (!sock[i]) { at(i); if (Math.hypot(p.x - v.x, p.z - v.z) < 0.1 && Math.abs(p.y - v.y - 0.05) < 0.15) { put(i, it); puff(p, 0x6cf5ff, 8, { speed: 0.4 }); return true; } } return false;
    },
    update(dt) {
      let spraying = false, pour = false; scrubT -= dt; stream.visible = false; if (api.S.phase !== 'waiting') { sfx2.spray(false); sfx.pour(false); return; }
      for (const it of items) if (it.state === 'held') {
        const p = it.mesh.position;
        if (it.type === 'hammer') { const hit = dents.find(m => m.getWorldPosition(v).distanceTo(p) < 0.15); if (hit && !it.hit) { it.hit = true; dents.splice(dents.indexOf(hit), 1); puff(hit.getWorldPosition(v), [0xffe45c, 0xffffff], 14, { speed: 0.8, grav: 2 }); hit.removeFromParent(); sfx2.bonk(); buzzItem(it, 1, 90); api.S.alien.userData.squash = 0.4; } else if (!hit) it.hit = false; }
        if (it.type === 'fuel' && fuel < 1 && api.S.order.fuel) { v.set(0.5, 0.1, 0.16).add(ship.position); if (Math.hypot(p.x - v.x, p.z - v.z) < 0.13 && p.y > v.y) { fuel = Math.min(1, fuel + dt / 1.6); pour = true; const l = Math.max(0.02, p.y - v.y); stream.visible = true; stream.scale.y = l; stream.position.set(v.x, v.y + l / 2, v.z); buzzItem(it, 0.15, 20); if (fuel >= 1) { sfx.ding(); puff(v, 0x6cf5ff, 14, { speed: 0.5 }); } } }
        if (it.type === 'sponge') for (const m of [...mud]) if (m.m.getWorldPosition(v).distanceTo(p) < 0.12) { m.hp -= dt * 2.2; m.m.scale.setScalar(Math.max(0.05, m.hp)); if (scrubT <= 0) { scrubT = 0.09; sfx2.scrub(); buzzItem(it, 0.3, 25); puff(p, [0xffffff, 0xd0f4ff], 2, { speed: 0.2 }); } if (m.hp <= 0) { m.m.removeFromParent(); mud.splice(mud.indexOf(m), 1); sfx.ding(); } }
        if (it.def.paint && Math.hypot(p.x - ship.position.x, p.z - ship.position.z) < 0.72 && Math.abs(p.y - 1.15) < 0.3) { spraying = true; buzzItem(it, 0.15, 20); if (this.can !== it.type) { this.can = it.type; paintT = 0; } paintT += dt; hull.material.color.lerp(new THREE.Color(it.def.paint), dt * 2.5); if (paintT > 1.3 && paint !== it.type) { paint = it.type; sfx.ding(); hull.material.color.set(it.def.paint); } if (Math.random() < dt * 25) puff(v.copy(p).add(new THREE.Vector3(0, 0.06, -0.06)), it.def.paint, 1, { speed: 0.35, up: -0.1, size: 0.02, life: 0.6 }); }
      }
      sfx2.spray(spraying); sfx.pour(pour);
    },
  });
};
