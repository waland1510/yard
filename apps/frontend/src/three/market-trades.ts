import * as THREE from 'three';
import { feltHat, lostMitten } from './court-finds';
import { darker, peg, WHOLE } from './court-kit';
import { DISC, DRUM, FINE_RING } from './front-shapes';
import { BALL, BOTTLE, CUP, HOOP, JAR, KNOB, LOAF, PAIL, SHOE } from './goods-shapes';
import type { Profile } from './lathe';
import { COUNTER, crate, price } from './market-stall';
import { limb } from './stagecraft/bank-limb';
import { bevelled, turned } from './street-furniture';
import type { Layer, Point, Shade, StreetKit } from './street-kit';
import { SHAPES, type Shape } from './street-puppet-shapes';

export type Trade = 'fruit' | 'beigels' | 'disguises' | 'lost' | 'syrup' | 'toques';

const PLANK = 0x8f6d46;
const PAPER = 0xf2ead6;
const BRASS = 0xb08a3c;
const FLAT: Point = [-Math.PI / 2, 0, 0];

export const tilted = (at: Point, tilt: Point) =>
  new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...tilt)).setPosition(...at);

export function* spread(count: number, width: number) {
  for (let i = 0; i < count; i++) yield [((i + 0.5) / count - 0.5) * width, i] as const;
}

export function step(kit: StreetKit, width: number, height: number, colour: Shade = PLANK) {
  kit.box('solid', darker(colour, 0.8), [0, COUNTER, -0.4], [width, height, 0.36], colour);
}

const CROPS = [
  { fill: [0xd9741f, 0xe08a2c], radius: 0.044 },
  { fill: [0xb3252b, 0xc4433a, 0xa8b04a], radius: 0.042 },
  { fill: [0x7fa33c, 0x93b04a], radius: 0.043 },
  { fill: [0xe2c02e, 0xeccf4c], radius: 0.036, stretch: [1.4, 1, 1] },
  { fill: [0x4a2342, 0x5b2f52], radius: 0.034, stretch: [1, 1, 1.6] },
  { fill: [0x5c8a38, 0x6d9a44], radius: 0.07 },
  { fill: [0xd8702a, 0xcf6424], radius: 0.026, stretch: [1, 1, 3] },
  { fill: [0xc22a24, 0xd13a2c], radius: 0.036 },
  { fill: [0xe9e2cd, 0xd9ccb0], radius: 0.055 },
  { fill: [0x8c3a52, 0x9d4a60], radius: 0.05 },
] as const;

const BANANA = limb(
  [
    [0, 0, 0, 0.007],
    [0.006, -0.03, 0.012, 0.016],
    [0.03, -0.09, 0.03, 0.019],
    [0.075, -0.145, 0.034, 0.016],
    [0.1, -0.165, 0.03, 0.005],
  ],
  { sides: 6, steps: 8 }
);

function bananas(kit: StreetKit, at: Point) {
  kit.rod('iron', 0x4a4d50, [at[0], at[1] + 0.22, at[2]], [at[0], at[1], at[2]], 0.006);
  for (let i = 0; i < 9; i++)
    kit.shape(BANANA, 'solid', i % 4 === 3 ? 0xc9b53a : 0xe9c832, [at[0], at[1] - (i % 3) * 0.045, at[2]], WHOLE, [
      0,
      i * 0.72,
      0,
    ]);
  kit.ball('solid', 0x6b5a2c, at, [0.02, 0.05, 0.02]);
}

function scales(kit: StreetKit, [x, y, z]: Point) {
  kit.rod('iron', 0x4a4d50, [x, y, z], [x, y - 0.1, z], 0.006);
  kit.shape(DRUM, 'iron', 0x8e2a2a, [x, y - 0.2, z - 0.03], [0.09, 0.06, 0.09], [Math.PI / 2, 0, 0]);
  kit.shape(DISC, 'solid', 0xf3eedf, [x, y - 0.2, z + 0.031], [0.088, 0.088, 1]);
  kit.shape(FINE_RING, 'iron', BRASS, [x, y - 0.2, z + 0.031], [0.09, 0.09, 0.1]);
  kit.slab('solid', 0x1c1b1e, [x + 0.018, y - 0.185, z + 0.034], [0.006, 0.07, 0.002], [0, 0, -0.9]);
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3 + 0.5;
    kit.rod(
      'iron',
      0x9aa0a4,
      [x, y - 0.3, z],
      [x + Math.cos(angle) * 0.15, y - 0.55, z + Math.sin(angle) * 0.15],
      0.003
    );
  }
  const pan = turned(
    'scale pan',
    [
      [0.001, 0],
      [0.09, 0.01],
      [0.15, 0.04],
      [0.162, 0.055],
      [0.148, 0.05],
      [0.09, 0.02],
      [0.001, 0.012],
    ],
    20
  );
  kit.shape(pan, 'iron', 0xb9bec0, [x, y - 0.59, z], WHOLE);
  for (const [dx, dz] of [
    [-0.03, 0.02],
    [0.04, 0.01],
    [0, -0.05],
  ])
    kit.shape(KNOB, 'solid', 0xb3252b, [x + dx, y - 0.54, z + dz], [0.038, 0.038, 0.038]);
}

