// Planet Medulla: alien doctor (no licence required)
import * as THREE from 'three';
import { makeJob, one, items, Y } from './job.js';
import { Kit } from '../kit.js';
import { ITEMS } from '../items.js';
import { dock, spawn, puff, removeItem, flyTo, buzzItem } from '../core.js';
import { sfx, sfx2, babble } from '../audio.js';

const ORGANS = ['heart', 'brain', 'tummy', 'lungs', 'eyeball', 'funnybone', 'gizmo'], JUNK = ['broken', 'duck', 'sock', 'toot', 'cactus', 'donut'], SHOTS = ['shotGrow', 'shotShrink', 'shotGiggle'];
const SLOTS = [-0.23, 0, 0.23].map(x => new THREE.Vector3(x, Y + 0.05, -0.62)), NAMES = ['Left', 'Middle', 'Right'], PAD = new THREE.Vector3(-0.2, Y + 0.42, -0.66), PORT = new THREE.Vector3(0.22, Y + 0.42, -0.66), TRAY = new THREE.Vector3(-0.42, Y + 0.014, -0.42);
const TAPS = [['r', 0xff3b4e], ['y', 0xffd21f], ['b', 0x2f8bff]].map(([k, c], i) => ({ k, c, p: new THREE.Vector3(-0.88 + i * 0.15, Y + 0.27, -0.58) }));
export const POTIONS = { r: ['Red', 0xff3b4e], y: ['Yellow', 0xffd21f], b: ['Blue', 0x2f8bff], ry: ['Orange', 0xff8a1f], by: ['Green', 0x3fcf5a], br: ['Purple', 0x9b3fe0], bry: ['Sludge', 0x6b5030] };
const LOVE = { zib: { o: 'funnybone', s: 'shotGiggle', p: 'ry' }, morb: { o: 'heart', p: 'br' }, gort: { o: 'heart', s: 'shotGrow', z: 1 }, plip: { o: 'funnybone', s: 'shotGiggle' }, vex: { o: 'lungs', z: 1 }, dod: { o: 'eyeball', p: 'by' }, bleep: { o: 'eyeball' }, oola: { o: 'tummy', p: 'ry' }, krog: { o: 'tummy', s: 'shotShrink' }, tik: { o: 'gizmo', z: 1 } };

