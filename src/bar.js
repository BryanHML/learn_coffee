// Everything that moves on the counter. Heights are above the counter, in metres.
// Each action returns a promise that resolves when the movement ends.
import * as THREE from 'three';
import { COUNTER } from './cafe.js';
import { fillCup, fillDrink, fillJug } from './equipment.js';
import { COLD_MILK, gramsAt, steamMilk } from './coffee.js';

const { lerp, clamp, smootherstep } = THREE.MathUtils;
const FULL = 60; // grams at which the cup is nearly full and the shot stops itself

// [x, height, z, turn]
const GROUP = [0, .236, -.12, 0], FORK = [-.412, .164, -.2055, .12], MAT = [-.392, .074, .045, 0];
const CUP_HOME = [.21, 0, .1, -.2], CUP_TRAY = [0, .1055, -.125, 0];
const JUG_HOME = [.49, .014, -.17, -.6], DRINK = [.34, 0, .19, 0], UNDER_TAP = [-.12, .107, -.11, -1.4];
const JUG_ML = 180, SPOUT = [-.051, .109, 0]; // cold milk to start with, and where the jug pours from

const ROAST = { light: 0x9a6c40, medium: 0x5c3a22, dark: 0x2e1c13 }; // beans in the hopper
const DARK = new THREE.Color(0x3a1806), GOLD = new THREE.Color(0xc08a45);

