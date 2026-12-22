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

function blossomVase() {
  const g = new THREE.Group();
  add(g, lathe([[0, 0], [.035, 0], [.055, .04], [.058, .08], [.035, .14], [.016, .175], [.02, .2], [.015, .2], [.012, .17], [0, .17]],
    mat.celadon, { bevel: .008 }));
  const bark = new THREE.MeshStandardMaterial({ color: 0x4a3528, roughness: .95 });
  const branches = [
    [[0, .15, 0], [.02, .3, .01], [-.04, .45, 0], [-.02, .62, .03]],
    [[0, .3, .01], [.09, .4, .03], [.13, .52, .02]],
    [[-.03, .42, 0], [-.12, .5, -.02], [-.17, .6, .01]],
  ];
  const spots = [];
  branches.forEach((pts, i) => {
    add(g, tube(pts, i ? .0026 : .004, bark));
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    for (let k = 0; k < 16; k++) spots.push(curve.getPoint(.4 + Math.random() * .6));
  });
  const petal = new THREE.SphereGeometry(.009, 10, 6).scale(1, .22, .72).translate(.009, .002, 0);
  const flowers = new THREE.InstancedMesh(petal, new THREE.MeshStandardMaterial({ color: 0xf8d3da, roughness: .8 }), spots.length * 5);
  const o = new THREE.Object3D(), spin = new THREE.Quaternion(), tilt = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  spots.forEach((s, i) => {
    tilt.setFromEuler(new THREE.Euler(Math.random() * 6.28, 0, Math.random() * 6.28));
    o.position.copy(s).add(new THREE.Vector3().randomDirection().multiplyScalar(.009));
    for (let k = 0; k < 5; k++) {
      o.quaternion.copy(tilt).multiply(spin.setFromAxisAngle(up, k * Math.PI * 2 / 5));
      o.updateMatrix();
      flowers.setMatrixAt(i * 5 + k, o.matrix);
    }
  });
  add(g, flowers);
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
  const vase = blossomVase(); vase.position.set(1.3, COUNTER, -.36); g.add(vase);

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
