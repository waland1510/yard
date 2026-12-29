import * as THREE from 'three';
import { darker, WHOLE } from '../court-kit';
import { smooth } from '../figure-sculpt';
import { CONE } from '../front-shapes';
import { type Joint, limb } from '../stagecraft/bank-limb';
import { puppet } from '../stagecraft/camden-market-tools';
import { lit, type Point, type StreetKit } from '../street-kit';
import { petal } from '../wizard-blooms';
import { type Inlay, inlaid, ringed } from '../wizard-lathe';
import { wingSkin } from '../wizard-wings';
import type { Stage } from '../world-set';

const [HIDE, SPINE, BELLY] = [0xa8382a, 0x6a1a22, 0xe9b768].map((colour) => new THREE.Color(colour));
const [HORN, SKIN, LINE, WHITE] = [0xf0dfba, 0xd05a34, 0x32100f, 0xffffff];
const PERCH: Point = [-3.55, 3.9, -9.72];

const LENGTH: readonly Joint[] = [
  [-0.68, 0.26, 0.03, 0.03],
  [-0.62, 0.29, 0.02, 0.16],
  [-0.38, 0.33, 0.02, 0.26],
  [-0.08, 0.33, 0.02, 0.325],
  [0.24, 0.3, 0.02, 0.31],
  [0.56, 0.24, 0.02, 0.23],
  [0.86, 0.16, 0.05, 0.155],
  [1.14, 0.09, 0.16, 0.115],
  [1.32, -0.12, 0.25, 0.09],
  [1.35, -0.44, 0.28, 0.066],
  [1.4, -0.74, 0.28, 0.046],
  [1.5, -0.95, 0.28, 0.026],
];
const RIDGE = [
  [-0.5, 0.52, 0.13],
  [-0.32, 0.61, 0.16],
  [-0.13, 0.65, 0.18],
  [0.07, 0.64, 0.18],
  [0.27, 0.59, 0.16],
  [0.46, 0.51, 0.14],
  [0.64, 0.42, 0.12],
  [0.81, 0.33, 0.1],
  [0.97, 0.26, 0.085],
  [1.12, 0.2, 0.07],
] as const;

/** `sides` must be even, or a seam shows. */
function scaled(joints: readonly Joint[], sides: number, steps: number) {
  const made = limb(joints, { sides, steps });
  const { position, normal } = made.attributes;
  const tones = new Float32Array(position.count * 3);
  const tone = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const [ring, turn, up] = [Math.floor(i / (sides + 1)), i % (sides + 1), normal.getY(i)];
    if (normal.getZ(i) * 0.75 - up * 0.62 > 0.76) tone.copy(BELLY).multiplyScalar(ring % 2 ? 0.84 : 1.06);
    else
      tone
        .copy(HIDE)
        .lerp(SPINE, Math.max(0, up) ** 2)
        .multiplyScalar((ring + turn) % 2 ? 0.8 : 1.12);
    tone.toArray(tones, i * 3);
  }
  made.setAttribute('color', new THREE.BufferAttribute(tones, 3));
  return made;
}

const carving = (kit: StreetKit) => {
  const put = (made: THREE.BufferGeometry, colour: THREE.Color | number = WHITE) => {
    kit.shape(made, 'solid', colour, [0, 0, 0], WHOLE);
    made.dispose();
  };
  const close = (sides: number, steps: number): [number, number] =>
    kit.fine ? [sides, steps] : [Math.max(4, Math.round(sides / 4) * 2), Math.ceil(steps / 2)];
  return {
    hide: (joints: readonly Joint[], sides = 8, steps = 9) => put(scaled(joints, ...close(sides, steps))),
    cast: (colour: THREE.Color | number, joints: readonly Joint[], sides = 6, steps = 6) => {
      const [round, long] = close(sides, steps);
      put(limb(joints, { sides: round, steps: long }), colour);
    },
  };
};

function paw(kit: StreetKit, [x, y, z]: Point) {
  const { hide, cast } = carving(kit);
  for (const toe of [-1, 0, 1]) {
    const dx = x + toe * 0.056;
    hide(
      [
        [x + toe * 0.02, y + 0.03, z - 0.06, 0.03],
        [dx, y + 0.035, z + 0.02, 0.036],
        [dx, y + 0.005, z + 0.075, 0.03],
        [dx, y - 0.01, z + 0.09, 0.008],
      ],
      6,
      5
    );
    cast(HORN, [
      [dx, y + 0.018, z + 0.07, 0.016],
      [dx, y + 0.004, z + 0.11, 0.013],
      [dx, y - 0.045, z + 0.128, 0.002],
    ]);
  }
}

