import * as THREE from 'three';
import { darker, metal, shrub, WHOLE } from './court-kit';
import { DISC, FINE_RING } from './front-shapes';
import { BRIM, HOOP, LEAF, PEA, RIBBON, TRILBY } from './goods-shapes';
import type { UvRect } from './mesh-batch';
import { limb } from './stagecraft/bank-limb';
import { groundMark } from './street-decals';
import { bevelled, turned } from './street-furniture';
import type { Layer, Point, Shade, StreetKit } from './street-kit';
import { SHAPES } from './street-puppet-shapes';

type Rng = () => number;

const BEAD = new THREE.SphereGeometry(1, 12, 8);
const HORN = new THREE.ConeGeometry(1, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0);
const BEAK = new THREE.ConeGeometry(1, 1, 5, 1).rotateX(Math.PI / 2).translate(0, 0, 0.5);
const COAL = 0x17181b;

const bead = (kit: StreetKit, colour: Shade, at: Point, size: Point, tilt?: Point, layer: Layer = 'solid') =>
  kit.shape(BEAD, layer, colour, at, size, tilt);

export function robin(kit: StreetKit, at: Point, yaw: number) {
  const [back, breast] = [0x6a5136, 0xd2571d];
  kit.at(...at, yaw, () => {
    bead(kit, back, [0, 0.062, -0.004], [0.031, 0.033, 0.047], [-0.35, 0, 0]);
    bead(kit, 0xe6dac8, [0, 0.048, 0.012], [0.024, 0.022, 0.027]);
    bead(kit, breast, [0, 0.071, 0.017], [0.026, 0.028, 0.026]);
    bead(kit, back, [0, 0.102, 0.012], [0.022, 0.021, 0.022]);
    bead(kit, breast, [0, 0.097, 0.021], [0.018, 0.017, 0.016]);
    kit.shape(BEAK, 'solid', 0x2a241e, [0, 0.1, 0.034], [0.005, 0.004, 0.016]);
    kit.slab('solid', darker(back, 0.8), [0, 0.054, -0.062], [0.017, 0.005, 0.05], [0.25, 0, 0]);
    for (const side of [-1, 1]) {
      kit.shape(PEA, metal(kit), 0x0a0a0c, [side * 0.0145, 0.107, 0.026], [0.0035, 0.004, 0.0035]);
      bead(kit, darker(back, 0.85), [side * 0.028, 0.066, -0.012], [0.007, 0.02, 0.036], [-0.3, 0, 0]);
      kit.rod('solid', 0x3a2a1e, [side * 0.01, 0, 0.012], [side * 0.012, 0.036, 0.004], 0.0022);
    }
  });
}

const TAIL = limb(
  [
    [0, 0.03, -0.1, 0.021],
    [0.09, 0.015, -0.1, 0.021],
    [0.15, 0, -0.02, 0.02],
    [0.165, -0.11, 0.06, 0.018],
    [0.145, -0.25, 0.055, 0.013],
    [0.165, -0.3, 0.05, 0.006],
  ],
  { sides: 7 }
);

export function sittingCat(kit: StreetKit, at: Point, yaw: number, coat: Shade, bib: Shade = 0xf3ede1) {
  kit.at(...at, yaw, () => {
    kit.shape(
      turned(
        'cat body',
        [
          [0.095, 0],
          [0.118, 0.045],
          [0.117, 0.1],
          [0.1, 0.175],
          [0.077, 0.25],
          [0.06, 0.31],
          [0.045, 0.35],
          [0.001, 0.37],
        ],
        18
      ),
      'solid',
      coat,
      [0, 0, -0.01],
      [0.92, 1, 1.14]
    );
    bead(kit, bib, [0, 0.21, 0.066], [0.043, 0.085, 0.034], [-0.22, 0, 0]);
    bead(kit, coat, [0, 0.41, 0.05], [0.064, 0.056, 0.057]);
    bead(kit, bib, [0, 0.392, 0.092], [0.027, 0.019, 0.02]);
    kit.shape(PEA, 'solid', 0xc9767a, [0, 0.402, 0.112], [0.006, 0.005, 0.004]);
    for (const side of [-1, 1]) {
      bead(kit, coat, [side * 0.074, 0.062, 0.035], [0.046, 0.062, 0.086]);
      kit.rod('solid', coat, [side * 0.034, 0.2, 0.07], [side * 0.036, 0.02, 0.1], 0.019);
      bead(kit, bib, [side * 0.036, 0.014, 0.112], [0.022, 0.015, 0.03]);
      kit.shape(HORN, 'solid', coat, [side * 0.038, 0.444, 0.046], [0.023, 0.05, 0.013], [0, 0, side * -0.18]);
      kit.shape(PEA, metal(kit), 0xb8c43a, [side * 0.026, 0.42, 0.1], [0.0105, 0.0095, 0.006]);
      kit.shape(PEA, metal(kit), 0x0b0b0c, [side * 0.027, 0.42, 0.1045], [0.0035, 0.008, 0.004]);
    }
    kit.shape(TAIL, 'solid', darker(coat, 0.86), [0, 0, 0], WHOLE);
  });
}