function fruit(kit: StreetKit, width: number) {
  const across = Math.floor(width / 0.6);
  const rows = [
    [COUNTER + 0.3, -0.42],
    [COUNTER + 0.13, 0],
    [COUNTER - 0.02, 0.42],
  ] as const;
  for (const [row, [y, z]] of rows.entries()) {
    if (row < 2) kit.box('solid', 0x7a5c3c, [0, COUNTER, z - 0.05], [width, y - COUNTER, 0.36]);
    for (const [x, i] of spread(across, width)) {
      crate(kit, { at: [x, y, z], ...CROPS[(i * 3 + row * 4) % CROPS.length] });
      if ((i + row) % 2 === 0) price(kit, [x, y + 0.2, z + 0.02]);
    }
  }
  for (const [i, side] of [-1, 1].entries()) {
    const x = side * (width / 2 - 0.12);
    kit.shape(bevelled(0.56, 0.24, 0.4, 0.01), 'solid', PLANK, [x, 0.12, 1.02], WHOLE);
    crate(kit, { at: [x, 0.25, 1.04], tilt: 0.22, ...CROPS[5 + i * 3] });
  }
  bananas(kit, [-width * 0.3, 2.02, 0.74]);
  bananas(kit, [-width * 0.18, 1.98, 0.76]);
  scales(kit, [width * 0.32, 2.2, 0.72]);
}

const BEIGEL = new THREE.TorusGeometry(1, 0.46, 8, 16).rotateX(Math.PI / 2).scale(1, 0.86, 1);
const BASKET: Profile = [
  [0.2, 0],
  [0.215, 0.02],
  [0.235, 0.09],
  [0.262, 0.17],
  [0.275, 0.175],
  [0.28, 0.19],
  [0.268, 0.2],
  [0.25, 0.185],
  [0.22, 0.08],
  [0.001, 0.05],
];
const TEA_URN: Profile = [
  [0.11, 0],
  [0.125, 0.015],
  [0.115, 0.05],
  [0.165, 0.09],
  [0.172, 0.12],
  [0.172, 0.4],
  [0.18, 0.41],
  [0.172, 0.425],
  [0.13, 0.47],
  [0.05, 0.5],
  [0.02, 0.51],
  [0.03, 0.535],
  [0.001, 0.555],
];

export function wovenBasket(kit: StreetKit, [x, y, z]: Point, heap: Shade) {
  kit.shape(turned('bread basket', BASKET, 22), 'solid', 0xb08850, [x, y, z], WHOLE);
  for (const [at, r] of [
    [0.05, 0.227],
    [0.1, 0.242],
    [0.15, 0.258],
  ])
    kit.shape(FINE_RING, 'solid', 0x8a6636, [x, y + at, z], [r, r, 0.13], [Math.PI / 2, 0, 0]);
  kit.shape(BALL, 'solid', darker(heap, 0.72), [x, y + 0.13, z], [0.22, 0.09, 0.22]);
}

function tray(kit: StreetKit, [x, y, z]: Point, [w, d]: readonly [number, number], lining: Shade = PAPER) {
  kit.shape(bevelled(w, 0.02, d, 0.005), 'solid', 0xa98259, [x, y + 0.01, z], WHOLE);
  kit.slab('solid', lining, [x, y + 0.021, z], [w - 0.04, 0.003, d - 0.04]);
}

