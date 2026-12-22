// The café room and the landscape outside the window.
import * as THREE from 'three';
import { mat, add, box, lathe, cyl, tube, canvasTexture, loadTexture } from './kit.js';

export const COUNTER = .95; // counter height
const WALL_Z = -.66;

// River outline in the photo, as [x, y] on its 2576 x 1104 preview.
const RIVER = [[1500, 655], [1550, 672], [1440, 740], [1560, 792], [1700, 838], [1900, 872], [2080, 908], [2300, 958],
  [2576, 1002], [2576, 1104], [2330, 1085], [2000, 1000], [1760, 958], [1640, 932], [1500, 878], [1420, 820],
  [1312, 760], [1330, 728], [1400, 700], [1480, 680]];

function landscape() {
  const view = loadTexture('assets/view.jpg', true);
  view.wrapS = view.wrapT = THREE.MirroredRepeatWrapping; // hides the photo's edges
  const river = canvasTexture(1024, 439, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    g.filter = 'blur(4px)'; g.fillStyle = '#fff';
    g.beginPath();
    RIVER.forEach(([x, y]) => g.lineTo(x / 2576 * w, y / 1104 * h));
    g.fill();
  }, false);
  river.wrapS = river.wrapT = THREE.MirroredRepeatWrapping;

  const material = new THREE.ShaderMaterial({
    uniforms: { view: { value: view }, river: { value: river }, time: { value: 0 }, boost: { value: 1 }, blur: { value: 0 } },
    vertexShader: `varying vec2 vUv;
      void main() { vUv = vec2((uv.x - .5) * 3.6 + .5, uv.y * 1.7 - .4);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform sampler2D view, river; uniform float time, boost, blur; varying vec2 vUv;
      void main() {
        float m = texture2D(river, vUv).r;
        vec2 p = vUv * vec2(260., 620.);
        float wave = sin(p.x + p.y * .6 - time * 1.6) + sin(p.x * .55 - p.y * 1.3 + time * 1.1) + sin(p.y * 1.7 + time * 2.);
        vec3 c = texture2D(view, vUv + m * wave * vec2(.00035, .0007), blur).rgb;
        c += m * smoothstep(1.9, 2.9, wave) * .1 * (1. - blur / 3.);
        gl_FragColor = vec4(c * boost, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const H = 22 * 1104 / 2576;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(22 * 3.6, H * 1.7), material);
  mesh.position.set(-1.1, 2.3 - H * .05, -12);
  return mesh;
}

function petals(count) {
  const shape = new THREE.CircleGeometry(.018, 7).scale(1, .65, 1);
  const mesh = new THREE.InstancedMesh(shape, new THREE.MeshBasicMaterial({ color: 0xf9dfe3, side: THREE.DoubleSide, toneMapped: false }), count);
  mesh.frustumCulled = false;
  const seeds = Array.from({ length: count }, () => [Math.random(), Math.random(), Math.random(), Math.random()]);
  const o = new THREE.Object3D();
  mesh.userData.update = (t) => {
    seeds.forEach(([a, b, c, d], i) => {
      const fall = (b + t * (.02 + c * .02)) % 1;
      o.position.set(-5 + 10 * ((a + t * .012) % 1) + Math.sin(t * .7 + d * 9) * .2, 3.6 - fall * 4, -1.6 - c * 4);
      o.rotation.set(t * (.5 + d) + a * 6, t * .8 + b * 6, 0);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  mesh.userData.update(0);
  return mesh;
}

function noren() {
  const g = new THREE.Group(), text = ['豚豚', '珈琲', '豚豚', '珈琲'] /* pig pig coffee */, w = .82;
  text.forEach((char, i) => {
    const cloth = canvasTexture(1024, 288, (c, cw, ch) => {
      c.fillStyle = '#2c4270'; c.fillRect(0, 0, cw, ch);
      for (let k = 0; k < 16000; k++) {
        c.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},.05)`;
        c.fillRect(Math.random() * cw, Math.random() * ch, 3, 1);
      }
      c.fillStyle = '#efe6d3'; c.font = '190px "Yu Mincho", "Hiragino Mincho ProN", "MS Mincho", serif';
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(char, cw / 2, ch / 2 + 6);
    });
    const geo = new THREE.PlaneGeometry(w - .015, .23, 48, 8), p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const drop = .5 - p.getY(k) / .23;
      p.setZ(k, Math.sin(p.getX(k) * 24 + i * 2) * .014 * (.25 + drop));
    }
    geo.computeVertexNormals();
    add(g, new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: cloth, emissiveMap: cloth, emissive: 0xffffff, emissiveIntensity: .3, roughness: .95, side: THREE.DoubleSide })), (i - 1.5) * w, 0, 0);
  });
  add(g, cyl(.011, 3.5, mat.darkWood), 0, .115, 0).rotation.z = Math.PI / 2;
  return g;
}

