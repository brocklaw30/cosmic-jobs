// Planet Zorptown: spend your paychecks
import * as THREE from 'three';
import { makeWorld, dispose, Labels } from '../kit.js';
import { makeAlien, animateAlien } from '../aliens.js';
import { PRODUCTS, DEPARTMENTS } from '../items.js';
import { save, store, own, owns } from '../save.js';
import { Env, head, dock, flyTo, confetti, world } from '../core.js';
import { sfx2, babble, sfx } from '../audio.js';
import { kiosk, bubble, radio, Y } from './kiosk.js';

// Stock and sales are picked from the date and how many days you have worked, so they change every day
const dayKey = () => { const d = new Date(); return d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate() + (save.days || 0) * 7919; };
const dice = (key, id) => { let h = key * 2654435761 >>> 0; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; h = Math.imul(h ^ h >>> 15, 2246822519) >>> 0; return ((h ^ h >>> 13) >>> 0) / 4294967296; };
export function todays(kinds) {   // about 60% of each department, a few at half price
  const all = PRODUCTS.filter(p => kinds.includes(p.kind)), key = dayKey(), n = Math.min(12, Math.max(3, Math.ceil(all.length * 0.6)));
  const list = [...all].sort((a, b) => dice(key, a.id) - dice(key, b.id)).slice(0, n), sale = [...list].sort((a, b) => dice(key + 1, a.id) - dice(key + 1, b.id)).slice(0, 2).map(p => p.id);
  return list.map(p => ({ p, sale: sale.includes(p.id), price: sale.includes(p.id) ? Math.ceil(p.price / 2) : p.price }));
}
export default env => {
  env.group.add(makeWorld({ mid: 0x5a2498, nebA: 0xff4fc8, nebB: 0x5fd0ff, neb: 0.8, cloud: 0.4, sun: 0xffb0f0, seed: 30, rimA: 0xff5fd0, rimB: 0x5fe8ff, crystal: 0xffe45c, motes: { color: 0xffe45c, color2: 0xff8ae0, size: 0.07, fall: -0.08, sway: 0.6, n: 180 }, top: 0x150a42, low: 0xe858b8, ground: 0x5a48b8, ground2: 0x7a50c8, moons: [[9, 0x7be0a8, -40, 38, -90, 0xffd23f], [5, 0xffb0d8, 38, 36, -80]], props: k => {
    for (let i = 0; i < 26; i++) { const a = i * 2.4, d = 8 + i * 0.8, x = Math.cos(a) * d, z = Math.sin(a) * d - 4; if (Math.abs(x) < 4 && z > -5) continue; const h = 2 + (i * 7 % 6), c = [0xff6fb0, 0x4fbcf5, 0xffb52e, 0x5de0a0, 0xa67cf5][i % 5]; k.box(1.5, h, 1.5, c, x, h / 2 - 0.1, z, { ry: a, r: 0.12 }); k.dome(0.6, 0xffffff, x, h - 0.12, z); for (let y = 0.7; y < h - 0.4; y += 0.7) k.box(1.54, 0.26, 1.0, y % 1.4 < 0.7 ? 0xfff2a8 : 0xbff6ff, x, y, z, { ry: a, m: 'glow', r: 0.03, seg: 1 }); } } }));
  const { board } = kiosk(env, { base: 0x3fae8a, top: 0xfff3fa, trim: 0xff6fb0, metal: 0xe9d9ff, wall: 0x8a6fe0, wall2: 0x9c84ec, roof: 0xffb52e, awn: 0x3fae8a, tileA: 0xfff3fa, tileB: 0xffb0d8, dark: 0x2d2740 }, { title: '' });
  const k = env.kit, money = () => board(`NEW STOCK DAILY    YOU HAVE $${save.money}`); money();
  const say = bubble(env, 0.7, 0.42, 0.72, 1.86, -1.35, -0.4), keeper = makeAlien({ color: 1, body: 1, eyes: 3, mouth: 1, pattern: 1, hat: 0, extra: 2, outfit: 0 }); keeper.position.set(0, 0.19, -1.45); env.group.add(keeper);
  const talk = (t, m = 0) => { say.say(t, 0.15, 44); keeper.userData.mood = m; keeper.userData.wave = m > 0 ? 1.4 : 0; keeper.userData.talk = Math.min(2.6, 0.5 + t.length * 0.035); babble(1.6, 5); };
  k.box(0.42, 0.02, 0.3, 0x2d2740, 0, Y + 0.01, -0.52, { m: 'gloss' }); k.box(0.36, 0.024, 0.24, 0x5de06a, 0, Y + 0.011, -0.52); env.labels.add('PUT IT HERE TO BUY', 0.34, 0.045, '#241b4d', '#5de06a', 0, Y + 0.0245, -0.44, -Math.PI / 2);
  k.box(0.24, 0.15, 0.18, 0xff6fb0, -0.5, Y + 0.075, -0.74, { r: 0.04, m: 'gloss' }); k.box(0.2, 0.09, 0.03, 0x1b1440, -0.5, Y + 0.2, -0.77, { rx: -0.2 }); for (let i = 0; i < 9; i++) k.puck(0.011, 0.012, [0xffffff, 0xffd23f, 0x7df0ff][i % 3], -0.55 + (i % 3) * 0.05, Y + 0.153, -0.75 + (i / 3 | 0) * 0.034, { m: 'gloss' }); radio(env, 0.6, -0.73, -0.25);
  // shelves are restocked every time you change department
  let shelf = null, dept = 0;
  const spot = i => { const l = i % 2 === 0, j = i >> 1, back = j % 2; return { x: (l ? -1 : 1) * (back ? 0.85 : 0.57), y: Y + (back ? 0.11 : 0), z: -0.2 + (j >> 1) * 0.275, side: l ? 'l' : 'x', ry: l ? Math.PI / 2 : -Math.PI / 2 }; };
  const clear = () => { if (!shelf) return; shelf.bodies.forEach(b => world.removeBody(b)); env.surfaces = env.surfaces.filter(s => !shelf.surfaces.includes(s)); dispose(shelf.group); shelf = null; };
  const home = {}, cost = {};
  function stock(d) {
    clear(); dept = d; shelf = new Env();
    todays(DEPARTMENTS[d][1]).forEach(({ p, sale, price }, i) => { cost[p.id] = price;
      const s = spot(i), mine = owns(p.id); if (s.y > Y) shelf.kit.box(0.24, 0.11, 0.255, 0xe9d9ff, s.x, Y + 0.055, s.z);
      const b = shelf.bin('p_' + p.id, s.x, s.y, s.z, { ...s, live: true, tray: sale && !mine ? 0xe8335a : [0xffb52e, 0x4fbcf5, 0xa67cf5, 0xff6fb0][(i >> 1) % 4], count: 1, reach: 0.14, label: mine ? `${p.name}: OWNED` : sale ? `SALE! ${p.name} $${price}` : `${p.name}  $${price}` });
      home[p.id] = b.pos.clone(); if (mine) { b.g.visible = false; shelf.bins.splice(shelf.bins.indexOf(b), 1); }
    });
    shelf.finish(); env.group.add(shelf.group); env.bins = shelf.bins; env.surfaces.push(...shelf.surfaces); lamps.forEach((l, i) => { l.visible = i === d; });
  }
  const lamps = DEPARTMENTS.map(([name], i) => {
    const x = [-0.68, -0.5, -0.32, 0.32, 0.5, 0.68][i]; env.button({ x, y: Y + 0.008, z: -0.52, r: 0.036, color: [0xe8335a, 0xffb52e, 0x5de06a, 0x4fbcf5, 0xa67cf5, 0xff6fb0][i], action: () => { stock(i); talk(['Outfits! Every one tailored for tentacles.', 'Hats! Try one. Try nine.', 'Extras! The little things matter.', 'New body, new you! Totally painless.', 'Skins! Fresh out of the can.', 'Decorations! I beam them straight to your ship.'][i]); } });
    env.labels.add(name, 0.16, 0.042, '#fff', '#3d3478', x, Y + 0.004, -0.435, -Math.PI / 2); const l = new Labels(); l.add(name, 0.17, 0.048, '#241b4d', '#ffd23f', x, Y + 0.006, -0.435, -Math.PI / 2); const m = l.build(); env.group.add(m); return m;
  });
  stock(0); talk(save.days ? 'New day, new stock! Red trays are half price. Tomorrow it all changes!' : 'Welcome to Zorptown! Pick a department, then put what you like on the green pad.', 1);
  const nice = { outfit: 'Tailored just for you. Gorgeous!', hat: 'It looks fabulous on you!', extra: 'So stylish!', pattern: 'Fresh new skin!', color: 'What a color! You glow!', body: 'Whoa! New body, who is this?', eyes: 'See you later! Get it? SEE you?', mouth: 'That smile! Dazzling!', decor: 'I will beam it to your ship!' };
  let restock = 0;
  return {
    exit: clear, stock, todays: d => todays(DEPARTMENTS[d][1]), canGrab: () => false,
    snap(it) {
      const p = it.mesh.position, d = it.def.product; if (!d || Math.abs(p.x) > 0.23 || Math.abs(p.z + 0.52) > 0.18 || p.y < Y || p.y > Y + 0.35) return false;
      if (owns(d.id)) { flyTo(it, home[d.id] || new THREE.Vector3(0.7, 1, 0.2)); talk('You already have one!'); return true; }
      const price = cost[d.id] ?? d.price; if (save.money < price) { flyTo(it, home[d.id] || new THREE.Vector3(0.7, 1, 0.2)); sfx2.nope(); talk(`That is $${price}. You need $${price - save.money} more. Go earn it!`, -1); return true; }
      save.money -= price; own(d.id); if (d.kind !== 'decor') save.me[d.kind] = d.index; store(); dock(it); flyTo(it, new THREE.Vector3(0, 1.9, -0.6)); sfx2.cash(); sfx.happy(); confetti(new THREE.Vector3(0, 1.3, -0.7)); money(); talk(nice[d.kind], 1); restock = 0.7; return true;
    },
    update(dt, t) { if (restock > 0 && (restock -= dt) <= 0) stock(dept); animateAlien(keeper, t, dt, head); for (const b of env.bins) b.g.rotation.y = Math.sin(t + b.pos.z * 9) * 0.35; },
  };
};