function beigels(kit: StreetKit, width: number) {
  const dice = kit.extra;
  step(kit, width, 0.24);
  for (const [x, i] of spread(8, width - 0.7))
    kit.shape(
      LOAF,
      'solid',
      [0xb87a3e, 0x9a6230, 0xc88f4f][i % 3],
      [x - 0.3, COUNTER + 0.245, -0.4],
      [0.19, 0.24, 0.15],
      [0, 0.3 + dice() * 0.3, 0]
    );
  for (const [i, x] of [-0.4, -0.12, 0.16].entries()) {
    const [at, crust] = [x * width, [0xc08a48, 0xa8702f, 0xd0a05c][i]];
    wovenBasket(kit, [at, COUNTER, 0.2], crust);
    for (let k = 0; k < 15; k++) {
      const ring = k < 8 ? 0.15 : k < 13 ? 0.085 : 0.02;
      const angle = k * (k < 8 ? 0.785 : 1.256) + i;
      kit.shape(
        BEIGEL,
        'solid',
        darker(crust, 0.86 + dice() * 0.26),
        [
          at + Math.cos(angle) * ring,
          COUNTER + 0.2 + (k > 7 ? 0.045 : 0) + (k > 12 ? 0.035 : 0),
          0.2 + Math.sin(angle) * ring,
        ],
        [0.052, 0.052, 0.052],
        [(dice() - 0.5) * 0.7, 0, (dice() - 0.5) * 0.7]
      );
    }
    price(kit, [at + 0.12, COUNTER + 0.24, 0.42]);
  }
  tray(kit, [-0.27 * width, COUNTER, 0.5], [0.5, 0.18]);
  for (let k = 0; k < 6; k++)
    kit.shape(
      BEIGEL,
      'solid',
      0xc08a48,
      [-0.27 * width + ((k % 6) - 2.5) * 0.075, COUNTER + 0.046, 0.5 + (k % 2) * 0.03 - 0.015],
      [0.045, 0.045, 0.045],
      [0, 0, 0.5]
    );

  const [ux, uz] = [width / 2 - 0.36, 0.08];
  kit.shape(turned('tea urn', TEA_URN, 28), 'iron', 0xb8743c, [ux, COUNTER, uz], WHOLE);
  for (const side of [-1, 1])
    kit.shape(HOOP, 'iron', BRASS, [ux + side * 0.178, COUNTER + 0.3, uz], [0.03, 0.05, 0.06], [0, Math.PI / 2, 0]);
  kit.rod('iron', BRASS, [ux, COUNTER + 0.13, uz + 0.16], [ux, COUNTER + 0.13, uz + 0.25], 0.012);
  kit.rod('iron', BRASS, [ux, COUNTER + 0.15, uz + 0.235], [ux, COUNTER + 0.09, uz + 0.235], 0.009);
  kit.slab('iron', 0x1c1b1e, [ux, COUNTER + 0.165, uz + 0.225], [0.06, 0.012, 0.014]);
  for (let i = 0; i < 7; i++) {
    const [x, y] = [ux - 0.26 + (i % 3) * 0.1 + (i > 5 ? 0.05 : 0), COUNTER + (i > 5 ? 0.075 : 0)];
    kit.shape(CUP, 'solid', i % 2 ? 0xf4efe2 : 0x9fc0c4, [x, y, 0.4 + (i % 2) * 0.09], [0.036, 0.076, 0.036]);
  }
  for (let i = 0; i < 8; i++)
    kit.slab(
      'solid',
      i % 2 ? 0xc9a574 : 0xd6b688,
      [0.3 * width, COUNTER + 0.25 + i * 0.006, -0.36],
      [0.2, 0.005, 0.28],
      [0, (dice() - 0.5) * 0.16, 0]
    );
}

const TASH = [1, -1].map((side) =>
  limb(
    [
      [0, 0, 0, 0.008],
      [side * 0.02, -0.006, 0.002, 0.0135],
      [side * 0.045, -0.006, -0.006, 0.0105],
      [side * 0.064, 0.006, -0.018, 0.006],
      [side * 0.066, 0.02, -0.022, 0.002],
    ],
    { sides: 7, steps: 10 }
  )
);

const tash = (kit: StreetKit, at: Point, hair: Shade, size = 1) => {
  for (const half of TASH) kit.shape(half, 'solid', hair, at, [size, size, size]);
};

const HAIRS = [0x1f1a18, 0x8a4a22, 0xe6e1d6, 0x5a3b26, 0xb98a3c];

function dummy(kit: StreetKit, [x, y, z]: Point, yaw: number, hat: Shape, felt: number, i: number) {
  kit.at(x, y, z, yaw, () => {
    kit.shape(DRUM, 'solid', 0x5a3a24, [0, 0, 0], [0.085, 0.03, 0.085]);
    kit.shape(DISC, 'solid', 0x6b4a30, [0, 0.03, 0], [0.085, 0.085, 1], FLAT);
    const grain = kit.seenFrom() === 0 ? 'near' : 'far';
    for (const [shape, colour, size] of [
      ['head', 0xe8dcc8, 1],
      [hat, felt, 1.06],
    ] as const) {
      const made = SHAPES[shape](grain);
      kit.shape(made, 'solid', colour, [0, 0.03, 0], [size, size, size]);
      made.dispose();
    }
    if (i % 2 === 0) tash(kit, [0, 0.148, 0.108], HAIRS[i % HAIRS.length], 0.92);
    if (i % 3 === 0) return;
    for (const side of [-1, 1]) {
      kit.shape(FINE_RING, 'iron', 0x1c1b1e, [side * 0.034, 0.196, 0.112], [0.026, 0.024, 0.045]);
      if (i % 3 === 1) kit.shape(DISC, 'solid', 0x17191c, [side * 0.034, 0.196, 0.111], [0.025, 0.023, 1]);
      kit.rod('iron', 0x1c1b1e, [side * 0.06, 0.2, 0.11], [side * 0.078, 0.2, 0.01], 0.0022);
    }
    kit.rod('iron', 0x1c1b1e, [-0.01, 0.2, 0.114], [0.01, 0.2, 0.114], 0.0025);
  });
}