function wing(kit: StreetKit, side: number) {
  const { hide } = carving(kit);
  const at = (x: number, y: number, z: number): Point => [x, y, z * side];
  const [root, wrist, foot] = [at(-0.12, 0.5, 0.16), at(0.08, 1.12, 0.46), at(0.3, 0.46, 0.2)];
  const tips = [at(0.78, 1.1, 0.72), at(0.98, 0.78, 0.7), at(0.72, 0.5, 0.48)];
  const bone = (from: Point, to: Point, thick: number, thin: number) =>
    hide(
      [
        [...from, thick],
        [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + 0.03, (from[2] + to[2]) / 2, (thick + thin) / 2],
        [...to, thin],
      ],
      6,
      5
    );
  bone(root, wrist, 0.056, 0.04);
  kit.shape(CONE, 'solid', HORN, wrist, [0.026, 0.12, 0.026], [0, 0, 0.5]);
  for (const tip of tips) bone(wrist, tip, 0.028, 0.007);
  const edge = [...tips, foot];
  for (let i = 1; i < edge.length; i++) {
    const skin = wingSkin(wrist, ...((side > 0 ? [edge[i], edge[i - 1]] : [edge[i - 1], edge[i]]) as [Point, Point]));
    kit.shape(skin, 'solid', SKIN, [0, 0, 0], WHOLE);
    skin.dispose();
  }
}

function sleeper(kit: StreetKit) {
  const { hide, cast } = carving(kit);
  hide(LENGTH, 16, 46);
  cast(
    HORN,
    [
      [1.48, -0.9, 0.28, 0.02],
      [1.54, -1.02, 0.28, 0.05],
      [1.6, -1.12, 0.28, 0.03],
      [1.66, -1.24, 0.28, 0.002],
    ],
    6,
    8
  );
  for (const [x, y, tall] of RIDGE)
    kit.shape(CONE, 'solid', HORN, [x, y - tall * 0.2, 0.02], [tall * 0.42, tall * 1.2, 0.022], [0, 0, -0.42]);
  hide([
    [-0.26, 0.34, 0.18, 0.11],
    [-0.38, 0.22, 0.33, 0.1],
    [-0.42, 0.09, 0.4, 0.07],
    [-0.43, 0.03, 0.46, 0.066],
    [-0.43, 0.01, 0.5, 0.02],
  ]);
  hide(
    [
      [0.3, 0.36, 0.12, 0.08],
      [0.4, 0.28, 0.27, 0.18],
      [0.52, 0.12, 0.34, 0.11],
      [0.44, 0.04, 0.42, 0.07],
      [0.4, 0.02, 0.5, 0.05],
      [0.4, 0.01, 0.53, 0.01],
    ],
    10,
    12
  );
  kit.ball('solid', HIDE, [0.42, 0.2, -0.24], [0.2, 0.18, 0.14]);
  paw(kit, [-0.43, 0.01, 0.48]);
  paw(kit, [0.4, 0.0, 0.5]);
  for (const side of [-1, 1]) wing(kit, side);
}

const TOQUE: readonly Inlay[] = [
  [0.088, 0, 0xd8d0c4],
  [0.098, 0.004, 0xf2ece0],
  [0.1, 0.075, 0xf2ece0],
  [0.094, 0.08, 0xb8aea6],
  [0.135, 0.12, 0xf6f2ea],
  [0.158, 0.18, 0xffffff],
  [0.142, 0.235, 0xffffff],
  [0.08, 0.262, 0xf2ece4],
  [0, 0.25, 0xd8d0c8],
];

function toque(kit: StreetKit) {
  const made = inlaid(TOQUE, kit.fine ? 36 : 12);
  const { position } = made.attributes;
  for (let i = 0; i < position.count && kit.fine; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    if (y < 0.081) continue;
    const fold = 1 + 0.06 * Math.cos(Math.atan2(x, z) * 9);
    position.setXYZ(i, x * fold, y, z * fold);
  }
  made.computeVertexNormals();
  kit.shape(made, 'solid', WHITE, [-0.04, 0.555, 0.02], WHOLE, [0.05, 0, -0.16]);
  made.dispose();
}

