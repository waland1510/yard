import * as THREE from 'three';
import { placard } from './court-finds';
import { darker, peg, WHOLE } from './court-kit';
import { DISC, DRUM, FINE_RING } from './front-shapes';
import { BALL, BUN, CAKE, FLOWER, HOOP, LEAF, LOAF, PAIL, PEA, WIRE } from './goods-shapes';
import type { Profile } from './lathe';
import { COUNTER, crate, price } from './market-stall';
import { spread, step, tilted, wovenBasket } from './market-trades';
import type { UvRect } from './mesh-batch';
import { makeRng } from './rng';
import { limb } from './stagecraft/bank-limb';
import { bevelled, turned } from './street-furniture';
import { BULB, lit, type Point, type Shade, type StreetKit } from './street-kit';

export type Goods = 'coal' | 'nets' | 'apples' | 'bread' | 'wool';

const [ASH, BRASS, ROPE, STEEL, CREAM] = [0x8f6a44, 0xc39a48, 0xc6b081, 0x8f9698, 0xf1ebdf];
const FLAT: Point = [-Math.PI / 2, 0, 0];
const LYING: Point = [Math.PI / 2, 0, 0];

const ROCKS = [5, 17, 41].map((seed) => {
  const rock = new THREE.IcosahedronGeometry(1, 0);
  const { position } = rock.attributes;
  const [rng, moved] = [makeRng(seed), new Map<string, number>()];
  for (let i = 0; i < position.count; i++) {
    const spot = [position.getX(i), position.getY(i), position.getZ(i)] as const;
    const key = spot.map((at) => at.toFixed(2)).join();
    const by = moved.get(key) ?? 0.66 + rng() * 0.52;
    moved.set(key, by);
    position.setXYZ(i, spot[0] * by, spot[1] * by, spot[2] * by);
  }
  rock.computeVertexNormals();
  return rock;
});

function lumps(kit: StreetKit, [x, y, z]: Point, [wide, tall, deep]: Point, count: number, size: number) {
  const dice = kit.extra;
  for (let k = 0; k < count; k++) {
    const r = Math.sqrt((k + 0.5) / count);
    const turn = k * 2.4;
    const big = size * (0.72 + dice() * 0.6);
    kit.shape(
      ROCKS[k % 3],
      'iron',
      darker(0x34333a, 0.6 + dice() * 0.9),
      [x + Math.cos(turn) * r * wide, y + (1 - r * r) * tall + dice() * size * 0.3, z + Math.sin(turn) * r * deep],
      [big, big * 0.85, big],
      [dice() * 3, dice() * 3, 0]
    );
  }
}

const CAGE = { r: 0.12, tall: 0.31 };
const RIB = limb(
  [
    [CAGE.r, 0, 0, 0.0028],
    [CAGE.r, 0.1, 0, 0.0028],
    [CAGE.r, 0.19, 0, 0.0028],
    [CAGE.r * 0.72, 0.27, 0, 0.0028],
    [0, CAGE.tall, 0, 0.0028],
  ],
  { sides: 4, steps: 9 }
);

function canary(kit: StreetKit, [x, y, z]: Point, yaw: number) {
  const part = (colour: Shade, at: Point, size: Point, tilt?: Point) =>
    kit.shape(BALL, 'solid', colour, at, size, tilt);
  kit.at(x, y, z, 0, () => {
    kit.shape(
      turned(
        'cage foot',
        [
          [CAGE.r + 0.012, 0],
          [CAGE.r + 0.012, 0.03],
          [0.001, 0.032],
        ],
        20
      ),
      'iron',
      BRASS,
      [0, 0, 0],
      WHOLE
    );
    for (let i = 0; i < 16; i++) kit.shape(RIB, 'iron', BRASS, [0, 0.03, 0], WHOLE, [0, (i * Math.PI) / 8, 0]);
    kit.shape(FINE_RING, 'iron', BRASS, [0, 0.14, 0], [CAGE.r, CAGE.r, 0.04], LYING);
    kit.shape(HOOP, 'iron', BRASS, [0, CAGE.tall + 0.055, 0], [0.024, 0.024, 0.03]);
    kit.rod('solid', ASH, [-CAGE.r, 0.11, 0], [CAGE.r, 0.11, 0], 0.005);
    kit.at(0.01, 0.142, 0, yaw, () => {
      part(0xf2c52a, [0, 0, 0], [0.027, 0.029, 0.04], [-0.4, 0, 0]);
      part(0xf7d23c, [0, 0.036, 0.026], [0.021, 0.02, 0.021]);
      part(0xd9a81c, [0, -0.012, -0.055], [0.01, 0.006, 0.03], [0.4, 0, 0]);
      part(0xd9772a, [0, 0.034, 0.05], [0.005, 0.005, 0.009]);
      for (const side of [-1, 1]) {
        part(0xe0b020, [side * 0.024, 0, -0.008], [0.009, 0.02, 0.034], [-0.4, 0, 0]);
        part(0x141112, [side * 0.014, 0.041, 0.039], [0.0035, 0.004, 0.003]);
      }
    });
  });
}

