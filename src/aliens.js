// Aliens: customers, the boss, the shopkeeper, and you.
import * as THREE from 'three';
import { Kit } from './kit.js';

export const COLORS = [['Lime', 0x86d94e], ['Bubblegum', 0xff86bf], ['Sky', 0x4fbcf5], ['Tangerine', 0xff9a3a], ['Grape', 0xa67cf5], ['Lemon', 0xf5dc3f], ['Mint', 0x4fd9b0], ['Coral', 0xff6f61], ['Solid gold', 0xe8a80c, 'gold']];
export const BODIES = [['Bean', 1.5, [0.17, 0.27, 0.29, 0.28, 0.27, 0.25, 0.22]], ['Pear', 1.45, [0.24, 0.36, 0.36, 0.29, 0.23, 0.22, 0.2]], ['Noodle', 1.72, [0.17, 0.23, 0.21, 0.19, 0.2, 0.22, 0.2]], ['Dumpling', 1.32, [0.24, 0.38, 0.42, 0.42, 0.39, 0.34, 0.28]], ['Bighead', 1.55, [0.15, 0.22, 0.2, 0.22, 0.34, 0.37, 0.33]]];
export const EYES = [['One big'], ['Two'], ['Three'], ['On stalks']];
export const MOUTHS = [['Smile'], ['Big grin'], ['Little o'], ['Snaggletooth']];
export const PATTERNS = [['Plain'], ['Spots'], ['Freckles'], ['Stripes', 0, 'stripes']];
export const HATS = [['No hat'], ['Antennae'], ['Head spikes'], ['Party hat'], ['Chef hat', 0, 'chef'], ['Top hat', 0, 'tophat'], ['Cowboy hat', 0, 'cowboy'], ['Propeller cap', 0, 'propeller'], ['Crown', 0, 'crown']];
export const EXTRAS = [['Nothing'], ['Name badge'], ['Bow tie', 0, 'bowtie'], ['Cosy scarf', 0, 'scarf'], ['Sunglasses', 0, 'shades']];
export const PARTS = [['color', 'Color', COLORS], ['body', 'Body', BODIES], ['eyes', 'Eyes', EYES], ['mouth', 'Mouth', MOUTHS], ['pattern', 'Skin', PATTERNS], ['hat', 'Hat', HATS], ['extra', 'Extra', EXTRAS]];

const R = (b, y) => {   // body radius at height y
  const [, H, p] = b, t = THREE.MathUtils.clamp(y / H, 0, 1);
  if (t < 0.06) return p[0] * Math.sqrt(1 - (1 - t / 0.06) ** 2);
  const u = (t - 0.06) / 0.94;
  const f = u * (p.length - 1), i = Math.min(p.length - 2, f | 0), k = f - i, s = k * k * (3 - 2 * k), r = p[i] + (p[i + 1] - p[i]) * s;
  const cap = Math.min(0.24, p.at(-1) * 0.95 / H); return u > 1 - cap ? r * Math.sqrt(Math.max(0, 1 - ((u - 1 + cap) / cap) ** 2)) : r;
};
const shade = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();

