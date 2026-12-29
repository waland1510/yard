import * as THREE from 'three';
import { feltHat } from './court-finds';
import { darker, peg, WHOLE } from './court-kit';
import { LID } from './dream-lids';
import { CONE, DISC, DRUM, FINE_RING } from './front-shapes';
import { BALL, FLOWER, HOOP, PEA, PUMP } from './goods-shapes';
import { lathed, type Profile } from './lathe';
import type { UvRect } from './mesh-batch';
import { inParts } from './near-front';
import { limb } from './stagecraft/bank-limb';
import { bevelled, turned } from './street-furniture';
import { type Point, type Shade, type StreetKit, tinted } from './street-kit';

const [STONE, PINK, WATER, FOAM] = [0xf2e2d6, 0xf19bb8, 0xa9dce4, 0xf4feff];
const TILES = [0xf0a2b6, 0xfff3e6, 0x9ed3cc, 0xf6d98e, 0xc7b4e2];
const FLAT: Point = [-Math.PI / 2, 0, 0];
const LYING: Point = [Math.PI / 2, 0, 0];
const LEVEL = 0.46;

const BASIN: Profile = [
  [2.76, 0],
  [2.76, 0.06],
  [2.7, 0.085],
  [2.68, 0.1],
  [2.68, 0.43],
  [2.7, 0.445],
  [2.78, 0.47],
  [2.79, 0.51],
  [2.77, 0.545],
  [2.72, 0.56],
  [2.5, 0.56],
  [2.45, 0.545],
  [2.43, 0.51],
  [2.44, 0.3],
];
const COLUMN: Profile = [
  [0.62, 0.3],
  [0.62, 0.58],
  [0.58, 0.62],
  [0.46, 0.66],
  [0.36, 0.74],
  [0.3, 0.9],
  [0.29, 1.1],
  [0.34, 1.26],
  [0.46, 1.36],
  [0.52, 1.4],
];
const STEM: Profile = [
  [0.34, 1.52],
  [0.34, 1.68],
  [0.24, 1.74],
  [0.17, 1.84],
  [0.15, 2.06],
  [0.2, 2.2],
  [0.29, 2.3],
];

function scalloped(profile: Profile, lobes: number, deep: number): THREE.BufferGeometry {
  const made = lathed(profile, lobes * 6);
  const { position } = made.attributes;
  const rim = Math.max(...profile.map(([r]) => r));
  for (let i = 0; i < position.count; i++) {
    const [x, z] = [position.getX(i), position.getZ(i)];
    const r = Math.hypot(x, z) / rim;
    const wave = 1 - deep * r ** 1.5 * (1 - Math.abs(Math.sin((Math.atan2(z, x) * lobes) / 2)));
    position.setXYZ(i, x * wave, position.getY(i), z * wave);
  }
  made.computeVertexNormals();
  return made;
}

const bowlOf = (r: number, foot: number, rim: number): Profile => {
  const at = (out: number, up: number) => [r * out, foot + (rim - foot) * up] as const;
  return [
    at(0.24, 0),
    at(0.5, 0.12),
    at(0.75, 0.38),
    at(0.93, 0.74),
    at(1, 0.97),
    at(0.995, 1.03),
    at(0.95, 1.05),
    at(0.91, 0.98),
    at(0.86, 0.8),
  ];
};
const BOWLS = [
  { shape: scalloped(bowlOf(1.45, 1.32, 1.66), 16, 0.09), water: 1.2, y: 1.6 },
  { shape: scalloped(bowlOf(0.78, 2.24, 2.5), 11, 0.11), water: 0.63, y: 2.455 },
];

