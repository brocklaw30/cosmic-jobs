// Shared by every job: customers, the boss, happiness, promotions and paychecks.
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { makeAlien, animateAlien, BOSS } from '../aliens.js';
import { PEOPLE, SMALLTALK, LEVELS, levelOf, SAYS, HINTS } from '../people.js';
import { PRODUCTS } from '../items.js';
import { LOOK } from '../look.js';
import { Kit, dispose, font, wrap, makeWorld } from '../kit.js';
import { sun, head, items, spawn, dock, removeItem, confetti, puff, world, now } from '../core.js';
import { sfx, sfx2, babble, toggleMusic, musicOn } from '../audio.js';
import { save, store, RANKS, friend, own, owns } from '../save.js';
import { kiosk, radio, bobble, bell, bubble, choices, heart, scenery, Y } from './kiosk.js';

export const PER_DAY = 5;                    // customers in a day
export const NEED_RIGHT = [2, 3, 4, 5];      // perfect orders needed for each promotion
export const NEED_HAPPY = [50, 60, 70, 80];  // and average customer happiness, in %
export const WAGE = [20, 30, 45, 65, 90];    // daily wage by rank
// Some days are not normal days
export const EVENTS = {
  gravity: ['LOW GRAVITY DAY', 'Somebody unplugged the gravity. Hold on to your lunch!'],
  tips: ['DOUBLE TIP DAY', 'It is Double Tip Day! Smile with all your teeth!'],
  tiny: ['TINY DAY', 'The shrink ray leaked. Everybody is tiny today. Do NOT laugh.'],
  bugs: ['BUG INVASION', 'We have space bugs! I pay $1 for every one you squish!'],
  donuts: ['DONUT RAIN', 'The forecast says donuts. Heavy donuts.'],
  disco: ['DISCO DAY', 'It is my birthday. There will be DISCO. This is an order.'],
};
const one = a => a[Math.random() * a.length | 0];
const SPOT = new THREE.Vector3(0, 0, -1.5);

