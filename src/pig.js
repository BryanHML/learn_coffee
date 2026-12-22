// Two small pigs that live on the counter and stick together. Click one and it runs away, with the other close behind.
import * as THREE from 'three';
import { mat, add, tube } from './kit.js';
import { PLACES, trail, choose } from './trails.js';

const { lerp, damp } = THREE.MathUtils;
const std = (color, roughness) => new THREE.MeshStandardMaterial({ color, roughness });
const ball = (r, m, x = 1, y = 1, z = 1) => new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24).scale(x, y, z), m);

// Faces +z, with its feet at y = 0. About 11 cm long, which is as big as fits behind the machine.
function model(pink, size) {
  const g = new THREE.Group(), head = new THREE.Group(), legs = [], ears = [];
  const skin = std(pink, .62), rosy = std(0xe58783, .6), ink = std(0x1c1214, .18), shine = std(0xffffff, .3);
  add(g, ball(.0265, skin, 1, .94, 1.22), 0, .034, -.006);
  for (const [x, z] of [[-.0135, .013], [.0135, .013], [-.0135, -.024], [.0135, -.024]]) {
    const leg = new THREE.Group();
    add(leg, new THREE.Mesh(new THREE.CapsuleGeometry(.0062, .012, 6, 16), skin), 0, -.0085, 0);
    add(leg, new THREE.Mesh(new THREE.CylinderGeometry(.0056, .0062, .005, 16), rosy), 0, -.0165, 0);
    leg.position.set(x, .019, z); g.add(leg); legs.push(leg);
  }
  const curl = Array.from({ length: 15 }, (_, i) => [Math.sin(i * .75) * .0042, .0025 + Math.cos(i * .75) * .0042, -i * .0008]);
  const tail = new THREE.Group(); add(tail, tube(curl, .0013, rosy)); tail.position.set(0, .043, -.0365); g.add(tail);

  add(head, ball(.0225, skin, 1.06, .97, .95));
  add(head, ball(.0092, rosy, 1.12, .84, .75), 0, -.0035, .0205);
  for (const s of [-1, 1]) {
    add(head, ball(.0014, ink, .8, 1.3, .6), s * .0034, -.0033, .0271, { cast: false });
    const eye = new THREE.Group(); eye.position.set(s * .0112, .0052, .0172); eye.name = 'eye'; head.add(eye);
    add(eye, ball(.0033, ink, .95, 1.15, .7), 0, 0, 0, { cast: false });
    add(eye, ball(.0011, shine), -.0008, .0014, .0021, { cast: false });
    add(head, ball(.0042, rosy, 1, .7, .4), s * .0168, -.0035, .0128, { cast: false }).rotation.y = s * .85;
    const ear = new THREE.Group(); ear.position.set(s * .0125, .0165, .001);
    add(ear, ball(.0088, skin, .8, 1.15, .3), 0, .006, 0);
    add(ear, ball(.006, rosy, .72, 1.1, .2), 0, .0055, .0019, { cast: false });
    ear.userData.side = s; head.add(ear); ears.push(ear);
  }
  head.position.set(0, .0475, .0285); g.add(head);
  g.scale.setScalar(size);
  return { g, head, legs, ears, tail, eyes: head.children.filter((o) => o.name === 'eye') };
}

// Straight lines with rounded corners.
function curve(corners) {
  const points = corners.map((p) => new THREE.Vector2(...p)).filter((p, i, all) => !i || p.distanceTo(all[i - 1]) > .002);
  const path = new THREE.Path().moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length - 1; i++) {
    const [a, b, c] = points.slice(i - 1, i + 2), r = Math.min(.03, a.distanceTo(b) / 2, b.distanceTo(c) / 2);
    const p = b.clone().add(a.clone().sub(b).setLength(r)), q = b.clone().add(c.clone().sub(b).setLength(r));
    path.lineTo(p.x, p.y).quadraticCurveTo(b.x, b.y, q.x, q.y);
  }
  return path.lineTo(points.at(-1).x, points.at(-1).y);
}

const GAP = .125; // nose to tail when running in line, measured between their middles
const HOP = .28; // seconds in the air

