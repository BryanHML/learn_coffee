// The lessons: watch, predict, do, taste, repeat. See LESSON_DESIGN.md before changing the order.
// Leaving a lesson resets the bar, so a promise the old lesson was waiting on simply never resolves.
import { Vector3 } from 'three';
import { drawCertificate, fontsFor, save } from './certificate.js';
import { CLOSE, DOSE, FOAM, HEAT, STYLES, TARGET, TASTE, RESTED, bestDial, fault, firstMove, judge, milkFault, retune, secondsAt, strength, suggestSteps, verdict } from './coffee.js';

const NAMES = { portafilter: 'Portafilter', grinder: 'Grinder', tamper: 'Tamper', lever: 'Brew lever', cup: 'Cup', knockBox: 'Knock box', needles: 'Needle tool', jug: 'Milk jug', steam: 'Steam knob', water: 'Hot water' };
const ROUTINE = ['portafilter', 'grinder', 'tamper', 'lever', 'cup', 'knockBox'];
// Where each name tag's string touches the equipment.
const ANCHOR = { portafilter: [0, -.03, .13], grinder: [0, .17, .06], tamper: [0, .086, 0], lever: [0, .012, .07], cup: [0, .06, .02], knockBox: [0, .095, .03], needles: [0, .081, 0], jug: [.02, .1, .02], steam: [0, .015, .04], water: [0, .015, .04] };

// `points` say what to do, `more` says why, and `clue` is what you get for touching the wrong thing.
const BEFORE = [
  { on: 'portafilter', act: 'takeOut', view: 'grinder', title: 'Take out the portafilter', points: ['Turn the handle left to unlock', 'Wipe the basket dry'], more: 'It stays in the machine between shots because cold metal would cool the coffee. A wet basket makes the water run unevenly.', clue: 'You need the handle that holds the coffee first.' },
  { on: 'grinder', act: 'grind', view: 'grinder', title: 'Grind 18 g', points: ['The same 18 g every time', 'Fresh, right before the shot'], more: 'If the amount changes, the speed and taste change too, and you can’t tell what caused it. Ground coffee also goes stale quickly.', clue: 'The basket is empty. What fills it?' },
  { on: 'tamper', act: 'tamp', view: 'tamp', title: 'Tamp once, level', points: ['Press straight down', 'Leave a flat, even bed'], more: 'Water takes the easiest path. On a tilted bed it rushes through the thin side and misses the rest.', clue: 'The coffee is loose. What presses it flat?' },
  { on: 'lever', act: 'flush', view: 'machine', title: 'Flush for 2 seconds', points: ['Run water with nothing attached', 'It rinses off old coffee'], more: 'Old grounds stick to the metal screen where the water comes out. Left there, they taste burnt.', clue: 'Rinse the machine before the portafilter goes back.' },
  { on: 'portafilter', act: 'lockIn', view: 'machine', title: 'Lock it in', points: ['Lift it into the machine', 'Turn right until snug'], more: 'Start the shot soon after. The hot metal begins heating the coffee straight away.', clue: 'The coffee is ready. Put it in the machine.' },
  { on: 'cup', act: 'cupUnder', view: 'pour', title: 'Cup and scale underneath', points: ['Cup on the scale', 'Set the scale to 0.0 g'], more: 'Setting it to zero hides the weight of the cup, so the number you see is only coffee.', clue: 'Something has to catch the coffee, and weigh it.' },
];
const START = { on: 'lever', title: 'Start the shot', points: ['Nothing pours for a few seconds', 'Then drops, then a steady stream'], more: 'The water has to soak the dry coffee before any can come through.', clue: 'Everything is in place. Turn on the water.' };
const CLEAN = { on: 'knockBox', act: 'clean', view: 'knock', title: 'Knock out and rinse', points: ['Knock out the used coffee', 'Rinse, then lock the handle back in'], more: 'Used coffee dries hard and turns bitter. Clean now and the next shot starts fresh.', clue: 'The basket still holds used coffee. Where does it go?' };
const STEPS = BEFORE.length + 3;

const LESSONS = [
  { name: 'Your first shot', about: 'Make an espresso, start to finish', run: lessonOne },
  { name: 'Sour, balanced, bitter', about: 'Tell shots apart, fix one', run: lessonTwo },
  { name: 'Dose, stir, tamp', about: 'Prepare the coffee evenly', run: lessonThree },
  { name: 'Dial it in', about: 'Find what is wrong and fix it', run: lessonFour },
  { name: 'Beans and roasts', about: 'Set up any new bag', run: lessonFive },
  { name: 'Ratio and heat', about: 'Ristretto, espresso, lungo', run: lessonSix },
  { name: 'Milk', about: 'Steam it thin or thick', run: lessonSeven },
  { name: 'Drinks', about: 'Build the café menu', run: lessonEight },
  { mark: '<span lang="ja">豚</span>', name: 'Free practice', about: 'Any beans, any drink', run: freePractice },
];

let bar, look, onLesson, panel, labels, waiting = null, readout = null, tags = ROUTINE;
let testing = false; // on a test from memory with nothing wrong and no hint shown so far. Only that passes a lesson
let warm = false; // has this visit already opened with an earlier skill?
const finished = () => {
  try { return new Set(JSON.parse(localStorage.getItem('espresso.finished') ?? '[]')); } catch { return new Set(); } // damaged, or blocked by the browser
};
const seconds = (s) => `${Math.round(s)}&nbsp;s`;
const times = (n) => `${n} ${n === 1 ? 'time' : 'times'}`;
const between = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

// Shows a card: a title, short points, and a fold-out reason. `step` sews the progress line.
// With choices, resolves to the number of the one clicked. The first is the main one unless it is a quiz.
function card({ where = '', step = 0, of = STEPS, stamp = '', title, points = [], text = '', extra = '', more = '', ask = 'Why?', choices = [], quiz = false }) {
  const hadFocus = panel.contains(document.activeElement);
  document.getElementById('where').textContent = where;
  const sewn = document.getElementById('stitches');
  sewn.hidden = !step;
  sewn.setAttribute('aria-label', `Step ${step} of ${of}`);
  sewn.innerHTML = Array.from({ length: of }, (_, i) => `<i class="${i + 1 < step ? 'sewn' : i + 1 === step ? 'now' : ''}"></i>`).join('');
  panel.innerHTML = `${stamp}<h2 tabindex="-1">${title}</h2><div class="say" role="status">${text && `<p>${text}</p>`}${points.length ? `<ul>${points.map((p) => `<li>${p}</li>`).join('')}</ul>` : ''}</div>${extra}${more && `<details ontoggle="if (this.open) this.closest('.cloth').scrollTop = 1e4"><summary>${ask}</summary><p>${more}</p></details>`}<p id="note" role="status"></p><div class="choices"></div>`;
  readout = panel.querySelector('#readout');
  if (hadFocus) panel.querySelector('h2').focus();
  const flaps = document.querySelector('.flaps'); // the cloth moves when the card changes
  flaps.classList.remove('sway'); void flaps.offsetWidth; flaps.classList.add('sway');
  return new Promise((done) => {
    choices.forEach((label, i) => {
      const b = document.createElement('button');
      b.innerHTML = label;
      b.className = !quiz && i === 0 ? 'main' : '';
      b.onclick = () => done(i);
      panel.lastChild.append(b);
    });
  });
}
const PASSED = '<span class="stamp" role="img" aria-label="Passed"><span lang="ja">合格</span><small>pass</small></span>';
const DONE = '<span class="stamp" role="img" aria-label="Done"><span lang="ja">済</span><small>done</small></span>';

// The stamp for one task. A wrong result ends the test, because what to change is shown next.
const grade = (ok) => { testing &&= ok; return ok ? DONE : ''; };