const LAMP_FOOT: Profile = [
  [0.001, 0],
  [0.046, 0.001],
  [0.049, 0.008],
  [0.045, 0.06],
  [0.05, 0.066],
  [0.05, 0.076],
  [0.001, 0.078],
];
const LAMP_HEAD: Profile = [
  [0.048, 0.146],
  [0.05, 0.154],
  [0.036, 0.162],
  [0.033, 0.25],
  [0.048, 0.258],
  [0.044, 0.272],
  [0.012, 0.29],
  [0.001, 0.291],
];

function minersLamp(kit: StreetKit, [x, y, z]: Point, burning: boolean) {
  kit.shape(turned('lamp foot', LAMP_FOOT, 20), 'iron', BRASS, [x, y, z], WHOLE);
  kit.shape(turned('lamp head', LAMP_HEAD, 20), 'iron', darker(BRASS, 0.8), [x, y, z], WHOLE);
  kit.shape(DRUM, 'iron', burning ? 0xe9d9a6 : 0x6a7378, [x, y + 0.078, z], [0.031, 0.07, 0.031]);
  if (burning) kit.shape(BULB, 'glow', lit(0xffb347, 2), [x, y + 0.112, z], [0.034, 0.032, 0.034]);
  for (let i = 0; i < 5; i++) {
    const [dx, dz] = [Math.cos(i * 1.256 + 0.3) * 0.043, Math.sin(i * 1.256 + 0.3) * 0.043];
    kit.rod('iron', BRASS, [x + dx, y + 0.07, z + dz], [x + dx, y + 0.152, z + dz], 0.0035);
  }
  kit.shape(HOOP, 'iron', STEEL, [x, y + 0.318, z], [0.03, 0.034, 0.03], [0, 0.5, 0]);
}

const PICK = limb(
  [
    [-0.32, -0.1, 0, 0.004],
    [-0.18, -0.02, 0, 0.018],
    [0, 0.015, 0, 0.03],
    [0.18, -0.02, 0, 0.018],
    [0.32, -0.1, 0, 0.004],
  ],
  { sides: 6, steps: 14 }
);

function coal(kit: StreetKit, width: number) {
  step(kit, width, 0.16, 0x4e443c);
  for (const [x, i] of spread(5, width * 0.94)) {
    const at: Point = [x, COUNTER + 0.16, -0.38];
    kit.shape(PAIL, 'iron', i % 2 ? 0x59636a : 0x6e5a48, at, [0.15, 0.24, 0.15]);
    kit.shape(HOOP, 'iron', 0x3c4246, [x, at[1] + 0.24, -0.3], [0.15, 0.13, 0.08], [1.15, 0, 0]);
    lumps(kit, [x, at[1] + 0.2, -0.38], [0.11, 0.08, 0.11], 16, 0.042);
  }
  const heap = -0.18 * width;
  for (const [z, tall] of [
    [-0.12, 0.2],
    [0.5, 0.1],
  ])
    kit.shape(bevelled(1.24, tall, 0.03, 0.006), 'solid', ASH, [heap, COUNTER + tall / 2, z], WHOLE);
  for (const side of [-1, 1])
    kit.shape(bevelled(0.03, 0.13, 0.62, 0.006), 'solid', ASH, [heap + side * 0.61, COUNTER + 0.065, 0.19], WHOLE);
  lumps(kit, [heap, COUNTER + 0.04, 0.19], [0.55, 0.19, 0.26], 92, 0.058);
  kit.within(tilted([heap + 0.2, COUNTER + 0.24, 0.24], [0.5, 0, -0.75]), () => {
    peg(kit, 'solid', ASH, [0, 0.03, 0], [0, 0.42, 0], 0.014);
    kit.shape(bevelled(0.15, 0.2, 0.02, 0.008), 'iron', STEEL, [0, -0.07, 0], WHOLE);
  });
  canary(kit, [0.24 * width, COUNTER, 0.12], 0.7);
  for (const [i, x] of [0.36, 0.43].entries()) minersLamp(kit, [x * width, COUNTER, 0.02 + i * 0.16], i === 0);
  for (let i = 0; i < 3; i++) {
    const at: Point = [(0.32 + i * 0.066) * width, COUNTER, 0.42];
    kit.shape(
      turned('coal sack', SACK, 14),
      'solid',
      [0xa98a5c, 0xb5966a, 0x9a7c50][i],
      at,
      [0.085, 0.17, 0.07],
      [0, i, 0]
    );
    lumps(kit, [at[0], COUNTER + 0.15, 0.42], [0.045, 0.03, 0.035], 6, 0.028);
  }
  const x = -width / 2 - 0.02;
  kit.within(tilted([x, 0, 1.12], [-0.2, 0.25, 0.06]), () => {
    peg(kit, 'solid', ASH, [0, 0, 0], [0, 0.95, 0], 0.019);
    kit.shape(PICK, 'iron', 0x565c60, [0, 0.92, 0], WHOLE);
  });
  for (const [at, z] of [
    [-0.36, 0.56],
    [0.06, 0.56],
  ])
    price(kit, [at * width, COUNTER + 0.1, z]);
}

const SACK: Profile = [
  [0.82, 0],
  [1, 0.1],
  [1.02, 0.4],
  [0.94, 0.72],
  [0.9, 0.86],
  [1.02, 0.94],
  [1.0, 1],
  [0.86, 0.97],
  [0.7, 0.8],
];