export function feltHat(
  kit: StreetKit,
  at: Point,
  yaw: number,
  felt: Shade,
  ribbon: Shade,
  layer: 'solid' | 'ware' = 'solid'
) {
  kit.at(...at, yaw, () => {
    const size: Point = [0.098, 0.105, 0.11];
    kit.shape(BRIM, layer, felt, [0, 0.008, 0], size);
    kit.shape(TRILBY, layer, felt, [0, 0.008, 0], size);
    kit.shape(RIBBON, layer, ribbon, [0, 0.012, 0], [size[0] * 0.93, 0.03, size[2] * 1.02]);
  });
}

export function newspaper(kit: StreetKit, [x, y, z]: Point, yaw: number) {
  kit.at(x, y, z, yaw, () => {
    for (const [i, turn] of [0.05, -0.03, 0].entries())
      kit.slab('trim', i % 2 ? 0xcfc8b6 : 0xe4decd, [0, 0.004 + i * 0.007, 0], [0.3, 0.007, 0.39], [0, turn, 0]);
    groundMark(kit, 'news', [0, 0.023, 0], [0.28, 0.36]);
  });
}

export function lostMitten(kit: StreetKit, at: Point, yaw: number, wool: Shade) {
  kit.at(...at, yaw, () => {
    bead(kit, wool, [0, 0.045, 0], [0.041, 0.062, 0.024]);
    bead(kit, wool, [0.04, 0.02, 0.004], [0.014, 0.033, 0.015], [0, 0, 0.55]);
    const cuff = turned(
      'mitten cuff',
      [
        [0.033, 0],
        [0.038, 0.008],
        [0.038, 0.04],
        [0.034, 0.05],
      ],
      14
    );
    kit.shape(cuff, 'solid', 0xf4efe4, [0, -0.05, 0], [1, 1, 0.68]);
  });
}

function packedSnow(lumps: number): THREE.BufferGeometry {
  const made = new THREE.SphereGeometry(1, 28, 18);
  const { position } = made.attributes;
  const at = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    at.fromBufferAttribute(position, i);
    const by =
      Math.sin(at.x * 4.1 + lumps) * Math.sin(at.y * 3.7 + lumps * 2) * Math.sin(at.z * 4.4 - lumps) * 0.07 +
      Math.sin(at.x * 9 - at.y * 7 + lumps) * Math.sin(at.z * 8 + at.y * 5) * 0.018;
    at.multiplyScalar(1 + by);
    if (at.y < -0.8) at.y = -0.8 + (at.y + 0.8) * 0.25;
    position.setXYZ(i, at.x, at.y, at.z);
  }
  made.computeVertexNormals();
  return made;
}

const SNOWBALLS = [1.3, 4.2, 7.9].map(packedSnow);
const SCARF = new THREE.TorusGeometry(0.19, 0.043, 8, 26).rotateX(Math.PI / 2);

