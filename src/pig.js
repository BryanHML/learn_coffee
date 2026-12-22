// A small pig that lives on the counter. It potters about, and runs away when you click it.
import * as THREE from 'three';
import { mat, add, tube } from './kit.js';
import { SPOTS, trail, choose } from './trails.js';

const { lerp, damp } = THREE.MathUtils;
const std = (color, roughness) => new THREE.MeshStandardMaterial({ color, roughness });
const ball = (r, m, x = 1, y = 1, z = 1) => new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24).scale(x, y, z), m);

// Faces +z, with its feet at y = 0. About 11 cm long, which is as big as fits behind the machine.
function model() {
  const g = new THREE.Group(), head = new THREE.Group(), legs = [], ears = [];
  const skin = std(0xf2a9a4, .62), rosy = std(0xe58783, .6), ink = std(0x1c1214, .18), shine = std(0xffffff, .3);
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
  g.scale.setScalar(1.2);
  return { g, head, legs, ears, tail, eyes: head.children.filter((o) => o.name === 'eye') };
}

export function createPig(height) {
  const { g, head, legs, ears, tail, eyes } = model();
  let path = null, along = 0, speed = 0, top = 0, hop = 1, stride = 0, wait = 6, scared = 0;
  const at = new THREE.Vector2(), way = new THREE.Vector2();
  const here = () => [g.position.x, g.position.z];
  const stand = ([x, z]) => g.position.set(x, height, z);
  stand(SPOTS[4]); g.rotation.y = -.75;

  // Straight lines with rounded corners.
  function go(to, fast) {
    const points = trail(here(), to).map((p) => new THREE.Vector2(...p)).filter((p, i, all) => !i || p.distanceTo(all[i - 1]) > .002);
    if (points.length < 2) return;
    path = new THREE.Path().moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length - 1; i++) {
      const [a, b, c] = points.slice(i - 1, i + 2), r = Math.min(.03, a.distanceTo(b) / 2, b.distanceTo(c) / 2);
      const p = b.clone().add(a.clone().sub(b).setLength(r)), q = b.clone().add(c.clone().sub(b).setLength(r));
      path.lineTo(p.x, p.y).quadraticCurveTo(b.x, b.y, q.x, q.y);
    }
    path.lineTo(points.at(-1).x, points.at(-1).y);
    along = 0; top = fast ? .8 : .13;
  }

  return {
    object: g,
    get moving() { return !!path || hop < 1; },
    flee() { scared = 1; hop = 0; wait = 5 + Math.random() * 4; go(choose(here(), true), true); },
    // `calm`: stay put unless clicked, so it never distracts from a lesson.
    update(dt, t, calm) {
      dt = Math.min(dt, .05);
      let facing = null;
      if (hop < 1) hop = Math.min(1, hop + dt / .28); // a startled jump, then off it goes
      else if (path) {
        const length = path.getLength(), left = length - along;
        speed = damp(speed, Math.min(top, .03 + left * 5), 9, dt);
        along = Math.min(length, along + speed * dt);
        path.getPointAt(along / length, at); stand([at.x, at.y]);
        stride += speed * dt * (top > .5 ? 95 : 190);
        if (along >= length) { path = null; speed = 0; scared = 0; }
      } else if (!calm && (wait -= dt) < 0) { wait = 9 + Math.random() * 14; go(choose(here(), false), false); }
      if (path) { path.getTangentAt(Math.min(1, along / path.getLength()), way); facing = Math.atan2(way.x, way.y); }
      else facing = -.75 + Math.sin(t * .13) * .5; // rests facing the room
      const turn = THREE.MathUtils.euclideanModulo(facing - g.rotation.y + Math.PI, Math.PI * 2) - Math.PI;
      g.rotation.y += turn * (1 - Math.exp(-dt * (path ? 14 : 2.5)));

      const step = path && hop === 1 ? Math.min(1, speed / .1) : 0, run = scared * step, rest = calm && !path ? 0 : 1;
      g.position.y = height + Math.sin(hop * Math.PI) * .03 + Math.abs(Math.sin(stride)) * lerp(.0015, .008, run) * step;
      legs.forEach((leg, i) => { leg.rotation.x = Math.sin(stride + (i % 3 ? Math.PI : 0)) * lerp(.45, .85, run) * step; });
      head.rotation.set(Math.sin(t * 1.1) * .05 * rest - run * .15, Math.sin(t * .37) * .3 * rest * (1 - step), Math.sin(t * .53) * .1 * rest);
      const flick = Math.max(0, Math.sin(t * 1.7) * 8 - 7) * rest;
      ears.forEach((ear, i) => ear.rotation.set(lerp(.5, -.6, run) + flick * (i ? .5 : 0), 0, -ear.userData.side * .45));
      tail.rotation.z = Math.sin(t * (4 + run * 20)) * .25 * rest;
      eyes.forEach((eye) => { eye.scale.y = t % 4.3 < .13 ? .12 : 1; });
    },
  };
}
