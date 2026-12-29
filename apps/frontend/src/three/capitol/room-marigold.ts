import * as THREE from 'three';
import type { Interior } from '../interior';
import { METAL, type Paint, SITTING, WOOD } from '../saloon-kit';
import { type Spot, type TubeKit, tubeLight } from '../tube-light';
import { block, type Room } from '../vehicle-kit';
import { every } from '../vehicle-shell';
import { type BoatPrint, boatPrints } from './room-boat-prints';
import { GOLD, guest } from './room-finery';
import { GUESTS, steering } from './room-guests';
import {
  BENCH,
  DOORWAY,
  deckAt,
  GATE,
  HOUSE,
  LANTERN,
  MAST,
  NET,
  PULPIT,
  railAt,
  STOVE,
  WELL,
} from './room-marigold-plan';

const QUARTER = Math.PI / 2;
const SIDES = [1, -1] as const;
const CREAM: Paint = { colour: 0xf0e6cf, gloss: 0.25 };
const GREEN = 0x3f6b4c;
const TIMBER: Paint = { colour: 0x8a5a34, ground: 'timber', gloss: 0.45 };
const IRON = { ground: 'steel', gloss: 0.35 } as const;
const [COPPER, YELLOW] = [0xd98a52, 0xe9b32c];

const SKIPPER: Spot = [0.3, WELL.floor, -1.42];
const HELM = { at: [0, 1.12, 0.43], radius: 0.22, thick: 0.02, tilt: -0.22 } as const;
const LOCKER = { x0: -WELL.half, x1: -0.34, z0: -1.86, z1: -0.94, high: 0.43 };
export const MENDER: Spot = [-0.2, deckAt(1.62), 1.62];
export const TOURIST: Spot = [railAt(0.95) - 0.2, deckAt(0.95), 0.95];
export const HEIRESS: Spot = [-0.32, deckAt(-0.5), BENCH.back + 0.2];
export const POTS = { x: -0.92, z: -3.3 };
export const CATCH: Spot = [0.85, deckAt(1.8), 1.8];

const STEP = 0.3;
const deck = (from: number, to: number, x0: number, x1: number) =>
  every(from, to - 0.01, STEP).map((z) => {
    const end = Math.min(z + STEP, to);
    return block(x0, -0.3, z, x1, deckAt((z + end) / 2), end);
  });

/** `OVER` must be higher than anybody jumps, or they leave over the rail. */
const [LOW, OVER] = [0.5, 3.2];
const rail = (side: 1 | -1, from: number) =>
  every(from, PULPIT, 0.4).map((z) =>
    block(side * Math.min(railAt(z), railAt(z + 0.4)), LOW, z, side * 1.7, OVER, z + 0.41)
  );
const BOW = 2.74;
export const TUB: Spot = [-0.34, deckAt(-3.36), -3.36];

export const MARIGOLD_ROOM: Room = {
  bounds: block(-1.42, 0.2, -3.75, 1.36, 3.9, 3.6),
  solids: [
    ...deck(-3.75, HOUSE.back, -1.6, 1.6),
    ...SIDES.flatMap((side) => deck(HOUSE.back, HOUSE.front, side * WELL.half, side * 1.6)),
    ...deck(HOUSE.front, 3.6, -1.6, 1.6),
    ...rail(-1, GATE.from),
    ...rail(1, GATE.to),
    block(-1.6, LOW, -4, 1.6, OVER, GATE.from + 0.02),
    block(-1.6, LOW, BOW, 1.6, OVER, 4),

    block(-WELL.half, 0.2, WELL.back - 0.1, WELL.half, WELL.floor, WELL.front),
    block(DOORWAY.from - 0.03, 0.2, WELL.back - 0.1, DOORWAY.to + 0.05, WELL.step, WELL.tread),
    ...SIDES.map((side) => block(side * WELL.half, WELL.floor, HOUSE.back, side * 0.8, OVER, HOUSE.front)),
    block(-0.8, WELL.floor, WELL.front, 0.8, OVER, HOUSE.front + 0.04),
    block(-0.8, WELL.floor, HOUSE.back - 0.04, DOORWAY.from, OVER, WELL.back),
    block(DOORWAY.to, WELL.floor, HOUSE.back - 0.04, 0.8, OVER, WELL.back),
    block(-0.8, HOUSE.head - 0.07, HOUSE.back - 0.1, 0.8, HOUSE.head + 0.2, HOUSE.front + 0.1),
    block(LANTERN[0] - 0.08, LANTERN[1] - 0.12, LANTERN[2] - 0.08, LANTERN[0] + 0.08, HOUSE.head, HOUSE.back),
    block(-WELL.half, WELL.floor, WELL.back, STOVE.x + 0.2, 1.6, STOVE.z + 0.2),
    block(SKIPPER[0] - 0.24, WELL.floor, SKIPPER[2] - 0.17, WELL.half, 2.3, WELL.front),
    block(-WELL.half, WELL.floor, -0.99, WELL.half, 1.7, WELL.front),

    block(BENCH.from - 0.1, LOW, HOUSE.front, BENCH.to + 0.1, 1.9, BENCH.back + 0.1),
    block(-1.6, LOW, NET.from - 0.17, MAST.x + 0.2, OVER, 3.6),
  ],
  seats: [
    block(LOCKER.x0, WELL.floor, LOCKER.z0, LOCKER.x1 + 0.04, WELL.floor + SITTING, LOCKER.z1),
    block(0.02, deckAt(-0.5) - 0.02, BENCH.back + 0.1, BENCH.to, deckAt(-0.5) + SITTING, BENCH.back + 0.56),
  ],
  gates: [block(railAt(-3.1), LOW, GATE.from, 1.7, OVER, GATE.to)],
  gait: 'water',
};

