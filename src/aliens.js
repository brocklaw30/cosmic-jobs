// Aliens: customers, the boss, the shopkeeper, and you.
import * as THREE from 'three';
import { Kit, freeze } from './kit.js';

export const COLORS = [['Lime', 0x86d94e], ['Bubblegum', 0xff86bf], ['Sky', 0x4fbcf5], ['Tangerine', 0xff9a3a], ['Grape', 0xa67cf5], ['Lemon', 0xf5dc3f], ['Mint', 0x4fd9b0], ['Coral', 0xff6f61], ['Solid gold', 0xe8a80c], ['Midnight', 0x4450b0], ['Snow', 0xeaf0ff], ['Galaxy', 0x8a2fe0]];
export const BODIES = [['Bean', 1.5, [0.17, 0.27, 0.29, 0.28, 0.27, 0.25, 0.22]], ['Pear', 1.45, [0.24, 0.36, 0.36, 0.29, 0.23, 0.22, 0.2]], ['Noodle', 1.72, [0.17, 0.23, 0.21, 0.19, 0.2, 0.22, 0.2]], ['Dumpling', 1.32, [0.24, 0.38, 0.42, 0.42, 0.39, 0.34, 0.28]], ['Bighead', 1.55, [0.15, 0.22, 0.2, 0.22, 0.34, 0.37, 0.33]]];
export const EYES = [['One big'], ['Two'], ['Three'], ['On stalks']];
export const MOUTHS = [['Smile'], ['Big grin'], ['Little o'], ['Snaggletooth']];
export const PATTERNS = [['Plain'], ['Spots'], ['Freckles'], ['Stripes']];
export const HATS = [['No hat'], ['Antennae'], ['Head spikes'], ['Party hat'], ['Chef hat'], ['Top hat'], ['Cowboy hat'], ['Propeller cap'], ['Crown'], ['Viking horns'], ['Traffic cone'], ['Halo'], ['Mushroom cap']];
export const EXTRAS = [['Nothing'], ['Name badge'], ['Bow tie'], ['Cosy scarf'], ['Sunglasses'], ['Jetpack'], ['Butterfly wings'], ['Gold chain']];
// name, main color, sleeve color, sleeve length (0 to 1)
export const OUTFITS = [['No outfit'], ['Overalls', 0x3f6fd0], ['Racing hoodie', 0xe8335a, 0xe8335a, 0.95], ['Space suit', 0xf2f3fa, 0xf2f3fa, 0.95], ['Superhero', 0x3a55e0, 0x3a55e0, 0.8], ['Tuxedo', 0x2a2740, 0x2a2740, 0.95], ['Beach shirt', 0xff8a3a, 0xff8a3a, 0.4], ['Ball gown', 0xb03fd0, 0xd98af0, 0.25], ['Dino onesie', 0x3fb85a, 0x3fb85a, 0.95], ['Bee suit', 0xffc21a, 0xffc21a, 0.7], ['Disco suit', 0xe88af0, 0xe88af0, 0.95], ['Wizard robe', 0x3a2fa0, 0x3a2fa0, 1]];
export const PARTS = [['color', 'Color', COLORS], ['body', 'Body', BODIES], ['eyes', 'Eyes', EYES], ['mouth', 'Mouth', MOUTHS], ['pattern', 'Skin', PATTERNS], ['hat', 'Hat', HATS], ['extra', 'Extra', EXTRAS], ['outfit', 'Outfit', OUTFITS]];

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
  if (id === 9) { k.dome(0.17, 0x8f94ab, 0, y - 0.05, 0, { m: 'gloss' }); k.ring(0.17, 0.018, 0xc98d4a, 0, y - 0.045, 0, { m: 'gloss' }); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.ball(0.036 - i * 0.006, 0xfff1d6, s * (0.17 + i * 0.025), y + i * i * 0.011, 0); }
  if (id === 10) { k.box(0.32, 0.02, 0.32, 0xff6a1f, 0, y - 0.01, 0); k.cyl(0.02, 0.12, 0.34, 0xff6a1f, 0, y + 0.16, 0, { m: 'gloss' }); k.cyl(0.058, 0.082, 0.07, 0xffffff, 0, y + 0.16, 0); k.cyl(0.03, 0.045, 0.045, 0xffffff, 0, y + 0.255, 0); }
  if (id === 11) { k.ring(0.15, 0.022, 0xfff0a0, 0, y + 0.17, 0, { m: 'glow', seg: 30 }); k.cyl(0.005, 0.005, 0.2, 0xd4d6e4, 0, y + 0.08, -0.13, { seg: 6 }); }
  if (id === 12) { k.dome(0.27, 0xe8335a, 0, y - 0.03, 0, { sy: 0.75, m: 'gloss' }); k.puck(0.265, 0.02, 0xfff1d6, 0, y - 0.03, 0); for (let i = 0; i < 9; i++) { const q = 0.07 + (i % 3) * 0.075; k.ball(0.032, 0xffffff, Math.cos(i * 2.4) * q, y - 0.03 + 0.2 * Math.sqrt(1 - (q / 0.27) ** 2), Math.sin(i * 2.4) * q, { sy: 0.5, seg: 9 }); } }
}
export function extraInto(k, id, y, z, r) {
  if (id === 5) { for (const s of [-1, 1]) { k.pill(0.062, 0.2, 0xe4e6f0, s * 0.085, y - 0.1, -z - 0.09, { m: 'gloss' }); k.cyl(0.05, 0.07, 0.06, 0x3d3560, s * 0.085, y - 0.28, -z - 0.09); k.cyl(0.045, 0.002, 0.16, 0xffa32e, s * 0.085, y - 0.38, -z - 0.09, { m: 'glow' }); k.dome(0.064, 0xe8335a, s * 0.085, y + 0.02, -z - 0.09, { m: 'gloss' }); } }
  if (id === 6) for (const s of [-1, 1]) for (const [w, h, dy, c] of [[0.2, 0.26, 0.1, 0xff6fc8], [0.14, 0.18, -0.17, 0x7ad0ff]]) { k.ball(1, c, s * (r * 0.6 + w * 0.8), y + dy, -z - 0.05, { sx: w, sy: h, sz: 0.018, rz: -s * 0.4, m: 'gloss' }); k.ball(1, 0xffe45c, s * (r * 0.6 + w * 0.8), y + dy, -z - 0.05, { sx: w * 0.45, sy: h * 0.45, sz: 0.026, rz: -s * 0.4 }); }
  if (id === 7) { for (let i = 0; i < 17; i++) { const a = (i - 8) * 0.17; k.ball(0.02, 0xffc21a, Math.sin(a) * r * 1.02, y + 0.03 - Math.cos(a) * 0.13, Math.cos(a) * r * 1.02 + 0.012, { m: 'gloss', seg: 8, seg2: 6 }); } k.puck(0.05, 0.02, 0xffc21a, 0, y - 0.15, z + 0.03, { rx: Math.PI / 2, m: 'gloss' }); k.ball(0.02, 0x6cf5ff, 0, y - 0.15, z + 0.045, { m: 'glow' }); }
  if (id === 2) { for (const s of [-1, 1]) k.cyl(0.016, 0.05, 0.085, 0xe8335a, s * 0.05, y, z, { rz: s * Math.PI / 2, seg: 14, sz: 0.55 }); k.ball(0.022, 0xb81f45, 0, y, z + 0.008); }
  if (id === 3) { k.ring(r * 0.98, 0.042, 0xe8335a, 0, y, z - r, {}); k.box(0.09, 0.26, 0.035, 0xe8335a, 0.08, y - 0.13, z + 0.02, { rx: -0.12 }); for (const d of [0.09, 0.16, 0.22]) k.box(0.092, 0.025, 0.037, 0xffffff, 0.08, y - d, z + 0.023, { rx: -0.12, r: 0.004 }); }
}