const TREFOIL = new THREE.TorusKnotGeometry(0.05, 0.0125, 48, 7, 2, 3);
const LISSAJOUS = new THREE.TorusKnotGeometry(0.046, 0.0115, 56, 7, 3, 4);

function ropeCoil(kit: StreetKit, [x, y, z]: Point, r: number, rings: number, colour: Shade) {
  for (let i = 0; i < rings; i++)
    kit.shape(
      FINE_RING,
      'solid',
      darker(colour, i % 2 ? 0.9 : 1.05),
      [x, y + (i + 0.5) * r * 0.13, z],
      [r, r, r],
      [Math.PI / 2 + (i % 2 ? 0.02 : -0.02), 0, i]
    );
}

function float(kit: StreetKit, at: Point, r: number, glass: Shade) {
  kit.shape(BALL, 'iron', glass, at, [r, r, r]);
  for (const tilt of [
    [0, 0, 0],
    [0, Math.PI / 2, 0],
    [Math.PI / 2, 0, 0],
    [0, Math.PI / 4, 0.5],
    [0, -Math.PI / 4, 0.5],
  ] as const)
    kit.shape(WIRE, 'solid', ROPE, at, [r * 1.03, r * 1.03, r * 1.1], tilt);
}

const FISH = limb(
  [
    [0.17, 0, 0, 0.004],
    [0.13, 0.004, 0, 0.026],
    [0.05, 0.006, 0, 0.042],
    [-0.05, 0.002, 0, 0.032],
    [-0.12, 0, 0, 0.012],
    [-0.14, 0, 0, 0.009],
  ],
  { sides: 10, steps: 14 }
).scale(1, 0.95, 0.42);

function fish(kit: StreetKit, at: Point, yaw: number, scales: Shade) {
  kit.within(tilted(at, [-Math.PI / 2, 0, yaw]), () => {
    kit.shape(FISH, 'iron', scales, [0, 0, 0], WHOLE);
    for (const side of [-1, 1])
      kit.shape(
        LEAF,
        'iron',
        darker(scales, 0.75),
        [-0.13, side * 0.004, 0],
        [0.1, 0.09, 0.075],
        [side * -0.6, -Math.PI / 2, 0]
      );
    kit.shape(PEA, 'solid', 0xf4f2e6, [0.128, 0.01, 0.01], [0.007, 0.007, 0.003]);
    kit.shape(PEA, 'solid', 0x121214, [0.128, 0.01, 0.0125], [0.0038, 0.0038, 0.002]);
  });
}

const PRONG = limb(
  [
    [0, 0, 0, 0.011],
    [0.05, 0.03, 0, 0.011],
    [0.085, 0.09, 0, 0.009],
    [0.09, 0.2, 0, 0.007],
    [0.09, 0.27, 0, 0.001],
  ],
  { sides: 7, steps: 14 }
);

const TINE = limb(
  [
    [0, 0, 0, 0.012],
    [0, 0.18, 0, 0.008],
    [0, 0.32, 0, 0.001],
  ],
  { sides: 7, steps: 6 }
);

function trident(kit: StreetKit) {
  peg(kit, 'iron', 0x9a7a3a, [0, 0, 0], [0, 1.62, 0], 0.014);
  peg(kit, 'iron', BRASS, [0, 1.6, 0], [0, 1.66, 0], 0.022);
  for (const side of [-1, 1]) kit.shape(PRONG, 'iron', BRASS, [0, 1.63, 0], [side, 1, 1]);
  kit.shape(TINE, 'iron', BRASS, [0, 1.63, 0], WHOLE);
}

const POT_HOOP = limb(
  Array.from({ length: 9 }, (_, i) => {
    const turn = (i / 8) * Math.PI;
    return [Math.cos(turn) * 0.19, Math.sin(turn) * 0.24, 0, 0.011] as const;
  }),
  { sides: 6, steps: 14 }
);

function lobsterPot(kit: StreetKit) {
  for (const z of [-0.2, 0, 0.2]) kit.shape(POT_HOOP, 'solid', 0x9a7a4e, [0, 0.03, z], WHOLE);
  kit.shape(bevelled(0.4, 0.03, 0.46, 0.008), 'solid', darker(ASH, 0.8), [0, 0.02, 0], WHOLE);
  for (let i = 0; i <= 8; i++) {
    const turn = (i / 8) * Math.PI;
    const [x, y] = [Math.cos(turn) * 0.198, 0.03 + Math.sin(turn) * 0.248];
    kit.rod('solid', ASH, [x, y, -0.23], [x, y, 0.23], 0.009);
  }
  for (const side of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const turn = ((i + 0.5) / 6) * Math.PI;
      kit.rod(
        'solid',
        ROPE,
        [Math.cos(turn) * 0.18, 0.03 + Math.sin(turn) * 0.23, side * 0.2],
        [0, 0.13, side * 0.12],
        0.003
      );
    }
}