const around = ([x, y, z]: Spot, wide: number, long: number, high: number) =>
  block(x - wide, y - 0.02, z - long, x + wide, y + high, z + long);

export const MARIGOLD_CREW = [
  around(MENDER, 0.24, 0.26, 1.6),
  around(TOURIST, 0.22, 0.24, 1.9),
  around(TUB, 0.17, 0.17, 0.8),
  block(BENCH.from, LOW, BENCH.back, 0.0, 2.2, BENCH.back + 0.62),
  block(-1.6, LOW, -3.7, POTS.x + 0.3, 2.2, POTS.z + 0.35),
  block(CATCH[0] - 0.31, LOW, CATCH[2] - 0.31, 1.6, 2.2, CATCH[2] + 0.31),
];

function cabin(kit: TubeKit, fine: boolean) {
  const { half, back, front, floor, step, tread } = WELL;
  const { sill, head } = HOUSE;
  const { from, to } = DOORWAY;
  kit.box([half * 2, 0.04, front - back], 0x9a6c40, [0, floor - 0.02, (front + back) / 2], {
    ground: 'slats',
    gloss: 0.3,
  });
  for (const side of SIDES) {
    kit.wall(side * half, [floor, sill], [back, front], CREAM.colour, CREAM);
    kit.box([0.12, 0.035, front - back], TIMBER.colour, [side * (half - 0.02), sill + 0.01, (front + back) / 2], WOOD);
    kit.box([0.02, 0.09, front - back], TIMBER.colour, [side * (half - 0.01), floor + 0.045, (front + back) / 2], WOOD);
  }
  const groove = 0xa3957a;
  const joints = (from: number, to: number) => every(from + 0.1, to - 0.05, 0.1).filter((at) => at < to - 0.02);
  for (const side of SIDES)
    for (const z of joints(back, front))
      kit.wall(side * (half - 0.002), [floor, sill], [z - 0.0035, z + 0.0035], groove, { gloss: 0 });
  const flat = (x0: number, x1: number, [y0, y1]: readonly [number, number], z: number, turn: number) => {
    const sheet = (from: number, to: number, colour: number, lift: number) =>
      kit.shape(
        new THREE.PlaneGeometry(to - from, y1 - y0).rotateY(turn),
        colour,
        [(from + to) / 2, (y0 + y1) / 2, z + Math.cos(turn) * lift],
        CREAM
      );
    sheet(x0, x1, CREAM.colour, 0);
    for (const x of joints(x0, x1)) sheet(x - 0.0035, x + 0.0035, groove, 0.002);
  };
  flat(-half, half, [floor, sill], front, Math.PI);
  flat(-half, from, [floor, sill], back, 0);
  flat(to, half, [floor, head], back, 0);
  flat(from, to, [floor, 0.9], back, 0);
  kit.box([from + half, 0.035, 0.12], TIMBER.colour, [(from - half) / 2, sill + 0.01, back + 0.02], WOOD);
  kit.box([to - from, 0.05, 0.14], TIMBER.colour, [(from + to) / 2, deckAt(back) - 0.02, back - 0.02], WOOD);
  kit.box([to - from + 0.06, 0.035, tread - back], TIMBER.colour, [(from + to) / 2, step - 0.018, (tread + back) / 2], {
    ground: 'tread',
    gloss: 0.3,
  });
  for (const x of [from - 0.03, to + 0.03])
    kit.box([0.03, step - floor, tread - back], TIMBER.colour, [x, (step + floor) / 2, (tread + back) / 2], WOOD);

  const roof = head - 0.012;
  kit.shape(
    new THREE.PlaneGeometry(half * 2 + 0.12, front - back + 0.12).rotateX(QUARTER),
    CREAM.colour,
    [0, roof, (front + back) / 2],
    CREAM
  );
  for (const z of [-2.0, -1.55, -1.1])
    kit.box([half * 2 + 0.1, 0.05, 0.05], GREEN, [0, roof - 0.025, z], { gloss: 0.3 });
  kit.box([0.52, 0.01, 0.62], 0xa8884f, [-0.05, floor + 0.006, -1.72], { ground: 'cloth', gloss: 0.05 });

  leaf(kit, fine);
}

