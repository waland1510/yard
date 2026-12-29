import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FINE_RING, HALF_DRUM } from '../front-shapes';
import type { Steps } from '../in-turns';
import { modelled } from '../modelled';
import { type Cast, clay, type Limb, type Lump, sculpt, sculptAhead } from '../sculpture';
import type { Point, StreetKit } from '../street-kit';
import type { Stage } from '../world-set';
import { bow } from './ribbon-bow';

const [SKIN, CURL, PALE] = [0xffb3d6, 0xff7fba, 0xffc9e2];

const TRUNK: readonly (Lump | Limb)[] = [
  { from: [0, 0.68, -0.3], to: [0, 0.72, 0.16], thick: [0.12, 0.17] },
  { from: [0, 0.74, 0.2], to: [0, 1.02, 0.3], thick: [0.12, 0.075] },
  ...[-1, 1].flatMap((side): Limb[] => [
    { from: [side * 0.09, 0.66, 0.2], to: [side * 0.09, 0.05, 0.22], thick: [0.065, 0.042] },
    { from: [side * 0.09, 0.66, -0.3], to: [side * 0.095, 0.36, -0.34], thick: [0.09, 0.05] },
    { from: [side * 0.095, 0.36, -0.34], to: [side * 0.095, 0.05, -0.3], thick: [0.05, 0.042] },
  ]),
];
const trunk = clay(TRUNK, 0.09);
const FACE: readonly (Lump | Limb)[] = [
  { at: [0, 0, 0], size: [0.095, 0.1, 0.11] },
  { from: [0, -0.02, 0.06], to: [0, -0.05, 0.27], thick: [0.062, 0.04] },
];
const face = clay(FACE, 0.08);

const trunkCast = (fine: boolean): Cast => ({
  low: [-0.22, -0.02, -0.52],
  high: [0.22, 1.14, 0.46],
  cell: fine ? 0.026 : 0.05,
  colour: new THREE.Color(SKIN),
  patina: new THREE.Color(0xf07fb4),
});
const faceCast = (fine: boolean): Cast => ({
  low: [-0.16, -0.16, -0.18],
  high: [0.16, 0.16, 0.36],
  cell: fine ? 0.02 : 0.035,
  colour: new THREE.Color(SKIN),
  patina: new THREE.Color(0xf49ac4),
});

export function* poodleAhead(fine: boolean): Steps<void> {
  yield* sculptAhead(trunk, trunkCast(fine));
  yield* sculptAhead(face, faceCast(fine));
}

const [CURLS, OUT, ROUND] = [34, 0.86, 0.34];

function curly(detail: number) {
  const smooth = new THREE.IcosahedronGeometry(1, detail);
  smooth.deleteAttribute('normal');
  smooth.deleteAttribute('uv');
  const ball = mergeVertices(smooth, 1e-3);
  const { position } = ball.attributes;
  const [fur, pale, tones] = [new THREE.Color(CURL), new THREE.Color(PALE), new Float32Array(position.count * 3)];
  const middles = Array.from({ length: CURLS }, (_, i) => {
    const up = 1 - (2 * (i + 0.5)) / CURLS;
    const [flat, angle] = [Math.sqrt(1 - up * up), i * 2.39996];
    return new THREE.Vector3(Math.cos(angle) * flat, up, Math.sin(angle) * flat);
  });
  const way = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    way.fromBufferAttribute(position, i).normalize();
    let [far, nearest, near] = [0, 0, -1];
    for (const [k, middle] of middles.entries()) {
      const along = way.dot(middle);
      if (along > near) [near, nearest] = [along, k];
      const within = ROUND ** 2 - OUT ** 2 * (1 - along ** 2);
      if (along > 0 && within > 0) far = Math.max(far, OUT * along + Math.sqrt(within));
    }
    way.multiplyScalar(Math.max(far, 0.92));
    position.setXYZ(i, way.x, way.y, way.z);
    (nearest % 3 ? fur : pale).toArray(tones, i * 3);
  }
  ball.setAttribute('color', new THREE.BufferAttribute(tones, 3));
  ball.computeVertexNormals();
  return ball;
}
const [BIG_CURLS, SMALL_CURLS, FAR_CURLS] = [curly(8), curly(5), curly(2)];