export function coat(
  kit: StreetKit,
  at: Point,
  turn: number,
  long: number,
  colour: THREE.Color,
  layer: Layer = 'solid'
) {
  kit.at(...at, turn, () => {
    kit.rod('iron', 0x8f9396, [0, 0.03, 0], [0, -0.08, 0], 0.005);
    for (const side of [-1, 1]) kit.rod(layer, 0x8a6a48, [0, -0.07, 0], [0, -0.15, side * 0.2], 0.009);
    kit.shape(bevelled(0.07, 0.14, 0.4, 0.03), layer, colour, [0, -0.16, 0], WHOLE);
    kit.shape(bevelled(1, 1, 1, 0.12), layer, colour, [0, -0.2 - long / 2, 0], [0.085, long, 0.44]);
    for (const side of [-1, 1]) {
      const sleeve = colour.clone().multiplyScalar(0.82);
      kit.shape(bevelled(0.08, 0.56, 0.11, 0.03), layer, sleeve, [0.012, -0.42, side * 0.22], WHOLE, [
        side * -0.05,
        0,
        0,
      ]);
    }
    for (let i = 0; i < 4; i++) kit.ball('iron', 0x1c1714, [0.044, -0.26 - i * 0.13, 0.04], [0.004, 0.012, 0.012]);
  });
}

function disguises(kit: StreetKit, width: number) {
  const dice = kit.extra;
  step(kit, width, 0.22, 0x6b4a30);
  const hats = ['bowler', 'brim', 'cap', 'beanie', 'brim'] as const;
  const felts = [0x24212a, 0x5b4433, 0x4a5444, 0x7a333d, 0x33445c];
  for (const [x, i] of spread(5, width - 0.2))
    dummy(kit, [x, COUNTER + 0.22, -0.38], (dice() - 0.5) * 0.5, hats[i], felts[i], i);

  for (const [x, i] of spread(7, width * 0.66))
    kit.within(tilted([x + width * 0.13, COUNTER + 0.005, 0.43], [-0.5, 0, 0]), () => {
      kit.shape(bevelled(0.17, 0.12, 0.006, 0.002), 'solid', PAPER, [0, 0.06, 0], WHOLE);
      kit.slab('solid', 0x8c2f38, [0, 0.105, 0.004], [0.13, 0.012, 0.002]);
      tash(kit, [0, 0.056, 0.014], HAIRS[i % HAIRS.length], 0.8 + (i % 3) * 0.14);
    });
  for (const [x, i] of spread(4, width * 0.6))
    feltHat(kit, [x + width * 0.15, COUNTER + 0.002 + (i % 2) * 0.004, 0.1], dice() * 2, felts[(i + 2) % 5], 0x191517);
  feltHat(kit, [0.4 * width, COUNTER + 0.05, 0.1], 0.6, 0x94897a, 0x7d2a30);

  for (let i = 0; i < 12; i++)
    kit.shape(
      BALL,
      'solid',
      [0xe0a58a, 0xd98a78, 0xc4443c][i % 3],
      [-0.36 * width + (i % 4) * 0.055, COUNTER + 0.03, 0.36 + Math.floor(i / 4) * 0.055],
      [0.021, 0.024, 0.021]
    );
  kit.shape(
    bevelled(0.25, 0.03, 0.19, 0.006),
    'solid',
    0x7f8a74,
    [-0.36 * width + 0.082, COUNTER + 0.012, 0.415],
    WHOLE
  );

  const cloths = [0x7a6248, 0x2f3a4a, 0x8a7a5c, 0x4f3a44];
  for (const [i, colour] of cloths.entries())
    coat(
      kit,
      [-width / 2 + 0.16 + i * 0.13, 2.0, 0.62],
      (dice() - 0.5) * 0.4,
      0.86 + (i % 2) * 0.12,
      new THREE.Color(colour)
    );
  kit.rod('iron', 0x8f9396, [-width / 2 - 0.02, 2.02, 0.62], [-width / 2 + 0.78, 2.02, 0.62], 0.014);
  kit.rod('iron', 0x8f9396, [-width / 2 + 0.76, 2.02, 0.62], [-width / 2 + 0.76, 2.28, 0.72], 0.01);
  price(kit, [0.05 * width, COUNTER + 0.08, 0.58]);
}

function suitcase(kit: StreetKit, [x, y, z]: Point, [w, h, d]: Point, hide: Shade, yaw = 0) {
  kit.at(x, y, z, yaw, () => {
    kit.shape(bevelled(w, h, d, 0.03), 'solid', hide, [0, h / 2, 0], WHOLE);
    for (const side of [-1, 1]) {
      kit.shape(bevelled(0.045, h * 1.03, d * 1.03, 0.012), 'solid', 0x3b2618, [side * w * 0.3, h / 2, 0], WHOLE);
      kit.slab('iron', BRASS, [side * w * 0.3, h * 0.6, d * 0.518], [0.035, 0.03, 0.006]);
    }
    kit.shape(HOOP, 'iron', 0x3b2618, [0, h * 0.62, d / 2], [0.07, 0.04, 0.11]);
    kit.slab('solid', 0xf2ead6, [w * 0.1, h * 0.36, d / 2 + 0.001], [0.1, 0.06, 0.003], [0, 0, 0.2]);
  });
}