export function hatInto(k, id, y, r = 0.2) {   // y = where it sits
  if (id === 1) for (const s of [-1, 1]) { k.cyl(0.009, 0.013, 0.22, 0x5b4b8a, s * 0.1, y + 0.07, 0, { rz: -s * 0.35 }); k.ball(0.035, 0xffd23f, s * 0.14, y + 0.19, 0, { m: 'gloss' }); }
  if (id === 2) for (let i = 0; i < 5; i++) k.cyl(0.002, 0.045, 0.15, 0xe8447a, 0, y + 0.03 - Math.abs(i - 2) * 0.02, (i - 2) * 0.075, { rx: (i - 2) * 0.35, seg: 12, m: 'gloss' });
  if (id === 3) { k.cyl(0.004, 0.11, 0.26, 0x4fbcf5, 0, y + 0.1, 0, { seg: 24 }); for (let i = 0; i < 8; i++) k.ball(0.013, [0xffd23f, 0xff5a8a, 0xffffff][i % 3], Math.cos(i * 2.4) * (0.1 - i * 0.009), y + i * 0.022, Math.sin(i * 2.4) * (0.1 - i * 0.009), { seg: 8, seg2: 6 }); k.ball(0.032, 0xff5a8a, 0, y + 0.24, 0); }
  if (id === 4) { k.puck(0.135, 0.09, 0xffffff, 0, y + 0.03, 0); for (let i = 0; i < 6; i++) k.ball(0.08, 0xffffff, Math.cos(i * 1.047) * 0.085, y + 0.13, Math.sin(i * 1.047) * 0.085); k.ball(0.1, 0xffffff, 0, y + 0.17, 0); }
  if (id === 5) { k.puck(0.21, 0.02, 0x2d2740, 0, y - 0.01, 0, { m: 'gloss' }); k.puck(0.13, 0.22, 0x2d2740, 0, y + 0.1, 0, { m: 'gloss' }); k.cyl(0.133, 0.133, 0.04, 0xe8447a, 0, y + 0.03, 0); }
  if (id === 6) { k.puck(0.25, 0.018, 0x9a5b2c, 0, y, 0, { sx: 1.15 }); k.lathe([[0.13, 0], [0.125, 0.09], [0.1, 0.15], [0.0001, 0.12]], 0xa9672f, 0, y, 0); k.cyl(0.134, 0.136, 0.03, 0x4a2a14, 0, y + 0.02, 0); k.ball(0.022, 0xffd23f, 0, y + 0.03, 0.135, { m: 'gloss' }); }
  if (id === 7) { k.dome(0.16, 0xe8447a, 0, y - 0.04, 0); k.dome(0.161, 0x4fbcf5, 0, y - 0.04, 0, { sx: 0.4 }); k.cyl(0.008, 0.008, 0.07, 0x555555, 0, y + 0.14, 0); k.box(0.3, 0.012, 0.045, 0xffd23f, 0, y + 0.175, 0, { r: 0.006, ry: 0.6 }); k.ball(0.018, 0xff5a5a, 0, y + 0.18, 0); }
  if (id === 8) { k.cyl(0.135, 0.12, 0.08, 0xffc21a, 0, y + 0.02, 0, { m: 'gloss' }); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; k.cyl(0.002, 0.045, 0.1, 0xffc21a, Math.cos(a) * 0.115, y + 0.09, Math.sin(a) * 0.115, { m: 'gloss', seg: 8 }); k.ball(0.016, [0xff3a6a, 0x3ac0ff, 0x5de06a][i % 3], Math.cos(a) * 0.115, y + 0.145, Math.sin(a) * 0.115, { m: 'gloss', seg: 8 }); } }
}
export function extraInto(k, id, y, z, r) {
  if (id === 2) { for (const s of [-1, 1]) k.cyl(0.016, 0.05, 0.085, 0xe8335a, s * 0.05, y, z, { rz: s * Math.PI / 2, seg: 14, sz: 0.55 }); k.ball(0.022, 0xb81f45, 0, y, z + 0.008); }
  if (id === 3) { k.ring(r * 0.98, 0.042, 0xe8335a, 0, y, z - r, {}); k.box(0.09, 0.26, 0.035, 0xe8335a, 0.08, y - 0.13, z + 0.02, { rx: -0.12 }); for (const d of [0.09, 0.16, 0.22]) k.box(0.092, 0.025, 0.037, 0xffffff, 0.08, y - d, z + 0.023, { rx: -0.12, r: 0.004 }); }
}

const eyeGeo = r => new Kit().ball(r, 0xffffff, 0, 0, 0, { m: 'gloss', seg: 20, seg2: 14 }).ball(r * 0.56, 0x241540, 0, 0, r * 0.56, { m: 'gloss' }).ball(r * 0.15, 0xffffff, r * 0.2, r * 0.22, r * 1.03, { m: 'glow', seg: 8, seg2: 6 }).build(false);