function pompom(kit: StreetKit, at: Point, size: number, fine: boolean) {
  const shape = fine ? (size > 0.12 ? BIG_CURLS : SMALL_CURLS) : FAR_CURLS;
  kit.shape(shape, 'solid', 0xffffff, at, [size, size, size], [size * 9, size * 5, 0]);
}

function bodied(fine: boolean) {
  return modelled((kit) => {
    kit.shape(sculpt(trunk, trunkCast(fine)), 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
    pompom(kit, [0, 0.78, 0.16], 0.24, fine);
    pompom(kit, [0, 0.72, -0.34], 0.17, fine);
    for (const side of [-1, 1])
      for (const z of [0.22, -0.31]) {
        pompom(kit, [side * 0.1, 0.17, z], 0.09, fine);
        kit.ball('solid', PALE, [side * 0.1, 0.045, z + 0.04], [0.05, 0.04, 0.075]);
      }
    kit.shape(FINE_RING, 'solid', 0xffd36e, [0, 0.98, 0.29], [0.1, 0.1, 0.24], [Math.PI / 2 - 0.35, 0, 0]);
  });
}

const headed = (fine: boolean) =>
  modelled((kit) => {
    kit.shape(sculpt(face, faceCast(fine)), 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
    pompom(kit, [0, 0.16, -0.03], 0.155, fine);
    for (const side of [-1, 1]) {
      pompom(kit, [side * 0.15, -0.03, -0.02], 0.085, fine);
      pompom(kit, [side * 0.165, -0.13, -0.01], 0.08, fine);
      kit.ball('solid', 0x2a1420, [side * 0.052, 0.032, 0.088], [0.019, 0.024, 0.016]);
      kit.shape(HALF_DRUM, 'solid', 0xff4f9e, [side * 0.052, 0.05, 0.1], [0.026, 0.012, 0.02]);
    }
    kit.ball('solid', 0x3a1828, [0, -0.028, 0.305], [0.024, 0.02, 0.018]);
    bow(kit, [0, 0.33, 0.06], 0.3, 0xf0207f);
  });

/** Waits for somebody who is having one more macaron. Tied to `post`. */
export function waitingPoodle(stage: Stage, [x, y, z]: Point, yaw: number, size: number, post: Point) {
  const { kit, group, fine, onTick } = stage;
  const fur = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  fur.userData.surface = 'none';
  const dog = new THREE.Group();
  dog.name = 'waiting-poodle';
  dog.position.set(x, y, z);
  dog.rotation.y = yaw;
  dog.scale.setScalar(size);
  const [body, head, tail] = [
    bodied(fine),
    headed(fine),
    modelled((tuft) => {
      tuft.rod('solid', SKIN, [0, 0, 0], [0, 0.24, -0.09], 0.026);
      pompom(tuft, [0, 0.3, -0.11], 0.1, fine);
    }),
  ].map((shape) => {
    const part = new THREE.Mesh(shape, fur);
    part.castShadow = fine;
    dog.add(part);
    return part;
  });
  head.position.set(0, 1.14, 0.33);
  tail.position.set(0, 0.8, -0.42);
  group.add(dog);
  onTick((t) => {
    const hope = Math.max(0, Math.sin(t * 0.42)) ** 3;
    head.rotation.set(-0.08 - 0.12 * hope, -0.95 + 0.5 * Math.sin(t * 0.31), 0.24 * Math.sin(t * 0.8) * (0.4 + hope));
    tail.rotation.set(0, 0, (0.22 + 0.3 * hope) * Math.sin(t * 9));
    body.scale.y = 1 + 0.006 * Math.sin(t * 2.2);
  });
  const neck: Point = [x + Math.sin(yaw) * 0.34 * size, y + 0.96 * size, z + Math.cos(yaw) * 0.34 * size];
  let from = neck;
  for (let i = 1; i <= 6; i++) {
    const s = i / 6;
    const to: Point = [
      neck[0] + (post[0] - neck[0]) * s,
      neck[1] + (post[1] - neck[1]) * s - 0.9 * s * (1 - s),
      neck[2] + (post[2] - neck[2]) * s,
    ];
    kit.rod('trim', 0xf0207f, from, to, 0.012);
    from = to;
  }
}
