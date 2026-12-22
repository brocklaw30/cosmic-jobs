// The look of the game: skies, reflections, neon rim light, glow, weather and hyperspace.
// Everything here is chosen to be cheap at run time so it holds up on a Quest 2.
import * as THREE from 'three';

const C = c => new THREE.Color(c);
export const U = {   // shared by every material
  uSky: { value: null }, uRimA: { value: C(0xff5fd0) }, uRimB: { value: C(0x5fe0ff) }, uRim: { value: 0.55 }, uTime: { value: 0 }, uPx: { value: 500 }, uGlow: { value: 1 },
};
export const LOOK = { fog: C(0x000000), sun: C(0xfff2dd), sky: C(0xffffff), bounce: C(0x8f7fb5), density: 0.01, power: 1.5 };

const EQ = 'vec2 eq(vec3 d){ return vec2(atan(d.z, d.x) * 0.15915494 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.31830989 + 0.5); }';
// adds coloured edge light to everything, and real sky reflections to shiny things
export function dress(mat, shiny) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D uSky; uniform vec3 uRimA; uniform vec3 uRimB; uniform float uRim;\n${EQ}`)
      .replace('#include <opaque_fragment>', `
        vec3 vv = normalize(vViewPosition); float ff = 1.0 - saturate(dot(normal, vv)); vec3 wn = inverseTransformDirection(normal, viewMatrix);
        vec3 rimc = mix(uRimA, uRimB, smoothstep(-0.6, 0.6, wn.x)) * (0.45 + 0.55 * smoothstep(-0.5, 0.8, wn.y));
        ${shiny ? `vec3 wr = inverseTransformDirection(reflect(-vv, normal), viewMatrix); float ff2 = ff * ff; float fr = 0.07 + 0.5 * ff2 * ff2;
        vec3 env = textureLod(uSky, eq(wr), 4.0).rgb; float box = smoothstep(0.80, 0.86, wr.y) * (1.0 - smoothstep(0.93, 0.98, wr.y));
        outgoingLight = outgoingLight * (1.0 - fr * 0.6) + env * fr * 1.25 + vec3(1.0, 0.97, 0.9) * box * 0.16;` : ''}
        outgoingLight += rimc * pow(ff, ${shiny ? '3.2' : '2.6'}) * uRim * (0.35 + diffuseColor.rgb);
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'look' + shiny; return mat;
}

// ---------- Sky: painted once per planet by the graphics chip, then just a picture ----------
const NOISE = `
  float h3(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 6; i++){ s += a * n3(p); p = p * 2.03 + 11.7; a *= 0.5; } return s; }`;
