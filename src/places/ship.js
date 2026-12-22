// Your spaceship: pick a planet, design your alien, show off your stuff.
import * as THREE from 'three';
import { Kit, Labels, Screen, font, wrap, makeWorld, dispose } from '../kit.js';
import { makeAlien, animateAlien, PARTS } from '../aliens.js';
import { makeItem, PRODUCTS } from '../items.js';
import { save, store, erase, owns, own, RANKS } from '../save.js';
import { PEOPLE, LEVELS, levelOf } from '../people.js';
import { head, dock, travel, dressHands, puff, confetti } from '../core.js';
import { sfx, sfx2, toggleMusic } from '../audio.js';
import { counter, heart, Y } from './kiosk.js';

const INFO = { orbCook: ['cook', 'GRUBULON', 'Cosmic Diner Chef', '#ff8a5c'], orbGarage: ['garage', 'RUSTORB', 'Saucer Mechanic', '#e08a4a'], orbPost: ['post', 'POSTOPIA', 'Parcel Post Clerk', '#8fd8ff'], orbClinic: ['clinic', 'MEDULLA', 'Alien Doctor', '#7ff0c8'], orbShop: ['shop', 'ZORPTOWN', 'Shopping planet', '#7be0a8'] };
const BOWL = new THREE.Vector3(0, Y + 0.075, -0.58);
export default env => {
  const k = env.kit, L = env.labels; let orb = null, me, disco = null;
  env.group.add(makeWorld({ mid: 0x1a1048, nebA: 0x8a4fff, nebB: 0xff5fb0, neb: 1.25, sun: 0xffd9b0, sunDir: [0.35, 0.12, -0.93], seed: 41, power: 2.35, rimA: 0xff7ad8, rimB: 0x6ae8ff, rim: 0.45, top: 0x140d38, low: 0x2a1a5e, moons: [[11, 0xff8a5c, -34, 6, -70], [7, 0x8fd8ff, 26, 20, -80, 0xffffff], [5, 0xc46a3a, 36, -8, -60], [4, 0x52cf8a, -8, 26, -75], [5, 0xff9ac8, 12, -10, -60]] }));
  // the ship itself, in the paint you picked
  const PAINTS = [['Classic', 0xe9e4f5, 0x8a7fd0, 0xff7a4d], ['Mint', 0xd8f5e8, 0x3fae8a, 0xffd23f], ['Hot pink', 0xffe0ee, 0xe8559a, 0x6cf5ff], ['Midnight', 0x3a3566, 0x252048, 0x9dff3a], ['Lava', 0x5a2a35, 0x3d1a28, 0xff6a2a], ['Ocean', 0xd5ecff, 0x2f7fd6, 0xffb52e], ['Royal gold', 0xfff0c8, 0xd99a1a, 0x8a3cd0], ['Slime', 0xe4ffc4, 0x6fc02f, 0xe8335a]];
  let shell = null;
  function paintShip() {
    if (shell) dispose(shell); shell = new THREE.Group(); const [, wall, low, trim] = PAINTS[save.ship % PAINTS.length], q = new Kit(), mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
    q.tint = { 0xe9e4f5: wall, 0x8a7fd0: low, 0xff7a4d: trim, 0xd6cdf0: mix(wall, low, 0.25), 0xb8aee0: mix(wall, low, 0.5), 0x6b60a8: mix(low, 0x2d2740, 0.35), 0x5a5096: mix(low, 0x2d2740, 0.5), 0x7d72bd: mix(low, 0x2d2740, 0.2) };
    // hull: ring of wall panels with a big front window
    q.puck(2.25, 0.06, 0x3d3560, 0, -0.03, 0, { seg: 48 }); q.ring(1.05, 0.018, 0x6cf5ff, 0, 0.004, 0, { m: 'glow', seg: 48 }); for (let i = 0; i < 24; i++) { const a = i * 0.2618; q.box(0.3, 0.012, 0.42, i % 2 ? 0x6b60a8 : 0x5a5096, Math.sin(a) * 1.55, 0.004, Math.cos(a) * 1.55, { ry: a, seg: 1, r: 0.005 }); } q.puck(0.95, 0.012, 0x7d72bd, 0, 0.003, 0);
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8, x = Math.sin(a) * 2.1, z = Math.cos(a) * 2.1; if (Math.cos(a) < -0.6) continue;
      q.at(x, 0, z, a, 1, () => { q.box(0.84, 2.7, 0.08, 0xe9e4f5, 0, 1.35, 0, { r: 0.03 }); q.box(0.7, 0.75, 0.05, 0x8a7fd0, 0, 0.45, -0.035, { r: 0.05 }); q.box(0.7, 0.1, 0.06, 0xff7a4d, 0, 0.95, -0.035, { r: 0.03, m: 'gloss' }); q.box(0.62, 0.9, 0.04, 0xd6cdf0, 0, 1.6, -0.035, { r: 0.06 }); q.box(0.5, 0.04, 0.03, 0x6cf5ff, 0, 2.25, -0.05, { m: 'glow', r: 0.01 }); q.cyl(0.06, 0.06, 2.7, 0xb8aee0, 0.42, 1.35, -0.02); for (const u of [-1, 1]) for (const y of [0.13, 0.78]) q.ball(0.018, 0xffd23f, u * 0.29, y, -0.062, { m: 'gloss', seg: 8, seg2: 6 }); });
    }
    const c = new Kit(); c.tint = q.tint; c.puck(2.2, 0.08, 0xe9e4f5, 0, 2.74, 0, { seg: 48 }); c.ring(1.2, 0.03, 0xfff6c8, 0, 2.69, 0, { m: 'glow', seg: 48 }); c.ring(1.75, 0.05, 0xff7a4d, 0, 2.69, 0, { m: 'gloss', seg: 48 }); shell.add(c.build(false, true));
    q.box(2.5, 0.75, 0.1, 0xe9e4f5, 0, 0.38, -1.75); q.box(2.7, 0.14, 0.18, 0xff7a4d, 0, 0.8, -1.72, { m: 'gloss' }); q.box(2.7, 0.18, 0.18, 0xff7a4d, 0, 2.6, -1.72, { m: 'gloss' }); for (const s of [-1, 1]) q.cyl(0.07, 0.07, 1.8, 0xb8aee0, s * 1.27, 1.7, -1.7, { m: 'gloss' });
    shell.add(q.build(true, true)); env.group.add(shell);
  }
  paintShip();
  counter(env, 1.96, 0.5, 0, -0.6, 0x5b4fb0, 0xf3efff, 0xff7a4d); counter(env, 0.5, 1.25, -0.68, 0.27, 0x5b4fb0, 0xf3efff, 0xff7a4d); counter(env, 0.5, 1.25, 0.68, 0.27, 0x5b4fb0, 0xf3efff, 0xff7a4d);
  // navigation console
  Object.keys(INFO).forEach((t, i) => { const x = [-0.84, -0.58, -0.32, 0.52, 0.82][i]; k.lathe([[0.075, 0], [0.05, 0.025], [0.045, 0.05], [0.05, 0.055], [0.03, 0.045]], 0x3d3560, x, Y, -0.58, { m: 'gloss' }); env.bin(t, x, Y + 0.05, -0.58, { w: 0.11, d: 0.11, tray: 0, label: '', count: 1 }); L.add(INFO[t][1], 0.22, 0.045, '#fff', '#3d3478', x, Y + 0.004, -0.43, -Math.PI / 2); });
  k.lathe([[0.13, 0], [0.1, 0.02], [0.1, 0.035], [0.12, 0.06], [0.11, 0.06], [0.07, 0.03], [0.0001, 0.022]], 0xffb52e, 0, Y, -0.58, { m: 'gloss' }); k.ring(0.115, 0.007, 0x6cf5ff, 0, Y + 0.062, -0.58, { m: 'glow' });
  env.button({ x: 0, y: Y + 0.008, z: -0.4, r: 0.046, action: () => { if (!save.designed) { sfx2.nope(); return show('Design your alien first! Turn left, then press DONE.'); } if (!orb) { sfx2.nope(); return show('Put a planet in the bowl first!'); } travel(INFO[orb.type][0]); } }); L.add('TELEPORT', 0.17, 0.04, '#fff', '#e8335a', 0.17, Y + 0.004, -0.39, -Math.PI / 2);
  const nav = new Screen(1.1, 0.42, 1024); nav.mesh.position.set(0, 1.98, -1.35); nav.mesh.rotation.x = 0.12; env.group.add(nav.mesh); k.box(1.18, 0.5, 0.05, 0x2d2740, 0, 1.98, -1.385, { rx: 0.12, m: 'gloss' }); for (const s of [-1, 1]) k.cyl(0.015, 0.015, 0.6, 0xb8aee0, s * 0.4, 2.45, -1.42);
  function show(msg) {
    nav.draw((x, w, h) => { x.fillStyle = '#1b1440'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle';
      if (orb && !msg) { const [id, name, job, col] = INFO[orb.type]; x.fillStyle = col; x.font = font(92); x.fillText(name, w / 2, 90); x.fillStyle = '#fff'; x.font = font(52, 800); x.fillText(job, w / 2, 190); x.font = font(42, 700); x.fillStyle = '#ffd23f'; x.fillText(id === 'shop' ? `You have $${save.money}` : `${RANKS[save.rank[id]]}, day ${save.day[id]}`, w / 2, 265); x.fillStyle = '#ff8ab0'; x.fillText('Press TELEPORT', w / 2, 335); }
      else { x.fillStyle = '#6cf5ff'; x.font = font(66); x.fillText(save.designed ? 'WHERE TO TODAY?' : 'WELCOME ABOARD!', w / 2, 90); x.fillStyle = '#fff'; x.font = font(46, 700); wrap(x, msg || (save.designed ? 'Pick up a planet and drop it in the bowl. Turn left to change your look.' : 'First, turn left and design your alien. Everything is free this one time!'), w / 2, 230, w - 120, 58); } });
  }
  show();
  // alien designer
  L.add(save.designed ? 'YOUR WARDROBE' : 'DESIGN YOUR ALIEN: ALL FREE!', 0.6, 0.07, '#241b4d', '#ffd23f', -0.905, Y + 0.23, 0.27, 0, Math.PI / 2);
  k.puck(0.52, 0.4, 0x5b4fb0, -1.5, 0.2, 0.27); k.puck(0.52, 0.05, 0xff7a4d, -1.5, 0.4, 0.27, { m: 'gloss' }); k.ring(0.44, 0.014, 0x6cf5ff, -1.5, 0.428, 0.27, { m: 'glow', seg: 36 });
  const vals = new Screen(1.14, 0.12, 1536); vals.mesh.position.set(-0.9, Y + 0.11, 0.27); vals.mesh.rotation.y = Math.PI / 2; env.group.add(vals.mesh); k.box(0.03, 0.29, 1.2, 0x3d3560, -0.925, Y + 0.13, 0.27, { m: 'gloss' });
  const N = PARTS.length, GAP = 0.142, zAt = i => 0.27 + (N - 1) / 2 * GAP - i * GAP, can = (key, i) => !save.designed || owns(`${key}_${i}`);
  function rebuild(first) {
    const ry = me?.rotation.y; if (me) dispose(me); me = makeAlien(save.me); me.position.set(-1.5, 0.43, 0.27); me.rotation.y = ry ?? Math.PI / 2; env.group.add(me); if (!first) { sweep = 1; sfx2.zap(); me.userData.squash = 0.6; me.userData.wave = 0.8; me.userData.mood = 1; dressHands(); }
    vals.draw((x, w, h) => { x.fillStyle = '#1b1440'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; PARTS.forEach(([key, , list], i) => { const X = w / 2 + (i - (N - 1) / 2) * w * GAP / 1.14; x.fillStyle = '#fff'; x.font = font(32, 800); x.fillText(list[save.me[key]][0], X, h / 2 + 2, 176); }); });
  }
  PARTS.forEach(([key, name, list], i) => {
    const z = zAt(i), step = d => () => {
      let v = save.me[key]; for (let n = 0; n < list.length; n++) { v = (v + d + list.length) % list.length; if (can(key, v)) break; }
      if (v === save.me[key] || !can(key, v)) { sfx2.nope(); return show(`That is your only ${name.toLowerCase()} option. Buy more on Zorptown!`); }
      save.me[key] = v; store(); rebuild(); sfx.plop(); puff(new THREE.Vector3(-1.5, 1.2, 0.27), 0xffffff, 6, { speed: 0.6, size: 0.03 });
    };
    env.button({ x: -0.85, y: Y + 0.008, z, r: 0.031, color: 0x5de06a, action: step(1) }); env.button({ x: -0.64, y: Y + 0.008, z, r: 0.031, color: 0xffb52e, action: step(-1) }); L.add(name, 0.12, 0.042, '#fff', '#3d3478', -0.745, Y + 0.004, z, -Math.PI / 2, Math.PI / 2);
  });
  if (!save.designed) {
    let sure = false; const done = env.button({ hides: true, x: -0.5, y: Y + 0.008, z: 0.27, r: 0.042, color: 0xe8335a, action() {
      if (!sure) { sure = true; sfx.ding(); return say2('Press DONE again to keep this look!'); }
      save.designed = true; for (const [key] of PARTS) own(`${key}_${save.me[key]}`); store(); done.on = false; done.g.visible = false; doneL.visible = false; confetti(new THREE.Vector3(-1.3, 1.9, 0.27)); sfx2.promo(); me.userData.wave = 2.5; me.userData.mood = 1; show(); say2('Looking good! New looks are sold on Zorptown.');
    } });
    const dl = new Labels(); dl.add('DONE', 0.13, 0.045, '#fff', '#e8335a', -0.5, Y + 0.004, 0.4, -Math.PI / 2, Math.PI / 2); const doneL = dl.build(); env.group.add(doneL);
  }
  const say2 = t => vals.draw((x, w, h) => { x.fillStyle = '#ffd23f'; x.fillRect(0, 0, w, h); x.fillStyle = '#241b4d'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = font(64); x.fillText(t, w / 2, h / 2 + 3, w - 60); });
  env.button({ x: 0.53, y: Y + 0.008, z: 0.76, r: 0.036, color: 0xa67cf5, action() { save.ship = (save.ship + 1) % PAINTS.length; store(); paintShip(); sfx2.spray(true); setTimeout(() => sfx2.spray(false), 350); puff(new THREE.Vector3(0, 1.8, -1.1), PAINTS[save.ship][3], 25, { speed: 1.2, size: 0.03 }); show(`Ship paint: ${PAINTS[save.ship][0]}!`); } }); L.add('SHIP COLOR', 0.2, 0.042, '#fff', '#3d3478', 0.53, Y + 0.004, 0.6, -Math.PI / 2, -Math.PI / 2);
  // the alien maker: glass tube, scanner rings, goo tanks and a DNA spinner
  const AX = -1.5, AZ = 0.27, glass = new THREE.MeshPhongMaterial({ color: 0x9df0ff, transparent: true, opacity: 0.13, shininess: 90, side: THREE.DoubleSide, depthWrite: false });
  const tube = (r, h, x, y, z, m = glass) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 28, 1, true), m); o.position.set(x, y, z); o.renderOrder = 5; env.group.add(o); return o; };
  tube(0.47, 2.0, AX, 1.45, AZ); k.lathe([[0.5, -0.06], [0.5, 0.04], [0.3, 0.14], [0.12, 0.2], [0.0001, 0.2]], 0x5b4fb0, AX, 2.48, AZ, { m: 'gloss' }); k.ring(0.49, 0.03, 0xffd23f, AX, 2.43, AZ, { m: 'gloss', seg: 36 }); for (let i = 0; i < 3; i++) { const a = -0.9 + i * 0.9 + Math.PI / 2 + Math.PI; k.box(0.05, 2.05, 0.05, 0x3d3560, AX + Math.sin(a) * 0.5, 1.45, AZ + Math.cos(a) * 0.5, { ry: a }); }
  const rings = [0, 1].map(i => { const r = new Kit().ring(0.45, 0.012, i ? 0xff5fa8 : 0x6cf5ff, 0, 0, 0, { m: 'glow', seg: 36 }).build(false); r.position.set(AX, 1, AZ); env.group.add(r); return r; });
  const goo = [[-1.32, -0.42, 0x9dff3a], [-1.28, 0.97, 0xff5fa8]].map(([x, z, c]) => { k.puck(0.17, 0.62, 0x3d3560, x, 0.31, z, { m: 'gloss' }); k.puck(0.155, 0.05, 0xffd23f, x, 0.64, z, { m: 'gloss' }); k.cyl(0.115, 0.115, 0.42, c, x, 0.87, z, { m: 'glow' }); tube(0.14, 0.6, x, 0.96, z); k.puck(0.155, 0.06, 0x3d3560, x, 1.27, z, { m: 'gloss' }); k.pill(0.03, 0.55, 0x8f94ab, (x + AX) / 2, 1.42, (z + AZ) / 2, { rx: Math.PI / 2, ry: Math.atan2(AX - x, AZ - z) }); return [x, z, c]; });
  const helix = new Kit(); for (let i = 0; i < 16; i++) { const a = i * 0.5, y = i * 0.03; for (const w of [0, Math.PI]) helix.ball(0.018, w ? 0xff5fa8 : 0x6cf5ff, Math.cos(a + w) * 0.075, y, Math.sin(a + w) * 0.075, { m: 'glow', seg: 8, seg2: 6 }); helix.cyl(0.005, 0.005, 0.14, 0xffffff, 0, y, 0, { rz: Math.PI / 2, ry: -a, seg: 6 }); } const dna = helix.build(false); dna.position.set(-1.28, 1.36, 0.97); env.group.add(dna); let sweep = 0;
  rebuild(true);
  // career screen and your decorations
  const st = new Screen(1.05, 0.74, 896); st.mesh.position.set(1.72, 1.68, 0.27); st.mesh.rotation.y = -Math.PI / 2; env.group.add(st.mesh); k.box(0.05, 0.84, 1.15, 0x2d2740, 1.76, 1.68, 0.27, { m: 'gloss' });
  st.draw((x, w, h) => { x.fillStyle = '#1b1440'; x.fillRect(0, 0, w, h); x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillStyle = '#ffd23f'; x.font = font(60); x.fillText('MY CAREER', w / 2, 60); x.fillStyle = '#5de06a'; x.font = font(72); x.fillText(`$${save.money}`, w / 2, 150); [['Cook', 'cook'], ['Mechanic', 'garage'], ['Postal clerk', 'post'], ['Doctor', 'clinic']].forEach(([n, id], i) => { const y = 226 + i * 98; x.textAlign = 'left'; x.fillStyle = '#fff'; x.font = font(42, 800); x.fillText(n, 50, y); x.textAlign = 'right'; x.fillStyle = '#6cf5ff'; x.fillText(RANKS[save.rank[id]], w - 50, y); for (let s = 0; s < 5; s++) { x.fillStyle = s <= save.rank[id] ? '#ffd23f' : '#3d3478'; x.beginPath(); x.roundRect(50 + s * (w - 100) / 5, y + 30, (w - 100) / 5 - 10, 16, 8); x.fill(); } }); });
  const mine = PRODUCTS.filter(p => p.kind === 'decor' && owns(p.id));
  ['plant', 'lamp', 'boombox', 'pet'].forEach((id, i) => { const z = -0.2 + i * 0.3; k.puck(0.1, 0.02, 0x8a7fd0, 0.7, Y + 0.01, z); if (!mine.some(p => p.decor === id)) return L.add('?', 0.06, 0.06, '#fff', '#8a7fd0', 0.7, Y + 0.022, z, -Math.PI / 2, -Math.PI / 2); const m = makeItem('p_decor_' + id); m.position.set(0.7, Y + 0.12, z); m.rotation.y = -Math.PI / 2; env.group.add(m); if (id === 'boombox') env.button({ x: 0.52, y: Y + 0.008, z, r: 0.024, color: 0x5de06a, action: toggleMusic }); });
  if (mine.length < 4) L.add('Decorations are sold on Zorptown', 0.66, 0.04, '#fff', '#3d3478', 0.47, Y + 0.003, 0.27, -Math.PI / 2, -Math.PI / 2);
  if (mine.some(p => p.decor === 'disco')) { disco = makeItem('p_decor_disco'); disco.scale.setScalar(1.9); disco.position.set(0.62, 2.3, -0.75); env.group.add(disco); k.cyl(0.006, 0.006, 0.3, 0xd8d8e4, 0.62, 2.57, -0.75); }
  // friends
  const fr = new Screen(0.98, 0.98, 896); fr.mesh.position.set(1.22, 1.66, 1.34); fr.mesh.rotation.y = -2.4; env.group.add(fr.mesh); k.at(1.246, 1.66, 1.368, -2.4, 1, () => k.box(1.08, 1.08, 0.05, 0x2d2740, 0, 0, 0, { m: 'gloss' }));
  fr.draw((x, w, h) => { x.fillStyle = '#1b1440'; x.fillRect(0, 0, w, h); x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillStyle = '#ff7aa2'; x.font = font(60); x.fillText('MY FRIENDS', w / 2, 56); PEOPLE.forEach((p, i) => { const f = save.friends[p.id], y = 138 + i * 76, lv = f ? levelOf(f.p) : 0; x.textAlign = 'left'; x.font = font(38, 800); x.fillStyle = f?.met ? '#fff' : '#6a5fa0'; x.fillText(f?.met ? p.name : '???', 46, y, 300); if (!f?.met) return; for (let n = 0; n < 5; n++) heart(x, 390 + n * 44, y, 34, n <= lv && f.p > 0 ? '#ff4f7e' : '#3d3478'); x.textAlign = 'right'; x.font = font(28, 700); x.fillStyle = '#6cf5ff'; x.fillText(f.p < 0 ? 'Annoyed' : LEVELS[lv][0], w - 40, y); }); });
  // start over (hold for 3 seconds), on the back wall
  L.add('ERASE SAVE: hold 3 seconds', 0.5, 0.05, '#fff', '#b81f45', 0, 1.52, 2.02, 0, Math.PI); env.button({ x: 0, y: 1.4, z: 2.0, r: 0.035, rx: -Math.PI / 2, hold: 3, action: () => { erase(); travel('ship'); } });

  return {
    canGrab: it => it === orb, onTake() { orb = null; show(); },
    snap(it) { const p = it.mesh.position; if (orb || !INFO[it.type] || Math.hypot(p.x, p.z - BOWL.z) > 0.12 || p.y < Y || p.y > Y + 0.3) return false; dock(it); orb = it; p.copy(BOWL); show(); sfx.ding(); return true; },
    update(dt, t) { if (orb) { orb.mesh.rotation.set(0, t, 0.2); orb.mesh.position.y = BOWL.y + 0.05 + Math.sin(t * 3) * 0.01; } sweep = Math.max(0, sweep - dt); rings.forEach((r, i) => { r.position.y = 1.45 + Math.sin(t * (sweep ? 14 : 1.1) + i * Math.PI) * 0.9; }); dna.rotation.y = t * (sweep ? 9 : 1.3); if (Math.random() < dt * 5) { const g = goo[Math.random() * 2 | 0]; puff(new THREE.Vector3(g[0] + (Math.random() - 0.5) * 0.12, 1.06, g[1] + (Math.random() - 0.5) * 0.12), g[2], 1, { speed: 0.02, up: 0.14, size: 0.02, life: 0.9 }); }
      animateAlien(me, t, dt, head); me.rotation.y = Math.PI / 2 + Math.sin(t * 0.6) * 0.35; if (disco) { disco.rotation.y += dt; if (Math.random() < dt * 4) puff(new THREE.Vector3((Math.random() - 0.5) * 2, 1 + Math.random() * 1.4, -1 + Math.random() * 1.6), [0xff8ad8, 0x7df0ff, 0xffe45c], 1, { up: 0, speed: 0.05 }); } },
    me: () => me, orb: () => orb,
  };
};
