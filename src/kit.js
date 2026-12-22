// Model-building helpers. Lots of small shapes are merged into one mesh,
// so scenes can be detailed while staying fast enough for a Quest 2.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dress, halos, stars, motes, skyMesh, paintSky } from './look.js';

export const MATS = {
  matte: dress(new THREE.MeshLambertMaterial({ vertexColors: true }), false),
  gloss: dress(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0x4a4a4a }), true),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
};
const q = new THREE.Quaternion(), eu = new THREE.Euler(), m4 = new THREE.Matrix4(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), col = new THREE.Color();

const L = (n, min = 6) => Math.max(min, Math.round(n * Kit.lod));   // fewer segments for tiny models
export class Kit {
  static lod = 1;
  constructor() { this.parts = { matte: [], gloss: [], glow: [] }; this.base = new THREE.Matrix4(); this.halo = []; }
  // everything added inside fn is placed relative to this position / rotation / scale
  at(x, y, z, ry, s, fn) {
    const old = this.base.clone();
    this.base.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s)));
    fn(this); this.base.copy(old); return this;
  }
  add(geo, color, x = 0, y = 0, z = 0, o = {}) {
    color = this.tint?.[color] ?? color;
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n);
    s3.set(o.sx ?? o.s ?? 1, o.sy ?? o.s ?? 1, o.sz ?? o.s ?? 1);
    m4.compose(p3.set(x, y, z), q.setFromEuler(eu.set(o.rx || 0, o.ry || 0, o.rz || 0)), s3).premultiply(this.base);
    g.applyMatrix4(m4);
    const n = g.attributes.normal, c = new Float32Array(n.count * 3), glow = o.m === 'glow';
    col.set(color);
    for (let i = 0; i < n.count; i++) {   // soft fake shading: undersides darker
      const k = glow ? 1 : 0.86 + 0.14 * n.getY(i);
      c[i * 3] = col.r * k; c[i * 3 + 1] = col.g * k; c[i * 3 + 2] = col.b * k;
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    this.parts[o.m || 'matte'].push(g); return this;
  }
  box(w, h, d, c, x, y, z, o = {}) { return this.add(new RoundedBoxGeometry(w, h, d, Kit.lod < 1 ? 1 : o.seg ?? 2, Math.min(o.r ?? 0.02, w / 2.01, h / 2.01, d / 2.01)), c, x, y, z, o); }
  cyl(a, b, h, c, x, y, z, o = {}) { return this.add(new THREE.CylinderGeometry(a, b, h, L(o.seg ?? 20), 1, !!o.open), c, x, y, z, o); }
  spark(x, y, z, size, c) { const v = new THREE.Vector3(x, y, z).applyMatrix4(this.base); this.halo.push([v.x, v.y, v.z, size * this.base.getMaxScaleOnAxis(), c]); }   // a soft glow around something bright
  ball(r, c, x, y, z, o = {}) { if (o.m === 'glow' && r > 0.011) this.spark(x, y, z, r * (r > 0.05 ? 5 : 7), c); return this.add(new THREE.SphereGeometry(r, L(o.seg ?? 16), L(o.seg2 ?? 11, 4)), c, x, y, z, o); }
  dome(r, c, x, y, z, o = {}) { return this.add(new THREE.SphereGeometry(r, L(20), L(8, 4), 0, Math.PI * 2, 0, Math.PI / 2), c, x, y, z, o); }
  ring(r, t, c, x, y, z, o = {}) { return this.add(new THREE.TorusGeometry(r, t, L(o.seg2 ?? 7, 4), L(o.seg ?? 24, 8), o.arc ?? Math.PI * 2), c, x, y, z, { rx: Math.PI / 2, ...o }); }
  pill(r, h, c, x, y, z, o = {}) { return this.add(new THREE.CapsuleGeometry(r, h, L(5, 2), L(12)), c, x, y, z, o); }
  lathe(pts, c, x, y, z, o = {}) { return this.add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), L(o.seg ?? 28, 10), o.from ?? 0, o.sweep ?? Math.PI * 2), c, x, y, z, o); }
  // chunky disc with soft edges
  puck(r, h, c, x, y, z, o = {}) {
    const e = Math.min(h / 2, r * 0.3, o.e ?? 0.012);
    return this.lathe([[0.0001, -h / 2], [r - e, -h / 2], [r - e * 0.3, -h / 2 + e * 0.3], [r, -h / 2 + e], [r, h / 2 - e], [r - e * 0.3, h / 2 - e * 0.3], [r - e, h / 2], [0.0001, h / 2]], c, x, y, z, o);
  }
  build(shadow = true, glow = false) {
    const g = new THREE.Group(); if (glow && this.halo.length) g.add(halos(this.halo));
    for (const k in this.parts) if (this.parts[k].length) {
      const m = new THREE.Mesh(mergeGeometries(this.parts[k]), MATS[k]);
      this.parts[k].forEach(p => p.dispose());
      m.castShadow = m.receiveShadow = shadow && k !== 'glow'; g.add(m);
    }
    return g;
  }
}

