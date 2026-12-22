import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildCafe, COUNTER } from './cafe.js';
import { mat, canvasTexture, loading } from './kit.js';
import * as kit from './equipment.js';
import { createBar } from './bar.js';
import { createPigs } from './pig.js';
import { createSound } from './sound.js';
import { createLessons } from './lessons.js';

const progress = window.progress; // the loading bar in index.html
progress(20);

const context = await graphics; // from index.html
const renderer = new THREE.WebGLRenderer({ canvas: context?.canvas, context });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
// Shadows are redrawn only while something on the counter moves (see frame).
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
document.body.prepend(renderer.domElement);
// After a graphics card reset the pictures are gone (kit.js frees its copies), so load them again.
renderer.domElement.addEventListener('webglcontextrestored', () => location.reload());
renderer.domElement.setAttribute('role', 'img');
renderer.domElement.setAttribute('aria-label', '3D view of an espresso machine on a café counter, with rice fields, a river and a castle outside the window');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xbcd0e2);
const camera = new THREE.PerspectiveCamera(42, 1, .03, 60);
const cafe = buildCafe(scene);

const put = (object, x, z, turn = 0, y = 0) => {
  object.position.set(x, COUNTER + y, z);
  object.rotation.y = turn;
  scene.add(object);
  return object;
};
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const cup = kit.cup(mat.ceramic, false, true);
cup.scale.y = .85; // short enough to fit under the spouts on a scale
const machine = put(kit.espressoMachine(), 0, -.27), grinder = put(kit.grinder(), -.42, -.27, .12);
const knockBox = put(kit.knockBox(), -.56, .08), tamperMat = put(kit.tamperOnMat(), -.36, .06, -.08);
const needleTool = put(kit.needleTool(), -.23, .1);
const scale = put(kit.scale(), .21, .1);
const jug = put(kit.milkJug(), 0, 0), drink = put(kit.drinkCup(), 0, 0);
const sound = createSound(document.getElementById('sound'));
const bar = createBar(scene, { machine, grinder, tamperMat, needleTool, scale, cup, knockBox, jug, drink }, calm, sound.hit);
put(kit.beanJar(0x8f6840, 'Light', 'bright, fruity'), -1.02, -.33, .25);
put(kit.beanJar(0x5a3822, 'Medium', 'sweet, balanced'), -.88, -.27, .2);
put(kit.beanJar(0x2b1b13, 'Dark', 'bold, smoky'), -.74, -.33, .15);
put(kit.tray(), .56, -.18, -.1);
put(kit.milkBottle(), .63, -.22, 0, .014);
put(kit.cup(mat.indigoGlaze), .4, .1, -.5);
put(kit.cup(mat.celadon), .86, .02, .4);
const pigs = createPigs(COUNTER);
scene.add(pigs.object);

// Steam curling off a cup of espresso.
const puff = canvasTexture(128, 128, (g) => {
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
});
const steam = Array.from({ length: 7 }, (_, i) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false }));
  s.userData.phase = i / 7;
  scene.add(s);
  return s;
});
const rim = new THREE.Vector3();
function updateSteam(t) {
  const { from, amount } = bar.warm;
  from.getWorldPosition(rim);
  for (const s of steam) {
    const k = (t * .22 + s.userData.phase) % 1;
    s.position.set(Math.sin(t * .9 + s.userData.phase * 9) * .012 * k, k * .13, k * .03).add(rim);
    s.position.y += .045;
    s.scale.setScalar(.025 + k * .06);
    s.material.opacity = Math.sin(k * Math.PI) * .16 * amount;
  }
}

