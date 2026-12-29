import * as THREE from 'three';
import { WHOLE } from '../court-kit';
import { CONE, RING } from '../front-shapes';
import { type Joint, limb } from '../stagecraft/bank-limb';
import { lit, type Point, type StreetKit } from '../street-kit';
import { petal } from '../wizard-blooms';
import { wingSkin } from '../wizard-wings';

const [PALE, STONE, WORN, DARK] = [0xaaa3b4, 0x8d8798, 0x77717f, 0x575263];
const [CAP, BAND] = [0x8e2440, 0xf0e6d0];

interface Perch {
  yaw: number;
  size: number;
  /** One of them sleeps, and does it properly. */
  asleep?: boolean;
}

function carving(kit: StreetKit) {
  const cast = (colour: number, joints: readonly Joint[], sides = 7, steps = joints.length * 2) => {
    const made = limb(joints, { sides, steps });
    kit.shape(made, 'solid', colour, [0, 0, 0], WHOLE);
    made.dispose();
  };
  const paw = ([x, y, z]: Point, out: number, size: number) => {
    for (const toe of [-1, 0, 1]) {
      const dx = toe * 0.036 * size + out * 0.02;
      cast(
        STONE,
        [
          [x + dx * 0.6, y + 0.02 * size, z - 0.02, 0.03 * size],
          [x + dx * 1.2, y + 0.022 * size, z + 0.07 * size, 0.029 * size],
          [x + dx * 1.35, y - 0.012 * size, z + 0.12 * size, 0.018 * size],
          [x + dx * 1.35, y - 0.03 * size, z + 0.125 * size, 0.003],
        ],
        6,
        5
      );
      const tip: Point = [x + dx * 1.35, y - 0.012 * size, z + 0.125 * size];
      kit.shape(CONE, 'solid', DARK, tip, [0.011 * size, 0.05 * size, 0.011 * size], [2.5, 0, 0]);
    }
  };
  return { cast, paw };
}

function head(kit: StreetKit, y: number, z: number, asleep: boolean) {
  const { cast } = carving(kit);
  cast(
    STONE,
    [
      [0, y, z - 0.17, 0.02],
      [0, y + 0.01, z - 0.13, 0.11],
      [0, y + 0.02, z - 0.03, 0.15],
      [0, y, z + 0.08, 0.125],
      [0, y - 0.025, z + 0.17, 0.094],
      [0, y - 0.03, z + 0.235, 0.078],
      [0, y - 0.03, z + 0.262, 0.04],
      [0, y - 0.03, z + 0.268, 0.004],
    ],
    12,
    16
  );
  cast(
    WORN,
    [
      [0, y - 0.1, z - 0.04, 0.03],
      [0, y - 0.118, z + 0.04, 0.076],
      [0, y - 0.116, z + 0.15, 0.076],
      [0, y - 0.108, z + 0.225, 0.054],
      [0, y - 0.106, z + 0.242, 0.004],
    ],
    10,
    10
  );
  kit.ball('solid', DARK, [0, y + 0.012, z + 0.258], [0.036, 0.024, 0.022]);
  for (const side of [-1, 1]) {
    kit.shape(CONE, 'solid', PALE, [side * 0.052, y - 0.1, z + 0.21], [0.014, 0.075, 0.014], [0.1, 0, side * -0.12]);
    cast(
      PALE,
      [
        [side * 0.018, y + 0.05, z + 0.155, 0.012],
        [side * 0.06, y + (asleep ? 0.082 : 0.074), z + 0.13, 0.026],
        [side * 0.118, y + (asleep ? 0.086 : 0.112), z + 0.062, 0.026],
        [side * 0.15, y + 0.1, z - 0.02, 0.006],
      ],
      7,
      7
    );
    cast(
      DARK,
      [
        [side * 0.062, y + 0.11, z - 0.03, 0.04],
        [side * 0.115, y + 0.21, z - 0.05, 0.031],
        [side * 0.13, y + 0.29, z - 0.12, 0.02],
        [side * 0.105, y + 0.32, z - 0.2, 0.004],
      ],
      7,
      9
    );
    const ear = petal({ long: 0.24, wide: 0.13, cup: 0.05, curl: 0.03, point: 0.8 });
    kit.shape(ear, 'solid', STONE, [side * 0.125, y + 0.035, z - 0.04], WHOLE, [0.15, side * 0.5, side * -1.05]);
    ear.dispose();
    const eye: Point = [side * 0.078, y + 0.036, z + 0.112];
    if (asleep) {
      kit.ball('solid', PALE, eye, [0.038, 0.032, 0.03]);
      for (let i = 0; i < 3; i++)
        kit.slab(
          'solid',
          DARK,
          [eye[0] + side * (i - 1) * 0.018, eye[1] - 0.014 - (i === 1 ? 0.006 : 0), eye[2] + 0.028 - i * 0.004],
          [0.02, 0.007, 0.008],
          [0, side * 0.4, side * (i - 1) * 0.4]
        );
    } else kit.ball('glow', lit(0xffab3d, 2.6), eye, [0.032, 0.026, 0.026]);
  }
}