export function magnifier(kit: StreetKit, at: Point, tilt: Point, size = 1) {
  const frame = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...tilt)).setPosition(...at);
  kit.within(frame, () => {
    kit.shape(FINE_RING, metal(kit), 0xb08a3c, [0, 0.21 * size, 0], [0.085 * size, 0.085 * size, 0.16 * size]);
    kit.rod(metal(kit), 0xb08a3c, [0, 0.08 * size, 0], [0, 0.13 * size, 0], 0.01 * size);
    kit.rod(metal(kit), 0x3a2216, [0, -0.06 * size, 0], [0, 0.085 * size, 0], 0.014 * size);
    if (kit.fine)
      for (const yaw of [0, Math.PI])
        kit.shape(DISC, 'glass', 0xffffff, [0, 0.21 * size, 0], [0.082 * size, 0.082 * size, 1], [0, yaw, 0]);
  });
}

const PIPE_BOWL = [
  [0.008, 0],
  [0.02, 0.008],
  [0.025, 0.03],
  [0.024, 0.055],
  [0.018, 0.057],
  [0.016, 0.03],
] as const;

export function pipe(kit: StreetKit, from: Point, to: Point, wood: Shade = 0x4d2a18) {
  kit.rod(metal(kit), 0x15120f, from, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2], 0.0065);
  kit.rod(metal(kit), wood, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2], to, 0.0085);
  kit.shape(turned('pipe bowl', PIPE_BOWL, 12), metal(kit), wood, [to[0], to[1] - 0.008, to[2]], WHOLE);
}

function deerstalker(kit: StreetKit, y: number) {
  const [tweed, band] = [0x8f7a52, 0x5f4e33];
  kit.shape(
    turned(
      'deerstalker',
      [
        [0.2, 0],
        [0.213, 0.05],
        [0.2, 0.11],
        [0.16, 0.165],
        [0.09, 0.2],
        [0.001, 0.212],
      ],
      24
    ),
    'solid',
    tweed,
    [0, y, 0],
    [1, 1, 1.05]
  );
  kit.shape(HOOP, 'solid', band, [0, y + 0.015, 0], [0.203, 0.213, 0.16], [Math.PI / 2, 0, 0]);
  for (const turn of [0, Math.PI / 3, (Math.PI * 2) / 3])
    kit.shape(FINE_RING, 'solid', band, [0, y + 0.02, 0], [0.206, 0.195, 0.035], [0, turn, 0]);
  for (const way of [-1, 1]) {
    bead(kit, darker(tweed, 0.92), [0, y + 0.005, way * 0.235], [0.145, 0.015, 0.1], [way * 0.2, 0, 0]);
    bead(kit, darker(tweed, 0.84), [way * 0.19, y + 0.1, 0], [0.018, 0.09, 0.1], [0, 0, way * 0.42]);
    bead(kit, 0x9c2027, [way * 0.045, y + 0.225, 0], [0.044, 0.018, 0.02], [0, 0, way * 0.4]);
  }
  bead(kit, 0x7c171d, [0, y + 0.22, 0], [0.014, 0.014, 0.014]);
}

const [SNOW, CARROT, TWIG] = [0xf3f6fb, 0xe8731b, 0x4a382a];

const COARSE_BALL = new THREE.SphereGeometry(1, 12, 8);
const PLAIN_HAT = [
  [0.3, 0],
  [0.2, 0.03],
  [0.17, 0.14],
  [0.001, 0.2],
] as const;

function plainSnowman(kit: StreetKit) {
  for (const [y, r] of [
    [0.39, 0.44],
    [0.93, 0.33],
    [1.36, 0.21],
  ])
    kit.shape(COARSE_BALL, 'solid', SNOW, [0, y, 0], [r, r * 0.95, r]);
  for (const y of [0.8, 0.94, 1.07]) kit.bud('solid', COAL, [0, y, 0.31], 0.027, y);
  for (const side of [-1, 1]) {
    kit.bud('solid', COAL, [side * 0.075, 1.4, 0.18], 0.026, side);
    kit.rod('solid', TWIG, [side * 0.27, 0.94, 0.03], [side * 0.62, 1.2, 0.2], 0.013);
  }
  kit.rod('solid', CARROT, [0, 1.335, 0.17], [0, 1.32, 0.4], 0.02);
  kit.slab('solid', 0xb8232b, [0, 1.165, 0.005], [0.33, 0.075, 0.33], [0, Math.PI / 4, 0]);
  kit.shape(turned('plain hat', PLAIN_HAT, 10), 'solid', 0x8f7a52, [0, 1.47, 0], WHOLE);
}