const BROLLY: Profile = [
  [0.004, 0],
  [0.006, 0.06],
  [0.022, 0.1],
  [0.034, 0.32],
  [0.03, 0.52],
  [0.012, 0.6],
  [0.009, 0.74],
];
const CROOK = limb(
  [
    [0, 0.72, 0, 0.01],
    [0, 0.82, 0, 0.011],
    [0.03, 0.87, 0, 0.011],
    [0.07, 0.85, 0, 0.011],
    [0.075, 0.8, 0, 0.01],
  ],
  { sides: 7, steps: 12 }
);
const HORN: Profile = [
  [0.02, 0],
  [0.028, 0.16],
  [0.06, 0.34],
  [0.13, 0.47],
  [0.24, 0.55],
  [0.232, 0.55],
  [0.12, 0.46],
  [0.05, 0.33],
  [0.001, 0.2],
];

function teddy(kit: StreetKit, at: Point, yaw: number, plush: Shade) {
  const part = (centre: Point, size: Point, tone: Shade = plush) => kit.shape(BALL, 'solid', tone, centre, size);
  kit.at(...at, yaw, () => {
    part([0, 0.12, 0], [0.085, 0.1, 0.075]);
    part([0, 0.115, 0.03], [0.056, 0.07, 0.052], darker(plush, 1.25));
    part([0, 0.26, 0.01], [0.074, 0.068, 0.066]);
    part([0, 0.24, 0.068], [0.032, 0.026, 0.024], darker(plush, 1.35));
    part([0, 0.25, 0.092], [0.011, 0.008, 0.007], 0x1c1614);
    for (const side of [-1, 1]) {
      part([side * 0.056, 0.32, 0], [0.026, 0.027, 0.014]);
      part([side * 0.026, 0.275, 0.07], [0.0075, 0.0085, 0.005], 0x141112);
      part([side * 0.093, 0.15, 0.03], [0.028, 0.062, 0.03]);
      part([side * 0.055, 0.035, 0.1], [0.034, 0.034, 0.066]);
      part([side * 0.055, 0.04, 0.16], [0.026, 0.03, 0.012], darker(plush, 1.3));
    }
    kit.slab('solid', PAPER, [0.02, 0.17, 0.082], [0.05, 0.034, 0.002], [0.1, 0, -0.3]);
  });
}

function key(kit: StreetKit, [x, y, z]: Point, size: number, metal: Shade) {
  kit.shape(HOOP, 'iron', metal, [x, y - 0.018 * size, z], [0.018 * size, 0.018 * size, 0.028 * size]);
  kit.rod('iron', metal, [x, y - 0.036 * size, z], [x, y - 0.115 * size, z], 0.0035 * size);
  for (const at of [0.095, 0.11])
    kit.slab('iron', metal, [x + 0.01 * size, y - at * size, z], [0.018 * size, 0.007 * size, 0.004 * size]);
}

function alarmClock(kit: StreetKit, [x, y, z]: Point, yaw: number, paint: Shade) {
  kit.at(x, y, z, yaw, () => {
    kit.shape(DRUM, 'iron', paint, [0, 0.085, -0.03], [0.075, 0.06, 0.075], [Math.PI / 2, 0, 0]);
    kit.shape(DISC, 'solid', 0xf6f1e2, [0, 0.085, 0.0315], [0.07, 0.07, 1]);
    kit.shape(FINE_RING, 'iron', darker(paint, 1.2), [0, 0.085, 0.031], [0.074, 0.074, 0.08]);
    kit.slab('solid', 0x1c1b1e, [-0.012, 0.094, 0.034], [0.006, 0.036, 0.002], [0, 0, 0.9]);
    kit.slab('solid', 0x1c1b1e, [0.004, 0.11, 0.034], [0.005, 0.052, 0.002], [0, 0, -0.16]);
    for (const side of [-1, 1]) {
      kit.shape(KNOB, 'iron', BRASS, [side * 0.04, 0.168, 0], [0.032, 0.026, 0.032], [0, 0, side * -0.35]);
      kit.rod('iron', darker(paint, 0.7), [side * 0.045, 0.03, 0], [side * 0.06, 0, 0.01], 0.008);
    }
  });
}