const painter = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false, toneMapped: false,
  uniforms: { top: { value: C(0) }, mid: { value: C(0) }, low: { value: C(0) }, na: { value: C(0) }, nb: { value: C(0) }, neb: { value: 1 }, cloud: { value: 0 }, aur: { value: 0 }, sd: { value: new THREE.Vector3() }, sc: { value: C(0) }, seed: { value: 0 }, space: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `varying vec2 vUv; uniform vec3 top, mid, low, na, nb, sd, sc; uniform float neb, cloud, aur, seed, space; ${NOISE}
  void main(){
    float a = (vUv.x - 0.5) * 6.2831853, e = (vUv.y - 0.5) * 3.1415927; vec3 d = vec3(cos(e) * cos(a), sin(e), cos(e) * sin(a)); float y = d.y;
    vec3 c = mix(low, mid, smoothstep(0.0, 0.28, y)); c = mix(c, top, smoothstep(0.18, 0.85, y)); c += low * 0.28 * exp(-abs(y) * 9.0) * (1.0 - space);
    if (space > 0.5) c = mix(mid, top, 0.5 + 0.5 * fbm(d * 1.4 + seed));
    vec3 q = d * 2.1 + seed; float w = fbm(q + 1.7), n = fbm(q + vec3(w * 2.4, w * 1.6, -w * 2.0)), m = fbm(q * 2.3 + n * 2.0);
    float up = mix(smoothstep(0.02, 0.45, y), 1.0, space); c += (na * pow(n, 2.6) * 2.6 + nb * pow(m, 3.6) * 3.4 * smoothstep(0.35, 0.7, w)) * neb * up;
    c *= 1.0 - 0.35 * neb * up * smoothstep(0.5, 0.75, fbm(q * 3.1 + 5.0));
    float g = max(dot(d, normalize(sd)), 0.0); c += sc * (pow(g, 900.0) * 5.0 + pow(g, 60.0) * 0.5 + pow(g, 7.0) * 0.24);
    float cl = fbm(vec3(d.x * 2.2, y * 13.0, d.z * 2.2) + seed * 1.3); cl = smoothstep(0.48, 0.72, cl) * smoothstep(0.0, 0.06, y) * (1.0 - smoothstep(0.2, 0.5, y)); c = mix(c, mix(low, vec3(1.0), 0.35) + sc * pow(g, 5.0) * 0.6, cl * cloud);
    if (aur > 0.0){ float s = a * 3.0 + fbm(vec3(d.x, d.z, seed) * 2.0) * 7.0, b = 0.26 + 0.1 * sin(s * 0.7), r = smoothstep(b, b + 0.03, y) * exp(-(y - b) * 6.0); c += aur * r * (0.45 + 0.55 * sin(s * 6.0 + fbm(d * 9.0) * 5.0)) * mix(na, nb, smoothstep(b, b + 0.45, y)); }
    gl_FragColor = vec4(max(c, 0.0), 1.0); }`,
})); painter.frustumCulled = false;
const pscene = new THREE.Scene(), pcam = new THREE.Camera(); pscene.add(painter);
let rt = null, gl = null; export const useRenderer = r => { gl = r; };
export function paintSky(w) {
  rt ||= new THREE.WebGLRenderTarget(2048, 1024, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
  const u = painter.material.uniforms, top = C(w.top), low = C(w.low); u.top.value.copy(top); u.low.value.copy(low); u.mid.value.copy(w.mid !== undefined ? C(w.mid) : top.clone().lerp(low, 0.55)); u.na.value.set(w.nebA ?? 0x7a3cff); u.nb.value.set(w.nebB ?? 0xff5fa8);
  u.neb.value = w.neb ?? 0.5; u.cloud.value = w.cloud ?? 0.6; u.aur.value = w.aurora ?? 0; u.sd.value.set(...(w.sunDir ?? [-0.55, 0.16, -0.82])); u.sc.value.set(w.sun ?? 0xffd9a0); u.seed.value = w.seed ?? 3; u.space.value = w.ground ? 0 : 1;
  const xr = gl.xr.enabled, old = gl.getRenderTarget(); gl.xr.enabled = false; gl.setRenderTarget(rt); gl.render(pscene, pcam); gl.setRenderTarget(old); gl.xr.enabled = xr;
  U.uSky.value = rt.texture; U.uRimA.value.set(w.rimA ?? 0xff7ad8); U.uRimB.value.set(w.rimB ?? 0x7ae8ff); U.uRim.value = w.rim ?? 0.42;
  LOOK.power = w.power ?? 1.5; LOOK.fog.copy(low); LOOK.density = w.ground ? w.fog ?? 0.013 : 0; LOOK.sky.copy(C(0xffffff).lerp(top.clone().lerp(low, 0.7), w.ground ? 0.2 : 0.06)); LOOK.bounce.copy(C(w.ground ?? 0x9a86c8).lerp(C(0x8f7fb5), 0.5)); LOOK.sun.set(w.key ?? 0xfff0da);
}
export const skyMesh = () => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uSky: U.uSky }, vertexShader: 'varying vec3 vd; void main(){ vd = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform sampler2D uSky; varying vec3 vd; ${EQ} void main(){ gl_FragColor = vec4(textureLod(uSky, eq(normalize(vd)), 0.0).rgb, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
  m.userData.ownMat = true; m.renderOrder = -10; return m;
};

