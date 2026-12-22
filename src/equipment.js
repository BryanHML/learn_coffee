// Coffee equipment. Each function returns a group standing at y = 0 and facing +z.
// Parts that will move in the lessons are separate, named objects.
import * as THREE from 'three';
import { mat, add, box, lathe, cyl, tube, beans, canvasTexture } from './kit.js';

const named = (object, name) => { object.name = name; return object; };

function gauge(max, value, unit) {
  const g = new THREE.Group();
  const face = canvasTexture(512, 512, (c, w) => {
    c.fillStyle = '#f7f3e8'; c.fillRect(0, 0, w, w); c.translate(w / 2, w / 2);
    c.fillStyle = c.strokeStyle = '#1b1917'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 0; i <= max * 5; i++) {
      const a = (-225 + 270 * i / (max * 5)) * Math.PI / 180, major = i % 5 === 0;
      c.lineWidth = major ? 7 : 3;
      c.beginPath(); c.moveTo(Math.cos(a) * 218, Math.sin(a) * 218);
      c.lineTo(Math.cos(a) * (major ? 182 : 198), Math.sin(a) * (major ? 182 : 198)); c.stroke();
      if (major && (max < 6 || i % 15 === 0)) { c.font = '600 46px "Segoe UI", sans-serif'; c.fillText(i / 5, Math.cos(a) * 144, Math.sin(a) * 144); }
    }
    c.font = '34px "Segoe UI", sans-serif'; c.fillText(unit, 0, 92);
  });
  add(g, cyl(.026, .012, mat.chrome)).rotation.x = Math.PI / 2;
  add(g, new THREE.Mesh(new THREE.CircleGeometry(.0225, 48), new THREE.MeshStandardMaterial({ map: face, roughness: .5 })), 0, 0, .0065, { cast: false });
  const needle = named(new THREE.Group(), 'needle');
  add(needle, box(.0012, .021, .0006, new THREE.MeshStandardMaterial({ color: 0xb3261e })), 0, .007, 0, { cast: false });
  needle.position.z = .0075;
  needle.rotation.z = THREE.MathUtils.degToRad(135 - 270 * value / max);
  g.add(needle);
  add(g, cyl(.0025, .002, mat.black), 0, 0, .008).rotation.x = Math.PI / 2;
  return g;
}

function handle(length) {
  const l = length;
  return lathe([[0, 0], [.0095, 0], [.011, .006], [.0105, l * .25], [.014, l * .62], [.0148, l * .85], [.011, l * .97], [0, l]],
    mat.handleWood, { bevel: .004, seg: 40 });
}

// Portafilter: the handled basket that holds the ground coffee. The origin is the centre of its rim.
export function portafilter() {
  const g = named(new THREE.Group(), 'portafilter');
  add(g, lathe([[0, -.043], [.024, -.041], [.034, -.032], [.034, -.017], [.036, -.014], [.036, 0], [.0295, 0], [.0295, -.006]], mat.chrome));
  add(g, lathe([[.0295, 0], [.0285, -.024], [0, -.025]], mat.steel), 0, 0, 0, { cast: false });
  for (const s of [-1, 1]) add(g, box(.012, .006, .016, mat.chrome, { r: .002 }), s * .038, -.006, 0);
  add(g, cyl(.009, .012, mat.chrome), 0, -.046, 0);
  for (const s of [-1, 1]) add(g, tube([[0, -.047, 0], [s * .009, -.05, 0], [s * .015, -.055, 0], [s * .016, -.062, 0]], .0052, mat.chrome));
  const arm = new THREE.Group();
  arm.position.set(0, -.02, .031); arm.rotation.x = Math.PI / 2 + .13;
  add(arm, lathe([[0, 0], [.0085, 0], [.0075, .02], [.0095, .034], [0, .034]], mat.chrome));
  add(arm, handle(.115), 0, .033, 0);
  g.add(arm);

  // Ground coffee: a loose mound, or a flat bed once tamped
  const soil = canvasTexture(128, 128, (c, w) => {
    c.fillStyle = '#5a3a24'; c.fillRect(0, 0, w, w);
    for (let i = 0; i < 5000; i++) { c.fillStyle = Math.random() < .5 ? 'rgba(25,12,5,.5)' : 'rgba(140,96,62,.4)'; c.fillRect(Math.random() * w, Math.random() * w, 2, 2); }
  });
  soil.wrapS = soil.wrapT = THREE.RepeatWrapping; soil.repeat.set(5, 2);
  const grounds = named(new THREE.Group(), 'grounds'), m = new THREE.MeshStandardMaterial({ map: soil, roughness: 1 });
  grounds.position.y = -.0235; grounds.visible = false;
  add(grounds, named(lathe([[.028, 0], [.0284, .016], [0, .016]], m), 'bed'), 0, 0, 0, { cast: false });
  add(grounds, named(lathe([[.0284, .012], [.026, .02], [.014, .029], [0, .033]], m, { bevel: .003 }), 'mound'), 0, 0, 0, { cast: false });
  const clumps = named(new THREE.Group(), 'clumps'); // lumps left by the grinder, until they are stirred out
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = .004 + .0021 * i;
    const lump = new THREE.Mesh(new THREE.DodecahedronGeometry(.004 + (i % 3) * .0009, 1), m);
    lump.scale.set(1.15, .75, .9); lump.rotation.y = i;
    add(clumps, lump, Math.cos(a) * r, .0315 - r * .36, Math.sin(a) * r, { cast: false });
  }
  clumps.visible = false;
  grounds.add(clumps);
  g.add(grounds);
  return g;
}