function lost(kit: StreetKit, width: number) {
  step(kit, width, 0.24, 0x5f4c3a);
  const top = COUNTER + 0.24;
  kit.shape(bevelled(0.36, 0.15, 0.32, 0.014), 'solid', 0x5a3522, [-0.34 * width, top + 0.075, -0.4], WHOLE);
  kit.shape(
    turned('gramophone horn', HORN, 22),
    'iron',
    BRASS,
    [-0.38 * width, top + 0.2, -0.46],
    WHOLE,
    [0.9, 0.35, 0]
  );
  teddy(kit, [-0.1 * width, top, -0.36], 0.15, 0xa9733f);
  teddy(kit, [0.02 * width, top, -0.4], -0.3, 0x8a7f74);
  for (const [i, x] of [0.14, 0.25, 0.35].entries())
    alarmClock(kit, [x * width, top, -0.34], 0.3 - i * 0.3, [0x8c2f38, 0x2f6b72, 0xc79a3a][i]);
  suitcase(kit, [0.42 * width, top, -0.4], [0.42, 0.28, 0.16], 0x6e4a2c, -0.1);

  const [bx, bw] = [-0.02 * width, 0.86];
  kit.within(tilted([bx, COUNTER + 0.01, 0.2], [-0.34, 0, 0]), () => {
    kit.shape(bevelled(bw, 0.3, 0.02, 0.006), 'solid', 0x44342a, [0, 0.15, 0], WHOLE);
    for (let i = 0; i < 16; i++) {
      const [x, y] = [((i % 8) - 3.5) * 0.1, i < 8 ? 0.27 : 0.14];
      kit.rod('iron', 0xa7abad, [x, y, 0.008], [x, y, 0.026], 0.0035);
      if (i % 5 !== 4) key(kit, [x, y, 0.02], 0.8 + ((i * 3) % 4) * 0.09, i % 3 ? BRASS : 0x8d9296);
    }
  });
  for (const [i, [x, z, yaw]] of [
    [-0.36, 0.36, 0.5],
    [-0.27, 0.42, 0.2],
    [0.3, 0.4, -0.4],
  ].entries())
    kit.at(x * width, COUNTER, z, yaw, () => {
      const size: Point = [1.15, 1.15, 1.15];
      kit.shape(SHOE.upper, 'solid', [0x6b3a22, 0x7c2329, 0x2c3f5c][i], [0, 0, 0], size);
      kit.shape(SHOE.sole, 'solid', 0x17110f, [0, 0, 0], size);
      kit.shape(DISC, 'solid', 0xa8825a, [0, 0.095, -0.08], [0.03, 0.06, 1], [-Math.PI / 2 - 0.09, 0, 0]);
      kit.slab('solid', PAPER, [0.05, 0.004, 0.1], [0.07, 0.003, 0.045], [0, 0.4, 0]);
    });
  feltHat(kit, [0.42 * width, COUNTER, 0.34], -0.4, 0x3a4a5c, 0x191517);
  price(kit, [0.2 * width, COUNTER + 0.08, 0.46]);

  const line = 2.06;
  kit.rod('solid', 0xe4d9bc, [-width / 2, line, 0.76], [width / 2, line - 0.02, 0.76], 0.005);
  const wools = [0xb8232b, 0x2f6b72, 0xd9a13a, 0x5a7f3f, 0x7a4a86, 0xc9c1b0];
  for (const [x, i] of spread(6, width * 0.9))
    kit.within(tilted([x, line - 0.055, 0.765], [0, (i % 2) * 0.5 - 0.2, Math.PI]), () => {
      lostMitten(kit, [0, 0, 0], 0, wools[i]);
      kit.slab('solid', 0xb58a54, [0, -0.052, 0], [0.012, 0.05, 0.03]);
    });

  const stand = -width / 2 + 0.16;
  kit.shape(PAIL, 'iron', 0x55616a, [stand, 0, 1.02], [0.16, 0.42, 0.16]);
  for (let i = 0; i < 6; i++) {
    const angle = i * 1.05;
    const cloth = [0x1d1f26, 0x7c2329, 0x2c4a3a, 0x33456a, 0x8a6a34, 0x5a3a58][i];
    kit.within(
      tilted(
        [stand + Math.cos(angle) * 0.05, 0.1, 1.02 + Math.sin(angle) * 0.05],
        [Math.sin(angle) * 0.14, angle, -Math.cos(angle) * 0.14]
      ),
      () => {
        kit.shape(turned('brolly', BROLLY, 9), 'solid', cloth, [0, 0, 0], WHOLE);
        kit.shape(CROOK, 'solid', i % 2 ? 0x6b4326 : 0x2a1c14, [0, 0, 0], WHOLE);
      }
    );
  }
  suitcase(kit, [width / 2 - 0.2, 0, 1.02], [0.66, 0.22, 0.44], 0x7d5230, 0.06);
  suitcase(kit, [width / 2 - 0.18, 0.22, 1.0], [0.52, 0.18, 0.36], 0x3f5a5e, -0.1);
}

const MAPLE = [
  [0, 1],
  [0.18, 0.62],
  [0.36, 0.7],
  [0.3, 0.32],
  [0.62, 0.52],
  [0.66, 0.36],
  [1, 0.28],
  [0.72, 0],
  [0.8, -0.16],
  [0.12, -0.3],
  [0.05, -0.62],
] as const;
const MAPLE_LEAF = (() => {
  const outline = [...MAPLE, ...[...MAPLE].reverse().map(([x, y]) => [-x, y] as const)].slice(0, -1);
  return new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y))));
})();
const LEAF_RED = 0xc4202a;
const SYRUP = [0x8a3c0e, 0xb05a16, 0x6a2a0c];

const maple = (kit: StreetKit, at: Point, size: number, tilt?: Point) =>
  kit.shape(MAPLE_LEAF, 'solid', LEAF_RED, at, [size, size, 1], tilt);