// ---------- Glowing dots: halos, stars, weather and soft particles all share this idea ----------
const PT = 'uniform float uPx; float pz(float s, vec4 mv){ return clamp(s * projectionMatrix[1][1] * uPx / max(0.05, -mv.z), 0.0, 700.0); }';
const pointMat = (vs, fs, extra = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uPx: U.uPx, uGlow: U.uGlow }, vertexShader: `uniform float uTime; ${PT} ${vs}`, fragmentShader: `uniform float uGlow; ${fs}`, ...extra });
const HALO = pointMat('attribute vec4 hc; attribute float hs; varying vec3 vc; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); mv.z += hs * 0.22; vc = hc.rgb * (0.86 + 0.14 * sin(uTime * 2.6 + hc.a * 40.0)); gl_PointSize = pz(hs, mv); gl_Position = projectionMatrix * mv; }',
  'varying vec3 vc; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = max(0.0, 1.0 - d); gl_FragColor = vec4(vc, 1.0);\n#include <colorspace_fragment>\ngl_FragColor.rgb *= (a * a * a * 0.4 + pow(a, 9.0) * 0.4) * uGlow; }');
export function halos(list) {   // list of [x, y, z, size, color]
  const g = new THREE.BufferGeometry(), p = [], c = [], s = [], k = C(0); for (const [x, y, z, r, col] of list) { p.push(x, y, z); k.set(col); c.push(k.r, k.g, k.b, Math.random()); s.push(r); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('hc', new THREE.Float32BufferAttribute(c, 4)); g.setAttribute('hs', new THREE.Float32BufferAttribute(s, 1)); const m = new THREE.Points(g, HALO); m.renderOrder = 8; m.raycast = () => {}; m.userData.fx = 1; return m;
}
const STAR = pointMat('attribute float hs; attribute vec3 hc; varying vec3 vc; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vc = hc * (0.7 + 0.3 * sin(uTime * (1.0 + hs) + position.x)); gl_PointSize = max(1.6, pz(hs, mv)); gl_Position = projectionMatrix * mv; }',
  'varying vec3 vc; void main(){ vec2 p = abs(gl_PointCoord - 0.5) * 2.0; float d = length(p), cr = max(0.0, 1.0 - p.x * 9.0) * (1.0 - p.y) + max(0.0, 1.0 - p.y * 9.0) * (1.0 - p.x); gl_FragColor = vec4(vc, 1.0);\n#include <colorspace_fragment>\ngl_FragColor.rgb *= pow(max(0.0, 1.0 - d), 3.0) * 1.4 + cr * 0.45; }');
export function stars(n, minY) {
  const g = new THREE.BufferGeometry(), p = [], c = [], s = [], k = C(0), v = new THREE.Vector3(); for (let i = 0; i < n; i++) { v.randomDirection(); if (v.y < minY) { i--; continue; } v.multiplyScalar(180); p.push(v.x, v.y, v.z); k.setHSL([0.6, 0.08, 0.9, 0.5][i % 4], 0.7, 0.82); const b = Math.min(1, minY > 0 ? (v.y / 180 - minY) * 2.5 : 1); c.push(k.r * b, k.g * b, k.b * b); s.push(i % 23 === 0 ? 4 + Math.random() * 4 : 0.8 + Math.random() * 1.2); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('hc', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('hs', new THREE.Float32BufferAttribute(s, 1)); const m = new THREE.Points(g, STAR); m.renderOrder = -9; m.raycast = () => {}; m.frustumCulled = false; return m;
}
// weather: snow, embers, spores... moved entirely by the graphics chip
export function motes({ color = 0xffffff, color2 = color, size = 0.03, n = 220, fall = -0.1, sway = 0.3, solid = 0 }) {
  const g = new THREE.BufferGeometry(), p = [], c = [], a = C(color), b = C(color2); for (let i = 0; i < n; i++) { p.push(Math.random(), Math.random(), Math.random()); const k = a.clone().lerp(b, Math.random()); c.push(k.r, k.g, k.b, Math.random()); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('hc', new THREE.Float32BufferAttribute(c, 4));
  const m = pointMat(`attribute vec4 hc; varying vec4 vc; void main(){ float sd = hc.a * 6.28; vec3 q = vec3((position.x - 0.5) * 15.0, 0.0, -9.5 + position.z * 8.2); q.y = mod(position.y * 6.0 + uTime * ${fall.toFixed(3)} * (0.6 + hc.a), 6.0); q.x += sin(uTime * 0.6 + sd) * ${sway.toFixed(3)}; q.z += cos(uTime * 0.45 + sd * 2.0) * ${sway.toFixed(3)}; vec4 mv = viewMatrix * vec4(q, 1.0); float f = smoothstep(0.0, 0.6, q.y) * (1.0 - smoothstep(5.0, 6.0, q.y)); vc = vec4(hc.rgb, f * (0.65 + 0.35 * sin(uTime * 2.0 + sd * 5.0))); gl_PointSize = pz(${size.toFixed(4)} * (0.5 + hc.a), mv); gl_Position = projectionMatrix * mv; }`,
    `varying vec4 vc; void main(){ float a = max(0.0, 1.0 - length(gl_PointCoord - 0.5) * 2.0); a = ${solid ? 'smoothstep(0.0, 0.5, a)' : 'a * a'} * vc.a; gl_FragColor = vec4(vc.rgb, a);\n#include <colorspace_fragment>\n}`, solid ? { blending: THREE.NormalBlending } : {});
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 7; o.userData.ownMat = true; o.userData.fx = 1; o.raycast = () => {}; return o;
}
// soft puffs: fire, smoke, steam, sparkles
const N = 170, sp = Array.from({ length: N }, () => ({ l: 0, p: new THREE.Vector3(), v: new THREE.Vector3() })), sg = new THREE.BufferGeometry(), aP = new THREE.BufferAttribute(new Float32Array(N * 3), 3), aC = new THREE.BufferAttribute(new Float32Array(N * 4), 4), aS = new THREE.BufferAttribute(new Float32Array(N * 2), 2); let si = 0;
sg.setAttribute('position', aP); sg.setAttribute('hc', aC); sg.setAttribute('hs', aS);
export const softMesh = new THREE.Points(sg, pointMat('attribute vec4 hc; attribute vec2 hs; varying vec4 vc; varying float va; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vc = hc; va = hs.y; gl_PointSize = pz(hs.x, mv); gl_Position = projectionMatrix * mv; }',
  'varying vec4 vc; varying float va; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0, a = max(0.0, 1.0 - d); a = a * a * (3.0 - 2.0 * a); vec3 c = vc.rgb + vec3(1.0) * pow(a, 6.0) * va * 0.5;\ngl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\ngl_FragColor = vec4(gl_FragColor.rgb * a * vc.a, a * vc.a * (1.0 - va)); }', { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
softMesh.frustumCulled = false; softMesh.renderOrder = 9; softMesh.raycast = () => {};
const pc = C(0);
export function soft(pos, color, n, { speed, up, size, life }) {
  for (let i = 0; i < n; i++) { const q = sp[si]; q.l = q.L = life * (0.7 + Math.random() * 0.5); q.p.copy(pos); q.v.randomDirection().multiplyScalar(speed); q.v.y += up; q.s = size * (3.4 + Math.random() * 2.6); pc.set(Array.isArray(color) ? color[Math.random() * color.length | 0] : color); q.r = pc.r; q.g = pc.g; q.b = pc.b; const hi = Math.max(pc.r, pc.g, pc.b), lo = Math.min(pc.r, pc.g, pc.b); q.add = hi < 0.2 ? 0 : hi - lo < 0.15 ? 0.25 : 0.85; q.a = hi < 0.2 ? 0.55 : q.add < 0.5 ? 0.4 : 0.9; si = (si + 1) % N; }
}
export function updateSoft(dt) {
  sp.forEach((q, i) => { let s = 0; if (q.l > 0) { q.l -= dt; q.p.addScaledVector(q.v, dt); q.v.multiplyScalar(1 - dt * 1.1); const k = Math.max(0, q.l / q.L); s = q.s * (0.55 + (1 - k) * 0.9) * Math.min(1, (1 - k) * 8 + 0.3); aP.setXYZ(i, q.p.x, q.p.y, q.p.z); aC.setXYZW(i, q.r, q.g, q.b, q.a * Math.min(1, k * 2)); } aS.setXY(i, s, q.add || 0); });
  aP.needsUpdate = aC.needsUpdate = aS.needsUpdate = true;
}

// ---------- Soft contact shadows, all in one mesh ----------
const blot = (() => { const c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), x = c.getContext('2d'), d = x.createImageData(128, 128); for (let i = 0; i < 128 * 128; i++) { const u = Math.abs((i % 128) - 63.5) / 63.5, v = Math.abs((i / 128 | 0) - 63.5) / 63.5, q = Math.hypot(Math.max(0, u - 0.45), Math.max(0, v - 0.45)) / 0.55, a = Math.max(0, 1 - q); d.data[i * 4 + 3] = 255 * a * a * (3 - 2 * a); } x.putImageData(d, 0, 0); return new THREE.CanvasTexture(c); })();
const blotMat = new THREE.MeshBasicMaterial({ map: blot, color: 0x1a0f3a, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexColors: true });
export function blots(list) {   // [x, y, z, width, depth, strength]
  const g = new THREE.BufferGeometry(), p = [], u = [], c = [], ix = []; list.forEach(([x, y, z, w, d, a = 0.5], i) => { for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(x + s * w / 2, y, z + t * d / 2); u.push(s / 2 + 0.5, t / 2 + 0.5); c.push(1, 1, 1, a); } const o = i * 4; ix.push(o, o + 2, o + 1, o, o + 3, o + 2); });
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(ix); const m = new THREE.Mesh(g, blotMat); m.renderOrder = 1; m.raycast = () => {}; return m;
}
// a beam of light under a lamp
const shaftMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime }, vertexShader: 'varying float vy; varying vec3 vn, vp; void main(){ vy = uv.y; vn = normalMatrix * normal; vec4 mv = modelViewMatrix * vec4(position, 1.0); vp = mv.xyz; gl_Position = projectionMatrix * mv; }', fragmentShader: 'varying float vy; varying vec3 vn, vp; uniform float uTime; void main(){ float e = pow(abs(dot(normalize(vn), normalize(vp))), 2.0); gl_FragColor = vec4(vec3(1.0, 0.93, 0.72) * vy * vy * e * 0.17, 1.0); }' });
export function shaft(x, y, z, r, h) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, r, h, 28, 1, true), shaftMat); m.position.set(x, y - h / 2, z); m.renderOrder = 6; m.raycast = () => {}; m.userData.fx = 1; return m; }

