// Model-building helpers. Lots of small shapes are merged into one mesh,
// so scenes can be detailed while staying fast enough for a Quest 2.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const MATS = {
  matte: new THREE.MeshLambertMaterial({ vertexColors: true }),
  gloss: new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x555555 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
};
const q = new THREE.Quaternion(), eu = new THREE.Euler(), m4 = new THREE.Matrix4(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), col = new THREE.Color();

const L = (n, min = 6) => Math.max(min, Math.round(n * Kit.lod));   // fewer segments for tiny models
export class Kit {
  static lod = 1;
  constructor() { this.parts = { matte: [], gloss: [], glow: [] }; this.base = new THREE.Matrix4(); }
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
  ball(r, c, x, y, z, o = {}) { return this.add(new THREE.SphereGeometry(r, L(o.seg ?? 16), L(o.seg2 ?? 11, 4)), c, x, y, z, o); }
  dome(r, c, x, y, z, o = {}) { return this.add(new THREE.SphereGeometry(r, L(20), L(8, 4), 0, Math.PI * 2, 0, Math.PI / 2), c, x, y, z, o); }
  ring(r, t, c, x, y, z, o = {}) { return this.add(new THREE.TorusGeometry(r, t, L(o.seg2 ?? 7, 4), L(o.seg ?? 24, 8), o.arc ?? Math.PI * 2), c, x, y, z, { rx: Math.PI / 2, ...o }); }
  pill(r, h, c, x, y, z, o = {}) { return this.add(new THREE.CapsuleGeometry(r, h, L(5, 2), L(12)), c, x, y, z, o); }
  lathe(pts, c, x, y, z, o = {}) { return this.add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), L(o.seg ?? 28, 10), o.from ?? 0, o.sweep ?? Math.PI * 2), c, x, y, z, o); }
  // chunky disc with soft edges
  puck(r, h, c, x, y, z, o = {}) {
    const e = Math.min(h / 2, r * 0.3, o.e ?? 0.012);
    return this.lathe([[0.0001, -h / 2], [r - e, -h / 2], [r - e * 0.3, -h / 2 + e * 0.3], [r, -h / 2 + e], [r, h / 2 - e], [r - e * 0.3, h / 2 - e * 0.3], [r - e, h / 2], [0.0001, h / 2]], c, x, y, z, o);
  }
  build(shadow = true) {
    const g = new THREE.Group();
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
    c.fillStyle = bg; c.fillRect(X, Y, W, H); c.fillStyle = fg; c.font = '900 46px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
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

// Sky, ground and scenery for a planet
export function makeWorld({ top, low, ground, ground2, moons = [], props }) {
  const g = new THREE.Group(), a = new THREE.Color(top), b = new THREE.Color(low);
  const sky = new THREE.SphereGeometry(150, 24, 16), sp = sky.attributes.position, sc = [];
  for (let i = 0; i < sp.count; i++) { const c = b.clone().lerp(a, THREE.MathUtils.smoothstep(sp.getY(i) / 150, -0.05, 0.6)); sc.push(c.r, c.g, c.b); }
  sky.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
  g.add(new THREE.Mesh(sky, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, depthWrite: false })));
  const pts = []; for (let i = 0; i < 700; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(130); if (!ground || v.y > 15) pts.push(v.x, v.y, v.z); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  g.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.6 })));
  if (ground) {
    const t = new THREE.PlaneGeometry(110, 110, 54, 54).rotateX(-Math.PI / 2), p = t.attributes.position, c1 = new THREE.Color(ground), c2 = new THREE.Color(ground2), cc = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z), n = Math.sin(x * 0.35) * Math.cos(z * 0.3) + 0.5 * Math.sin(x * 0.9 + z * 0.6);
      p.setY(i, -0.03 + THREE.MathUtils.smoothstep(d, 6, 40) * (n * 1.5 + 2.2)); const c = c1.clone().lerp(c2, THREE.MathUtils.clamp(0.5 + n * 0.4, 0, 1)); cc.push(c.r, c.g, c.b);
    }
    t.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); t.computeVertexNormals();
    const m = new THREE.Mesh(t, MATS.matte); m.receiveShadow = true; g.add(m);
  }
  const k = new Kit();
  for (const [r, c, x, y, z, ring] of moons) {
    k.ball(r, c, x, y, z, { seg: 28, seg2: 18 });
    for (let i = 0; i < 7; i++) { const v = new THREE.Vector3().randomDirection(); if (v.z < 0) v.z *= -1; k.ball(r * (0.1 + Math.random() * 0.14), new THREE.Color(c).multiplyScalar(0.8), x + v.x * r * 0.93, y + v.y * r * 0.93, z + v.z * r * 0.93); }
    if (ring) k.ring(r * 1.6, r * 0.12, ring, x, y, z, { rx: 1.3, ry: 0.3, sz: 0.2, seg: 48 });
  }
  props?.(k); g.add(k.build(false)); return g;
}
