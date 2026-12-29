import * as THREE from 'three';
import { limb } from './stagecraft/bank-limb';
import type { Layer, Point, StreetKit } from './street-kit';
import { type Inlay, inlaid } from './wizard-lathe';

const [BRASS, DULL, BRIGHT] = [0xd0a24e, 0x8f6c32, 0xf0cc7c];
const [GLASS, DEEP] = [0x7fa6cc, 0x1a2846];
const WHOLE: Point = [1, 1, 1];
const HELD = 0.46;

const tube = (hide: number): readonly Inlay[] => [
  [0, 0.012, DEEP],
  [0.02, 0.012, DEEP],
  [0.024, 0, BRASS],
  [0.034, 0.004, BRIGHT],
  [0.031, 0.026, DULL],
  [0.021, 0.036, BRASS],
  [0.021, 0.14, BRASS],
  [0.021, 0.14, BRIGHT],
  [0.029, 0.142, BRIGHT],
  [0.029, 0.158, DULL],
  [0.0265, 0.16, BRASS],
  [0.0265, 0.27, BRASS],
  [0.0265, 0.27, BRIGHT],
  [0.041, 0.274, BRIGHT],
  [0.041, 0.294, DULL],
  [0.037, 0.297, DULL],
  [0.037, 0.297, hide],
  [0.0445, 0.6, hide],
  [0.0445, 0.6, BRIGHT],
  [0.053, 0.604, BRIGHT],
  [0.053, 0.628, DULL],
  [0.049, 0.632, DULL],
  [0.049, 0.632, hide],
  [0.056, 0.88, hide],
  [0.056, 0.88, BRIGHT],
  [0.064, 0.884, BRIGHT],
  [0.0615, 0.905, DULL],
  [0.0625, 0.97, BRASS],
  [0.072, 0.994, BRIGHT],
  [0.071, 1, BRIGHT],
  [0.065, 0.998, DULL],
  [0.0585, 0.95, 0x4a3820],
  [0.0585, 0.94, DEEP],
  [0.03, 0.946, GLASS],
  [0, 0.948, 0xb4d0e8],
];

const kept = new Map<string, THREE.BufferGeometry>();
function shaped(hide: number, sides: number) {
  const name = `${hide} ${sides}`;
  const made = kept.get(name) ?? inlaid(tube(hide), sides);
  kept.set(name, made);
  return made;
}

interface Aim {
  eye: Point;
  end: Point;
  hide?: number;
  layer?: Layer;
}

export function spyglass(kit: StreetKit, { eye, end, hide = 0x5a1f28, layer = 'solid' }: Aim, near = kit.fine): Point {
  const run = new THREE.Vector3(end[0] - eye[0], end[1] - eye[1], end[2] - eye[2]);
  const long = run.length();
  const held = run
    .clone()
    .multiplyScalar(HELD)
    .add(new THREE.Vector3(...eye));
  run.normalize();
  const across = new THREE.Vector3(run.z, 0, -run.x).normalize();
  const over = new THREE.Vector3().crossVectors(across, run);
  const frame = new THREE.Matrix4().makeBasis(across, run, over).scale(new THREE.Vector3(long, long, long));
  kit.within(frame.setPosition(...eye), () => {
    kit.shape(shaped(hide, near ? 18 : 8), layer, 0xffffff, [0, 0, 0], WHOLE);
    if (!near) return;
    const finder = 0.24;
    kit.shape(shaped(0x2c2a44, 10), layer, 0xffffff, [0, 0.34, -0.078], [finder, finder, finder]);
    for (const y of [0.4, 0.53]) kit.slab(layer, BRASS, [0, y, -0.057], [0.014, 0.012, 0.036]);
    for (const side of [-1, 1]) {
      kit.rod(layer, DULL, [side * 0.02, 0.2, 0], [side * 0.054, 0.2, 0], 0.006);
      kit.at(side * 0.052, 0.2, 0, (side * Math.PI) / 2, () => {
        kit.shape(WHEEL, layer, 0xffffff, [0, 0, 0], WHOLE, [Math.PI / 2, 0, 0]);
      });
    }
  });
  return [held.x, held.y, held.z];
}

const WHEEL = inlaid(
  [
    [0, 0, DULL],
    [0.021, 0, DULL],
    [0.021, 0, BRASS],
    [0.022, 0.003, BRIGHT],
    [0.022, 0.009, BRIGHT],
    [0.019, 0.012, BRASS],
    [0.008, 0.012, DULL],
    [0.006, 0.017, BRIGHT],
    [0, 0.018, BRIGHT],
  ],
  12
);