function head(kit: StreetKit) {
  const { hide, cast } = carving(kit);
  const middle = 0.02;
  hide(
    [
      [0.32, 0.02, -0.06, 0.16],
      [0.17, 0.09, -0.04, 0.17],
      [0.05, 0.23, 0, 0.14],
      [-0.01, 0.36, middle, 0.12],
      [-0.06, 0.42, middle, 0.08],
    ],
    12,
    12
  );
  cast(
    BELLY,
    [
      [0.02, 0.29, middle, 0.04],
      [-0.12, 0.26, middle, 0.098],
      [-0.3, 0.235, middle, 0.086],
      [-0.44, 0.24, middle, 0.07],
      [-0.52, 0.255, middle, 0.03],
      [-0.53, 0.26, middle, 0.003],
    ],
    10,
    12
  );
  hide(
    [
      [0.12, 0.42, middle, 0.02],
      [0.05, 0.42, middle, 0.125],
      [-0.08, 0.43, middle, 0.158],
      [-0.2, 0.39, middle, 0.134],
      [-0.34, 0.345, middle, 0.1],
      [-0.46, 0.34, middle, 0.104],
      [-0.55, 0.335, middle, 0.07],
      [-0.585, 0.33, middle, 0.006],
    ],
    14,
    20
  );
  toque(kit);
  const ear = petal({ long: 0.26, wide: 0.15, cup: 0.05, curl: 0.05, point: 0.8 });
  for (const side of [-1, 1]) {
    const z = (out: number) => middle + side * out;
    cast(
      LINE,
      [
        [-0.55, 0.292, z(0.062), 0.006],
        [-0.44, 0.272, z(0.096), 0.007],
        [-0.3, 0.278, z(0.096), 0.007],
        [-0.17, 0.31, z(0.118), 0.007],
        [-0.11, 0.352, z(0.142), 0.004],
      ],
      5,
      12
    );
    kit.ball('solid', lit(0xffd54a, 1), [-0.175, 0.475, z(0.1)], [0.05, 0.056, 0.046]);
    kit.ball('solid', LINE, [-0.206, 0.474, z(0.134)], [0.014, 0.04, 0.014]);
    kit.ball('solid', WHITE, [-0.21, 0.492, z(0.14)], [0.008, 0.009, 0.006]);
    kit.ball('solid', darker(HIDE, 1.05), [-0.166, 0.502, z(0.098)], [0.06, 0.044, 0.056]);
    cast(
      SPINE,
      [
        [-0.25, 0.505, z(0.085), 0.006],
        [-0.18, 0.553, z(0.105), 0.022],
        [-0.09, 0.55, z(0.12), 0.018],
        [-0.03, 0.52, z(0.126), 0.004],
      ],
      6,
      8
    );
    kit.ball('solid', HIDE, [-0.5, 0.425, z(0.046)], [0.042, 0.026, 0.032]);
    kit.ball('solid', LINE, [-0.525, 0.43, z(0.058)], [0.018, 0.012, 0.014]);
    kit.shape(CONE, 'solid', HORN, [-0.47, 0.262, z(0.084)], [0.013, 0.05, 0.013], [0, 0, 0.1]);
    kit.shape(ear, 'solid', HIDE, [0.03, 0.45, z(0.13)], WHOLE, [side * 0.85, side * 0.4, -0.95]);
    const horn = ringed(
      [
        [0.02, 0.53, z(0.085), 0.034],
        [0.1, 0.6, z(0.11), 0.029],
        [0.21, 0.63, z(0.125), 0.02],
        [0.32, 0.61, z(0.12), 0.003],
      ],
      [HORN, 0xc9b088],
      { rings: kit.fine ? 13 : 5, sides: kit.fine ? 8 : 5 }
    );
    kit.shape(horn, 'solid', WHITE, [0, 0, 0], WHOLE);
    horn.dispose();
  }
  ear.dispose();
}

const HEAT = [0xfff0b0, 0xffe07a, 0xffc24a, 0xffa030, 0xff7a1e, 0xf2541a, 0xc83a18, 0x8a2414];

function plume(kit: StreetKit) {
  for (const [y, z, long, thick] of [
    [0, 0, 1.2, 0.16],
    [0.1, 0.07, 0.86, 0.09],
    [-0.09, -0.05, 0.74, 0.085],
    [0.03, 0.13, 0.62, 0.07],
  ]) {
    const tongue = ringed(
      [
        [0, 0, 0, 0.012],
        [-long * 0.24, y * 0.35, z * 0.4, thick * 0.55],
        [-long * 0.55, y * 0.8, z * 0.9, thick],
        [-long * 0.82, y * 1.2, z * 1.1, thick * 0.62],
        [-long, y * 1.6 + 0.05, z * 1.1, 0.002],
      ],
      HEAT,
      { rings: HEAT.length, sides: 8 }
    );
    kit.shape(tongue, 'solid', lit(WHITE, 1.9), [0, 0, 0], WHOLE);
    tongue.dispose();
  }
}

/** He runs the grill from the top of its sign, and clears his throat every few seconds. */
export function grillDragon({ group, fine, onTick }: Stage) {
  const body = puppet(group, 'grill-dragon', sleeper, 'matt', fine);
  body.position.set(...PERCH);
  const neck = puppet(group, 'grill-dragon-head', head, 'matt', fine);
  neck.position.set(PERCH[0] - 0.78, PERCH[1] + 0.26, PERCH[2] + 0.1);
  const puff = new THREE.Group();
  puff.position.set(-0.52, 0.29, 0.02);
  neck.add(puff);
  puppet(puff, 'dragon-fire', plume, 'glow');
  onTick((t) => {
    const u = (t + 1.6) % 6;
    const breath = smooth(0.9, 1.25, u) * (1 - smooth(2.1, 2.7, u));
    body.scale.set(1, 1 + 0.03 * Math.sin(t * 1.5), 1);
    neck.rotation.z = 0.12 * Math.sin(t * 0.9) + 0.26 * breath - 0.16 * smooth(0, 0.8, u) * (1 - breath);
    neck.rotation.y = 0.25 * Math.sin(t * 0.43);
    const flicker = 0.9 + 0.16 * Math.sin(t * 31) + 0.1 * Math.sin(t * 47);
    puff.scale.setScalar(Math.max(0.001, breath * flicker));
  });
}