function syrup(kit: StreetKit, width: number) {
  const dice = kit.extra;
  step(kit, width, 0.2, 0x7a5236);
  const top = COUNTER + 0.2;
  const tin = (x: number, y: number, z: number) => {
    kit.shape(DRUM, 'solid', 0xf1e6cc, [x, y, z], [0.062, 0.15, 0.062]);
    kit.shape(DRUM, 'solid', LEAF_RED, [x, y + 0.004, z], [0.0635, 0.034, 0.0635]);
    kit.shape(DRUM, 'solid', LEAF_RED, [x, y + 0.112, z], [0.0635, 0.034, 0.0635]);
    kit.shape(DISC, 'iron', 0xb9bdbe, [x, y + 0.15, z], [0.061, 0.061, 1], FLAT);
    maple(kit, [x, y + 0.075, z + 0.0645], 0.03);
  };
  for (let row = 0; row < 4; row++)
    for (let i = 0; i < 4 - row; i++) tin((i - (3 - row) / 2) * 0.132 - 0.28 * width, top + row * 0.152, -0.4);
  for (const [x, i] of spread(7, width * 0.52)) {
    const [at, tall] = [x + 0.17 * width, 0.3 + (i % 2) * 0.05];
    kit.shape(BOTTLE, 'solid', SYRUP[i % 3], [at, top, -0.36], [0.048, tall, 0.048]);
    kit.shape(DRUM, 'solid', 0x2a1a12, [at, top + tall, -0.36], [0.018, 0.025, 0.018]);
    kit.shape(DRUM, 'solid', PAPER, [at, top + 0.05, -0.36], [0.0488, 0.09, 0.0488]);
    maple(kit, [at, top + 0.09, -0.3105], 0.028);
  }
  for (const [x, i] of spread(6, width * 0.62)) {
    const at = x - 0.15 * width;
    kit.shape(JAR, 'solid', SYRUP[(i + 1) % 3], [at, COUNTER, 0.02], [0.062, 0.2, 0.062]);
    kit.shape(DRUM, 'solid', 0xe9dcc0, [at, COUNTER + 0.18, 0.02], [0.05, 0.03, 0.05]);
    kit.shape(HOOP, 'solid', SYRUP[(i + 1) % 3], [at + 0.064, COUNTER + 0.12, 0.02], [0.028, 0.036, 0.09]);
    kit.shape(DRUM, 'solid', PAPER, [at, COUNTER + 0.045, 0.02], [0.0632, 0.07, 0.0632]);
    maple(kit, [at, COUNTER + 0.077, 0.0845], 0.025);
  }
  for (const [i, x] of [-0.36, -0.12].entries()) {
    tray(kit, [x * width, COUNTER, 0.38], [0.52, 0.32]);
    for (let k = 0; k < 15; k++) {
      const at: Point = [x * width + ((k % 5) - 2) * 0.095, COUNTER + 0.026, 0.38 + (Math.floor(k / 5) - 1) * 0.095];
      kit.shape(CUP, 'solid', 0xc08a48, at, [0.042, 0.036, 0.042]);
      kit.shape(
        DISC,
        'solid',
        i ? 0x7a3a12 : 0x9a5418,
        [at[0], at[1] + 0.032, at[2]],
        [0.037, 0.037, 1],
        [-Math.PI / 2, 0, dice()]
      );
    }
  }
  kit.shape(bevelled(0.62, 0.09, 0.4, 0.01), 'solid', PLANK, [0.3 * width, COUNTER + 0.045, 0.32], WHOLE);
  kit.shape(bevelled(0.57, 0.02, 0.35, 0.006), 'solid', 0xf6f9fd, [0.3 * width, COUNTER + 0.088, 0.32], WHOLE);
  for (let i = 0; i < 7; i++) {
    const x = 0.3 * width - 0.22 + i * 0.073;
    kit.slab('solid', SYRUP[1], [x, COUNTER + 0.102, 0.32], [0.026, 0.008, 0.2], [0, (dice() - 0.5) * 0.2, 0]);
    if (i % 2) kit.rod('solid', 0xe0c493, [x, COUNTER + 0.108, 0.4], [x + 0.01, COUNTER + 0.15, 0.53], 0.004);
  }
  price(kit, [0.08 * width, COUNTER + 0.08, 0.5]);
  const cask: Profile = [
    [0.2, 0],
    [0.215, 0.03],
    [0.25, 0.2],
    [0.262, 0.33],
    [0.25, 0.46],
    [0.215, 0.63],
    [0.2, 0.66],
    [0.19, 0.64],
    [0.001, 0.64],
  ];
  const x = width / 2 - 0.1;
  kit.shape(turned('syrup cask', cask, 24), 'solid', 0x8a5a30, [x, 0, 1.04], WHOLE);
  for (const [y, r] of [
    [0.1, 0.236],
    [0.54, 0.24],
  ])
    kit.shape(FINE_RING, 'iron', 0x3a3d40, [x, y, 1.04], [r, r, 0.2], [Math.PI / 2, 0, 0]);
  kit.rod('iron', BRASS, [x, 0.12, 1.28], [x, 0.12, 1.37], 0.014);
  kit.rod('iron', BRASS, [x, 0.17, 1.34], [x, 0.07, 1.34], 0.01);
}

