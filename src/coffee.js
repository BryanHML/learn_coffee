// The coffee model: how grind and weight change an espresso. Numbers only, no 3D.
// Dial numbers go up as the grind gets coarser. `best` is the ideal dial number for the bag.
// `prep` is how the basket was filled: { dose: grams, uneven: share of the time lost to water rushing through gaps }.
// shortcut: a teaching curve, not physics. Seconds per gram, per roast and per day are rough (see LESSON_DESIGN.md).
export const TARGET = 36; // grams in the cup
export const DOSE = 18;   // grams in the basket
const IDEAL = 28;         // seconds to reach it at the best grind

const fineness = (grind, best) => best - grind;
const fullTime = (grind, best, { dose = DOSE, uneven = 0 } = {}) =>
  IDEAL * Math.exp(.07 * fineness(grind, best) + .13 * (dose - DOSE)) * (1 - uneven); // about 2 s per step and 4 s per gram
const SOAK = .22, RAMP = 1.2; // share of the time before the first drops, then a flow that speeds up

export function gramsAt(seconds, grind, best = 15, prep) {
  const T = fullTime(grind, best, prep), k = (seconds / T - SOAK) / (1 - SOAK);
  return k <= 0 ? 0 : TARGET * k ** RAMP;
}
export function secondsAt(grams, grind, best = 15, prep) {
  return fullTime(grind, best, prep) * (SOAK + (1 - SOAK) * (grams / TARGET) ** (1 / RAMP));
}

// Finer extracts more only up to a peak. Past it, water breaks through weak spots and extraction falls.
// `warmer` is how many degrees the water is above what the roast likes.
export function extraction(grams, grind, best = 15, warmer = 0) {
  const f = fineness(grind, best);
  const share = (1 - Math.exp(-grams / 16)) / (1 - Math.exp(-TARGET / 16));
  return (19.5 + .45 * f - .9 * Math.max(0, f - 6)) * share + .42 * warmer;
}

export function verdict(grams, grind, best = 15, warmer = 0) {
  if (fineness(grind, best) > 7) return 'uneven';
  const e = extraction(grams, grind, best, warmer);
  return e < 18.3 ? 'sour' : e > 20.7 ? 'bitter' : 'balanced';
}

// A stop this close to the target counts as right, so the taste is judged as if it were exact.
export const CLOSE = 2; // grams either side
export const judge = (grams, target, ...shot) => verdict(Math.abs(grams - target) <= CLOSE ? target : grams, ...shot);

// The first thing to fix, in the order a barista checks. Until the earlier ones are right, time can't be trusted.
export function fault({ grams, target = TARGET, grind, best, warmer = 0, prep: { dose = DOSE, uneven = 0 } }) {
  if (uneven) return 'prep';
  if (Math.abs(dose - DOSE) > .5) return 'dose';
  if (Math.abs(grams - target) > CLOSE) return 'weight';
  return retune(secondsAt(target, grind, best), judge(grams, target, grind, best, warmer)) && 'grind';
}

// Light beans are hard and usually let water through faster, dark ones slow it down.
// Beans lose gas as they age, so an old bag needs a finer grind.
const ROAST_BEST = { light: 12, medium: 15, dark: 18 };
export const RESTED = { light: 10, medium: 7, dark: 4 }; // days after roasting before the gas has settled
export const bestDial = (roast, days) => ROAST_BEST[roast] - Math.floor(Math.max(0, days - 14) / 6);
// What to do with a new bag when the dial is still set for `dial`.
export function firstMove(roast, days, dial = 15) {
  if (days < RESTED[roast]) return 'wait';
  const off = bestDial(roast, days) - dial;
  return Math.abs(off) <= 1 ? 'keep' : off < 0 ? 'finer' : 'coarser';
}

// How many dial steps to suggest, using the barista rule of about 2 seconds a step. Negative is finer.
// Capped, because each step is worth more on very slow shots and the plain rule would overshoot.
export const suggestSteps = (seconds) => Math.max(-8, Math.min(8, Math.round((seconds - IDEAL) / 2)));

export const TASTE = {
  sour: { name: 'sour', cup: 'Sharp, like lemon. Thin, and the taste is gone quickly.', reason: 'Water rushed through and took too little from the coffee.', change: 'Grind finer to slow the water down.' },
  balanced: { name: 'balanced', cup: 'Sweet and rounded, with a taste that stays.', reason: 'Water had the right amount of time with the coffee.', change: 'Nothing. Keep this grind.' },
  bitter: { name: 'bitter', cup: 'Harsh, like burnt toast. It leaves your mouth dry.', reason: 'Water crept through and took too much from the coffee.', change: 'Grind coarser to let the water through faster.' },
  uneven: { name: 'sour and bitter', cup: 'Sour and bitter at the same time.', reason: 'The grind is so fine that water broke through a few weak spots and missed the rest.', change: 'Grind coarser. Finer no longer helps.' },
  nearly: { name: 'nearly right', cup: 'Close, but a little dull. Look at the time.' }, // the heat is hiding a wrong grind
  channel: { name: 'sour and bitter', cup: 'Sour and bitter at once, thin and harsh.', reason: 'Water rushed through gaps in the coffee and missed the rest.', change: 'Leave the grind alone. Prepare the coffee more evenly.' },
};

// Ratio: the same 18 g with less or more water. The weight sets the strength; the grind is then
// reset so the shot still takes about as long, which keeps the taste balanced.
export const STYLES = { ristretto: 27, espresso: TARGET, lungo: 54 };
export const HEAT = { light: 95, medium: 93, dark: 91 }; // degrees C
// Share of the drink that is dissolved coffee, in percent.
export const strength = (grams, ...shot) => extraction(grams, ...shot) * DOSE / grams;
// The one thing to change next, or null when the shot is right. The grind, if the time is off or explains the taste.
// If not, the heat. Time comes first, because a wrong heat can hide a wrong grind and still taste balanced.
export function retune(seconds, kind) {
  const off = seconds - IDEAL;
  if (Math.abs(off) > 5) return off < 0 ? 'finer' : 'coarser';
  if (kind === 'balanced') return null;
  if (kind === 'sour') return off < -2.5 ? 'finer' : 'hotter';
  return off > 2.5 || kind === 'uneven' ? 'coarser' : 'cooler';
}

// Steaming milk. `air` is how much the milk has grown, in percent. `late` is the part added once the milk was
// warm, which stays as big bubbles. shortcut: steady heating, about 30 s from the fridge to 60 degrees C.
export const COLD_MILK = { temp: 5, air: 0, late: 0 };
export const FOAM = { thin: [18, 40], thick: [50, 80] };
export function steamMilk({ temp, air, late }, dt, deep) {
  const more = deep ? 0 : 4 * dt;
  return { temp: temp + 1.8 * dt, air: air + more, late: late + (temp > 40 ? more : 0) };
}
// What is wrong with the milk, or null: heat first, because nothing rescues burnt milk.
export function milkFault({ temp, air, late }, foam) {
  if (temp > 70) return 'burnt';
  if (temp > 65) return 'hot';
  if (temp < 55) return 'cool';
  if (late > 4) return 'bubbly';
  const [low, high] = FOAM[foam];
  return air < low ? 'flat' : air > high ? 'foamy' : null;
}