// Camera stations: [button, camera position, look-at point].
const VIEWS = [
  ['Café', [-.72, 1.52, 1.6], [.02, 1.43, -.3]],
  ['Beans', [-1.02, 1.3, .42], [-.86, 1.06, -.28]],
  ['Grinder', [-.28, 1.38, .5], [-.42, 1.17, -.25]],
  ['Machine', [.2, 1.32, .52], [0, 1.17, -.2]],
  ['Milk', [.5, 1.32, .5], [.46, 1.05, -.18]],
  ['Window', [.12, 1.58, .6], [.32, 1.68, -1]],
];
const controls = new OrbitControls(camera, renderer.domElement);
Object.assign(controls, {
  enableDamping: true, dampingFactor: .08, enablePan: false, minDistance: .3, maxDistance: 2.4,
  minAzimuthAngle: -.85, maxAzimuthAngle: .75, minPolarAngle: .45, maxPolarAngle: 1.62, rotateSpeed: .5, zoomSpeed: .6,
});
let glide = null;
const nav = document.getElementById('views');
const buttons = VIEWS.map(([name], i) => {
  const b = document.createElement('button');
  b.textContent = name;
  b.onclick = () => goTo(i, calm.matches ? 0 : 1400);
  nav.append(b);
  return b;
});
function goTo(i, ms) {
  buttons.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  glideTo(VIEWS[i][1], VIEWS[i][2], ms);
}
function glideTo(position, target, ms) {
  glide = { start: performance.now(), ms, p0: camera.position.clone(), t0: controls.target.clone(), p1: new THREE.Vector3(...position), t1: new THREE.Vector3(...target) };
}
controls.addEventListener('start', () => { glide = null; });

// Close-ups used in the lessons.
const WORK = {
  work: [[-.16, 1.6, 1.0], [-.2, 1.1, -.08]],
  grinder: [[-.3, 1.4, .55], [-.4, 1.13, -.16]],
  tamp: [[-.3, 1.38, .62], [-.37, 1.05, .02]],
  level: [[-.392, 1.115, .42], [-.392, 1.05, .045]], // straight on, to judge a level tamp
  basket: [[-.36, 1.27, .23], [-.385, 1.03, .045]],
  beans: [[-.82, 1.36, .5], [-.72, 1.09, -.25]],
  machine: [[.16, 1.36, .62], [-.03, 1.16, -.1]],
  pour: [[.27, 1.33, .24], [.01, 1.13, -.11]],
  spout: [[.13, 1.2, .24], [0, 1.105, -.1]], // close enough to compare the two streams
  cup: [[.3, 1.32, .5], [.17, 1.01, .06]],
  steam: [[.42, 1.42, .16], [.25, 1.1, -.16]],
  jug: [[.36, 1.46, -.01], [.25, 1.1, -.16]], // looking down into the milk
  milk: [[.56, 1.38, .32], [.45, 1.02, -.12]],
  drink: [[.4, 1.34, .5], [.36, 1.02, .17]],
  tap: [[-.02, 1.34, .5], [-.06, 1.12, -.1]],
  heat: [[.05, 1.36, .42], [0, 1.24, -.15]],
  knock: [[-.4, 1.5, .8], [-.36, 1.08, -.02]],
};
function look(name) {
  const [position, target] = WORK[name], away = THREE.MathUtils.clamp(1.7 / camera.aspect, 1, 1.6); // step back on narrow screens
  glideTo(position.map((v, i) => target[i] + (v - target[i]) * away), target, calm.matches ? 0 : 1100);
}
let teaching = false;
const lessons = createLessons({
  bar, look,
  onLesson(on) {
    teaching = on;
    document.body.classList.toggle('teaching', on);
    cafe.showPetals(!on); // a still background while you work
    resize();
    if (!on) goTo(0, calm.matches ? 0 : 1400);
  },
});

const ray = new THREE.Raycaster(), down = new THREE.Vector2();
const aim = (e) => ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera);

// The pig under the pointer, if any: on it, or close enough for something so small, and nothing hides it.
const heart = new THREE.Vector3();
function pigUnder() {
  const gap = (pig) => ray.ray.distanceToPoint(heart.copy(pig.position).setY(pig.position.y + .035));
  const pig = pigs.all.reduce((a, b) => (gap(a) <= gap(b) ? a : b));
  if (gap(pig) > .05) return null;
  const shown = (o) => !o || (o.visible && shown(o.parent));
  const hit = ray.intersectObject(scene).find((h) => shown(h.object));
  return !hit || hit.distance > camera.position.distanceTo(heart) - .08 ? pig : null; // its snout is 7 cm in front of its middle
}
renderer.domElement.addEventListener('pointermove', (e) => {
  if (e.buttons) return;
  aim(e);
  renderer.domElement.style.cursor = pigUnder() ? 'pointer' : '';
});

