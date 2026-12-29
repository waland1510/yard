import * as THREE from 'three';
import { lathed } from '../lathe';
import type { Spot } from '../tube-light';
import { lying } from './room-library-books';
import { type Alcove, CLOTH, COPPER, TONES } from './room-library-kit';
import { paperLight } from './room-library-lights';
import { LEDGE, TORTOISE } from './room-library-plan';
import { COVERED, volumeOf } from './room-library-spines';
import { quads } from './room-nook';

const HIDE = { gloss: 0.22 } as const;
const SKIN = 0x7d7a4c;
const DARK = 0x4b472c;
const TURN = Math.PI / 2 + 0.3;
const LONG = 0.19;
const WIDE = 0.158;
const HIGH = 0.185;

export const inItsFrame = (matrix: THREE.Matrix4) =>
  matrix.makeRotationY(TURN).setPosition(TORTOISE.x, LEDGE + 0.004, TORTOISE.z);
const NAPE: Spot = [0, 0.076, 0.13];
export const HEAD: Spot = [0, 0.1, 0.205];

const RINGS = [
  [1, 0.052],
  [0.985, 0.075],
  [0.86, 0.118],
  [0.6, 0.162],
  [0.28, 0.182],
  [0, 0.186],
] as const;

function shell(here: Alcove) {
  const around = here.fine ? 18 : 10;
  const rings = here.fine ? RINGS : RINGS.filter((_, i) => i !== 1 && i !== 4);
  const made = new THREE.BufferGeometry();
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  rings.forEach(([share, low], row) => {
    for (let i = 0; i <= around; i++) {
      const turn = (i / around) * Math.PI * 2;
      const ahead = Math.exp(-((Math.atan2(Math.sin(turn), Math.cos(turn)) / 0.42) ** 2));
      const y = Math.max(low, low + (0.103 - low) * ahead);
      const flare = row === 0 ? 1.045 + 0.02 * Math.cos(turn * 9) : 1;
      const [x, z] = [Math.sin(turn) * share * flare, Math.cos(turn) * share * flare];
      position.push(x * WIDE, y, z * LONG);
      uv.push(0.5 + x * 0.485, 0.5 + z * 0.485);
      if (row === 0 || i === around) continue;
      const [a, b] = [(row - 1) * (around + 1) + i, row * (around + 1) + i];
      index.push(a, a + 1, b + 1, a, b + 1, b);
    }
  });
  made.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  made.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  made.setIndex(index);
  made.computeVertexNormals();
  here.sheet('shell', made);
  const under = lathed(
    [
      [0.55, 0.022],
      [0.93, 0.03],
      [1.04, 0.053],
    ],
    around
  ).scale(WIDE, 1, LONG);
  here.shape(under, 0x8a7440, undefined, HIDE);
  const [half, deep] = [0.1, LONG * 0.62];
  here.shape(
    quads([
      [
        [-half, 0.03, deep],
        [half, 0.03, deep],
        [half * 0.74, 0.106, deep],
        [half * -0.74, 0.106, deep],
      ],
    ]),
    0x1a1509
  );
}

const IN_UNDER_THE_SHELL = new THREE.Matrix4().makeShear(0, 0, 0, -0.62, 0, 0);

function legs(here: Alcove) {
  const sides = here.fine ? 7 : 5;
  for (const side of [-1, 1])
    for (const [z, splay, long] of [
      [0.105, 0.55, 0.095],
      [-0.112, 2.5, 0.085],
    ] as const) {
      const leg = here.at([side * 0.098, 0, z], side * splay);
      leg.shape(
        lathed(
          [
            [0.036, 0],
            [0.031, 0.03],
            [0.034, 0.064],
          ],
          sides
        ).applyMatrix4(IN_UNDER_THE_SHELL),
        SKIN,
        [0, 0, long * 0.34],
        HIDE
      );
      if (!here.fine) continue;
      for (const claw of [-1, 0, 1])
        leg.shape(
          new THREE.ConeGeometry(0.0075, 0.022, 3, 1, true),
          0xd9c79a,
          [claw * 0.017, 0.007, long * 0.34 + 0.034],
          HIDE,
          [Math.PI / 2, 0, 0]
        );
    }
  here.shape(new THREE.ConeGeometry(0.018, 0.06, 5, 1, true), SKIN, [0, 0.045, -LONG - 0.014], HIDE, [-1.9, 0, 0]);
}

