import * as THREE from 'three';
import { LENGTHS } from '../figure-bones';
import { bend, type Vec } from '../figure-maths';
import type { Rig } from '../figure-rig';
import { mix, smooth } from '../figure-sculpt';
import { girthAt, type Moment } from './covent-garden-gown';

const TAU = Math.PI * 2;
const RAVEN = 0xc9781a;
const NIGHT = 0xa3241c;
const PATCH = 0xffd97a;
/** The elbows of `strike` point the same way. */
export const POLES: readonly Vec[] = [
  [0.5, -0.55, -0.75],
  [-0.5, -0.55, -0.75],
];

/** One long, hangs from the origin along y with its best side to z. Width and length are one metre. */
function feather(fine: boolean) {
  const rows = fine ? 9 : 4;
  const [places, tones, faces]: [number[], number[], number[]] = [[], [], []];
  for (let r = 0; r <= rows; r++) {
    const v = r / rows;
    const wide = 0.5 * Math.sin(Math.PI * Math.min(1, 0.12 + v * 0.78)) ** 0.7 * (1 - 0.94 * smooth(0.84, 1, v));
    const notch = fine && r % 3 === 1 ? 0.86 : 1;
    for (const side of [-1, 0, 1]) {
      places.push(side * wide * (side > 0 ? 1.12 : 0.84) * notch, v, (side ? -0.035 : 0.035) - 0.11 * v * v);
      const light = side ? 0.72 + 0.5 * v : 1.7;
      tones.push(light * 0.92, light * (side ? 1.06 : 1), light * (side ? 1.2 : 1));
    }
  }
  for (let r = 0; r < rows; r++)
    for (const c of [0, 1]) {
      const a = r * 3 + c;
      faces.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

interface Quill {
  /** On an arm, the side it is on; anywhere else, 0. */
  side: -1 | 0 | 1;
  /** Along the arm from the shoulder, or the way round the dress. */
  on: number;
  /** Where it is rooted on the dress. */
  y: number;
  long: number;
  wide: number;
  /** Lean from level when the wings are open, in radians. */
  lean: number;
  proud: number;
  colour: number;
}

const spread = (count: number, at: (share: number, i: number) => Omit<Quill, 'side'>) =>
  ([-1, 1] as const).flatMap((side) =>
    Array.from({ length: count }, (_, i): Quill => ({ side, ...at(i / (count - 1), i) }))
  );

function wingQuills(fine: boolean) {
  const some = (many: number, few: number) => (fine ? many : few);
  return [
    ...spread(some(9, 6), (k) => ({
      on: mix(1, 0.84, k),
      y: 0,
      long: mix(0.86, 1.02, Math.sin(k * Math.PI * 0.8)),
      wide: 0.17,
      lean: mix(1.02, -0.36, k),
      proud: -0.012 - k * 0.012,
      colour: RAVEN,
    })),
    ...spread(some(10, 7), (k) => ({
      on: mix(0.82, 0.08, k),
      y: 0,
      long: mix(0.84, 0.52, k),
      wide: 0.19,
      lean: mix(-0.46, -1.4, k),
      proud: -0.03 - k * 0.01,
      colour: NIGHT,
    })),
    ...spread(some(12, 7), (k, i) => ({
      on: mix(1, 0.05, k),
      y: 0,
      long: mix(0.46, 0.34, k),
      wide: 0.14,
      lean: mix(0.6, -1.36, k ** 0.8),
      proud: 0.012 + (i % 2) * 0.006,
      colour: k > 0.24 && k < 0.8 ? PATCH : RAVEN,
    })),
    ...(fine
      ? spread(12, (k, i) => ({
          on: mix(0.98, 0, k),
          y: 0,
          long: 0.2,
          wide: 0.1,
          lean: mix(0.5, -1.3, k),
          proud: 0.034 + (i % 2) * 0.006,
          colour: NIGHT,
        }))
      : []),
  ];
}

function dressQuills(fine: boolean) {
  const ring = (count: number, y: number, long: number, wide: number, colour: number): Quill[] =>
    Array.from({ length: count }, (_, i) => ({
      side: 0,
      on: ((i + 0.5) / count) * TAU,
      y,
      long: long * (0.88 + 0.24 * ((i * 0.618) % 1)),
      wide,
      lean: 0,
      proud: 0.012 + (i % 2) * 0.008,
      colour,
    }));
  return fine
    ? [...ring(30, 0.6, 0.36, 0.17, RAVEN), ...ring(26, 0.82, 0.32, 0.13, NIGHT), ...ring(24, 1.03, 0.28, 0.1, RAVEN)]
    : [...ring(16, 0.62, 0.4, 0.28, RAVEN), ...ring(14, 1.03, 0.34, 0.16, NIGHT)];
}

/** Behind the neck, as high as the crown. */
const ruff = (fine: boolean): Quill[] =>
  Array.from({ length: fine ? 17 : 9 }, (_, i) => {
    const share = (i / (fine ? 16 : 8)) * 2 - 1;
    return {
      side: 0,
      on: Math.PI + share * 1.35,
      y: 9,
      long: 0.36 - 0.1 * Math.abs(share),
      wide: 0.1,
      lean: share,
      proud: 0,
      colour: i % 2 ? NIGHT : RAVEN,
    };
  });

/** Every feather of the dress in one drawing call. Rooted in the frame of the figure that wears it. */
export function plumage(model: THREE.Object3D, fine: boolean) {
  const quills = [...wingQuills(fine), ...dressQuills(fine), ...ruff(fine)];
  const down = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.36,
    metalness: 0.12,
    side: THREE.DoubleSide,
  });
  down.userData.surface = 'none';
  const feathers = new THREE.InstancedMesh(feather(fine), down, quills.length);
  feathers.name = 'gown-feathers';
  feathers.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  feathers.frustumCulled = false;
  quills.forEach(({ colour }, i) => {
    feathers.setColorAt(i, new THREE.Color(colour));
  });
  model.add(feathers);

  const [root, way, out, side, matrix] = [
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Matrix4(),
  ];
  const nowhere = new THREE.Matrix4().makeScale(0, 0, 0);
  const arms: [shoulder: Vec, elbow: Vec, palm: Vec][] = [0, 1].map(() => [
    root.toArray(),
    root.toArray(),
    root.toArray(),
  ]);

  function onArm({ side: hand, on, lean, proud }: Quill, open: number) {
    const arm = arms[hand > 0 ? 0 : 1];
    const lower = on < 0.5 ? 0 : 1;
    const [from, to, share] = [arm[lower], arm[lower + 1], on * 2 - lower];
    root.set(mix(from[0], to[0], share), mix(from[1], to[1], share), mix(from[2], to[2], share) + proud);
    const angle = mix(-1.44, lean, open);
    way.set(hand * Math.cos(angle), Math.sin(angle), mix(-0.12, -0.2 - 0.12 * on, open)).normalize();
    out.set(hand * mix(0.5, 0.06, open), 0.05, 1);
  }

  function onDress({ on, y, proud }: Quill) {
    const reach = girthAt(y, on) + proud;
    const lower = girthAt(Math.max(0, y - 0.3), on) + 0.05;
    root.set(Math.sin(on) * reach, y, Math.cos(on) * reach);
    way.set(Math.sin(on) * (lower - reach), -0.3, Math.cos(on) * (lower - reach)).normalize();
    out.set(Math.sin(on), 0.2, Math.cos(on));
  }

  function onNeck({ on, lean }: Quill) {
    root.set(Math.sin(on) * 0.115, 1.34 - 0.05 * Math.abs(lean), Math.cos(on) * 0.09 - 0.01);
    way.set(Math.sin(on) * 0.62, 1.05 - 0.45 * Math.abs(lean), -0.32).normalize();
    out.set(-Math.sin(on) * 0.4, 0.1, 1);
  }

  return (moment: Moment, rig: Rig) => {
    const { burn, heal, open } = moment;
    const healed = mix(1.52, -0.16, heal);
    arms.forEach((arm, i) => {
      arm[0] = rig.shoulder(i);
      arm[2] = rig.hands[i].at;
      arm[1] = bend(arm[0], arm[2], LENGTHS.upper, LENGTHS.fore, POLES[i]);
    });
    quills.forEach((quill, i) => {
      const { side: hand, y, long, wide } = quill;
      const isRuff = y === 9;
      const grown =
        hand || isRuff
          ? smooth(1.2, 1.44, burn) * smooth(1.2, 1.5, healed)
          : smooth(y - 0.12, y + 0.12, burn) * smooth(y - 0.24, y, healed);
      if (grown < 0.01) {
        feathers.setMatrixAt(i, nowhere);
        return;
      }
      if (hand) onArm(quill, open);
      else if (isRuff) onNeck(quill);
      else onDress(quill);
      out.addScaledVector(way, -out.dot(way)).normalize();
      side.crossVectors(way, out);
      const length = long * grown * (hand ? mix(0.42, 1, open) : isRuff ? mix(0.5, 1, open) : 1);
      const width = wide * grown * (hand ? mix(0.6, 1, open) : 1);
      matrix.makeBasis(side.multiplyScalar(width), way.multiplyScalar(length), out.multiplyScalar(length));
      matrix.setPosition(root);
      feathers.setMatrixAt(i, matrix);
    });
    feathers.instanceMatrix.needsUpdate = true;
  };
}