// Clicking a piece of equipment does the same as its label. A drag only moves the camera.
renderer.domElement.addEventListener('pointerdown', (e) => down.set(e.clientX, e.clientY));
renderer.domElement.addEventListener('pointerup', (e) => {
  if (down.distanceTo(new THREE.Vector2(e.clientX, e.clientY)) > 6) return;
  aim(e);
  const pig = pigUnder();
  if (pig) return pigs.flee(pig);
  if (!teaching) return;
  const entries = Object.entries(bar.targets), hit = ray.intersectObjects(entries.map(([, o]) => o))[0];
  for (let o = hit?.object; o; o = o.parent) {
    const found = entries.find(([, target]) => target === o);
    if (found) return lessons.press(found[0]);
  }
});

function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.aspect < 1 ? 62 : 42; // widen on tall screens so the counter still fits
  // During a lesson, centre the view in the space the panel leaves free.
  if (teaching) camera.setViewOffset(innerWidth, innerHeight, -document.getElementById('side').offsetWidth / 2, 0, innerWidth, innerHeight);
  else camera.clearViewOffset();
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
}
addEventListener('resize', resize);
resize();

let before = 0;
function frame(now) {
  const pigsMoved = pigs.moving;
  pigs.update((now - before) / 1000, now / 1000, teaching || calm.matches);
  if (bar.busy || pigs.moving || pigsMoved) renderer.shadowMap.needsUpdate = true; // three.js clears it after drawing
  bar.update((now - before) / 1000);
  sound.update(bar.heard);
  before = now;
  if (!calm.matches) {
    if (!teaching) cafe.update(now / 1000);
    updateSteam(now / 1000);
  }
  if (glide) {
    const k = glide.ms ? Math.min(1, (now - glide.start) / glide.ms) : 1, e = THREE.MathUtils.smootherstep(k, 0, 1);
    camera.position.lerpVectors(glide.p0, glide.p1, e);
    controls.target.lerpVectors(glide.t0, glide.t1, e);
    if (k === 1) glide = null;
  }
  controls.update();
  cafe.setDefocus(teaching ? 1 : THREE.MathUtils.clamp((1.25 - controls.getDistance()) * 2.5, 0, 1));
  lessons.update(camera);
  renderer.render(scene, camera);
}

// Everything below is done in small steps with a breath between them. One long step
// would keep the graphics card busy and freeze the loading animation.
const breathe = () => new Promise((r) => setTimeout(r, 16));

// Prepares every material in the background, for the screen or for a picture (`into`).
async function prepare(what, into = null) {
  const parts = [];
  what.traverse((o) => { if (o.material) parts.push(o); });
  renderer.setRenderTarget(into);
  let since = performance.now();
  for (const part of parts) {
    renderer.compile(part, camera, what);
    if (performance.now() - since > 6) { await breathe(); since = performance.now(); }
  }
  renderer.setRenderTarget(null);
  while (!renderer.info.programs.every((p) => p.isReady())) await breathe();
}

// Chrome looks real only if it reflects this room, so photograph the café from the counter
// and use that for lighting. The second pass picks up light bounced in the first.
async function captureReflections() {
  const pmrem = new THREE.PMREMGenerator(renderer), picture = new THREE.WebGLRenderTarget(1, 1), room = new RoomEnvironment();
  const position = new THREE.Vector3(0, COUNTER + .42, .35), size = 512; // one size, so materials are prepared once
  await prepare(room, picture);
  scene.environment = pmrem.fromScene(room, .04, .1, 100, { size }).texture;
  await breathe();
  await prepare(scene, picture);
  progress(85);
  await prepare(scene);
  progress(92);
  scene.environmentIntensity = .5;
  pigs.object.visible = false; // they move, so their reflection must not stay behind
  cafe.setOutsideBrightness(3.2);
  for (let i = 0; i < 2; i++) {
    scene.environment = pmrem.fromScene(scene, 0, .1, 60, { size, position }).texture;
    await breathe();
  }
  cafe.setOutsideBrightness(1);
  pigs.object.visible = true;
  renderer.shadowMap.needsUpdate = true;
  scene.environmentIntensity = 1;
}

for (const [i, picture] of loading.entries()) {
  renderer.initTexture(await picture);
  progress(20 + Math.round(50 * (i + 1) / loading.length));
  await breathe();
}
goTo(0, 0);
updateSteam(0);
await captureReflections();
renderer.setAnimationLoop(frame);
await breathe();
progress(100);
