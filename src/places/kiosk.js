// The booth used by every job and the shop, plus speech bubbles.
import * as THREE from 'three';
import { Kit, Screen, font, wrap } from '../kit.js';
import { shaft } from '../look.js';
import { makeDoll } from '../aliens.js';
import { toggleMusic } from '../audio.js';
import { save } from '../save.js';
import { travel } from '../core.js';

export const Y = 0.9;   // counter height
export function counter(env, w, d, x, z, base, top, trim) {
  const k = env.kit;
  k.box(w - 0.05, Y - 0.1, d - 0.05, base, x, (Y - 0.1) / 2 + 0.05, z, { r: 0.03 }); k.box(w - 0.09, 0.07, d - 0.09, 0x2d2740, x, 0.035, z);
  k.box(w, 0.05, d, top, x, Y - 0.025, z, { r: 0.018, m: 'gloss' }); k.box(w - 0.02, 0.022, d - 0.02, trim, x, Y - 0.062, z, { r: 0.008 });
  env.solid(w, 0.9, d, x, Y - 0.45, z); env.blots.push([x, 0.0115, z, w * 1.5, d * 1.35, 0.75]);
}
function doors(k, n, span, x, z, side, color, knob) {   // cupboard doors on the side that faces you
  for (let i = 0; i < n; i++) {
    const p = z - span / 2 + span * (i + 0.5) / n, w = span / n - 0.03;
    k.box(0.022, 0.58, w, color, x, 0.45, p, { r: 0.012 }); k.box(0.026, 0.46, w - 0.08, new THREE.Color(color).multiplyScalar(1.12).getHex(), x, 0.45, p, { r: 0.012 });
    k.pill(0.011, 0.07, knob, x + side * 0.026, 0.6, p + w * 0.32, { m: 'gloss' });
  }
}
export function kiosk(env, t, { front = true, title, back = true, posters = [] }) {
  const k = env.kit;
  // floor: chunky tiles
  k.box(2.3, 0.05, 2.7, t.dark, 0, -0.022, 0.2, { r: 0.02 });
  for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) k.box(0.345, 0.016, 0.345, (i + j) % 2 ? t.tileA : t.tileB, -0.88 + i * 0.352, 0.002, -0.86 + j * 0.352, { r: 0.007, seg: 1 });
  if (front) { counter(env, 1.96, 0.5, 0, -0.6, t.base, t.top, t.trim); for (let i = 0; i < 9; i++) k.cyl(0.028, 0.028, 0.76, i % 2 ? t.trim : t.base, -0.88 + i * 0.22, 0.45, -0.855, { seg: 10 }); }
  counter(env, 0.55, 1.25, -0.7, 0.27, t.base, t.top, t.trim); counter(env, 0.55, 1.25, 0.7, 0.27, t.base, t.top, t.trim);
  doors(k, 3, 1.2, -0.442, 0.27, 1, t.base, t.metal); doors(k, 3, 1.2, 0.442, 0.27, -1, t.base, t.metal);
  if (front) { k.box(5.4, 0.18, 0.9, t.base, 1.6, 0.09, -1.5, { r: 0.04 }); k.box(5.44, 0.04, 0.94, t.trim, 1.6, 0.17, -1.5, { m: 'gloss' }); }   // step for customers
  // side walls, posts and back wall
  for (const s of [-1, 1]) {
    k.box(0.07, 1.02, 1.9, t.wall, s * 1.02, 0.51, 0.1, { r: 0.025 }); k.box(0.11, 0.05, 1.94, t.trim, s * 1.02, 1.04, 0.1, { r: 0.02, m: 'gloss' }); env.solid(0.08, 1.06, 1.9, s * 1.03, 0.53, 0.1);
    for (const z of [-0.84, 1.42]) { k.cyl(0.045, 0.045, 2.5, t.metal, s * 1.02, 1.25, z, { m: 'gloss' }); for (const y of [0.05, 1.1, 2.4]) k.puck(0.065, 0.06, t.trim, s * 1.02, y, z, { m: 'gloss' }); }
  }
  k.box(2.1, 2.5, 0.08, t.wall, 0, 1.25, 1.46); env.solid(2.1, 2.5, 0.08, 0, 1.25, 1.48);
  for (let i = 0; i < 6; i++) k.box(0.3, 2.3, 0.02, i % 2 ? t.wall : t.wall2, -0.875 + i * 0.35, 1.25, 1.415, { r: 0.01 });
  if (back) {
  k.box(1.7, 0.035, 0.24, t.trim, 0, 1.45, 1.3, { m: 'gloss' }); k.box(1.7, 0.035, 0.24, t.trim, 0, 1.85, 1.3, { m: 'gloss' });
  for (let i = 0; i < 15; i++) { const y = i < 8 ? 1.468 : 1.868, x = -0.74 + (i % 8) * 0.21, c = [0xff6f61, 0xffd23f, 0x4fd9b0, 0xa67cf5, 0x59b8ff][i % 5], h = 0.1 + (i * 7 % 5) * 0.018; k.puck(0.045, h, c, x, y + h / 2, 1.3, { m: 'gloss' }); k.puck(0.036, 0.022, 0xffffff, x, y + h + 0.01, 1.3); }
  }
  posters.forEach((p, i) => poster(env, p, ...(p.at || [[-0.72, 1.55, 1.4, Math.PI], [0.72, 1.55, 1.4, Math.PI], [0, 2.2, 1.4, Math.PI]][i])));
  // roof (no shadow, so light gets in), striped awning with round edges, string of lights
  const r = new Kit(); r.box(2.34, 0.09, 2.6, t.roof, 0, 2.55, 0.28, { r: 0.04 }); r.box(2.1, 0.02, 2.3, 0xfff4e0, 0, 2.5, 0.28);
  for (let i = 0; i < 11; i++) { const c = i % 2 ? 0xffffff : t.awn, x = -1.05 + i * 0.21; r.box(0.21, 0.022, 0.62, c, x, 2.42, -1.24, { rx: -0.35, r: 0.008 }); r.cyl(0.105, 0.105, 0.022, c, x, 2.29, -1.53, { rx: Math.PI / 2 - 0.1, sz: 1.1 }); }
  for (let i = 0; i < 14; i++) { const u = i / 13 * 2 - 1; r.ball(0.024, [0xffe45c, 0xff8ad8, 0x7df0ff][i % 3], u * 0.96, 2.17 + 0.08 * Math.abs(Math.sin(u * 4.7)), -0.86, { m: 'glow', seg: 9, seg2: 7 }); }
  r.lathe([[0.17, -0.08], [0.1, 0.02], [0.02, 0.05]], t.trim, 0, 2.4, 0.2, { m: 'gloss' }); r.ball(0.07, 0xfff6c8, 0, 2.34, 0.2, { m: 'glow' }); env.group.add(r.build(false, true)); env.group.add(shaft(0, 2.36, 0.2, 0.85, 2.3));
  k.box(1.72, 0.27, 0.06, t.trim, 0, 2.36, -0.86, { m: 'gloss' });
  const sign = new Screen(1.62, 0.2, 1024); sign.mesh.position.set(0, 2.36, -0.826); env.group.add(sign.mesh);
  const board = text => sign.draw((c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#120a33'); g.addColorStop(1, '#3a2378'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.05)'; for (let y = 0; y < h; y += 6) c.fillRect(0, y, w, 2); c.shadowColor = '#ff9a2e'; c.shadowBlur = 22; c.fillStyle = '#ffd23f'; c.font = font(62); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h / 2 + 4, w - 40); c.shadowBlur = 0; }); board(title);
  // way home
  k.box(0.2, 0.3, 0.05, t.trim, 0.93, 1.33, -0.8, { ry: -0.6 }); env.labels.add('SHIP', 0.15, 0.05, '#fff', '#3d3478', 0.914, 1.44, -0.774, 0, -0.6); env.labels.add('hold', 0.09, 0.035, '#fff', '#3d3478', 0.914, 1.215, -0.774, 0, -0.6);
  env.button({ x: 0.912, y: 1.32, z: -0.772, r: 0.042, color: 0x4fbcf5, rx: Math.PI / 2, ry: -0.6, hold: 0.6, action: () => travel('ship') });
  return { board };
}
export function radio(env, x, z, ry) {
  const k = env.kit; k.at(x, Y, z, ry, 1, () => {
    k.box(0.24, 0.13, 0.1, 0xe8447a, 0, 0.075, 0, { r: 0.03 }); k.box(0.1, 0.03, 0.012, 0xfff0c4, 0, 0.11, 0.05, { r: 0.005 });
    for (const s of [-1, 1]) { k.puck(0.036, 0.014, 0x2a2140, s * 0.068, 0.062, 0.05, { rx: Math.PI / 2 }); k.puck(0.015, 0.02, 0xffd23f, s * 0.068, 0.062, 0.052, { rx: Math.PI / 2 }); k.box(0.03, 0.016, 0.06, 0x2a2140, s * 0.08, 0.008, 0); }
    k.cyl(0.003, 0.004, 0.2, 0xd8d8e4, 0.09, 0.23, -0.02, { rz: -0.4, m: 'gloss' }); k.ball(0.009, 0xff5a5a, 0.129, 0.323, -0.02);
  });
  env.button({ x, y: Y + 0.145, z, r: 0.02, color: 0x5de06a, action: toggleMusic });
}
export function bobble(env, x, z, y = Y) { const a = makeDoll(save.me, 0.27); a.position.set(x, y + 0.165, z); env.group.add(a); env.kit.puck(0.055, 0.03, 0x8a4f2c, x, y + 0.015, z, { m: 'gloss' }); env.blots.push([x, y + 0.001, z, 0.2, 0.2, 0.5]); return a; }
export function bell(env, x, z, action) {
  const k = env.kit; k.puck(0.062, 0.022, 0x2d2740, x, Y + 0.011, z); env.labels.add('SERVE', 0.13, 0.04, '#241b4d', '#ffd23f', x, Y + 0.003, z + 0.095, -Math.PI / 2);
  const b = env.button({ x, y: Y + 0.02, z, r: 0.048, ring: 0x2d2740, color: 0xffc21a, action }); b.cap.scale.y = 1.35; b.cap.add(new Kit().puck(0.012, 0.016, 0xffffff, 0, 0.044, 0, { m: 'gloss' }).build()); b.pos.y += 0.04; b.r = 0.075; return b;
}
export function bubble(env, w, h, x, y, z, ry, px = 512) {
  const s = new Screen(w, h, px); s.mesh.position.set(x, y, z); s.mesh.rotation.y = ry; s.mesh.visible = false; env.group.add(s.mesh);
  s.base = (tail, fn, bg = '#fff') => { s.mesh.visible = true; s.draw((c, W, H) => { c.shadowColor = 'rgba(30,14,80,.55)'; c.shadowBlur = 14; c.fillStyle = bg; c.beginPath(); c.roundRect(26, 8, W - 52, H - 44, 38); c.fill(); c.shadowBlur = 0; c.strokeStyle = '#241b4d'; c.lineWidth = 7; c.stroke(); c.fillStyle = bg; if (tail !== null) { const a = W * tail; c.beginPath(); c.moveTo(a - 24, H - 42); c.lineTo(a - 6, H - 2); c.lineTo(a + 30, H - 42); c.fill(); } c.fillStyle = '#241b4d'; c.textAlign = 'center'; c.textBaseline = 'middle'; fn(c, W, H - 36); }); };
  s.say = (text, tail = 0.5, size = 46) => s.base(tail, (c, W, H) => { let z = size + 2, n; do { z -= 2; c.font = font(z, 800); n = 1; let l = ''; for (const w of text.split(' ')) { if (l && c.measureText(l + w + ' ').width > W - 100) { n++; l = ''; } l += w + ' '; } } while (z > 20 && n * z * 1.16 > H - 40); wrap(c, text, W / 2, H / 2 + 4, W - 100, z * 1.16); });
  s.hide = () => { s.mesh.visible = false; }; return s;
}
export function heart(c, x, y, s, color) { c.fillStyle = color; c.beginPath(); c.moveTo(x, y + s * 0.45); c.bezierCurveTo(x - s * 0.9, y - s * 0.15, x - s * 0.45, y - s * 0.75, x, y - s * 0.25); c.bezierCurveTo(x + s * 0.45, y - s * 0.75, x + s * 0.9, y - s * 0.15, x, y + s * 0.45); c.fill(); }
// three floating answers to pick from: touch one, point and pull the trigger, click, or press 1-3
export function choices(env, z, pick) {
  const W = 0.66, H = 0.095, list = [0, 1, 2].map(i => { const s = new Screen(W, H, 768), b = env.panel(s.mesh, W, H, () => pick(i)); b.g.position.set(0, 1.185 - i * 0.108, z); b.s = s; return b; });
  return {
    show(texts, armed) { list.forEach((b, i) => { b.on = b.g.visible = true; b.armed = armed; b.s.draw((c, w, h) => { c.fillStyle = '#ffd23f'; c.beginPath(); c.roundRect(3, 3, w - 6, h - 6, 34); c.fill(); c.fillStyle = '#241b4d'; c.beginPath(); c.roundRect(9, 9, w - 18, h - 18, 28); c.fill(); c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(58, h / 2, 31, 0, 7); c.fill(); c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillStyle = '#241b4d'; c.font = font(42); c.fillText(i + 1, 58, h / 2 + 3); c.fillStyle = '#fff'; c.textAlign = 'left'; c.font = font(38, 800); c.fillText(texts[i], 108, h / 2 + 3, w - 135); }); }); },
    hide() { list.forEach(b => { b.on = b.g.visible = false; b.inside.clear(); }); }, list,
  };
}
// a wall poster: [big line, small line, background, text color]
export function poster(env, { big, small, bg = '#e8335a', fg = '#fff', w = 0.42, h = 0.52 }, x, y, z, ry) {
  const s = new Screen(w, h, 320); s.draw((c, W, H) => { c.fillStyle = '#fff6e0'; c.fillRect(0, 0, W, H); c.fillStyle = bg; c.fillRect(12, 12, W - 24, H - 24); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = fg; c.font = font(46); wrap(c, big, W / 2, H * 0.4, W - 44, 50); c.font = font(23, 700); wrap(c, small, W / 2, H * 0.8, W - 44, 27); });
  s.mesh.position.set(x, y, z); s.mesh.rotation.y = ry; env.group.add(s.mesh); return s;
}
// a big roadside sign outside, bunting, and saucers flying by
export function scenery(env, title, sub, color) {
  const k = new Kit(), css = '#' + color.toString(16).padStart(6, '0'); k.box(3.5, 1.7, 0.2, 0x241b4d, 4.6, 3.5, -7.5, { ry: -0.45, r: 0.12 }); for (const x of [-1.1, 1.1]) k.cyl(0.1, 0.14, 3, 0x8f94ab, 4.6 + x, 1.3, -7.5 + x * 0.48, { m: 'gloss' }); for (let i = 0; i < 26; i++) { const u = i / 26 * 4, s = u | 0, f = u - s, x = [-1.68 + f * 3.36, 1.68, 1.68 - f * 3.36, -1.68][s], y = [0.78, 0.78 - f * 1.56, -0.78, -0.78 + f * 1.56][s]; k.ball(0.06, i % 2 ? 0xffe45c : color, 4.6 + x * 0.9 - 0.05, 3.5 + y, -7.5 + x * 0.435 + 0.13, { m: 'glow', seg: 8, seg2: 6 }); }
  for (let i = 0; i < 12; i++) { const u = i / 11 * 2 - 1, c = [0xe8335a, 0xffd23f, 0x4fbcf5, 0x5de06a][i % 4]; for (const s of [-1, 1]) k.cyl(0.06, 0.0005, 0.12, c, s * 1.02, 2.32 + Math.abs(u) * 0.12, 0.3 + u * 1.05, { seg: 3, sx: 0.12 }); }   k.lathe([[3.9, -0.02], [3.85, 0.012], [2.2, 0.012]], 0x3d3560, 0, 0.012, -0.6, { seg: 56 }); k.ring(3.55, 0.035, color, 0, 0.03, -0.6, { m: 'glow', seg: 72, seg2: 4 }); k.ring(3.1, 0.018, 0xffffff, 0, 0.026, -0.6, { m: 'glow', seg: 72, seg2: 4 }); for (let i = 0; i < 20; i++) { const a = i * 0.31416; k.ball(0.05, i % 2 ? 0xffe45c : color, Math.cos(a) * 3.85, 0.05, -0.6 + Math.sin(a) * 3.85, { m: 'glow', seg: 8, seg2: 5 }); }
  for (const [x, z] of [[-3.1, -2.6], [3.1, -2.6], [-2.2, -3.7], [2.2, -3.7]]) { k.cyl(0.04, 0.07, 1.7, 0x59617d, x, 0.85, z, { m: 'gloss' }); k.ball(0.15, 0xfff0c0, x, 1.82, z, { m: 'glow' }); k.lathe([[0.2, 0], [0.1, 0.1], [0.02, 0.14]], 0x3d3560, x, 1.9, z, { m: 'gloss' }); }
  k.spark(4.6, 3.5, -7.2, 7, color); env.group.add(k.build(false, true));
  const s = new Screen(3.1, 1.35, 640); s.draw((c, W, H) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = css; c.shadowBlur = 26; c.fillStyle = '#fff'; c.font = font(86); wrap(c, title, W / 2, H * 0.38, W - 30, 84); c.fillStyle = css; c.font = font(34, 800); c.fillText(sub, W / 2, H * 0.84, W - 40); }); s.mesh.position.set(4.55, 3.5, -7.37); s.mesh.rotation.y = -0.45; env.group.add(s.mesh);
  const fly = [0, 1, 2].map(i => { const q = new Kit(); q.lathe([[0.0001, -0.2], [0.6, 0], [0.3, 0.2], [0.0001, 0.2]], [0xff6fb0, 0xffd23f, 0x7be0a8][i], 0, 0, 0, { m: 'gloss' }); q.dome(0.28, 0xbff6ff, 0, 0.18, 0, { m: 'gloss' }); for (let j = 0; j < 8; j++) q.ball(0.05, 0xffe45c, Math.cos(j * 0.785) * 0.5, -0.04, Math.sin(j * 0.785) * 0.5, { m: 'glow', seg: 7, seg2: 5 }); const m = q.build(false, true); env.group.add(m); return m; });
  return t => { fly.forEach((m, i) => { const u = ((t * (0.05 + i * 0.013) + i * 0.37) % 1) * 2 - 1; m.position.set(u * 34 * (i % 2 ? -1 : 1), 7 + i * 2.6 + Math.sin(t * 1.3 + i) * 0.6, -20 - i * 7); m.rotation.set(0, t, Math.sin(t + i) * 0.2); m.scale.setScalar(1.6); }); };
}