export default env => {
  const slot = [null, null, null]; let potion = null, api, zaps = 0, shot = null, jet, screenT = 0, heartRing;
  const put = (i, it) => { dock(it); slot[i] = it; it.mesh.position.copy(SLOTS[i]); it.mesh.position.y += it.def.h / 2; it.mesh.rotation.set(0, 0, 0); };
  return makeJob(env, {
    id: 'clinic', title: 'ALIEN CLINIC', bell: [0.56, -0.47], lift: 0.12, emptyLine: 'Doctor? You did not do anything yet.', welcome: 'You are the doctor now! Pull the junk out of them, put the right bits in. Try not to keep any spares.',
    posters: [{ big: 'YOU HAVE 3 HEARTS. USE THEM.', small: 'Spares sold separately', bg: '#e8335a' }, { big: 'LAUGHTER IS THE BEST MEDICINE', small: 'It is also the cheapest medicine we have', bg: '#3fae8a' }],
    theme: { base: 0x4fc4c4, top: 0xf7fbff, trim: 0xff5fa8, metal: 0xd4dcea, wall: 0xbfeee6, wall2: 0xd4f6f0, roof: 0x2f9aa8, awn: 0xff5fa8, tileA: 0xf7fbff, tileB: 0x9fe0dc, dark: 0x25405a },
    world: { mid: 0x1c6a78, nebA: 0x4fffb0, nebB: 0xff8ad0, neb: 0.5, cloud: 0.6, aurora: 0.35, sun: 0xd8ffe0, seed: 21, rimA: 0xff8ad0, rimB: 0x7affd8, crystal: 0xff9ae0, motes: { color: 0xa8ffd8, color2: 0xffb0e0, size: 0.085, fall: 0.07, sway: 0.7, n: 150 }, top: 0x08263e, low: 0x58d8a8, ground: 0x46b394, ground2: 0x2a7c86, moons: [[10, 0xffa8c8, -40, 34, -90, 0xffffff], [5, 0xc4b0ff, 38, 38, -80]], props: k => {
      for (let i = 0; i < 26; i++) { const a = i * 2.4, d = 6 + i * 0.9, x = Math.cos(a) * d, z = Math.sin(a) * d - 3, s = 0.8 + (i * 7 % 5) * 0.35; if (Math.abs(x) < 3.2 && z > -4) continue;
        k.at(x, 0, z, a, s, () => { if (i % 3 === 0) { k.pill(0.32, 0.55, 0xffffff, 0, 0.6, 0, { m: 'gloss' }); k.dome(0.325, i % 2 ? 0xff5fa8 : 0x4fbcf5, 0, 0.88, 0, { m: 'gloss' }); k.cyl(0.325, 0.325, 0.28, i % 2 ? 0xff5fa8 : 0x4fbcf5, 0, 0.75, 0, { m: 'gloss' }); } else if (i % 3 === 1) { for (let j = 0; j < 6; j++) { k.cyl(0.04, 0.07, 0.7 + j * 0.12, 0xff9ac8, (j - 2.5) * 0.16, 0.35, (j % 2) * 0.2); k.ball(0.11, 0xffd0e4, (j - 2.5) * 0.16, 0.75 + j * 0.06, (j % 2) * 0.2); } } else { k.ball(0.5, 0xffa8c8, -0.2, 0.2, 0, { sy: 0.8 }); k.ball(0.45, 0xff8ab4, 0.25, 0.25, 0.1, { sy: 0.8 }); for (let j = 0; j < 5; j++) k.ring(0.16, 0.05, 0xff9ac0, (j - 2) * 0.2, 0.55, 0, { rx: 0.4, ry: j, seg: 12 }); } }); } } },
    setup(e, a) {
      api = a; const k = e.kit;
      // the body pod: customer stands behind it, their insides are in front of you
      k.box(0.86, 0.04, 0.34, 0x2f9aa8, 0, Y + 0.02, -0.68, { m: 'gloss' }); k.box(0.86, 0.06, 0.34, 0xf7fbff, 0, Y + 0.38, -0.7, { m: 'gloss' }); for (const s of [-1, 1]) k.box(0.07, 0.4, 0.34, 0xf7fbff, s * 0.4, Y + 0.2, -0.7, { m: 'gloss' }); k.box(0.76, 0.34, 0.03, 0xff9ab8, 0, Y + 0.2, -0.85); for (let i = 0; i < 6; i++) k.pill(0.014, 0.18, 0xe86a94, -0.3 + i * 0.12, Y + 0.24, -0.832, { rz: (i - 2.5) * 0.12 }); e.solid(0.86, 0.04, 0.34, 0, Y + 0.02, -0.68); const back = e.solid(0.8, 0.4, 0.06, 0, Y + 0.2, -0.87); e.surfaces.splice(e.surfaces.indexOf(back.mesh), 1);
      for (const s of SLOTS) { k.puck(0.075, 0.016, 0x25405a, s.x, s.y - 0.008, s.z, { m: 'gloss' }); k.ring(0.07, 0.006, 0x9dff3a, s.x, s.y + 0.001, s.z, { m: 'glow' }); }
      k.puck(0.09, 0.02, 0x25405a, PAD.x, PAD.y, PAD.z); k.puck(0.075, 0.024, 0xffd21f, PAD.x, PAD.y, PAD.z, { m: 'gloss' }); k.box(0.02, 0.006, 0.05, 0x25405a, PAD.x - 0.008, PAD.y + 0.013, PAD.z - 0.015, { ry: -0.5, r: 0.002 }); k.box(0.02, 0.006, 0.05, 0x25405a, PAD.x + 0.008, PAD.y + 0.013, PAD.z + 0.015, { ry: -0.5, r: 0.002 }); e.labels.add('ZAP HERE', 0.16, 0.042, '#25405a', '#ffd21f', PAD.x, Y + 0.38, -0.528);
      k.puck(0.07, 0.03, 0xff5fa8, PORT.x, PORT.y, PORT.z, { m: 'gloss' }); k.puck(0.04, 0.034, 0x25405a, PORT.x, PORT.y, PORT.z); e.labels.add('SHOTS HERE', 0.18, 0.042, '#fff', '#ff5fa8', PORT.x, Y + 0.38, -0.528); e.solid(0.86, 0.06, 0.3, 0, Y + 0.38, -0.7);
      // potion taps
      k.box(0.46, 0.4, 0.12, 0x25405a, -0.73, Y + 0.2, -0.76, { m: 'gloss' }); e.solid(0.46, 0.4, 0.12, -0.73, Y + 0.2, -0.76); for (const t of TAPS) { k.cyl(0.055, 0.055, 0.16, t.c, t.p.x, Y + 0.5, -0.76, { m: 'glow' }); k.dome(0.058, 0xf7fbff, t.p.x, Y + 0.58, -0.76); k.box(0.035, 0.035, 0.18, 0xd4dcea, t.p.x, t.p.y + 0.04, -0.65, { m: 'gloss' }); k.cyl(0.013, 0.011, 0.04, 0xd4dcea, t.p.x, t.p.y + 0.01, t.p.z, { m: 'gloss' }); k.ball(0.022, t.c, t.p.x, t.p.y + 0.075, -0.62, { m: 'gloss' }); k.puck(0.05, 0.01, 0x25405a, t.p.x, Y + 0.005, t.p.z); } e.labels.add('POTIONS', 0.2, 0.05, '#fff', '#25405a', -0.73, Y + 0.06, -0.698);
      k.puck(0.058, 0.014, 0xff5fa8, TRAY.x, Y + 0.007, TRAY.z); k.ring(0.043, 0.003, 0xffffff, TRAY.x, Y + 0.014, TRAY.z); e.labels.add('POTION', 0.1, 0.03, '#fff', '#ff5fa8', TRAY.x + 0.11, Y + 0.003, TRAY.z + 0.02, -Math.PI / 2);
      jet = new Kit().cyl(0.006, 0.006, 1, 0xffffff, 0, 0, 0, { m: 'glow', seg: 8 }).build(false); jet.visible = false; e.group.add(jet);
      [...ORGANS, 'duck'].forEach((t, i) => e.bin(t, i % 2 ? 0.84 : 0.57, Y, -0.2 + (i >> 1) * 0.275, { tray: 0xff9ab8, count: 1 }));
      e.bin('flask', -0.57, Y, -0.2, { w: 0.2, d: 0.2, tray: 0x25405a, side: 'l' }); SHOTS.forEach((t, i) => e.bin(t, -0.57, Y, 0.04 + i * 0.21, { w: 0.2, d: 0.18, tray: 0xff5fa8, side: 'l' })); e.bin('paddle', -0.57, Y, 0.69, { w: 0.2, d: 0.2, tray: 0xffd21f, side: 'l' });
      // heart monitor and a skeleton friend
      k.box(0.3, 0.24, 0.16, 0xd4dcea, -0.85, Y + 0.14, 0.2, { ry: Math.PI / 2, m: 'gloss' }); k.box(0.012, 0.17, 0.22, 0x12241f, -0.766, Y + 0.15, 0.2); for (let i = 0; i < 9; i++) k.box(0.004, 0.008, 0.03, 0x9dff3a, -0.758, Y + 0.14 + [0, 0, 0.02, 0.06, -0.05, 0.02, 0, 0, 0][i], 0.29 - i * 0.0225, { m: 'glow', r: 0.001, rx: [0, 0, 0.7, 1, -1, 0.7, 0, 0, 0][i] });
      heartRing = new Kit().ball(0.03, 0xff3b6a, -0.014, 0, 0, { m: 'glow' }).ball(0.03, 0xff3b6a, 0.014, 0, 0, { m: 'glow' }).cyl(0.036, 0.001, 0.045, 0xff3b6a, 0, -0.03, 0, { m: 'glow' }).build(false); heartRing.position.set(-0.85, Y + 0.33, 0.2); heartRing.rotation.y = Math.PI / 2; e.group.add(heartRing);
      k.at(-0.85, Y, 0.6, 1.2, 1, () => { k.puck(0.07, 0.02, 0x25405a, 0, 0.01, 0); k.cyl(0.006, 0.006, 0.36, 0x8f94ab, 0, 0.2, -0.03); k.ball(0.055, 0xf7f3e4, 0, 0.36, 0, { sy: 1.15 }); k.box(0.05, 0.03, 0.05, 0xf7f3e4, 0, 0.305, 0.012); for (const s of [-1, 0, 1]) k.ball(0.014, 0x25405a, s * 0.026, 0.37 + (s ? 0 : 0.022), 0.047); for (let i = 0; i < 4; i++) k.ring(0.045 - i * 0.004, 0.005, 0xf7f3e4, 0, 0.255 - i * 0.026, 0, {}); k.cyl(0.05, 0.07, 0.03, 0xffd21f, 0, 0.425, 0); });
    },
    order(rank, n, who) {
      const L = LOVE[who], late = rank > 0 || n > 0, c = Math.min(3, 1 + Math.floor(Math.random() * (1.2 + rank * 0.5 + n * 0.25))), parts = [null, null, null], small = who === 'plip';
      [0, 1, 2].sort(() => Math.random() - 0.5).slice(0, small ? 1 : c).forEach((i, j) => { parts[i] = j === 0 ? L.o : one(ORGANS); });
      return { parts, keep: [0, 1, 2].map(() => one(ORGANS)), junk: [0, 1, 2].map(() => one(JUNK)), potion: L.p || (late && !small && Math.random() < 0.35 ? one(['r', 'y', 'b', 'ry', 'by', 'br']) : null), zap: L.z ? 2 + (Math.random() * 2 | 0) : late && !small && Math.random() < 0.25 ? 1 + (Math.random() * 3 | 0) : 0, shot: L.s || (late && Math.random() < 0.25 ? one(SHOTS) : null) };
    },
    rows: o => [...o.parts.map((p, i) => p ? { type: p, css: ITEMS[p].css, text: `${NAMES[i]}: ${ITEMS[p].name}`, wide: 60 } : { css: '#e6e1f5', text: `${NAMES[i]}: leave it`, wide: 60 }), ...(o.potion ? [{ css: '#' + POTIONS[o.potion][1].toString(16), text: `${POTIONS[o.potion][0]} potion`, wide: 60 }] : []), ...(o.zap ? [{ css: '#ffd21f', text: `Zap ${o.zap} time${o.zap > 1 ? 's' : ''}`, wide: 60 }] : []), ...(o.shot ? [{ css: ITEMS[o.shot].css, text: ITEMS[o.shot].name, wide: 60 }] : [])],
    arrive(o) { zaps = 0; shot = null; slot.forEach((it, i) => { if (it) removeItem(it); slot[i] = null; }); o.parts.forEach((p, i) => put(i, spawn(p ? o.junk[i] : o.keep[i], SLOTS[i]))); },
    left() { slot.forEach((it, i) => { if (it) removeItem(it); slot[i] = null; }); },
    judge(o) {
      const m = []; if (!potion && !zaps && !shot && o.parts.every((p, i) => !p || slot[i]?.type === o.junk[i])) return null;
      [0, 1, 2].forEach(i => { const want = o.parts[i] || o.keep[i], got = slot[i]?.type; if (got !== want) m.push(!got ? 'I feel... empty inside.' : !ORGANS.includes(got) ? `There is still a ${ITEMS[got].name.toLowerCase()} in me!` : `That ${ITEMS[got].name.toLowerCase()} is not mine!`); });
      const mix = potion ? [...potion.mix].sort().join('') : null; if (o.potion) { if (!mix) m.push('Where is my potion?'); else if (mix !== o.potion) m.push(`${POTIONS[mix]?.[0] || 'Empty'} potion? I am turning green!`); } else if (mix) m.push('I did not need a potion.');
      if (zaps !== o.zap) m.push(o.zap ? (zaps > o.zap ? 'TOO MANY ZAPS!' : 'I need more zap!') : 'Why did you ZAP me?!'); if (shot !== o.shot) m.push(o.shot ? (shot ? 'Wrong shot!' : 'You forgot my shot!') : 'I did not need a shot!'); return m;
    },
    effects: () => potion ? ['bubbles', 'spin'] : ['bounce'],
    deliver(to) { if (potion) flyTo(potion, to); potion = null; },
    canGrab: it => it === potion || (slot.includes(it) && api.S.phase === 'waiting'), onTake(it) { if (it === potion) potion = null; const i = slot.indexOf(it); if (i >= 0) { slot[i] = null; if (!ORGANS.includes(it.type)) { sfx.boing(); api.S.alien.userData.squash = 0.5; puff(it.mesh.position, 0x9dff3a, 10, { speed: 0.5, grav: 2 }); } } },
    hover(it, v, ray) {
      if (it.type === 'flask') { const off = t => ray.distanceToPoint(new THREE.Vector3(t.p.x, Y + 0.13, t.p.z)), t = [...TAPS].sort((a, b) => off(a) - off(b))[0]; if (off(t) < 0.11) v.set(t.p.x, Y + 0.11, t.p.z); else if (Math.hypot(v.x - TRAY.x, v.z - TRAY.z) < 0.11) v.set(TRAY.x, Y + 0.12, TRAY.z); }
      else if (ITEMS[it.type].shot || it.type === 'paddle') { const t = it.type === 'paddle' ? PAD : PORT; if (Math.hypot(v.x - t.x, v.z - t.z) < 0.13 && v.y > Y + 0.3) v.set(t.x, t.y + it.def.h / 2 + 0.01, t.z); }
      else SLOTS.forEach((s, i) => { if (!slot[i] && Math.abs(v.x - s.x) < 0.11 && Math.abs(v.z - s.z) < 0.24) v.set(s.x, s.y + it.def.h / 2 + 0.03, s.z); });
    },
    snap(it) {
      const p = it.mesh.position;
      if (it.type === 'flask') { if (potion || !it.mix?.length || Math.hypot(p.x - TRAY.x, p.z - TRAY.z) > 0.1 || p.y < Y || p.y > Y + 0.3) return false; dock(it); potion = it; p.set(TRAY.x, TRAY.y + it.def.h / 2, TRAY.z); it.mesh.quaternion.identity(); return true; }
      if (api.S.phase !== 'waiting' || !(ORGANS.includes(it.type) || JUNK.includes(it.type))) return false;
      for (let i = 0; i < 3; i++) if (!slot[i] && Math.abs(p.x - SLOTS[i].x) < 0.11 && Math.abs(p.z - SLOTS[i].z) < 0.15 && p.y > Y && p.y < Y + 0.34) { put(i, it); puff(p, 0xff5fa8, 8, { speed: 0.4 }); return true; } return false;
    },
    exit() { sfx.pour(false); },
    update(dt, t) {
      const beat = Math.max(0, Math.sin(t * 6)) ** 6; heartRing.scale.setScalar(1 + beat * 0.35); jet.visible = false; let pour = false; const A = api.S.alien; if (A && this.sizeTo && api.S.phase !== 'arriving') A.userData.size += (this.sizeTo - A.userData.size) * Math.min(1, dt * 5); if (api.S.phase === 'arriving') { this.sizeTo = 0; if (A) A.userData.size = 1; }
      for (const it of items) if (it.state === 'held') {
        const p = it.mesh.position;
        if (it.type === 'flask') for (const tap of TAPS) if (Math.hypot(p.x - tap.p.x, p.z - tap.p.z) < 0.08 && p.y < tap.p.y && p.y > Y) {
          it.mix ||= []; it.made = true; it.pour = it.tap === tap.k ? (it.pour || 0) + dt : 0; it.tap = tap.k; pour = true; buzzItem(it, 0.12, 20); jet.visible = true; const l = tap.p.y - p.y; jet.scale.y = l; jet.position.set(tap.p.x, tap.p.y - l / 2, tap.p.z);
          if (it.pour > 0.5 && !it.mix.includes(tap.k)) { it.mix.push(tap.k); const f = it.mesh.getObjectByName('juice'); f.visible = true; f.material.color.set(POTIONS[[...it.mix].sort().join('')][1]); sfx.ding(); puff(p, POTIONS[[...it.mix].sort().join('')][1], 10, { speed: 0.4 }); }
        }
        if (api.S.phase !== 'waiting') continue;
        const near = q => Math.hypot(p.x - q.x, p.z - q.z) < 0.11 && p.y - it.def.h / 2 < q.y + 0.06 && p.y > q.y - 0.05;
        if (it.type === 'paddle') { if (near(PAD)) { if (!it.hit) { it.hit = true; zaps++; sfx2.zap(); sfx2.bonk(); buzzItem(it, 1, 140); A.userData.squash = 1; A.userData.wave = 0.7; puff(PAD, [0xffe45c, 0xffffff, 0x6cf5ff], 22, { speed: 1.1 }); puff(new THREE.Vector3(0, 1.6, -1.3), 0xffe45c, 12, { speed: 0.9 }); api.bossSay(`Zap number ${zaps}! ${['Clear!', 'It twitched!', 'Again! Again!', 'Is that smoke?'][Math.min(3, zaps - 1)]}`, 0, 1.6); } } else it.hit = false; }
        if (it.def.shot) { if (near(PORT)) { if (!it.hit) { it.hit = true; shot = it.type; sfx.plop(); buzzItem(it, 0.8, 80); puff(PORT, it.def.css, 12, { speed: 0.6 }); this.sizeTo = { shotGrow: 1.28, shotShrink: 0.72, shotGiggle: 1 }[shot]; if (shot === 'shotGiggle') { this.giggle = 3; api.say('Hee hee HEE HAHAHA!', 2.2); } else (shot === 'shotGrow' ? sfx.boing : sfx2.shrink)(); } } else it.hit = false; }
      }
      if (this.giggle > 0) { this.giggle -= dt; if (A && A.userData.squash < 0.1) { A.userData.squash = 0.6; babble(2.1, 3); } }
      sfx.pour(pour);
    },
  });
};