// All the little labels in a place share one texture
export class Labels {
  constructor() {
    this.c = Object.assign(document.createElement('canvas'), { width: 1024, height: 2048 });
    this.x = this.c.getContext('2d'); this.px = 0; this.py = 0; this.geos = [];
  }
  add(text, w, h, fg, bg, x, y, z, rx = 0, ry = 0, rz = 0) {
    const H = 72, W = Math.min(1024, Math.round(H * w / h)), c = this.x;
    if (this.px + W > 1024) { this.px = 0; this.py += H + 4; }
    if (this.py + H > 2048) console.error('label sheet full'); const X = this.px, Y = this.py; this.px += W + 4;
    c.fillStyle = bg; c.fillRect(X, Y, W, H); { const g = c.createLinearGradient(0, Y, 0, Y + H); g.addColorStop(0, 'rgba(255,255,255,.28)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.18)'); c.fillStyle = g; c.fillRect(X, Y, W, H); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 4; c.strokeRect(X + 4, Y + 4, W - 8, H - 8); } c.fillStyle = fg; c.font = '900 46px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, X + W / 2, Y + H / 2 + 3, W - 14);
    const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
    for (let i = 0; i < 4; i++) uv.setXY(i, (X + 0.5 + uv.getX(i) * (W - 1)) / 1024, 1 - (Y + 0.5 + (1 - uv.getY(i)) * (H - 1)) / 2048);
    g.applyMatrix4(m4.compose(p3.set(x, y, z), q.setFromEuler(eu.set(rx, ry, rz, 'YXZ')), s3.set(1, 1, 1))); eu.order = 'XYZ';
    this.geos.push(g);
  }
  build() {
    if (!this.geos.length) return new THREE.Group();
    const t = new THREE.CanvasTexture(this.c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = new THREE.Mesh(mergeGeometries(this.geos), new THREE.MeshBasicMaterial({ map: t })); m.userData.ownMat = true; return m;
  }
}

// A panel you can redraw at any time
export class Screen {
  constructor(w, h, px = 512) {
    this.c = Object.assign(document.createElement('canvas'), { width: px, height: Math.round(px * h / w) });
    this.x = this.c.getContext('2d'); this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: this.t, transparent: true })); this.mesh.userData.ownMat = true;
  }
  draw(fn) { this.x.clearRect(0, 0, this.c.width, this.c.height); fn(this.x, this.c.width, this.c.height); this.t.needsUpdate = true; }
}
export const font = (px, w = 900) => `${w} ${px}px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif`;
export function wrap(c, text, x, y, max, line) {   // centred on y
  const lines = [''];
  for (const w of text.split(' ')) { const t = lines.at(-1) + w + ' '; if (c.measureText(t).width > max && lines.at(-1)) lines.push(w + ' '); else lines[lines.length - 1] = t; }
  lines.forEach((l, i) => c.fillText(l.trim(), x, y + (i - (lines.length - 1) / 2) * line, max));
}
// Squash a whole model into a few meshes (for shop dolls)
export function freeze(obj, scale, dy) {
  const g = new THREE.Group(), by = new Map(), f = new THREE.Matrix4().makeScale(scale, scale, scale).setPosition(0, dy, 0); obj.updateMatrixWorld(true);
  obj.traverse(o => { if (o.isMesh && o.visible) { const q = o.geometry.clone().applyMatrix4(o.matrixWorld).applyMatrix4(f); by.has(o.material) ? by.get(o.material).push(q) : by.set(o.material, [q]); } });
  for (const [m, l] of by) { const x = new THREE.Mesh(mergeGeometries(l), m); l.forEach(q => q.dispose()); x.castShadow = m !== MATS.glow; g.add(x); }
  dispose(obj); return g;
}
export function dispose(obj) {
  obj.traverse(o => { if (o.geometry && !o.userData.shared) o.geometry.dispose(); if (o.userData.ownMat) { o.material.map?.dispose(); o.material.dispose(); } });
  obj.removeFromParent();
}