function shoji(w, h) {
  const g = new THREE.Group();
  const paper = new THREE.MeshStandardMaterial({ color: 0xfff6e6, emissive: 0xfff0d8, emissiveIntensity: .32, roughness: 1 });
  add(g, new THREE.Mesh(new THREE.PlaneGeometry(w, h), paper), 0, 0, 0, { cast: false });
  for (const x of [-w / 2, w / 2]) add(g, box(.04, h, .035, mat.darkWood), x, 0, .012);
  for (const y of [-h / 2, h / 2]) add(g, box(w, .05, .035, mat.darkWood), 0, y, .012);
  for (let i = 1; i < 4; i++) add(g, box(.012, h, .014, mat.darkWood), -w / 2 + i * w / 4, 0, .01);
  for (let i = 1; i < 7; i++) add(g, box(w, .012, .014, mat.darkWood), 0, -h / 2 + i * h / 7, .01);
  return g;
}

function lantern() {
  const g = new THREE.Group(), pts = [];
  for (let i = 0; i <= 60; i++) {
    const a = i / 60 * Math.PI;
    pts.push(new THREE.Vector2(.045 + .125 * Math.sin(a) + Math.abs(Math.sin(i * Math.PI / 5)) * .003, -.13 * Math.cos(a)));
  }
  const paper = new THREE.MeshStandardMaterial({ color: 0xffedcc, emissive: 0xffb765, emissiveIntensity: .75, roughness: 1, side: THREE.DoubleSide });
  add(g, new THREE.Mesh(new THREE.LatheGeometry(pts, 48), paper), 0, 0, 0, { cast: false });
  for (const y of [-.13, .13]) add(g, cyl(.05, .014, mat.black), 0, y, 0);
  add(g, cyl(.003, .5, mat.black), 0, .38, 0);
  g.add(new THREE.PointLight(0xffb870, .7, 4));
  return g;
}

// A philodendron in a white pot, copied from a photo. The front of the photo is +z.
const LEAF = [[0, -.02], [.012, -.17], [.09, -.29], [.21, -.28], [.305, -.14], [.33, .05], [.3, .28], [.225, .55], [.13, .78], [.045, .94], [0, 1]]; // right half: x across, y from the stem to the tip
const outline = new THREE.CatmullRomCurve3(LEAF.map(([x, y]) => new THREE.Vector3(x, y, 0))).getPoints(48);

