import * as THREE from 'three';

// Every ingredient: display name, radius, height (metres) and its colour on order bubbles.
// To add one: put it here, give it a shape in makeItemMesh, then add it to BIN_TYPES
// in main.js and (if customers can order it) FILLINGS in orders.js.
export const INGREDIENTS = {
  bunBottom: { name: 'Bottom bun', r: 0.062, h: 0.024, css: '#e0a050' },
  bunTop: { name: 'Top bun', r: 0.062, h: 0.042, css: '#e0a050' },
  patty: { name: 'Cooked patty', r: 0.06, h: 0.022, css: '#6b3a1e' },
  cheese: { name: 'Cheese', r: 0.06, h: 0.012, css: '#ffc02e' },
  lettuce: { name: 'Lettuce', r: 0.064, h: 0.014, css: '#6cc644' },
  tomato: { name: 'Tomato', r: 0.052, h: 0.014, css: '#ee4433' },
  onion: { name: 'Onion', r: 0.05, h: 0.014, css: '#c58be0' },
  slug: { name: 'Moon slug', r: 0.05, h: 0.034, css: '#38c6d9' },
  cup: { name: 'Cup', r: 0.036, h: 0.11, css: '#ffffff' },
};

const cache = new Map();
export function mat(color, glow = false) {
  const k = color + (glow ? 'g' : '');
  if (!cache.has(k)) cache.set(k, glow ? new THREE.MeshBasicMaterial({ color }) : new THREE.MeshLambertMaterial({ color }));
  return cache.get(k);
}
export const box = (w, h, d, c, glow) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c, glow));
export const cyl = (a, b, h, c, seg = 20, glow) => new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, seg), mat(c, glow));
const ball = (r, c) => new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), mat(c));

const own = c => { const m = new THREE.MeshLambertMaterial({ color: c }); m.userData.own = true; return m; };

const GEO = {
  dome: new THREE.SphereGeometry(0.062, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2),
  seed: new THREE.SphereGeometry(0.0035, 6, 4),
};

export function makeItemMesh(type) {
  const g = new THREE.Group(), { r, h } = INGREDIENTS[type];
  const add = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); g.add(m); return m; };
  if (type === 'bunBottom') { add(cyl(r, r * 0.92, h, 0xd9923f, 24)); add(cyl(r * 0.95, r * 0.95, 0.002, 0xffe2a8, 24), 0, h / 2); }
  if (type === 'bunTop') {
    const d = add(new THREE.Mesh(GEO.dome, mat(0xd9923f)), 0, -h / 2); d.scale.y = h / 0.062;
    add(cyl(r * 0.97, r * 0.97, 0.002, 0xffe2a8, 24), 0, -h / 2);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.012 + i * 0.0035; add(new THREE.Mesh(GEO.seed, mat(0xfff3d6)), Math.cos(a) * q, h * (Math.sqrt(1 - (q / 0.062) ** 2) - 0.5), Math.sin(a) * q); }
  }
  if (type === 'patty') { const m = cyl(r, r, h, 0xe8808a, 22); m.material = own(0xe8808a); m.name = 'meat'; add(m); }
  if (type === 'cheese') { add(box(r * 1.9, h * 0.6, r * 1.9, 0xffc02e)); }
  if (type === 'lettuce') { for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, m = add(cyl(0.028, 0.024, h * 0.6, i % 2 ? 0x6cc644 : 0x86db5c, 9), Math.cos(a) * 0.038, 0, Math.sin(a) * 0.038); m.rotation.set(Math.sin(a) * 0.15, 0, -Math.cos(a) * 0.15); } add(cyl(0.035, 0.035, h * 0.6, 0xa5ea7c, 12)); }
  if (type === 'tomato') { add(cyl(r, r, h, 0xe23b2e, 22)); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; add(cyl(0.012, 0.012, h + 0.002, 0xff8a70, 10), Math.cos(a) * 0.028, 0, Math.sin(a) * 0.028); } }
  if (type === 'onion') for (const q of [0.046, 0.032, 0.018]) { const m = add(new THREE.Mesh(new THREE.TorusGeometry(q, 0.006, 6, 24), mat(q === 0.032 ? 0xf6e6ff : 0xc58be0))); m.rotation.x = Math.PI / 2; }
  if (type === 'slug') {
    const b = add(ball(0.03, 0x38c6d9), 0, -0.002); b.scale.set(1.6, 0.52, 0.8);
    for (const z of [-0.01, 0.01]) { add(cyl(0.003, 0.003, 0.024, 0x38c6d9, 6), 0.034, 0.014, z); add(ball(0.006, 0xffffff), 0.034, 0.028, z); add(ball(0.003, 0x111111), 0.039, 0.028, z); }
  }
  if (type === 'cup') {
    const shell = add(new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.75, h, 20, 1, true), mat(0xf4f4ff))); shell.material = CUP;
    add(cyl(r * 0.75, r * 0.75, 0.004, 0xffffff, 20), 0, -h / 2 + 0.002);
    const stripe = add(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r * 0.86, 0.025, 20, 1, true), mat(0xe63975))); stripe.scale.set(1.03, 1, 1.03);
    const f = add(cyl(r * 0.88, r * 0.74, 1, 0x7dffb0, 18)); f.name = 'fizz'; f.visible = false;
  }
  return g;
}
const CUP = new THREE.MeshLambertMaterial({ color: 0xf4f4ff, side: THREE.DoubleSide });