export function snowman(kit: StreetKit) {
  if (!kit.fine) return plainSnowman(kit);
  const [foot, middle, head] = SNOWBALLS;
  kit.shape(foot, 'solid', SNOW, [0, 0.33, 0], [0.47, 0.42, 0.46]);
  kit.shape(middle, 'solid', SNOW, [0, 0.9, 0], [0.34, 0.33, 0.33]);
  kit.shape(head, 'solid', SNOW, [0, 1.35, 0.01], [0.215, 0.215, 0.21]);
  [
    [0.02, 1.07, 0.292],
    [-0.01, 0.94, 0.335],
    [0.015, 0.8, 0.325],
  ].forEach(([x, y, z], i) => {
    kit.bud('solid', COAL, [x, y, z], 0.027, i * 1.7);
  });
  for (const side of [-1, 1]) kit.bud('solid', COAL, [side * 0.075, 1.4, 0.196], 0.026, side);
  for (let i = -2; i <= 2; i++)
    kit.bud('solid', COAL, [i * 0.034, 1.262 + i * i * 0.0075, 0.2 - i * i * 0.004], 0.0135, i * 2.1);
  const carrot = turned(
    'carrot',
    [
      [0.001, -0.02],
      [0.026, 0],
      [0.03, 0.02],
      [0.0245, 0.065],
      [0.0255, 0.07],
      [0.018, 0.12],
      [0.0188, 0.126],
      [0.01, 0.18],
      [0.001, 0.225],
    ],
    12
  );
  kit.shape(carrot, 'solid', CARROT, [0.004, 1.335, 0.205], WHOLE, [Math.PI / 2 + 0.05, 0, -0.08]);
  deerstalker(kit, 1.475);

  const [wool, stripe] = [0xb8232b, 0xf1e7d2];
  kit.shape(SCARF, 'solid', wool, [0, 1.165, 0.005], [1, 1, 0.98], [0.06, 0, 0]);
  for (const [x, long, lean] of [
    [0.1, 5, 0.12],
    [0.17, 4, -0.1],
  ])
    kit.at(x, 1.15, 0.2, 0.25, () => {
      for (let i = 0; i < long; i++)
        kit.shape(
          bevelled(0.095, 0.074, 0.026, 0.008),
          'solid',
          i % 2 ? stripe : wool,
          [lean * i * 0.07, -0.035 - i * 0.073, 0.035 + i * 0.013],
          WHOLE,
          [-0.16, 0, lean]
        );
    });
  pipe(kit, [-0.05, 1.262, 0.19], [-0.115, 1.225, 0.31]);

  const twig = (points: Parameters<typeof limb>[0]) => {
    const made = limb(points, { sides: 6 });
    kit.shape(made, 'solid', TWIG, [0, 0, 0], WHOLE);
    made.dispose();
  };
  twig([
    [0.27, 0.95, 0.04, 0.017],
    [0.46, 1.06, 0.12, 0.014],
    [0.6, 1.27, 0.24, 0.01],
    [0.62, 1.36, 0.27, 0.006],
  ]);
  twig([
    [-0.27, 0.93, 0.03, 0.017],
    [-0.45, 0.86, 0.1, 0.013],
    [-0.62, 0.97, 0.16, 0.009],
    [-0.7, 1.05, 0.14, 0.004],
  ]);
  for (const [a, b] of [
    [
      [0.57, 1.22, 0.21],
      [0.69, 1.3, 0.24],
    ],
    [
      [0.58, 1.24, 0.22],
      [0.55, 1.36, 0.28],
    ],
    [
      [-0.56, 0.93, 0.14],
      [-0.62, 1.08, 0.2],
    ],
    [
      [-0.5, 0.88, 0.12],
      [-0.6, 0.84, 0.2],
    ],
  ] satisfies [Point, Point][])
    kit.rod('solid', TWIG, a, b, 0.0055);
  magnifier(kit, [0.61, 1.33, 0.275], [0.1, 0.35, -0.12], 1.15);
}

