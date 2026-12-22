// Progress is kept in the browser (on the headset itself).
const KEY = 'cosmic-jobs-save-1';
const LOOK = () => ({ color: 0, body: 0, eyes: 1, mouth: 0, pattern: 0, hat: 1, extra: 0, outfit: 0 });
const fresh = () => ({
  money: 0, day: { cook: 1, garage: 1, post: 1, clinic: 1 }, rank: { cook: 0, garage: 0, post: 0, clinic: 0 },
  owned: [],          // everything you have, such as 'hat_4' or 'decor_lamp'
  designed: false,    // false until you press DONE on your first, free design
  days: 0,            // days worked in total; the shop restocks after each one
  ship: 0,            // ship paint
  friends: {},        // points, visits, story progress and flags for each regular
  me: LOOK(),
});
const OLD = { chef: 'hat_4', tophat: 'hat_5', cowboy: 'hat_6', propeller: 'hat_7', crown: 'hat_8', bowtie: 'extra_2', scarf: 'extra_3', shades: 'extra_4', stripes: 'pattern_3', gold: 'color_8', plant: 'decor_plant', lamp: 'decor_lamp', boombox: 'decor_boombox', pet: 'decor_pet', disco: 'decor_disco' };
export let save = fresh();
try { const s = JSON.parse(localStorage.getItem(KEY)), f = fresh(); if (s) { save = { ...f, ...s, day: { ...f.day, ...s.day }, rank: { ...f.rank, ...s.rank }, me: { ...f.me, ...s.me } }; save.owned = save.owned.map(i => OLD[i] || i); } } catch { /* storage blocked: play without saving */ }
export function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* same */ } }
export function erase() { Object.assign(save, fresh()); store(); }
const FREE = ['hat_0', 'extra_0', 'pattern_0', 'outfit_0'];   // taking things off is always free
export const owns = id => save.owned.includes(id) || FREE.includes(id);
export function own(id) { if (!save.owned.includes(id)) save.owned.push(id); }
export const friend = id => save.friends[id] ??= { p: 0, met: 0, s: 0, f: {} };
export const RANKS = ['Trainee', 'Crew Member', 'Shift Leader', 'Manager', 'Galactic Legend'];