function leaf(kit: TubeKit, fine: boolean) {
  const [x, y0, z0, wide, tall] = [WELL.half - 0.035, 0.94, WELL.back + 0.02, 0.58, 0.76];
  const middle = z0 + wide / 2;
  kit.box([0.035, tall, wide], GREEN, [x, y0 + tall / 2, middle], { gloss: 0.35 });
  kit.box([0.06, 0.03, wide + 0.02], TIMBER.colour, [x, y0 + tall + 0.012, middle], WOOD);
  for (const y of [0.08, tall - 0.06])
    kit.box([0.014, 0.07, wide], 0x355b41, [x - 0.022, y0 + y, middle], { gloss: 0.35 });
  kit.box([0.02, 0.028, 0.16], GOLD, [x - 0.032, y0 + tall - 0.06, z0 + wide - 0.1], METAL);

  const [cx, cz] = [WELL.half - 0.075, -1.62];
  const oilskin = { ground: 'cloth', gloss: 0.6 } as const;
  const skirt = new THREE.CylinderGeometry(0.09, 0.17, 0.62, fine ? 10 : 6, 1, true).scale(0.42, 1, 1);
  kit.shape(skirt, YELLOW, [cx, 1.28, cz], oilskin);
  kit.shape(
    new THREE.SphereGeometry(0.1, fine ? 10 : 6, fine ? 7 : 4).scale(0.6, 0.9, 1),
    0xd9a01f,
    [cx, 1.62, cz],
    oilskin
  );
  for (const side of SIDES)
    kit.pipe(
      [
        [cx, 1.54, cz + side * 0.08],
        [cx, 1.36, cz + side * 0.17],
        [cx, 1.08, cz + side * 0.18],
      ],
      0.042,
      YELLOW,
      oilskin,
      fine ? 7 : 4,
      fine ? 5 : 2
    );
  kit.box([0.02, 0.03, 0.05], GOLD, [WELL.half - 0.01, 1.73, cz], METAL);
}

