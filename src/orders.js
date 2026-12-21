// What customers ask for, and how they score what you hand them.
export const FILLINGS = ['cheese', 'lettuce', 'tomato', 'onion', 'slug'];

export function makeOrder(shift, served, rnd = Math.random) {
  const count = served === 0 && shift === 1 ? 1 : Math.min(5, 1 + (rnd() * (1 + shift + served / 2) | 0));
  const fill = ['patty'];
  while (fill.length < count + 1) fill.push(rnd() < 0.15 ? 'patty' : FILLINGS[rnd() * FILLINGS.length | 0]);
  return { layers: ['bunBottom', ...fill, 'bunTop'], drink: (shift > 1 || served > 0) && rnd() < 0.5 };
}

// items: [{type, stage}] bottom to top. drinkFill: null = no cup, otherwise 0..1
export function judge(order, items, drinkFill) {
  const count = list => list.reduce((m, t) => (m[t] = (m[t] || 0) + 1, m), {});
  const got = items.map(i => i.type), want = count(order.layers), have = count(got);
  let missing = 0, extra = 0;
  for (const t of new Set([...Object.keys(want), ...Object.keys(have)])) {
    const d = (have[t] || 0) - (want[t] || 0); if (d < 0) missing -= d; else extra += d;
  }
  const raw = items.filter(i => i.type === 'patty' && i.stage === 'raw').length;
  const burnt = items.filter(i => i.type === 'patty' && i.stage === 'burnt').length;
  const jumbled = !missing && !extra && got.join() !== order.layers.join();
  const noDrink = order.drink && !(drinkFill > 0.6);
  const lost = missing + extra + raw * 2 + burnt + (jumbled ? 1 : 0) + (noDrink ? 1 : 0);
  const stars = Math.max(1, 5 - lost);
  const comment = !items.length ? 'Where is my burger?' : raw ? 'It mooed at me!' : burnt ? 'Crunchy. Too crunchy.' : missing ? 'Something is missing...'
    : extra ? 'I did not order all that!' : noDrink ? 'And my drink?' : jumbled ? 'Tasty, but upside down-ish.' : 'Out of this world!';
  return { stars, tip: stars * 2 + (stars === 5 ? order.layers.length : 0), comment };
}
