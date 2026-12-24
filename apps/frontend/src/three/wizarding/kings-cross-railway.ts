import * as THREE from 'three';
import { HALF_DRUM } from '../front-shapes';
import { modelled } from '../modelled';
import { TRACK, WALL } from '../stagecraft/kings-cross-engine';
import { lit, type StreetKit } from '../street-kit';

const GAUGE = 1.13;
const LINE = new THREE.CatmullRomCurve3(
  [
    [-8.2, TRACK, WALL - 0.6],
    [-8.2, TRACK, -24],
    [-8.25, TRACK + 0.02, -20],
    [-9.2, 5.9, -15.6],
    [-12.2, 8.4, -12.4],
    [-16.8, 12.6, -11.6],
    [-21, 17.4, -13.4],
    [-23, 22.4, -17.6],
  ].map((at) => new THREE.Vector3(...at))
);

/** The line out of the station, which needs no viaduct. */
export function skyRails(kit: StreetKit) {
  const steps = kit.fine ? 44 : 24;
  const side = new THREE.Vector3();
  const rail = (u: number, left: number) => {
    const [at, way] = [LINE.getPointAt(u), LINE.getTangentAt(u)];
    side.set(-way.z, 0, way.x).normalize();
    const { x, y, z } = at.addScaledVector(side, left * GAUGE);
    return [x, y - 0.06, z] as const;
  };
  for (let i = 0; i < steps; i++) {
    const [u, next] = [i / steps, (i + 1) / steps];
    const fading = (1 - u) ** 1.4;
    for (const left of [-1, 1])
      kit.rod('glow', lit(0xffb95c, 0.12 + 1.5 * fading), rail(u, left), rail(next, left), 0.055);
  }
  const sleepers = kit.fine ? 58 : 34;
  for (let i = 0; i < sleepers; i++) {
    const u = (i + 0.5) / sleepers;
    const astray = Math.max(0, u - 0.45);
    if (u > 0.62 && i % 3 === 0) continue;
    const { x, y, z } = LINE.getPointAt(u);
    const way = LINE.getTangentAt(u);
    kit.slab(
      'solid',
      [0x5a3f2c, 0x4a3426, 0x6b4a30][i % 3],
      [x + astray * Math.sin(i * 7), y - 0.15 + astray * 0.9 * Math.sin(i * 5), z],
      [2.75, 0.11, 0.3],
      [-Math.asin(way.y), Math.atan2(way.x, way.z), astray * 0.9 * Math.sin(i * 3)]
    );
  }
}

function coach(first: boolean) {
  return modelled((kit) => {
    const [body, sole, gilt, warm] = [0x4a1220, 0x120c14, 0x8a6224, lit(0xffb552, 1.5)];
    kit.box('solid', sole, [0, 0, 0], [2, 0.5, 7]);
    if (first) {
      kit.slab('solid', body, [0, 1.5, 0.9], [1.7, 1.7, 4.8]);
      kit.slab('solid', sole, [0, 1.5, 3.6], [1.75, 1.75, 0.7]);
      kit.slab('solid', sole, [0, 2.9, 2.9], [0.45, 1.3, 0.45]);
      kit.slab('solid', gilt, [0, 2.55, 0.6], [0.6, 0.6, 0.6]);
      kit.slab('solid', body, [0, 1.8, -2.4], [2.1, 2.6, 1.9]);
      kit.slab('solid', warm, [0, 2.3, -2.4], [2.14, 0.8, 0.9]);
      kit.slab('solid', lit(0xffe2a0, 2.2), [0, 2.1, 3.98], [0.5, 0.5, 0.06]);
      return;
    }
    kit.slab('solid', body, [0, 1.45, 0], [2.1, 1.9, 6.7]);
    kit.shape(HALF_DRUM, 'solid', sole, [0, 2.4, -3.45], [1.12, 0.62, 6.9]);
    for (let i = 0; i < 5; i++) kit.slab('solid', warm, [0, 1.75, (i - 2) * 1.25], [2.16, 0.75, 0.85]);
    kit.slab('solid', gilt, [0, 1.12, 0], [2.14, 0.1, 6.6]);
  });
}

const [COACHES, GAP, RUN, PACE] = [5, 7.7, 190, 8.5];

/** The one that left on time. */
export function skyExpress(group: THREE.Group) {
  const paint = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  const [front, coaches] = [new THREE.Mesh(coach(true), paint), new THREE.InstancedMesh(coach(false), paint, COACHES)];
  coaches.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  coaches.frustumCulled = false;
  front.name = 'sky-express';
  coaches.name = 'sky-express-coaches';
  group.add(front, coaches);
  const height = (x: number) => 40 + 3.4 * Math.sin(x * 0.055) + 2 * Math.sin(x * 0.13 + 1);
  const spot = new THREE.Object3D();
  const put = (part: THREE.Object3D, x: number) => {
    part.position.set(x, height(x), -72);
    part.rotation.set(-Math.atan2(height(x + 1) - height(x - 1), 2), Math.PI / 2, 0, 'YXZ');
    part.scale.setScalar(1.25);
  };
  return (t: number) => {
    const x = -RUN / 2 + ((t * PACE + 62) % RUN);
    put(front, x);
    for (let i = 0; i < COACHES; i++) {
      put(spot, x - (i + 1) * GAP * 1.25);
      spot.updateMatrix();
      coaches.setMatrixAt(i, spot.matrix);
    }
    coaches.instanceMatrix.needsUpdate = true;
  };
}