function nets(kit: StreetKit, width: number) {
  step(kit, width, 0.18, 0x5f6a62);
  for (const [i, x] of [-0.4, -0.26, -0.12].entries())
    ropeCoil(kit, [x * width, COUNTER + 0.18, -0.38], 0.15, 6 + (i % 2) * 3, [ROPE, 0x7f8f86, 0xd9cda8][i]);
  for (const [i, x] of [0.06, 0.18, 0.3, 0.42].entries())
    float(
      kit,
      [x * width, COUNTER + 0.18 + 0.11, -0.38],
      0.11 + (i % 2) * 0.016,
      [0x2f7f78, 0x4a8f5a, 0x2c5f86, 0x5a9a8c][i]
    );

  const board = -0.22 * width;
  kit.within(tilted([board, COUNTER + 0.02, 0.02], [-0.42, 0, 0]), () => {
    kit.shape(bevelled(1.08, 0.44, 0.025, 0.007), 'solid', darker(ASH, 0.75), [0, 0.22, 0], WHOLE);
    for (let i = 0; i < 8; i++) {
      const [x, y] = [((i % 4) - 1.5) * 0.255, i < 4 ? 0.33 : 0.115];
      kit.shape(bevelled(0.21, 0.17, 0.01, 0.003), 'solid', 0x3f5a60, [x, y, 0.014], WHOLE);
      const colour = [ROPE, 0xe6dcc0, 0xb8503a][i % 3];
      if (i % 4 === 3) {
        kit.shape(BALL, 'solid', colour, [x, y, 0.045], [0.032, 0.032, 0.032]);
        for (const tilt of [0, 1, 2])
          for (const out of [-0.012, 0, 0.012])
            kit.shape(
              WIRE,
              'solid',
              darker(colour, 0.85),
              [x + out, y, 0.045],
              [0.034, 0.034, 0.05],
              [0, 0.6 * tilt, tilt]
            );
      } else kit.shape(i % 2 ? LISSAJOUS : TREFOIL, 'solid', colour, [x, y, 0.036], WHOLE, [0, 0, i]);
      for (const side of [-1, 1])
        kit.rod('solid', colour, [x + side * 0.04, y - 0.01, 0.03], [x + side * 0.095, y - 0.035, 0.024], 0.0095);
    }
  });

  const slab = 0.27 * width;
  kit.shape(bevelled(0.98, 0.05, 0.5, 0.012), 'solid', 0xdfe6e6, [slab, COUNTER + 0.025, 0.2], WHOLE);
  for (let i = 0; i < 46; i++)
    kit.shape(
      ROCKS[i % 3],
      'solid',
      i % 4 ? 0xeef5f8 : 0xcfe2ea,
      [slab + (kit.extra() - 0.5) * 0.92, COUNTER + 0.055, 0.2 + (kit.extra() - 0.5) * 0.44],
      [0.028, 0.016, 0.026],
      [0, i, 0]
    );
  for (let i = 0; i < 7; i++)
    fish(
      kit,
      [slab - 0.34 + i * 0.115, COUNTER + 0.085, 0.2 + (i % 2) * 0.03],
      1.32 + (i % 3) * 0.06,
      [0x9fb0b8, 0x7f98a4, 0xb98a6a][i % 3]
    );
  for (let i = 0; i < 4; i++)
    kit.shape(
      LEAF,
      'solid',
      0x5a7f3f,
      [slab - 0.42 + i * 0.28, COUNTER + 0.07, 0.4],
      [0.12, 0.2, 0.12],
      [0, i * 1.4, 0]
    );

  const [top, foot, across, down] = [2.44, 1.36, 12, 5];
  const sag = (x: number, y: number) => y - 0.09 * (1 - (x / 1.25) ** 2) * ((top - y) / (top - foot) + 0.3);
  const knot = (i: number, j: number): Point => {
    const x = (i / across - 0.5) * 2.5;
    return [x, sag(x, top - (j / down) * (top - foot)), -0.7 + Math.sin(i * 0.9 + j) * 0.012];
  };
  for (let j = 0; j < down; j++)
    for (let i = j % 2; i < across; i += 2) {
      kit.rod('solid', ROPE, knot(i, j), knot(i + 1, j + 1), 0.005);
      kit.rod('solid', ROPE, knot(i + 1, j), knot(i, j + 1), 0.005);
    }
  for (let i = 0; i <= across; i++) {
    const [x, y, z] = knot(i, 0);
    if (i < across) kit.rod('solid', darker(ROPE, 0.8), [x, y, z], knot(i + 1, 0), 0.01);
    if (i % 2) kit.shape(BALL, 'solid', i % 4 === 1 ? 0xc8502e : 0xe6dcc0, [x, y - 0.01, z], [0.055, 0.035, 0.035]);
  }

  const side = -width / 2 - 0.02;
  kit.within(tilted([side, 0, 1.12], [-0.16, 0.2, 0.03]), () => trident(kit));
  kit.at(width / 2 - 0.1, 0, 1.04, 0.3, () => lobsterPot(kit));
  for (const x of [-0.4, 0.12]) price(kit, [x * width, COUNTER + 0.1, 0.52]);
}

const JUG: Profile = [
  [0.001, 0],
  [0.92, 0],
  [1, 0.05],
  [1, 0.5],
  [0.8, 0.68],
  [0.36, 0.8],
  [0.27, 0.88],
  [0.34, 0.95],
  [0.34, 1],
  [0.001, 1],
];
const PIE_DISH: Profile = [
  [0.001, 0],
  [0.13, 0],
  [0.172, 0.045],
  [0.184, 0.05],
  [0.17, 0.056],
  [0.001, 0.05],
];

