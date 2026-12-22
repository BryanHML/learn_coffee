// Shared materials and shape helpers. All sizes are in metres.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Pictures are unpacked in the background, already upside down as WebGL wants them.
const loader = new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
export const loading = []; // a promise for each picture

export function loadTexture(url, srgb = false) {
  const t = new THREE.Texture();
  t.flipY = false;
  t.onUpdate = () => { t.onUpdate = null; t.image.close(); }; // the graphics card has its copy
  const get = () => loader.loadAsync(url); // tried twice, so one dropped connection does not close the café
  loading.push(get().catch(get).then((image) => { t.image = image; t.needsUpdate = true; return t; }));
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function scanned(name, options = {}) {
  const base = `assets/textures/${name}`;
  return new THREE.MeshPhysicalMaterial({
    map: loadTexture(`${base}_diff_2k.jpg`, true),
    normalMap: loadTexture(`${base}_nor_gl_2k.jpg`),
    roughnessMap: loadTexture(`${base}_rough_2k.jpg`),
    ...options,
  });
}

export function canvasTexture(w, h, draw, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d', { willReadFrequently: true }), w, h); // drawn by the processor, so the graphics card stays free
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const brushed = canvasTexture(512, 512, (g, w, h) => {
  g.fillStyle = '#999'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5000; i++) {
    const v = 110 + Math.random() * 90;
    g.fillStyle = `rgba(${v},${v},${v},.35)`;
    g.fillRect(Math.random() * w - 100, Math.random() * h, 80 + Math.random() * 300, 1);
  }
}, false);
brushed.wrapS = brushed.wrapT = THREE.RepeatWrapping;

const std = (o) => new THREE.MeshStandardMaterial(o);
const phys = (o) => new THREE.MeshPhysicalMaterial(o);

const darkWood = scanned('dark_wood', { color: 0x9c8878 }), handleWood = darkWood.clone(); // a clone shares the pictures
handleWood.setValues({ color: 0xd9b89c, clearcoat: .6, clearcoatRoughness: .2 });

export const mat = {
  counter: scanned('wood_table_001', { specularIntensity: .4, normalScale: new THREE.Vector2(.5, .5) }),
  darkWood, handleWood,
  floor: scanned('wood_floor'),
  plaster: scanned('plastered_wall', { color: 0xf3e8d6 }),
  steel: phys({ color: 0xc6ccd3, metalness: 1, roughness: .34, roughnessMap: brushed, anisotropy: .5 }),
  polished: std({ color: 0xccd1d6, metalness: 1, roughness: .17 }),
  chrome: std({ color: 0xe8e8ea, metalness: 1, roughness: .07 }),
  darkMetal: std({ color: 0x24221f, metalness: .75, roughness: .42 }),
  black: phys({ color: 0x24211f, roughness: .48, clearcoat: .35, clearcoatRoughness: .3 }),
  rubber: std({ color: 0x1b1a19, roughness: .92 }),
  brass: std({ color: 0xc79a55, metalness: 1, roughness: .28 }),
  ceramic: phys({ color: 0xf6f3ec, roughness: .32, clearcoat: .7, clearcoatRoughness: .12, side: THREE.DoubleSide }),
  celadon: phys({ color: 0x8fa79a, roughness: .35, clearcoat: .8, clearcoatRoughness: .12, side: THREE.DoubleSide }),
  indigoGlaze: phys({ color: 0x24344f, roughness: .3, clearcoat: .9, clearcoatRoughness: .1, side: THREE.DoubleSide }),
  glass: phys({ color: 0xffffff, roughness: .03, transparent: true, side: THREE.DoubleSide, depthWrite: false }),
  milk: phys({ color: 0xfaf6ec, roughness: .35, clearcoat: .4 }),
  bean: phys({ color: 0xffffff, roughness: .5, clearcoat: .25, clearcoatRoughness: .4 }),
};

// Glass is clear face-on and reflective at its edges.
mat.glass.onBeforeCompile = (s) => {
  s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>',
    'diffuseColor.a = mix(.05, .8, pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.));\n#include <opaque_fragment>');
};

// The scanned counter is deep red; keep its grain but shift it to warm walnut.
mat.counter.onBeforeCompile = (s) => {
  s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>',
    '#include <map_fragment>\ndiffuseColor.rgb = pow(dot(diffuseColor.rgb, vec3(.4, .5, .1)), .72) * vec3(2.3, 1.45, .82);');
};

export function add(parent, mesh, x = 0, y = 0, z = 0, { cast = true, receive = true } = {}) {
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  parent.add(mesh);
  return mesh;
}

// Rounded box whose texture is sized in metres, with the grain along the longest side.
// `grain` is the direction the grain runs in the image: 'u' (across) or 'v' (up).
export function box(w, h, d, material, { r = .003, tile = 1, grain = 'u' } = {}) {
  let geo = new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
  if (geo.index) geo = geo.toNonIndexed();
  const size = [w, h, d], p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  const ou = Math.random(), ov = Math.random();
  for (let i = 0; i < p.count; i += 3) {
    const s = [0, 0, 0];
    for (let k = 0; k < 3; k++) { s[0] += n.getX(i + k); s[1] += n.getY(i + k); s[2] += n.getZ(i + k); }
    const facing = s.map(Math.abs), axis = facing.indexOf(Math.max(...facing));
    const [a, b] = [0, 1, 2].filter((k) => k !== axis).sort((j, k) => size[k] - size[j]);
    for (let k = 0; k < 3; k++) {
      const q = [p.getX(i + k), p.getY(i + k), p.getZ(i + k)];
      const along = q[a] / tile + ou, across = q[b] / tile + ov;
      grain === 'u' ? uv.setXY(i + k, along, across) : uv.setXY(i + k, across, along);
    }
  }
  return new THREE.Mesh(geo, material);
}

// Turned shape from [radius, height] points. Corners get a small bevel so they catch light.
export function lathe(points, material, { bevel = .0008, seg = 72 } = {}) {
  const v = points.map(([r, y]) => new THREE.Vector2(r, y));
  const out = [v[0]];
  for (let i = 1; i < v.length - 1; i++) {
    for (const other of [v[i - 1], v[i + 1]]) {
      const dir = other.clone().sub(v[i]);
      out.push(v[i].clone().addScaledVector(dir.normalize(), Math.min(bevel, v[i].distanceTo(other) * .4)));
    }
  }
  out.push(v[v.length - 1]);
  return new THREE.Mesh(new THREE.LatheGeometry(out, seg), material);
}

export const cyl = (r, h, material, r2 = r) =>
  lathe([[0, -h / 2], [r, -h / 2], [r2, h / 2], [0, h / 2]], material);

export function tube(points, r, material) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return new THREE.Mesh(new THREE.TubeGeometry(curve, 64, r, 16), material);
}

// Coffee bean: an ellipsoid with a flat side and a crease along it.
const beanGeo = (() => {
  const g = new THREE.SphereGeometry(1, 14, 10), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y > 0) y = y * .45 - .38 * Math.exp(-((z / .13) ** 2)) * (1 - x * x);
    p.setXYZ(i, x * .0056, y * .0034, z * .004);
  }
  g.computeVertexNormals();
  return g;
})();

// `place(i)` returns [x, y, z] for each bean.
export function beans(count, color, place) {
  const mesh = new THREE.InstancedMesh(beanGeo, mat.bean, count);
  const o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    o.position.set(...place(i));
    o.rotation.set(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    mesh.setColorAt(i, c.set(color).multiplyScalar(.8 + Math.random() * .4));
  }
  return mesh;
}
