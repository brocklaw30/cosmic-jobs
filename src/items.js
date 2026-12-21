// Everything you can pick up. r = half width, h = height (metres), css = colour on order lists.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { hatInto, extraInto, makeDoll, PARTS } from './aliens.js';
import { save } from './save.js';

const T = 6.283;
export const ITEMS = {
  // --- burger truck ---
  bunBottom: { name: 'Bottom bun', r: 0.064, h: 0.026, css: '#e8a552', make: k => k.puck(0.064, 0.024, 0xdc9440, 0, -0.001, 0).puck(0.058, 0.004, 0xffe4b0, 0, 0.012, 0) },
  bunTop: { name: 'Top bun', r: 0.064, h: 0.044, css: '#e8a552', make: k => { k.lathe([[0.0001, 0.024], [0.03, 0.021], [0.052, 0.009], [0.064, -0.008], [0.062, -0.018], [0.056, -0.021], [0.0001, -0.021]].reverse(), 0xdc9440, 0, 0, 0, { m: 'gloss' }); for (let i = 0; i < 16; i++) { const a = i * 2.4, q = 0.009 + i * 0.0026; k.ball(0.0036, 0xfff3d6, Math.cos(a) * q, 0.0245 - q * q * 6.5, Math.sin(a) * q, { seg: 6, seg2: 4, sx: 1.5 }); } } },
  patty: { name: 'Cooked patty', bin: 'Raw patty', r: 0.062, h: 0.024, css: '#7a4120', make: () => {} },
  cheese: { name: 'Cheese', r: 0.06, h: 0.012, css: '#ffc42e', make: k => { k.box(0.112, 0.007, 0.112, 0xffc42e, 0, 0, 0, { r: 0.003, m: 'gloss' }); for (const [x, z] of [[1, 1], [-1, -1], [1, -1], [-1, 1]]) k.box(0.03, 0.006, 0.03, 0xffb91c, x * 0.05, -0.006, z * 0.05, { ry: 0.78, rx: z * 0.5, rz: -x * 0.5, r: 0.002 }); } },
  lettuce: { name: 'Lettuce', r: 0.066, h: 0.014, css: '#6cc644', make: k => { k.puck(0.045, 0.008, 0xa8ea80, 0, 0, 0); for (let i = 0; i < 14; i++) { const a = i / 14 * T; k.ball(0.018, i % 2 ? 0x5fbd3a : 0x82da58, Math.cos(a) * 0.05, i % 2 ? 0.003 : -0.003, Math.sin(a) * 0.05, { sy: 0.32, seg: 8, seg2: 6 }); } } },
  tomato: { name: 'Tomato', r: 0.052, h: 0.014, css: '#ee4433', make: k => { k.puck(0.052, 0.013, 0xe0301f, 0, 0, 0, { m: 'gloss' }); k.puck(0.045, 0.0145, 0xff6a50, 0, 0, 0); for (let i = 0; i < 6; i++) { const a = i / 6 * T; k.ball(0.011, 0xffa488, Math.cos(a) * 0.028, 0, Math.sin(a) * 0.028, { sy: 0.72, seg: 8 }); k.ball(0.003, 0xffe9a0, Math.cos(a) * 0.028, 0.0078, Math.sin(a) * 0.028, { seg: 6, seg2: 4, sy: 0.5 }); } } },
  onion: { name: 'Onion', r: 0.05, h: 0.014, css: '#c58be0', make: k => [0.045, 0.032, 0.019].forEach((q, i) => k.ring(q, 0.006, i === 1 ? 0xf6e6ff : 0xb56fd8, 0, 0, 0, { m: 'gloss' })) },
  slug: { name: 'Moon slug', r: 0.05, h: 0.036, css: '#38c6d9', make: k => { k.ball(0.03, 0x38c6d9, 0, -0.002, 0, { sx: 1.6, sy: 0.52, sz: 0.8, m: 'gloss' }); for (let i = 0; i < 4; i++) k.ball(0.007, 0x1b8fa8, -0.03 + i * 0.016, 0.012, i % 2 ? 0.006 : -0.006, { sy: 0.5, seg: 8 }); for (const z of [-0.01, 0.01]) { k.cyl(0.003, 0.003, 0.026, 0x38c6d9, 0.034, 0.014, z, { seg: 6 }); k.ball(0.007, 0xffffff, 0.034, 0.028, z, { seg: 8 }); k.ball(0.004, 0x111111, 0.039, 0.028, z, { seg: 6 }); } } },
  cup: { name: 'Fizz drink', bin: 'Cup', r: 0.037, h: 0.11, css: '#58e89a', make: k => { k.lathe([[0.0001, -0.055], [0.027, -0.055], [0.036, 0.05], [0.039, 0.054], [0.034, 0.053], [0.0255, -0.05], [0.0001, -0.05]], 0xfafaff, 0, 0, 0); k.cyl(0.0365, 0.0335, 0.034, 0xe8447a, 0, 0.004, 0, { open: true }); k.ball(0.011, 0xffd23f, 0, 0.004, 0.0335, { sz: 0.35 }); } },
  // --- saucer garage ---
  battery: { name: 'Battery', r: 0.045, h: 0.13, css: '#5de06a', make: k => { k.puck(0.042, 0.1, 0x2c9c4a, 0, -0.01, 0, { m: 'gloss' }); k.cyl(0.0428, 0.0428, 0.03, 0xffd23f, 0, 0.005, 0); k.puck(0.02, 0.022, 0xd8d8e4, 0, 0.05, 0, { m: 'gloss' }); k.box(0.012, 0.03, 0.006, 0xffffff, 0, -0.03, 0.041, { r: 0.002 }); k.box(0.03, 0.012, 0.006, 0xffffff, 0, -0.03, 0.041, { r: 0.002 }); } },
  bulb: { name: 'Glow bulb', r: 0.045, h: 0.13, css: '#ffe45c', make: k => { k.ball(0.044, 0xfff0a0, 0, 0.022, 0, { m: 'glow' }); k.cyl(0.024, 0.02, 0.05, 0xb8bccb, 0, -0.038, 0, { m: 'gloss' }); for (const y of [-0.05, -0.036, -0.022]) k.ring(0.024, 0.004, 0x8b90a5, 0, y, 0, { m: 'gloss' }); } },
  coil: { name: 'Zap coil', r: 0.045, h: 0.13, css: '#59b8ff', make: k => { k.puck(0.042, 0.022, 0x3a3f55, 0, -0.054, 0); k.cyl(0.013, 0.016, 0.1, 0x59617d, 0, 0, 0); for (let i = 0; i < 5; i++) k.ring(0.034 - i * 0.004, 0.007, 0xff8a3a, 0, -0.034 + i * 0.017, 0, { m: 'gloss' }); k.ball(0.022, 0x7ddcff, 0, 0.052, 0, { m: 'glow' }); } },
  thruster: { name: 'Thruster', r: 0.048, h: 0.13, css: '#ff6f61', make: k => { k.lathe([[0.02, -0.065], [0.03, -0.01], [0.028, 0.01], [0.046, 0.06], [0.04, 0.06], [0.02, 0.01]], 0xe0453a, 0, 0, 0, { m: 'gloss' }); k.ring(0.043, 0.006, 0xffd23f, 0, 0.06, 0, { m: 'gloss' }); k.ball(0.028, 0xffb347, 0, 0.03, 0, { m: 'glow', sy: 0.6 }); for (let i = 0; i < 3; i++) k.box(0.008, 0.05, 0.03, 0xb8302a, Math.cos(i * 2.09) * 0.03, -0.035, Math.sin(i * 2.09) * 0.03, { ry: -i * 2.09 + Math.PI / 2, r: 0.003 }); } },
  dish: { name: 'Antenna', r: 0.05, h: 0.13, css: '#e6e6f5', make: k => { k.cyl(0.009, 0.018, 0.08, 0x59617d, 0, -0.025, 0); k.lathe([[0.0001, -0.02], [0.03, -0.012], [0.05, 0.012], [0.047, 0.014], [0.028, -0.006], [0.0001, -0.014]], 0xf1f1fb, 0, 0.03, 0.005, { rx: 0.6, m: 'gloss' }); k.cyl(0.003, 0.003, 0.05, 0xe8447a, 0, 0.045, 0.02, { rx: 0.6 }); k.ball(0.01, 0xff5a5a, 0, 0.064, 0.034, { m: 'glow' }); } },
  duck: { name: 'Rubber duck', r: 0.045, h: 0.1, css: '#ffd23f', make: k => { k.ball(0.042, 0xffd21f, 0, -0.018, 0, { sy: 0.75, sz: 1.2, m: 'gloss' }); k.ball(0.028, 0xffd21f, 0, 0.026, 0.022, { m: 'gloss' }); k.ball(0.013, 0xff8a2a, 0, 0.02, 0.052, { sy: 0.45, sx: 1.2 }); for (const s of [-1, 1]) { k.ball(0.005, 0x111111, s * 0.013, 0.034, 0.045, { seg: 8 }); k.ball(0.02, 0xf5bd10, s * 0.036, -0.012, -0.008, { sx: 0.5, sz: 1.3 }); } } },
  broken: { name: 'Broken part', r: 0.045, h: 0.12, css: '#777', make: k => { k.puck(0.04, 0.06, 0x4a4550, 0, -0.03, 0); k.cyl(0.02, 0.03, 0.05, 0x2d2a33, 0.006, 0.02, 0, { rz: -0.35 }); k.box(0.02, 0.05, 0.02, 0x5d5866, -0.02, 0.02, 0.012, { rz: 0.5 }); for (const s of [-1, 1]) k.cyl(0.003, 0.003, 0.05, s > 0 ? 0xe0453a : 0x59b8ff, s * 0.018, 0.042, -0.01, { rz: -s * 0.7, seg: 6 }); } },
  sponge: { name: 'Sponge', r: 0.06, h: 0.05, css: '#ffd23f', make: k => { k.box(0.12, 0.034, 0.08, 0xffd84d, 0, 0.007, 0, { r: 0.01 }); k.box(0.12, 0.014, 0.08, 0x3fb86a, 0, -0.017, 0, { r: 0.004 }); for (let i = 0; i < 10; i++) k.ball(0.006, 0xd9a820, -0.048 + (i * 0.037) % 0.1, 0.022, -0.03 + (i * 0.023) % 0.06, { sy: 0.4, seg: 6, seg2: 4 }); } },
  ...Object.fromEntries([['Pink', 0xff5fa8], ['Blue', 0x3aa0ff], ['Green', 0x52cf5a]].map(([n, c]) => ['spray' + n, { name: n + ' paint', r: 0.035, h: 0.15, css: '#' + c.toString(16), paint: c, make: k => { k.puck(0.034, 0.11, 0xe9e9f2, 0, -0.02, 0, { m: 'gloss' }); k.cyl(0.0348, 0.0348, 0.06, c, 0, -0.02, 0); k.dome(0.033, 0xc9c9d6, 0, 0.034, 0, { sy: 0.5, m: 'gloss' }); k.cyl(0.013, 0.013, 0.026, c, 0, 0.061, 0, { m: 'gloss' }); } }])),
  // --- parcel post ---
  gem: { name: 'Space gem', r: 0.035, h: 0.06, css: '#ff5fa8', make: k => { k.add(new THREE.ConeGeometry(0.036, 0.036, 7), 0xff5fa8, 0, -0.012, 0, { rx: Math.PI, m: 'gloss' }); k.cyl(0.022, 0.036, 0.018, 0xff8cc4, 0, 0.015, 0, { seg: 7, m: 'gloss' }); } },
  sock: { name: 'Lone sock', r: 0.035, h: 0.07, css: '#59b8ff', make: k => { k.pill(0.02, 0.04, 0x4fa8f0, -0.008, 0.006, 0); k.pill(0.02, 0.03, 0x4fa8f0, 0.012, -0.018, 0, { rz: Math.PI / 2 }); k.cyl(0.023, 0.023, 0.014, 0xffffff, -0.008, 0.032, 0); for (const y of [0.002, 0.016]) k.cyl(0.0208, 0.0208, 0.006, 0xffd23f, -0.008, y, 0); k.ball(0.016, 0xffffff, 0.034, -0.018, 0, { sx: 0.7 }); } },
  globe: { name: 'Snow globe', r: 0.035, h: 0.08, css: '#bfe9ff', make: k => { k.puck(0.034, 0.024, 0x8a4f2c, 0, -0.028, 0, { m: 'gloss' }); k.ball(0.032, 0xc4ecff, 0, 0.008, 0, { m: 'gloss' }); k.cyl(0.001, 0.014, 0.03, 0x3fa85a, 0, 0.012, 0.024, { seg: 10 }); for (let i = 0; i < 9; i++) k.ball(0.003, 0xffffff, Math.sin(i * 2.1) * 0.028, 0.008 + Math.cos(i * 1.3) * 0.018, Math.cos(i * 2.1) * 0.028, { seg: 5, seg2: 4, m: 'glow' }); } },
  cactus: { name: 'Tiny cactus', r: 0.035, h: 0.09, css: '#52b85a', make: k => { k.cyl(0.028, 0.02, 0.034, 0xe07a45, 0, -0.026, 0); k.cyl(0.031, 0.031, 0.01, 0xef8f58, 0, -0.01, 0); k.pill(0.017, 0.03, 0x4fb85a, 0, 0.018, 0); k.pill(0.008, 0.014, 0x4fb85a, 0.024, 0.02, 0); k.pill(0.007, 0.01, 0x4fb85a, -0.023, 0.012, 0); k.ball(0.009, 0xff6fb0, 0, 0.05, 0); } },
  rock: { name: 'Pet rock', r: 0.035, h: 0.05, css: '#a39bb5', make: k => { k.add(new THREE.DodecahedronGeometry(0.033, 1), 0x9d95b0, 0, 0, 0, { sy: 0.75 }); for (const s of [-1, 1]) { k.ball(0.01, 0xffffff, s * 0.012, 0.012, 0.026, { seg: 10 }); k.ball(0.005, 0x111111, s * 0.012, 0.012, 0.034, { seg: 6 }); } } },
  toot: { name: 'Party horn', r: 0.04, h: 0.05, css: '#ffb02e', make: k => { k.cyl(0.026, 0.006, 0.08, 0xffb02e, 0, 0, 0, { rz: Math.PI / 2, m: 'gloss' }); k.ring(0.026, 0.004, 0xe8447a, -0.04, 0, 0, { rx: 0, ry: Math.PI / 2 }); k.cyl(0.0175, 0.0155, 0.01, 0x8a5cf0, -0.004, 0, 0, { rz: Math.PI / 2 }); } },
  ...Object.fromEntries([['Star', 0xe8335a, 'red star'], ['Moon', 0x3a7dff, 'blue moon'], ['Leaf', 0x37b24d, 'green leaf']].map(([n, c, l]) => ['stamp' + n, { name: l[0].toUpperCase() + l.slice(1) + ' stamp', r: 0.035, h: 0.11, css: '#' + c.toString(16), stamp: c, make: k => { k.puck(0.036, 0.024, c, 0, -0.042, 0, { m: 'gloss' }); k.lathe([[0.02, -0.03], [0.01, 0], [0.012, 0.02], [0.0001, 0.02]], 0xa9672f, 0, 0, 0); k.ball(0.024, 0xc07a3c, 0, 0.034, 0, { m: 'gloss' }); } }])),
  ...Object.fromEntries([['Gold', 0xffc21a], ['Pink', 0xff5fa8]].map(([n, c]) => ['ribbon' + n, { name: n + ' ribbon', r: 0.04, h: 0.045, css: '#' + c.toString(16), ribbon: c, make: k => { k.cyl(0.036, 0.036, 0.03, c, 0, 0, 0, { m: 'gloss' }); for (const y of [-0.018, 0.018]) k.puck(0.042, 0.006, 0xf4efe4, 0, y, 0); k.box(0.004, 0.028, 0.05, c, 0.037, 0, 0.026, { r: 0.001 }); } }])),
  // --- everywhere ---
  paycheck: { name: 'Paycheck', r: 0.09, h: 0.02, css: '#bfe8c0', make: k => { k.box(0.2, 0.006, 0.1, 0xd4f5cf, 0, 0, 0, { r: 0.002 }); k.box(0.18, 0.007, 0.012, 0x3c9c54, 0, 0.0005, -0.034, { r: 0.001 }); for (const z of [-0.008, 0.01]) k.box(0.11, 0.007, 0.006, 0x7cbf86, -0.03, 0.0005, z, { r: 0.001 }); k.cyl(0.02, 0.02, 0.008, 0xffc21a, 0.065, 0.001, 0.012, { m: 'gloss' }); k.box(0.07, 0.007, 0.004, 0x2a2140, -0.04, 0.0005, 0.032, { r: 0.001 }); } },
  orbCook: { name: 'Planet Grubulon', r: 0.055, h: 0.11, make: k => orb(k, 0xff8a5c, 0xffd23f, 0xe8447a) },
  orbGarage: { name: 'Planet Rustorb', r: 0.055, h: 0.11, make: k => { orb(k, 0xc46a3a, 0x8f4526); k.ring(0.072, 0.007, 0xe9c08a, 0, 0, 0, { rx: 1.25, sz: 0.5, m: 'gloss' }); } },
  orbPost: { name: 'Planet Postopia', r: 0.055, h: 0.11, make: k => { orb(k, 0x8fd8ff, 0xffffff); k.dome(0.0565, 0xffffff, 0, 0, 0, { sy: 0.99, s: 1.0, rx: 0, sx: 0.8, sz: 0.8 }); } },
  orbShop: { name: 'Planet Zorptown', r: 0.055, h: 0.11, make: k => { orb(k, 0x52cf8a, 0xb98bff); for (let i = 0; i < 9; i++) { const a = i * 0.7; k.box(0.012, 0.03 + (i % 3) * 0.01, 0.012, [0xff5fa8, 0xffd23f, 0x59b8ff][i % 3], Math.cos(a) * 0.045, 0.034, Math.sin(a) * 0.045, { r: 0.002, rz: -Math.cos(a) * 0.9, rx: Math.sin(a) * 0.9 }); } } },
};
function orb(k, a, b, c = b) { k.ball(0.055, a, 0, 0, 0, { m: 'gloss', seg: 24, seg2: 16 }); for (let i = 0; i < 11; i++) { const y = 1 - 2 * (i + 0.5) / 11, r = Math.sqrt(1 - y * y), t = i * 2.4; k.ball(0.016 + (i % 3) * 0.004, i % 2 ? b : c, Math.cos(t) * r * 0.046, y * 0.046, Math.sin(t) * r * 0.046, { seg: 10 }); } }