export function makeAlien(spec, boss = false) {
  const g = new THREE.Group(), body = BODIES[spec.body], H = body[1], c = COLORS[spec.color][1], skin = boss ? 0x7385b8 : c, dark = shade(skin, 0.78), k = new Kit(), rr = y => R(body, y);
  const lift = 0.1, skinM = spec.color === 8 ? 'gloss' : 'matte', prof = [];
  for (let i = 0; i <= 40; i++) { const y = H * (1 - Math.cos(i / 40 * Math.PI)) / 2; prof.push([Math.max(0.0001, rr(y)), y + lift]); }
  k.lathe(prof, skin, 0, 0, 0, { m: skinM, seg: 32 });
  // belly patch: follows the curve of the body
  { const by = H * 0.32, d = new THREE.RingGeometry(0.001, 1, 36, 7), a = d.attributes.position;
    for (let i = 0; i < a.count; i++) { const y = by + a.getY(i) * H * 0.2, th = a.getX(i) * 0.72, q = rr(y) + 0.004; a.setXYZ(i, Math.sin(th) * q, y + lift, Math.cos(th) * q); }
    d.computeVertexNormals(); k.add(d, new THREE.Color(skin).lerp(new THREE.Color(0xffffff), 0.6).getHex(), 0, 0, 0); }
  for (const s of [-1, 1]) { k.ball(0.1, dark, s * 0.13, 0.05, 0.06, { sy: 0.55, sz: 1.35 }); for (const t of [-1, 0, 1]) k.ball(0.028, shade(skin, 0.65), s * 0.13 + t * 0.045, 0.035, 0.175, { seg: 8, seg2: 6 }); }
  if (spec.pattern === 1 || spec.pattern === 2) for (let i = 0; i < (spec.pattern === 1 ? 16 : 34); i++) {
    const a = 0.9 + (i * 2.399) % 4.5, y = H * (0.16 + 0.76 * ((i * 0.618) % 1)), q = spec.pattern === 1 ? 0.03 + (i % 3) * 0.013 : 0.012;
    k.ball(q, dark, Math.sin(a) * (rr(y) - q * 0.55), y + lift, Math.cos(a) * (rr(y) - q * 0.55), { seg: 10, seg2: 7 });
  }
  if (spec.pattern === 3) for (let i = 1; i < 8; i++) { const y = H * i * 0.115; k.lathe([[rr(y - 0.024) + 0.001, -0.024], [rr(y) + 0.006, 0], [rr(y + 0.024) + 0.001, 0.024]], dark, 0, y + lift, 0, {}); }
  // eyes
  const eyes = [], ey = H * 0.77 + lift, front = (x, y) => Math.sqrt(Math.max(0.001, rr(y - lift) ** 2 - x * x));
  const eye = (r, x, y, z) => { const e = eyeGeo(r); e.position.set(x, y, z); g.add(e); eyes.push(e); };
  if (spec.eyes === 0) { eye(0.125, 0, ey, front(0, ey) - 0.05); }
  if (spec.eyes === 1) for (const s of [-1, 1]) eye(0.085, s * 0.088, ey, front(0.088, ey) - 0.03);
  if (spec.eyes === 2) for (const s of [-1, 0, 1]) eye(s ? 0.062 : 0.078, s * 0.125, ey + (s ? 0 : 0.05), front(s * 0.125, ey) - 0.02);
  if (spec.eyes === 3) for (const s of [-1, 1]) { k.cyl(0.026, 0.036, 0.26, skin, s * 0.12, H + lift + 0.02, 0.06, { rz: -s * 0.25, m: skinM }); eye(0.082, s * 0.155, H + lift + 0.17, 0.07); }
  // mouth
  const my = H * (spec.eyes === 3 ? 0.76 : 0.63) + lift, mz = front(0, my);
  if (boss) { k.pill(0.02, 0.07, 0x3a1030, 0, my - 0.02, mz - 0.004, { rz: Math.PI / 2 }); for (const s of [-1, 1]) k.ball(0.07, 0x3d3350, s * 0.05, my + 0.025, mz, { sy: 0.42, sz: 0.5, rz: -s * 0.35 }); }
  else if (spec.mouth === 0) k.ring(0.062, 0.012, 0x3a1030, 0, my + 0.03, mz - 0.004, { rx: 0, rz: Math.PI, arc: Math.PI, seg: 14 });
  else if (spec.mouth === 1) { k.ball(0.085, 0x3a1030, 0, my, mz - 0.03, { sy: 0.6, sz: 0.55 }); for (let i = -2; i <= 2; i++) k.box(0.024, 0.022, 0.014, 0xffffff, i * 0.026, my + 0.024 - Math.abs(i) * 0.003, mz + 0.004, { r: 0.004, m: 'gloss' }); k.ball(0.035, 0xff7a9a, 0, my - 0.026, mz - 0.004, { sy: 0.4 }); }
  else if (spec.mouth === 2) { k.ring(0.026, 0.011, dark, 0, my, mz, { rx: 0, seg: 14 }); k.ball(0.026, 0x3a1030, 0, my, mz - 0.006, { sz: 0.4 }); }
  else { k.pill(0.012, 0.1, 0x3a1030, 0, my, mz, { rz: Math.PI / 2 + 0.12 }); for (const s of [-1, 1]) k.cyl(0.013, 0.002, 0.035, 0xffffff, s * 0.034, my + s * 0.008 + 0.012, mz + 0.012, { rx: Math.PI, seg: 8, m: 'gloss' }); }
  for (const s of [-1, 1]) if (!boss) k.ball(0.032, new THREE.Color(skin).lerp(new THREE.Color(0xff5577), 0.4).getHex(), s * 0.145, my + 0.03, front(0.145, my + 0.03) - 0.02, { sy: 0.6, sz: 0.5 });
  const top = H + lift - 0.05; if (spec.eyes !== 3 || spec.hat > 2) hatInto(k, spec.hat, top);
  const ny = H * 0.53 + lift, nr = rr(H * 0.53); extraInto(k, spec.extra, ny, nr, nr);
  if (spec.extra === 1) { k.box(0.13, 0.075, 0.015, 0xffffff, 0.09, ny - 0.05, front(0.09, ny - 0.05) + 0.004, { ry: 0.3, r: 0.006 }); k.box(0.13, 0.022, 0.017, 0xe8447a, 0.09, ny - 0.024, front(0.09, ny - 0.05) + 0.005, { ry: 0.3, r: 0.004 }); }
  if (spec.extra === 4) { const z = (eyes[0]?.position.z ?? 0.2) + 0.09, y = eyes[0]?.position.y ?? ey; for (const s of [-1, 1]) k.box(0.16, 0.1, 0.025, 0x1c1830, s * 0.09, y, z, { r: 0.012, m: 'gloss' }); k.box(0.36, 0.02, 0.028, 0xff4fa0, 0, y + 0.05, z, { r: 0.008, m: 'gloss' }); }
  if (boss) {   // shirt collar, tie and hover chair
    k.ring(rr(H * 0.52) * 0.98, 0.035, 0xffffff, 0, H * 0.52 + lift, 0); const tz = rr(H * 0.4) + 0.012;
    k.cyl(0.03, 0.022, 0.05, 0xd92f4b, 0, H * 0.5 + lift, rr(H * 0.5) + 0.03, { m: 'gloss' }); k.box(0.085, 0.3, 0.025, 0xd92f4b, 0, H * 0.36 + lift, tz + 0.012, { rx: -0.03, m: 'gloss' }); for (const d of [0.44, 0.36, 0.28]) k.box(0.088, 0.02, 0.027, 0xffd23f, 0, H * d + lift, tz + 0.013, { rz: 0.5, r: 0.004 });
    k.lathe([[0.0001, -0.16], [0.2, -0.13], [0.42, -0.02], [0.47, 0.06], [0.44, 0.1], [0.0001, 0.06]], 0x3f3a66, 0, 0, 0, { m: 'gloss' }); k.ring(0.455, 0.022, 0xffd23f, 0, 0.065, 0, { m: 'gloss', seg: 36 }); for (let i = 0; i < 12; i++) k.ball(0.022, i % 2 ? 0x6cf5ff : 0xff6fb0, Math.cos(i * 0.5236) * 0.42, -0.02, Math.sin(i * 0.5236) * 0.42, { m: 'glow', seg: 8, seg2: 6 }); k.cyl(0.15, 0.05, 0.06, 0x6cf5ff, 0, -0.19, 0, { m: 'glow' });
  }
  g.add(k.build());
  // arms hang from the shoulders so they can wave
  const arms = [-1, 1].map(s => {
    const a = new Kit(), L = 0.34; a.pill(0.045, L, skin, 0, -L / 2, 0, { m: skinM }); a.ball(0.066, skin, 0, -L - 0.05, 0, { m: skinM }); for (const f of [-1, 0, 1]) a.pill(0.019, 0.035, skin, f * 0.036, -L - 0.115, 0.012, { rz: f * 0.35, m: skinM }); a.pill(0.018, 0.03, skin, -s * 0.06, -L - 0.05, 0.03, { rz: -s * 0.9, m: skinM });
    if (boss) a.cyl(0.056, 0.06, 0.06, 0xffffff, 0, -L + 0.01, 0);
    if (boss && s < 0) { a.box(0.24, 0.32, 0.02, 0x9a5b2c, 0.02, -L - 0.12, 0.09, { rx: -0.9 }); a.box(0.2, 0.26, 0.01, 0xffffff, 0.02, -L - 0.11, 0.105, { rx: -0.9, r: 0.004 }); }
    const m = a.build(), y = H * 0.5; m.position.set(s * (rr(y) - 0.01), y + lift, 0.02); m.rotation.set(-0.35, 0, s * 0.45); m.userData.s = s; g.add(m); return m;
  });
  let brows = null;
  if (boss) brows = [-1, 1].map(s => { const b = new Kit().box(0.13, 0.034, 0.045, 0x3d3350, 0, 0, 0, { r: 0.015 }).build(false); b.position.set(s * 0.115, ey + 0.135, front(0.115, ey + 0.13) + 0.03); g.add(b); return b; });
  g.userData = { eyes, arms, brows, squash: 0, mood: 0, wave: 0, top: H + lift, seed: Math.random() * 9 };
  return g;
}
const tv = new THREE.Vector3();
export function animateAlien(a, t, dt, target) {
  const u = a.userData; t += u.seed;
  for (const e of u.eyes) {
    if (target) { e.lookAt(tv.copy(target)); e.rotation.set(THREE.MathUtils.clamp(e.rotation.x, -0.6, 0.6), THREE.MathUtils.clamp(e.rotation.y, -0.7, 0.7), 0); }
    e.scale.y = t % 3.7 < 0.13 ? 0.08 : 1;
  }
  u.squash = Math.max(0, u.squash - dt * 2); u.wave = Math.max(0, u.wave - dt);
  const s = 1 + Math.sin(t * 2.4) * 0.012 - Math.sin(u.squash * 9.4) * u.squash * 0.22; a.scale.set((2 - s) * (u.size || 1), s * (u.size || 1), (2 - s) * (u.size || 1));
  for (const m of u.arms) { const up = u.wave > 0 && (m.userData.s > 0 || u.mood > 0) ? 2.3 + Math.sin(t * 14) * 0.3 : 0.45 + Math.sin(t * 2 + m.userData.s) * 0.05; m.rotation.z += (m.userData.s * up - m.rotation.z) * Math.min(1, dt * 10); }
  if (u.brows) u.brows.forEach((b, i) => { b.rotation.z += ((i ? 1 : -1) * (u.mood < 0 ? 0.45 : u.mood > 0 ? -0.25 : 0.12) - b.rotation.z) * Math.min(1, dt * 6); });
}
const rnd = n => Math.random() * n | 0;
export const randomSpec = () => ({ color: rnd(8), body: rnd(5), eyes: rnd(4), mouth: rnd(4), pattern: rnd(4), hat: rnd(9), extra: rnd(4) });
export const BOSS = { color: 2, body: 3, eyes: 2, mouth: 0, pattern: 0, hat: 0, extra: 0 };