// One unit long, with the stem at the origin and the tip at y = 1.
function leafShape(arch, cup, phase) {
  const place = [], uv = [], index = [], across = 8, rows = outline.length;
  for (const side of [-1, 1]) outline.forEach((edge, i) => {
    for (let k = 0; k <= across; k++) {
      const s = k / across, x = edge.x * s, middle = Math.max(edge.y, 0), y = middle + (edge.y - middle) * s;
      const z = arch * 4 * y * (1 - y) + cup * x * (1 - x * 1.4) + Math.sin(y * 9 + phase + side) * .05 * x;
      place.push(side * x, y, z); uv.push(.5 + side * x, (y + .35) / 1.4);
      if (i < rows - 1 && k < across) {
        const n = (side > 0 ? rows * (across + 1) : 0) + i * (across + 1) + k, m = n + across + 1;
        index.push(...(side > 0 ? [n, n + 1, m, m, n + 1, m + 1] : [n, m, n + 1, m, m + 1, n + 1]));
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(place, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

// The veins leave the middle and curve towards the tip. `draw` gets each one as a path.
function veins(c, w, h, draw) {
  const y = (v) => h - (v + .35) / 1.4 * h;
  for (let v = -.1; v < .92; v += .062) for (const side of [-1, 1]) {
    c.beginPath(); c.moveTo(w / 2, y(Math.max(v, 0)));
    c.quadraticCurveTo(w / 2 + side * w * .2, y(v + (v < 0 ? -.05 : .05)), w / 2 + side * w * .4, y(v + (v < .05 ? -.1 : .27)));
    draw();
  }
  c.beginPath(); c.moveTo(w / 2, y(-.02)); c.lineTo(w / 2, y(1));
}
const leafBumps = () => canvasTexture(512, 512, (c, w, h) => {
  c.fillStyle = '#999'; c.fillRect(0, 0, w, h);
  c.filter = 'blur(5px)'; c.strokeStyle = '#333'; c.lineWidth = 9;
  veins(c, w, h, () => c.stroke());
  c.lineWidth = 14; c.stroke();
}, false);
// `lime` is how much of the leaf is yellow-green, from 0 to 1.
function leafSkin(lime, bumpMap) {
  const map = canvasTexture(512, 512, (c, w, h) => {
    c.fillStyle = lime > .5 ? '#47822f' : '#143d25'; c.fillRect(0, 0, w, h);
    c.filter = 'blur(2px)';
    for (let i = 0; i < 170 * lime; i++) { // streaks that follow the veins
      const x = Math.random() * w, y = Math.random() * h, edge = Math.abs(x / w - .5) * 2;
      if (lime < .5 && edge < .22) continue;
      c.fillStyle = ['#b9cc55', '#8fb543', '#cfd977', '#2f6a35'][i % 4]; c.globalAlpha = .75;
      c.beginPath(); c.ellipse(x, y, 8 + Math.random() * 38, 3 + Math.random() * 9, x < w / 2 ? .7 : -.7, 0, 7); c.fill();
    }
    c.globalAlpha = .3; c.filter = 'blur(1px)'; c.strokeStyle = lime > .5 ? '#c3d678' : '#4b7d50'; c.lineWidth = 2.5;
    veins(c, w, h, () => c.stroke());
    c.globalAlpha = .9; c.strokeStyle = lime > .5 ? '#c6d884' : '#7fa566'; c.lineWidth = 5; c.stroke();
  });
  return new THREE.MeshPhysicalMaterial({ map, bumpMap, bumpScale: .9, roughness: .5, specularIntensity: .45, clearcoat: .12, clearcoatRoughness: .4, side: THREE.DoubleSide });
}

function pottedPlant() {
  const g = new THREE.Group(), RIM = .173;
  add(g, lathe([[0, 0], [.079, 0], [.095, RIM], [.0905, RIM], [.088, RIM - .03], [0, RIM - .03]], mat.ceramic, { bevel: .0025 }));
  add(g, cyl(.0885, .012, new THREE.MeshStandardMaterial({ color: 0x2b1f17, roughness: 1 })), 0, RIM - .022, 0);

  const bumps = leafBumps(), [dark, edged, lime] = [0, .49, 1].map((n) => leafSkin(n, bumps));
  const stem = new THREE.MeshStandardMaterial({ color: 0x6a5a34, roughness: .55 }), red = new THREE.MeshStandardMaterial({ color: 0x7d3a30, roughness: .55 });
  // Read off the photo in its pixels: [where the stem ends, the tip, the way the leaf faces, its skin]. The third number is towards you.
  const at = (x, y, z) => new THREE.Vector3((x - 288) * .00133, RIM + (388 - y) * .00133, z * .00133);
  [
    [[234, 158, -10], [146, 236, 25], [-.55, .35, .75], lime],
    [[356, 162, -30], [441, 101, -10], [-.35, .75, .55], dark],
    [[280, 194, 45], [285, 304, 78], [.08, .3, 1], dark],
    [[372, 252, 35], [419, 382, 62], [.35, .3, .9], dark],
    [[226, 212, -40], [116, 298, -30], [-.4, .85, .3], edged],
    [[212, 262, 20], [139, 333, 45], [-.45, .8, .4], edged],
    [[237, 272, 70], [249, 354, 92], [-.1, .25, 1], lime],
    [[340, 226, -70], [392, 204, -105], [.1, .8, .6], dark],
  ].forEach(([from, to, face, skin], i) => {
    const base = at(...from), along = at(...to).sub(base), size = along.length();
    const y = along.normalize(), z = new THREE.Vector3(...face), x = new THREE.Vector3().crossVectors(y, z).normalize();
    const leaf = add(g, new THREE.Mesh(leafShape(.07, .2, i * 1.7), skin));
    leaf.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z.crossVectors(x, y)));
    leaf.scale.setScalar(size); leaf.position.copy(base);
    const root = new THREE.Vector3((from[0] - 288) * .00026, RIM - .02, from[2] * .0003);
    const bend = root.clone().lerp(base, .55); bend.y += .05;
    add(g, tube([root, root.clone().lerp(bend, .5), bend, base].map((p) => p.toArray()), .0028, stem));
    const sheath = new THREE.Mesh(new THREE.ConeGeometry(.0052, .13, 12), red), up = bend.clone().sub(root).normalize(); // the red foot of each stem
    add(g, sheath, ...root.clone().addScaledVector(up, .058).toArray()).quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
  });
  return g;
}

export function buildCafe(scene) {
  const g = new THREE.Group();
  scene.add(g);
  const wood = (w, h, d, x, y, z, m = mat.darkWood, o) => add(g, box(w, h, d, m, o), x, y, z);
  const plaster = { tile: 1.6, r: .001 };

  // Room shell: 5.2 m wide, 4 m deep, 2.75 m high.
  wood(5.4, .04, 4.2, 0, -.02, 1.3, mat.floor, { tile: 1.8, grain: 'v', r: .001 });
  wood(5.4, .04, 4.2, 0, 2.77, 1.3, mat.darkWood, { r: .001 });
  for (let z = -.2; z < 3.2; z += .8) wood(5.2, .13, .09, 0, 2.69, z);
  for (const s of [-1, 1]) {
    wood(.1, 2.75, 4.2, s * 2.65, 1.375, 1.3, mat.plaster, plaster);
    wood(.7, 2.75, .1, s * 2.3, 1.375, WALL_Z, mat.plaster, plaster);
    for (const z of [-.55, 1.4]) wood(.1, 2.75, .1, s * 2.57, 1.375, z);
  }
  wood(3.9, .95, .1, 0, .475, WALL_Z, mat.plaster, plaster);
  wood(3.9, .4, .1, 0, 2.55, WALL_Z, mat.plaster, plaster);
  wood(5.2, 2.75, .1, 0, 1.375, 3.35);
  for (let i = 0; i < 4; i++) { const s = shoji(1.05, 2.05); s.position.set(-1.65 + i * 1.1, 1.1, 3.28); s.rotation.y = Math.PI; g.add(s); }

  // Window frame.
  wood(4, .09, .16, 0, 2.38, WALL_Z);
  wood(4, .05, .2, 0, .965, WALL_Z + .02);
  for (const x of [-1.95, 1.95]) wood(.09, 1.45, .16, x, 1.66, WALL_Z);
  for (const x of [-1.12, 1.12]) wood(.045, 1.4, .06, x, 1.66, WALL_Z);
  const cloth = noren(); cloth.position.set(0, 2.17, WALL_Z + .13); g.add(cloth);

  // Counter.
  wood(5.1, .055, .86, 0, COUNTER - .0275, -.17, mat.counter, { tile: .9, grain: 'v', r: .008 });
  wood(5.1, .88, .06, 0, .45, .18);
  for (let x = -2.4; x <= 2.4; x += .4) wood(.018, .86, .02, x, .45, .215);

  for (const x of [-1.45, 1.55]) { const l = lantern(); l.position.set(x, 2.1, .12); g.add(l); }
  const plant = pottedPlant(); plant.position.set(1.345, COUNTER, -.375); plant.rotation.y = -.8; g.add(plant); // turned to face the first view

  const outside = landscape(), falling = petals(70);
  scene.add(outside, falling);

  // Late-morning sun from the upper left, matching the photo, plus soft light from the room.
  const sun = new THREE.DirectionalLight(0xffecd0, 4.2);
  sun.position.set(-2.6, 4.1, -3.4);
  sun.target.position.set(.2, COUNTER, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -2.8, right: 2.8, top: 2.4, bottom: -2.4, near: .5, far: 9 });
  sun.shadow.normalBias = .004;
  sun.shadow.bias = -.0002;
  sun.shadow.radius = 2.5;
  const fill = new THREE.DirectionalLight(0xfff3e2, .55);
  fill.position.set(.8, 2.6, 3);
  scene.add(sun, sun.target, fill);

  return {
    // Out-of-focus background for close-ups, 0 (sharp) to 1.
    setDefocus: (v) => { outside.material.uniforms.blur.value = v * 3; },
    setOutsideBrightness: (v) => { outside.material.uniforms.boost.value = v; },
    showPetals: (v) => { falling.visible = v; },
    update(t) { outside.material.uniforms.time.value = t; falling.userData.update(t); },
  };
}