export function createPigs(height) {
  const object = new THREE.Group(), at = new THREE.Vector2(), way = new THREE.Vector2();
  // `seat` is 0 for the left one of a place. `hop` runs from 0 to 1, and starts below 0 to jump a little later.
  const pigs = [model(0xf2a9a4, 1.2), model(0xf7bfae, 1.08)].map((m, seat) => ({ ...m, seat, path: null, along: 0, speed: 0, hop: 1, stride: 0, go: false }));
  let place = 2, wait = 6, top = 0, scared = 0, lead = pigs[0], dir = 1;
  const other = (pig) => pigs[1 - pigs.indexOf(pig)];
  const home = (pig) => PLACES[place][pig.seat];
  for (const pig of pigs) {
    const [x, z] = home(pig);
    pig.g.position.set(x, height, z); pig.g.rotation.y = -.35;
    object.add(pig.g);
  }

  // Off to another place, `first` in front. It takes the far seat, so they never have to pass each other there.
  function leave(first, fast) {
    const to = choose(place, fast);
    dir = Math.sign(PLACES[to][0][0] - PLACES[place][0][0]);
    place = to; top = fast ? .8 : .13; lead = first;
    lead.seat = dir > 0 ? 1 : 0; other(lead).seat = 1 - lead.seat;
    for (const pig of pigs) Object.assign(pig, { path: curve(trail([pig.g.position.x, pig.g.position.z], home(pig))), along: 0, go: pig === lead });
  }
  // How far the second one may go: up to the first one's tail, with more room while the first still has to cross in front.
  function room(pig) {
    const a = lead.g.position, b = pig.g.position;
    return !lead.path ? Infinity : Math.max(0, a.distanceTo(b) - (dir * (a.x - b.x) > 0 ? GAP : .17));
  }

  return {
    object,
    all: pigs.map((pig) => pig.g),
    get moving() { return pigs.some((pig) => pig.path || pig.hop < 1); },
    flee(g) {
      const pig = pigs.find((p) => p.g === g), running = pigs.some((p) => p.path);
      scared = 1; pig.hop = 0; other(pig).hop = -.5; wait = 5 + Math.random() * 4;
      if (running) top = .8; else leave(pig, true); // already on their way: just run
    },
    // `calm`: stay put unless clicked, so they never distract from a lesson.
    update(dt, t, calm) {
      dt = Math.min(dt, .05);
      if (!pigs.some((pig) => pig.path)) {
        scared = 0;
        if (!calm && (wait -= dt) < 0) { wait = 9 + Math.random() * 14; leave(pigs[Math.floor(Math.random() * 2)], false); }
      }
      pigs.forEach((pig, n) => move(pig, dt, t + n * 1.7, calm));
    },
  };

  function move(pig, dt, t, calm) {
    const { g, head, legs, ears, tail, eyes } = pig, side = pig.seat ? -1 : 1; // which way its friend is
    let facing = home(pig)[2] ?? -.35 + side * .12 + Math.sin(t * .13) * .15;
    if (pig.hop < 1) pig.hop = Math.min(1, pig.hop + dt / HOP); // a startled jump, then off it goes
    else if (pig.path && (pig.go ||= room(pig) > 0)) {
      const length = pig.path.getLength(), left = length - pig.along;
      let most = Math.min(top, .03 + left * 5);
      if (pig !== lead) { // a little faster, to catch up, but never into the one in front
        most = Math.min(top * 1.5, .03 + left * 5, room(pig) * 20);
      }
      pig.speed = Math.min(damp(pig.speed, most, 9, dt), pig === lead ? Infinity : most);
      pig.along = Math.min(length, pig.along + pig.speed * dt);
      pig.path.getPointAt(pig.along / length, at);
      g.position.x = at.x; g.position.z = at.y;
      pig.stride += pig.speed * dt * (top > .5 ? 95 : 190);
      if (pig.along >= length) { pig.path = null; pig.speed = 0; }
    }
    const going = pig.path && pig.go;
    if (going) { pig.path.getTangentAt(Math.min(1, pig.along / pig.path.getLength()), way); facing = Math.atan2(way.x, way.y); } // also in mid-air
    const turn = THREE.MathUtils.euclideanModulo(facing - g.rotation.y + Math.PI, Math.PI * 2) - Math.PI;
    g.rotation.y += turn * (1 - Math.exp(-dt * (going ? 14 : 2.5)));

    const step = going && pig.hop === 1 ? Math.min(1, pig.speed / .1) : 0, run = scared * step, rest = calm && !pig.path ? 0 : 1;
    g.position.y = height + Math.sin(Math.max(0, pig.hop) * Math.PI) * .03 + Math.abs(Math.sin(pig.stride)) * lerp(.0015, .008, run) * step;
    legs.forEach((leg, i) => { leg.rotation.x = Math.sin(pig.stride + (i % 3 ? Math.PI : 0)) * lerp(.45, .85, run) * step; });
    const nuzzle = side * .5 * Math.max(0, Math.sin(t * .45)); // turns to its friend now and then
    head.rotation.set(Math.sin(t * 1.1) * .05 * rest - run * .15, (Math.sin(t * .37) * .2 + nuzzle) * rest * (1 - step), Math.sin(t * .53) * .1 * rest);
    const flick = Math.max(0, Math.sin(t * 1.7) * 8 - 7) * rest;
    ears.forEach((ear, i) => ear.rotation.set(lerp(.5, -.6, run) + flick * (i ? .5 : 0), 0, -ear.userData.side * .45));
    tail.rotation.z = Math.sin(t * (4 + run * 20)) * .25 * rest;
    eyes.forEach((eye) => { eye.scale.y = t % 4.3 < .13 ? .12 : 1; });
  }
}