function sidePanel() {
  const s = new THREE.Shape();
  s.moveTo(-.2, .03); s.lineTo(.225, .03); s.quadraticCurveTo(.24, .03, .24, .045); s.lineTo(.24, .088);
  s.quadraticCurveTo(.24, .1, .225, .1); s.lineTo(.05, .108); s.quadraticCurveTo(.012, .112, .012, .15);
  s.lineTo(.012, .215); s.quadraticCurveTo(.012, .25, .045, .254); s.lineTo(.098, .26); s.quadraticCurveTo(.11, .262, .11, .275);
  s.lineTo(.11, .385); s.quadraticCurveTo(.11, .4, .095, .4); s.lineTo(-.185, .4); s.quadraticCurveTo(-.2, .4, -.2, .385); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: .009, bevelThickness: .002, bevelSize: .002, bevelSegments: 4, curveSegments: 16 });
  return new THREE.Mesh(geo.rotateY(-Math.PI / 2), mat.steel); // shape x becomes z
}

function steamWand(side, length) {
  const g = named(new THREE.Group(), side > 0 ? 'steamWand' : 'waterTap'), l = length;
  add(g, new THREE.Mesh(new THREE.SphereGeometry(.0125, 32, 20), mat.chrome));
  add(g, tube([[0, 0, 0], [side * .004, -.01, .022], [side * .012, -l * .35, .042], [side * .024, -l, .062]], .0042, mat.chrome));
  add(g, lathe([[0, 0], [.0035, 0], [.0062, .006], [.0062, .018], [.004, .021], [0, .021]], mat.chrome, { seg: 32 }), side * .0245, -l - .012, .0625);
  if (side > 0) add(g, lathe([[.0044, 0], [.0075, .002], [.0075, .036], [.0044, .038]], mat.rubber, { seg: 32 }), side * .0165, -l * .66, .0525).rotation.set(-.12, 0, .12);
  return g;
}

function knob(name) {
  const g = named(new THREE.Group(), name);
  add(g, cyl(.008, .024, mat.chrome), 0, 0, .012).rotation.x = Math.PI / 2;
  add(g, lathe([[0, 0], [.017, 0], [.0195, .004], [.0195, .018], [.016, .022], [0, .022]], mat.handleWood, { bevel: .002 }), 0, 0, .022).rotation.x = Math.PI / 2;
  add(g, cyl(.006, .002, mat.brass), 0, 0, .0445).rotation.x = Math.PI / 2;
  return g;
}