function apple(kit: StreetKit, [x, y, z]: Point, r: number, skin: Shade, leaf = false) {
  kit.shape(BALL, 'solid', skin, [x, y, z], [r, r * 0.9, r]);
  kit.rod('solid', 0x4a3220, [x, y + r * 0.8, z], [x + r * 0.12, y + r * 1.25, z], r * 0.06);
  if (leaf) kit.shape(LEAF, 'solid', 0x5f8a3c, [x + r * 0.08, y + r * 1.05, z], [r, r, r], [-0.4, 1, 0]);
}

const SKINS = [0xb8242a, 0x9db43c, 0xd88a2c, 0xc4382c] as const;

function apples(kit: StreetKit, width: number) {
  const dice = kit.extra;
  step(kit, width, 0.24, 0x7a5c3c);
  for (const [x, i] of spread(4, width * 0.86)) {
    const skin = SKINS[i];
    crate(kit, { at: [x, COUNTER + 0.25, -0.38], tilt: 0.26, fill: [skin, skin, SKINS[(i + 2) % 4]], radius: 0.05 });
  }
  for (const [i, x] of [-0.38, -0.17].entries()) {
    const at: Point = [x * width, COUNTER, 0.18];
    wovenBasket(kit, at, i ? 0x6a7a2c : 0x7a2420);
    for (let k = 0; k < 14; k++) {
      const [r, turn] = [k < 8 ? 0.17 : k < 13 ? 0.092 : 0, k * (k < 8 ? 0.785 : 1.256) + i];
      const up = k < 8 ? 0.21 : k < 13 ? 0.262 : 0.315;
      apple(
        kit,
        [at[0] + Math.cos(turn) * r, COUNTER + up, 0.18 + Math.sin(turn) * r],
        0.05 + dice() * 0.007,
        darker(i ? SKINS[1] : SKINS[0], 0.85 + dice() * 0.35),
        k > 7 && k % 2 === 0
      );
    }
    price(kit, [at[0] + 0.2, COUNTER + 0.18, 0.44]);
  }
  for (const [i, x] of [0.09, 0.17, 0.25].entries()) {
    const at: Point = [x * width, COUNTER, i % 2 ? 0.1 : -0.02];
    kit.shape(turned('cider jug', JUG, 22), 'solid', 0xd9c49a, at, [0.095, 0.3, 0.095]);
    kit.shape(DRUM, 'solid', 0x6e3f20, [at[0], COUNTER + 0.13, at[2]], [0.0965, 0.075, 0.0965]);
    kit.shape(HOOP, 'solid', 0x6e3f20, [at[0] + 0.058, COUNTER + 0.25, at[2]], [0.034, 0.042, 0.09]);
    peg(kit, 'solid', 0xa9824e, [at[0], COUNTER + 0.295, at[2]], [at[0], COUNTER + 0.325, at[2]], 0.02);
  }
  const pie: Point = [0.38 * width, COUNTER, 0.2];
  kit.shape(turned('pie dish', PIE_DISH, 26), 'solid', 0x9fc0c4, pie, [1.15, 1.15, 1.15]);
  kit.shape(DISC, 'solid', 0xa8501e, [pie[0], COUNTER + 0.066, pie[2]], [0.19, 0.19, 1], FLAT);
  for (const lay of [0, 1])
    for (let i = -2; i <= 2; i++) {
      const at = i * 0.068;
      const long = Math.sqrt(0.19 ** 2 - at ** 2) * 2;
      const [dx, dz] = lay ? [at, 0] : [0, at];
      kit.shape(
        bevelled(0.36, 0.012, 0.028, 0.004),
        'solid',
        0xd9a05c,
        [pie[0] + dx, COUNTER + 0.073 + lay * 0.008, pie[2] + dz],
        [long / 0.36, 1, 1],
        [0, lay ? Math.PI / 2 : 0, 0]
      );
    }
  for (let i = 0; i < 26; i++)
    kit.shape(
      PEA,
      'solid',
      0xd09450,
      [pie[0] + Math.cos(i * 0.2417) * 0.192, COUNTER + 0.07, pie[2] + Math.sin(i * 0.2417) * 0.192],
      [0.027, 0.016, 0.027]
    );
  price(kit, [0.25 * width, COUNTER + 0.09, 0.5]);

  const shot: Point = [width / 2 - 0.02, 1.62, 0.93];
  apple(kit, shot, 0.056, SKINS[0], true);
  kit.within(tilted(shot, [Math.PI / 2 + 0.1, 0, 0.12]), () => {
    kit.rod('solid', 0xe0c99a, [0, -0.1, 0], [0, 0.52, 0], 0.0045);
    for (let i = 0; i < 3; i++)
      kit.shape(
        bevelled(0.032, 0.11, 0.003, 0.001),
        'solid',
        i ? 0xf1ebdf : 0xc23a2c,
        [Math.cos(i * 2.094) * 0.018, 0.46, Math.sin(i * 2.094) * 0.018],
        WHOLE,
        [0, -i * 2.094, 0]
      );
  });
}