// Three grinds side by side: smaller grains leave smaller gaps, so water takes longer.
const FLOW = `<div class="flow">${[['Coarse', 13, 1, '18 s', 'sour'], ['Just right', 9, 2, '28 s', 'balanced'], ['Fine', 5.5, 4.5, '43 s', 'bitter']].map(([name, r, t, time, taste]) => {
  const grains = [];
  for (let row = 0, y = r + 2; y < 108; row++, y += r * 1.95) for (let x = row % 2 ? 0 : r; x <= 100 + r; x += r * 2.25) grains.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}"/>`);
  return `<div><svg viewBox="0 0 100 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${grains.join('')}<path style="--t:${t}s" d="M50 0 q${r} 14 0 28 t0 28 t0 28 t0 46"/></svg><b>${time}</b>${name}<br>${taste}</div>`;
}).join('')}</div>`;
// The live numbers. Each kind of readout knows how to write itself.
const live = (kind, of = '') => `<div id="readout" data-kind="${kind}" data-of="${of}"></div>`;
const SHOW = {
  shot: (of) => `<span><b>${bar.grams.toFixed(1)}</b> of ${of} g</span><span><b>${Math.round(bar.time)}</b> s</span>`,
  dose: (of) => `<span><b>${bar.dose.toFixed(1)}</b> of ${of} g</span>`,
  milk: () => `<span><b>${Math.round(bar.milk.temp)}</b> °C</span><span><b>+${Math.round(bar.milk.air)}</b> %</span>`,
  pour: (of) => `<span><b>${Math.round(bar.poured)}</b> ${of ? `of ${of} ` : ''}ml</span>`,
};
const READOUT = live('shot', TARGET);

// Waits for the right piece of equipment. Two misses bring the hint back.
function pick(step, hint) {
  return new Promise((done) => { waiting = { step, hint, misses: 0, done }; });
}
function press(name) {
  const { running } = bar;
  if (!waiting || !tags.includes(name) || (running && (name !== running.on || running.seconds < 1))) return; // a double click must not start and stop it
  const { step, done } = waiting;
  if (name === step.on) { const { misses } = waiting; waiting = null; done(misses); return; }
  waiting.misses++;
  if (!waiting.hint) testing = false; // the clue is a hint
  const reveal = waiting.misses >= 2;
  if (reveal) waiting.hint = true;
  panel.querySelector('#note').textContent = reveal ? `${step.title}: use the red tag.` : `Not yet. ${step.clue}`;
}

// You start the shot and stop it. Resolves with { grams, seconds, misses }.
// Without `tell`, it does not say what weight to stop at. A shot without hints doesn't, unless asked to.
async function shotByHand({ where, step = 0, hint, grind, best, prep, target = TARGET, tell = hint }) {
  tags = ROUTINE;
  look('pour');
  card({ where, step, title: hint ? START.title : 'What comes next?', ...(hint && { points: tell ? START.points : ['You decide when to stop'], more: START.more }) });
  const misses = await pick(START, hint);
  const shot = bar.startShot(grind, best, undefined, prep);
  card({ where, step: step && step + 1, title: tell ? `Stop at ${target} g` : 'Stop at the right weight', points: ['Watch the weight', 'Press the brew lever'], extra: live('shot', tell ? target : '?') });
  pick(START, true).then(() => bar.stopShot());
  const result = await shot;
  waiting = null;
  await bar.wait(700);
  look('cup');
  await bar.serve();
  return { ...result, misses };
}

const pulled = (r) => `${r.grams.toFixed(1)}&nbsp;g in ${seconds(r.seconds)}`;
const goodStop = (r, target = TARGET) => Math.abs(r.grams - target) <= CLOSE;
const offWeight = (r) => goodStop(r) ? [] : [`Not right yet. Anywhere from <b>${TARGET - CLOSE} to ${TARGET + CLOSE} g</b> is fine`];
const rows = (list) => `<dl>${list.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
// The first cell of each row is its heading.
const table = (heads, list, look = '') => `<table class="${look}"><thead><tr>${heads.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${list.map(([first, ...rest]) => `<tr><th scope="row">${first}</th>${rest.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const tasteTable = (t) => rows([['Taste', t.cup], ['Why', t.reason], ['Next', t.change]]);
const stepHint = (n) => `Try about <b>${Math.abs(n)} step${Math.abs(n) === 1 ? '' : 's'} ${n < 0 ? 'finer' : 'coarser'}</b>`;
function weightTaste(r, target = TARGET) {
  if (goodStop(r, target)) return { cup: 'Sweet and rounded, with a taste that stays.', reason: `You stopped within ${CLOSE} g of the target.`, change: 'Nothing. Do that again.' };
  return r.grams < target
    ? { cup: 'Small and intense, a little sharp.', reason: 'The shot stopped early, before the sweeter part came through.', change: `Wait until the scale reads ${target} g.` }
    : { cup: 'Thin and watery, a little bitter.', reason: 'The water kept running after the good part was over.', change: `Stop sooner, at ${target} g.` };
}

// The whole routine by hand. Outside a test, a shot at the wrong weight is made again. Resolves with { grams, seconds, misses }.
async function routine({ where, hints, grind = 15, best = 15 }) {
  const test = testing;
  let misses = 0;
  const ask = async (step, n) => {
    look('work');
    card({ where, step: n, title: hints ? step.title : 'What comes next?', ...(hints && { points: step.points, more: step.more }) });
    misses += await pick(step, hints);
    await bar[step.act]();
  };
  for (const [i, step] of BEFORE.entries()) await ask(step, i + 1);
  const r = await shotByHand({ where, step: BEFORE.length + 1, hint: hints, grind, best });
  const again = !goodStop(r) && !test;
  await card({ where, stamp: grade(goodStop(r)), title: pulled(r), points: offWeight(r), extra: tasteTable(weightTaste(r)), choices: [again ? 'Clean up and make it again' : 'Clean up'] });
  await ask(CLEAN, STEPS);
  if (again) return routine({ where, hints, grind, best });
  return { ...r, misses: misses + r.misses };
}

const certified = () => {
  try { return JSON.parse(localStorage.getItem('espresso.certificate')); } catch { return null; } // damaged, or blocked by the browser
};
const allDone = (done = finished()) => LESSONS.every((l, i) => l.mark || done.has(i + 1));
// Ends a test. `slips` say what went wrong. Resolves with true to go again.
async function finish(n, { title, slips = [], points, more }, again) {
  const passed = testing;
  testing = false;
  warm = true;
  look('work');
  if (!passed) {
    if (!await card({ where: `Lesson ${n}: test from memory`, title: 'Not a pass this time', points: [...(slips.length ? slips : ['You got a hint along the way']), 'To pass, get it all right with no hints'], choices: [again, 'Back to lessons'] })) return true;
    home();
    return false;
  }
  try { localStorage.setItem('espresso.finished', JSON.stringify([...finished().add(n)])); } catch {} // blocked: the lesson still ends, just without its stamp
  if (await card({ where: `Lesson ${n}: try it in real life`, stamp: PASSED, title, points, more, ask: 'One tip for a real machine', choices: ['Finish lesson', again] })) return true;
  if (allDone() && !certified()) certificate(); else home();
  return false;
}

async function lessonOne() {
  const L = 'Lesson 1';
  look('work');
  bar.setGrind(15);
  const start = await card({ where: L, title: 'Your first shot', points: ['Watch one being made, about a minute', 'Make it yourself, with hints', 'Make it again from memory'], choices: ['Watch first', 'Make it with hints', 'Make it from memory'] });
  if (start) return practise(start === 2);

  for (const [i, s] of BEFORE.entries()) {
    look(s.view);
    card({ where: `${L}: watch`, step: i + 1, title: s.title, points: s.points });
    await Promise.all([bar[s.act](), bar.wait(3400)]);
  }
  look('pour');
  card({ where: `${L}: watch`, step: BEFORE.length + 1, title: START.title, points: [...START.points, `Stop at ${TARGET} g: double the 18 g of dry coffee`], extra: READOUT });
  await bar.startShot(15, 15, TARGET);
  await bar.serve();
  look(CLEAN.view);
  card({ where: `${L}: watch`, step: STEPS, title: CLEAN.title, points: CLEAN.points });
  await bar.clean();

  look('work');
  const answer = await card({
    where: `${L}: quick question`, title: 'What tells you when to stop?', quiz: true,
    choices: [`The scale reads ${TARGET} g`, 'The timer reads 30 seconds', 'The coffee turns pale'],
  });
  await card({
    where: `${L}: quick question`, title: answer ? 'Not quite. Go by weight' : 'Yes, go by weight',
    points: [
      ...(answer === 2 ? ['It does turn pale, but that is hard to judge by eye'] : []),
      `Weight tells you <b>when to stop</b>: ${TARGET} g`,
      'Time tells you <b>if the grind was right</b>',
    ],
    choices: ['Why does time show that?'],
  });
  await card({
    where: `${L}: quick question`, title: 'Time shows how fast the water got through',
    extra: FLOW,
    points: ['Coarse grounds leave big gaps, so water rushes through', 'Fine grounds pack tight, so water crawls', `So: stop at ${TARGET} g, then check the time`],
    ask: 'Why does it point to the grind?',
    more: `The dose, the tamp and the ${TARGET} g stay the same, so the grind is the main thing left that can change the time. Around 25 to 30 seconds is a good sign. Your taste has the final say. You will practise this in lesson 2.`,
    choices: ['Make it myself'],
  });
  return practise();

  async function practise(fromMemory = false) {
    if (!fromMemory) await routine({ where: `${L}: with hints`, hints: true });
    let points = fromMemory ? null : ['Same steps, no hints', 'This shot runs at a new speed, so trust the scale'];
    for (;;) {
      look('work');
      if (points) await card({ where: L, title: 'Now from memory', points, choices: ['Start'] });
      testing = true;
      const r = await routine({ where: `${L}: test from memory`, hints: false, grind: [17, 13, 16, 14][between(0, 3)] });
      const again = await finish(1, {
        title: 'You know the routine',
        slips: [
          ...(r.misses ? [`Wrong equipment picked ${times(r.misses)}`] : []),
          ...(goodStop(r) ? [] : [`Stopped at ${r.grams.toFixed(1)} g instead of ${TARGET} g`]),
        ],
        points: ['In a café, watch a shot being made', 'Do they weigh it? When do they stop?'],
        more: 'Stop 1 or 2 g early, because the last drops still fall after you stop.',
      }, 'Make another');
      if (!again) return;
      points = ['Another shot, at a new speed', 'Stop by weight'];
    }
  }
}

// A new visit opens with an earlier skill.
async function warmUp(L) {
  if (warm || !finished().has(1)) return;
  warm = true;
  look('work');
  if (!await card({ where: `${L}: warm-up`, title: 'One shot from memory', points: ['Make one espresso, no hints'], more: 'Coming back to a skill after a break helps it stick.', choices: ['Start', 'Skip'] }))
    await routine({ where: `${L}: warm-up`, hints: false });
}

async function lessonTwo() {
  const L = 'Lesson 2';
  await warmUp(L);
  look('work');
  const start = await card({
    where: L, title: 'Sour, balanced, bitter',
    extra: FLOW,
    points: ['Too fast: water takes too little. <b>Sour</b>', 'Too slow: water takes too much. <b>Bitter</b>', 'The grind sets the speed'],
    more: 'Water pulls flavour out of coffee in order: sharp flavours first, then sweet, then bitter. Time with the water decides how far it gets.',
    choices: ['Compare three shots', 'Fix a shot with hints', 'Fix a shot from memory'],
  });
  const fromMemory = start === 2;
  if (!start) await compare(L);

  if (!fromMemory) await card({
    where: `${L}: example`, title: 'How to fix a shot',
    points: ['It took 18 s and tasted sour', 'That is about 10 s too fast', 'One step on the dial is about 2 s', 'So grind <b>5 steps finer</b>'],
    more: 'Change only the grind. If you change two things at once, you can’t tell which one helped.', choices: ['Fix one myself'],
  });
  let round = fromMemory ? 1 : 0, best = 15; // round 1 is the one with hints
  for (;;) {
    round++;
    best = (best - 12 + between(2, 6)) % 8 + 12; // a different bag each time, so the answer moves
    testing = round > 1;
    const sour = round === 1 || ((round > 2 || fromMemory) && Math.random() < .5);
    await fix({ where: `${L}: ${round === 1 ? 'with hints' : 'test from memory'}`, best, grind: best + (sour ? 1 : -1) * between(4, 7), hint: round === 1 });
    if (round === 1) { await card({ where: L, title: 'Fixed', points: ['Next: a new bag, a new problem', 'No hints this time'], choices: ['Next shot'] }); continue; }
    if (!await finish(2, {
      title: 'You can fix a shot by taste',
      points: ['Order an espresso and sip it plain', 'Sour, balanced or bitter?', 'Would you grind finer or coarser?'],
      more: 'Run a little coffee through after each change to clear out the old grind.',
    }, 'Fix another')) return;
  }
}

async function tidy(where, keepDrink = false) {
  look('work');
  card({ where, title: 'Cleaning up' });
  bar.rate = 3; await bar.clean(); bar.rate = 1;
  bar.emptyCup();
  if (!keepDrink) bar.clearDrink();
}

async function compare(L) {
  const shots = [21, 15, 9].map((grind) => ({ grind, kind: verdict(TARGET, grind), time: secondsAt(TARGET, grind) })).sort(() => Math.random() - .5);
  const kinds = ['sour', 'balanced', 'bitter'];
  let right = 0;
  for (const [i, s] of shots.entries()) {
    const where = `${L}: shot ${i + 1} of 3`;
    look('pour');
    bar.setGrind(s.grind);
    card({ where, title: 'Watch how it pours', points: ['Same beans, same 18 g', 'Only the grind changed', 'Playing at 3 times real speed'], extra: READOUT });
    bar.rate = 4; await bar.prepare();
    bar.rate = 3; await bar.startShot(s.grind, 15, TARGET);
    bar.rate = 1; look('cup'); await bar.serve();
    const guess = await card({ where, title: `${TARGET} g in ${seconds(s.time)}`, text: 'What do you expect it to taste like?', quiz: true, choices: ['Sour', 'Balanced', 'Bitter'] });
    const ok = kinds[guess] === s.kind;
    right += ok;
    await card({ where, title: `${ok ? 'Yes' : 'Not this one'}: ${s.kind}`, extra: tasteTable(TASTE[s.kind]), choices: [i < 2 ? 'Next shot' : 'See them together'] });
    await tidy(where);
  }
  const byTime = shots.toSorted((a, b) => a.time - b.time).map((s) => [seconds(s.time), s.kind, TASTE[s.kind].cup]);
  await card({ where: L, title: `You called ${right} of 3`, text: 'Same coffee, same weight, three drinks.', extra: table(['Time', 'Result', 'Taste'], byTime), choices: ['Learn the fix'] });
}

async function prepareForYou(where, dose) {
  look('pour');
  card({ where, title: 'Preparing the shot', text: 'Grinding, tamping and locking in for you.' });
  bar.rate = 4; await bar.prepare(dose); bar.rate = 1;
}

async function fix({ where, best, grind, hint }) {
  let kind = verdict(TARGET, grind, best), fails = 0;
  look('grinder');
  bar.setGrind(grind, 500);
  const time = secondsAt(TARGET, grind, best), finer = kind === 'sour';
  const guess = await card({ where, title: `New bag: ${TARGET} g in ${seconds(time)}`, text: TASTE[kind].cup, extra: '<p><b>What would you change?</b></p>', quiz: true, choices: ['Grind finer', 'Grind coarser'] });
  if ((guess === 0) !== finer) testing = false;
  let title = (guess === 0) === finer ? 'Right. Set the grind' : 'The other way. Set the grind', points = [TASTE[kind].reason, TASTE[kind].change];
  for (;;) {
    const steps = suggestSteps(secondsAt(TARGET, grind, best));
    const help = (hint || fails >= 2) && steps ? [stepHint(steps)] : [];
    look('grinder');
    grind = await setDial({ where, title, points: [...points, ...help], grind });
    await prepareForYou(where);
    const r = await shotByHand({ where, hint, tell: true, grind, best });
    kind = judge(r.grams, TARGET, grind, best);
    const weighed = goodStop(r), fixed = weighed && kind === 'balanced';
    await card({
      where, stamp: grade(fixed), title: `${pulled(r)}${weighed ? `, ${TASTE[kind].name}` : ''}`,
      points: weighed ? [] : ['The weight is off, so you can’t judge the grind yet', `Keep this grind and stop within ${CLOSE} g of ${TARGET} g`],
      extra: weighed ? tasteTable(TASTE[kind]) : '', choices: [fixed ? 'Clean up' : 'Try again'],
    });
    await tidy(where);
    if (fixed) return;
    title = 'Set the grind';
    if (weighed) { fails++; points = [`Last shot: ${pulled(r)}, ${TASTE[kind].name}`, TASTE[kind].change]; }
    else points = [`Last shot: ${pulled(r)}`, `Leave the dial alone and stop closer to ${TARGET} g`];
  }
}

const slider = (name, unit, value, min, max, low, high) => `<label class="dial"><span>${name} <output>${value}</output>${unit}</span><input type="range" min="${min}" max="${max}" step="1" value="${value}"><span class="ends"><span>${low}</span><span>${high}</span></span></label>`;
// Resolves with the settings chosen and `did`, the button pressed. The heat and dose sliders only show when given.
async function setDials({ grind, heat, dose, choices = ['Pull the shot'], ...rest }) {
  const done = card({
    ...rest, choices,
    extra: slider('Dial', '', grind, 1, 30, 'Finer, slower', 'Coarser, faster') + (heat ? slider('Heat', '°', heat, 88, 96, 'Cooler', 'Hotter') : '')
      + (dose ? slider('Dose', '&nbsp;g', dose, 15, 21, 'Less coffee', 'More coffee') : ''),
  });
  const inputs = [...panel.querySelectorAll('input')], apply = [(v) => bar.setGrind(v), (v) => bar.setHeat(v), () => {}];
  inputs.forEach((input, i) => { input.oninput = () => { panel.querySelectorAll('output')[i].textContent = input.value; apply[i](+input.value); }; });
  const did = await done;
  return { grind: +inputs[0].value, heat: +inputs[1]?.value, dose: +inputs[2]?.value, did };
}
const setDial = async (options) => (await setDials(options)).grind;

// Lesson 3. How the coffee sits in the basket, and what you do about it.
const PREP = [
  { on: 'grinder', title: 'Grind 18 g', points: ['Press to start, press again to stop', 'Aim for 18.0 g'], more: 'More coffee is harder for water to get through, so a different dose changes the time. Keep it the same and time tells you only about the grind.', clue: 'The basket is empty. What fills it?' },
  { on: 'needles', title: 'Stir out the lumps', points: ['Look at the coffee: is it lumpy?', 'Stir until it looks even'], more: 'Lumps leave gaps between them. Water finds the gaps and skips the rest of the coffee. Thin needles break lumps up without packing the coffee down.', clue: 'Look at the coffee. It is still lumpy.' },
  { on: 'tamper', title: 'Hold the tamper over it', points: ['Rest it on the coffee', 'Get it level before you press'], more: 'Level matters more than strength. Once the coffee is fully pressed, pushing harder changes very little.', clue: 'The coffee is even. What presses it flat?' },
];
const level = (degrees) => Math.abs(degrees) <= 2;
const doseOk = (g) => Math.abs(g - DOSE) <= .25;

// The coffee bed cut in half, and the way water takes through it.
const BED = (() => {
  const bed = (name, note, shape, paths) => `<div><svg viewBox="0 0 100 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${shape}${paths.map(([d, t, w]) => `<path style="--t:${t}s;stroke-width:${w}" d="${d}"/>`).join('')}</svg><b>${name}</b>${note}</div>`;
  const grains = (keep, top = () => 30) => {
    const dots = [];
    for (let row = 0, y = 30; y < 108; row++, y += 10) for (let x = row % 2 ? 0 : 6; x <= 106; x += 12) if (keep(x, y) && y > top(x)) dots.push(`<circle cx="${x}" cy="${y}" r="5.6"/>`);
    return dots.join('');
  };
  const straight = (x, t, w = 4) => [`M${x} 0 V130`, t, w];
  return `<div class="flow">${[
    bed('Even', 'Water reaches it all', grains(() => true), [straight(24, 2), straight(50, 2), straight(76, 2)]),
    bed('Lumpy', 'Water runs down the gap', grains((x, y) => Math.abs(x - 58 + (y - 70) * .15) > 11), [straight(22, 6, 2), ['M58 0 q8 40 0 70 t0 60', .8, 9]]),
    bed('Tilted', 'Water takes the thin side', grains(() => true, (x) => 24 + x * .5), [straight(20, 6, 2), straight(88, .8, 9)]),
  ].join('')}</div>`;
})();

// You weigh, stir and tamp; the rest up to the shot is done for you. Without `aim`, it does not say what dose to stop at. Resolves with { dose, lumps, tilt, misses, uneven }.
async function prepareByHand({ where, hints, aim }) {
  tags = ['grinder', 'needles', 'tamper'];
  let misses = 0;
  const ask = async (n) => {
    const step = PREP[n];
    card({ where, step: n + 1, of: PREP.length, title: hints ? step.title : 'What comes next?', ...(hints && { points: step.points, more: step.more }) });
    misses += await pick(step, hints);
  };
  look('grinder');
  card({ where, title: 'Taking out the portafilter' });
  bar.rate = 2; await bar.takeOut(); bar.rate = 1;

  let lumps = between(6, 9);
  bar.setClumps(lumps);
  await ask(0);
  bar.startGrind();
  card({ where, step: 1, of: 3, title: aim ? `Stop at ${aim} g` : 'Stop at the right dose', points: ['Press the grinder again'], extra: live('dose', aim ?? '?') });
  await pick(PREP[0], true);
  bar.stopGrind();
  for (;;) {
    const off = bar.dose - DOSE;
    const did = await card({
      where, step: 1, of: 3, title: `${bar.dose.toFixed(1)}&nbsp;g in the basket`, quiz: true,
      text: hints ? (doseOk(bar.dose) ? 'Close enough. Use it.' : `That is ${Math.abs(off).toFixed(1)} g too ${off > 0 ? 'much' : 'little'}.`) : '',
      choices: ['Use this dose', 'Add a little', 'Take a little out'],
    });
    if (!did) break;
    await bar.addCoffee(did === 1 ? .3 : -.3);
  }
  const dose = bar.dose;

  look('basket');
  await bar.toMat();
  await ask(1);
  for (let again = true, note = ''; again;) {
    card({ where, step: 2, of: 3, title: 'Stirring' });
    lumps = Math.max(0, lumps - between(3, 4));
    await bar.stir(lumps);
    do {
      again = await card({ where, step: 2, of: 3, title: 'Is it even?', text: note, quiz: true, choices: ['It is even', 'Stir again'] }) === 1;
      note = 'Look again: there are still lumps.';
    } while (hints && !again && lumps);
    note = '';
  }

  await ask(2);
  look('level');
  // The slider does not start in the middle, so its position gives nothing away.
  const lean = between(4, 7) * (Math.random() < .5 ? -1 : 1);
  let tilt = lean + between(-1, 1);
  card({ where, step: 3, of: 3, title: 'Getting ready to tamp' });
  await bar.holdTamper(-tilt);
  for (let note = ''; ;) {
    const done = card({
      where, step: 3, of: 3, title: 'Level it, then press', points: ['Compare it with the rim of the basket'], text: note,
      extra: `<label class="dial"><span>${hints ? '<output></output>' : 'Lean'}</span><input type="range" aria-label="Tamper lean" min="-12" max="12" step=".5" value="${tilt - lean}"><span class="ends"><span>Lean left</span><span>Lean right</span></span></label>`,
      choices: ['Press down'],
    });
    const input = panel.querySelector('input'), out = panel.querySelector('output');
    input.oninput = () => {
      tilt = +input.value + lean;
      bar.tiltTamper(-tilt); // three.js turns the other way
      if (out) out.textContent = level(tilt) ? 'Level' : `Leans ${tilt < 0 ? 'left' : 'right'}`;
    };
    input.oninput();
    await done;
    if (!hints || level(tilt)) break;
    note = 'Not level yet.';
  }
  await bar.pressTamper();
  card({ where, title: 'Rinse, lock in, cup under', text: 'You know these steps, so they are done for you.' });
  look('machine');
  bar.rate = 3; await bar.flush(); await bar.lockIn(); await bar.cupUnder(); bar.rate = 1;
  const uneven = Math.min(.35, (lumps > 2 ? .06 * lumps : 0) + (level(tilt) ? 0 : .04 * Math.abs(tilt)));
  return { dose, lumps, tilt, misses, uneven };
}

async function lessonThree() {
  const L = 'Lesson 3';
  await warmUp(L);
  bar.setGrind(15);
  look('work');
  const start = await card({
    where: L, title: 'Dose, stir, tamp',
    points: ['Watch a careless shot and a careful one', 'Prepare the coffee yourself, with hints', 'Do it again from memory'],
    choices: ['Watch first', 'Prepare it with hints', 'Prepare it from memory'],
  });
  if (!start) await careless(L);

  let hints = start !== 2;
  if (start === 1) await card({ where: L, title: 'What goes wrong in the basket', extra: BED, points: ['Lumps and tilt leave easy paths for water', 'It tastes <b>sour and bitter</b> at once'], choices: ['Prepare it'] });
  for (;;) {
    testing = !hints;
    const where = `${L}: ${hints ? 'with hints' : 'test from memory'}`;
    const { dose, lumps, tilt, misses, uneven } = await prepareByHand({ where, hints, ...(hints && { aim: DOSE }) });
    const r = await shotByHand({ where, hint: hints, grind: 15, best: 15, prep: { dose, uneven } });
    const even = !uneven, passed = even && doseOk(dose) && goodStop(r);
    await card({
      where, stamp: grade(passed), title: pulled(r), points: offWeight(r),
      extra: rows([
        ['Dose', `${dose.toFixed(1)} g${doseOk(dose) ? '' : `. Aim for ${DOSE}, or the time will mislead you`}`],
        ['Lumps', lumps > 2 ? 'Too many left. Water ran between them' : lumps ? 'Nearly all gone' : 'All stirred out'],
        ['Tamp', level(tilt) ? 'Level' : `Leaned ${tilt < 0 ? 'left' : 'right'}. Water took the thin side`],
        ['Taste', even ? weightTaste(r).cup : TASTE.channel.cup],
      ]),
      choices: [hints && !passed ? 'Clean up and prepare it again' : 'Clean up'],
    });
    await tidy(where);
    if (hints && !passed) continue;
    if (hints) {
      hints = false;
      await card({ where: L, title: 'Now from memory', points: ['Same three jobs, no hints', 'Trust your eyes: nobody tells you when it is even or level'], choices: ['Start'] });
      continue;
    }
    if (!await finish(3, {
      title: 'You can prepare a good basket',
      slips: [
        ...(misses + r.misses ? [`Wrong equipment picked ${times(misses + r.misses)}`] : []),
        ...(doseOk(dose) ? [] : [`Dosed ${dose.toFixed(1)} g instead of ${DOSE} g`]),
        ...(even ? [] : ['The coffee was not even and level']),
        ...(goodStop(r) ? [] : [`Stopped at ${r.grams.toFixed(1)} g instead of ${TARGET} g`]),
      ],
      points: ['In a café, watch the ten seconds before the shot', 'Do they stir, tap or level the coffee?'],
      more: 'Look at the used coffee before you knock it out. Big holes mean water found a gap. A tiny hole is normal.',
    }, 'Prepare another')) return;
  }
}

// Two shots at the same grind: one thrown together, one prepared with care.
async function careless(L) {
  const where = `${L}: watch`;
  look('grinder');
  card({ where, title: 'A careless shot', points: ['18 g, same grind as always'] });
  bar.setClumps(9);
  bar.rate = 2; await bar.takeOut(); await bar.grind();
  look('basket'); await bar.toMat(); bar.rate = 1;
  card({ where, title: 'A careless shot', points: ['Lumps left in', 'The tamper leans to one side'] });
  await bar.wait(1500);
  look('level');
  await bar.holdTamper(-9); await bar.wait(1200); await bar.pressTamper();
  const bad = { uneven: .3 };
  look('spout');
  bar.rate = 3; await bar.lockIn(); await bar.cupUnder();
  card({ where, title: 'Watch how it pours', points: ['Look at the two sides', 'Playing at 3 times real speed'], extra: READOUT });
  await bar.startShot(15, 15, TARGET, bad);
  bar.rate = 1; look('cup'); await bar.serve();
  const guess = await card({
    where, title: `${TARGET} g in ${seconds(secondsAt(TARGET, 15, 15, bad))}`, text: 'It ran fast, and tastes sour and bitter at once. Would you grind finer?', quiz: true,
    choices: ['Yes, it ran too fast', 'No, something else is wrong'],
  });
  await card({
    where, title: guess ? 'Right. Leave the grind alone' : 'Not this time', extra: BED,
    points: ['The grind was fine. The coffee was uneven', 'Water rushed through one spot: <b>bitter</b> there', 'It skipped the rest: <b>sour</b> there'],
    more: 'Baristas call this channeling. Fast usually means coarse, but only when the coffee is even. So fix the preparation first, then judge the time. One side pouring faster is a clue, not proof: a machine that isn’t level does it too.',
    choices: ['See it done with care'],
  });
  await tidy(where);

  look('basket');
  card({ where, title: 'A careful shot', points: ['Same 18 g, same grind', 'Lumps stirred out'] });
  bar.setClumps(8);
  bar.rate = 3; await bar.takeOut(); await bar.grind(); await bar.toMat(); bar.rate = 1;
  await bar.stir(3); await bar.stir(0);
  look('level');
  card({ where, title: 'A careful shot', points: ['The tamper sits level', 'One firm press. Harder adds nothing'] });
  await bar.holdTamper(0); await bar.wait(900); await bar.pressTamper();
  look('spout');
  bar.rate = 3; await bar.lockIn(); await bar.cupUnder();
  card({ where, title: 'Watch how it pours', points: ['Both sides the same', 'Playing at 3 times real speed'], extra: READOUT });
  await bar.startShot(15, 15, TARGET);
  bar.rate = 1; look('cup'); await bar.serve();
  await card({
    where, title: `${TARGET} g in ${seconds(secondsAt(TARGET, 15))}, balanced`,
    points: ['Same grind, about 8 seconds slower', 'Only the preparation changed', 'Dose matters too: 1 g more is about 4 s slower'],
    more: 'The exact seconds per gram differ between machines. What matters is that a changing dose hides what the grind is doing, so weigh it every time.',
    choices: ['Prepare it myself'],
  });
  await tidy(where);
}

// Lesson 4. Shots with something wrong. `state` is { grind, best, grams, prep: { dose, uneven } }.
const FIXES = { prep: 'Prepare it more evenly', dose: 'Correct the dose', weight: `Stop at ${TARGET} g`, grind: 'Change the grind' };
const WHY_FIRST = {
  prep: 'One side gushed. Until the pour is even, the time and taste can’t be trusted.',
  dose: `The dose was not ${DOSE} g, and that changes the time too. Fix it before you judge the grind.`,
  weight: `The cup does not hold ${TARGET} g. Compare times only at the same weight.`,
  grind: 'Pour, dose and weight are all right. Only the time and taste are off.',
};
const oneOf = (list) => list[between(0, list.length - 1)];

function makeShot(faults) {
  const best = between(12, 19), s = { best, grind: best, grams: TARGET, prep: { dose: DOSE, uneven: 0 } };
  if (faults.includes('prep')) s.prep.uneven = between(18, 32) / 100;
  if (faults.includes('dose')) s.prep.dose += oneOf([-2.4, -1.8, 1.8, 2.4]);
  if (faults.includes('weight')) s.grams = oneOf([27, 29, 44, 47]);
  if (faults.includes('grind')) s.grind += oneOf([-1, 1]) * between(4, 7);
  return s;
}
const timeOf = (s) => secondsAt(s.grams, s.grind, s.best, s.prep);
function tasteOf(s) {
  const f = fault(s);
  if (f === 'prep') return TASTE.channel;
  if (f === 'dose') return { cup: s.prep.dose < DOSE ? 'Thin and weak, a little sharp.' : 'Very strong and heavy.' };
  if (f === 'weight') return weightTaste(s, s.target);
  const kind = judge(s.grams, s.target ?? TARGET, s.grind, s.best, s.warmer);
  return TASTE[f && kind === 'balanced' ? 'nearly' : kind];
}
// With `aims`, each reading shows what it should be.
const slip = (s, aims) => rows([
  ['Pour', s.prep.uneven ? 'One side gushes and turns pale early' : 'Even on both sides'],
  ['Dose', `${s.prep.dose.toFixed(1)} g${aims ? `<small>aim for ${DOSE} g</small>` : ''}`],
  ['Cup', `${s.grams.toFixed(1)} g${aims ? `<small>aim for ${TARGET} g</small>` : ''}`],
  ['Time', `${seconds(timeOf(s))}${aims ? '<small>about 28 s, if the rest is right</small>' : ''}`],
  ['Taste', tasteOf(s).cup],
]);

// Makes and pours a shot by itself at speed, then clears up.
async function autoShot({ where, title, points = [], s, target = TARGET }) {
  look('spout');
  card({ where, title, points: [...points, 'Watch the pour, at 4 times real speed'], extra: live('shot', target) });
  bar.setGrind(s.grind);
  bar.setClumps(s.prep.uneven ? 9 : 0);
  bar.rate = 5; await bar.prepare(s.prep.dose);
  bar.rate = 4; await bar.startShot(s.grind, s.best, s.grams, s.prep);
  bar.rate = 2; look('cup'); await bar.serve(); bar.rate = 1;
}

// Keep fixing one thing at a time until the shot is right. Resolves with the number of wrong picks.
async function rescue({ where, s, hints }) {
  const keys = Object.keys(FIXES);
  let wrong = 0, first = true;
  await autoShot({ where, title: 'A shot with a problem', s });
  for (let f; (f = fault(s)); first = false) {
    let note = '', tries = 0;
    for (;;) {
      const picked = keys[await card({
        where, title: first ? 'Fix what first?' : 'Better. What now?', quiz: true,
        text: note || (hints ? 'Read down. Fix the first problem.' : ''), extra: slip(s, hints), choices: Object.values(FIXES),
      })];
      if (picked === f) break;
      wrong++; tries++; testing = false;
      note = `<b>Not first.</b> ${tries > 1 ? WHY_FIRST[f] : `Read from the top. ${keys.indexOf(picked) > keys.indexOf(f) ? 'Something above that is wrong.' : 'That part is already right.'}`}`;
    }
    let said = WHY_FIRST[f];
    await tidy(where);
    if (f === 'prep') s.prep.uneven = 0;
    if (f === 'dose') s.prep.dose = DOSE;
    if (f === 'weight') s.grams = TARGET;
    if (f === 'grind') {
      const time = timeOf(s), steps = suggestSteps(time);
      look('grinder');
      s.grind = await setDial({ where, title: 'Set the grind', grind: s.grind, points: [`Last shot: ${TARGET} g in ${seconds(time)}, ${TASTE[verdict(s.grams, s.grind, s.best)].name}`, ...(hints && steps ? [stepHint(steps)] : [])] });
      said = '';
    }
    await autoShot({ where, title: f === 'grind' ? 'With the new grind' : FIXES[f], points: said ? [said] : [], s });
  }
  await card({ where, stamp: grade(true), title: `${TARGET} g in ${seconds(timeOf(s))}, balanced`, extra: slip(s), choices: ['Clean up'] });
  await tidy(where);
  return wrong;
}

async function lessonFour() {
  const L = 'Lesson 4';
  await warmUp(L);
  look('work');
  const start = await card({
    where: L, title: 'Dial it in',
    points: ['A shot is wrong, but not always because of the grind', 'Find the first problem and fix only that'],
    more: 'A wrong dose, an uneven basket or a late stop can all look like a grind problem. If you change the grind first, you end up with two problems.',
    choices: ['Watch one rescued', 'Rescue shots with hints', 'Rescue shots from memory'],
  });
  if (!start) await example(L);

  if (start !== 2) {
    const where = `${L}: with hints`;
    await rescue({ where: `${where}, 1 of 2`, s: makeShot([oneOf(['dose', 'weight'])]), hints: true });
    await rescue({ where: `${where}, 2 of 2`, s: makeShot(['prep', 'grind']), hints: true });
    await card({ where: L, title: 'Now from memory', points: ['Three shots, getting harder', 'Some have two problems'], choices: ['Start'] });
  }
  for (;;) {
    let wrong = 0;
    testing = true;
    const cases = [[oneOf(['dose', 'weight', 'grind', 'prep'])], [oneOf(['dose', 'weight']), 'grind'], ['prep', oneOf(['dose', 'weight', 'grind'])]];
    for (const [i, faults] of cases.entries()) wrong += await rescue({ where: `${L}: test from memory, ${i + 1} of 3`, s: makeShot(faults), hints: false });
    if (!await finish(4, {
      title: 'You can rescue a shot',
      slips: wrong ? [`Wrong first pick ${times(wrong)}`] : [],
      points: ['Right first pick every time', 'Next time a coffee tastes off, guess why', 'Sour, bitter, both, or just weak?'],
      more: 'Write down dose, weight, time and taste for every shot. After a few you can see what each change did.',
    }, 'Three more shots')) return;
  }
}

// One shot with two problems, fixed out loud.
async function example(L) {
  const where = `${L}: watch`, s = { best: 15, grind: 20, grams: TARGET, prep: { dose: DOSE, uneven: .25 } };
  await autoShot({ where, title: 'A shot with a problem', s });
  await card({ where, title: 'Read it from the top', extra: slip(s), points: ['The pour is uneven, so stop there', 'The time looks too fast, but don’t trust it yet'], choices: ['Prepare it evenly'] });
  await tidy(where);
  s.prep.uneven = 0;
  await autoShot({ where, title: 'Same grind, even coffee', s });
  await card({ where, title: 'Read it again', extra: slip(s), points: ['Pour, dose and weight are right', 'Still fast and sour, so <b>now</b> it is the grind'], choices: ['Grind 4 steps finer'] });
  await tidy(where);
  s.grind = 16;
  look('grinder'); await bar.setGrind(16, 700);
  await autoShot({ where, title: 'Four steps finer', s });
  await card({ where, title: 'Fixed, one thing at a time', extra: slip(s), points: ['Pour, dose, cup, then time and taste'], more: 'Each check only makes sense when the ones above it are right. That is why the order never changes.', choices: ['Rescue one myself'] });
  await tidy(where);
}

// Lesson 5. The dial is set for a rested medium roast (15) when a new bag arrives.
const ROASTS = ['light', 'medium', 'dark'];
const ROAST_TASTE = {
  light: 'Bright and fruity, like berries. Lively, but not sour.',
  medium: 'Sweet and rounded, like caramel and nuts.',
  dark: 'Bold, like dark chocolate, with a heavy feel. Not harsh.',
};
const ROAST_WHY = {
  light: 'Light beans usually let water through faster, so they need a finer grind.',
  medium: 'The dial is already set for a medium roast.',
  dark: 'Dark beans break into more dust, which usually slows the water. They need a coarser grind.',
};
const MOVES = { finer: 'Grind finer', keep: 'Leave the dial', coarser: 'Grind coarser', wait: 'Wait a few days' };
const cap = (word) => word[0].toUpperCase() + word.slice(1);
const ageWhy = (roast, days) => days < RESTED[roast] ? `${cap(roast)} beans need about ${RESTED[roast]} days to settle. At ${days}, trapped gas makes every shot different.`
  : bestDial(roast, days) !== bestDial(roast, 14) ? `At ${days} days it has lost its gas, so water runs faster. That needs a finer grind.` : 'The bag is rested and still fresh.';

async function lessonFive() {
  const L = 'Lesson 5';
  await warmUp(L);
  look('beans');
  const start = await card({
    where: L, title: 'Beans and roasts',
    points: ['Light, medium and dark need different grinds', 'So do fresh and old bags'],
    choices: ['Compare three roasts', 'Set up a bag with hints', 'Set up a bag from memory'],
  });
  if (!start) await roasts(L);

  if (start !== 2) {
    await card({
      where: L, title: 'Read the bag first',
      extra: table(['On the bag', 'What to do'], [['Light', 'Grind finer'], ['Dark', 'Grind coarser'], ['A few days old', 'Wait'], ['Over 3 weeks', 'Grind finer']]),
      more: 'Fresh beans hold gas that pushes back on the water, so shots are unpredictable. A dark roast settles in about 4 days, medium in 7 and light in 10. Look for a roast date: a best-before date can be many months later and tells you little.',
      choices: ['Try a bag'],
    });
    await newBag({ where: `${L}: with hints, 1 of 2`, roast: oneOf(['light', 'dark']), days: 12, hints: true });
    await newBag({ where: `${L}: with hints, 2 of 2`, roast: 'medium', days: 3, hints: true });
    await card({ where: L, title: 'Now from memory', points: ['Three bags, any roast, any age', 'Read the bag, then set the dial'], choices: ['Start'] });
  }
  for (;;) {
    let wrong = 0;
    testing = true;
    // One bag to wait for, one rested, one old, each a different roast. A rested medium would need no change.
    const rested = oneOf(['light', 'dark']), fresh = oneOf(ROASTS.filter((r) => r !== rested)), old = ROASTS.find((r) => r !== rested && r !== fresh);
    const bags = [[fresh, RESTED[fresh] - between(1, 3)], [rested, between(10, 14)], [old, between(26, 34)]].sort(() => Math.random() - .5);
    for (const [i, [r, days]] of bags.entries()) wrong += await newBag({ where: `${L}: test from memory, ${i + 1} of 3`, roast: r, days, hints: false });
    if (!await finish(5, {
      title: 'You can set up a new bag',
      slips: wrong ? [`Wrong first move ${times(wrong)}`] : [],
      points: ['Right first move every time', 'Find the roast date on a bag of coffee', 'Light, medium or dark? How old is it?'],
      more: 'Keep beans in a closed bag, somewhere cool and dark. They are usually best from 1 to 4 weeks after roasting.',
    }, 'Three more bags')) return;
  }
}

async function roasts(L) {
  const results = [];
  for (const [i, roast] of ['medium', 'light', 'dark'].entries()) {
    const where = `${L}: roast ${i + 1} of 3`, s = makeRoast(roast, 12, 15), time = timeOf(s);
    look('beans');
    bar.setBeans(roast);
    if (i) {
      const guess = await card({ where, title: `Now ${roast} beans`, text: 'Same dial, same 18 g. Will it run faster or slower than medium?', quiz: true, choices: ['Faster', 'Slower'] });
      await autoShot({ where, title: (guess === 0) === (roast === 'light') ? `Yes, ${guess ? 'slower' : 'faster'}` : `It is ${guess ? 'faster' : 'slower'}. Watch`, s });
    } else await autoShot({ where, title: 'Medium beans', points: ['The dial is set for these'], s });
    const kind = verdict(TARGET, s.grind, s.best);
    results.push([roast, time, kind]);
    await card({
      where, title: `${cap(roast)}: ${TARGET} g in ${seconds(time)}`,
      extra: rows([['Taste', kind === 'balanced' ? ROAST_TASTE[roast] : TASTE[kind].cup], ['Why', ROAST_WHY[roast]], ...(i ? [['Fixed', ROAST_TASTE[roast]]] : [])]),
      more: i ? 'Most tests we found agree on this, but some baristas report the opposite. Beans vary, so always check with a shot.' : '', choices: [i < 2 ? 'Next roast' : 'See them together'],
    });
    await tidy(where);
  }
  look('beans');
  bar.setBeans('medium');
  await card({
    where: L, title: 'One dial, three roasts',
    extra: table(['Roast', 'Time', 'Result'], results.sort((a, b) => a[1] - b[1]).map(([r, t, k]) => [cap(r), seconds(t), k])),
    points: ['Set the grind again for every new bag', '<b>Sour is a fault.</b> Bright is how a good light roast tastes'],
    more: 'Many baristas also use more water and more heat for light roasts, and less for dark. That comes in lesson 6. Here only the grind changes.',
    choices: ['What about age?'],
  });
}
const makeRoast = (roast, days, grind) => ({ best: bestDial(roast, days), grind, grams: TARGET, prep: { dose: DOSE, uneven: 0 } });

// Read the bag, choose a first move, set the dial and check it with a shot. Resolves with the wrong first moves.
async function newBag({ where, roast, days, hints }) {
  let wrong = 0, grind = 15;
  bar.setBeans(roast);
  bar.setGrind(15);
  const keys = Object.keys(MOVES);
  for (;;) {
    const right = firstMove(roast, days);
    look('beans');
    const label = `${cap(roast)} roast, ${days} days old`;
    const move = keys[await card({ where, title: label, points: ['The dial is at 15, right for a rested medium roast', ...(hints ? [ROAST_WHY[roast], ageWhy(roast, days)] : [])], text: '', extra: '<p><b>What is your first move?</b></p>', quiz: true, choices: Object.values(MOVES) })];
    if (move !== right) { wrong++; testing = false; }
    const title = move === right ? 'Right' : `Better: ${MOVES[right].toLowerCase()}`, points = [ROAST_WHY[roast], ageWhy(roast, days), ...(right === 'keep' && roast !== 'medium' ? ['The two cancel out'] : [])];
    if (right === 'wait') {
      await card({ where, title, points: [ageWhy(roast, days), 'No grind setting fixes that. Time does'], choices: ['Wait a week'] });
      days += 7;
      continue;
    }
    look('grinder');
    const steps = bestDial(roast, days) - 15;
    grind = await setDial({ where, title, points: [...points, ...(hints && steps ? [stepHint(steps)] : [])], grind });
    break;
  }
  for (;;) {
    const s = makeRoast(roast, days, grind);
    await autoShot({ where, title: `Dial ${grind}`, s });
    const kind = verdict(TARGET, grind, s.best), fixed = kind === 'balanced', time = timeOf(s);
    await card({
      where, stamp: grade(fixed), title: `${TARGET} g in ${seconds(time)}, ${TASTE[kind].name}`,
      extra: fixed ? rows([['Taste', ROAST_TASTE[roast]], ['Next', TASTE.balanced.change]]) : tasteTable(TASTE[kind]), choices: [fixed ? 'Clean up' : 'Adjust the grind'],
    });
    await tidy(where);
    if (fixed) return wrong;
    look('grinder');
    grind = await setDial({ where, title: 'Set the grind', points: [`Last shot: ${seconds(time)}, ${TASTE[kind].name}`, stepHint(suggestSteps(time))], grind });
  }
}

// Lesson 6. The same 18 g with less or more water, and the heat of the water.
const RATIO = {
  ristretto: { ratio: '1 to 1.5', power: 'Very strong', cup: 'Small, thick and very strong. Sweet, not sharp.' },
  espresso: { ratio: '1 to 2', power: 'Strong', cup: 'Sweet and rounded, with a taste that stays.' },
  lungo: { ratio: '1 to 3', power: 'Light', cup: 'Long, light and clear. Not harsh.' },
};
const TURN = {
  finer: 'It ran too fast. Grind finer.', coarser: 'It ran too slow. Grind coarser.',
  hotter: 'It is sour, but the grind isn’t the problem. Use hotter water.', cooler: 'It is harsh, but the grind isn’t the problem. Use cooler water.',
};
const HEAT_WHY = {
  light: 'Light beans give up flavour slowly, so use about 95°',
  medium: 'Medium beans like about 93°',
  dark: 'Dark beans give up flavour fast, so use about 91°',
};
const an = (word) => `${/^[aeiou]/.test(word) ? 'an' : 'a'} ${word}`;

async function lessonSix() {
  const L = 'Lesson 6';
  await warmUp(L);
  look('work');
  const start = await card({
    where: L, title: 'Ratio and heat',
    points: ['Same 18 g, less or more water: three drinks', 'Water heat fixes what the grind can’t'],
    choices: ['Watch how they differ', 'Fill orders with hints', 'Fill orders from memory'],
  });
  if (!start) await ratios(L);

  if (start !== 2) {
    if (start) await card({ where: L, title: 'The three sizes', extra: sizes(), points: ['Pick the weight, then set the grind so it still takes <b>about 28 s</b>'], more: 'Weight sets how strong it is. Time with the water sets the balance between sour and bitter.', choices: ['Take an order'] });
    await fillOrder({ where: `${L}: with hints, 1 of 2`, style: oneOf(['ristretto', 'lungo']), roast: 'medium', hints: true });
    await fillOrder({ where: `${L}: with hints, 2 of 2`, style: 'espresso', roast: oneOf(['light', 'dark']), hints: true });
    await card({ where: L, title: 'Now from memory', points: ['Three orders', 'Decide: is it the grind or the heat?'], choices: ['Start'] });
  }
  for (;;) {
    let extra = 0;
    testing = true;
    const orders = [['ristretto', 'medium'], ['lungo', 'medium'], ['espresso', oneOf(['light', 'dark'])]].sort(() => Math.random() - .5);
    for (const [i, [style, roast]] of orders.entries()) extra += await fillOrder({ where: `${L}: test from memory, ${i + 1} of 3`, style, roast, hints: false });
    if (!await finish(6, {
      title: 'You choose the strength now',
      slips: extra ? [`${extra} extra ${extra === 1 ? 'shot' : 'shots'} to get there`] : [],
      points: ['Right on the first shot every time', 'Order a ristretto or a lungo in a café', 'Is it stronger or lighter than an espresso?'],
      more: 'Cafés draw the lines in different places, so ask how many grams they pour. Not every machine lets you change the heat.',
    }, 'Three more orders')) return;
  }
}

const sizes = () => table(['Drink', 'In the cup', 'Strength'], Object.entries(RATIO).map(([name, r]) => [cap(name), `${STYLES[name]} g`, r.power]));
const shotOf = (style, grind) => ({ best: 15, grind, grams: STYLES[style], prep: { dose: DOSE, uneven: 0 } });

async function ratios(L) {
  let where = `${L}: ristretto`;
  const guess = await card({ where, title: 'Stop at 27 g, not 36', text: 'Same 18 g of coffee, less water. What changes?', quiz: true, choices: ['It gets stronger', 'It gets weaker'] });
  let s = shotOf('ristretto', 15);
  await autoShot({ where, title: guess ? 'It gets stronger. Watch' : 'Yes, stronger', s, target: 27 });
  await card({
    where, title: `27 g in ${seconds(timeOf(s))}: strong but sharp`,
    points: ['Less water, so each sip holds more coffee', 'But the water left early: a little <b>sour</b>', 'Slow it down with a finer grind'], choices: ['Grind finer'],
  });
  await tidy(where);
  s = shotOf('ristretto', 13);
  await autoShot({ where, title: 'Two steps finer', s, target: 27 });
  await card({ where, title: `Ristretto: 27 g in ${seconds(timeOf(s))}`, extra: rows([['Taste', RATIO.ristretto.cup], ['Why', 'Less water, but about the same time.']]), choices: ['Now a lungo'] });
  await tidy(where);

  where = `${L}: lungo`;
  const way = await card({ where, title: 'Now 54 g, a lungo', text: 'More water runs through. To keep it near 28 s, which way do you grind?', quiz: true, choices: ['Finer', 'Coarser'] });
  s = shotOf('lungo', 19);
  await autoShot({ where, title: way ? 'Yes, coarser' : 'Coarser, so it runs faster', points: ['At the old grind it takes 37 s and turns bitter'], s, target: 54 });
  await card({
    where, title: `Lungo: 54 g in ${seconds(timeOf(s))}`, extra: sizes(),
    points: ['<b>Weight</b> sets the strength', '<b>Grind</b> keeps the time near 28 s'],
    more: 'Some cafés leave the grind alone and let a ristretto run short and a lungo run long. That works too, but the taste shifts towards sour or bitter.',
    choices: ['What about heat?'],
  });
  await tidy(where);

  where = `${L}: heat`;
  look('heat'); bar.setBeans('light'); bar.setHeat(90);
  const pickOne = await card({ where, title: 'Light beans, 90° water', text: `36 g in 28 s. The time is right, but it tastes sour. What is left to change?`, quiz: true, choices: ['Grind finer', 'Use hotter water'] });
  bar.setHeat(95);
  await card({
    where, title: pickOne ? 'Right, hotter water' : 'Hotter water this time',
    extra: table(['Beans', 'Water'], ROASTS.map((r) => [cap(r), `about ${HEAT[r]}°`])),
    points: ['The time was already right, so leave the grind', 'Hotter water pulls out more: less sour', 'Cooler water pulls out less: less bitter'],
    more: 'In one published test, the same espresso was sour at 88°, best at 93° and bitter at 96°. Heat is a small, final step. Set the grind first.',
    choices: ['Fill an order'],
  });
  bar.setBeans('medium'); bar.setHeat(93);
}

// An order: set grind and heat, pull it by hand, adjust until it is right. Resolves with the extra shots it took.
async function fillOrder({ where, style, roast, hints }) {
  const target = STYLES[style], best = bestDial(roast, 10), plain = roast === 'medium';
  let grind = best, heat = { light: 90, medium: 93, dark: 95 }[roast], tries = 0;
  bar.setBeans(roast); bar.setGrind(grind); bar.setHeat(heat);
  let title = `Order: ${an(style)}${plain ? '' : `, ${roast} beans`}`;
  let points = plain
    ? [`The machine is set for an espresso: ${TARGET} g in 28 s`, ...(hints ? [`This one stops at <b>${target} g</b>`, stepHint(suggestSteps(secondsAt(target, grind, best)))] : ['How much goes in the cup, and what does that do to the time?'])]
    : ['The dial is already right: 28 s', `The water is still at ${heat}° from ${roast === 'light' ? 'dark' : 'light'} beans`, ...(hints ? [HEAT_WHY[roast]] : [])];
  for (;;) {
    look(plain ? 'grinder' : 'heat');
    ({ grind, heat } = await setDials({ where, title, points, grind, heat }));
    await prepareForYou(where);
    const r = await shotByHand({ where, hint: hints || tries > 0, target, grind, best });
    const weighed = goodStop(r, target), warmer = heat - HEAT[roast], s = { grams: r.grams, target, grind, best, warmer, prep: {} }, fixed = !fault(s), taste = tasteOf(s);
    const move = retune(secondsAt(target, grind, best), judge(r.grams, target, grind, best, warmer));
    await card({
      where, stamp: grade(fixed), title: `${pulled(r)}${weighed ? `, ${taste.name}` : ''}`,
      extra: rows([
        ['Cup', weighed ? `${cap(style)}: ${RATIO[style].ratio}` : `${cap(an(style))} is ${target} g`],
        ['Strength', `About ${Math.round(strength(r.grams, grind, best, warmer))}% coffee, the rest is water`],
        ['Taste', !fixed ? taste.cup : plain ? RATIO[style].cup : ROAST_TASTE[roast]],
        ['Next', fixed ? 'Nothing. Serve it.' : weighed ? TURN[move] : `Keep the settings and stop at ${target} g.`],
      ]),
      choices: [fixed ? 'Clean up' : 'Adjust'],
    });
    await tidy(where);
    if (fixed) { bar.setBeans('medium'); bar.setHeat(93); return tries; }
    tries++;
    title = 'Set it again';
    points = weighed ? [`Last shot: ${pulled(r)}, ${taste.name}`, TURN[move]] : [`Last shot: ${pulled(r)}`, `Stop at ${target} g`];
  }
}

// Lesson 7. Milk: add air first, then sink the tip and roll it until it is hot.
const FOAMS = {
  thin: { name: 'Thin foam', for: 'a latte or flat white', grow: 'a quarter to a third', aim: '25 to 35%' },
  thick: { name: 'Thick foam', for: 'a cappuccino', grow: 'about two thirds', aim: '60 to 70%' },
};
const MILK = [
  { on: 'steam', act: 'purge', view: 'steam', title: 'Purge the wand', points: ['A short burst of steam', 'It blows out water'], more: 'Steam turns back into water while the wand waits. That water would thin your milk.', clue: 'There is water in the wand. Blow it out first.' },
  { on: 'jug', act: 'toWand', view: 'steam', title: 'Bring the milk up', points: ['Cold milk, about half a jug', 'Tip just under the surface'], more: 'Cold milk gives you more time before it gets too hot. Half a jug leaves room for the milk to grow.', clue: 'The wand is clear. What do you want to heat?' },
  { on: 'steam', view: 'steam', title: 'Steam on', points: ['You hear a soft tearing sound', 'That is air going in'], more: 'At the surface the steam drags air into the milk. That air becomes the foam. A screech means the tip went under too soon.', clue: 'The jug is in place. Turn on the steam.' },
  { on: 'steam', act: 'wipe', view: 'milk', title: 'Wipe and purge', points: ['Wipe the wand at once', 'One more burst of steam'], more: 'Milk dries onto the hot metal within seconds, and gets sucked up inside the wand.', clue: 'There is milk on the wand. Clean it now.' },
  { on: 'jug', act: 'swirl', view: 'milk', title: 'Tap and swirl', points: ['Tap to pop big bubbles', 'Swirl until it shines like wet paint'], more: 'Foam floats up and separates within seconds. Swirling keeps milk and foam as one smooth liquid.', clue: 'The wand is clean. Now the milk needs mixing.' },
];
const MILK_SAY = {
  burnt: ['Cooked and flat. The sweetness is gone.', 'Stop at 60°. Past 70° the milk starts to scorch.'],
  hot: ['Drinkable, but less sweet.', 'Stop a little sooner, at 60°.'],
  cool: ['Lukewarm, and the foam won’t hold.', 'Keep going until 60°.'],
  bubbly: ['Big, dry bubbles that sit on top.', 'Add all the air early, while the jug still feels cool.'],
  flat: ['Hot milk with almost no foam.', 'Leave the tip at the surface a little longer. If it screeches, no air is going in.'],
  foamy: ['A stiff cap of foam, hard to pour.', 'Sink the tip sooner.'],
};
const DEPTHS = (() => {
  const jug = (name, note, tip, dots) => `<div><svg viewBox="0 0 100 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect class="milk" x="8" y="46" width="84" height="84"/>${dots.map(([x, y, r]) => `<circle class="air" cx="${x}" cy="${y}" r="${r}"/>`).join('')}<path class="wand" d="M62 0 L50 ${tip}"/></svg><b>${name}</b>${note}</div>`;
  return `<div class="flow">${[
    jug('Too high', 'Big bubbles', 38, [[24, 46, 11], [44, 44, 9], [66, 47, 13], [82, 44, 8]]),
    jug('Just under', 'Adds fine air', 54, [[22, 52, 3], [33, 58, 2.5], [44, 64, 3], [58, 66, 2.5], [70, 58, 3], [80, 52, 2.5], [38, 50, 2.5], [66, 50, 3]]),
    jug('Deep', 'Mixes, no new air', 92, [[20, 60, 2], [35, 80, 2], [28, 100, 2], [68, 62, 2], [78, 84, 2], [62, 104, 2], [46, 58, 2], [82, 108, 2]]),
  ].join('')}</div>`;
})();

async function lessonSeven() {
  const L = 'Lesson 7';
  await warmUp(L);
  look('milk');
  const start = await card({
    where: L, title: 'Milk',
    points: ['First add air, then mix and heat', 'Stop at <b>60°</b>: hot, sweet and smooth'],
    choices: ['Watch it steamed', 'Steam it with hints', 'Steam it from memory'],
  });
  if (!start) await watchMilk(L);

  if (start !== 2) {
    if (start) await card({ where: L, title: 'Where the tip goes', extra: DEPTHS, points: ['Just under: add air', 'Then deep: roll it smooth until 60°'], choices: ['Steam some'] });
    while (!await steamByHand({ where: `${L}: with hints, 1 of 2`, foam: 'thin', hints: true }));
    while (!await steamByHand({ where: `${L}: with hints, 2 of 2`, foam: 'thick', hints: true }));
    await card({ where: L, title: 'Now from memory', points: ['Two jugs, thin and thick', 'No targets shown'], choices: ['Start'] });
  }
  for (;;) {
    let good = 0;
    testing = true;
    const jugs = ['thin', 'thick'].sort(() => Math.random() - .5);
    for (const [i, foam] of jugs.entries()) good += await steamByHand({ where: `${L}: test from memory, ${i + 1} of 2`, foam, hints: false });
    if (!await finish(7, {
      title: 'You can steam milk',
      slips: good < 2 ? [`${good} of 2 jugs right`] : [],
      points: ['In a café, listen for the tearing sound', 'When does it stop? That is the tip going under'],
      more: 'Without a thermometer: stop adding air before the jug feels warm, and turn off the steam when it is almost too hot to hold.',
    }, 'Steam two more')) return;
  }
}

// Steams by itself, to the middle of the range for that foam.
async function autoMilk({ where, foam, ml }) {
  bar.freshMilk(ml);
  look('jug');
  card({ where, title: `Steaming: ${FOAMS[foam].name.toLowerCase()}`, points: ['Air first, then roll to 60°', 'At 5 times real speed'], extra: live('milk') });
  bar.rate = 3; await bar.toWand();
  bar.rate = 5; await bar.startSteam({ sinkAt: (FOAM[foam][0] + FOAM[foam][1]) / 2, stopAt: 60 });
  bar.rate = 3; look('milk'); await bar.wipe(); await bar.swirl(); bar.rate = 1;
}

async function watchMilk(L) {
  const where = `${L}: watch`;
  bar.freshMilk();
  const show = async (step, n) => { look(step.view); card({ where, step: n, of: 6, title: step.title, points: step.points }); await Promise.all([bar[step.act](), bar.wait(3200)]); };
  await show(MILK[0], 1);
  await show(MILK[1], 2);
  look('jug');
  card({ where, step: 3, of: 6, title: 'Add air', points: ['Tip just under the surface', 'The milk grows by about a third'], extra: live('milk') });
  const sunk = bar.startSteam({ sinkAt: 30, stopAt: 60 });
  while (bar.running.on === 'jug') await bar.wait(100);
  card({ where, step: 4, of: 6, title: 'Sink the tip and roll', points: ['No more air goes in', 'The spin breaks bubbles until you can’t see them', 'Stop at 60°'], extra: live('milk') });
  bar.rate = 2; await sunk; bar.rate = 1;
  await show(MILK[3], 5);
  await show(MILK[4], 6);
  const guess = await card({ where: `${L}: quick question`, title: 'How do you get thicker foam?', quiz: true, choices: ['Heat it for longer', 'Keep the tip at the surface longer', 'Push the tip deeper'] });
  await card({
    where: `${L}: quick question`, title: guess === 1 ? 'Yes, more time at the surface' : 'More time at the surface', extra: DEPTHS,
    points: ['Only the surface adds air', 'Latte: the milk grows by about a third', 'Cappuccino: by about two thirds'],
    more: 'Add the air while the milk is cool. Once it is warm, new bubbles stay big and never blend in. Around 60° milk tastes sweetest. Past 70° it starts to taste cooked.',
    choices: ['Steam some myself'],
  });
}

// Resolves with true when the milk came out right.
async function steamByHand({ where, foam, hints, ml }) {
  const want = FOAMS[foam];
  tags = ['steam', 'jug'];
  bar.freshMilk(ml);
  look('milk');
  await card({ where, title: `${want.name}, for ${want.for}`, points: hints ? [`The milk should grow by ${want.grow}`, 'Stop at 60°'] : ['You know how much air, and how hot'], choices: ['Start'] });
  const ask = async (step, no) => {
    look(step.view);
    card({ where, step: no, of: 6, title: hints ? step.title : 'What comes next?', ...(hints && { points: step.points, more: step.more }) });
    await pick(step, hints);
    if (step.act) await bar[step.act]();
  };
  await ask(MILK[0], 1);
  await ask(MILK[1], 2);
  await ask(MILK[2], 3);
  look('jug');
  const milk = bar.startSteam();
  card({ where, step: 3, of: 6, title: 'Adding air', points: hints ? [`Sink the tip at <b>${want.aim}</b>`] : ['Sink the tip when there is enough'], extra: live('milk') });
  const sink = { on: 'jug', title: 'Sink the tip', clue: 'Lift the jug so the tip goes under.' };
  pick(sink, true).then(() => {
    bar.sinkTip();
    card({ where, step: 4, of: 6, title: 'Rolling', points: hints ? ['Steam off at <b>60°</b>'] : ['Steam off when it is hot enough'], extra: live('milk') });
    pick({ on: 'steam', title: 'Steam off', clue: 'Turn off the steam.' }, true).then(() => bar.stopSteam());
  });
  const done = await milk;
  waiting = null;
  await ask(MILK[3], 5);
  await ask(MILK[4], 6);
  const wrong = milkFault(done, foam), [low, high] = FOAM[foam];
  await card({
    where, stamp: grade(!wrong), title: wrong ? 'Not quite' : `${want.name}, just right`,
    extra: rows([
      ['Foam', `Grew ${Math.round(done.air)}%${done.air < low || done.air > high ? `<small>aim for ${want.aim}</small>` : ''}`],
      ['Heat', `${Math.round(done.temp)}°${done.temp < 55 || done.temp > 65 ? '<small>aim for 60°</small>' : ''}`],
      ['Taste', wrong ? MILK_SAY[wrong][0] : 'Sweet and silky, no bubbles to see.'],
      ['Next', wrong ? MILK_SAY[wrong][1] : 'Nothing. Pour it straight away.'],
    ]),
    choices: [wrong && hints ? 'Steam it again' : 'Next'],
  });
  return !wrong;
}

// Lesson 8. Every drink is one double espresso plus something. `size` is the cup, `ml` what you pour.
const DRINKS = {
  macchiato: { name: 'Macchiato', size: .9, foam: 'thick', ml: 20, taste: 'Espresso, just softened.', why: 'Macchiato means marked: a spoonful of foam on the espresso.' },
  cortado: { name: 'Cortado', size: 1, foam: 'thin', ml: 45, taste: 'Strong and smooth.', why: 'About as much milk as coffee, to cut the sharpness.' },
  flatWhite: { name: 'Flat white', size: 1.25, foam: 'thin', ml: 130, taste: 'Coffee first, velvety milk after.', why: 'A small cup and a thin layer of foam, so the coffee stays in front.' },
  cappuccino: { name: 'Cappuccino', size: 1.25, foam: 'thick', ml: 120, taste: 'Light and airy, then coffee.', why: 'The same cup as a flat white, but with a deep layer of foam.' },
  latte: { name: 'Latte', size: 1.45, foam: 'thin', ml: 200, taste: 'Mild, milky and sweet.', why: 'The most milk, so the coffee is softest.' },
  mocha: { name: 'Mocha', size: 1.45, base: 'chocolate', foam: 'thin', ml: 180, taste: 'Chocolate and coffee in one.', why: 'A latte with chocolate. It goes in first so the hot espresso melts it.' },
  americano: { name: 'Americano', size: 1.25, base: 'water', ml: 120, taste: 'Long and clean, like filter coffee.', why: 'Water first, espresso on top. That keeps the golden layer whole.' },
};
const BASES = { none: 'Nothing', chocolate: 'Chocolate', water: 'Hot water' }, MILKS = { thin: 'Milk with thin foam', thick: 'Milk with thick foam', none: 'No milk' };
const enough = (ml, want) => Math.abs(ml - want) <= Math.max(7, want * .15);
const flowFor = (ml) => Math.min(20, Math.max(5, ml / 8)); // slower for small amounts, so you can stop in time

// Pick a drink, then watch it, make it with hints, or make it from memory.
async function lessonEight() {
  const L = 'Lesson 8', drinks = Object.values(DRINKS), row = (name, about) => `<span class="lesson plain"><span>${name}</span><small>${about}</small></span>`;
  await warmUp(L);
  for (;;) {
    look('drink');
    const d = drinks[await card({ where: L, title: 'Pick a drink', quiz: true, choices: [...drinks.map((x) => row(x.name, x.taste)), row('Surprise orders', 'Three drinks, from memory')] })];
    if (!(d ? await oneDrink(L, d) : await surprise(L))) return;
  }
}

// Both resolve with false once the lesson is finished, and true to go back to the menu.
async function oneDrink(L, d) {
  const starts = ['Watch it made', 'Make it with hints', 'Make it from memory'], back = 'Pick another drink';
  const start = await card({ where: L, title: d.name, points: ['It starts with a double espresso', 'What goes in, and how much, makes the drink'], choices: [...starts, back] });
  if (start === 3) return true;
  if (!start) {
    await watchDrink(`${L}: watch`, d);
    const next = await card({ where: L, title: `Your turn: ${d.name.toLowerCase()}`, choices: [...starts.slice(1), back] });
    if (next === 2) return true;
    if (next === 1) return fromMemory(L, d);
  }
  if (start !== 2) {
    while (await makeDrink({ where: `${L}: with hints`, d, hints: true }));
    if (await card({ where: L, title: 'Now from memory', points: ['No amounts shown', 'You choose what goes in, and when to stop'], choices: ['Start', back] })) return true;
  }
  return fromMemory(L, d);
}
async function fromMemory(L, d) {
  testing = true;
  return drinksMade(await makeDrink({ where: `${L}: test from memory`, d, hints: false }), `You know the ${d.name.toLowerCase()}`);
}
async function surprise(L) {
  await card({ where: L, title: 'Three surprise orders', extra: menu(), more: 'Cafés differ, and there is no single rule. These are common sizes for a double espresso.', choices: ['Hide the menu and start'] });
  // One without plain milk, one with thick foam, one with thin.
  const orders = [oneOf(['mocha', 'americano']), oneOf(['macchiato', 'cappuccino']), oneOf(['cortado', 'flatWhite', 'latte'])].sort(() => Math.random() - .5);
  let wrong = 0;
  testing = true;
  for (const [i, key] of orders.entries()) wrong += await makeDrink({ where: `${L}: test from memory, ${i + 1} of 3`, d: DRINKS[key], hints: false });
  return drinksMade(wrong, 'You know the menu');
}
const drinksMade = (wrong, title) => finish(8, {
  title,
  slips: wrong ? [`${wrong} ${wrong === 1 ? 'thing' : 'things'} to fix next time`] : [],
  points: ['Everything right', 'Make one for someone you like', 'Ask them: more coffee or more milk?'],
  more: 'Pour from a little height to mix, then bring the jug close to the surface to draw with the foam.',
}, 'Pick another drink');

const menu = () => table(['Drink', 'Add', 'Foam'], Object.values(DRINKS).map((d) => [d.name, `${d.ml} ml ${d.foam ? 'milk' : 'water'}${d.base === 'chocolate' ? ', chocolate' : ''}`, d.foam ?? 'none']), 'tight');

// Makes a drink by itself at speed, then says why it is made that way.
async function watchDrink(where, d) {
  const pour = async (what, shape) => {
    card({ where, title: d.name, points: [what === 'milk' ? `${d.ml} ml of milk, ${d.foam} foam` : `${d.ml} ml of hot water first`], extra: live('pour', d.ml) });
    await bar.startPour(what, { flow: flowFor(d.ml), full: d.ml, shape, stopAt: d.ml });
  };
  look('drink');
  bar.setDrink(d.size);
  if (d.base === 'chocolate') { card({ where, title: 'Chocolate goes in first', points: ['The hot espresso will melt it'] }); await Promise.all([bar.chocolate(12), bar.wait(2200)]); }
  if (d.base === 'water') {
    look('tap'); card({ where, title: 'Cup under the hot water' });
    await bar.underTap(); await pour('water'); look('drink'); await bar.backFromTap();
  }
  await espressoFor(where);
  if (d.foam) {
    await autoMilk({ where, foam: d.foam, ml: Math.max(180, d.ml * 1.15) });
    look('drink');
    card({ where, title: 'The milk is ready' });
    bar.rate = 2; await bar.jugToCup();
    await pour('milk', d.foam === 'thin' ? 'heart' : 'cap');
    await bar.jugHome(); bar.rate = 1;
  }
  await card({ where, title: d.name, extra: rows([['In it', contents(d)], ['Taste', d.taste], ['Why', d.why]]), choices: ['Clear up'] });
  await tidy(where);
}
const contents = (d) => `${d.base === 'chocolate' ? 'Chocolate, espresso, ' : d.base ? `${d.ml} ml of hot water, then espresso` : 'Espresso, '}${d.foam ? `${d.ml} ml of milk, ${d.foam} foam` : ''}`;
// The espresso is pulled in its own small cup, because a big one does not fit under the spouts.
async function espressoFor(where) {
  look('spout');
  card({ where, title: 'One double espresso', points: ['Pulled for you, at 5 times real speed'], extra: READOUT });
  bar.setGrind(15);
  bar.rate = 6; await bar.prepare();
  bar.rate = 5; await bar.startShot(15, 15, TARGET);
  bar.rate = 3; look('drink'); await bar.serve();
  card({ where, title: 'Into the drink cup', points: ['A bigger cup won’t fit under these spouts'] });
  bar.rate = 1.6; await bar.tipIn(); bar.rate = 1;
}

// Decide what goes in, pour it yourself. Resolves with the number of things that were off.
// `pull` and `steam` make the espresso and the milk. They resolve with false when it did not come out right.
async function makeDrink({ where, d, hints, pull = espressoFor, steam = autoMilk }) {
  const base = d.base ?? 'none', foam = d.foam ?? 'none', off = [];
  bar.setDrink(d.size);
  look('drink');
  // Asks until it is right, so the drink always gets made. Only the first answer counts.
  const ask = async (title, options, right, hint) => {
    const keys = Object.keys(options);
    for (let note = hints ? hint : '', first = true; ; first = false) {
      const got = keys[await card({ where, title, text: note, quiz: true, choices: Object.values(options) })];
      if (got === right) return first;
      if (first) off.push(title.split(': ')[1]);
      note = `<b>Not that.</b> ${d.why}`;
    }
  };
  const recipe = contents(d);
  await ask(`${d.name}: what goes in before the espresso?`, BASES, base, recipe);
  let ml = 0;
  const pourIt = async (what) => {
    const on = what === 'milk' ? 'jug' : 'water', step = { on, title: `Pour the ${what}`, clue: what === 'milk' ? 'The milk is in the jug.' : 'It comes from the machine.' };
    tags = ['jug', 'water'];
    card({ where, title: step.title, points: [hints ? `Stop at <b>${d.ml} ml</b>` : 'You decide when to stop', 'Press to start, press again to stop'] });
    await pick(step, hints);
    const pour = bar.startPour(what, { flow: flowFor(d.ml), full: d.ml, shape: what === 'milk' ? (d.foam === 'thin' ? 'heart' : 'cap') : undefined });
    card({ where, title: hints ? `Stop at ${d.ml} ml` : 'Stop when it is right', points: [what === 'milk' ? 'Press the milk jug' : 'Press the hot water knob'], extra: live('pour', hints ? d.ml : '') });
    pick(step, true).then(() => bar.stopPour());
    ml = await pour;
    waiting = null;
    await bar.wait(400);
    if (!enough(ml, d.ml)) off.push('amount');
  };
  if (base === 'chocolate') { card({ where, title: 'Chocolate goes in first' }); await bar.chocolate(12); }
  if (base === 'water') { look('tap'); card({ where, title: 'Cup under the hot water' }); await bar.underTap(); await pourIt('water'); look('drink'); await bar.backFromTap(); }
  if (await pull(where) === false) off.push('espresso');
  await ask(`${d.name}: which milk?`, MILKS, foam, recipe);
  if (d.foam) {
    if (await steam({ where, foam: d.foam, ml: Math.max(180, d.ml * 1.15) }) === false) off.push('milk');
    look('drink');
    card({ where, title: 'The milk is ready' });
    await bar.jugToCup();
    await pourIt('milk');
    await bar.jugHome();
  }
  const missed = off.filter((x) => x.endsWith('?'));
  const poor = ['espresso', 'milk'].filter((x) => off.includes(x)).join(' and the ');
  await card({
    where, stamp: grade(!off.length), title: d.name,
    extra: rows([
      ['Poured', `${Math.round(ml)} ml${enough(ml, d.ml) ? '' : `<small>aim for ${d.ml} ml</small>`}`],
      ['Foam', d.foam ? cap(d.foam) : 'None'],
      ['Taste', poor ? `Held back by the ${poor}.` : enough(ml, d.ml) ? d.taste : ml < d.ml ? 'Stronger than it should be.' : 'Weaker than it should be.'],
      ['Why', d.why],
      ...(missed.length ? [['No pass', `Your first pick was wrong: ${missed.join(' And: ')}`]] : []),
    ]),
    choices: [off.length && hints ? 'Clear up and make it again' : 'Clear up'],
  });
  await tidy(where);
  return off.length;
}

// Free practice: any beans, any drink, your own settings. It says how the shot tasted; the advice stays folded away.
const BAGS = { 12: 'Rested, 12 days', 38: 'Old, 38 days' };
const chips = (name, options, value) => `<fieldset class="chips"><legend>${name}</legend>${Object.entries(options).map(([key, label]) => `<label><input type="radio" name="${name}" value="${key}"${key === value ? ' checked' : ''}><span>${label}</span></label>`).join('')}</fieldset>`;

async function freePractice() {
  const where = 'Free practice', set = { roast: 'medium', days: '12', drink: 'espresso', grind: 15, heat: 93, dose: DOSE };
  const names = Object.fromEntries([...Object.keys(STYLES).map((k) => [k, cap(k)]), ...Object.entries(DRINKS).map(([k, d]) => [k, d.name])]);
  bar.setGrind(set.grind);
  for (;;) {
    look('beans');
    const ready = card({
      where, title: 'What are you making?', choices: ['Set the machine'],
      extra: chips('Beans', Object.fromEntries(ROASTS.map((r) => [r, cap(r)])), set.roast) + chips('Bag', BAGS, set.days) + chips('Drink', names, set.drink),
    });
    const chosen = (name) => panel.querySelector(`[name=${name}]:checked`).value;
    for (const input of panel.querySelectorAll('[name=Beans]')) input.onchange = () => bar.setBeans(input.value);
    await ready;
    Object.assign(set, { roast: chosen('Beans'), days: chosen('Bag'), drink: chosen('Drink') });
    const d = DRINKS[set.drink];
    if (d) await makeDrink({
      where, d, hints: false, steam: (milk) => steamByHand({ ...milk, hints: false }),
      async pull() {
        const good = await dialIn({ where, set, style: 'espresso', use: `Use it for the ${d.name.toLowerCase()}` });
        look('drink');
        await bar.tipIn();
        return good;
      },
    });
    else {
      await dialIn({ where, set, style: set.drink, use: 'Clean up' });
      await tidy(where);
    }
  }
}

// Set the machine, pull a shot, taste it, as often as you like. Keeps the settings in `set`.
// Resolves with whether the shot you kept was right. It is still in its cup.
async function dialIn({ where, set, style, use }) {
  const target = STYLES[style], best = bestDial(set.roast, +set.days);
  const title = `${cap(style)}: ${target}&nbsp;g`;
  let points = [`${cap(set.roast)} beans, ${set.days} days old`], ask = 'Where do I start?';
  let more = [`${DOSE} g fits this basket.`, set.roast === 'medium' ? 'Dial 15 suits a rested medium roast.' : ROAST_WHY[set.roast], ageWhy(set.roast, +set.days), `${HEAT_WHY[set.roast]}.`].join(' ');
  for (;;) {
    look('grinder');
    const { did, ...dials } = await setDials({ where, title, points, more, ask, ...set, choices: ['Prepare it for me', 'Prepare it by hand'] });
    Object.assign(set, dials);
    let prep = { dose: set.dose };
    if (did) prep = await prepareByHand({ where, hints: false, aim: set.dose });
    else await prepareForYou(where, set.dose);
    const r = await shotByHand({ where, hint: true, target, grind: set.grind, best, prep });
    const warmer = set.heat - HEAT[set.roast], s = { ...r, target, grind: set.grind, best, warmer, prep }, wrong = fault(s);
    const time = secondsAt(target, set.grind, best), move = wrong === 'grind' && retune(time, judge(r.grams, target, set.grind, best, warmer));
    const advice = {
      prep: 'One side gushed. Stir out every lump and level the tamper before you press.',
      dose: `Use ${DOSE} g. Any other amount changes the time too, so you can’t judge the grind.`,
      weight: `Keep the settings and stop at ${target} g.`,
      grind: `${TURN[move]}${move === 'finer' || move === 'coarser' ? ` ${stepHint(suggestSteps(time))}.` : ''}`,
    }[wrong];
    const again = await card({
      where, stamp: grade(!wrong), title: pulled(r),
      extra: rows([
        ['Dose', `${prep.dose.toFixed(1)} g`],
        ['Strength', `About ${Math.round(strength(r.grams, set.grind, best, warmer) * prep.dose / DOSE)}% coffee`],
        ['Taste', wrong ? tasteOf(s).cup : style === 'espresso' ? ROAST_TASTE[set.roast] : RATIO[style].cup],
      ]),
      points: wrong ? ['What would you change?'] : [], more: advice, ask: 'Show me the answer',
      choices: wrong ? ['Adjust and pull again', use] : [use, 'Pull another'],
    }) === (wrong ? 0 : 1);
    if (!again) return !wrong;
    await tidy(where, true);
    points = [`Last shot: ${pulled(r)}, ${wrong ? 'not right yet' : 'balanced'}`];
    more = advice; ask = 'Show me the answer';
  }
}

// Shown beside the café. The page is drawn again as you type.
const sheet = document.createElement('canvas');
sheet.id = 'certificate';
sheet.setAttribute('role', 'img');
// It is drawn at once, and again when the fonts for this name have arrived.
async function certificate() {
  const kept = certified();
  let name = String(kept?.name ?? '');
  const date = String(kept?.date ?? new Date().toLocaleDateString('en-AU', { dateStyle: 'long' })); // stays the day you first opened it
  const keep = () => { try { localStorage.setItem('espresso.certificate', JSON.stringify({ name, date })); } catch {} };
  const paint = () => {
    drawCertificate(sheet, { name: name.trim() || 'Your name', date, lessons: LESSONS.filter((l) => !l.mark).map((l) => l.name) });
    sheet.setAttribute('aria-label', `Certificate of completion for ${name.trim() || 'your name'}, ${date}`);
  };
  const draw = () => { paint(); return fontsFor(name).then(paint); };
  onLesson(true);
  keep();
  draw();
  document.body.append(sheet);
  for (let points = ['You finished all eight lessons', 'Type your name, then save it'];;) {
    const chosen = card({
      where: 'Certificate', stamp: PASSED, title: 'Your certificate', points,
      extra: '<label class="name">Your name<input maxlength="40" autocomplete="name" spellcheck="false"></label>',
      ask: 'Where does my name go?', more: 'It stays in this browser, on this computer. Nothing is sent anywhere.',
      choices: ['Save as PDF', 'Save as picture', 'Back to lessons'],
    });
    const input = panel.querySelector('.name input');
    input.value = name;
    input.oninput = () => { name = input.value; keep(); draw(); };
    input.focus();
    const i = await chosen;
    if (i === 2) return home();
    if (!name.trim()) { points = ['Type your name first']; continue; }
    await draw();
    points = [`Saved in your downloads: ${await save(sheet, i ? 'png' : 'pdf')}`];
    if (!sheet.isConnected) return; // left while it was saving
  }
}

function home() {
  sheet.remove();
  waiting = null;
  testing = false;
  tags = ROUTINE;
  bar.reset();
  onLesson(false);
  const done = finished();
  card({
    title: allDone(done) ? 'All done <button id="earned">Certificate</button>' : 'Learn espresso', quiz: true,
    choices: LESSONS.map((l, i) => `<span class="lesson"><b>${l.mark ?? i + 1}</b><span>${l.name}</span><small>${l.about}</small>${done.has(i + 1) ? PASSED : ''}</span>`),
  }).then((i) => { onLesson(true); LESSONS[i].run(); });
  document.getElementById('earned')?.addEventListener('click', certificate);
}

export function createLessons(options) {
  ({ bar, look, onLesson } = options);
  panel = document.getElementById('panel');
  document.getElementById('leave').onclick = home;
  labels = Object.keys(NAMES).map((name) => {
    const b = document.createElement('button');
    b.innerHTML = `<span>${NAMES[name]}</span>`;
    b.className = 'part';
    b.hidden = true;
    b.onclick = () => press(name);
    document.getElementById('parts').append(b);
    return { name, b };
  });
  home();
  const v = new Vector3();
  return {
    press,
    update(camera) {
      if (readout) {
        readout.innerHTML = SHOW[readout.dataset.kind](readout.dataset.of);
      }
      for (const { name, b } of labels) {
        b.hidden = !waiting || !tags.includes(name) || (bar.running !== null && name !== bar.running.on);
        if (b.hidden) continue;
        const next = waiting.hint && waiting.step.on === name;
        b.classList.toggle('next', next);
        b.firstChild.textContent = bar.running ? bar.running.label : NAMES[name];
        bar.targets[name].localToWorld(v.set(...ANCHOR[name])).project(camera);
        const x = Math.min(innerWidth - 70, Math.max(document.getElementById('side').getBoundingClientRect().right + 70, (v.x + 1) / 2 * innerWidth)), y = Math.min(innerHeight - 10, Math.max(140, (1 - v.y) / 2 * innerHeight)); // 140 keeps tags below the sound box
        b.style.transform = `translate(-50%, -100%) translate(${x}px, ${y}px)`;
      }
    },
  };
}
