import * as THREE from 'three';
import { makeRng, pickFrom } from './rng';

interface CrowdOptions {
  seed: number;
  count: number;
  umbrellas?: boolean;
  luggage?: boolean;
  shopping?: boolean;
  /** Pavement depth and its derivative, used to turn walkers along the path. */
  path: (x: number, lane: number) => { depth: number; slope: number };
}

// Three lanes of opposing foot traffic. Each body part is batched across the whole crowd.
export function streetCrowd(
  group: THREE.Group,
  { seed, count, path, umbrellas = false, luggage = false, shopping = false }: CrowdOptions
) {
  const rng = makeRng(seed);
  const coats = shopping
    ? [0x1a2338, 0xb13646, 0xf1c190, 0x175349, 0xe6d7c9, 0x36203d, 0x201822]
    : umbrellas || luggage
      ? [0x161c23, 0x182938, 0x3d454b, 0x985d3b, 0x1a1c33]
      : [0x3a305b, 0x15172f, 0x177687, 0x881849, 0xe36e28, 0x192443, 0xc8c1c6, 0x492961];
  const bagColours = shopping
    ? [0xffdea2, 0x213b40, 0xee9f94, 0xcc7429]
    : luggage
      ? [0xbd3820, 0x523225, 0x2a6287, 0x121829, 0xd39729]
      : umbrellas
        ? [0x412c21]
        : [0x2bdcf5, 0xff4087];
  const people = Array.from({ length: count }, (_, i) => {
    const lane = i % 3;
    const speed = (shopping ? [0.92, -1.01, 0.74] : [1.46, -1.22, 0.95])[lane];
    return {
      lane,
      speed,
      offset: (Math.floor(i / 3) + rng() * 0.53) * (52 / Math.ceil(count / 3)),
      scale: 0.87 + rng() * 0.23,
      stride: rng() * Math.PI * 2,
      drift: rng() * 0.26,
      jacket: pickFrom(rng, coats),
      skin: pickFrom(rng, [0x8f5041, 0xf1b28e, 0x693d34, 0xc08058]),
      hair: pickFrom(rng, [0x180e24, 0x2b1d2b, 0x9d6443, 0x412837]),
    };
  });
  const material = new THREE.MeshStandardMaterial({ roughness: 0.75 });
  const parts: THREE.InstancedMesh[] = [];
  function part(geo: THREE.BufferGeometry, n = 1) {
    const mesh = new THREE.InstancedMesh(geo, material, Math.ceil(people.length * n));
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    parts.push(mesh);
    group.add(mesh);
    return mesh;
  }
  const jackets = part(new THREE.CylinderGeometry(0.196, 0.216, 0.71, 8));
  jackets.name = 'night-crowd';
  const faces = part(new THREE.SphereGeometry(0.146, 9, 7));
  const hair = part(new THREE.SphereGeometry(0.156, 9, 5, 0, 2 * Math.PI, 0, 1.46));
  const arms = part(new THREE.CylinderGeometry(0.074, 0.056, 0.61, 6), 2);
  const legs = part(new THREE.CylinderGeometry(0.084, 0.058, 0.78, 6), 2);
  const shoes = part(new THREE.BoxGeometry(0.25, 0.09, 0.13), 2);
  const bags = part(new THREE.BoxGeometry(0.3, 0.38, 0.16), 0.5);
  const hems = shopping ? part(new THREE.CylinderGeometry(0.195, 0.288, 0.44, 12)) : null;
  const scarves = shopping ? part(new THREE.CylinderGeometry(0.158, 0.203, 0.134, 12)) : null;
  const hats = shopping ? part(new THREE.CylinderGeometry(0.14, 0.155, 0.14, 12), 1 / 3) : null;
  const brims = shopping ? part(new THREE.CylinderGeometry(0.255, 0.255, 0.021, 18), 1 / 3) : null;
  const buns = shopping ? part(new THREE.SphereGeometry(0.094, 8, 6), 0.5) : null;
  const ribbons = shopping ? part(new THREE.BoxGeometry(0.046, 0.38, 0.202), 0.5) : null;
  const loops = shopping ? part(new THREE.TorusGeometry(0.082, 0.014, 5, 12, Math.PI), 0.5) : null;
  if (loops) loops.name = 'shopping-bag-handles';
  const handles = luggage ? part(new THREE.BoxGeometry(0.032, 0.51, 0.039), 0.25) : null;
  const wheels = luggage ? part(new THREE.CylinderGeometry(0.056, 0.056, 0.18, 8).rotateX(Math.PI / 2), 0.25) : null;
  if (handles) handles.name = 'suitcase-handles';
  const shade = part(new THREE.CircleGeometry(0.4, 12));
  const canopies = umbrellas ? part(new THREE.SphereGeometry(0.59, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2)) : null;
  const shafts = umbrellas ? part(new THREE.CylinderGeometry(0.018, 0.018, 1.18, 6)) : null;
  if (canopies) canopies.name = 'commuter-umbrellas';
  people.forEach(({ jacket, skin, hair: colour }, i) => {
    canopies?.setColorAt(
      i,
      new THREE.Color([0x112539, 0x98213d, 0x163335, 0xe39b29, 0x232334, 0x267489, 0x18191d][i % 7])
    );
    shafts?.setColorAt(i, new THREE.Color(0x252429));
    jackets.setColorAt(i, new THREE.Color(jacket));
    if (shopping) {
      if (i % 2 === 0) {
        buns?.setColorAt(i / 2, new THREE.Color(colour));
        ribbons?.setColorAt(i / 2, new THREE.Color(0xfabe65));
      }
      hems?.setColorAt(i, new THREE.Color(jacket));
      scarves?.setColorAt(i, new THREE.Color(i % 2 ? 0xe89059 : 0xf5e5c3));
      if (i % 3 === 0) {
        const felt = new THREE.Color(i % 2 ? 0x27172e : 0xc29665);
        hats?.setColorAt(i / 3, felt);
        brims?.setColorAt(i / 3, felt);
      }
    }
    faces.setColorAt(i, new THREE.Color(skin));
    hair.setColorAt(i, new THREE.Color(colour));
    shade.setColorAt(i, new THREE.Color(0x09081b));
    if (i % 2 === 0) {
      const colour = bagColours[(i / 2) % bagColours.length];
      bags.setColorAt(i / 2, new THREE.Color(colour));
      loops?.setColorAt(i / 2, new THREE.Color(0xe5b567));
    }
    if (i % 4 === 0) {
      handles?.setColorAt(i / 4, new THREE.Color(0x737179));
      wheels?.setColorAt(i / 4, new THREE.Color(0x14111b));
    }
    for (const j of [0, 1]) {
      arms.setColorAt(2 * i + j, new THREE.Color(jacket));
      legs.setColorAt(2 * i + j, new THREE.Color(i % 4 ? 0x15142a : 0x272e4c));
      shoes.setColorAt(2 * i + j, new THREE.Color(i % 3 ? 0x100d20 : 0xf7d6be));
    }
  });
  const root = new THREE.Object3D();
  const local = new THREE.Object3D();
  const world = new THREE.Matrix4();
  function pose(
    mesh: THREE.InstancedMesh,
    index: number,
    x: number,
    y: number,
    z: number,
    angle = 0,
    sx = 1,
    sy = 1,
    sz = 1
  ) {
    local.position.set(x, y, z);
    local.rotation.set(mesh === shade ? -Math.PI / 2 : 0, 0, angle);
    local.scale.set(sx, sy, sz);
    local.updateMatrix();
    mesh.setMatrixAt(index, world.multiplyMatrices(root.matrix, local.matrix));
  }

  function tick(t: number) {
    people.forEach(({ offset, scale, lane, stride, speed, drift }, i) => {
      const distance = t * speed;
      const s = THREE.MathUtils.euclideanModulo(offset + distance, 52) - 26;
      // Approximate arc length with a slightly faster pace on the flat centre.
      const x = s * 0.71 + 1.55 * Math.tanh(s * 0.19);
      const { depth, slope } = path(x, lane);
      root.position.set(x, 0.082, -depth - drift);
      root.rotation.y = Math.atan(slope) + (speed < 0 ? Math.PI : 0);
      root.scale.setScalar(scale * THREE.MathUtils.smoothstep(26 - Math.abs(s), 0, 2));
      root.updateMatrix();
      const phase = distance * 4.4 + stride;
      const swing = Math.sin(phase);
      const bob = 0.031 * swing * swing;
      pose(shade, i, 0, 0, 0, 0, 1.25, 0.68);
      pose(jackets, i, 0, 1.09 + bob, 0, -0.052, 0.83, 1, 1.06);
      pose(faces, i, 0.023, 1.59 + bob, 0, 0, 1, 1.18, 0.94);
      pose(hair, i, -0.004, 1.63 + bob, 0, 0, 1, i % 3 === 1 ? 1.14 : 0.88);
      if (hems && scarves && hats && brims) {
        if (buns && i % 2 === 0) pose(buns, i / 2, -0.149, 1.66 + bob, 0);
        pose(hems, i, 0, 0.74 + bob, 0, 0, 0.81, i % 2 ? 0.74 : 1, 1);
        pose(scarves, i, 0.012, 1.405 + bob, 0, -0.05);
        if (i % 3 === 0) {
          pose(hats, i, 0, 1.77 + bob, 0, -0.08);
          pose(brims, i, 0, 1.71 + bob, 0, -0.08);
        }
      }
      for (let j = 0; j < 2; j++) {
        const side = j === 0 ? -1 : 1;
        const a = side * swing * 0.47;
        const dx = Math.sin(a);
        const lift = 0.076 * Math.max(0, side * Math.cos(phase));
        pose(legs, 2 * i + j, 0.39 * dx, 0.43 + lift * 0.49, side * 0.095, a);
        pose(shoes, 2 * i + j, 0.76 * dx + 0.043, 0.054 + lift, side * 0.095);
        if (umbrellas && j === 0) pose(arms, 2 * i, 0.18, 1.25 + bob, -0.21, 0.78, 1, 0.79);
        else if (luggage && i % 4 === 0 && j === 1) pose(arms, 2 * i + 1, -0.146, 1.13 + bob, 0.235, -0.44);
        else pose(arms, 2 * i + j, -0.3 * dx, 1.12 + bob, side * 0.22, -a);
      }
      if (canopies && shafts) {
        pose(shafts, i, 0.24, 1.65 + bob, -0.15, 0.11);
        pose(canopies, i, 0.166, 1.92 + bob, -0.12, 0.11, 1, 0.46, 1);
      }
      if (handles && wheels && i % 4 === 0) {
        pose(bags, i / 2, -0.531, 0.32, 0.263, -0.413, 1, 1.36, 1.52);
        pose(handles, i / 4, -0.378, 0.649, 0.263, -0.413);
        pose(wheels, i / 4, -0.648, 0.059, 0.263);
      } else if (loops && i % 2 === 0) {
        const hand = -0.58 * Math.sin(swing * 0.47);
        if (ribbons) pose(ribbons, i / 2, hand, 0.53 + bob, 0.31);
        pose(loops, i / 2, hand, 0.73 + bob, 0.31);
        pose(bags, i / 2, hand, 0.53 + bob, 0.31, 0, 1.21, 1, 1.21);
      } else if (i % 2 === 0) pose(bags, i / 2, -0.53 * Math.sin(swing * 0.47), 0.66 + bob, 0.25);
    });
    for (const mesh of parts) mesh.instanceMatrix.needsUpdate = true;
  }
  tick(0);
  return tick;
}