export function espressoMachine() {
  const g = named(new THREE.Group(), 'espressoMachine'), W = .34;
  for (const x of [-.13, .13]) for (const z of [-.16, .19]) add(g, lathe([[0, 0], [.017, 0], [.014, .012], [.012, .032], [0, .032]], mat.rubber), x, 0, z);

  // Body
  add(g, box(W, .066, .43, mat.steel, { r: .006, tile: .5 }), 0, .063, .018);
  add(g, box(W, .17, .2, mat.steel, { r: .004, tile: .5 }), 0, .18, -.095);
  add(g, box(W, .142, .298, mat.steel, { r: .012, tile: .5 }), 0, .327, -.047);
  for (const s of [-1, 1]) add(g, sidePanel(), s * (W / 2 + .004) + .0045);

  // Drip tray: dark basin with a slatted steel grate
  const tray = named(new THREE.Group(), 'dripTray'); g.add(tray);
  add(tray, box(.31, .004, .2, mat.rubber), 0, .097, .125);
  for (let i = 0; i < 23; i++) add(tray, box(.0055, .005, .196, mat.chrome, { r: .002 }), -.148 + i * .01345, .1025, .125);
  for (const z of [.028, .222]) add(tray, box(.31, .006, .007, mat.chrome, { r: .002 }), 0, .1025, z);

  // Group head: where hot water meets the coffee
  add(g, cyl(.031, .07, mat.chrome), 0, .292, .115).rotation.x = Math.PI / 2;
  add(g, lathe([[0, .236], [.036, .236], [.042, .238], [.043, .262], [.039, .266], [.039, .3], [.034, .312], [.03, .318], [.03, .328], [0, .328]], mat.chrome), 0, 0, .15);
  const paddle = named(new THREE.Group(), 'brewPaddle');
  paddle.position.set(0, .328, .15);
  add(paddle, cyl(.02, .012, mat.chrome), 0, .006, 0);
  const lever = handle(.072); lever.rotation.set(Math.PI / 2 - .12, 0, 0);
  add(paddle, lever, 0, .009, .014);
  paddle.rotation.y = .1;
  g.add(paddle);
  const pf = portafilter(); pf.position.set(0, .236, .15); g.add(pf);

  // Controls
  const face = .1045;
  const brew = named(gauge(15, 0, 'bar'), 'brewGauge'); brew.position.set(-.075, .345, face); g.add(brew);
  const boiler = named(gauge(3, 1.2, 'steam bar'), 'steamGauge'); boiler.position.set(.075, .345, face); g.add(boiler);
  const steamKnob = knob('steamKnob'); steamKnob.position.set(.138, .345, .1); g.add(steamKnob);
  const waterKnob = knob('waterKnob'); waterKnob.position.set(-.138, .345, .1); g.add(waterKnob);
  const heat = (c, w, h, degrees) => {
    c.fillStyle = '#0c0b0a'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffb35c'; c.font = '600 62px Consolas, monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`${degrees.toFixed(1)}°`, w / 2, h / 2 + 4);
  };
  const screen = canvasTexture(256, 96, (c, w, h) => heat(c, w, h, 93));
  g.userData.showHeat = (degrees) => { heat(screen.image.getContext('2d'), 256, 96, degrees); screen.needsUpdate = true; };
  add(g, box(.05, .023, .004, mat.black, { r: .0015 }), 0, .378, face - .002);
  add(g, new THREE.Mesh(new THREE.PlaneGeometry(.044, .0165), new THREE.MeshBasicMaterial({ map: screen })), 0, .378, face + .0004, { cast: false });

  const wand = steamWand(1, .125); wand.position.set(.138, .262, .092); g.add(wand);
  const tap = steamWand(-1, .055); tap.position.set(-.138, .262, .092); g.add(tap);

  // Cup warmer on top
  add(g, box(.3, .003, .26, mat.darkMetal), 0, .3995, -.05);
  const rail = [[-.15, -.18], [.15, -.18], [.15, .08], [-.15, .08]];
  rail.forEach(([x, z], i) => {
    add(g, cyl(.004, .034, mat.chrome), x, .416, z);
    const [x2, z2] = rail[(i + 1) % 4];
    add(g, tube([[x, .432, z], [x2, .432, z2]], .0036, mat.chrome));
  });
  for (const [x, z, m] of [[-.09, -.12, mat.ceramic], [0, -.12, mat.ceramic], [.09, -.12, mat.celadon], [-.09, -.02, mat.indigoGlaze], [0, -.02, mat.ceramic], [.09, -.02, mat.ceramic]]) {
    const c = cup(m, false); c.rotation.x = Math.PI; c.position.set(x, .4585, z); c.rotation.y = Math.random() * 6; g.add(c);
  }
  return g;
}