const TOQUE: Profile = [
  [0.112, 0],
  [0.119, 0.012],
  [0.119, 0.052],
  [0.112, 0.064],
  [0.113, 0.1],
  [0.1, 0.15],
  [0.066, 0.192],
  [0.02, 0.212],
  [0.001, 0.214],
];
const BANDS = [
  [0xc4202a, 0xf4efe4],
  [0x1f3f7a, 0xf4efe4],
  [0x2f6b4a, 0xe9c23c],
  [0xe0761f, 0x2c2a33],
  [0x7a3f86, 0xf2c6d6],
  [0x33363d, 0xc4202a],
] as const;

function toque(kit: StreetKit, at: Point, [wool, stripe]: readonly [Shade, Shade]) {
  kit.shape(turned('toque', TOQUE, 20), 'solid', wool, at, WHOLE);
  for (const [y, r] of [
    [0.032, 0.1205],
    [0.11, 0.1125],
  ])
    kit.shape(FINE_RING, 'solid', stripe, [at[0], at[1] + y, at[2]], [r, r, 0.15], [Math.PI / 2, 0, 0]);
  kit.shape(BALL, 'solid', stripe, [at[0], at[1] + 0.238, at[2]], [0.042, 0.04, 0.042]);
  for (let i = 0; i < 5; i++) {
    const angle = i * 1.256;
    kit.bud(
      'solid',
      stripe,
      [at[0] + Math.cos(angle) * 0.026, at[1] + 0.244 + (i % 2) * 0.012, at[2] + Math.sin(angle) * 0.026],
      0.026,
      i
    );
  }
}

function toques(kit: StreetKit, width: number) {
  const dice = kit.extra;
  step(kit, width, 0.26, 0x7a5236);
  for (const [x, i] of spread(6, width * 0.96)) toque(kit, [x, COUNTER + 0.26, -0.38], BANDS[i % 6]);
  for (const [x, i] of spread(5, width * 0.86)) toque(kit, [x, COUNTER, 0.02], BANDS[(i * 2 + 1) % 6]);
  for (const [x, i] of spread(6, width * 0.92))
    for (const side of [-1, 1])
      kit.within(
        tilted([x + side * 0.055, COUNTER + 0.028, 0.44], [-Math.PI / 2, 0, side * -0.18 + dice() * 0.1]),
        () => {
          const [wool, stripe] = BANDS[(i + 2) % 6];
          kit.shape(BALL, 'solid', wool, [0, 0.045, 0], [0.041, 0.064, 0.022]);
          kit.shape(BALL, 'solid', wool, [side * -0.038, 0.02, 0.002], [0.014, 0.034, 0.014], [0, 0, side * -0.55]);
          kit.shape(bevelled(0.072, 0.045, 0.034, 0.01), 'solid', stripe, [0, -0.03, 0], WHOLE);
        }
      );
  peg(kit, 'solid', 0x8a6a48, [-width / 2, 2.04, 0.7], [width / 2, 2.04, 0.7], 0.016);
  for (const [x, i] of spread(9, width * 0.94)) {
    if (Math.abs(x) < 0.5) continue;
    const [wool, stripe] = BANDS[(i * 5) % 6];
    for (const [side, long] of [
      [1, 9 + (i % 3)],
      [-1, 7 + (i % 2)],
    ]) {
      for (let k = 0; k < long; k++)
        kit.slab(
          'solid',
          k % 4 === 3 ? stripe : darker(wool, 0.9 + (k % 2) * 0.1),
          [x, 2.02 - k * 0.075, 0.7 + side * (0.022 + k * 0.0015)],
          [0.15, 0.076, 0.02]
        );
      for (let k = -2; k <= 2; k++)
        kit.rod(
          'solid',
          wool,
          [x + k * 0.03, 1.985 - (long - 1) * 0.075, 0.7 + side * 0.035],
          [x + k * 0.032, 1.93 - (long - 1) * 0.075, 0.7 + side * 0.036],
          0.005
        );
    }
    kit.shape(bevelled(0.152, 0.03, 0.07, 0.008), 'solid', wool, [x, 2.058, 0.7], WHOLE);
  }
  for (const x of [-0.3, 0.12, 0.42]) price(kit, [x * width, COUNTER + 0.09, 0.27]);
}

export const TRADES: Record<Trade, (kit: StreetKit, width: number) => void> = {
  fruit,
  beigels,
  disguises,
  lost,
  syrup,
  toques,
};

export const HEAPS: Record<Trade, readonly number[]> = {
  fruit: [0xe08a2c, 0xc4433a, 0x93b04a, 0xeccf4c],
  beigels: [0xc08a48, 0xa8702f, 0xd0a05c, 0xb8743c],
  disguises: [0x5b4433, 0xe8dcc8, 0x24212a, 0x7a333d],
  lost: [0xa9733f, 0x8c2f38, 0xb08a3c, 0x3f5a5e],
  syrup: [0xb05a16, 0xc4202a, 0xf1e6cc, 0x8a3c0e],
  toques: [0xc4202a, 0x1f3f7a, 0x2f6b4a, 0xe0761f],
};
