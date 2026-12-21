// Progress is kept in the browser (on the headset itself).
const KEY = 'cosmic-jobs-save-1';
const fresh = () => ({
  money: 0, day: { cook: 1, garage: 1, post: 1 }, rank: { cook: 0, garage: 0, post: 0 }, owned: [],
  me: { color: 0, body: 0, eyes: 1, mouth: 0, pattern: 0, hat: 1, extra: 0 },
});
export let save = fresh();
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) save = { ...fresh(), ...s, day: { ...fresh().day, ...s.day }, rank: { ...fresh().rank, ...s.rank }, me: { ...fresh().me, ...s.me } }; } catch { /* storage blocked: play without saving */ }
export function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* same */ } }
export const RANKS = ['Trainee', 'Crew Member', 'Shift Leader', 'Manager', 'Galactic Legend'];