export function makeJob(env, def) {
  env.group.add(makeWorld(def.world));
  const drift = scenery(env, def.title, { cook: 'OPEN 25 HOURS', garage: 'CHEAP. FAST. PROBABLY SAFE.', post: 'LOST PARCELS FOUND SOMETIMES', clinic: 'NO APPOINTMENT. NO LICENCE.' }[def.id], def.theme.trim);
  const { board } = kiosk(env, def.theme, { front: def.front !== false, title: def.title, back: def.back, posters: def.posters });
  const order = bubble(env, 0.62, 0.66, 0.76, 1.66, -1.3, -0.42), talk = bubble(env, 0.8, 0.4, -0.95, 2.0, -1.5, 0.45), report = bubble(env, 0.92, 0.8, 0.02, 1.62, -1.15, 0, 768);
  // space bugs scuttle over the counters: touch or click them
  const bugs = [0, 1, 2, 3].map(i => {
    const g = new THREE.Group(), q = new Kit(); q.ball(0.028, [0x9dff3a, 0xff5fa8, 0x6cf5ff, 0xffb52e][i], 0, 0.022, 0, { sy: 0.75, sz: 1.3, m: 'gloss' }); for (const s of [-1, 1]) { q.ball(0.012, 0xffffff, s * 0.012, 0.043, 0.024); q.ball(0.006, 0x111111, s * 0.012, 0.045, 0.034); for (let l = -1; l < 2; l++) q.pill(0.003, 0.02, 0x2d2740, s * 0.03, 0.01, l * 0.016, { rz: s * 0.9 }); } g.add(q.build()); g.visible = false; env.group.add(g);
    const b = { pos: g.position, r: 0.075, hold: 0, cap: new THREE.Group(), t: 0, inside: new Set(), press: 0, on: false, g, action() { sfx2.cash(); puff(g.position, [0x9dff3a, 0xffffff], 16, { speed: 0.8, grav: 3 }); S.tips++; title(); b.on = g.visible = false; b.wait = 2 + Math.random() * 4; } };
    g.traverse(o => { o.userData.button = b; }); env.buttons.push(b); b.wait = i; b.a = i * 2; b.side = i % 3; return b;
  });
  const SIDES = [[0, -0.42, 0.75, 0.05], [-0.47, 0.25, 0.04, 0.5], [0.47, 0.25, 0.04, 0.5]];
  function setEvent(e) {
    S.event = e; world.gravity.y = e === 'gravity' ? -1.1 : -9.8; bugs.forEach(b => { b.on = b.g.visible = false; }); if (e !== 'disco') sun.color.copy(LOOK.sun); else if (!musicOn()) toggleMusic();
    if (e) { sfx2.alarm(); board(`TODAY: ${EVENTS[e][0]}!`); S.boardT = 6; }
  }
  const rollEvent = () => { const L = Object.keys(EVENTS).filter(e => e !== S.event && !(e === 'tiny' && (def.vehicle || def.id === 'clinic'))); return save.day[def.id] > 1 && Math.random() < 0.65 ? one(L) : null; };
  function updateEvent(dt, t) {
    if (S.event === 'bugs') for (const b of bugs) { if (!b.on) { if ((b.wait -= dt) <= 0) { b.on = b.g.visible = true; b.side = Math.random() * 3 | 0; } continue; } b.a += dt * 0.9; const [x, z, w, d] = SIDES[def.front === false && b.side === 0 ? 1 : b.side], nx = x + Math.sin(b.a * 1.3) * w, nz = z + Math.cos(b.a * 0.9) * d; b.g.rotation.y = Math.atan2(nx - b.g.position.x, nz - b.g.position.z); b.g.position.set(nx, Y + 0.004 + Math.abs(Math.sin(t * 16)) * 0.006, nz); }
    if (S.event === 'donuts' && Math.random() < dt * 0.9) { const d = spawn('donut', new THREE.Vector3((Math.random() - 0.5) * 1.6, 2.3, -0.7 + Math.random() * 1.3)); d.wild = true; }
    if (S.event === 'disco') { sun.color.setHSL(t * 0.25 % 1, 0.75, 0.65); if (Math.random() < dt * 8) puff(new THREE.Vector3((Math.random() - 0.5) * 3, 1.2 + Math.random(), -1.8), [0xff5fa8, 0xffe45c, 0x6cf5ff, 0x9dff3a], 1, { up: 0.1, speed: 0.1, size: 0.025 }); }
  }
  // what your work does to them
  function react(a, dt, t) {
    const f = S.fx || [], m = new THREE.Vector3(a.position.x, a.position.y + a.userData.top * 0.72, a.position.z + 0.35), k = Math.max(0, S.t) / 3.6; a.userData.fxY = 0;
    const chance = r => Math.random() < dt * r;
    if (f.includes('smoke') && chance(16)) puff(m, [0x333333, 0x555555], 1, { speed: 0.2, up: 0.5, size: 0.04 });
    if (f.includes('fire') && chance(38)) puff(m, [0xff5a2a, 0xffb347, 0xffe45c], 1, { speed: 0.35, up: 0.15, size: 0.04, life: 0.6 });
    if (f.includes('glow') && chance(22)) puff(new THREE.Vector3(m.x + (Math.random() - 0.5) * 0.7, m.y - 0.3 + Math.random() * 0.6, m.z), 0x9dff3a, 1, { up: 0.2, size: 0.03 });
    if (f.includes('bubbles') && chance(18)) puff(m, [0x6cf5ff, 0xbff6ff], 1, { speed: 0.2, up: 0.45, size: 0.035, life: 1.5 });
    if (f.includes('grow')) a.userData.size = 1 + Math.sin(Math.min(1, (1 - k) * 2) * Math.PI / 2) * 0.3;
    if (f.includes('float')) a.userData.fxY = Math.sin((1 - k) * Math.PI) * 0.45; if (f.includes('burp') && !S.burped && k < 0.6) { S.burped = true; sfx2.burp(); puff(m, 0x7dffb0, 14, { speed: 0.6 }); }
    if (f.includes('spin') && S.perfect) a.rotation.y = (1 - k) * Math.PI * 6;
  }
  const menu = choices(env, def.front === false ? -0.4 : -0.46, i => choose(i));
  const boss = makeAlien(BOSS, true); boss.position.set(-1.2, 0.36, -1.55); boss.rotation.y = 0.62; env.group.add(boss);
  const ball = (r, x, y, z) => { const b = new CANNON.Body({ mass: 0, shape: new CANNON.Sphere(r) }); b.position.set(x, y, z); world.addBody(b); env.bodies.push(b); return b; };
  const bossBody = ball(0.42, -1.2, 1.1, -1.55), custBody = ball(0.33, 0, 1.2, 50);
  const rank = () => save.rank[def.id];
  const S = { phase: 'intro', t: 3.2, n: 0, right: 0, happy: [], tips: 0, fines: 0, order: null, alien: null, wait: 0, hits: 0, bossT: 0, custT: 0, cool: 0, pay: null, mood: 1, who: null, scene: null, today: [] };
  const title = () => board(`${def.title}   DAY ${save.day[def.id]}   ${S.n}/${PER_DAY}   TIPS $${S.tips}`);
  function bossSay(text, mood = 0, time = 3.5) { talk.say(text, 0.42, 44); S.bossT = time; boss.userData.mood = mood; boss.userData.wave = mood ? 1 : 0; boss.userData.talk = Math.min(2.4, 0.5 + text.length * 0.035); babble(0.55, 7); }
  function say(text, time = 1.8) { if (S.alien) S.alien.userData.talk = Math.min(2, 0.4 + text.length * 0.03); order.say(text, 0.2, 46); S.custT = time; }
  function showOrder() {
    order.base(0.2, (c, W, H) => {
      const f = friend(S.who.id), lv = levelOf(f.p); c.textAlign = 'left'; c.font = font(38); c.fillStyle = '#e8335a'; c.fillText(S.who.name, 50, 46, W - 260); for (let i = 0; i < 5; i++) heart(c, W - 190 + i * 34, 46, 26, i <= lv && f.p > 0 ? '#ff4f7e' : '#ddd6f0');
      c.textAlign = 'left'; c.fillStyle = '#6a5fa0'; c.font = font(25, 700); c.fillText(`"${SAYS[S.who.id][def.id]}"`, 50, 86, W - 100);
      const rows = def.rows(S.order); if (S.who.id === 'bleep') { const l = rows.filter(r => HINTS[r.type]); if (l.length) { const r = l[S.n % l.length]; r.text = `??? (${HINTS[r.type]})`; r.css = '#2d2740'; } }
      const h = Math.min(68, (H - 175) / rows.length); let y = 106 + h / 2;
      for (const r of rows) { c.font = font(Math.min(42, h * 0.62), 800); if (r.css) { c.fillStyle = r.css; c.beginPath(); c.roundRect(50, y - h * 0.38, r.wide ?? 120, h * 0.76, r.top ? [26, 26, 6, 6] : 10); c.fill(); c.strokeStyle = 'rgba(36,27,77,.25)'; c.lineWidth = 3; c.stroke(); } c.fillStyle = '#241b4d'; c.textAlign = 'left'; c.fillText(r.text, r.css ? 66 + (r.wide ?? 120) : 50, y + 2, W - 100 - (r.css ? (r.wide ?? 120) + 16 : 0)); y += h; }
      // patience meter
      const m = S.mood; c.fillStyle = '#e6e1f5'; c.beginPath(); c.roundRect(50, H - 52, W - 100, 22, 11); c.fill(); c.fillStyle = m > 0.66 ? '#5dc96a' : m > 0.33 ? '#ffb02e' : '#ef4f4f'; c.beginPath(); c.roundRect(50, H - 52, Math.max(22, (W - 100) * m), 22, 11); c.fill();
    });
  }
  // ---- talking ----
  function startChat() {
    const w = S.who, f = friend(w.id), st = w.story[f.s]; f.met++; S.phase = 'chat'; S.story = false;
    if (st && f.p >= st[0]) { S.scene = [typeof st[1] === 'function' ? st[1](f.f) : st[1], st[2]]; S.story = true; }
    else { let i; do i = Math.random() * SMALLTALK.length | 0; while (i === S.lastTalk); S.lastTalk = i; S.scene = SMALLTALK[i]; }
    S.opts = [0, 1, 2].sort(() => Math.random() - 0.5); talkBubble(S.scene[0]); menu.show(S.opts.map(i => S.scene[1][i][0]), now() + 0.6);
  }
  const talkBubble = text => { order.say(`${S.who.name}: ${text}`, 0.2, 54); S.alien.userData.talk = Math.min(3, 0.5 + text.length * 0.04); babble(S.who.voice, 6); };
  function choose(i) {
    if (S.phase !== 'chat') return; const [, pts, reply, flag] = S.scene[1][S.opts[i]], f = friend(S.who.id); menu.hide();
    if (S.story) f.s++; if (flag) f.f[flag] = true; S.phase = 'reply'; S.t = 1.9 + reply.length * 0.035; S.alien.userData.mood = pts; if (pts > 0) { S.alien.userData.wave = 1.2; puff(new THREE.Vector3(0, 1.7, -1.3), 0xff4f7e, 6 * pts, { speed: 0.45, size: 0.022 }); } else if (pts < 0) S.alien.userData.squash = 0.5;
    talkBubble(reply); befriend(pts);
  }
  const skipChat = () => { menu.hide(); S.phase = 'waiting'; showOrder(); };
  function befriend(pts) {   // change friendship; new levels come with presents
    const w = S.who, f = friend(w.id), a = levelOf(f.p); f.p = Math.max(-3, f.p + pts); const b = levelOf(f.p);
    if (b > a && b > (f.top || 0)) {
      f.top = b; confetti(new THREE.Vector3(0, 1.6, -1.2)); sfx2.promo(); let gift = '';
      if (b >= 2) { const p = PRODUCTS.find(p => p.id === w.gift); if (b === 4 && !owns(w.gift)) { own(w.gift); gift = ` ${w.name} gave you: ${p.name}!`; } else { const m = b * 10; save.money += m; gift = ` ${w.name} gave you $${m}!`; } }
      board(`${w.name.toUpperCase()}: ${LEVELS[b][0].toUpperCase()}!${gift}`); S.boardT = 5;
    }
    store();
  }
  function next() {
    S.phase = 'arriving'; S.wait = 0; S.hits = 0; S.mood = 1; S.custT = 0; order.hide();
    if (!S.today.length) S.today = [...PEOPLE].sort(() => Math.random() - 0.5); S.who = S.today.pop(); S.order = def.order(rank(), S.n, S.who.id); S.alien = makeAlien(S.who.spec); S.alien.position.set(3.6, 0, SPOT.z); if (def.size) S.alien.userData.size = def.size; else if (S.event === 'tiny') S.alien.userData.size = 0.6; env.group.add(S.alien); def.arrive?.(S.order); if (!(S.boardT > 0)) title();
  }
  function ring() {
    sfx.bell();
    if (S.phase === 'payday') { if (S.pay?.state === 'docked') return bossSay('Grab your paycheck first!', 0); report.hide(); Object.assign(S, { phase: 'intro', t: 2.6, n: 0, right: 0, happy: [], tips: 0, fines: 0, pay: null, today: [] }); title(); setEvent(rollEvent()); if (S.event) S.t = 4.5; return bossSay(S.event ? EVENTS[S.event][1] : `Day ${save.day[def.id]}. Back to work!`, 0, S.event ? 4.4 : 2.6); }
    if (S.phase === 'chat' || S.phase === 'reply') return skipChat();
    if (S.phase !== 'waiting') return;
    const miss = def.judge(S.order); if (miss === null) return say(def.emptyLine);
    const stars = Math.max(1, 5 - miss.length), perfect = !miss.length, happy = Math.round(THREE.MathUtils.clamp(stars * 20 - (1 - S.mood) * 25 - S.hits * 10, 5, 100)), tip = Math.round(happy / 100 * (3 + rank() * 2) + (perfect ? 2 : 0) + Math.max(0, levelOf(friend(S.who.id).p) - 1) * 2) * (S.who.id === 'vex' && S.wait < 60 ? 2 : 1) * (S.event === 'tips' ? 2 : 1);
    S.happy.push(happy); S.tips += tip; S.n++; if (perfect) { S.right++; def.onPerfect?.(); }
    S.phase = 'react'; S.t = 3.6; S.perfect = perfect; S.burped = false; S.fx = def.effects?.(perfect) || []; S.alien.userData.mood = perfect ? 1 : -1; S.alien.userData.wave = perfect ? 2.5 : 0;
    say('\u2605'.repeat(stars) + '\u2606'.repeat(5 - stars) + ' ' + (perfect ? one(['Out of this world!', 'Perfect! Wow!', 'I will tell all nine of my moms!', 'Best on the planet!']) : miss[0]) + `  Tip: $${tip}`, 99);
    if (perfect) { sfx.happy(); confetti(new THREE.Vector3(0, 1.5, -1.2)); if (Math.random() < 0.6) bossSay(one(['Hmm. Acceptable.', 'I saw that. Not bad!', 'Keep that up, kid.', 'My tie is tingling with pride.']), 1); }
    else { sfx.sad(); if (Math.random() < 0.75) bossSay(one(['I am writing this down.', 'My clipboard is very disappointed.', 'Read the order. READ IT.', 'Three eyes, and I still cannot watch.']), -1); }
    def.deliver(new THREE.Vector3(0, 1.3, -1.45)); title(); befriend(perfect ? 1 : miss.length > 2 ? -1 : 0);
  }
  function payday() {
    S.phase = 'payday'; const r = rank(), avg = Math.round(S.happy.reduce((a, b) => a + b, 0) / S.happy.length), up = r < 4 && S.right >= NEED_RIGHT[r] && avg >= NEED_HAPPY[r], pay = Math.max(5, WAGE[r] + S.tips - S.fines);
    if (up) save.rank[def.id]++; save.day[def.id]++; save.days = (save.days || 0) + 1; S.owed = pay; store();
    report.base(null, (c, W, H) => {
      c.font = font(54); c.fillText('END OF DAY REPORT', W / 2, 62); c.textAlign = 'left'; c.font = font(38, 800);
      [['Perfect orders', `${S.right} / ${PER_DAY}`], ['Alien happiness', `${avg}%`], [`Wage (${RANKS[r]})`, `$${WAGE[r]}`], ['Tips', `$${S.tips}`], ...(S.fines ? [['Fines for hitting the boss', `-$${S.fines}`]] : [])].forEach(([a, b], i) => { c.textAlign = 'left'; c.fillText(a, 70, 132 + i * 50, W - 260); c.textAlign = 'right'; c.fillText(b, W - 70, 132 + i * 50); });
      c.textAlign = 'center'; c.fillStyle = up ? '#e8335a' : '#6a5fa0'; c.font = font(up ? 44 : 32, up ? 900 : 700);
      wrap(c, up ? `PROMOTED: ${RANKS[r + 1]}!` : r === 4 ? 'You are already a legend.' : `For a promotion: ${NEED_RIGHT[r]} perfect orders and ${NEED_HAPPY[r]}% happiness`, W / 2, 418, W - 110, up ? 54 : 40);
      c.fillStyle = '#241b4d'; c.font = font(32, 700); wrap(c, `Grab your $${pay} paycheck! Then ring the bell for another day, or hold SHIP to leave.`, W / 2, 530, W - 130, 40);
    }, up ? '#fff3c4' : '#fff');
    S.pay = spawn('paycheck', new THREE.Vector3(0, 1.08, -0.44)); dock(S.pay); order.hide();
    if (up) { sfx2.promo(); confetti(new THREE.Vector3(0, 1.8, -1)); bossSay(`You are now a ${RANKS[r + 1]}! Do not let it go to your head. Or heads.`, 1, 7); }
    else bossSay(avg > 60 ? 'Decent day. Here is your pay.' : 'Well... nobody exploded. Here is your pay.', 0, 6);
  }
  const cash = () => { if (S.owed) { save.money += S.owed; S.owed = 0; store(); sfx2.cash(); puff(new THREE.Vector3(0, 1.1, -0.44), 0x5de06a, 14, { speed: 0.5 }); board(`PAID!   YOU HAVE $${save.money}`); } };
  const bonk = (b, fn) => b.addEventListener('collide', e => { if (!e.body.item || S.cool > 0 || Math.abs(e.contact.getImpactVelocityAlongNormal()) < 1) return; S.cool = 1; sfx.boing(); fn(e.body.item); });
  bonk(custBody, () => { S.alien.userData.squash = 1; S.hits++; if (S.hits === 1) befriend(-1); if (S.phase === 'waiting') say(one(['HEY! Not in the eyeball!', 'Is this the free sample?', 'Rude!', 'I ordered that, not THAT.'])); });
  bonk(bossBody, () => { boss.userData.squash = 1; if (S.phase !== 'payday') S.fines++; bossSay(one(['That is coming out of your paycheck!', 'WHO THREW THAT? ...It was you.', 'My TIE! $1 fine!']), -1); });
  const api = { S, bossSay, say, rank, boss };
  const b = bell(env, ...(def.bell || [0.3, -0.47]), ring);
  def.setup(env, api);
  const doll = def.front === false ? bobble(env, -0.84, 0.78) : bobble(env, 0.86, -0.66); if (def.front === false) radio(env, -0.7, 0.72, 1.2); else radio(env, 0.6, -0.7, -0.25);
  title(); bossSay(save.day[def.id] === 1 ? def.welcome : one([`Day ${save.day[def.id]}. I am watching you.`, `Morning, ${RANKS[rank()]}. Look busy!`, 'Remember: happy aliens, happy boss.']), 0, 4); if (save.day[def.id] === 1) S.t = 4.5; else { setEvent(rollEvent()); if (S.event) { S.t = 5; bossSay(EVENTS[S.event][1], 0, 5); } }

  return {
    api, bell: b, S, choose, menu, def, payday,
    canGrab: it => it === S.pay || def.canGrab(it), onTake: it => def.onTake(it), onGrab: it => { if (it === S.pay) { cash(); S.payT = 1.4; } },
    snap: it => it.type !== 'paycheck' && def.snap(it), hover: def.hover, keep: it => def.keep?.(it), ate() { bossSay(one(['Did you just EAT the stock?!', 'That was for the customers!', 'Was it at least good?']), -1); }, smash(it) { if (it.type === 'mug') bossSay(one(['My lucky mug!', 'That one had my face on it!', 'Who gave you a mug?!']), -1); }, setEvent, exit() { cash(); def.exit?.(); setEvent(null); },
    update(dt, t) {
      if (S.boardT > 0 && (S.boardT -= dt) <= 0 && S.phase !== 'payday') title();
      drift(t); updateEvent(dt, t); S.cool -= dt; def.update(dt, t, S);
      if (S.bossT > 0 && (S.bossT -= dt) <= 0) { talk.hide(); boss.userData.mood = 0; }
      boss.position.y = 0.36 + Math.sin(t * 1.4) * 0.04; animateAlien(boss, t, dt, head); doll.rotation.set(Math.sin(t * 3) * 0.05, Math.sin(t * 2) * 0.15 - 0.3, Math.sin(t * 4) * 0.06);
      if (S.payT > 0 && (S.payT -= dt) <= 0 && S.pay) { removeItem(S.pay); }
      if (S.pay?.state === 'docked') { S.pay.mesh.position.y = 1.08 + Math.sin(t * 3) * 0.015; S.pay.mesh.rotation.set(0.6, Math.sin(t) * 0.3, 0); }
      const a = S.alien;
      if (S.phase === 'intro') { if ((S.t -= dt) <= 0) next(); }
      if (!a) return; animateAlien(a, t, dt, head);
      const moving = S.phase === 'arriving' || S.phase === 'leaving'; if (!def.vehicle) a.position.y = 0.19 + (def.lift || 0) + (S.event === 'tiny' ? 0.52 : 0) + (S.event === 'gravity' ? 0.12 + Math.sin(t * 1.7) * 0.1 : 0) + (S.phase === 'react' ? a.userData.fxY || 0 : 0) + Math.abs(Math.sin(t * (moving ? 7 : 9))) * (moving ? 0.07 : S.phase === 'react' && a.userData.mood > 0 ? 0.13 : 0);
      a.rotation.y += ((S.phase === 'arriving' ? -0.7 : S.phase === 'leaving' ? 0.9 : 0) - a.rotation.y) * Math.min(1, dt * 6);
      if (S.phase === 'arriving') { a.position.x = Math.max(0, a.position.x - dt * 2); if (a.position.x === 0) { custBody.position.set(0, 1.2, SPOT.z); a.userData.wave = 1.2; startChat(); } }
      else if (S.phase === 'reply') { if ((S.t -= dt) <= 0) skipChat(); }
      else if (S.phase === 'waiting') {
        S.wait += dt * (S.who.id === 'vex' ? 1.7 : 1); const m = S.wait < 25 + 5 * levelOf(friend(S.who.id).p) ? 1 : Math.max(0, 1 - (S.wait - 25 - 5 * levelOf(friend(S.who.id).p)) / 120), redraw = Math.floor(m * 20) !== Math.floor(S.mood * 20); S.mood = m;
        if (S.custT > 0) { if ((S.custT -= dt) <= 0) showOrder(); } else if (redraw) showOrder();
      } else if (S.phase === 'react') { react(a, dt, t); if ((S.t -= dt) <= 0) { S.phase = 'leaving'; order.hide(); custBody.position.set(0, 1.2, 50); } }
      else if (S.phase === 'leaving') { a.position.x += dt * 2.4; if (a.position.x > 3.8) { dispose(a); S.alien = null; def.left?.(); S.n >= PER_DAY ? payday() : next(); } }
      def.follow?.(a, t);
    },
  };
}
export { one, items, Y };