// Espresso cup, about 80 ml.
export function cup(material = mat.ceramic, saucer = true, filled = false) {
  const g = new THREE.Group(), base = saucer ? .006 : 0;
  add(g, lathe([[0, .002], [.017, .002], [.018, 0], [.02, .001], [.028, .016], [.0335, .04], [.035, .0555], [.0335, .057], [.032, .055], [.0305, .04], [.025, .018], [.016, .007], [0, .006]],
    material, { bevel: .002 }), 0, base, 0);
  add(g, tube([[.033, .045, 0], [.047, .046, 0], [.051, .032, 0], [.043, .02, 0], [.0285, .018, 0]], .0034, material), 0, base, 0);
  if (saucer) add(g, lathe([[0, 0], [.03, 0], [.034, .002], [.062, .011], [.063, .013], [.06, .013], [.034, .006], [0, .006]], material, { bevel: .001 }));
  if (filled) {
    const texture = canvasTexture(256, 256, (c, w) => {
      const r = c.createRadialGradient(128, 128, 20, 128, 128, 128);
      r.addColorStop(0, '#b9752f'); r.addColorStop(.75, '#a05f24'); r.addColorStop(1, '#5e2f10');
      c.fillStyle = r; c.fillRect(0, 0, w, w);
      for (let i = 0; i < 1400; i++) {
        c.fillStyle = Math.random() < .5 ? 'rgba(235,180,105,.16)' : 'rgba(70,32,10,.16)';
        c.beginPath(); c.arc(Math.random() * w, Math.random() * w, Math.random() * 3.5, 0, 7); c.fill();
      }
    });
    const top = named(new THREE.Mesh(new THREE.CircleGeometry(.0305, 48), new THREE.MeshPhysicalMaterial({ map: texture, roughness: .5, specularIntensity: .3 })), 'crema');
    top.rotation.x = -Math.PI / 2;
    add(g, top, 0, base + .041, 0, { cast: false });
  }
  return g;
}

// Raises the coffee to the level that weight would reach (1 g is about 1 ml).
const CUP_INSIDE = [[.016, .007], [.025, .018], [.0305, .04], [.032, .055]];
export function fillCup(cup, grams) {
  const crema = cup.getObjectByName('crema'), step = .0002;
  let y = .007, r = .016, ml = 0;
  while (ml < grams && y < .053) {
    const i = CUP_INSIDE.findIndex(([, h]) => h > y), [r0, y0] = CUP_INSIDE[i - 1], [r1, y1] = CUP_INSIDE[i];
    r = r0 + (r1 - r0) * (y - y0) / (y1 - y0);
    ml += Math.PI * r * r * step * cup.scale.x * cup.scale.y * cup.scale.z * 1e6;
    y += step;
  }
  crema.visible = grams > .3;
  crema.position.y = y;
  crema.scale.setScalar(r / .0305);
}

// A milk drink in its cup. Amounts are in ml; `foam` is { shape: 'heart' or 'cap', size: 0 to 1 }.
export function fillDrink(g, { water = 0, chocolate = 0, coffee = 0, milk = 0 }, foam) {
  const total = water + chocolate + coffee + milk, crema = g.getObjectByName('crema'), top = g.getObjectByName('foam');
  fillCup(g, total);
  const paint = crema.material, white = total ? Math.min(1, 1.5 * milk / total) : 0;
  paint.transparent = true;
  paint.opacity = coffee + chocolate + milk ? 1 : .3; // plain water is see-through
  if (chocolate && coffee < 1) paint.color.setRGB(.22, .2, .3);
  else paint.color.setRGB(1 + .55 * white, 1 + 1.7 * white, 1 + 5.5 * white); // the crema picture is brown, so brighten it
  top.position.y = crema.position.y;
  for (const m of top.children) {
    m.visible = foam?.shape === m.name && foam.size > .02;
    if (m.visible) m.scale.set(foam.size, m.name === 'cap' ? .17 * foam.size : 1, foam.size);
  }
}