function helm(kit: TubeKit, fine: boolean) {
  const { radius, thick, tilt } = HELM;
  const [x, y, z] = HELM.at.map((away, k) => SKIPPER[k] + away);
  const turned = (geometry: THREE.BufferGeometry, colour: number, look: Omit<Paint, 'colour'>) =>
    kit.shape(geometry.rotateX(tilt), colour, [x, y, z], look);
  turned(new THREE.TorusGeometry(radius, thick, fine ? 7 : 4, fine ? 26 : 12), TIMBER.colour, WOOD);
  turned(new THREE.TorusGeometry(0.075, 0.016, fine ? 6 : 3, fine ? 16 : 8), GOLD, METAL);
  for (let i = 0; i < 8; i++) {
    const spoke = new THREE.CylinderGeometry(0.011, 0.014, 0.24, fine ? 6 : 4).translate(0, 0.185, 0);
    const grip = new THREE.CylinderGeometry(0.016, 0.012, 0.05, fine ? 6 : 4).translate(0, 0.27, 0);
    for (const part of [spoke, ...(fine ? [grip] : [])]) turned(part.rotateZ((i * Math.PI) / 4), TIMBER.colour, WOOD);
  }
  turned(new THREE.CylinderGeometry(0.045, 0.045, 0.05, fine ? 12 : 6).rotateX(QUARTER), GOLD, METAL);
  kit.pipe(
    [
      [x, y, z + 0.02],
      [x, y - 0.02, z + 0.12],
    ],
    0.03,
    GOLD,
    METAL,
    fine ? 8 : 4
  );
  kit.box([0.26, y - WELL.floor + 0.08, 0.05], TIMBER.colour, [x, (y + WELL.floor) / 2, WELL.front - 0.04], WOOD);

  guest(
    kit,
    GUESTS.skipper,
    { ...steering(HELM), nod: 0.02 },
    { at: SKIPPER, grain: fine ? 'near' : 'far', dress: 'fine' }
  );

  const stand: Spot = [-0.03, WELL.floor, -0.96];
  kit.shape(
    new THREE.CylinderGeometry(0.035, 0.07, 1.06, fine ? 10 : 6),
    GOLD,
    [stand[0], stand[1] + 0.53, stand[2]],
    METAL
  );
  kit.shape(
    new THREE.CylinderGeometry(0.14, 0.14, 0.07, fine ? 20 : 10).rotateX(QUARTER - 0.3),
    GOLD,
    [stand[0], stand[1] + 1.14, stand[2] + 0.02],
    METAL
  );
  kit.pipe(
    [
      [stand[0], stand[1] + 1.14, stand[2] - 0.05],
      [stand[0] + 0.08, stand[1] + 1.26, stand[2] - 0.09],
    ],
    0.009,
    0xb3322a,
    { gloss: 0.8 },
    5
  );
}

function ledge(kit: TubeKit, fine: boolean) {
  const [y, z] = [HOUSE.sill, WELL.front - 0.05];
  kit.box([WELL.half * 2, 0.04, 0.17], TIMBER.colour, [0, y, z], WOOD);
  const top = y + 0.02;
  kit.box([0.3, 0.17, 0.1], TIMBER.colour, [-0.47, top + 0.085, z + 0.01], WOOD);
  kit.shape(new THREE.CylinderGeometry(0.05, 0.075, 0.05, fine ? 14 : 8), GOLD, [-0.13, top + 0.025, z], METAL);
  kit.shape(
    new THREE.SphereGeometry(0.052, fine ? 14 : 8, 6, 0, Math.PI * 2, 0, QUARTER),
    0xbfe0dc,
    [-0.13, top + 0.05, z],
    { gloss: 1 }
  );
  kit.shape(new THREE.ConeGeometry(0.008, 0.06, 4).rotateX(QUARTER), 0xc7322a, [-0.13, top + 0.058, z], { gloss: 0.5 });
  const mug: Spot = [0.08, top, z - 0.01];
  kit.shape(
    new THREE.CylinderGeometry(0.034, 0.03, 0.075, fine ? 12 : 6, 1, true),
    0xf4f1e8,
    [mug[0], top + 0.038, mug[2]],
    {
      gloss: 0.8,
    }
  );
  kit.shape(new THREE.CircleGeometry(0.032, fine ? 12 : 6).rotateX(-QUARTER), 0x4a2a14, [mug[0], top + 0.062, mug[2]], {
    gloss: 0.9,
  });
  kit.shape(new THREE.TorusGeometry(0.022, 0.006, 4, fine ? 10 : 6), 0x24508f, [mug[0] + 0.042, top + 0.04, mug[2]], {
    gloss: 0.8,
  });
  marigolds(kit, [0.58, top, z], fine);
}

function marigolds(kit: TubeKit, [x, y, z]: Spot, fine: boolean) {
  kit.shape(new THREE.CylinderGeometry(0.05, 0.04, 0.09, fine ? 10 : 6, 1, true), COPPER, [x, y + 0.045, z], METAL);
  kit.shape(new THREE.IcosahedronGeometry(0.065, 0), GREEN, [x, y + 0.115, z], { ground: 'cloth', gloss: 0.1 });
  const heads = fine ? 7 : 3;
  for (let i = 0; i < heads; i++) {
    const [lean, spin] = [Math.acos(1 - (1.1 * (i + 0.5)) / heads), i * 2.4];
    const at: Spot = [
      x + Math.sin(lean) * Math.cos(spin) * 0.07,
      y + 0.12 + Math.cos(lean) * 0.075,
      z + Math.sin(lean) * Math.sin(spin) * 0.05,
    ];
    kit.shape(new THREE.IcosahedronGeometry(0.027, 0), i % 3 ? 0xf08a1c : 0xf6c02c, at, {
      ground: 'cloth',
      gloss: 0.1,
    });
  }
}

