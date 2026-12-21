// Planet Zorptown: spend your paychecks
import * as THREE from 'three';
import { makeWorld } from '../kit.js';
import { makeAlien, animateAlien } from '../aliens.js';
import { PRODUCTS } from '../items.js';
import { save, store } from '../save.js';
import { head, dock, flyTo, confetti } from '../core.js';
import { sfx2, babble, sfx } from '../audio.js';
import { kiosk, bubble, radio, Y } from './kiosk.js';

export default env => {
  env.group.add(makeWorld({ top: 0x1b1050, low: 0xe86fc0, ground: 0x6b58c8, ground2: 0x8a6fe0, moons: [[9, 0x7be0a8, -40, 38, -90, 0xffd23f], [5, 0xffb0d8, 38, 36, -80]], props: k => {
    for (let i = 0; i < 26; i++) { const a = i * 2.4, d = 8 + i * 0.8, x = Math.cos(a) * d, z = Math.sin(a) * d - 4; if (Math.abs(x) < 4 && z > -5) continue; const h = 2 + (i * 7 % 6), c = [0xff6fb0, 0x4fbcf5, 0xffb52e, 0x5de0a0, 0xa67cf5][i % 5]; k.box(1.5, h, 1.5, c, x, h / 2 - 0.1, z, { ry: a, r: 0.12 }); k.dome(0.6, 0xffffff, x, h - 0.12, z); for (let y = 0.7; y < h - 0.4; y += 0.7) k.box(1.54, 0.26, 1.0, y % 1.4 < 0.7 ? 0xfff2a8 : 0xbff6ff, x, y, z, { ry: a, m: 'glow', r: 0.03, seg: 1 }); } } }));
  const { board } = kiosk(env, { base: 0x3fae8a, top: 0xfff3fa, trim: 0xff6fb0, metal: 0xe9d9ff, wall: 0x8a6fe0, wall2: 0x9c84ec, roof: 0xffb52e, awn: 0x3fae8a, tileA: 0xfff3fa, tileB: 0xffb0d8, dark: 0x2d2740 }, { title: '' });
  const k = env.kit, money = () => board(`ZORPTOWN SHOP      YOU HAVE $${save.money}`); money();
  const say = bubble(env, 0.7, 0.42, 0.72, 1.86, -1.35, -0.4), keeper = makeAlien({ color: 1, body: 1, eyes: 3, mouth: 1, pattern: 1, hat: 0, extra: 2 }); keeper.position.set(0, 0, -1.45); env.group.add(keeper);
  const talk = (t, m = 0) => { say.say(t, 0.15, 44); keeper.userData.mood = m; keeper.userData.wave = m > 0 ? 1.4 : 0; babble(1.6, 5); };
  k.box(0.42, 0.02, 0.3, 0x2d2740, 0, Y + 0.01, -0.52, { m: 'gloss' }); k.box(0.36, 0.024, 0.24, 0x5de06a, 0, Y + 0.011, -0.52); env.labels.add('PUT IT HERE TO BUY', 0.34, 0.045, '#241b4d', '#5de06a', 0, Y + 0.0245, -0.44, -Math.PI / 2);
  k.box(0.26, 0.17, 0.22, 0xff6fb0, -0.5, Y + 0.085, -0.62, { r: 0.04, m: 'gloss' }); k.box(0.2, 0.09, 0.03, 0x1b1440, -0.5, Y + 0.23, -0.66, { rx: -0.2 }); for (let i = 0; i < 9; i++) k.puck(0.012, 0.012, [0xffffff, 0xffd23f, 0x7df0ff][i % 3], -0.55 + (i % 3) * 0.05, Y + 0.175, -0.6 + (i / 3 | 0) * 0.036, { m: 'gloss' }); radio(env, 0.6, -0.7, -0.25);
  const bins = {}, spot = i => { const l = i < 8, j = l ? i : i - 8, back = j % 2; return { x: (l ? -1 : 1) * (back ? 0.85 : 0.57), y: Y + (back ? 0.11 : 0), z: -0.2 + (j >> 1) * 0.275, side: l ? 'l' : 'x', ry: l ? Math.PI / 2 : -Math.PI / 2 }; };
  PRODUCTS.forEach((p, i) => { const s = spot(i), own = save.owned.includes(p.id); if (s.y > Y) k.box(0.24, 0.11, 0.255, 0xe9d9ff, s.x, Y + 0.055, s.z); const b = env.bin('p_' + p.id, s.x, s.y, s.z, { ...s, tray: [0xffb52e, 0x4fbcf5, 0xa67cf5, 0xff6fb0][i % 4], count: 1, reach: 0.14, label: own ? `${p.name}: OWNED` : `${p.name}  $${p.price}` }); bins[p.id] = b; if (own) hide(b); });
  function hide(b) { b.g.visible = false; env.bins.splice(env.bins.indexOf(b), 1); }
  talk('Welcome to Zorptown! Put anything you like on the green pad.', 1);
  const nice = { hat: 'It looks fabulous on you!', extra: 'So stylish!', pattern: 'Fresh new skin!', color: 'You are GOLD!', decor: 'I will beam it to your ship!' };
  return {
    canGrab: () => false,
    snap(it) {
      const p = it.mesh.position, d = it.def.product; if (!d || Math.abs(p.x) > 0.23 || Math.abs(p.z + 0.52) > 0.18 || p.y < Y || p.y > Y + 0.35) return false;
      if (save.owned.includes(d.id)) { flyTo(it, bins[d.id].pos); talk('You already have one!'); return true; }
      if (save.money < d.price) { flyTo(it, bins[d.id].pos); sfx2.nope(); talk(`That is $${d.price}. You need $${d.price - save.money} more. Go earn it!`, -1); return true; }
      save.money -= d.price; save.owned.push(d.id); if (d.kind !== 'decor') save.me[d.kind] = d.index; store(); hide(bins[d.id]); dock(it); flyTo(it, new THREE.Vector3(0, 1.9, -0.6)); sfx2.cash(); sfx.happy(); confetti(new THREE.Vector3(0, 1.3, -0.7)); money(); talk(nice[d.kind], 1); return true;
    },
    update(dt, t) { animateAlien(keeper, t, dt, head); for (const b of env.bins) b.g.rotation.y = Math.sin(t + b.pos.z * 9) * 0.35; },
  };
};