export function grinder() {
  const g = named(new THREE.Group(), 'grinder');
  add(g, box(.15, .024, .22, mat.black, { r: .008 }), 0, .016, .01);
  add(g, box(.115, .2, .105, mat.black, { r: .02 }), 0, .125, -.035);
  add(g, box(.128, .085, .165, mat.black, { r: .022 }), 0, .258, -.01);
  add(g, lathe([[.018, 0], [.024, .03], [.024, .045], [0, .045]], mat.darkMetal), 0, .182, .05);
  add(g, box(.074, .022, .008, mat.darkMetal), 0, .125, .02);
  for (const s of [-1, 1]) add(g, tube([[s * .024, .125, .016], [s * .03, .125, .045], [s * .03, .127, .085]], .004, mat.chrome));
  add(g, lathe([[0, 0], [.044, 0], [.046, .003], [.046, .008], [0, .008]], mat.darkMetal), 0, .028, .065);

  // Grind dial: finer to the left, coarser to the right
  const dial = named(new THREE.Group(), 'grindDial'); dial.position.set(0, .3, -.01);
  const ticks = canvasTexture(2048, 96, (c, w, h) => {
    c.fillStyle = '#c9c7c2'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d1b19'; c.textAlign = 'center'; c.font = '600 40px "Segoe UI", sans-serif';
    for (let i = 0; i < 60; i++) { const x = (i + .5) * w / 60; c.fillRect(x - 2, 0, 4, i % 5 ? 20 : 36); if (i % 5 === 0) c.fillText(i, x, 80); }
  });
  add(dial, lathe([[0, 0], [.058, 0], [.058, .026], [0, .026]], mat.steel));
  add(dial, new THREE.Mesh(new THREE.CylinderGeometry(.0584, .0584, .021, 96, 1, true), new THREE.MeshStandardMaterial({ map: ticks, metalness: .6, roughness: .4 })), 0, .013, 0, { cast: false });
  g.add(dial);
  add(g, box(.003, .012, .003, mat.brass, { r: .001 }), 0, .297, .0725);

  // Hopper with beans
  add(g, lathe([[.04, .326], [.046, .335], [.078, .41], [.08, .48]], mat.glass), 0, 0, -.01, { cast: false });
  add(g, lathe([[0, 0], [.083, 0], [.083, .01], [.076, .015], [0, .015]], mat.black), 0, .48, -.01);
  add(g, lathe([[0, .33], [.04, .333], [.07, .405], [0, .412]], new THREE.MeshStandardMaterial({ color: 0x2c180d, roughness: .8 })), 0, 0, -.01);
  add(g, named(beans(800, 0x5c3a22, (i) => {
    const a = Math.random() * 6.28;
    if (i < 300) { const r = Math.sqrt(Math.random()) * .068; return [Math.cos(a) * r, .412 + Math.random() * .008, Math.sin(a) * r - .01]; }
    const y = .338 + Math.random() * .07, r = .0385 + (y - .335) * .42;
    return [Math.cos(a) * r, y, Math.sin(a) * r - .01];
  }), 'hopperBeans'));
  add(g, cyl(.007, .006, mat.brass), .04, .262, .073).rotation.x = Math.PI / 2;
  return g;
}

export function beanJar(color, title, note) {
  const g = named(new THREE.Group(), `beans${title.split(' ')[0]}`);
  add(g, lathe([[0, 0], [.05, 0], [.054, .004], [.054, .145], [.05, .15]], mat.glass), 0, 0, 0, { cast: false });
  add(g, lathe([[0, .004], [.046, .004], [.046, .108], [0, .11]], new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(.4), roughness: .9 })));
  add(g, beans(850, color, (i) => {
    const a = Math.random() * 6.28;
    if (i < 200) { const r = Math.sqrt(Math.random()) * .047; return [Math.cos(a) * r, .111 + Math.random() * .006, Math.sin(a) * r]; }
    return [Math.cos(a) * .0475, .008 + Math.random() * .104, Math.sin(a) * .0475];
  }));
  add(g, lathe([[0, .148], [.054, .148], [.056, .152], [.056, .17], [.053, .174], [0, .174]], mat.handleWood, { bevel: .002 }));
  const label = canvasTexture(512, 300, (c, w, h) => {
    c.fillStyle = '#efe5d0'; c.fillRect(0, 0, w, h); c.fillStyle = '#2b1d13'; c.textAlign = 'center';
    c.font = '600 78px Georgia, serif'; c.fillText(title, w / 2, 130);
    c.font = '46px Georgia, serif'; c.fillText(note, w / 2, 220);
  });
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(.0547, .0547, .055, 32, 1, true, -.86, 1.72), new THREE.MeshStandardMaterial({ map: label, roughness: .9 })), 0, .058, 0, { cast: false });
  return g;
}