// ---------- Hyperspace ----------
export const tunnel = new THREE.Mesh(new THREE.SphereGeometry(1.2, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, uniforms: { uTime: U.uTime, a: { value: 0 }, hue: { value: C(0x6cf5ff) } }, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec3 d; uniform float uTime, a; uniform vec3 hue; float h(float n){ return fract(sin(n * 91.7) * 47453.5); }
  void main(){ vec3 v = normalize(d); float r = acos(clamp(-v.z, -1.0, 1.0)), an = atan(v.y, v.x) / 6.2831853 + 0.5, z = 1.0 / max(0.05, r); vec3 c = mix(vec3(0.02, 0.0, 0.09), hue * 0.16, smoothstep(0.0, 2.4, r));
    for (int i = 0; i < 3; i++){ float k = 46.0 + float(i) * 31.0, id = floor(an * k), s = h(id + float(i) * 57.0), f = fract(z * 0.35 + uTime * (0.9 + s * 1.3) + s * 9.0), w = 1.0 - abs(fract(an * k) - 0.5) * 2.0; float st = smoothstep(0.55, 1.0, f) * smoothstep(1.0, 0.985, f) * w * w * step(0.35, s); c += st * mix(hue, vec3(1.0, 0.45, 0.85), h(id * 3.0)) * 2.1 * smoothstep(0.05, 0.6, r); }
    c += (hue * 0.5 + 0.6) * exp(-r * 6.5) * (1.1 + 0.2 * sin(uTime * 9.0)); float rg = fract(z * 0.22 + uTime * 0.7); c += hue * smoothstep(0.9, 1.0, rg) * 0.22 * smoothstep(0.1, 0.8, r);
    gl_FragColor = vec4(c, a);\n#include <colorspace_fragment>\n}` })); tunnel.renderOrder = 998; tunnel.visible = false; tunnel.frustumCulled = false;