const FLOUR: Profile = [
  [0.001, 0],
  [0.17, 0.004],
  [0.205, 0.05],
  [0.21, 0.2],
  [0.19, 0.38],
  [0.12, 0.47],
  [0.07, 0.5],
  [0.1, 0.55],
  [0.13, 0.6],
  [0.001, 0.57],
];
const BAGUETTE = limb(
  [
    [0, 0, 0, 0.012],
    [0, 0.05, 0, 0.034],
    [0, 0.35, 0, 0.039],
    [0, 0.65, 0, 0.034],
    [0, 0.71, 0, 0.01],
  ],
  { sides: 9, steps: 12 }
);
const STRANDS = [0, 1, 2].map((strand) =>
  limb(
    Array.from({ length: 13 }, (_, i) => {
      const [t, wave] = [i / 12, (i / 12) * Math.PI * 5 + (strand * Math.PI * 2) / 3];
      const plump = Math.sin(Math.min(1, Math.max(0.04, t)) * Math.PI) ** 0.5;
      return [
        (t - 0.5) * 0.42,
        0.035 + Math.cos(wave) * 0.017 * plump,
        Math.sin(wave) * 0.042 * plump,
        0.012 + 0.024 * plump,
      ] as const;
    }),
    { sides: 8, steps: 36 }
  )
);

function bread(kit: StreetKit, width: number) {
  const dice = kit.extra;
  step(kit, width, 0.24, 0x7a5c3c);
  for (const [x, i] of spread(8, width * 0.94))
    kit.shape(
      LOAF,
      'solid',
      darker([0xb87a3e, 0x9a6230, 0xc88f4f][i % 3], 0.95 + dice() * 0.15),
      [x, COUNTER + 0.245, -0.38],
      [0.19 + (i % 2) * 0.03, 0.25, 0.16],
      [0, dice() * 0.3 - 0.15, 0]
    );
  for (const [i, x] of [-0.36, -0.15].entries())
    for (const strand of STRANDS)
      kit.shape(strand, 'solid', darker(0xb06a2c, 1 + i * 0.14), [x * width, COUNTER + 0.012, 0.36 - i * 0.1], WHOLE, [
        0,
        0.12 - i * 0.3,
        0,
      ]);
  const basket: Point = [-0.26 * width, COUNTER, 0.02];
  wovenBasket(kit, basket, 0xc08a48);
  for (let k = 0; k < 12; k++) {
    const [r, turn] = [k < 7 ? 0.16 : k < 11 ? 0.08 : 0, k * (k < 7 ? 0.898 : 1.571)];
    kit.shape(
      BUN,
      'solid',
      darker(0xc88a44, 0.85 + dice() * 0.3),
      [
        basket[0] + Math.cos(turn) * r,
        COUNTER + (k < 7 ? 0.17 : k < 11 ? 0.215 : 0.255),
        basket[2] + Math.sin(turn) * r,
      ],
      [0.062, 0.062, 0.062]
    );
  }
  const cake: Point = [0.12 * width, COUNTER, 0.14];
  kit.shape(
    turned(
      'cake stand',
      [
        [0.1, 0],
        [0.1, 0.01],
        [0.03, 0.03],
        [0.026, 0.11],
        [0.2, 0.125],
        [0.205, 0.14],
        [0.001, 0.14],
      ],
      26
    ),
    'solid',
    0x9fc0c4,
    cake,
    WHOLE
  );
  kit.shape(CAKE, 'solid', 0xfbf4e8, [cake[0], COUNTER + 0.14, cake[2]], [0.16, 0.14, 0.16]);
  for (let i = 0; i < 18; i++)
    kit.shape(
      BALL,
      'solid',
      i % 2 ? 0xf0b8c4 : 0xfbf4e8,
      [cake[0] + Math.cos(i * 0.349) * 0.158, COUNTER + 0.148, cake[2] + Math.sin(i * 0.349) * 0.158],
      [0.017, 0.015, 0.017]
    );
  for (let i = 0; i < 6; i++) {
    const [r, turn] = [i ? 0.09 : 0, i * 1.256];
    const at: Point = [cake[0] + Math.cos(turn) * r, COUNTER + 0.283, cake[2] + Math.sin(turn) * r];
    kit.shape(FLOWER, 'solid', 0xf6dc5a, at, [0.042, 0.042, 0.042], [0, i, 0]);
    kit.shape(PEA, 'solid', 0xd9892c, [at[0], at[1] + 0.008, at[2]], [0.009, 0.007, 0.009]);
  }
  const cloth = 0.34 * width;
  kit.shape(bevelled(0.52, 0.012, 0.36, 0.004), 'solid', 0xb8413a, [cloth, COUNTER + 0.007, 0.2], WHOLE, [0, 0.1, 0]);
  for (let i = -2; i <= 2; i++)
    kit.slab('solid', CREAM, [cloth + i * 0.1, COUNTER + 0.0145, 0.2], [0.018, 0.002, 0.34], [0, 0.1, 0]);
  for (const [i, dx] of [-0.1, 0.11].entries())
    kit.shape(
      LOAF,
      'solid',
      0x3a2418,
      [cloth + dx, COUNTER + 0.014, 0.16 + i * 0.05],
      [0.19, 0.21, 0.13],
      [0, 0.4 - i * 0.5, 0]
    );
  const tall: Point = [-width / 2 + 0.16, 0.02, 1.04];
  kit.shape(
    turned(
      'bread hamper',
      [
        [0.13, 0],
        [0.15, 0.02],
        [0.19, 0.46],
        [0.205, 0.47],
        [0.2, 0.5],
        [0.18, 0.48],
        [0.001, 0.4],
      ],
      20
    ),
    'solid',
    0xa9814e,
    tall,
    WHOLE
  );
  for (const y of [0.1, 0.2, 0.3, 0.4])
    kit.shape(
      FINE_RING,
      'solid',
      0x86623a,
      [tall[0], 0.02 + y, tall[2]],
      [0.146 + y * 0.092, 0.146 + y * 0.092, 0.1],
      LYING
    );
  for (let i = 0; i < 8; i++) {
    const turn = i * 2.4;
    const r = i ? 0.1 : 0;
    kit.shape(
      BAGUETTE,
      'solid',
      darker(0xc08544, 0.85 + dice() * 0.3),
      [tall[0] + Math.cos(turn) * r, 0.26 + (i % 3) * 0.04, tall[2] + Math.sin(turn) * r],
      WHOLE,
      [Math.sin(turn) * 0.16, i, -Math.cos(turn) * 0.16]
    );
  }
  const sack: Point = [width / 2 - 0.12, 0, 1.05];
  kit.shape(turned('flour sack', FLOUR, 18), 'solid', 0xe6dcc6, sack, WHOLE);
  kit.shape(HOOP, 'solid', 0xb8413a, [sack[0], 0.5, sack[2]], [0.074, 0.074, 0.12], LYING);
  for (const x of [-0.02, 0.22]) price(kit, [x * width, COUNTER + 0.09, 0.5]);
}

