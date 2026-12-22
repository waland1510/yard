import * as THREE from 'three';
import { SKATE_BAR } from '../core/skating-waltz';

export const ICE_LEVEL = 0.203;
export const CENTRE_POSE = 3;
const PAIR_SCALE = 1.187;
const REACH = 0.881;
const TURN_RADIUS = PAIR_SCALE * REACH;
const COUNT = 16;
const costumes = [0xf61347, 0x067477, 0x8b2554, 0x4655b8, 0xf09627, 0x314673, 0x9869d7, 0x2183b1];
const skin = [0xe39d72, 0x754334, 0xfaaf8b, 0x9f5844];
const cream = 0xfff3d7;
const navy = 0x191631;

// Batch the cast by geometry. Limb endpoints are computed in each skater's
// local frame, then rotated into the direction of travel.
export function iceSkaters(group: THREE.Group) {
  const vertex = new THREE.Vector3();
  const axis = new THREE.Vector3(0, 1, 0);
  const part = new THREE.Object3D();
  const tint = new THREE.Color();
  const fabric = new THREE.MeshStandardMaterial({ roughness: 0.65, emissive: 0x1b1222 });
  const shade = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.223, depthWrite: false });
  const batches: THREE.InstancedMesh[] = [];
  function batch(name: string, geometry: THREE.BufferGeometry, n: number, material: THREE.Material = fabric) {
    const mesh = new THREE.InstancedMesh(geometry, material, n * COUNT);
    mesh.name = name;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(mesh);
    batches.push(mesh);
    return mesh;
  }
  const coats = batch('skating-coats', new THREE.CylinderGeometry(0.196, 0.239, 0.622, 12), 1);
  const skirts = batch('skating-hems', new THREE.CylinderGeometry(0.214, 0.324, 0.289, 12), 1);
  const hats = batch('woolly-hats', new THREE.SphereGeometry(1, 10, 7), 3);
  const faces = batch('skating-faces', new THREE.SphereGeometry(1, 12, 8), 2);
  const eyes = batch('skater-eyes', new THREE.SphereGeometry(1, 8, 6), 2);
  const ribbons = batch('scarf-ends', new THREE.BoxGeometry(), 2);
  const limbs = batch('skating-limbs', new THREE.CylinderGeometry(1, 1, 1, 8), 8);
  const gloves = batch('mittens', new THREE.SphereGeometry(1, 9, 6), 2);
  const boots = batch('skate-boots', new THREE.BoxGeometry(), 2);
  const blades = batch('skate-blades', new THREE.BoxGeometry(), 2);
  const cuffs = batch('winter-scarves', new THREE.CylinderGeometry(0.165, 0.201, 0.147, 12), 1);
  const patches = batch('ice-shadows', new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), 2, shade);
  const origin = new THREE.Object3D();
  const matrix = new THREE.Matrix4();
  function set(mesh: THREE.InstancedMesh, index: number, color: number) {
    part.updateMatrix();
    matrix.multiplyMatrices(origin.matrix, part.matrix);
    mesh.setMatrixAt(index, matrix);
    if (initial) mesh.setColorAt(index, tint.setHex(color));
  }
  function place(
    mesh: THREE.InstancedMesh,
    index: number,
    color: number,
    x: number,
    y: number,
    z: number,
    w = 1,
    h = 1,
    d = 1,
    angle = 0
  ) {
    part.position.set(x, y, z);
    part.rotation.set(0, 0, angle);
    part.scale.set(w, h, d);
    set(mesh, index, color);
  }
  function bone(
    index: number,
    color: number,
    r: number,
    x: number,
    y: number,
    z: number,
    u: number,
    v: number,
    w: number
  ) {
    vertex.set(u - x, v - y, w - z);
    part.scale.set(r, vertex.length() + 0.04, r);
    part.position.set((x + u) / 2, (y + v) / 2, (z + w) / 2);
    part.quaternion.setFromUnitVectors(axis, vertex.normalize());
    set(limbs, index, color);
  }
  let initial = true;
  return (t: number) => {
    const turn = ((t - CENTRE_POSE) * Math.PI) / SKATE_BAR;
    // On portrait screens tighten the path without shrinking either partner.
    const width = THREE.MathUtils.smoothstep(window.innerWidth / window.innerHeight, 0.41, 0.82);
    const centre = (0.234 + 1.466 * width) * Math.sin(turn * 0.5);
    for (let i = 0; i < COUNT; i++) {
      const pair = i < 2;
      const lane = i % 2;
      const a = pair
        ? turn + Math.PI * i
        : ((i - 1.5) / (COUNT - 2)) * Math.PI * 2 + (t - CENTRE_POSE) * (lane ? 0.272 : 0.332);
      const dx = lane ? 14.31 : 11.42;
      const dz = lane ? 5.211 : 3.146;
      const x = pair ? centre - TURN_RADIUS * Math.cos(a) : dx * Math.sin(a);
      const z = pair
        ? -9.763 - 0.64 * (1 - width) + TURN_RADIUS * Math.sin(a) - 0.481 * Math.sin(turn)
        : -18 + dz * Math.cos(a);
      const bearing = pair ? a : Math.atan2(dz * Math.sin(a), dx * Math.cos(a));
      const scale = pair ? PAIR_SCALE : i % 4 === 2 ? 0.902 : 1.04;
      origin.position.set(x, ICE_LEVEL, z);
      origin.rotation.y = bearing;
      origin.scale.setScalar(scale);
      origin.updateMatrix();
      const stride = pair ? Math.cos(turn * 2) : Math.sin(3.571 * t + i * 1.842);
      const lift = pair ? 0.5 + 0.5 * Math.cos(turn) : 0;
      const coat = costumes[i % costumes.length];
      const scarf = i % 3 === 1 ? 0xffb620 : cream;
      const hip = 0.88 - 0.064 * stride * stride;
      const shoulder = hip + 0.51;
      const lean = pair ? 0.07 + 0.19 * lift : 0.121;
      const face = skin[i % skin.length];
      place(coats, i, coat, lean * 0.5, hip + 0.269, 0, 1, 1, 1, -lean * 1.55);
      place(skirts, i, coat, -0.021, hip + 0.017, 0, lane ? 0.81 : 1, lane ? 0.62 : 1, lane ? 0.86 : 1);
      place(faces, 2 * i, face, lean, hip + 0.784, 0, 0.166, 0.198, 0.161);
      place(faces, 2 * i + 1, face, lean + 0.16, hip + 0.77, 0, 0.034, 0.043, 0.042);
      place(hats, 3 * i, coat, lean - 0.022, hip + 0.925, 0, 0.178, 0.153, 0.179);
      place(hats, 3 * i + 1, scarf, lean - 0.062, hip + 1.082, 0, 0.078, 0.078, 0.078);
      place(hats, 3 * i + 2, scarf, lean - 0.009, hip + 0.89, 0, 0.188, 0.06, 0.186);
      place(cuffs, i, scarf, lean * 0.86, hip + 0.593, 0);
      const flutter = 0.101 * Math.sin(6 * t + i);
      const neck = lean * 0.86;
      place(ribbons, 2 * i, scarf, neck - 0.314, hip + 0.537, 0, 0.414, 0.095, 0.142, 0.317 + flutter);
      place(
        ribbons,
        2 * i + 1,
        scarf,
        neck - 0.648,
        hip + 0.493 - 0.32 * flutter,
        0,
        0.291,
        0.089,
        0.137,
        -0.101 - 0.93 * flutter
      );
      place(patches, 2 * i, 0x1c1c4f, -0.04, 0.006, 0, 0.469, 1, 0.241);
      place(patches, 2 * i + 1, coat, -0.042, 0.004, 0, 0.62, 1, 0.326);
      for (let j = 0; j < 2; j++) {
        const s = j === 0 ? -1 : 1;
        const k = 2 * i + j;
        place(eyes, k, 0x231427, lean + 0.132, hip + 0.793, s * 0.091, 0.022, 0.026, 0.022);
        const pushing = pair ? (j === 0 ? lift : 0) : Math.max(0, s * stride);
        const toe = pair ? (j === 0 ? -0.247 - 0.496 * lift : 0.052) : 0.147 - 0.548 * pushing;
        const rise = pair ? 0.555 * pushing : 0.137 * pushing;
        const spread = s * (0.129 + (pair ? 0.047 : 0.273) * pushing);
        const ankle = 0.169 + rise;
        const kneeX = (toe - 0.057) * 0.5 + 0.154 * (1 - pushing);
        const kneeY = (hip + ankle) * 0.5 - 0.112 * pushing;
        bone(4 * k, navy, 0.091, 0, hip, s * 0.101, kneeX, kneeY, spread * 0.87);
        bone(4 * k + 1, navy, 0.068, kneeX, kneeY, spread * 0.87, toe - 0.058, ankle, spread);
        place(boots, k, lane ? navy : cream, toe, 0.154 + rise, spread, 0.294, 0.167, 0.143, -0.3 * pushing);
        place(blades, k, 0xb2daf4, toe, 0.046 + rise, spread, 0.339, 0.076, 0.024, -0.3 * pushing);
        // Both partners reach to exactly the same world point.
        const join = pair && j === 1;
        const handX = join ? REACH : pair ? -0.345 : -s * 0.389 * stride;
        const handY = join ? 1.32 : pair ? 1.337 + 0.214 * lift : 1.052 + 0.102 * s * stride;
        const handZ = join ? 0 : s * (pair ? 0.554 : 0.392);
        const elbowX = (lean + handX) * 0.5 - 0.071;
        const elbowY = (shoulder + handY) * 0.5 - 0.099;
        const elbowZ = (s * 0.281 + handZ) * 0.5;
        bone(4 * k + 2, coat, 0.084, lean, shoulder, s * 0.134, elbowX, elbowY, elbowZ);
        bone(4 * k + 3, coat, 0.073, elbowX, elbowY, elbowZ, handX, handY, handZ);
        place(gloves, k, scarf, handX, handY, handZ, 0.09, 0.081, 0.084);
      }
    }
    for (const batch of batches) {
      batch.instanceMatrix.needsUpdate = true;
      if (initial && batch.instanceColor) batch.instanceColor.needsUpdate = true;
    }
    initial = false;
  };
}