function nightcap(kit: StreetKit, y: number, z: number) {
  const { cast } = carving(kit);
  cast(
    CAP,
    [
      [0.005, y + 0.09, z - 0.03, 0.128],
      [0, y + 0.17, z - 0.045, 0.118],
      [-0.05, y + 0.26, z - 0.08, 0.075],
      [-0.15, y + 0.27, z - 0.12, 0.046],
      [-0.235, y + 0.17, z - 0.13, 0.028],
      [-0.25, y + 0.09, z - 0.12, 0.012],
    ],
    12,
    14
  );
  kit.shape(RING, 'solid', BAND, [0.005, y + 0.098, z - 0.032], [0.128, 0.128, 0.36], [Math.PI / 2 - 0.08, 0, 0]);
  for (let i = 0; i < 7; i++) {
    const turn = i * 2.4;
    const up = (i / 6 - 0.5) * 0.05;
    kit.bud(
      'solid',
      BAND,
      [-0.25 + Math.sin(turn) * 0.026, y + 0.07 + up, z - 0.12 + Math.cos(turn) * 0.026],
      0.032,
      i
    );
  }
}

function wing(kit: StreetKit, side: number, asleep: boolean) {
  const { cast } = carving(kit);
  const spread = (points: readonly Point[]) => points.map(([x, y, z]): Point => [side * x, y, z]);
  const [root, wrist, first, second, third, foot] = spread(
    asleep
      ? [
          [0.1, 0.6, -0.12],
          [0.26, 0.82, -0.24],
          [0.44, 0.5, -0.28],
          [0.36, 0.26, -0.3],
          [0.24, 0.12, -0.28],
          [0.12, 0.3, -0.2],
        ]
      : [
          [0.1, 0.6, -0.12],
          [0.32, 1.02, -0.24],
          [0.82, 1.12, -0.34],
          [0.76, 0.72, -0.36],
          [0.5, 0.4, -0.32],
          [0.14, 0.32, -0.2],
        ]
  );
  const bone = (a: Point, b: Point, thick: number, thin: number) =>
    cast(
      STONE,
      [
        [...a, thick],
        [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.02, (a[2] + b[2]) / 2, (thick + thin) / 2],
        [...b, thin],
      ],
      6,
      4
    );
  bone(root, wrist, 0.05, 0.034);
  kit.shape(CONE, 'solid', DARK, wrist, [0.026, 0.11, 0.026], [-0.3, 0, side * -0.3]);
  for (const tip of [first, second, third]) bone(wrist, tip, 0.024, 0.006);
  for (const [a, b] of side > 0
    ? [
        [first, second],
        [second, third],
        [third, foot],
      ]
    : [
        [second, first],
        [third, second],
        [foot, third],
      ]) {
    const skin = wingSkin(wrist, a, b);
    kit.shape(skin, 'solid', WORN, [0, 0, 0], WHOLE);
    skin.dispose();
  }
}