export function setCupFill(mesh, v) {
  const f = mesh.getObjectByName('fizz'), h = INGREDIENTS.cup.h * 0.88 * v;
  f.visible = v > 0; f.scale.y = h; f.position.y = -INGREDIENTS.cup.h / 2 + 0.004 + h / 2;
}
const RAW = new THREE.Color(0xe8808a), DONE = new THREE.Color(0x7a4120), BURNT = new THREE.Color(0x15100e);
export function tintPatty(mesh, t, cooked, burnt) {
  const c = mesh.getObjectByName('meat').material.color;
  if (t < cooked) c.lerpColors(RAW, DONE, t / cooked);
  else c.lerpColors(DONE, BURNT, THREE.MathUtils.clamp((t - cooked - (burnt - cooked) * 0.5) / ((burnt - cooked) * 0.5), 0, 1));
}

export function makeLabel(text, w, h, fg, bg) {
  const c = document.createElement('canvas'); c.height = 96; c.width = Math.round(96 * w / h);
  const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, c.width, 96);
  x.fillStyle = fg; x.font = 'bold 62px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, c.width / 2, 52, c.width - 16);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
}

// Random alien: colour, body shape, number of eyes, and something on its head
export function makeAlien() {
  const pickOne = a => a[Math.random() * a.length | 0];
  const color = pickOne([0x7bd651, 0xff8fc7, 0x5cc8ff, 0xffa23a, 0xb98bff, 0xf2e14c]);
  const g = new THREE.Group(), fat = 0.24 + Math.random() * 0.09;
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(fat, 0.85, 8, 22), mat(color)); body.position.y = 0.85; g.add(body);
  const belly = ball(fat * 0.8, 0xffffff); belly.scale.set(0.8, 1.2, 0.4); belly.position.set(0, 0.85, fat * 0.78); g.add(belly);
  const n = pickOne([1, 2, 3]), r = n === 1 ? 0.12 : n === 2 ? 0.08 : 0.062, eyes = [];
  for (let i = 0; i < n; i++) {
    const e = new THREE.Group(); e.position.set((i - (n - 1) / 2) * r * 2.15, 1.38 + (n === 3 && i === 1 ? 0.06 : 0), fat * 0.82);
    e.add(ball(r, 0xffffff)); const p = ball(r * 0.5, 0x1a1030); p.position.set(0, -r * 0.12, r * 0.68); e.add(p); g.add(e); eyes.push(e);
  }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 8, 16, Math.PI), mat(0x3a1030)); mouth.rotation.z = Math.PI; mouth.position.set(0, 1.21, fat * 0.99); g.add(mouth);
  for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.3, 4, 10), mat(color)); a.position.set(s * (fat + 0.05), 0.95, 0.1); a.rotation.set(-0.5, 0, s * 0.45); g.add(a); }
  const top = 0.85 + 0.425 + fat, hat = Math.random() * 3 | 0;
  if (hat === 0) for (const s of [-1, 1]) { const a = cyl(0.01, 0.01, 0.2, color, 8); a.position.set(s * 0.09, top + 0.06, 0); a.rotation.z = -s * 0.3; g.add(a); const b = ball(0.03, 0xffd23f); b.position.set(s * 0.12, top + 0.17, 0); g.add(b); }
  if (hat === 1) { const b = cyl(0.2, 0.2, 0.02, 0x2a2140, 24); b.position.y = top - 0.03; g.add(b); const c = cyl(0.12, 0.13, 0.17, 0x2a2140, 24); c.position.y = top + 0.06; g.add(c); }
  if (hat === 2) for (let i = 0; i < 5; i++) { const s = cyl(0, 0.035, 0.12, 0xe63975, 10); s.position.set(0, top + 0.03 - Math.abs(i - 2) * 0.015, (i - 2) * 0.07); s.rotation.x = (i - 2) * 0.3; g.add(s); }
  g.userData = { eyes, squash: 0 };
  return g;
}
