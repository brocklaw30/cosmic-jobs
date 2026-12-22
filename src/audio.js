// All sounds are synthesised, so there are no audio files to load.
let ctx, master, noise, loops = {}, music = null;
export function startAudio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
}
function tone(f, len = 0.15, { to = f, type = 'sine', vol = 0.3, at = 0 } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g).connect(master); o.start(t); o.stop(t + len);
}
function loop(name, on, freq, vol) {
  if (!ctx) return;
  if (!loops[name]) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = 0;
    s.connect(f).connect(g).connect(master); s.start(); loops[name] = { g, on: false };
  }
  if (loops[name].on !== on) { loops[name].on = on; loops[name].g.gain.setTargetAtTime(on ? vol : 0, ctx.currentTime, 0.08); }
}
export const sfx = {
  grab: () => tone(300, 0.07, { to: 500, vol: 0.15 }),
  plop: () => tone(420, 0.12, { to: 140, vol: 0.35 }),
  ding: () => tone(1320, 0.5, { vol: 0.2 }),
  bell: () => { tone(2100, 1.1, { vol: 0.25 }); tone(3170, 0.7, { vol: 0.1 }); },
  boing: () => { tone(160, 0.35, { to: 520, type: 'triangle', vol: 0.4 }); },
  hello: () => { tone(330, 0.12, { to: 520, type: 'triangle' }); tone(520, 0.18, { to: 390, type: 'triangle', at: 0.14 }); },
  happy: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, { type: 'triangle', at: i * 0.09 })),
  sad: () => { tone(300, 0.25, { to: 220, type: 'triangle' }); tone(220, 0.4, { to: 130, type: 'triangle', at: 0.25 }); },
  sizzle: on => loop('sizzle', on, 5200, 0.12),
  pour: on => loop('pour', on, 900, 0.25),
};
export function toggleMusic() {
  if (music) { clearInterval(music); music = null; return; }
  let step = 0; const bass = [110, 110, 146.8, 164.8], tune = [0, 7, 12, 7, 3, 10, 15, 10];
  music = setInterval(() => {
    const root = bass[(step >> 3) % 4];
    if (step % 4 === 0) tone(root, 0.3, { type: 'triangle', vol: 0.22 });
    if (step % 2 || step % 8 === 0) tone(root * 2 * 2 ** (tune[step % 8] / 12), 0.16, { type: 'square', vol: 0.035 });
    step++;
  }, 170);
}
// alien chatter: a few quick wobbly notes
export function babble(pitch = 1, n = 6) { for (let i = 0; i < n; i++) { const f = (170 + Math.random() * 190) * pitch; tone(f, 0.09, { to: f * (0.75 + Math.random() * 0.6), type: 'triangle', vol: 0.2, at: i * 0.095 }); } }
export const sfx2 = {
  cash: () => [1200, 1600, 2100].forEach((f, i) => tone(f, 0.18, { type: 'square', vol: 0.06, at: i * 0.07 })),
  click: () => tone(700, 0.06, { to: 420, type: 'square', vol: 0.08 }),
  nope: () => { tone(200, 0.14, { type: 'square', vol: 0.08 }); tone(150, 0.2, { type: 'square', vol: 0.08, at: 0.14 }); },
  warp: () => { tone(90, 1.5, { to: 1400, type: 'sawtooth', vol: 0.09 }); tone(140, 1.5, { to: 2300, type: 'sine', vol: 0.18 }); },
  land: () => tone(1200, 0.7, { to: 120, vol: 0.2 }),
  promo: () => [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, 0.24, { type: 'square', vol: 0.07, at: i * 0.11 })),
  scrub: () => tone(900 + Math.random() * 500, 0.08, { to: 600, vol: 0.12 }),
  spray: on => loop('spray', on, 7000, 0.16),
  munch: () => [0, 0.13, 0.26].forEach(at => tone(240, 0.08, { to: 90, type: 'square', vol: 0.09, at })),
  smash: () => { [2600, 3300, 1900, 4100].forEach((f, i) => tone(f, 0.16, { to: f * 0.6, type: 'triangle', vol: 0.12, at: i * 0.03 })); tone(300, 0.1, { to: 80, type: 'square', vol: 0.15 }); },
  toot: () => tone(330, 0.7, { to: 350, type: 'sawtooth', vol: 0.16 }), burp: () => tone(130, 0.5, { to: 60, type: 'sawtooth', vol: 0.2 }), alarm: () => [660, 880, 660, 880].forEach((f, i) => tone(f, 0.18, { type: 'square', vol: 0.07, at: i * 0.2 })),
  bonk: () => { tone(900, 0.16, { to: 500, type: 'triangle', vol: 0.35 }); tone(180, 0.12, { to: 70, vol: 0.4 }); },
  hum: on => loop('hum', on, 160, 0.9), whirr: on => loop('whirr', on, 620, 0.45), foam: on => loop('foam', on, 3200, 0.2),
  swap: () => { tone(120, 0.45, { to: 520, type: 'sawtooth', vol: 0.09 }); tone(900, 0.12, { at: 0.42, vol: 0.2 }); },
  shrink: () => tone(1500, 0.6, { to: 260, type: 'square', vol: 0.08 }),
  launch: () => { tone(80, 1.2, { to: 900, type: 'sawtooth', vol: 0.12 }); tone(300, 1.2, { to: 2400, vol: 0.14 }); },
  zap: () => tone(1800, 0.12, { to: 90, type: 'sawtooth', vol: 0.12 }),
};
export const musicOn = () => !!music;
