import * as THREE from 'three';
import { darker, WHOLE } from './court-kit';
import { limb } from './stagecraft/bank-limb';
import { bevelled } from './street-furniture';
import type { Point, StreetKit } from './street-kit';
import { stalk } from './wizard-blooms';

const EBONY = 0x1c161c;
const [MAPLE, GUT, HAIR] = [0xdcb983, 0xe9dfc4, 0xf2ead6];

const CURVES: readonly (readonly (readonly [x: number, y: number])[])[] = [
  [
    [0, -0.5],
    [0.12, -0.49],
    [0.22, -0.435],
    [0.285, -0.33],
    [0.29, -0.22],
    [0.248, -0.11],
    [0.252, -0.058],
  ],
  [
    [0.252, -0.058],
    [0.188, -0.012],
    [0.158, 0.06],
    [0.172, 0.135],
    [0.229, 0.182],
  ],
  [
    [0.229, 0.182],
    [0.236, 0.25],
    [0.214, 0.37],
    [0.15, 0.462],
    [0.05, 0.497],
    [0, 0.5],
  ],
];

const outlined = (steps: number) => {
  const half = CURVES.flatMap((curve, i) => {
    const line = new THREE.CatmullRomCurve3(curve.map(([x, y]) => new THREE.Vector3(x, y, 0)));
    return line.getPoints(steps).slice(i ? 1 : 0);
  });
  return [
    ...half,
    ...half
      .slice(1, -1)
      .reverse()
      .map(({ x, y }) => new THREE.Vector3(-x, y, 0)),
  ];
};

type Ring = readonly [share: number, z: number, tone: number];

function skins(outline: readonly THREE.Vector3[], rings: readonly Ring[]) {
  const [spots, tones, faces]: number[][] = [[], [], []];
  const around = outline.length;
  for (const [share, z, tone] of rings)
    for (const { x, y } of outline) {
      spots.push(x * share, share > 0.9 ? y * share : y * (0.12 + 0.88 * share), z);
      tones.push(tone, tone, tone);
    }
  for (let row = 0; row < rings.length - 1; row++)
    for (let i = 0; i < around; i++) {
      const [a, b] = [row * around + i, row * around + ((i + 1) % around)];
      faces.push(a, b, a + around, b, b + around, a + around);
    }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  made.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  made.setIndex(faces);
  made.computeVertexNormals();
  return made;
}

const ARCH = 0.052;

const plate = (outline: readonly THREE.Vector3[], deep: number, near: boolean) =>
  skins(
    outline,
    near
      ? [
          [0.965, deep - 0.012, 0.4],
          [1.03, deep - 0.012, 0.42],
          [1.035, deep + 0.004, 0.62],
          [0.985, deep + 0.012, 0.66],
          [0.968, deep + 0.012, 0.16],
          [0.95, deep + 0.012, 0.6],
          [0.82, deep + 0.022, 0.8],
          [0.5, deep + ARCH * 0.86, 1.14],
          [0.01, deep + ARCH, 1.26],
        ]
      : [
          [0.96, deep - 0.012, 0.4],
          [1.03, deep, 0.6],
          [0.7, deep + ARCH * 0.7, 0.95],
          [0.01, deep + ARCH, 1.2],
        ]
  );

const SOUND_HOLE: readonly Point[] = [
  [0.012, 0.1, 0],
  [-0.012, 0.086, 0],
  [-0.017, 0.05, 0],
  [0, 0, 0],
  [0.017, -0.05, 0],
  [0.012, -0.086, 0],
  [-0.012, -0.1, 0],
];

function soundHole(kit: StreetKit, x: number, z: number) {
  const tilted = new THREE.Matrix4()
    .makeRotationFromEuler(new THREE.Euler(0, x > 0 ? 0.24 : -0.24, x > 0 ? 0.13 : -0.13))
    .setPosition(x, -0.05, z);
  kit.within(tilted, () => {
    for (let i = 1; i < SOUND_HOLE.length; i++) {
      const [[ax, ay], [bx, by]] = [SOUND_HOLE[i - 1], SOUND_HOLE[i]];
      const way = Math.sign(x);
      const long = Math.hypot(bx - ax, by - ay);
      kit.slab(
        'solid',
        EBONY,
        [(way * (ax + bx)) / 2, (ay + by) / 2, 0],
        [0.019 - Math.abs(i - 3.5) * 0.0025, long + 0.006, 0.006],
        [0, 0, Math.atan2(-way * (bx - ax), by - ay) + Math.PI]
      );
    }
    for (const end of [SOUND_HOLE[0], SOUND_HOLE[6]])
      kit.ball('solid', EBONY, [Math.sign(x) * end[0], end[1], 0], [0.014, 0.014, 0.004]);
  });
}

function scroll(kit: StreetKit, varnish: number, y: number, z: number) {
  const coil = Array.from({ length: 11 }, (_, i) => {
    const turn = i * 0.92 + 0.5;
    const reach = 0.047 * (1 - i / 12.5);
    return [Math.cos(turn) * reach, Math.sin(turn) * reach, 0, 0.0175 - i * 0.0008] as const;
  });
  const spiral = limb(coil, { sides: 6, steps: 20 });
  kit.shape(spiral, 'solid', varnish, [0, y, z], [1, 1, 1.9], [0, -Math.PI / 2, 0]);
  spiral.dispose();
  kit.shape(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 10), 'solid', darker(varnish, 0.7), [0, y, z], WHOLE, [
    0,
    0,
    Math.PI / 2,
  ]);
}