// Height of the land at a point (flat near the booth, hills further out)
const bump = (x, z) => Math.sin(x * 0.35) * Math.cos(z * 0.3) + 0.5 * Math.sin(x * 0.9 + z * 0.6);
export const landAt = (x, z) => -0.03 + THREE.MathUtils.smoothstep(Math.hypot(x, z), 6, 40) * (bump(x, z) * 1.25 + 1.1);
// Sky, ground and scenery for a planet
export function makeWorld(w) {
  const { ground, ground2, moons = [], props } = w, g = new THREE.Group(), v = new THREE.Vector3(), low = new THREE.Color(w.low);
  paintSky(w); g.add(skyMesh(), stars(ground ? 420 : 900, ground ? 0.16 : -1));
  const k = new Kit();
  if (ground) {
    const t = new THREE.PlaneGeometry(130, 130, 84, 84).rotateX(-Math.PI / 2), p = t.attributes.position, c1 = new THREE.Color(ground), c2 = new THREE.Color(ground2), hi = new THREE.Color(0xffffff), c = new THREE.Color(), cc = [];
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), n = bump(x, z), f = Math.sin(x * 2.3 + Math.sin(z * 1.7) * 2) * Math.sin(z * 2.9 + x * 0.4); p.setY(i, landAt(x, z) + f * 0.05 * THREE.MathUtils.smoothstep(Math.hypot(x, z), 5, 12)); c.copy(c1).lerp(c2, THREE.MathUtils.clamp(0.5 + n * 0.45 + f * 0.12, 0, 1)); if (n > 0.55) c.lerp(hi, (n - 0.55) * 0.35); cc.push(c.r, c.g, c.b); }
    t.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); t.computeVertexNormals(); const m = new THREE.Mesh(t, MATS.matte); m.receiveShadow = true; g.add(m);
    // far mountains, fading into the haze
    for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283 + (i * 7 % 5) * 0.03, d = 47 + (i * 13 % 4) * 6, h = 3.4 + (i * 29 % 11) * 0.72, far = new THREE.Color(ground2).lerp(low, 0.08 + (i % 3) * 0.1).getHex(); k.lathe([[h * 1.5, 0], [h * 0.95, h * 0.35], [h * 0.62, h * 0.55], [h * 0.22, h * 0.88], [0.0001, h]], far, Math.cos(a) * d, 0.2, Math.sin(a) * d, { seg: 7 + i % 3, ry: i, sx: 1 + (i % 3) * 0.25 }); }
    // glowing crystals and little stones scattered around
    const cr = w.crystal ?? 0x9df0ff; for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.36 + (i % 2) * 0.1, d = 7.5 + (i * 5 % 7) * 1.7, x = Math.cos(a) * d, z = Math.sin(a) * d, y = landAt(x, z); if (Math.abs(x) < 1.6) continue; for (let j = 0; j < 4; j++) k.lathe([[0.0001, 0], [0.13, 0.12], [0.1, 0.6 + j * 0.12], [0.0001, 0.85 + j * 0.16]], j % 2 ? cr : new THREE.Color(cr).lerp(hi, 0.45).getHex(), x + Math.cos(j * 1.7) * 0.2, y - 0.08, z + Math.sin(j * 1.7) * 0.2, { seg: 5, m: 'glow', rz: Math.cos(j * 1.7) * -0.35, rx: Math.sin(j * 1.7) * 0.35 }); k.spark(x, y + 0.45, z, 2.4, new THREE.Color(cr).multiplyScalar(0.7).getHex()); }
    for (let i = 0; i < 90; i++) { const a = i * 2.4, d = 3.6 + i * 0.16, x = Math.cos(a) * d, z = Math.sin(a) * d - 2; if (Math.abs(x) < 2.6 && z > -3) continue; const s = 0.05 + (i * 7 % 5) * 0.03; k.ball(s, i % 2 ? ground2 : new THREE.Color(ground).multiplyScalar(0.8).getHex(), x, landAt(x, z) + s * 0.25, z, { seg: 6, seg2: 4, sy: 0.65 }); }
  }
  // moons with bands, craters and a soft atmosphere
  for (const [r, c, x, y, z, ring] of moons) {
    const s = new THREE.SphereGeometry(r, 40, 28).toNonIndexed(), p = s.attributes.position, a = new THREE.Color(c), b = new THREE.Color(c).multiplyScalar(0.62), d = new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.5), o = new THREE.Color(), cc = [];
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).divideScalar(r); const n = Math.sin(v.y * 11 + Math.sin(v.x * 5 + v.z * 4) * 1.1) * 0.5 + 0.5, q = Math.sin(v.x * 9 + r) * Math.sin(v.y * 8) * Math.sin(v.z * 9) * 0.5 + 0.5, li = THREE.MathUtils.smoothstep(v.x * -0.5 + v.y * 0.5 + v.z * 0.6, -0.55, 0.7); o.copy(b).lerp(a, n).lerp(d, q * 0.35).multiplyScalar(0.18 + li * 0.95); cc.push(o.r, o.g, o.b); }
    s.deleteAttribute('uv'); s.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); s.translate(x, y, z); k.parts.glow.push(s); k.spark(x, y, z - r, r * 5.2, new THREE.Color(c).multiplyScalar(0.7).getHex());
    if (ring) for (let i = 0; i < 4; i++) k.ring(r * (1.42 + i * 0.16), r * 0.06, new THREE.Color(ring).multiplyScalar([0.95, 0.6, 0.85, 0.45][i]).getHex(), x, y, z, { rx: 1.3, ry: 0.3, sz: 0.12, seg: 64, seg2: 4, m: 'glow' });
  }
  props?.(k); g.add(k.build(false, true)); if (w.motes) g.add(motes(w.motes)); g.traverse(o => { if (o.isMesh && o.material === MATS.glow) o.userData.far = 1; }); return g;
}