const jet = (path: readonly (readonly [x: number, y: number])[]) => {
  const line = new THREE.CatmullRomCurve3(path.map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const whole = Array.from({ length: 6 }, (_, i) => {
    const { x, y } = line.getPoint(i * 0.09);
    return [x, y, 0, 0.0098 * (1 - 0.7 * (i / 5) ** 3)] as const;
  });
  return { line, stream: limb(whole, { sides: 7, steps: 16 }) };
};
const JETS = [
  {
    count: 10,
    drops: 34,
    ...jet([
      [1.14, 1.59],
      [1.4, 1.92],
      [1.66, 1.95],
      [1.88, 1.55],
      [2.04, 0.95],
      [2.12, LEVEL],
    ]),
  },
  {
    count: 8,
    drops: 22,
    ...jet([
      [0.56, 2.445],
      [0.7, 2.65],
      [0.87, 2.66],
      [0.99, 2.28],
      [1.06, 1.6],
    ]),
  },
];

const WADING = 0.2;
const BIRD = { body: 0xf58fb2, wing: 0xee6a9a, leg: 0xe87a92 };
const NECKS = [
  limb(
    [
      [0, 0.72, 0.15, 0.05],
      [0, 0.8, 0.25, 0.036],
      [0, 0.94, 0.24, 0.028],
      [0, 1.07, 0.17, 0.025],
      [0, 1.18, 0.19, 0.026],
      [0, 1.22, 0.26, 0.03],
    ],
    { sides: 9, steps: 24 }
  ),
  limb(
    [
      [0, 0.72, 0.15, 0.05],
      [0, 0.82, 0.27, 0.036],
      [0, 0.8, 0.41, 0.028],
      [0, 0.66, 0.5, 0.025],
      [0, 0.5, 0.49, 0.026],
      [0, 0.4, 0.46, 0.03],
    ],
    { sides: 9, steps: 24 }
  ),
];
const [BEAK, BEAK_TIP] = [
  limb(
    [
      [0, 0, 0.02, 0.02],
      [0, -0.006, 0.055, 0.017],
      [0, -0.026, 0.085, 0.014],
    ],
    { sides: 7, steps: 7 }
  ),
  limb(
    [
      [0, -0.026, 0.085, 0.0142],
      [0, -0.05, 0.1, 0.011],
      [0, -0.074, 0.098, 0.002],
    ],
    { sides: 7, steps: 7 }
  ),
];

type Pose = 'watching' | 'drinking' | 'incognito';

function flamingo(kit: StreetKit, pose: Pose, i: number) {
  const { body, wing, leg } = BIRD;
  const part = (colour: Shade, at: Point, size: Point, tilt?: Point) =>
    kit.shape(BALL, 'solid', colour, at, size, tilt);
  const up = pose !== 'drinking';
  if (kit.seenFrom() > 0) {
    kit.bud('solid', body, [0, 0.7, 0], 0.2, i);
    kit.rod('solid', body, [0, 0.74, 0.13], up ? [0, 1.2, 0.2] : [0, 0.45, 0.47], 0.032);
    kit.bud('solid', body, up ? [0, 1.22, 0.24] : [0, 0.41, 0.46], 0.055, i);
    for (const side of [-1, 1])
      kit.rod('solid', leg, [side * 0.05, LEVEL - WADING - 0.05, 0], [side * 0.05, 0.62, 0], 0.013);
    return;
  }
  part(body, [0, 0.7, 0], [0.125, 0.12, 0.2], [-0.2, 0, 0]);
  part(body, [0, 0.71, 0.12], [0.085, 0.085, 0.1]);
  const plume = (colour: Shade, at: Point, size: Point, tilt: Point) => kit.shape(PEA, 'solid', colour, at, size, tilt);
  for (let k = 0; k < 7; k++)
    plume(
      darker(body, 0.92 + (k % 3) * 0.05),
      [(k - 3) * 0.021, 0.67 - Math.abs(k - 3) * 0.006, -0.2],
      [0.02, 0.012, 0.075],
      [-0.42, (k - 3) * -0.12, 0]
    );
  for (const side of [-1, 1]) {
    part(wing, [side * 0.096, 0.715, -0.01], [0.045, 0.085, 0.16], [-0.12, side * 0.1, 0]);
    for (let k = 0; k < 10; k++) {
      const [row, at] = [Math.floor(k / 5), k % 5];
      plume(
        darker(wing, 0.9 + ((k * 3) % 5) * 0.045),
        [
          side * (0.13 - Math.abs(at - 1.5) * 0.008 - row * 0.014),
          0.765 - at * 0.03 - row * 0.02,
          0.02 - row * 0.12 - at * 0.01,
        ],
        [0.012, 0.019, 0.085],
        [-0.3, side * -0.1, 0]
      );
    }
  }
  kit.shape(NECKS[up ? 0 : 1], 'solid', body, [0, 0, 0], WHOLE);
  const standing = i % 2 ? 1 : -1;
  for (const side of [-1, 1]) {
    if (side === standing || !up) {
      peg(kit, 'solid', leg, [side * 0.042, 0.05, 0.02], [side * 0.045, 0.36, -0.02], 0.0095);
      peg(kit, 'solid', leg, [side * 0.045, 0.36, -0.02], [side * 0.05, 0.62, 0], 0.011);
      part(leg, [side * 0.045, 0.36, -0.02], [0.018, 0.022, 0.018]);
    } else {
      peg(kit, 'solid', leg, [side * 0.05, 0.62, 0], [side * 0.05, 0.5, 0.14], 0.011);
      peg(kit, 'solid', leg, [side * 0.05, 0.5, 0.14], [side * 0.045, 0.56, -0.1], 0.0095);
      part(leg, [side * 0.05, 0.5, 0.14], [0.018, 0.02, 0.018]);
      for (const toe of [-1, 0, 1])
        peg(kit, 'solid', leg, [side * 0.045, 0.56, -0.1], [side * 0.045 + toe * 0.018, 0.5, -0.13], 0.006);
    }
  }
  const [y, z] = up ? [1.232, 0.29] : [0.385, 0.442];
  kit.within(new THREE.Matrix4().makeRotationX(up ? 0.05 : 1.15).setPosition(0, y, z), () => {
    part(body, [0, 0, 0], [0.036, 0.036, 0.047]);
    kit.shape(BEAK, 'solid', 0xffe3da, [0, 0, 0.018], WHOLE);
    kit.shape(BEAK_TIP, 'solid', 0x1d1a1e, [0, 0, 0.018], WHOLE);
    for (const side of [-1, 1]) {
      part(0xf6e08a, [side * 0.031, 0.01, 0.02], [0.0075, 0.009, 0.009]);
      part(0x141214, [side * 0.0365, 0.01, 0.022], [0.004, 0.005, 0.005]);
      if (pose !== 'incognito') continue;
      kit.shape(FINE_RING, 'iron', 0x1c1b1e, [side * 0.024, 0.012, 0.046], [0.022, 0.02, 0.03], [0, side * 0.35, 0]);
      kit.shape(DISC, 'iron', 0x17191c, [side * 0.024, 0.012, 0.046], [0.021, 0.019, 1], [0, side * 0.35, 0]);
    }
    if (pose === 'incognito')
      kit.within(new THREE.Matrix4().makeScale(0.52, 0.6, 0.52), () =>
        feltHat(kit, [0, 0.046, -0.01], 0, 0x6b4a86, 0xfff3e6)
      );
  });
}

function duck(kit: StreetKit, sleuth: boolean) {
  const part = (colour: Shade, at: Point, size: Point, tilt?: Point) =>
    kit.shape(BALL, 'solid', colour, at, size, tilt);
  const yellow = 0xf8d23c;
  part(yellow, [0, 0.045, 0], [0.074, 0.056, 0.095]);
  part(yellow, [0, 0.082, -0.082], [0.03, 0.022, 0.034], [0.7, 0, 0]);
  part(yellow, [0, 0.13, 0.045], [0.05, 0.048, 0.05]);
  part(0xf0802c, [0, 0.122, 0.098], [0.026, 0.009, 0.026]);
  for (const side of [-1, 1]) {
    part(darker(yellow, 0.9), [side * 0.068, 0.06, -0.012], [0.016, 0.03, 0.05], [0.25, 0, 0]);
    part(0x141214, [side * 0.024, 0.142, 0.084], [0.0075, 0.009, 0.005]);
  }
  if (!sleuth) return;
  const tweed = 0xa87c50;
  part(tweed, [0, 0.166, 0.04], [0.049, 0.033, 0.051]);
  for (const way of [-1, 1])
    part(darker(tweed, 0.8), [0, 0.158, 0.04 + way * 0.05], [0.034, 0.006, 0.026], [way * 0.3, 0, 0]);
  for (const side of [-1, 1])
    part(darker(tweed, 0.9), [side * 0.02, 0.2, 0.04], [0.02, 0.009, 0.013], [0, 0, side * 0.4]);
}

const PLINTH: Profile = [
  [0.14, -0.42],
  [0.1, -0.3],
  [0.09, -0.16],
  [0.16, -0.06],
  [0.32, -0.035],
  [0.33, -0.015],
  [0.32, 0],
  [0.001, 0],
];

function giantPump(kit: StreetKit, y: number) {
  const size = 3.9;
  const full: Point = [size, size, size];
  kit.shape(turned('dream plinth', PLINTH, 24), 'solid', STONE, [0, y, 0], WHOLE);
  kit.at(0.06, y, 0.07, Math.PI + 0.7, () => {
    kit.shape(PUMP.upper, 'iron', 0xe8447e, [0, 0, 0], full);
    kit.shape(PUMP.sole, 'iron', 0xfff3e6, [0, 0, 0], full);
    kit.shape(
      DISC,
      'solid',
      0xffd9e2,
      [0, 0.089 * size, -0.026 * size],
      [0.0215 * size, 0.083 * size, 1],
      [-Math.PI / 2 + 0.4, 0, 0]
    );
    kit.shape(
      HOOP,
      'iron',
      0xc72e66,
      [0, 0.0895 * size, -0.026 * size],
      [0.0225 * size, 0.084 * size, 0.03 * size],
      [-Math.PI / 2 + 0.4, 0, 0]
    );
    peg(kit, 'iron', 0xc72e66, [0, 0, -0.1 * size], [0, 0.068 * size, -0.094 * size], 0.0085 * size);
    kit.shape(FLOWER, 'iron', 0xffd98a, [0, 0.05 * size, 0.062 * size], [0.1, 0.1, 0.1], [0.5, 0, 0]);
  });
}

function basin(kit: StreetKit, near: boolean) {
  const sides = near ? 56 : 30;
  kit.shape(turned('dream basin', BASIN, sides), 'solid', STONE, [0, 0, 0], WHOLE);
  const pool = (r: number, y: number) =>
    kit.ground(
      'trim',
      WATER,
      Array.from({ length: sides }, (_, i): Point => {
        const turn = (i / sides) * Math.PI * 2;
        return [Math.sin(turn) * r, y, Math.cos(turn) * r];
      })
    );
  pool(2.45, LEVEL);
  kit.shape(turned('dream column', COLUMN, near ? 32 : 14), 'solid', STONE, [0, 0, 0], WHOLE);
  kit.shape(turned('dream stem', STEM, near ? 28 : 12), 'solid', STONE, [0, 0, 0], WHOLE);
  for (const [i, bowl] of BOWLS.entries()) {
    if (near) kit.shape(bowl.shape, 'solid', i ? 0xfbd3de : 0xf7bccd, [0, 0, 0], WHOLE);
    else
      kit.shape(
        turned(`dream bowl ${i}`, i ? bowlOf(0.75, 2.24, 2.5) : bowlOf(1.39, 1.32, 1.66), 20),
        'solid',
        i ? 0xfbd3de : 0xf7bccd,
        [0, 0, 0],
        WHOLE
      );
    pool(bowl.water, bowl.y);
  }
}

function sprayed(kit: StreetKit, spray: UvRect) {
  for (let i = 0; i < 8; i++)
    kit.at(0, 0, 0, (i * Math.PI) / 4 + 0.2, () => {
      for (const [y, w, h] of [
        [0.5, 1.9, 1.9],
        [1.55, 0.95, 1.2],
      ]) {
        kit.sheet('cutout', FOAM, [0.3, y, 0], [w, 0, 0], [0, h, 0], 0xffffff, spray);
        kit.sheet('cutout', FOAM, [0.3 + w, y, 0], [-w, 0, 0], [0, h, 0], 0xffffff, [
          spray[2],
          spray[1],
          spray[0],
          spray[3],
        ]);
      }
    });
}

function water(kit: StreetKit) {
  const dice = kit.extra;
  const [at, end] = [new THREE.Vector3(), new THREE.Vector3()];
  for (const { count, drops, line, stream } of JETS)
    for (let i = 0; i < count; i++)
      kit.at(0, 0, 0, ((i + 0.5) / count) * Math.PI * 2, () => {
        kit.shape(stream, 'solid', FOAM, [0, 0, 0], WHOLE);
        for (let k = 0; k < drops; k++) {
          const t = 0.42 + ((k + dice()) / drops) * 0.58;
          const apart = (t - 0.4) * 0.034;
          line.getPoint(t, at);
          const size = 0.0065 + dice() * 0.0065;
          kit.shape(
            PEA,
            'solid',
            FOAM,
            [at.x + (dice() - 0.5) * apart * 2, at.y, (dice() - 0.5) * apart * 2],
            [size, size * (1.2 + dice() * 1.6), size]
          );
        }
        line.getPoint(1, end);
        for (const [k, r] of [0.07, 0.13, 0.2].entries())
          kit.shape(FINE_RING, 'solid', k ? 0xd6f1f5 : FOAM, [end.x, end.y + 0.002, 0], [r, r, 0.022], LYING);
        for (let k = 0; k < 9; k++) {
          const [turn, out, drop] = [dice() * Math.PI * 2, 0.02 + dice() * 0.09, 0.005 + dice() * 0.006];
          const spot: Point = [end.x + Math.cos(turn) * out, end.y + 0.01 + dice() * 0.1, Math.sin(turn) * out];
          kit.shape(PEA, 'solid', FOAM, spot, [drop, drop * 1.3, drop]);
        }
      });
}

function tiles(kit: StreetKit) {
  const count = 60;
  const wide = (2 * Math.PI * 2.68) / count;
  for (let i = 0; i < count; i++)
    kit.at(0, 0, 0, (i / count) * Math.PI * 2, () => {
      for (const [row, y] of [0.16, 0.265, 0.37].entries())
        kit.shape(
          bevelled(wide - 0.014, 0.092, 0.014, 0.004),
          'iron',
          TILES[(i + row * 2) % TILES.length],
          [0, y, 2.683],
          WHOLE
        );
    });
}

const COINS = [
  [0.3, 2.6],
  [0.42, 2.66],
  [2.9, 2.58],
  [3.05, 2.63],
  [3.12, 2.57],
  [3.6, 2.62],
  [5.2, 2.6],
] as const;
const BIRDS: readonly (readonly [turn: number, out: number, yaw: number, pose: Pose])[] = [
  [Math.PI - 0.62, 1.86, Math.PI - 0.3, 'incognito'],
  [Math.PI + 0.55, 1.95, Math.PI + 1.1, 'drinking'],
  [0.7, 1.9, 0.9, 'watching'],
  [-0.95, 1.85, -1.6, 'watching'],
];

export function dreamFountain(kit: StreetKit, spray: UvRect) {
  if (!kit.fine) {
    plainFountain(kit, spray);
    return;
  }
  kit.stall((near) => {
    for (const [i, [turn, out, yaw, pose]] of BIRDS.entries())
      near.at(Math.sin(turn) * out, WADING, Math.cos(turn) * out, yaw, () => flamingo(near, pose, i));
  });
  for (const [part, share] of [
    [water, 5],
    [tiles, 1],
  ] as const)
    inParts(kit, share, (near) => near.seenFrom() === 0 && part(near));
  kit.stall((near) => {
    if (near.seenFrom() > 0) return;
    giantPump(near, 2.84);
    for (const [turn, out, yaw, sleuth] of [
      [Math.PI + 0.1, 2.24, 2.4, true],
      [Math.PI - 0.12, 2.05, 3.9, false],
      [2.0, 2.2, 0.6, false],
    ] as const)
      near.at(Math.sin(turn) * out, LEVEL - 0.012, Math.cos(turn) * out, yaw, () => duck(near, sleuth));
    for (const [turn, out] of COINS)
      near.shape(DRUM, 'iron', 0xd9a83c, [Math.sin(turn) * out, 0.56, Math.cos(turn) * out], [0.022, 0.004, 0.022]);
    for (const [turn, out] of COINS)
      near.shape(DISC, 'iron', 0xf0c860, [Math.sin(turn) * out, 0.5642, Math.cos(turn) * out], [0.022, 0.022, 1], FLAT);
  });
  kit.stall((near) => {
    const close = near.seenFrom() === 0;
    basin(near, close);
    if (close) return;
    sprayed(near, spray);
    near.shape(CONE, 'solid', 0xe8447e, [0, 2.6, 0], [0.18, 0.62, 0.38]);
  });
}

function plainFountain(kit: StreetKit, spray: UvRect) {
  const bowl = (y: number, r: number, tall: number) => {
    kit.shape(DRUM, 'solid', STONE, [0, y, 0], [r, tall, r]);
    kit.shape(DRUM, 'solid', tinted(STONE, 1.04), [0, y + tall - 0.08, 0], [r + 0.09, 0.12, r + 0.09]);
    kit.shape(LID, 'trim', tinted(STONE, 1.05), [0, y + tall + 0.04, 0], [r + 0.09, r + 0.09, 1], FLAT);
    kit.shape(LID, 'trim', WATER, [0, y + tall + 0.05, 0], [r - 0.14, r - 0.14, 1], FLAT);
  };
  bowl(0, 2.7, 0.5);
  kit.shape(DRUM, 'solid', STONE, [0, 0.5, 0], [0.42, 0.9, 0.42]);
  kit.shape(CONE, 'solid', STONE, [0, 1.52, 0], [1.42, -0.55, 1.42]);
  bowl(1.42, 1.36, 0.14);
  kit.shape(DRUM, 'solid', STONE, [0, 1.6, 0], [0.22, 0.75, 0.22]);
  kit.shape(CONE, 'solid', STONE, [0, 2.42, 0], [0.74, -0.32, 0.74]);
  bowl(2.36, 0.7, 0.1);
  kit.shape(CONE, 'solid', PINK, [0, 2.42, 0], [0.3, 0.75, 0.3]);
  sprayed(kit, spray);
}