// --- shopping planet stock ---
const decor = {
  lamp: k => { k.lathe([[0.05, -0.1], [0.028, -0.055], [0.034, -0.045]], 0xd8d8e4, 0, 0, 0, { m: 'gloss' }); k.lathe([[0.033, -0.045], [0.042, -0.01], [0.024, 0.065], [0.0001, 0.065]], 0x8a3cff, 0, 0, 0, { m: 'gloss' }); for (const [x, y, r] of [[0.004, -0.018, 0.024], [-0.006, 0.02, 0.018], [0.003, 0.048, 0.011]]) k.ball(r, 0xff8ad8, x, y, 0.016, { m: 'glow' }); k.lathe([[0.025, 0.064], [0.014, 0.1], [0.0001, 0.1]], 0xd8d8e4, 0, 0, 0, { m: 'gloss' }); },
  plant: k => { k.cyl(0.05, 0.036, 0.07, 0xff8a5c, 0, -0.06, 0); k.cyl(0.054, 0.054, 0.014, 0xffa67e, 0, -0.026, 0); for (let i = 0; i < 7; i++) { const a = i * 0.9; k.pill(0.007, 0.08, 0x3fae5a, Math.cos(a) * 0.022, 0.018, Math.sin(a) * 0.022, { rz: -Math.cos(a) * 0.4, rx: Math.sin(a) * 0.4 }); k.ball(0.017, i % 2 ? 0xff5fa8 : 0x7df0ff, Math.cos(a) * 0.045, 0.072, Math.sin(a) * 0.045, { m: 'gloss' }); } },
  boombox: k => { k.box(0.21, 0.13, 0.08, 0xe8447a, 0, -0.02, 0); k.box(0.2, 0.03, 0.082, 0xffd23f, 0, 0.022, 0, { r: 0.005 }); for (const s of [-1, 1]) { k.puck(0.04, 0.012, 0x2a2140, s * 0.057, -0.035, 0.042, { rx: Math.PI / 2 }); k.puck(0.017, 0.016, 0x7df0ff, s * 0.057, -0.035, 0.044, { rx: Math.PI / 2, m: 'gloss' }); } k.ring(0.07, 0.007, 0xd8d8e4, 0, 0.04, 0, { rx: 0, arc: Math.PI, sy: 0.6, m: 'gloss' }); },
  disco: k => { for (let i = 0; i < 70; i++) { const y = 1 - 2 * (i + 0.5) / 70, r = Math.sqrt(1 - y * y), t = i * 2.4; k.box(0.021, 0.021, 0.01, [0xffffff, 0xbfe9ff, 0xffc4ec, 0xe6ecff][i % 4], Math.sin(t) * r * 0.075, y * 0.075, Math.cos(t) * r * 0.075, { ry: t, r: 0.002, seg: 1, m: i % 5 ? 'gloss' : 'glow' }); } k.ball(0.074, 0x9aa0b8, 0, 0, 0, { m: 'gloss' }); k.cyl(0.012, 0.012, 0.03, 0x555566, 0, 0.09, 0); },
  pet: k => { k.puck(0.07, 0.02, 0x3f3a66, 0, -0.09, 0); k.puck(0.062, 0.02, 0xe9c08a, 0, -0.075, 0); k.at(0, -0.035, 0, -0.8, 1.05, () => ITEMS.slug.make(k)); k.ring(0.066, 0.004, 0xbfe9ff, 0, 0.06, 0, { m: 'gloss' }); k.puck(0.07, 0.016, 0x3f3a66, 0, 0.07, 0); for (let i = 0; i < 4; i++) k.cyl(0.004, 0.004, 0.14, 0xbfe9ff, Math.cos(i * 1.57 + 0.78) * 0.065, 0, Math.sin(i * 1.57 + 0.78) * 0.065, { m: 'gloss', seg: 6 }); },
};
// Prices, in the same order as the lists in aliens.js (0 = free, never sold)
const PRICES = {
  outfit: [0, 45, 50, 90, 80, 100, 40, 120, 70], hat: [0, 15, 20, 20, 30, 40, 45, 60, 200], extra: [0, 10, 25, 30, 35],
  body: [40, 40, 40, 40, 40], eyes: [30, 30, 30, 45], mouth: [20, 20, 20, 25], color: [25, 25, 25, 25, 25, 25, 25, 25, 250], pattern: [0, 30, 25, 50],
};
export const PRODUCTS = [];
for (const [key, , list] of PARTS) list.forEach((o, i) => { if (PRICES[key][i]) PRODUCTS.push({ id: `${key}_${i}`, name: o[0], price: PRICES[key][i], kind: key, index: i }); });
for (const [n, name, price] of [['plant', 'Space plant', 30], ['lamp', 'Lava lamp', 40], ['boombox', 'Boombox', 60], ['pet', 'Pet slug', 80], ['disco', 'Disco ball', 120]]) PRODUCTS.push({ id: 'decor_' + n, name, price, kind: 'decor', decor: n });
export const DEPARTMENTS = [['OUTFITS', ['outfit']], ['HATS', ['hat']], ['EXTRAS', ['extra']], ['BODIES', ['body', 'eyes', 'mouth']], ['SKINS', ['color', 'pattern']], ['SHIP', ['decor']]];
for (const p of PRODUCTS) {
  const d = ITEMS['p_' + p.id] = { name: p.name, r: 0.07, h: 0.16, product: p };
  if (p.kind === 'decor') d.make = k => decor[p.decor](k);
  else if (p.kind === 'hat') d.make = k => k.at(0, -0.06, 0, 0, 0.6, () => hatInto(k, p.index, 0));
  else if (p.id === 'extra_2') d.make = k => k.at(0, 0, 0, 0, 1.2, () => extraInto(k, 2, 0, 0, 0.2));
  else if (p.id === 'extra_3') d.make = k => k.at(0, 0.05, 0, 0, 0.55, () => extraInto(k, 3, 0, 0.15, 0.15));
  else if (p.id === 'extra_1') d.make = k => k.box(0.13, 0.075, 0.015, 0xffffff, 0, 0, 0, { r: 0.006 }).box(0.13, 0.024, 0.017, 0xe8447a, 0, 0.026, 0.001, { r: 0.004 });
  else if (p.id === 'extra_4') d.make = k => { for (const s of [-1, 1]) k.box(0.075, 0.05, 0.014, 0x1c1830, s * 0.042, 0, 0, { r: 0.006, m: 'gloss' }); k.box(0.17, 0.012, 0.016, 0xff4fa0, 0, 0.025, 0, { r: 0.004, m: 'gloss' }); };
  else d.build = () => makeDoll({ ...save.me, ...(p.kind === 'outfit' ? { extra: 0 } : p.kind === 'pattern' || p.kind === 'color' ? { outfit: 0 } : {}), [p.kind]: p.index });   // a mini you, trying it on
}