interface Fiddle {
  long: number;
  varnish: number;
  deep?: number;
  spike?: number;
}

export function fiddle(kit: StreetKit, { long, varnish, deep = 0.055, spike = 0 }: Fiddle, near: boolean) {
  const outline = outlined(near ? 6 : 3);
  const [front, sides] = [
    plate(outline, deep, near),
    skins(outline, [
      [0.965, -deep, 0.5],
      [0.965, deep, 0.62],
    ]),
  ];
  const top = deep + ARCH;
  kit.within(new THREE.Matrix4().makeScale(long, long, long), () => {
    kit.shape(front, 'solid', varnish, [0, 0, 0], WHOLE);
    kit.shape(front, 'solid', darker(varnish, 0.9), [0, 0, 0], WHOLE, [0, Math.PI, 0]);
    kit.shape(sides, 'solid', varnish, [0, 0, 0], WHOLE);
    const neck = limb(
      [
        [0, 0.46, deep * 0.35, 0.048],
        [0, 0.52, deep * 0.72, 0.03],
        [0, 0.7, deep + 0.012, 0.022],
        [0, 0.9, deep + 0.002, 0.021],
      ],
      { sides: near ? 8 : 5, steps: near ? 8 : 3 }
    );
    kit.shape(neck, 'solid', varnish, [0, 0, 0], WHOLE);
    neck.dispose();
    const board = new THREE.CylinderGeometry(0.021, 0.034, 0.86, near ? 9 : 5);
    kit.shape(board, 'solid', EBONY, [0, 0.45, top + 0.004], [1, 1, 0.36], [-0.05, 0, 0]);
    board.dispose();
    kit.shape(
      bevelled(0.046, 0.17, 0.045, 0.012),
      'solid',
      darker(varnish, 0.85),
      [0, 0.965, deep - 0.012],
      WHOLE,
      [-0.2, 0, 0]
    );
    if (near) scroll(kit, varnish, 1.075, deep - 0.052);
    else kit.ball('solid', varnish, [0, 1.06, deep - 0.05], [0.04, 0.055, 0.055]);
    for (const [i, y] of [0.915, 0.95, 0.985, 1.02].entries()) {
      const side = i % 2 ? 1 : -1;
      const z = deep - 0.004 - (y - 0.915) * 0.2;
      kit.rod('solid', EBONY, [-side * 0.03, y, z], [side * 0.072, y, z], 0.0065);
      if (near) kit.ball('solid', EBONY, [side * 0.09, y, z], [0.023, 0.016, 0.0075]);
    }
    for (const side of [-1, 1])
      if (near) soundHole(kit, side * 0.118, deep + ARCH * 0.86);
      else kit.slab('solid', EBONY, [side * 0.12, -0.05, deep + ARCH * 0.8], [0.02, 0.18, 0.012], [0, 0, side * 0.2]);
    kit.shape(bevelled(0.115, 0.062, 0.014, 0.005), 'solid', MAPLE, [0, -0.05, top + 0.022], WHOLE, [
      Math.PI / 2,
      0,
      0,
    ]);
    kit.shape(
      new THREE.CylinderGeometry(0.036, 0.02, 0.24, near ? 9 : 5),
      'solid',
      EBONY,
      [0, -0.33, top - 0.002],
      [1, 1, 0.34],
      [0.09, 0, 0]
    );
    for (const i of near ? [-1.5, -0.5, 0.5, 1.5] : [-1, 1]) {
      const bridge: Point = [i * 0.019, -0.05, top + 0.054];
      kit.rod('solid', GUT, [i * 0.009, 0.885, deep + 0.045], bridge, near ? 0.0028 : 0.004);
      kit.rod('solid', GUT, bridge, [i * 0.013, -0.22, top + 0.004], near ? 0.0028 : 0.004);
    }
    if (spike) {
      kit.ball('solid', EBONY, [0, -0.5, 0], [0.025, 0.022, 0.025]);
      kit.rod('solid', 0xb4b0a8, [0, -0.5, 0], [0, -0.5 - spike, 0], 0.011);
    }
  });
  front.dispose();
  sides.dispose();
}

export function fiddleBow(kit: StreetKit, long: number, near: boolean) {
  const [tip, end] = [-long / 2, long / 2];
  stalk(
    kit,
    [
      [tip, 0.03, 0, 0.006],
      [tip + long * 0.25, 0.018, 0, 0.007],
      [tip + long * 0.6, 0.017, 0, 0.0085],
      [end, 0.03, 0, 0.0095],
    ],
    0x6a3520,
    near ? 6 : 4
  );
  kit.slab('solid', 0x4a2416, [tip + 0.006, 0.014, 0], [0.02, 0.042, 0.012], [0, 0, 0.3]);
  kit.slab('solid', HAIR, [-long * 0.02, -0.005, 0], [long * 0.9, 0.004, 0.012]);
  kit.shape(bevelled(0.075, 0.032, 0.018, 0.005), 'solid', EBONY, [end - 0.075, 0.006, 0], WHOLE);
  if (!near) return;
  for (const side of [-1, 1]) kit.ball('solid', 0xe8e2ee, [end - 0.07, 0.006, side * 0.009], [0.008, 0.008, 0.002]);
  kit.ball('solid', 0xc9a45a, [end + 0.008, 0.03, 0], [0.013, 0.01, 0.01]);
}