const DYES = [0xd8b25a, 0xa8344a, 0x2f7f8c, 0xe6dcc8, 0x7a4a94, 0xd8622f, 0x5a8f4a] as const;

function yarn(kit: StreetKit, at: Point, r: number, dye: Shade, i: number) {
  kit.shape(BALL, 'solid', dye, at, [r, r, r]);
  for (let k = 0; k < 6; k++)
    kit.shape(
      WIRE,
      'solid',
      darker(dye, k % 2 ? 0.78 : 1.16),
      at,
      [r * 1.01, r * 1.01, r * 1.4],
      [k * 0.53 + i, k * 1.1 + i * 2, 0]
    );
}

const SKEIN = [0, 1].map((half) =>
  limb(
    Array.from({ length: 9 }, (_, i) => {
      const [t, wave] = [i / 8, (i / 8) * Math.PI * 2.5 + half * Math.PI];
      return [
        Math.cos(wave) * 0.026,
        -t * 0.42,
        Math.sin(wave) * 0.026,
        0.022 + Math.sin(t * Math.PI) * 0.014,
      ] as const;
    }),
    { sides: 8, steps: 24 }
  )
);
const SPOOL: Profile = [
  [0.001, 0],
  [0.095, 0],
  [0.1, 0.015],
  [0.094, 0.04],
  [0.036, 0.25],
  [0.03, 0.262],
  [0.02, 0.265],
  [0.018, 0.3],
  [0.001, 0.302],
];

function sheep(kit: StreetKit, at: Point, yaw: number, fleece: Shade) {
  const part = (colour: Shade, spot: Point, size: Point, tilt?: Point) =>
    kit.shape(BALL, 'solid', colour, spot, size, tilt);
  kit.at(...at, yaw, () => {
    part(fleece, [0, 0.1, 0], [0.056, 0.05, 0.075]);
    for (let i = 0; i < 18; i++) {
      const [turn, up] = [i * 2.4, -0.5 + (i / 17) * 1.9];
      part(
        darker(fleece, 0.92 + (i % 3) * 0.05),
        [Math.sin(turn) * Math.cos(up) * 0.05, 0.102 + Math.sin(up) * 0.044, Math.cos(turn) * Math.cos(up) * 0.068],
        [0.022, 0.02, 0.022]
      );
    }
    part(0x2a2422, [0, 0.128, 0.09], [0.022, 0.025, 0.032], [0.4, 0, 0]);
    part(fleece, [0, 0.152, 0.078], [0.02, 0.013, 0.016]);
    for (const side of [-1, 1]) {
      part(0x2a2422, [side * 0.026, 0.138, 0.076], [0.014, 0.006, 0.007], [0, 0, side * -0.3]);
      part(0xf6f1e2, [side * 0.013, 0.134, 0.113], [0.0045, 0.0045, 0.003]);
      for (const z of [-0.04, 0.04]) kit.rod('solid', 0x2a2422, [side * 0.028, 0, z], [side * 0.028, 0.07, z], 0.008);
    }
  });
}

function jumper(kit: StreetKit, [x, y, z]: Point, yaw: number, [wool, stripe]: readonly [Shade, Shade]) {
  kit.at(x, y, z, yaw, () => {
    kit.shape(bevelled(0.34, 0.066, 0.28, 0.028), 'solid', wool, [0, 0.033, 0], WHOLE);
    for (const at of [-0.08, 0, 0.08]) kit.slab('solid', stripe, [0, 0.0668, at], [0.3, 0.002, 0.026]);
    kit.shape(FINE_RING, 'solid', darker(wool, 0.82), [0, 0.068, -0.08], [0.07, 0.035, 0.09], LYING);
  });
}