const cache = {};
const PATTY = new Kit().puck(0.062, 0.024, 0xffffff, 0, 0, 0, { e: 0.009 }); for (let i = 0; i < 12; i++) PATTY.ball(0.008, 0xdddddd, Math.cos(i * 2.4) * (0.012 + i * 0.0035), 0.0105, Math.sin(i * 2.4) * (0.012 + i * 0.0035), { sy: 0.5, seg: 7, seg2: 5 });
const PG = PATTY.build().children[0].geometry;
const FIZZ = new THREE.CylinderGeometry(0.033, 0.027, 1, 16), FIZZM = new THREE.MeshLambertMaterial({ color: 0x58e89a, emissive: 0x1c6a40 });
export function makeItem(type) {
  const g = new THREE.Group();
  if (type === 'patty') { const m = new THREE.Mesh(PG, new THREE.MeshPhongMaterial({ vertexColors: true, color: 0xf08a90, shininess: 30, specular: 0x333333 })); m.name = 'meat'; m.castShadow = true; m.userData.shared = m.userData.ownMat = true; g.add(m); return g; }
  if (ITEMS[type].build) return ITEMS[type].build();
  if (!cache[type]) { const k = new Kit(); ITEMS[type].make(k); cache[type] = k.build(); }
  for (const m of cache[type].children) { const c = m.clone(); c.userData.shared = true; g.add(c); }
  if (type === 'cup') { const f = new THREE.Mesh(FIZZ, FIZZM); f.name = 'fizz'; f.visible = false; f.userData.shared = true; g.add(f); }
  return g;
}
export function setFill(mesh, v) { const f = mesh.getObjectByName('fizz'), h = 0.094 * v; f.visible = v > 0; f.scale.set(0.8 + v * 0.2, h, 0.8 + v * 0.2); f.position.y = -0.05 + h / 2; }
const RAW = new THREE.Color(0xf08a90), DONE = new THREE.Color(0x8a4a24), BURNT = new THREE.Color(0x1a1412);
export function tintPatty(mesh, t, cooked, burnt) {
  const c = mesh.getObjectByName('meat').material.color;
  if (t < cooked) c.lerpColors(RAW, DONE, t / cooked); else c.lerpColors(DONE, BURNT, THREE.MathUtils.clamp((t - cooked) / (burnt - cooked) * 2 - 1, 0, 1));
}