const TYRE = new THREE.TorusGeometry(1, 0.08, 4, 14);

export function barrow(kit: StreetKit, rng: Rng, greens: readonly number[], blooms: readonly number[]) {
  const [paint, ash] = [0x3f6b4c, 0xa67c4c];
  kit.at(0.66, 0.2, 0, 0, () => {
    kit.shape(kit.fine ? FINE_RING : TYRE, metal(kit), 0x1b1c1e, [0, 0, 0], [0.18, 0.18, 0.42]);
    if (kit.fine) kit.shape(FINE_RING, 'iron', 0x8d9296, [0, 0, 0], [0.155, 0.155, 0.3]);
    const spokes = kit.fine ? 8 : 5;
    for (let i = 0; i < spokes; i++) {
      const angle = (i / spokes) * Math.PI * 2;
      kit.rod(metal(kit), 0x8d9296, [0, 0, 0], [Math.cos(angle) * 0.155, Math.sin(angle) * 0.155, 0], 0.004);
    }
    kit.rod(metal(kit), 0x55585c, [0, 0, -0.13], [0, 0, 0.13], 0.014);
  });
  for (const side of [-1, 1]) {
    kit.rod('solid', ash, [0.72, 0.21, side * 0.13], [-0.78, 0.6, side * 0.29], 0.019);
    kit.rod('solid', 0x24262a, [-0.64, 0.565, side * 0.275], [-0.8, 0.605, side * 0.292], 0.024);
    kit.rod(metal(kit), paint, [-0.12, 0.42, side * 0.2], [-0.3, 0.02, side * 0.23], 0.013);
    kit.rod(metal(kit), paint, [0.3, 0.32, side * 0.18], [-0.27, 0.12, side * 0.225], 0.01);
  }
  const [low, high] = [
    { x: 0.27, z: 0.17, y: 0.36 },
    { x: 0.44, z: 0.31, y: 0.63 },
  ];
  const turnings = [0, 1, 2, 3].map((i) => (i * Math.PI) / 2);
  for (const [i, turn] of turnings.entries()) {
    const [a, b] = i % 2 ? [low.x, high.x] : [low.z, high.z];
    const [c, d] = i % 2 ? [low.z, high.z] : [low.x, high.x];
    kit.at(0.08, 0, 0, turn, () => {
      kit.shape(tray(c, d, low.y, high.y, a, b), metal(kit), paint, [0, 0, 0], WHOLE);
      kit.shape(bevelled(1, 0.022, 0.022, 0.006), metal(kit), darker(paint, 1.15), [0, high.y, b], [d * 2, 1, 1]);
    });
  }
  kit.floor('solid', 0x33271c, 0.08 - 0.4, -0.27, 0.08 + 0.4, 0.27, 0.565);
  for (let i = 0; i < 5; i++) {
    const [x, z] = [0.08 + (i - 2) * 0.16, i % 2 ? 0.1 : -0.1];
    shrub(kit, rng, { size: [0.13, 0.11, 0.13], colours: greens, cards: 26, leaf: 0.12 }, [x, 0.66, z]);
    const bloom = { size: [0.1, 0.06, 0.1], colours: [blooms[i % blooms.length]], spray: 'blossom' } as const;
    shrub(kit, rng, { ...bloom, cards: 12, leaf: 0.11 }, [x, 0.75, z]);
  }
}

const trays = new Map<string, THREE.BufferGeometry>();

function tray(low: number, high: number, foot: number, rim: number, a: number, b: number): THREE.BufferGeometry {
  const key = [low, high, foot, rim, a, b].join(' ');
  const known = trays.get(key);
  if (known) return known;
  const made = new THREE.BufferGeometry();
  const corners = [
    [-low, foot, a],
    [low, foot, a],
    [high, rim, b],
    [-high, rim, b],
  ];
  const [rise, out] = [rim - foot, b - a];
  const long = Math.hypot(rise, out);
  const face = [0, -out / long, rise / long];
  made.setAttribute('position', new THREE.Float32BufferAttribute([...corners, ...corners].flat(), 3));
  const facing = [face, face.map((v) => -v)].flatMap((normal) => corners.flatMap(() => normal));
  made.setAttribute('normal', new THREE.Float32BufferAttribute(facing, 3));
  made.setIndex([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6]);
  trays.set(key, made);
  return made;
}