export function tamperOnMat() {
  const g = new THREE.Group();
  add(g, box(.17, .007, .13, mat.rubber, { r: .003 }), 0, .0035, 0);
  const t = named(new THREE.Group(), 'tamper'); t.position.set(.035, .007, -.01); g.add(t);
  add(t, lathe([[0, 0], [.029, 0], [.029, .008], [.024, .011], [.009, .016], [.0085, .026], [0, .026]], mat.chrome));
  add(t, lathe([[0, .026], [.0105, .026], [.0095, .04], [.016, .062], [.0175, .074], [.012, .084], [0, .086]], mat.handleWood, { bevel: .004 }));
  return g;
}

// Needle tool for stirring clumps out of the grounds, standing in its holder.
export function needleTool() {
  const g = new THREE.Group(), t = named(new THREE.Group(), 'needles');
  add(g, lathe([[0, 0], [.021, 0], [.021, .006], [.0165, .009], [.0165, .03], [.0145, .03], [.0145, .008], [0, .008]], mat.darkWood));
  add(t, lathe([[0, .034], [.013, .034], [.0145, .038], [.0125, .05], [.0145, .072], [.012, .08], [0, .081]], mat.handleWood, { bevel: .002 }));
  add(t, cyl(.0135, .003, mat.brass), 0, .034, 0);
  for (let i = 0; i < 7; i++) { // the last one is in the middle
    const a = i * Math.PI / 3, r = i < 6 ? .0085 : 0;
    add(t, cyl(.0005, .034, mat.chrome), Math.cos(a) * r, .017, Math.sin(a) * r);
  }
  t.position.y = .009; g.add(t);
  return g;
}

export function scale() {
  const g = named(new THREE.Group(), 'scale');
  add(g, box(.13, .012, .15, mat.black, { r: .004 }), 0, .007, 0);
  add(g, box(.12, .003, .105, mat.darkMetal, { r: .001 }), 0, .0135, -.018);
  let shown = '';
  const draw = (c, w, h, grams, seconds) => {
    c.fillStyle = '#0a0a0a'; c.fillRect(0, 0, w, h); c.fillStyle = '#e9f2f5'; c.font = '600 34px Consolas, monospace'; c.textBaseline = 'middle';
    c.textAlign = 'left'; c.fillText(`${grams.toFixed(1)} g`, 14, h / 2 + 3);
    c.textAlign = 'right'; c.fillText(`${Math.floor(Math.round(seconds) / 60)}:${String(Math.round(seconds) % 60).padStart(2, '0')}`, w - 14, h / 2 + 3);
  };
  const read = canvasTexture(256, 64, (c, w, h) => draw(c, w, h, 0, 0));
  g.userData.show = (grams, seconds) => {
    const next = grams.toFixed(1) + Math.round(seconds);
    if (next === shown) return;
    shown = next;
    draw(read.image.getContext('2d'), 256, 64, grams, seconds);
    read.needsUpdate = true;
  };
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(.1, .025), new THREE.MeshBasicMaterial({ map: read }));
  screen.rotation.x = -Math.PI / 2;
  add(g, screen, 0, .0134, .055, { cast: false });
  return g;
}

export function milkJug() {
  const g = named(new THREE.Group(), 'milkJug');
  const body = lathe([[0, 0], [.04, 0], [.043, .004], [.044, .02], [.041, .055], [.034, .082], [.036, .1], [.0348, .1], [.0328, .082], [.0398, .055], [.0428, .02], [0, .004]], mat.polished, { bevel: .003, seg: 96 });
  const p = body.geometry.attributes.position; // pull the rim out into a pouring spout
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), lift = THREE.MathUtils.smoothstep(y, .06, .1);
    const front = Math.exp(-((Math.atan2(z, -x) / .3) ** 2));
    p.setXYZ(i, x * (1 + lift * front * .42), y + lift * front * .009, z);
  }
  body.geometry.computeVertexNormals();
  add(g, body);
  add(g, tube([[.034, .088, 0], [.062, .092, 0], [.074, .07, 0], [.066, .035, 0], [.043, .022, 0]], .0045, mat.polished));
  const silk = canvasTexture(256, 256, (c, w) => {
    c.fillStyle = '#fbf6ea'; c.fillRect(0, 0, w, w); c.lineCap = 'round';
    for (let i = 0; i < 26; i++) { // faint swirls, so you can see it turn
      const r = 10 + i * 4.6, a = i * 2.4;
      c.strokeStyle = `rgba(196,178,146,${.12 + (i % 3) * .08})`; c.lineWidth = 2 + i % 4;
      c.beginPath(); c.arc(w / 2, w / 2, r, a, a + 1.9); c.stroke();
    }
  });
  const froth = canvasTexture(256, 256, (c, w) => {
    c.clearRect(0, 0, w, w);
    for (let i = 0; i < 420; i++) {
      const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * w * .47, r = 2 + Math.random() ** 3 * 13;
      c.beginPath(); c.arc(w / 2 + Math.cos(a) * d, w / 2 + Math.sin(a) * d, r, 0, 7);
      c.fillStyle = 'rgba(255,253,247,.75)'; c.fill(); c.strokeStyle = 'rgba(160,142,112,.6)'; c.lineWidth = 1.5; c.stroke();
    }
  });
  const milk = named(new THREE.Group(), 'milk'), disc = new THREE.CircleGeometry(.0398, 64).rotateX(-Math.PI / 2);
  add(milk, new THREE.Mesh(disc, new THREE.MeshPhysicalMaterial({ map: silk, roughness: .28, clearcoat: .5 })), 0, 0, 0, { cast: false });
  const bubbles = named(new THREE.Mesh(disc, new THREE.MeshStandardMaterial({ map: froth, transparent: true, roughness: .6 })), 'bubbles');
  add(milk, bubbles, 0, .0004, 0, { cast: false });
  g.add(milk);
  fillJug(g, 180);
  return g;
}