function galley(kit: TubeKit, fine: boolean) {
  const { x, z } = STOVE;
  const floor = WELL.floor;
  const sides = fine ? 14 : 8;
  const iron = 0x33383a;
  for (const turn of [0.6, 2.7, 4.8])
    kit.box([0.03, 0.12, 0.03], iron, [x + Math.cos(turn) * 0.13, floor + 0.06, z + Math.sin(turn) * 0.13], IRON);
  kit.shape(new THREE.CylinderGeometry(0.17, 0.155, 0.42, sides), iron, [x, floor + 0.32, z], IRON);
  for (const y of [0.14, 0.54])
    kit.shape(new THREE.CylinderGeometry(0.185, 0.185, 0.03, sides), iron, [x, floor + y, z], IRON);
  kit.glow(new THREE.PlaneGeometry(0.13, 0.09), 0xff7a26, 1.5, [x, floor + 0.31, z + 0.171]);
  for (const dx of [-0.045, 0, 0.045]) kit.box([0.012, 0.11, 0.014], iron, [x + dx, floor + 0.31, z + 0.176], IRON);
  kit.shape(
    new THREE.CylinderGeometry(0.055, 0.055, HOUSE.head - floor - 0.55, fine ? 10 : 6, 1, true),
    iron,
    [x - 0.07, (HOUSE.head + floor + 0.55) / 2, z - 0.05],
    IRON
  );

  const [kx, ky, kz]: Spot = [x + 0.07, floor + 0.555, z + 0.06];
  kit.shape(new THREE.SphereGeometry(0.085, sides, 7).scale(1, 0.78, 1), COPPER, [kx, ky + 0.065, kz], METAL);
  kit.pipe(
    [
      [kx + 0.06, ky + 0.06, kz],
      [kx + 0.12, ky + 0.09, kz],
      [kx + 0.14, ky + 0.13, kz],
    ],
    0.014,
    COPPER,
    METAL,
    fine ? 6 : 3
  );
  kit.shape(new THREE.TorusGeometry(0.06, 0.007, 4, fine ? 12 : 6, Math.PI), 0x2a1a10, [kx, ky + 0.12, kz], WOOD);
  if (!fine) return;

  const line: Spot[] = [
    [-WELL.half + 0.04, 2.24, WELL.back + 0.06],
    [-0.34, 2.19, WELL.back + 0.07],
    [0.02, 2.24, WELL.back + 0.06],
  ];
  kit.pipe(line, 0.005, 0xc6a871, {}, 4, 4);
  for (const [i, [at, colour]] of [
    [-0.3, 0xc7432f],
    [-0.18, 0x24508f],
  ].entries()) {
    kit.pipe(
      [
        [at, 2.19, WELL.back + 0.07],
        [at, 2.05, WELL.back + 0.07 + i * 0.01],
        [at + 0.05, 2.0, WELL.back + 0.09],
      ],
      0.027,
      colour,
      { ground: 'cloth', gloss: 0.05 },
      6,
      4
    );
  }
  kit.shape(new THREE.SphereGeometry(1, 8, 6).scale(0.03, 0.1, 0.016), 0xb9c6c8, [-0.06, 2.1, WELL.back + 0.07], METAL);
  kit.shape(new THREE.ConeGeometry(0.03, 0.05, 4).scale(1, 1, 0.4), 0x8fa5aa, [-0.06, 2.0, WELL.back + 0.07], METAL);
}