function neckAndHead(here: Alcove, neck: number, head: number) {
  here.loose(neck, () => {
    here.pipe(
      [
        [0, 0.066, 0.02],
        [NAPE[0], NAPE[1], NAPE[2]],
        [HEAD[0], HEAD[1] - 0.012, HEAD[2] - 0.004],
      ],
      0.027,
      SKIN,
      HIDE,
      8,
      3
    );
  });
  here.loose(head, () => {
    const [x, y, z] = HEAD;
    here.ball(SKIN, [x, y + 0.006, z + 0.03], [0.033, 0.029, 0.047], HIDE, [0.16, 0, 0], 9);
    here.ball(0x8d8a58, [x, y - 0.006, z + 0.062], [0.021, 0.015, 0.02], HIDE, [0.25, 0, 0], 7);
    for (const side of [-1, 1]) {
      here.ball(
        0x17120c,
        [x + side * 0.026, y + 0.014, z + 0.046],
        [0.0075, 0.0085, 0.0095],
        { gloss: 1 },
        [0, side * 0.5, 0],
        6
      );
      if (!here.fine) continue;
      here.glow(
        new THREE.PlaneGeometry(0.0038, 0.0038),
        0xffe2b0,
        1.4,
        [x + side * 0.0345, y + 0.0185, z + 0.05],
        [0, side * 1.15, 0]
      );
      here.shape(new THREE.PlaneGeometry(0.02, 0.006, 2, 1), DARK, [x + side * 0.0275, y + 0.0235, z + 0.044], HIDE, [
        -0.5,
        side * 1.1,
        0,
      ]);
    }
    const mouth = (side: number): Spot[] => [
      [x, y - 0.0115, z + 0.0815],
      [x + side * 0.0175, y - 0.0095, z + 0.07],
      [x + side * 0.0175, y - 0.0115, z + 0.0705],
      [x, y - 0.0135, z + 0.0812],
    ];
    here.shape(quads([mouth(1), mouth(-1)]), DARK, undefined, HIDE);
  });
}

function load(here: Alcove) {
  const books = here.at([0, HIGH - 0.006, 0.062], 0.16);
  const [low, high] = [volumeOf('Tortoise in a Hurry'), volumeOf(COVERED.wayUp)];
  lying(books, low, [0, 0, 0], { back: true });
  lying(books, high, [0.008, low.wide, -0.008], { back: true, turn: -0.2, cover: 'wayUp' });
  const top = HIGH - 0.006 + low.wide + high.wide;
  const half = 0.011;
  const reach = Math.max(low.tall, high.tall) / 2 + 0.008;
  const over: readonly (readonly [x: number, y: number])[] = [
    [-WIDE - 0.006, 0.07],
    [-0.128, 0.128],
    [-reach, HIGH - 0.006],
    [-reach, top + 0.002],
    [reach, top + 0.002],
    [reach, HIGH - 0.006],
    [0.128, 0.128],
    [WIDE + 0.006, 0.07],
  ];
  const strap = over.slice(1).map(([x, y], i): Spot[] => [
    [over[i][0], over[i][1], half],
    [x, y, half],
    [x, y, -half],
    [over[i][0], over[i][1], -half],
  ]);
  here.shape(quads(strap), TONES.leather, undefined, { gloss: 0.4 });
  here.box([0.026, 0.004, 0.03], TONES.copper, [0.045, top + 0.005, 0], COPPER);

  here.pipe(
    [
      [0.03, HIGH - 0.02, -0.13],
      [0.03, 0.4, -0.13],
      [0.028, 0.475, -0.05],
      [0.024, 0.455, 0.06],
      [0.022, 0.415, 0.09],
    ],
    0.0065,
    TONES.copper,
    COPPER,
    5,
    3
  );
  const sides = here.fine ? 7 : 4;
  const at: Spot = [0.022, 0.352, 0.09];
  paperLight(
    here,
    [
      [0.02, -0.036],
      [0.031, -0.008],
      [0.024, 0.03],
    ],
    sides,
    at,
    0.95
  );
  for (const profile of [
    [
      [0.03, 0.028],
      [0.016, 0.046],
      [0.003, 0.062],
    ],
    [
      [0, -0.046],
      [0.027, -0.043],
      [0.023, -0.034],
    ],
  ] as const)
    here.shape(lathed(profile, sides), TONES.copper, at, COPPER);
}

export function tortoise(den: Alcove, neck: number, head: number) {
  const here = den.placed(inItsFrame(new THREE.Matrix4()));
  shell(here);
  legs(here);
  neckAndHead(here, neck, head);
  load(here);
  const [z0, z1, edge, y] = [TORTOISE.z - 0.25, TORTOISE.z + 0.25, -0.694, LEDGE + 0.003];
  den.shape(
    quads([
      [
        [-1.15, y, z1],
        [edge, y, z1],
        [edge, y, z0],
        [-1.15, y, z0],
      ],
      [
        [edge, LEDGE - 0.13, z1],
        [edge, LEDGE - 0.13, z0],
        [edge, y, z0],
        [edge, y, z1],
      ],
    ]),
    TONES.lilac,
    undefined,
    CLOTH
  );
  den.card('tortoise', [-1.152, 1.67, -1.59], [0, Math.PI / 2, 0]);
}