function wool(kit: StreetKit, width: number) {
  const dice = kit.extra;
  step(kit, width, 0.22, 0x6a4a5a);
  for (const [x, i] of spread(9, width * 0.95)) {
    kit.shape(turned('yarn cone', SPOOL, 18), 'solid', DYES[i % 7], [x, COUNTER + 0.22, -0.4], [1.12, 1.12, 1.12]);
    for (let k = 0; k < 5; k++) {
      const r = 0.108 - k * 0.0135;
      kit.shape(
        HOOP,
        'solid',
        darker(DYES[i % 7], 0.82),
        [x, COUNTER + 0.265 + k * 0.047, -0.4],
        [r, r, 0.045],
        [Math.PI / 2 + (k % 2 ? 0.12 : -0.12), 0, 0]
      );
    }
  }
  const basket: Point = [-0.36 * width, COUNTER, 0.14];
  wovenBasket(kit, basket, 0x7a4a5a);
  for (let k = 0; k < 9; k++) {
    const [r, turn] = [k < 6 ? 0.155 : 0.06, k * (k < 6 ? 1.047 : 2.094)];
    yarn(
      kit,
      [basket[0] + Math.cos(turn) * r, COUNTER + (k < 6 ? 0.22 : 0.3), basket[2] + Math.sin(turn) * r],
      0.074,
      DYES[(k * 3) % 7],
      k
    );
  }
  for (const lean of [-0.4, 0.3]) {
    const tip: Point = [basket[0] + lean * 0.5, COUNTER + 0.58, basket[2] + 0.1];
    peg(kit, 'solid', 0xe0c99a, [basket[0], COUNTER + 0.28, basket[2]], tip, 0.0055);
    kit.shape(PEA, 'solid', 0x8a3c2a, tip, [0.013, 0.013, 0.013]);
  }
  for (let i = 0; i < 4; i++)
    yarn(kit, [(-0.17 + i * 0.05) * width, COUNTER + 0.07, i % 2 ? 0.42 : 0.24], 0.07, DYES[(i * 2 + 1) % 7], i + 4);
  const pairs = [
    [0x2f7f8c, 0xe6dcc8],
    [0xa8344a, 0xd8b25a],
    [0x7a4a94, 0xd8622f],
    [0xd8622f, 0x3a2f4a],
  ] as const;
  for (const [i, pair] of pairs.entries())
    jumper(kit, [(i < 2 ? 0.08 : 0.225) * width, COUNTER + (i % 2) * 0.068, 0.16], (dice() - 0.5) * 0.14, pair);
  sheep(kit, [0.34 * width, COUNTER, 0.04], -0.5, 0xf1ebdf);
  sheep(kit, [0.36 * width, COUNTER, 0.3], 0.4, 0x5a5254);

  peg(kit, 'solid', ASH, [-width / 2, 2.08, 0.72], [width / 2, 2.08, 0.72], 0.016);
  for (const [x, i] of spread(10, width * 0.96)) {
    if (Math.abs(x) < 0.42) continue;
    for (const half of SKEIN) kit.shape(half, 'solid', DYES[(i * 2) % 7], [x, 2.09, 0.72], WHOLE, [0, i, 0]);
    kit.shape(FINE_RING, 'solid', CREAM, [x, 1.95, 0.72], [0.045, 0.045, 0.14], LYING);
  }

  const hung = 0.452 * width;
  for (let k = 0; k < 15; k++) {
    const dye = DYES[[1, 1, 3, 4, 4, 0, 5, 5, 3, 2, 2, 6, 6, 3, 1][k]];
    kit.slab(
      'solid',
      darker(dye, 0.9 + (k % 2) * 0.12),
      [hung, COUNTER + 0.008 - Math.max(0, k - 2) * 0.052, k < 3 ? 0.56 + k * 0.05 : 0.7],
      [0.24, k < 3 ? 0.014 : 0.053, k < 3 ? 0.051 : 0.016]
    );
  }
  for (const side of [-1, 1])
    peg(
      kit,
      'solid',
      0xe0c99a,
      [hung - side * 0.2, COUNTER + 0.03 + side * 0.008, 0.54],
      [hung + side * 0.24, COUNTER + 0.05, 0.52],
      0.006
    );
  for (const x of [0.12, 0.27]) price(kit, [x * width, COUNTER + 0.09, 0.5]);
}

export const MARKET_GOODS: Record<Goods, (kit: StreetKit, width: number) => void> = {
  coal,
  nets,
  apples,
  bread,
  wool,
};

export function note(kit: StreetKit, rect: UvRect, x: number) {
  kit.at(x, COUNTER, 0.56, 0, () => placard(kit, rect, 0.36, 0.145, 0.07));
}

export const MARKET_HEAPS: Record<Goods, readonly number[]> = {
  coal: [0x232226, 0x3a3940, 0x1c1b20, 0x59636a],
  nets: [0xc6b081, 0x2f7f78, 0xdfe6e6, 0xc8502e],
  apples: [0xb8242a, 0x9db43c, 0xd88a2c, 0xd9c49a],
  bread: [0xb87a3e, 0xc88f4f, 0xfbf4e8, 0x9a6230],
  wool: [0xa8344a, 0x2f7f8c, 0xd8b25a, 0x7a4a94],
};