function locker(kit: TubeKit, fine: boolean) {
  const { x0, x1, z0, z1, high } = LOCKER;
  const [middle, long, floor] = [(z0 + z1) / 2, z1 - z0, WELL.floor];
  const [x, wide] = [(x0 + x1) / 2, x1 - x0];
  kit.box([wide, high - 0.08, long], TIMBER.colour, [x, floor + (high - 0.08) / 2, middle], WOOD);
  for (const z of [z0 + long / 4, z1 - long / 4]) {
    kit.box([0.012, high - 0.18, long / 2 - 0.08], 0x744823, [x1 + 0.005, floor + (high - 0.08) / 2, z], WOOD);
    kit.shape(
      new THREE.TorusGeometry(0.022, 0.005, 4, fine ? 12 : 6).rotateY(QUARTER),
      GOLD,
      [x1 + 0.016, floor + 0.2, z],
      METAL
    );
    kit.block(
      [wide - 0.02, 0.09, long / 2 - 0.015],
      0x9c2f2a,
      [x, floor + high - 0.04, z],
      { ground: 'tartan', gloss: 0.05 },
      undefined,
      0.03
    );
  }
  if (fine) cat(kit, [x - 0.02, floor + high + 0.005, z1 - 0.2]);

  kit.pipe(
    [
      [-WELL.half + 0.01, 2.12, -1.04],
      [-WELL.half + 0.1, 2.2, -1.04],
      [-WELL.half + 0.15, 2.14, -1.04],
    ],
    0.009,
    GOLD,
    METAL,
    5
  );
  const lamp: Spot = [-WELL.half + 0.15, 2.05, -1.04];
  kit.glow(new THREE.CylinderGeometry(0.036, 0.042, 0.1, fine ? 10 : 6), 0xffcf8a, 1.6, lamp);
  for (const [y, r] of [
    [0.062, 0.05],
    [-0.06, 0.054],
  ])
    kit.shape(
      new THREE.CylinderGeometry(r * 0.6, r, 0.03, fine ? 10 : 6),
      GOLD,
      [lamp[0], lamp[1] + y, lamp[2]],
      METAL
    );
}

function cat(kit: TubeKit, [x, y, z]: Spot) {
  const fur = { ground: 'cloth', gloss: 0.12 } as const;
  const [ginger, pale] = [0xd07a2c, 0xf3e6d2];
  kit.shape(new THREE.SphereGeometry(1, 12, 8).scale(0.12, 0.075, 0.15), ginger, [x, y + 0.06, z], fur);
  kit.shape(new THREE.SphereGeometry(0.056, 10, 7), ginger, [x + 0.09, y + 0.075, z - 0.07], fur);
  kit.shape(new THREE.SphereGeometry(0.026, 7, 5), pale, [x + 0.135, y + 0.06, z - 0.085], fur);
  for (const side of SIDES)
    kit.shape(new THREE.ConeGeometry(0.02, 0.045, 4), ginger, [x + 0.085, y + 0.135, z - 0.07 + side * 0.032], fur);
  kit.pipe(
    [
      [x - 0.02, y + 0.03, z + 0.14],
      [x + 0.1, y + 0.03, z + 0.11],
      [x + 0.13, y + 0.03, z],
    ],
    0.021,
    0xb8621c,
    fur,
    6,
    5
  );
}

const hang = (name: BoatPrint, [x, y, z]: Spot, turn: number, lean = 0) =>
  boatPrints.printSheet(name).rotateX(lean).rotateY(turn).translate(x, y, z);

const papers = () => [
  hang('chart', [-WELL.half + 0.008, 1.36, -1.42], QUARTER),
  hang('employee', [WELL.half - 0.062, 1.325, -2.03], -QUARTER),
  boatPrints
    .printed(new THREE.CircleGeometry(0.135, 22), 'orders')
    .rotateX(0.3)
    .rotateY(Math.PI)
    .translate(-0.03, WELL.floor + 1.152, -0.98),
  hang('wireless', [-0.47, HOUSE.sill + 0.105, WELL.front - 0.092], Math.PI),
];

export const wheelhouseInterior: Interior = {
  key: 'marigold-wheelhouse',
  reach: 11,
  print: { picture: boatPrints.picture, gloss: 0.35 },
  parts: [
    {
      light: () =>
        tubeLight(
          [
            { at: [0, 2.3], gap: 0, first: 0, span: [-2.2, -1.0], colour: 0xffe0b0, power: 0.5, reach: 0.9 },
            {
              at: [-0.52, 2.05],
              gap: 0.001,
              first: -1.04,
              span: [-1.041, -1.04],
              colour: 0xffbe6e,
              power: 0.36,
              reach: 0.7,
            },
            {
              at: [-0.44, 0.82],
              gap: 0.001,
              first: -1.9,
              span: [-1.901, -1.9],
              colour: 0xff7a26,
              power: 0.22,
              reach: 0.5,
            },
          ],
          0x5d5344,
          [0, 100, 1]
        ),
      daylight: 0xa39a88,
      build: (kit, fine) => {
        cabin(kit, fine);
        helm(kit, fine);
        ledge(kit, fine);
        galley(kit, fine);
        locker(kit, fine);
      },
      prints: papers,
    },
  ],
};