function carved(kit: StreetKit, asleep: boolean) {
  const { cast, paw } = carving(kit);
  cast(
    STONE,
    [
      [0, 0.05, -0.08, 0.02],
      [0, 0.13, -0.08, 0.19],
      [0, 0.32, -0.05, 0.205],
      [0, 0.52, 0.01, 0.17],
      [0, 0.66, 0.05, 0.12],
      [0, 0.78, 0.06, 0.09],
    ],
    12,
    14
  );
  for (let i = 0; i < 5; i++)
    kit.ball('solid', i % 2 ? PALE : STONE, [0, 0.2 + i * 0.085, 0.13 + i * 0.012], [0.1 - i * 0.008, 0.05, 0.045]);
  for (const side of [-1, 1]) {
    cast(STONE, [
      [side * 0.12, 0.6, 0.02, 0.05],
      [side * 0.18, 0.5, 0.05, 0.075],
      [side * 0.2, 0.32, 0.06, 0.055],
      [side * 0.16, 0.16, 0.2, 0.045],
      [side * 0.15, 0.05, 0.24, 0.05],
      [side * 0.15, 0.02, 0.24, 0.02],
    ]);
    paw([side * 0.15, 0.02, 0.24], side, 1);
    cast(
      WORN,
      [
        [side * 0.13, 0.36, -0.1, 0.03],
        [side * 0.2, 0.3, -0.04, 0.115],
        [side * 0.25, 0.2, 0.06, 0.11],
        [side * 0.26, 0.09, 0.05, 0.07],
        [side * 0.27, 0.04, 0.08, 0.03],
      ],
      9,
      9
    );
    paw([side * 0.28, 0.015, 0.12], side, 0.9);
    wing(kit, side, asleep);
  }
  cast(WORN, [
    [0, 0.12, -0.2, 0.06],
    [0.16, 0.05, -0.32, 0.045],
    [0.36, 0.045, -0.24, 0.036],
    [0.43, 0.045, -0.04, 0.027],
    [0.4, 0.045, 0.14, 0.018],
    [0.37, 0.045, 0.2, 0.006],
  ]);
  const spade = petal({ long: 0.16, wide: 0.12, cup: -0.03, curl: 0, point: 1.1, belly: 0.34 });
  kit.shape(spade, 'solid', DARK, [0.385, 0.045, 0.17], WHOLE, [Math.PI / 2, 0, 0.35]);
  spade.dispose();
  const [y, z] = asleep ? [0.74, 0.16] : [0.89, 0.09];
  head(kit, y, z, asleep);
  if (asleep) nightcap(kit, y, z);
}

function rough(kit: StreetKit, asleep: boolean) {
  kit.clump('solid', STONE, [0, 0.42, 0], [0.25, 0.36, 0.25]);
  const [y, z] = asleep ? [0.72, 0.2] : [0.86, 0.12];
  kit.clump('solid', STONE, [0, y, z], [0.18, 0.165, 0.18]);
  kit.clump('solid', STONE, [0, y - 0.07, z + 0.16], [0.115, 0.08, 0.1]);
  for (const side of [-1, 1]) {
    kit.shape(CONE, 'solid', DARK, [side * 0.09, y + 0.1, z - 0.02], [0.05, 0.26, 0.05], [-0.5, 0, -side * 0.4]);
    kit.shape(CONE, 'solid', STONE, [side * 0.14, y + 0.02, z], [0.06, 0.2, 0.03], [0, 0, -side * 1.25]);
    if (asleep) kit.slab('solid', DARK, [side * 0.075, y + 0.03, z + 0.16], [0.07, 0.014, 0.03], [0, 0, side * 0.2]);
    else kit.ball('glow', lit(0xffab3d, 2.6), [side * 0.073, y + 0.035, z + 0.145], [0.03, 0.024, 0.03]);
    kit.rod('solid', STONE, [side * 0.19, 0.62, 0.08], [side * 0.14, 0.06, 0.25], 0.055);
    kit.clump('solid', DARK, [side * 0.14, 0.05, 0.29], [0.08, 0.055, 0.12]);
    kit.clump('solid', STONE, [side * 0.24, 0.24, 0.06], [0.12, 0.22, 0.18]);
    const [spread, lift] = asleep ? [0.35, 0.8] : [0.75, 1.15];
    kit.shape(CONE, 'solid', DARK, [side * 0.12, 0.45, -0.17], [0.24, lift, 0.03], [-0.25, 0, -side * spread]);
    kit.shape(
      CONE,
      'solid',
      STONE,
      [side * 0.16, 0.42, -0.13],
      [0.15, lift * 0.8, 0.04],
      [-0.2, 0, -side * (spread + 0.35)]
    );
  }
  kit.rod('solid', DARK, [0, 0.12, -0.2], [0.3, 0.04, -0.34], 0.045);
  kit.rod('solid', DARK, [0.3, 0.04, -0.34], [0.42, 0.16, -0.24], 0.035);
  if (!asleep) return;
  kit.shape(CONE, 'solid', CAP, [0, y + 0.1, z - 0.02], [0.17, 0.34, 0.17], [-0.35, 0, 0.3]);
  kit.rod('solid', CAP, [-0.09, y + 0.4, z - 0.13], [-0.25, y + 0.24, z - 0.16], 0.03);
  kit.ball('solid', BAND, [-0.27, y + 0.2, z - 0.16], [0.055, 0.055, 0.055]);
}

/** Sits facing z, with its claws over the edge at the point given. */
export function gargoyle(kit: StreetKit, at: Point, { yaw, size, asleep = false }: Perch, near = false) {
  const place = new THREE.Matrix4().compose(
    new THREE.Vector3(...at),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw),
    new THREE.Vector3(size, size, size)
  );
  kit.within(place, () => (near ? carved(kit, asleep) : rough(kit, asleep)));
}