function outfitInto(k, id, rr, H, lift) {
  const shell = (a, b, c, off = 0.016, o = {}) => { const p = [[rr(H * a) - 0.01, H * a + lift]]; for (let i = 0; i <= 12; i++) { const y = H * (a + (b - a) * i / 12); p.push([rr(y) + off, y + lift]); } p.push([rr(H * b) - 0.01, H * b + lift]); k.lathe(p, c, 0, 0, 0, o); };
  const patch = (cy, hy, th, c, off = 0.022, round = false, x0 = 0, m = 'matte') => { const g = round ? new THREE.RingGeometry(0.001, 1, 20, 4) : new THREE.PlaneGeometry(2, 2, 8, 8), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const y = H * (cy + a.getY(i) * hy), t = x0 + a.getX(i) * th, q = rr(y) + off; a.setXYZ(i, Math.sin(t) * q, y + lift, Math.cos(t) * q); } g.computeVertexNormals(); k.add(g, c, 0, 0, 0, { m }); };
  const dot = (y, t, r, c, o = {}) => { const q = rr(H * y) + 0.022; k.ball(r, c, Math.sin(t) * q, H * y + lift, Math.cos(t) * q, { seg: 10, seg2: 7, ...o }); };
  const c = OUTFITS[id][1];
  if (id === 1) { shell(0.03, 0.36, c); patch(0.42, 0.1, 0.62, c); patch(0.42, 0.045, 0.3, 0x2f56ab, 0.027); for (const s of [-1, 1]) { patch(0.545, 0.05, 0.09, c, 0.02, false, s * 0.55); dot(0.505, s * 0.55, 0.018, 0xffd23f, { m: 'gloss' }); patch(0.22, 0.06, 0.2, 0x2f56ab, 0.021, false, s * 0.75); } shell(0.345, 0.36, 0x2f56ab, 0.02); }
  if (id === 2) { shell(0.16, 0.56, c); shell(0.16, 0.19, 0xb81f45, 0.021); k.ring(rr(H * 0.56) + 0.01, 0.04, 0xb81f45, 0, H * 0.56 + lift, 0); patch(0.27, 0.05, 0.6, 0xb81f45); for (const s of [-1, 1]) { patch(0.47, 0.05, 0.02, 0xffffff, 0.024, false, s * 0.22); patch(0.36, 0.19, 0.07, 0xffffff, 0.02, false, s * 1.57); } patch(0.4, 0.035, 0.2, 0xffd23f, 0.024, true); }
  if (id === 3) { shell(0.03, 0.57, c, 0.02, { m: 'gloss' }); k.ring(rr(H * 0.57) + 0.012, 0.036, 0xff7a4d, 0, H * 0.57 + lift, 0, { m: 'gloss' }); shell(0.29, 0.32, 0xff7a4d, 0.027); patch(0.43, 0.065, 0.42, 0x59617d, 0.032); [0xff5a5a, 0xffd23f, 0x5de06a].forEach((q, i) => dot(0.455, (i - 1) * 0.22, 0.016, q, { m: 'glow' })); patch(0.405, 0.018, 0.3, 0x6cf5ff, 0.036, false, 0, 'glow'); k.box(0.3, 0.42, 0.14, 0xd4d6e4, 0, H * 0.4 + lift, -rr(H * 0.4) - 0.06, { r: 0.05, m: 'gloss' }); }
  if (id === 4) { shell(0.18, 0.56, c); shell(0.03, 0.2, 0xe8335a, 0.02); shell(0.2, 0.235, 0xffd23f, 0.024, { m: 'gloss' }); patch(0.42, 0.075, 0.4, 0xffd23f, 0.024, true); patch(0.42, 0.045, 0.24, 0xe8335a, 0.028, true); const q = []; for (let i = 0; i <= 10; i++) { const y = H * (0.04 + 0.53 * i / 10); q.push([rr(y) + 0.03 + (1 - i / 10) * 0.13, y + lift]); } for (const l of [q, [...q].reverse()]) k.lathe(l, 0xe8335a, 0, 0, 0, { from: Math.PI * 0.56, sweep: Math.PI * 0.88 }); k.ring(rr(H * 0.56) + 0.012, 0.022, 0xe8335a, 0, H * 0.56 + lift, 0); }
  if (id === 5) { shell(0.03, 0.56, c); patch(0.42, 0.135, 0.3, 0xffffff, 0.021); for (const s of [-1, 1]) patch(0.45, 0.1, 0.09, 0x141226, 0.026, false, s * 0.33); for (const y of [0.33, 0.39, 0.45]) dot(y, 0, 0.011, 0x141226, { m: 'gloss' }); const z = rr(H * 0.53) + 0.035; for (const s of [-1, 1]) k.cyl(0.014, 0.045, 0.075, 0xe8335a, s * 0.045, H * 0.53 + lift, z, { rz: s * Math.PI / 2, seg: 12, sz: 0.55 }); k.ball(0.018, 0xb81f45, 0, H * 0.53 + lift, z); dot(0.47, 0.62, 0.02, 0xe8335a); }
  if (id === 6) { shell(0.17, 0.55, c); patch(0.36, 0.19, 0.07, 0xfff1d6, 0.02); for (let i = 0; i < 15; i++) { const t = 0.35 + (i * 2.399) % 5.6, y = 0.2 + (i * 0.618 % 1) * 0.32; for (let j = 0; j < 5; j++) { const a = j * 1.257; dot(y + Math.cos(a) * 0.016, t + Math.sin(a) * 0.08, 0.014, i % 2 ? 0xffffff : 0xffe45c, { seg: 7, seg2: 5 }); } dot(y, t, 0.013, 0xe8335a, { seg: 7, seg2: 5 }); } shell(0.03, 0.18, 0x4fbcf5, 0.018); }
  if (id === 7) { shell(0.33, 0.52, 0xd98af0); const r = rr(H * 0.33); k.lathe([[r + 0.24, 0.03], [r + 0.25, 0.06], [r + 0.16, H * 0.14], [r + 0.07, H * 0.25], [r + 0.014, H * 0.34]], c, 0, lift - 0.03, 0, { seg: 36 }); for (let i = 0; i < 16; i++) k.ball(0.05, 0xe6a8f8, Math.sin(i * 0.3927) * (r + 0.235), lift + 0.02, Math.cos(i * 0.3927) * (r + 0.235), { seg: 9, seg2: 6 }); shell(0.32, 0.355, 0xffd23f, 0.022, { m: 'gloss' }); for (let i = 0; i < 12; i++) k.ball(0.011, 0xffffff, Math.sin(i * 2.4) * (r + 0.1), lift + H * 0.2, Math.cos(i * 2.4) * (r + 0.1), { m: 'glow', seg: 6, seg2: 5 }); for (let i = 0; i < 9; i++) dot(0.525, (i - 4) * 0.3, 0.015, 0xffffff, { m: 'gloss' }); }
  if (id === 8) { shell(0.03, 0.57, c); patch(0.3, 0.2, 0.6, 0xc9f0a8, 0.021, true); for (let i = 0; i < 6; i++) { const y = H * (0.12 + i * 0.085); k.cyl(0.002, 0.05, 0.11, 0xffb52e, 0, y + lift, -rr(y) - 0.05, { rx: -Math.PI / 2, seg: 8, sx: 0.5 }); } k.cyl(0.02, 0.13, 0.4, c, 0, H * 0.07 + lift, -rr(H * 0.1) - 0.1, { rx: -1.75, seg: 12 }); k.ring(rr(H * 0.57) + 0.008, 0.03, 0x2f9a48, 0, H * 0.57 + lift, 0); }
  if (id === 9) { shell(0.03, 0.56, c); for (const y of [0.1, 0.24, 0.38]) shell(y, y + 0.06, 0x2a2430, 0.022); for (const s of [-1, 1]) k.ball(1, 0xdff4ff, s * 0.17, H * 0.52 + lift, -rr(H * 0.5) - 0.05, { sx: 0.17, sy: 0.08, sz: 0.016, rz: s * 0.5, m: 'gloss' }); k.cyl(0.002, 0.03, 0.09, 0x2a2430, 0, H * 0.14 + lift, -rr(H * 0.14) - 0.05, { rx: -Math.PI / 2, seg: 8 }); }
  if (id === 10) { shell(0.03, 0.56, c, 0.016, { m: 'gloss' }); for (let i = 0; i < 46; i++) dot(0.07 + (i * 0.618 % 1) * 0.46, i * 2.4, 0.013, [0xffffff, 0xffe45c, 0x7df0ff][i % 3], { m: i % 2 ? 'glow' : 'gloss', seg: 6, seg2: 4 }); for (const s of [-1, 1]) patch(0.49, 0.06, 0.22, 0xffffff, 0.026, false, s * 0.32); }
  if (id === 11) { const r = rr(H * 0.3); shell(0.28, 0.57, c); k.lathe([[r + 0.13, 0.02], [r + 0.1, H * 0.1], [r + 0.04, H * 0.22], [r + 0.012, H * 0.31]], c, 0, lift - 0.02, 0, { seg: 32 }); shell(0.29, 0.32, 0xffd23f, 0.024, { m: 'gloss' }); for (let i = 0; i < 18; i++) dot(0.34 + (i * 0.618 % 1) * 0.2, i * 2.4, 0.013, 0xffe45c, { m: 'glow', seg: 6, seg2: 4 }); for (let i = 0; i < 12; i++) k.ball(0.014, 0xffe45c, Math.sin(i * 0.52) * (r + 0.1), lift + H * 0.09 + (i % 3) * 0.05, Math.cos(i * 0.52) * (r + 0.1 - (i % 3) * 0.02), { m: 'glow', seg: 6, seg2: 4 }); }
}
const IRIS = [0x2fbf6a, 0x8a4fe0, 0x2f8fe0, 0x2fb5a8, 0xf09a1a, 0xe0508a, 0x4fc43a, 0x3a7de0, 0x2a9d8f, 0xffb52e, 0x4fa8f0, 0xffd23f];
const cap = (k, r, ang, c) => k.add(new THREE.SphereGeometry(r, 24, 6, 0, Math.PI * 2, 0, ang), c, 0, 0, 0, { rx: Math.PI / 2, m: 'gloss' });
const eyeGeo = (r, iris) => { const k = new Kit(), I = new THREE.Color(iris); k.ball(r, 0xffffff, 0, 0, 0, { m: 'gloss', seg: 24, seg2: 16 }); cap(k, r * 1.004, 0.7, I.clone().multiplyScalar(0.35).getHex()); cap(k, r * 1.01, 0.62, iris); cap(k, r * 1.014, 0.5, I.clone().lerp(new THREE.Color(0xffffff), 0.3).getHex()); cap(k, r * 1.02, 0.36, 0x0d0620); return k.ball(r * 0.15, 0xffffff, r * 0.27, r * 0.33, r * 0.92, { seg: 9, seg2: 7, sz: 0.5 }).ball(r * 0.07, 0xffffff, -r * 0.24, -r * 0.22, r * 0.96, { seg: 7, seg2: 5, sz: 0.5 }).build(false); };