const COLUMN: readonly Inlay[] = [
  [0, 0, DULL],
  [0.21, 0, DULL],
  [0.21, 0, BRASS],
  [0.215, 0.018, BRIGHT],
  [0.2, 0.034, DULL],
  [0.13, 0.05, BRASS],
  [0.07, 0.085, BRASS],
  [0.052, 0.12, DULL],
  [0.052, 0.12, 0x3a2430],
  [0.068, 0.2, 0x4a2c36],
  [0.046, 0.33, 0x3a2430],
  [0.046, 0.33, BRIGHT],
  [0.06, 0.342, BRIGHT],
  [0.06, 0.366, DULL],
  [0.04, 0.38, BRASS],
  [0.034, 0.42, BRASS],
  [0, 0.425, BRASS],
];
const [NEAR_COLUMN, FAR_COLUMN] = [inlaid(COLUMN, 20), inlaid(COLUMN, 8)];

export function pillarMount(kit: StreetKit, [x, y, z]: Point, held: number, yaw: number, layer: Layer = 'solid') {
  kit.at(x, y, z, yaw, () => {
    const tall = held - 0.17;
    kit.shape(kit.fine ? NEAR_COLUMN : FAR_COLUMN, layer, 0xffffff, [0, 0, 0], [1, tall / 0.42, 1]);
    for (const side of [-1, 1]) {
      const arm = limb(
        [
          [0, tall - 0.02, 0, 0.024],
          [side * 0.075, tall + 0.03, 0, 0.022],
          [side * 0.108, held - 0.06, 0, 0.018],
          [side * 0.104, held + 0.025, 0, 0.02],
        ],
        { sides: kit.fine ? 8 : 5, steps: kit.fine ? 9 : 4 }
      );
      kit.shape(arm, layer, BRASS, [0, 0, 0], WHOLE);
      arm.dispose();
      kit.at(side * 0.118, held, 0, (side * Math.PI) / 2, () =>
        kit.shape(WHEEL, layer, 0xffffff, [0, 0, 0], [2, 2, 2], [Math.PI / 2, 0, 0])
      );
    }
    kit.rod(layer, DULL, [-0.12, held, 0], [0.12, held, 0], 0.012);
  });
}

const LEG: readonly Inlay[] = [
  [0, 0, DULL],
  [0.016, 0.004, BRASS],
  [0.021, 0.07, BRIGHT],
  [0.021, 0.07, 0x5a3820],
  [0.024, 0.3, 0x6e4426],
  [0.034, 0.52, 0x7a4c2c],
  [0.024, 0.74, 0x6e4426],
  [0.03, 0.96, 0x5a3820],
  [0.03, 0.96, BRASS],
  [0.032, 1, BRIGHT],
  [0, 1, BRASS],
];
const [NEAR_LEG, FAR_LEG] = [inlaid(LEG, 8), inlaid(LEG, 5)];

export function tripod(kit: StreetKit, [x, y, z]: Point, ground: number, spread: number, layer: Layer = 'solid') {
  const hub = y - 0.16;
  for (let i = 0; i < 3; i++) {
    const turn = (i / 3) * Math.PI * 2 + Math.PI / 3;
    const [dx, dz] = [Math.sin(turn), Math.cos(turn)];
    const run = new THREE.Vector3(dx * (0.05 - spread), hub - ground, dz * (0.05 - spread));
    const long = run.length();
    const lie = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), run.clone().normalize());
    const frame = new THREE.Matrix4()
      .makeRotationFromQuaternion(lie)
      .setPosition(x + dx * spread, ground, z + dz * spread);
    kit.within(frame, () => kit.shape(kit.fine ? NEAR_LEG : FAR_LEG, layer, 0xffffff, [0, 0, 0], [1, long, 1]));
    if (!kit.fine) continue;
    const next = turn + (Math.PI * 2) / 3;
    const [low, r] = [ground + (hub - ground) * 0.34, spread * 0.66 + 0.02];
    kit.rod(layer, DULL, [x + dx * r, low, z + dz * r], [x + Math.sin(next) * r, low, z + Math.cos(next) * r], 0.008);
  }
  kit.shape(HUB, layer, 0xffffff, [x, hub - 0.03, z], WHOLE);
}

const HUB = inlaid(
  [
    [0, 0, DULL],
    [0.05, 0.004, DULL],
    [0.085, 0.03, BRASS],
    [0.085, 0.05, BRIGHT],
    [0.05, 0.07, BRASS],
    [0.03, 0.1, BRASS],
    [0.05, 0.13, BRIGHT],
    [0, 0.135, BRASS],
  ],
  12
);
