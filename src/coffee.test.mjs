// Run: node src/coffee.test.mjs
import assert from 'node:assert/strict';
import { gramsAt, secondsAt, extraction, verdict, suggestSteps, fault, bestDial, firstMove, TASTE, STYLES, HEAT, strength, retune, COLD_MILK, steamMilk, milkFault } from './coffee.js';

assert.equal(Math.round(secondsAt(36, 15)), 28);
for (const g of [8, 15, 23]) assert.ok(Math.abs(gramsAt(secondsAt(30, g), g) - 30) < 1e-9, 'time and weight agree');
assert.equal(gramsAt(1, 15), 0, 'nothing pours at first');
for (let g = 6; g < 25; g++) assert.ok(secondsAt(36, g) > secondsAt(36, g + 1), 'finer is slower');

assert.ok(extraction(36, 9) > extraction(36, 15), 'finer extracts more');
assert.ok(extraction(36, 4) < extraction(36, 9), 'but only up to a peak');
assert.deepEqual([21, 15, 9, 5].map((g) => verdict(36, g)), ['sour', 'balanced', 'bitter', 'uneven']);
for (const g of [13, 14, 15, 16, 17]) for (const w of [34, 36, 38]) assert.equal(verdict(w, g), 'balanced', `${g} at ${w} g`);
for (const v of ['sour', 'balanced', 'bitter', 'uneven']) assert.ok(TASTE[v]);

// Every start used in lesson 2 must be fixable by following the hint once, whatever the bag.
for (let best = 12; best <= 19; best++) for (const off of [-7, -6, -5, -4, 4, 5, 6, 7]) {
  const grind = best + off, seconds = Math.round(secondsAt(36, grind, best));
  assert.equal(verdict(36, grind, best), off > 0 ? 'sour' : 'bitter');
  assert.equal(verdict(36, grind + suggestSteps(seconds), best), 'balanced', `best ${best}, off ${off}`);
}
// From anywhere on the dial, following the hint gets there within three shots.
for (let best = 12; best <= 19; best++) for (let start = 1; start <= 30; start++) {
  let grind = start;
  for (let i = 0; i < 3 && verdict(36, grind, best) !== 'balanced'; i++) grind += suggestSteps(secondsAt(36, grind, best));
  assert.equal(verdict(36, grind, best), 'balanced', `best ${best}, start ${start}`);
}
// Preparation: more coffee is slower, gaps are faster, and time still agrees with weight.
const at = (prep) => secondsAt(36, 15, 15, prep);
assert.ok(at({ dose: 17 }) < at() && at() < at({ dose: 19 }), 'more coffee is slower');
assert.ok(at({ uneven: .25 }) < at(), 'gaps let water rush');
assert.ok(Math.abs(gramsAt(secondsAt(30, 12, 15, { dose: 19, uneven: .2 }), 12, 15, { dose: 19, uneven: .2 }) - 30) < 1e-9);

// Faults are named in checking order, one at a time, until none is left.
const shot = { grams: 46, grind: 21, best: 15, prep: { dose: 16, uneven: .2 } };
const fixes = { prep: () => { shot.prep.uneven = 0; }, dose: () => { shot.prep.dose = 18; }, weight: () => { shot.grams = 36; }, grind: () => { shot.grind = 15; } };
const order = [];
for (let f; (f = fault(shot)) && order.length < 9;) { order.push(f); fixes[f](); }
assert.deepEqual(order, ['prep', 'dose', 'weight', 'grind']);

// Beans: at one dial setting light runs fast and sour, dark runs slow and bitter.
assert.ok(secondsAt(36, 15, bestDial('light', 12)) < 25 && secondsAt(36, 15, bestDial('dark', 12)) > 32);
assert.deepEqual(['light', 'medium', 'dark'].map((r) => verdict(36, 15, bestDial(r, 12))), ['sour', 'balanced', 'bitter']);
assert.deepEqual([['light', 12], ['medium', 12], ['dark', 12], ['medium', 3], ['medium', 28], ['dark', 28]].map((b) => firstMove(...b)),
  ['finer', 'keep', 'coarser', 'wait', 'finer', 'keep']);
for (const roast of ['light', 'medium', 'dark']) for (let days = 0; days <= 40; days++) {
  const best = bestDial(roast, days);
  if (firstMove(roast, days) === 'keep') assert.equal(verdict(36, 15, best), 'balanced', `${roast} ${days}`);
  assert.equal(verdict(36, 15 + suggestSteps(secondsAt(36, 15, best)), best), 'balanced', `${roast} at ${days} days`);
}
// Ratio: less water is stronger. At the espresso grind a ristretto is sour and a lungo bitter.
assert.deepEqual(Object.values(STYLES).map((g) => verdict(g, 15)), ['sour', 'balanced', 'bitter']);
assert.ok(strength(27, 12) > strength(36, 15) && strength(36, 15) > strength(54, 18));
// Heat: the right time can still taste wrong, and then only the heat fixes it.
assert.equal(verdict(36, 12, 12, 90 - HEAT.light), 'sour');
assert.equal(verdict(36, 18, 18, 95 - HEAT.dark), 'bitter');
assert.equal(retune(28, 'sour'), 'hotter');
assert.deepEqual([88, 93, 96].map((t) => verdict(36, 15, 15, t - HEAT.medium)), ['sour', 'balanced', 'bitter']);
// Following the hint fixes every order from every start within five shots.
for (const roast of ['light', 'medium', 'dark']) for (const grams of Object.values(STYLES)) for (let heat0 = 88; heat0 <= 96; heat0++) for (let off = -6; off <= 6; off++) {
  const best = bestDial(roast, 10);
  let grind = best + off, heat = heat0;
  const kind = () => verdict(grams, grind, best, heat - HEAT[roast]);
  for (let i = 0; i < 5 && kind() !== 'balanced'; i++) {
    const seconds = secondsAt(grams, grind, best), move = retune(seconds, kind());
    if (move === 'hotter') heat = Math.min(96, heat + 3);
    else if (move === 'cooler') heat = Math.max(88, heat - 3);
    else grind += suggestSteps(seconds) || (move === 'finer' ? -1 : 1);
  }
  assert.equal(kind(), 'balanced', `${roast} ${grams} g from ${heat0} degrees, ${off} steps`);
}

// Milk: air first, then roll. The order and the timing both matter.
const steam = (airFor, total, wait = 0) => { let m = COLD_MILK; for (let t = 0; t < total; t += .1) m = steamMilk(m, .1, t < wait || t > wait + airFor); return m; };
assert.equal(milkFault(steam(6, 30.5), 'thin'), null);
assert.equal(milkFault(steam(15, 30.5), 'thick'), null);
assert.deepEqual([steam(6, 20), steam(6, 35), steam(6, 40), steam(1, 30.5), steam(15, 30.5), steam(6, 30.5, 22)].map((m) => milkFault(m, 'thin')),
  ['cool', 'hot', 'burnt', 'flat', 'foamy', 'bubbly']);
console.log('coffee model ok');
