// Run: node src/coffee.test.mjs
import { BACK, PLACES, trail, choose } from './trails.js';
import { loudness } from './sound.js';
import { pdf } from './certificate.js';
import assert from 'node:assert/strict';
import { CLOSE, judge, gramsAt, secondsAt, extraction, verdict, suggestSteps, fault, bestDial, firstMove, TASTE, STYLES, HEAT, strength, retune, COLD_MILK, steamMilk, milkFault } from './coffee.js';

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
// With the grind the hint asks for, every stop that counts as close enough tastes right.
for (const target of Object.values(STYLES)) for (let off = -CLOSE; off <= CLOSE; off += .5)
  assert.equal(judge(target + off, target, 15 + suggestSteps(secondsAt(target, 15))), 'balanced', `${target} g, stopped ${off} g off`);
assert.equal(judge(20, 27, 13), 'sour', 'a far too early stop is still sour');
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

// The pigs: every way they can go keeps them on the counter and clear of what stands there.
// [left, right, back, front] in metres, with room for the pigs' own width.
const THINGS = { machine: [-.18, .181, -.472, -.028], grinder: [-.514, -.329, -.378, -.142], jug: [.424, .558, -.235, -.109], tray: [.38, .74, -.306, -.054], cup: [.778, .942, -.062, .102], vase: [1.242, 1.358, -.418, -.302] };
for (const from of PLACES.flat()) for (const to of PLACES.flat()) {
  const way = trail(from, to);
  for (let i = 1; i < way.length; i++) for (let k = 0; k <= 200; k++) {
    const [x, z] = [0, 1].map((n) => way[i - 1][n] + (way[i][n] - way[i - 1][n]) * k / 200);
    assert(Math.abs(x) < 2.4 && z > -.508 && z < .2, `a pig leaves the counter at ${x}, ${z}`);
    for (const [name, [l, r, b, f]] of Object.entries(THINGS)) assert(!(x > l - .032 && x < r + .032 && z > b - .032 && z < f + .032), `a pig walks into the ${name} at ${x}, ${z}`);
  }
}
for (const [[x, z, turn], [x2, z2]] of PLACES) {
  assert(x2 - x > .09 && x2 - x < .12, 'side by side: close, but not inside each other');
  assert(z - BACK > (turn ? .062 : .08) && z2 - BACK > .08, 'room for one to pass behind the other'); // narrower when it sits sideways
}
PLACES.forEach((_, i) => { for (const scared of [true, false]) for (const pick of [0, .5, .999]) {
  assert(Math.abs(PLACES[choose(i, scared, () => pick)][0][0] - PLACES[i][0][0]) > (scared ? .6 : .3), 'somewhere new, and far when scared');
} });
// Free practice: from any settings, following the advice one change at a time ends in a good shot.
for (const roast of ['light', 'medium', 'dark']) for (const days of [12, 38]) for (const target of Object.values(STYLES))
  for (let start = 1; start <= 30; start++) for (let heat = 88; heat <= 96; heat++) {
    const s = { grams: target + 9, target, grind: start, best: bestDial(roast, days), warmer: heat - HEAT[roast], prep: { dose: 20 } }, seen = [];
    for (let f; (f = fault(s)) && seen.length < 14; seen.push(f)) {
      if (f === 'dose') s.prep.dose = 18;
      if (f === 'weight') s.grams = target;
      if (f !== 'grind') continue;
      const time = secondsAt(target, s.grind, s.best), move = retune(time, judge(target, target, s.grind, s.best, s.warmer));
      if (move === 'hotter') s.warmer++;
      else if (move === 'cooler') s.warmer--;
      else {
        assert.equal(Math.sign(suggestSteps(time)), move === 'finer' ? -1 : 1, `the step hint agrees with "${move}"`);
        s.grind += suggestSteps(time);
      }
      const degrees = s.warmer + HEAT[roast];
      assert.ok(s.grind >= 1 && s.grind <= 30 && degrees >= 88 && degrees <= 96, `advice stays on the dials: ${roast} ${days} ${target} from ${start}, ${heat}`);
    }
    assert.equal(fault(s), null, `${roast}, ${days} days, ${target} g, from dial ${start} at ${heat} degrees`);
    assert.ok(Math.abs(secondsAt(target, s.grind, s.best) - 28) <= 5, 'a shot that passes also took about 28 s');
    assert.deepEqual(seen.slice(0, 2), ['dose', 'weight']);
  }

// Cold water can hide a far too fine grind. It tastes balanced, but it must not pass.
const hidden = { grams: 36, grind: 5, best: bestDial('light', 10), warmer: 90 - HEAT.light, prep: {} };
assert.equal(judge(36, 36, hidden.grind, hidden.best, hidden.warmer), 'balanced');
assert.equal(fault(hidden), 'grind');
assert.equal(retune(secondsAt(36, hidden.grind, hidden.best), 'balanced'), 'coarser');

// Sound: silent at rest, tearing while air goes in, a screech only when the tip went under too soon.
const heard = { grinding: false, pump: false, flow: 0, purging: false, pouring: false, steam: null };
const loud = (now) => Object.entries(loudness({ ...heard, ...now })).filter(([, v]) => v).map(([k]) => k);
assert.deepEqual(loud({}), []);
assert.deepEqual(loud({ steam: { deep: false, air: 5 } }), ['hiss', 'tear', 'roll']);
assert.deepEqual(loud({ steam: { deep: true, air: 30 } }), ['hiss', 'roll']);
assert.deepEqual(loud({ steam: { deep: true, air: 5 } }), ['hiss', 'roll', 'screech']);
assert.deepEqual(loud({ pump: true, flow: 1.5 }), ['pump', 'trickle']);

// The certificate's PDF: every object, and the table that lists them, is where the file says it is.
const file = Buffer.concat(pdf(new Uint8Array([255, 216, 255, 217]), 2400, 1697).map((p) => Buffer.from(p))), words = file.toString('latin1');
const table = +words.match(/startxref\n(\d+)/)[1];
assert.ok(words.startsWith('xref', table));
[...words.slice(table).matchAll(/(\d{10}) 00000 n/g)].forEach(([, at], i) => assert.ok(words.startsWith(`${i + 1} 0 obj`, +at), `object ${i + 1}`));
for (const [, length, body] of words.matchAll(/Length (\d+)>>stream\n([^]*?)\nendstream/g)) assert.equal(body.length, +length);

console.log('coffee model, sounds, pigs and certificate ok');