export function makeAlien(spec, boss = false) {
  const g = new THREE.Group(), body = BODIES[spec.body], H = body[1], c = COLORS[spec.color][1], skin = boss ? 0x7385b8 : c, dark = shade(skin, 0.78), k = new Kit(), rr = y => R(body, y);
  const lift = 0.1, skinM = spec.color === 8 ? 'gloss' : 'matte', prof = [];
  const rows = Kit.lod < 1 ? 16 : 40; for (let i = 0; i <= rows; i++) { const y = H * (1 - Math.cos(i / rows * Math.PI)) / 2; prof.push([Math.max(0.0001, rr(y)), y + lift]); }
  k.lathe(prof, skin, 0, 0, 0, { m: skinM, seg: 32 });
  // belly patch: follows the curve of the body
  { const by = H * 0.32, d = new THREE.RingGeometry(0.001, 1, 36, 7), a = d.attributes.position;
    for (let i = 0; i < a.count; i++) { const y = by + a.getY(i) * H * 0.2, th = a.getX(i) * 0.72, q = rr(y) + 0.004; a.setXYZ(i, Math.sin(th) * q, y + lift, Math.cos(th) * q); }
    d.computeVertexNormals(); k.add(d, new THREE.Color(skin).lerp(new THREE.Color(0xffffff), 0.6).getHex(), 0, 0, 0); }
  for (const s of [-1, 1]) { k.ball(0.1, dark, s * 0.13, 0.05, 0.06, { sy: 0.55, sz: 1.35 }); for (const t of [-1, 0, 1]) k.ball(0.028, shade(skin, 0.65), s * 0.13 + t * 0.045, 0.035, 0.175, { seg: 8, seg2: 6 }); }
  if (spec.pattern === 1 || spec.pattern === 2) for (let i = 0; i < (spec.pattern === 1 ? 16 : 34); i++) {
    const a = 0.9 + (i * 2.399) % 4.5, y = H * (0.16 + 0.76 * ((i * 0.618) % 1)), q = spec.pattern === 1 ? 0.03 + (i % 3) * 0.013 : 0.012; if (spec.outfit && y < H * 0.6) continue;
    k.ball(q, dark, Math.sin(a) * (rr(y) - q * 0.55), y + lift, Math.cos(a) * (rr(y) - q * 0.55), { seg: 10, seg2: 7 });
  }
  if (spec.pattern === 3) for (let i = 1; i < 8; i++) { const y = H * i * 0.115; k.lathe([[rr(y - 0.024) + 0.001, -0.024], [rr(y) + 0.006, 0], [rr(y + 0.024) + 0.001, 0.024]], dark, 0, y + lift, 0, {}); }
  // eyes
  const eyes = [], lids = [], ey = H * 0.77 + lift, front = (x, y) => Math.sqrt(Math.max(0.001, rr(y - lift) ** 2 - x * x));
  const eye = (r, x, y, z) => { const e = eyeGeo(r, boss ? 0xffb52e : IRIS[spec.color % IRIS.length]); e.position.set(x, y, z); g.add(e); eyes.push(e); const l = new Kit().add(new THREE.SphereGeometry(r * 1.07, 20, 9, 0, Math.PI * 2, 0, Math.PI / 2), shade(skin, 0.86), 0, 0, 0, { m: skinM }).build(false); l.position.set(x, y, z); l.rotation.x = -1; l.userData.side = Math.sign(x); g.add(l); lids.push(l); };
  if (spec.eyes === 0) { eye(0.125, 0, ey, front(0, ey) - 0.05); }
  if (spec.eyes === 1) for (const s of [-1, 1]) eye(0.085, s * 0.088, ey, front(0.088, ey) - 0.03);
  if (spec.eyes === 2) for (const s of [-1, 0, 1]) eye(s ? 0.062 : 0.078, s * 0.125, ey + (s ? 0 : 0.05), front(s * 0.125, ey) - 0.02);
  if (spec.eyes === 3) for (const s of [-1, 1]) { k.cyl(0.026, 0.036, 0.26, skin, s * 0.12, H + lift + 0.02, 0.06, { rz: -s * 0.25, m: skinM }); eye(0.082, s * 0.155, H + lift + 0.17, 0.07); }
  // mouth
  const my = H * (spec.eyes === 3 ? 0.76 : 0.63) + lift, mz = front(0, my);
  const mk = new Kit();
  if (boss) { mk.pill(0.02, 0.07, 0x3a1030, 0, 0 - 0.02, 0 - 0.004, { rz: Math.PI / 2 }); for (const s of [-1, 1]) mk.ball(0.07, 0x3d3350, s * 0.05, 0 + 0.025, 0, { sy: 0.42, sz: 0.5, rz: -s * 0.35 }); }
  else if (spec.mouth === 0) mk.ring(0.062, 0.012, 0x3a1030, 0, 0 + 0.03, 0 - 0.004, { rx: 0, rz: Math.PI, arc: Math.PI, seg: 14 });
  else if (spec.mouth === 1) { mk.ball(0.085, 0x3a1030, 0, 0, 0 - 0.03, { sy: 0.6, sz: 0.55 }); for (let i = -2; i <= 2; i++) mk.box(0.024, 0.022, 0.014, 0xffffff, i * 0.026, 0 + 0.024 - Math.abs(i) * 0.003, 0 + 0.004, { r: 0.004, m: 'gloss' }); mk.ball(0.035, 0xff7a9a, 0, 0 - 0.026, 0 - 0.004, { sy: 0.4 }); }
  else if (spec.mouth === 2) { mk.ring(0.026, 0.011, dark, 0, 0, 0, { rx: 0, seg: 14 }); mk.ball(0.026, 0x3a1030, 0, 0, 0 - 0.006, { sz: 0.4 }); }
  else { mk.pill(0.012, 0.1, 0x3a1030, 0, 0, 0, { rz: Math.PI / 2 + 0.12 }); for (const s of [-1, 1]) mk.cyl(0.013, 0.002, 0.035, 0xffffff, s * 0.034, 0 + s * 0.008 + 0.012, 0 + 0.012, { rx: Math.PI, seg: 8, m: 'gloss' }); }
  const mouth = mk.build(false); mouth.position.set(0, my, mz); g.add(mouth);
  for (const s of [-1, 1]) if (!boss) k.ball(0.032, new THREE.Color(skin).lerp(new THREE.Color(0xff5577), 0.4).getHex(), s * 0.145, my + 0.03, front(0.145, my + 0.03) - 0.02, { sy: 0.6, sz: 0.5 });
  const top = H + lift - 0.05; if (spec.eyes !== 3 || spec.hat > 2) hatInto(k, spec.hat, top);
  if (spec.outfit) outfitInto(k, spec.outfit, rr, H, lift);
  const ny = H * 0.53 + lift, nr = rr(H * 0.53) + (spec.outfit ? 0.03 : 0); extraInto(k, spec.extra, ny, nr, nr);
  if (spec.extra === 1) { k.box(0.13, 0.075, 0.015, 0xffffff, 0.09, ny - 0.05, front(0.09, ny - 0.05) + (spec.outfit ? 0.034 : 0.004), { ry: 0.3, r: 0.006 }); k.box(0.13, 0.022, 0.017, 0xe8447a, 0.09, ny - 0.024, front(0.09, ny - 0.05) + (spec.outfit ? 0.035 : 0.005), { ry: 0.3, r: 0.004 }); }
  if (spec.extra === 4) { const z = (eyes[0]?.position.z ?? 0.2) + 0.09, y = eyes[0]?.position.y ?? ey; const big = spec.eyes === 0 ? 0.07 : spec.eyes === 3 ? 0.03 : spec.eyes === 2 ? 0.02 : 0; if (big > 0.05) k.box(0.32, 0.17, 0.025, 0x1c1830, 0, y - 0.01, z + big, { r: 0.03, m: 'gloss' }); else for (const s of [-1, 1]) k.box(0.16, 0.1, 0.025, 0x1c1830, s * 0.09, y, z + big, { r: 0.012, m: 'gloss' }); k.box(0.36, 0.02, 0.028, 0xff4fa0, 0, y + (big > 0.05 ? 0.08 : 0.05), z + big, { r: 0.008, m: 'gloss' }); }
  if (boss) {   // shirt collar, tie and hover chair
    k.ring(rr(H * 0.52) * 0.98, 0.035, 0xffffff, 0, H * 0.52 + lift, 0); const tz = rr(H * 0.4) + 0.012;
    k.cyl(0.03, 0.022, 0.05, 0xd92f4b, 0, H * 0.5 + lift, rr(H * 0.5) + 0.03, { m: 'gloss' }); k.box(0.085, 0.3, 0.025, 0xd92f4b, 0, H * 0.36 + lift, tz + 0.012, { rx: -0.03, m: 'gloss' }); for (const d of [0.44, 0.36, 0.28]) k.box(0.088, 0.02, 0.027, 0xffd23f, 0, H * d + lift, tz + 0.013, { rz: 0.5, r: 0.004 });
    k.lathe([[0.0001, -0.16], [0.2, -0.13], [0.42, -0.02], [0.47, 0.06], [0.44, 0.1], [0.0001, 0.06]], 0x3f3a66, 0, 0, 0, { m: 'gloss' }); k.ring(0.455, 0.022, 0xffd23f, 0, 0.065, 0, { m: 'gloss', seg: 36 }); for (let i = 0; i < 12; i++) k.ball(0.022, i % 2 ? 0x6cf5ff : 0xff6fb0, Math.cos(i * 0.5236) * 0.42, -0.02, Math.sin(i * 0.5236) * 0.42, { m: 'glow', seg: 8, seg2: 6 }); k.cyl(0.15, 0.05, 0.06, 0x6cf5ff, 0, -0.19, 0, { m: 'glow' });
  }
  g.add(k.build());
  // arms hang from the shoulders so they can wave
  const arms = [-1, 1].map(s => {
    const a = new Kit(), L = 0.34; a.pill(0.045, L, skin, 0, -L / 2, 0, { m: skinM }); a.ball(0.066, skin, 0, -L - 0.05, 0, { m: skinM }); for (const f of [-1, 0, 1]) a.pill(0.019, 0.035, skin, f * 0.036, -L - 0.115, 0.012, { rz: f * 0.35, m: skinM }); a.pill(0.018, 0.03, skin, -s * 0.06, -L - 0.05, 0.03, { rz: -s * 0.9, m: skinM });
    const [, , sl, sn] = OUTFITS[spec.outfit || 0]; if (sl) { a.pill(0.054, L * sn, sl, 0, -L * sn / 2, 0); a.ring(0.052, 0.012, new THREE.Color(sl).multiplyScalar(0.8).getHex(), 0, -L * sn - 0.01, 0); }
    if (boss) a.cyl(0.056, 0.06, 0.06, 0xffffff, 0, -L + 0.01, 0);
    if (boss && s < 0) { a.box(0.24, 0.32, 0.02, 0x9a5b2c, 0.02, -L - 0.12, 0.09, { rx: -0.9 }); a.box(0.2, 0.26, 0.01, 0xffffff, 0.02, -L - 0.11, 0.105, { rx: -0.9, r: 0.004 }); }
    const m = a.build(), y = H * 0.5; m.position.set(s * (rr(y) - 0.01), y + lift, 0.02); m.rotation.set(-0.35, 0, s * 0.45); m.userData.s = s; g.add(m); return m;
  });
  let brows = null;
  if (boss) brows = [-1, 1].map(s => { const b = new Kit().box(0.13, 0.034, 0.045, 0x3d3350, 0, 0, 0, { r: 0.015 }).build(false); b.position.set(s * 0.115, ey + 0.135, front(0.115, ey + 0.13) + 0.03); g.add(b); return b; });
  g.userData = { eyes, lids, mouth, plain: !boss && spec.mouth === 0, sleepy: spec.mouth === 3 ? 0.3 : 0, arms, brows, talk: 0, squash: 0, mood: 0, wave: 0, top: H + lift, seed: Math.random() * 9 };
  return g;
}
const tv = new THREE.Vector3();
export function animateAlien(a, t, dt, target) {
  const u = a.userData; t += u.seed;
  for (const e of u.eyes) {
    if (target) { e.lookAt(tv.copy(target)); e.rotation.set(THREE.MathUtils.clamp(e.rotation.x, -0.6, 0.6), THREE.MathUtils.clamp(e.rotation.y, -0.7, 0.7), 0); }
  }
  // eyelids: blink, squint when cross, wide when happy. mouths flap while talking and droop when sad
  const b = t % 3.7, blink = b < 0.16 ? Math.sin(b / 0.16 * Math.PI) : 0, rest = u.mood < 0 ? -0.42 : u.mood > 0 ? -1.25 : -0.98 + u.sleepy;
  for (const l of u.lids) { const to = rest + (1.05 - rest) * blink; l.rotation.x += (to - l.rotation.x) * Math.min(1, dt * (blink ? 40 : 14)); l.rotation.z += ((u.mood < 0 ? -l.userData.side * 0.38 : 0) - l.rotation.z) * Math.min(1, dt * 9); }
  u.talk = Math.max(0, u.talk - dt); { const o = u.talk > 0 ? 1 + Math.abs(Math.sin(t * 17)) * 1.1 : 1, f = u.plain && u.mood < 0 ? -1 : 1, m = u.mouth; m.scale.y += (o * f - m.scale.y) * Math.min(1, dt * 22); m.scale.x += ((u.talk > 0 ? 0.9 + Math.sin(t * 11) * 0.12 : u.mood > 0 ? 1.22 : 1) - m.scale.x) * Math.min(1, dt * 14); }
  u.squash = Math.max(0, u.squash - dt * 2); u.wave = Math.max(0, u.wave - dt);
  const s = 1 + Math.sin(t * 2.4) * 0.012 - Math.sin(u.squash * 9.4) * u.squash * 0.22; a.scale.set((2 - s) * (u.size || 1), s * (u.size || 1), (2 - s) * (u.size || 1));
  for (const m of u.arms) { const up = u.wave > 0 && (m.userData.s > 0 || u.mood > 0) ? 2.3 + Math.sin(t * 14) * 0.3 : 0.45 + Math.sin(t * 2 + m.userData.s) * 0.05; m.rotation.z += (m.userData.s * up - m.rotation.z) * Math.min(1, dt * 10); }
  if (u.brows) u.brows.forEach((b, i) => { b.rotation.z += ((i ? 1 : -1) * (u.mood < 0 ? 0.45 : u.mood > 0 ? -0.25 : 0.12) - b.rotation.z) * Math.min(1, dt * 6); });
}
const rnd = n => Math.random() * n | 0;
export const randomSpec = () => ({ color: rnd(8), body: rnd(5), eyes: rnd(4), mouth: rnd(4), pattern: rnd(4), hat: rnd(9), extra: rnd(4), outfit: rnd(9) });
export const BOSS = { color: 2, body: 3, eyes: 2, mouth: 0, pattern: 0, hat: 0, extra: 0, outfit: 0 };
// tiny low-detail copy for shop shelves
export function makeDoll(spec, h = 0.17) { Kit.lod = 0.4; const a = makeAlien(spec), s = h / (a.userData.top + 0.12); Kit.lod = 1; return freeze(a, s, -h / 2); }