// Milk level in the jug, and how much of the top is big bubbles (0 to 1).
export function fillJug(jug, ml, bubbles = 0) {
  const milk = jug.getObjectByName('milk'), y = .004 + ml / 5300;
  milk.position.y = y;
  milk.scale.setScalar(y < .055 ? 1.04 : 1.04 - (y - .055) * 7.6); // the jug narrows near the top
  milk.getObjectByName('bubbles').material.opacity = bubbles;
}

// The cup a milk drink is built in. `foam` is what sits on top at the end: a heart, or a thick white cap.
export function drinkCup() {
  const g = cup(mat.ceramic, false, true), s = new THREE.Shape();
  s.moveTo(0, -.017); s.bezierCurveTo(-.006, -.009, -.019, -.004, -.018, .006); s.bezierCurveTo(-.017, .016, -.004, .016, 0, .007);
  s.bezierCurveTo(.004, .016, .017, .016, .018, .006); s.bezierCurveTo(.019, -.004, .006, -.009, 0, -.017);
  const white = new THREE.MeshStandardMaterial({ color: 0xfdf8ec, roughness: .55 });
  const heart = named(new THREE.Mesh(new THREE.ShapeGeometry(s, 24).rotateX(-Math.PI / 2), white), 'heart');
  const cap = named(new THREE.Mesh(new THREE.SphereGeometry(.0288, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), white), 'cap');
  for (const m of [heart, cap]) { m.position.y = .0006; m.visible = false; }
  const top = named(new THREE.Group(), 'foam'); top.add(heart, cap); g.add(top);
  return g;
}

export function milkBottle() {
  const g = named(new THREE.Group(), 'milkBottle');
  add(g, lathe([[0, 0], [.036, 0], [.04, .005], [.04, .115], [.034, .14], [.021, .165], [.02, .19], [.023, .193], [.023, .202]], mat.glass, { bevel: .004 }), 0, 0, 0, { cast: false });
  add(g, lathe([[0, .003], [.0365, .003], [.0378, .01], [.0378, .114], [.032, .138], [0, .139]], mat.milk, { bevel: .003 }));
  add(g, cyl(.0225, .008, mat.brass), 0, .205, 0);
  return g;
}

export function knockBox() {
  const g = named(new THREE.Group(), 'knockBox');
  add(g, lathe([[0, 0], [.05, 0], [.054, .005], [.056, .095], [.053, .097], [.05, .094], [.049, .01], [0, .008]], mat.black));
  add(g, cyl(.008, .104, mat.rubber), 0, .078, 0).rotation.z = Math.PI / 2;
  return g;
}

export function tray() {
  const g = new THREE.Group();
  add(g, box(.34, .012, .22, mat.darkWood, { r: .005 }), 0, .008, 0);
  for (const s of [-1, 1]) { add(g, box(.34, .018, .01, mat.darkWood), 0, .014, s * .105); add(g, box(.01, .018, .21, mat.darkWood), s * .165, .014, 0); }
  return g;
}