export function spade(kit: StreetKit, lean: Point = [0.12, 0, 0.1]) {
  kit.within(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...lean)), () => {
    kit.shape(bevelled(0.17, 0.26, 0.012, 0.004), metal(kit), 0x6d7276, [0, 0.06, 0], WHOLE);
    kit.rod('solid', 0xa67c4c, [0, 0.16, 0], [0, 0.88, 0], 0.017);
    kit.rod('solid', 0xa67c4c, [-0.06, 1, 0], [0.06, 1, 0], 0.017);
    for (const side of [-1, 1]) kit.rod('solid', 0xa67c4c, [0, 0.87, 0], [side * 0.055, 1, 0], 0.013);
  });
}

const SPOUT = limb(
  [
    [0.1, 0.06, 0, 0.018],
    [0.2, 0.14, 0, 0.015],
    [0.33, 0.29, 0, 0.012],
  ],
  { sides: 8 }
);
const HANDLE = new THREE.TubeGeometry(
  new THREE.CatmullRomCurve3(
    [
      [-0.11, 0.05],
      [-0.2, 0.14],
      [-0.17, 0.27],
      [-0.06, 0.34],
      [0.05, 0.3],
      [0.085, 0.23],
    ].map(([x, y]) => new THREE.Vector3(x, y, 0))
  ),
  18,
  0.009,
  6
);

export function wateringCan(kit: StreetKit, tin: Shade = 0x8f979b) {
  const can = turned(
    'watering can',
    [
      [0.11, 0],
      [0.115, 0.012],
      [0.11, 0.02],
      [0.11, 0.2],
      [0.115, 0.21],
      [0.11, 0.225],
      [0.095, 0.235],
      [0.09, 0.2],
    ],
    20
  );
  kit.shape(can, metal(kit), tin, [0, 0, 0], WHOLE);
  kit.shape(SPOUT, metal(kit), tin, [0, 0, 0], WHOLE);
  kit.shape(HANDLE, metal(kit), tin, [0, 0, 0], WHOLE);
  kit.shape(BEAK, metal(kit), darker(tin, 0.9), [0.385, 0.355, 0], [0.04, 0.04, 0.075], [0.86, -Math.PI / 2, 0]);
}

export function placard(kit: StreetKit, rect: UvRect, w: number, h: number, foot = 0.34) {
  kit.slab('solid', 0x7c5a38, [0, (foot + h) / 2, -0.02], [0.05, foot + h, 0.025]);
  kit.shape(bevelled(w + 0.04, h + 0.04, 0.022, 0.006), 'solid', 0x8d6a45, [0, foot + h / 2, 0], WHOLE);
  kit.pane(rect, 0, foot, 0.0125, w, h);
}

export function pigeon(kit: StreetKit, at: Point, yaw: number, feathers: Shade = 0x8f96a2) {
  const bird = SHAPES.pigeon(kit.fine ? 'near' : 'far');
  kit.at(...at, yaw, () => kit.shape(bird, 'solid', feathers, [0, 0, 0], WHOLE));
  bird.dispose();
}

export function rose(kit: StreetKit, at: Point, yaw: number, petals: Shade = 0xb3202c) {
  kit.at(...at, yaw, () => {
    kit.rod('solid', 0x2f5a34, [0, 0.012, 0], [0, 0.016, -0.34], 0.004);
    for (const [z, side] of [
      [-0.12, 1],
      [-0.2, -1],
    ])
      kit.shape(LEAF, 'solid', 0x3c6b3a, [0, 0.016, z], [0.07, 0.07, 0.07], [0, side * 1.1, 0]);
    bead(kit, petals, [0, 0.026, 0.012], [0.026, 0.024, 0.03]);
    for (const [x, y] of [
      [0.012, 0.03],
      [-0.012, 0.03],
      [0, 0.018],
    ])
      bead(kit, darker(petals, 0.82), [x, y, 0.004], [0.02, 0.019, 0.026]);
  });
}