export function createBar(scene, { machine, grinder, tamperMat, needleTool, scale, cup, knockBox, jug, drink }, calm, hit) {
  const portafilter = machine.getObjectByName('portafilter'), lever = machine.getObjectByName('brewPaddle');
  const needle = machine.getObjectByName('brewGauge').getObjectByName('needle');
  const dial = grinder.getObjectByName('grindDial'), tamper = tamperMat.getObjectByName('tamper');
  const grounds = portafilter.getObjectByName('grounds'), bed = grounds.getObjectByName('bed'), mound = grounds.getObjectByName('mound'), clumps = grounds.getObjectByName('clumps');
  const needles = needleTool.getObjectByName('needles'), hopper = grinder.getObjectByName('hopperBeans');
  scene.attach(portafilter); scene.attach(tamper); scene.attach(needles);
  scale.add(cup); cup.position.set(0, .015, .005); cup.rotation.y = -.6;
  const wand = machine.getObjectByName('steamWand'), tap = machine.getObjectByName('waterTap');
  const steamKnob = machine.getObjectByName('steamKnob'), waterKnob = machine.getObjectByName('waterKnob');
  const tamperHome = [tamper.position.x, tamper.position.y - COUNTER, tamper.position.z, tamper.rotation.y];

  hopper.material = hopper.material.clone(); // the jars share the original
  const needlesHome = [needles.position.x, needles.position.y - COUNTER, needles.position.z, 0];

  const part = (radius, height, material) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 12), material);
    m.visible = false; scene.add(m);
    return m;
  };
  const coffee = new THREE.MeshPhysicalMaterial({ roughness: .15, clearcoat: 1 });
  const streams = [-1, 1].map((s) => { const m = part(1, 1, coffee); m.position.set(s * .016, 0, GROUP[2]); return m; });
  const drops = [-1, 1].map((s) => { const m = part(.0017, .0045, coffee); m.position.set(s * .016, 0, GROUP[2]); return m; });
  const water = part(.011, .13, new THREE.MeshPhysicalMaterial({ color: 0xe8f4fa, transparent: true, opacity: .65, roughness: .05 }));
  water.position.set(0, COUNTER + .17, GROUP[2]);
  const falling = part(.007, .03, mound.material);
  falling.position.set(FORK[0], COUNTER + .172, FORK[2]);

  // Milk, water and coffee poured by hand; steam from the wand; the cloth that wipes it.
  const liquid = part(1, 1, new THREE.MeshPhysicalMaterial({ roughness: .2, clearcoat: .6 }));
  const jet = part(.012, .1, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .28, depthWrite: false }));
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(.03, .036, .03), new THREE.MeshStandardMaterial({ color: 0xe9e2d2, roughness: 1 }));
  cloth.visible = false; scene.add(cloth);
  const tip = new THREE.Vector3(), from = new THREE.Vector3();
  const wandTip = () => { machine.updateMatrixWorld(true); return wand.localToWorld(tip.set(.0245, -.137, .0625)); };
  function swing(k) { wand.rotation.set(0, .5 * k, .5 * k); } // out over the edge of the machine

  let milk = COLD_MILK, jugMl = JUG_ML, steaming = null, pouring = null, recipe = {}, foam = null;
  let jobs = [], shot = null, bars = 0, pressure = 0, grams = 0, time = 0;
  let dosing = null, dose = 0; // grinding by hand: { seconds } while it runs, and grams in the basket

  // Runs step(0..1) over `ms`.
  const tween = (ms, step = () => {}) => new Promise((done) => { jobs.push({ t: 0, ms, step, done }); });
  const place = (o, [x, y, z, turn]) => { o.position.set(x, COUNTER + y, z); o.rotation.set(0, turn, 0); };
  // Glides through the points; the object turns to the last point's angle on the way.
  function move(o, ms, ...points) {
    const last = points.at(-1), from = o.rotation.y;
    const curve = new THREE.CatmullRomCurve3([o.position.clone(), ...points.map(([x, y, z]) => new THREE.Vector3(x, COUNTER + y, z))], false, 'centripetal');
    return tween(calm.matches ? 0 : ms, (k) => {
      const e = smootherstep(k, 0, 1);
      curve.getPoint(e, o.position);
      o.rotation.y = lerp(from, last[3], e);
    });
  }
  const turn = (o, axis, to, ms) => { const from = o.rotation[axis]; return tween(ms, (k) => { o.rotation[axis] = lerp(from, to, smootherstep(k, 0, 1)); }); };

  // Shows this much ground coffee in the basket. 18 g fills it, with a loose mound on top.
  function heap(g) {
    const k = g / 18;
    grounds.visible = g > 0;
    bed.rotation.z = 0;
    bed.scale.y = clamp(k * 1.6, .05, 1);
    mound.visible = k > .5;
    mound.scale.setScalar(clamp((k - .5) * 2, .5, 1.15));
    clumps.visible = k > .85;
  }

  function pour() {
    const flow = shot ? shot.flow : 0, tip = COUNTER + GROUP[1] - .066;
    const surface = COUNTER + CUP_TRAY[1] + .015 + cup.getObjectByName('crema').position.y * cup.scale.y;
    const uneven = shot?.prep.uneven; // one side gushes, wavers and turns pale early
    coffee.color.lerpColors(DARK, GOLD, clamp(grams / (uneven ? 26 : 55) + (flow - 1.5) * .12, 0, 1));
    for (const [i, s] of streams.entries()) {
      s.visible = flow > .75;
      const side = !uneven ? 1 : i ? 2 + .5 * Math.sin(shot.seconds * 9) : .45;
      const r = .0011 * Math.sqrt(Math.max(flow, .1)) * side;
      s.scale.set(r, tip - surface, r);
      s.position.y = (tip + surface) / 2;
    }
    drops.forEach((d, i) => {
      d.visible = flow > 0 && flow <= .75;
      const k = (shot ? shot.seconds * 2.2 + i * .45 : 0) % 1;
      d.position.y = lerp(tip, surface, k * k);
    });
  }

  const showJug = () => fillJug(jug, jugMl * (1 + milk.air / 100), clamp(milk.late / 12, 0, 1));
  const showDrink = () => fillDrink(drink, recipe, foam);
  const drinkRoom = () => 100 * drink.scale.x * drink.scale.y * drink.scale.z - Object.values(recipe).reduce((a, b) => a + b, 0);
  const rimOf = (o) => .057 * o.scale.y;

  // Draws whatever is falling from `at` into the drink.
  function fall(at, radius, color) {
    const surface = drink.position.y + drink.getObjectByName('crema').position.y * drink.scale.y;
    liquid.visible = true;
    liquid.material.color.set(color);
    liquid.scale.set(radius, Math.max(.001, at.y - surface), radius);
    liquid.position.set(at.x, (at.y + surface) / 2, at.z);
  }
  function steamStep(step) {
    steaming.seconds += step;
    milk = steamMilk(milk, step, steaming.deep);
    showJug();
    const top = jug.getObjectByName('milk');
    top.rotation.y -= step * (steaming.deep ? 10 : 5); // the milk rolls faster once the tip is under
    steaming.depth += ((steaming.deep ? .024 : .005) - steaming.depth) * Math.min(1, step * 5);
    jug.position.y = wandTip().y - top.position.y + steaming.depth;
    if (!steaming.deep && milk.air >= steaming.sinkAt) bar.sinkTip();
    if (milk.temp >= steaming.stopAt) bar.stopSteam();
  }
  function pourStep(step) {
    const ml = Math.min(pouring.flow * step, pouring.stopAt - pouring.ml, drinkRoom());
    pouring.seconds += step;
    pouring.ml += ml;
    recipe[pouring.what] = (recipe[pouring.what] ?? 0) + ml;
    if (pouring.what === 'milk') {
      jugMl = Math.max(20, jugMl - ml / (1 + milk.air / 100));
      showJug();
      if (foam) foam.size = foam.shape === 'cap' ? clamp(pouring.ml / 60, 0, 1) : smootherstep(pouring.ml / pouring.full, .55, 1);
      jug.updateMatrixWorld(true);
      fall(jug.localToWorld(from.set(...SPOUT)), .0011 * Math.sqrt(pouring.flow), 0xfaf5e8);
    } else fall(tap.localToWorld(from.set(-.0245, -.067, .0625)), .004, 0xe4eff4);
    showDrink();
    if (pouring.ml >= pouring.stopAt || drinkRoom() <= .01) bar.stopPour();
  }

  const bar = {
    rate: 1, // playback speed; seconds shown are always shot seconds
    targets: { portafilter, grinder, tamper, needles, lever, cup: scale, knockBox, jug, steam: steamKnob, water: waterKnob },
    wait: (ms) => tween(ms),
    get busy() { return jobs.length > 0 || shot !== null || dosing !== null || steaming !== null || pouring !== null; },
    // What is running, which part to press next, and what that does: { on, seconds, label }.
    get running() {
      if (shot) return { on: 'lever', seconds: shot.seconds, label: 'Stop' };
      if (steaming) return steaming.deep ? { on: 'steam', seconds: steaming.seconds, label: 'Steam off' } : { on: 'jug', seconds: steaming.seconds, label: 'Sink the tip' };
      if (pouring) return { on: pouring.what === 'milk' ? 'jug' : 'water', seconds: pouring.seconds, label: 'Stop' };
      return dosing && { on: 'grinder', seconds: dosing.seconds, label: 'Stop' };
    },
    get milk() { return milk; },
    get poured() { return pouring?.ml ?? 0; },
    // Where steam should rise from, and how much.
    get warm() { return steaming ? { from: jug, amount: 1 } : drink.visible && recipe.coffee ? { from: drink, amount: 1 } : { from: cup, amount: Math.min(1, grams / 20) }; },
    // What is making noise now, for sound.js.
    get heard() {
      return {
        grinding: falling.visible, pump: shot !== null || water.visible, flow: shot?.flow ?? 0,
        purging: jet.visible, pouring: liquid.visible || water.visible, steam: steaming && { deep: steaming.deep, air: milk.air },
      };
    },
    get dose() { return dose; },
    get grams() { return grams; },
    get time() { return time; },

    update(dt) {
      const step = Math.min(dt, .1) * bar.rate; // a hidden tab pauses instead of skipping ahead
      for (const j of [...jobs]) {
        j.t += step * 1000;
        const k = j.ms ? Math.min(1, j.t / j.ms) : 1;
        j.step(k);
        if (k === 1) { jobs = jobs.filter((x) => x !== j); j.done(); }
      }
      if (dosing) {
        dosing.seconds += step;
        dose = Math.min(24, dose + step * 2.2);
        falling.rotation.y += step * 14;
        heap(dose);
      }
      if (steaming) steamStep(step);
      if (pouring) pourStep(step);
      pressure += (bars - pressure) * Math.min(1, step * 1.6);
      needle.rotation.z = THREE.MathUtils.degToRad(135 - 270 * pressure / 15);
      if (shot) {
        time = shot.seconds += step;
        const next = gramsAt(shot.seconds, shot.grind, shot.best, shot.prep);
        shot.flow = step ? (next - grams) / step : 0;
        grams = Math.min(next, shot.stopAt);
        fillCup(cup, grams);
        scale.userData.show(grams, shot.seconds);
        if (grams >= shot.stopAt) bar.stopShot();
      }
      pour();
    },

    // Puts everything back and drops whatever was happening.
    reset() {
      jobs = []; shot = dosing = steaming = pouring = null; bars = dose = 0; bar.rate = 1;
      place(jug, JUG_HOME); place(drink, DRINK);
      scale.add(cup); cup.position.set(0, .015, .005); cup.rotation.set(0, -.6, 0);
      swing(0); tap.rotation.y = steamKnob.rotation.z = waterKnob.rotation.z = 0;
      liquid.visible = jet.visible = cloth.visible = drink.visible = false;
      bar.freshMilk(); bar.setHeat(93);
      place(needles, needlesHome); clumps.visible = false; bar.setClumps(0); bar.setBeans('medium');
      place(portafilter, GROUP); place(tamper, tamperHome); place(scale, CUP_HOME);
      grounds.visible = water.visible = falling.visible = false;
      lever.rotation.y = .1;
      bar.emptyCup();
      pour();
    },
    emptyCup() { grams = time = 0; fillCup(cup, 0); scale.userData.show(0, 0); },

    setGrind(n, ms = 0) { // dial marks are 6 degrees apart; the first sits 3 degrees round
      return turn(dial, 'y', -THREE.MathUtils.degToRad(n * 6 + 3), ms);
    },
    setHeat: (degrees) => machine.userData.showHeat(degrees),
    async takeOut() {
      hit('lock');
      await turn(portafilter, 'y', -.7, 450);
      await move(portafilter, 1500, [0, .2, -.1, -.6], [-.08, .2, .1, -.3], [-.38, .2, .03, 0], [FORK[0], .175, FORK[2] + .05, .1], FORK);
    },
    setBeans(roast) { // the beans are already tinted medium, so tint them by the difference
      const to = new THREE.Color(ROAST[roast]), from = new THREE.Color(ROAST.medium);
      hopper.material.color.setRGB(to.r / from.r, to.g / from.g, to.b / from.b);
    },
    async grind(to = 18) {
      falling.visible = true;
      await tween(2800, (k) => { dose = k * to; heap(dose); falling.rotation.y = k * 40; });
      falling.visible = false;
    },
    // Grinding by hand: runs until stopped.
    startGrind() { dosing = { seconds: 0 }; falling.visible = true; },
    stopGrind() { dosing = null; falling.visible = false; },
    addCoffee(g) { const from = dose; return tween(350, (k) => { dose = Math.max(0, from + g * k); heap(dose); }); },
    toMat: () => move(portafilter, 1000, [FORK[0], .17, -.08, .1], MAT),
    // Leaves this many lumps on top of the coffee.
    setClumps(n) { clumps.children.forEach((c, i) => { c.visible = i < n; }); },
    async stir(left) {
      const [x, , z] = MAT;
      await move(needles, 800, [-.28, .17, .08, 0], [x, .15, z, 0], [x, .088, z, 0]);
      await tween(1500, (k) => {
        const a = k * Math.PI * 6, r = .014 * Math.sin(k * Math.PI);
        needles.position.x = x + Math.cos(a) * r; needles.position.z = z + Math.sin(a) * r;
        if (k > .6) bar.setClumps(left);
      });
      await move(needles, 800, [x, .15, z, 0], [-.28, .17, .08, 0], needlesHome);
    },
    // Tamping by hand: hold it over the basket, tilt it, press.
    async holdTamper(degrees) {
      const [x, , z] = MAT;
      await move(tamper, 1200, [-.24, .13, .06, 0], [x, .15, z, 0], [x, .087, z, 0]);
      await turn(tamper, 'z', THREE.MathUtils.degToRad(degrees), 250);
    },
    tiltTamper(degrees) { tamper.rotation.z = THREE.MathUtils.degToRad(degrees); },
    async pressTamper() {
      const [x, , z] = MAT, tilt = tamper.rotation.z;
      await Promise.all([move(tamper, 550, [x, .067, z, 0]), tween(550, (k) => { mound.scale.y = 1 - k * .5; })]);
      mound.visible = clumps.visible = false;
      bed.rotation.z = tilt;
      hit('tamp');
      await move(tamper, 500, [x, .15, z, 0]);
      await Promise.all([turn(tamper, 'z', 0, 400), move(tamper, 500, tamperHome)]);
    },
    async tamp() {
      const [x, , z] = MAT;
      await Promise.all([
        bar.toMat(),
        move(tamper, 1000, [-.24, .13, .06, 0], [-.22, .11, .06, 0]),
      ]);
      await move(tamper, 600, [x, .15, z, 0], [x, .083, z, 0]);
      await Promise.all([move(tamper, 550, [x, .067, z, .8]), tween(550, (k) => { mound.scale.y = 1 - k * .5; })]);
      mound.visible = clumps.visible = false;
      hit('tamp');
      await move(tamper, 700, [x, .15, z, .4], tamperHome);
    },
    async flush() {
      hit('click');
      await turn(lever, 'y', .95, 200);
      water.visible = true;
      await tween(2000);
      water.visible = false;
      await turn(lever, 'y', .1, 200);
    },
    async lockIn() {
      await move(portafilter, 1200, [-.3, .19, .1, -.4], [-.06, .2, .08, -.7], [0, .205, -.1, -.7], [0, .236, -.12, -.7]);
      await turn(portafilter, 'y', 0, 450);
      hit('lock');
    },
    async cupUnder() {
      bar.emptyCup();
      await move(scale, 1200, [.15, .12, .16, -.1], [.02, .115, .05, 0], CUP_TRAY);
      hit('clink');
    },
    async serve() { await move(scale, 1200, [.02, .115, .05, 0], [.15, .12, .16, -.1], CUP_HOME); hit('clink'); },

    // Resolves with { grams, seconds } when stopped, or at `stopAt`.
    startShot(grind, best, stopAt = FULL, prep = {}) {
      bars = 9;
      hit('click');
      turn(lever, 'y', .95, 200);
      return new Promise((done) => { shot = { grind, best, stopAt, prep, seconds: 0, flow: 0, done }; });
    },
    stopShot() {
      const { done, seconds } = shot;
      shot = null; bars = 0;
      hit('click');
      turn(lever, 'y', .1, 200);
      done({ grams, seconds });
    },
    async clean() {
      const { x, z } = knockBox.position;
      await turn(portafilter, 'y', -.7, 350);
      await move(portafilter, 1300, [0, .2, -.09, -.7], [-.1, .2, .1, -.4], [x + .04, .24, z, 0], [x, .2, z, 0]);
      await turn(portafilter, 'z', Math.PI, 350);
      for (let i = 0; i < 2; i++) {
        await move(portafilter, 130, [x, .115, z, 0]);
        hit('knock');
        grounds.visible = false; dose = 0;
        await move(portafilter, 160, [x, .16, z, 0]);
      }
      await turn(portafilter, 'z', 0, 300);
      await Promise.all([bar.flush(), move(portafilter, 1100, [x + .1, .22, z + .02, -.2], [-.12, .2, .12, -.6])]);
      bar.setClumps(0);
      await bar.lockIn();
    },
    // Milk. `ml` is how much cold milk goes in the jug.
    freshMilk(ml = JUG_ML) { milk = COLD_MILK; jugMl = ml; showJug(); },
    async purge() {
      await turn(steamKnob, 'z', -1.2, 200);
      jet.position.copy(wandTip()); jet.position.y -= .05; jet.visible = true;
      await tween(900, (k) => { jet.scale.set(1 + Math.sin(k * 60) * .15, 1, 1 + Math.cos(k * 50) * .15); });
      jet.visible = false;
      await turn(steamKnob, 'z', 0, 200);
    },
    async toWand() {
      await tween(500, (k) => swing(smootherstep(k, 0, 1)));
      const { x, y, z } = wandTip(), level = jug.getObjectByName('milk').position.y, up = y - COUNTER;
      await move(jug, 1300, [.42, .13, -.04, -.3], [x + .03, .03, z + .06, 0], [x, up - .115, z, 0], [x, up - level + .005, z, 0]);
    },
    // Resolves with the milk when the steam goes off. `sinkAt` (percent grown) and `stopAt` (degrees) run it by itself.
    startSteam({ sinkAt = Infinity, stopAt = 80 } = {}) {
      turn(steamKnob, 'z', -1.2, 200);
      return new Promise((done) => { steaming = { seconds: 0, deep: false, depth: .005, sinkAt, stopAt, done }; });
    },
    sinkTip() { steaming.deep = true; steaming.seconds = 0; },
    stopSteam() {
      const { done } = steaming;
      steaming = null;
      turn(steamKnob, 'z', 0, 200);
      done(milk);
    },
    async wipe() {
      const { x, z } = jug.position;
      await move(jug, 1200, [x, .03, z, 0], [x + .06, .04, z + .08, -.2], [.42, .13, -.04, -.4], JUG_HOME);
      const { x: tx, y: ty, z: tz } = wandTip();
      cloth.visible = true;
      for (const [a, b] of [[-.01, .05], [.05, -.01]]) await tween(380, (k) => { cloth.position.set(tx - lerp(a, b, k) * .5, ty + lerp(a, b, k), tz); });
      cloth.visible = false;
      await bar.purge();
      await tween(400, (k) => swing(1 - smootherstep(k, 0, 1)));
    },
    async swirl() { // tap out the big bubbles, then keep it moving so it stays one smooth liquid
      const [x, y, z, a] = JUG_HOME;
      for (let i = 0; i < 2; i++) { await move(jug, 180, [x, y + .025, z, a]); await move(jug, 90, JUG_HOME); hit('tap'); }
      await tween(1500, (k) => {
        const w = k * Math.PI * 8, r = .011 * Math.sin(k * Math.PI);
        jug.position.x = x + Math.cos(w) * r; jug.position.z = z + Math.sin(w) * r;
        jug.getObjectByName('milk').rotation.y = -w;
      });
      place(jug, JUG_HOME);
    },

    // Drinks. The cup for the drink, `size` times as big as the espresso cup.
    setDrink(size) { recipe = {}; foam = null; drink.scale.setScalar(size); drink.visible = true; place(drink, DRINK); showDrink(); },
    clearDrink() { drink.visible = false; },
    async chocolate(ml) {
      const [x, , z] = DRINK;
      await tween(1200, (k) => { recipe.chocolate = ml * k; showDrink(); fall(from.set(x + .004, COUNTER + .4, z), .0022, 0x2a1208); });
      liquid.visible = false;
    },
    async underTap() {
      await Promise.all([move(drink, 1500, [.15, .15, .2, -.5], [-.12, .15, .1, -1.4], UNDER_TAP), turn(tap, 'y', .6, 600)]);
      hit('clink');
      machine.updateMatrixWorld(true);
    },
    async backFromTap() { await move(drink, 1400, [-.12, .15, .1, -1.2], [.15, .15, .2, -.5], DRINK); hit('clink'); tap.rotation.y = 0; },
    // Tips the espresso from its cup into the drink.
    async tipIn() {
      const [x, , z] = DRINK, h = rimOf(drink), g = grams;
      scene.attach(cup);
      await move(cup, 1000, [.22, .13, .14, .6], [x - .056, h + .05, z, Math.PI]);
      await turn(cup, 'z', 1.15, 450);
      await tween(1400, (k) => {
        recipe.coffee = g * k; showDrink();
        fillCup(cup, g * (1 - k));
        cup.updateMatrixWorld(true);
        fall(cup.localToWorld(from.set(-.034, .055, 0)), .0026 * (1.1 - k * .6), 0x4a220c);
      });
      liquid.visible = false; bar.emptyCup();
      await turn(cup, 'z', 0, 350);
      await move(cup, 900, [.22, .13, .14, .6], [.209, .016, .105, -.8]);
      scale.attach(cup);
    },
    async jugToCup() {
      const [x, , z] = DRINK;
      await move(jug, 1100, [.5, .16, .02, -.2], [x + .112, rimOf(drink) + .05, z, 0]);
    },
    // Pours until stopped. `full` is the amount the drink should get, `shape` how the foam lands.
    startPour(what, { flow, full, shape, stopAt = Infinity }) {
      if (shape) foam = { shape, size: 0 };
      if (what === 'milk') turn(jug, 'z', 1.05, 350); else turn(waterKnob, 'z', 1.2, 200);
      return new Promise((done) => { pouring = { what, flow, full, stopAt, ml: 0, seconds: 0, done }; });
    },
    stopPour() {
      const { what, ml, done } = pouring;
      pouring = null; liquid.visible = false;
      if (what === 'milk') turn(jug, 'z', 0, 300); else turn(waterKnob, 'z', 0, 200);
      done(ml);
    },
    jugHome: () => move(jug, 1000, [.5, .16, .02, -.4], JUG_HOME),

    // The routine up to a shot that is ready to start, done for you.
    async prepare(dose) {
      await bar.takeOut(); await bar.grind(dose); await bar.tamp(); await bar.lockIn(); await bar.cupUnder();
    },
  };
  bar.reset();
  return bar;
}
