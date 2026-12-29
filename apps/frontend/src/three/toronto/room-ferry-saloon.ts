import * as THREE from 'three';
import type { Interior } from '../interior';
import { rider } from '../room-people';
import { ceilingLamp, METAL, pierced, WOOD } from '../saloon-kit';
import type { StillLook } from '../still-figure';
import { type Spot, type TubeKit, type TubeLight, tubeLight } from '../tube-light';
import { every } from '../vehicle-shell';
import { bring, figure, LOCALS, upright } from './room-company';
import { BENCH, BENCHES, GOOSE, KIOSK, RACKS, RIDERS } from './room-ferry';
import { type FerryPrint, ferryPrints } from './room-ferry-prints';
import { sternGoose } from './vehicle-critters';
import {
  CRATES,
  CUPOLA,
  DECK,
  END_WALLS,
  HOUSE,
  LIGHT,
  LINTEL,
  panesOn,
  type Span,
  STAIR,
  UPPER,
} from './vehicle-ferry-plan';

const CREAM = 0xf0e6cc;
const GREEN = 0x2c6b52;
const VARNISH = 0xa9713d;
const DEEP = 0x7c4f2a;
const PLANK = 0x8f7150;
const BRASS = 0xc79a4b;
const ORANGE = 0xe0622a;
const IRON = 0x2a3a34;

const SIDES = [-1, 1] as const;
const { lining: WALL, end: END } = HOUSE;
const INNER = END - 0.06;
const TOP = UPPER.under - 0.012;
const middle = ([from, to]: Span) => (from + to) / 2;
const long = ([from, to]: Span) => to - from;

const [LAMPS, LAMP_GAP] = [every(-1.85, 1.9, 1.22), 1.22];
const lampsOn = (side: number) => (side < 0 ? LAMPS.slice(1) : LAMPS);
const LAMP_X = 0.5;
const DIM = 0x6d5d47;

const saloonLight = (): TubeLight => {
  const along = SIDES.map((side) => {
    const lamps = lampsOn(side);
    const span = [lamps[0] - 0.01, lamps[lamps.length - 1] + 0.01] as const;
    return {
      at: [side * LAMP_X, TOP - 0.05] as const,
      gap: LAMP_GAP,
      first: lamps[0],
      span,
      colour: 0xffdca4,
      power: 0.82,
      reach: 1.3,
    };
  });
  const wheelhouse = {
    at: [0, CUPOLA.head - 0.03] as const,
    gap: 0,
    first: 0,
    span: [CUPOLA.z - 0.2, CUPOLA.z + 0.2] as const,
    colour: 0xffdca4,
    power: 0.75,
    reach: 0.7,
  };
  return tubeLight([...along, wheelhouse], DIM, [0, 100, 1]);
};

function sheet(
  kit: TubeKit,
  colour: number,
  corners: readonly [Spot, Spot, Spot, Spot],
  look: { ground?: 'slats' | 'timber'; gloss: number }
) {
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(corners.flat(), 3));
  made.setIndex([0, 1, 2, 0, 2, 3]);
  made.computeVertexNormals();
  kit.shape(made, colour, [0, 0, 0], look);
}

const level = (x: Span, z: Span, y: number): [Spot, Spot, Spot, Spot] => [
  [x[0], y, z[0]],
  [x[0], y, z[1]],
  [x[1], y, z[1]],
  [x[1], y, z[0]],
];
const across = (x: Span, y: Span, z: number): [Spot, Spot, Spot, Spot] => [
  [x[0], y[0], z],
  [x[1], y[0], z],
  [x[1], y[1], z],
  [x[0], y[1], z],
];

const PAINT = { gloss: 0.4 } as const;
const DADO = 1.12;

function walls(kit: TubeKit, fine: boolean) {
  const [low, high] = LIGHT;
  const wood = { colour: VARNISH, ...WOOD };
  for (const side of SIDES) {
    const span: Span = [side < 0 ? STAIR.top + 0.03 : -INNER, INNER];
    const boards = fine ? 4 : 1;
    const tall = (DADO - DECK) / boards;
    for (let i = 0; i < boards; i++)
      kit.wall(side * WALL, [DECK + i * tall, DECK + (i + 1) * tall], span, i % 2 ? 0x286149 : GREEN, PAINT);
    kit.wall(side * WALL, [DADO, low], span, CREAM, PAINT);
    kit.wall(side * WALL, [high, TOP], span, CREAM, PAINT);
    pierced(kit, side, span, () => WALL, {
      panes: panesOn(side),
      light: LIGHT,
      deep: HOUSE.half - WALL,
      pillar: { colour: CREAM, ...PAINT },
      frame: wood,
    });
    kit.box([0.03, 0.035, long(span)], VARNISH, [side * (WALL - 0.012), DADO, middle(span)], WOOD);
    kit.box([0.022, 0.07, long(span)], DEEP, [side * (WALL - 0.01), DECK + 0.035, middle(span)], WOOD);
  }

  for (const { end, door, panes, from } of END_WALLS) {
    const z = end * INNER;
    const holes = [door, ...panes].sort((a, b) => a[0] - b[0]);
    let at = Math.max(from, -WALL);
    const solid = (span: Span, [y0, y1]: Span) => {
      if (y0 < DADO) sheet(kit, GREEN, across(span, [y0, Math.min(DADO, y1)], z), PAINT);
      if (y1 > DADO) sheet(kit, CREAM, across(span, [Math.max(DADO, y0), y1], z), PAINT);
    };
    for (const hole of holes) {
      solid([at, hole[0]], [DECK, TOP]);
      const isDoor = hole === door;
      if (!isDoor) {
        solid(hole, [DECK, low]);
        solid(hole, [high, TOP]);
      }
      const [foot, head] = isDoor ? [DECK, TOP] : LIGHT;
      const deep = END - INNER + 0.02;
      for (const x of hole)
        kit.box([0.045, head - foot, deep + 0.03], VARNISH, [x, (foot + head) / 2, end * (END - deep / 2)], WOOD);
      if (!isDoor)
        for (const y of LIGHT)
          kit.box([long(hole) + 0.04, 0.03, deep + 0.03], VARNISH, [middle(hole), y, end * (END - deep / 2)], WOOD);
      if (isDoor)
        kit.box(
          [long(hole), TOP - LINTEL, deep - 0.03],
          CREAM,
          [middle(hole), (TOP + LINTEL) / 2, end * (END - 0.03 - (deep - 0.03) / 2)],
          PAINT
        );
      at = hole[1];
    }
    solid([at, WALL], [DECK, TOP]);
  }

  const [inner, front] = [STAIR.x[1] + 0.045, STAIR.top + 0.045];
  for (const [y0, y1, colour] of [
    [DECK, DADO, GREEN],
    [DADO, TOP, CREAM],
  ] as const) {
    kit.wall(inner, [y0, y1], [-INNER, front], colour, PAINT);
    sheet(kit, colour, across([-WALL, inner], [y0, y1], front), PAINT);
  }
  kit.box([0.03, TOP - DECK, 0.03], VARNISH, [inner, (TOP + DECK) / 2, front], WOOD);
}

function planks(kit: TubeKit, fine: boolean) {
  sheet(kit, PLANK, level([-WALL, WALL], [-END - 0.02, END + 0.02], DECK + 0.004), { ground: 'slats', gloss: 0.32 });
  const [half, z0, z1] = [CRATES.half, CRATES.from, CRATES.to];
  const wide = (2 * WALL) / (fine ? 16 : 4);
  for (let i = 0; i * wide < 2 * WALL - 0.01; i++) {
    const x: Span = [-WALL + i * wide, -WALL + (i + 1) * wide - (fine ? 0.004 : 0)];
    const holed = x[1] > -half + 0.01 && x[0] < half - 0.01;
    const aft = x[0] < STAIR.x[1] ? STAIR.top + 0.04 : -INNER;
    const colour = i % 2 ? CREAM : 0xe9dec2;
    for (const z of holed
      ? ([
          [aft, z0],
          [z1, INNER],
        ] as const)
      : ([[aft, INNER]] as const))
      sheet(kit, colour, level(x, z, TOP), PAINT);
  }
  for (const z of every(-1.98, 1.6, 1.22)) kit.box([WALL * 2, 0.045, 0.075], VARNISH, [0, TOP - 0.018, z + 0.74], WOOD);
  for (const side of SIDES) {
    kit.box([0.035, 0.11, z1 - z0 + 0.07], VARNISH, [side * (half + 0.017), TOP + 0.02, (z0 + z1) / 2], WOOD);
    kit.box([half * 2, 0.11, 0.035], VARNISH, [0, TOP + 0.02, side < 0 ? z0 - 0.017 : z1 + 0.017], WOOD);
  }
  for (const side of SIDES)
    for (const z of lampsOn(side)) ceilingLamp(kit, [side * LAMP_X, TOP - 0.01, z], 0.085, BRASS, 0xffe6bd, 0.98);
  if (fine) kit.box([0.34, 0.012, long(STAIR.x)], IRON, [0.02, DECK + 0.01, -2.3], { ground: 'tread', gloss: 0.3 });
}

function benches(kit: TubeKit, fine: boolean) {
  const { front, back, high } = BENCH;
  for (const { side, z } of BENCHES) {
    const [at, deep] = [middle(z), long(z)];
    const slats = fine ? 5 : 1;
    const wide = (back - front) / slats;
    for (let i = 0; i < slats; i++)
      kit.box(
        [wide - (fine ? 0.012 : 0), 0.026, deep],
        i % 2 ? VARNISH : 0x9d6836,
        [side * (front + (i + 0.5) * wide), DECK + high - 0.013 - i * 0.004, at],
        WOOD
      );
    for (const y of fine ? [0.57, 0.69, 0.81] : [0.69])
      kit.box(
        [0.022, fine ? 0.095 : 0.33, deep],
        VARNISH,
        [side * (back - 0.005 + (y - 0.57) * 0.1), DECK + y, at],
        WOOD,
        [0, 0, side * -0.1]
      );
    const irons = every(z[0] + 0.12, z[1] - 0.1, (deep - 0.24) / Math.round(deep / 0.95));
    for (const end of irons) {
      kit.box([0.03, high - 0.03, 0.03], IRON, [side * (front + 0.05), DECK + high / 2 - 0.015, end], PAINT);
      kit.box([back - front, 0.03, 0.03], IRON, [side * middle([front, back]), DECK + high - 0.045, end], PAINT);
      if (!fine) continue;
      kit.pipe(
        [
          [side * (front + 0.02), DECK + high, end],
          [side * (front + 0.03), DECK + high + 0.19, end],
          [side * (front + 0.12), DECK + high + 0.23, end],
          [side * (back - 0.02), DECK + high + 0.2, end],
        ],
        0.013,
        IRON,
        PAINT,
        5,
        2
      );
    }
  }
}

function racks(kit: TubeKit, fine: boolean) {
  for (const { side, span, y } of RACKS) {
    for (const x of [0.8, 0.94])
      kit.pipe(
        [
          [side * x, y, span[0]],
          [side * x, y, span[1]],
        ],
        0.011,
        BRASS,
        METAL
      );
    for (const at of every(span[0] + 0.05, span[1], fine ? 0.86 : 1.7))
      kit.box([0.3, 0.02, 0.02], BRASS, [side * (WALL - 0.14), y - 0.008, at], METAL);
    const apart = fine ? 0.43 : 0.86;
    for (const [i, at] of every(span[0] + 0.24, span[1] - 0.18, apart).entries()) {
      if (i % 5 === 3) continue;
      const lean = ((i * 5) % 4) * 0.05 - 0.07;
      kit.block(
        [0.24, 0.1, 0.33],
        i % 3 ? ORANGE : 0xd4551f,
        [side * 0.89, y + 0.062, at],
        { ground: 'cloth', gloss: 0.05 },
        [0, lean, side * 0.05],
        0.035
      );
      if (fine)
        kit.box(
          [0.246, 0.104, 0.028],
          0xf2ead6,
          [side * 0.89, y + 0.063, at + 0.05],
          { ground: 'cloth', gloss: 0.05 },
          [0, lean, side * 0.05]
        );
    }
  }
}

const CAPTAIN: StillLook = {
  skin: 0xd9a27e,
  hair: 0xe8e4da,
  hairstyle: 'crop',
  cut: 'coat',
  coat: 0x35527e,
  legs: 0x46587a,
  shoes: 0x6b4229,
  shirt: 0xefe8d8,
  hat: { kind: 'cap', colour: 0xf2ecdc },
  beard: true,
  scarf: 0xb3202a,
};

function bridge(kit: TubeKit, fine: boolean) {
  const { half, from, to, top } = CRATES;
  const each = (top - DECK) / 3;
  const z = (from + to) / 2;
  [0xb3352c, 0x2f6f8f, 0xd9a526].forEach((colour, i) => {
    const y = DECK + (i + 0.5) * each;
    const turn = [0.03, -0.045, 0.02][i];
    const [wide, deep] = [half * 2 - 0.03, to - from - 0.03];
    kit.block([wide, each - 0.012, deep], colour, [0, y, z], { gloss: 0.35 }, [0, turn, 0], 0.02);
    if (!fine) return;
    const dark = new THREE.Color(colour).multiplyScalar(0.42).getHex();
    for (const x of [-0.24, -0.12, 0, 0.12, 0.24])
      for (const up of [-0.085, 0.085]) {
        if (x === 0 && up > 0) continue;
        kit.box([0.085, 0.13, 0.008], dark, [x, y + up - 0.01, from + 0.012 - x * turn], { gloss: 0.2 }, [0, turn, 0]);
        kit.box([0.008, 0.13, 0.085], dark, [-half + 0.012, y + up - 0.01, z + x], { gloss: 0.2 }, [0, turn, 0]);
      }
    kit.box([0.13, 0.04, 0.012], 0x15110f, [0, y + 0.1, from + 0.012], { gloss: 0.2 }, [0, turn, 0]);
  });
  const steering = upright({
    hands: [
      [0.13, 1.14, 0.27],
      [-0.13, 1.14, 0.27],
    ],
    nod: 0.04,
    glance: 0.35,
  });
  for (const part of figure(CAPTAIN, steering, [0, top, z - 0.04], 0, fine ? 'near' : 'far'))
    kit.painted(part, { ground: 'cloth', gloss: 0.05 });

  const hub: Spot = [0, UPPER.y + 0.3, to + 0.0];
  kit.shape(new THREE.TorusGeometry(0.16, 0.017, fine ? 6 : 3, fine ? 20 : 10), DEEP, hub, WOOD);
  for (let i = 0; i < 4; i++) kit.box([0.5, 0.02, 0.02], DEEP, hub, WOOD, [0, 0, (i * Math.PI) / 4]);
  kit.shape(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 10), BRASS, hub, METAL, [Math.PI / 2, 0, 0]);
  kit.box([0.1, 0.34, 0.06], DEEP, [0, UPPER.y + 0.15, to + 0.03], WOOD);

  const { half: wide, deep, sill, head } = CUPOLA;
  for (const side of SIDES) {
    kit.wall(side * (wide - 0.045), [UPPER.y, sill], [CUPOLA.z - deep + 0.04, CUPOLA.z + deep - 0.04], VARNISH, WOOD);
    sheet(kit, VARNISH, across([-wide + 0.04, wide - 0.04], [UPPER.y, sill], CUPOLA.z + side * (deep - 0.045)), WOOD);
  }
  kit.glow(new THREE.CylinderGeometry(0.075, 0.085, 0.05, 12), 0xffe6bd, 0.98, [0, head - 0.035, CUPOLA.z - 0.1]);
  const floor = [
    [
      [-wide, -half],
      [CUPOLA.z - deep, CUPOLA.z + deep],
    ],
    [
      [half, wide],
      [CUPOLA.z - deep, CUPOLA.z + deep],
    ],
    [
      [-half, half],
      [to, CUPOLA.z + deep],
    ],
  ] as const;
  for (const [x, along] of floor) sheet(kit, PLANK, level(x, along, UPPER.y + 0.006), { ground: 'slats', gloss: 0.2 });
}

function kiosk(kit: TubeKit, fine: boolean) {
  const { x, z } = KIOSK;
  const [at, wide, deep] = [(x + WALL) / 2, WALL - x, long(z)];
  const y = middle(z);
  kit.box([wide, 0.86, deep - 0.03], GREEN, [at, DECK + 0.43, y], PAINT);
  kit.block(
    [wide + 0.04, 0.045, deep + 0.03],
    VARNISH,
    [at - 0.01, DECK + 0.885, y],
    { ground: 'timber', gloss: 0.65 },
    undefined,
    0.012
  );
  if (fine)
    for (const off of [-0.12, 0.12]) kit.box([0.014, 0.6, 0.18], 0x245a45, [x - 0.004, DECK + 0.44, y + off], PAINT);
  const top = DECK + 0.908;
  const urn: Spot = [0.86, top, -2.36];
  const round = fine ? 18 : 8;
  kit.shape(
    new THREE.CylinderGeometry(0.115, 0.125, 0.32, round, 1, true),
    0xb9bec0,
    [urn[0], top + 0.2, urn[2]],
    METAL
  );
  kit.shape(new THREE.CylinderGeometry(0.03, 0.12, 0.06, round), 0xb9bec0, [urn[0], top + 0.39, urn[2]], METAL);
  kit.shape(new THREE.SphereGeometry(0.02, 8, 5), 0x15110f, [urn[0], top + 0.435, urn[2]], { gloss: 0.6 });
  kit.shape(new THREE.CylinderGeometry(0.13, 0.13, 0.04, round), 0x2a2d30, [urn[0], top + 0.02, urn[2]], {
    gloss: 0.4,
  });
  kit.pipe(
    [
      [urn[0] - 0.12, top + 0.1, urn[2]],
      [urn[0] - 0.175, top + 0.1, urn[2]],
    ],
    0.013,
    BRASS,
    METAL
  );
  if (!fine) return;
  kit.box([0.012, 0.05, 0.012], 0x15110f, [urn[0] - 0.16, top + 0.13, urn[2]], { gloss: 0.5 });
  for (const [i, spot] of (
    [
      [0.7, -2.18],
      [0.79, -2.15],
      [0.72, -2.27],
    ] as const
  ).entries())
    for (let k = 0; k <= i; k++)
      kit.shape(
        new THREE.CylinderGeometry(0.036, 0.027, 0.085, 10, 1, true),
        k % 2 ? 0xe9dcc0 : 0xb3352c,
        [spot[0], top + 0.043 + k * 0.022, spot[1]],
        { gloss: 0.25 }
      );
  kit.block([0.15, 0.12, 0.11], 0xd9c39a, [0.95, top + 0.06, -2.17], { gloss: 0.1 }, [0, 0.4, 0], 0.012);
}

function belongings(kit: TubeKit) {
  const at = GOOSE.z + 0.42;
  kit.block(
    [0.24, 0.26, 0.17],
    0x2f4a6d,
    [-0.86, DECK + BENCH.high + 0.13, at],
    { ground: 'cloth', gloss: 0.05 },
    [0, 0.2, 0],
    0.05
  );
  kit.block(
    [0.05, 0.12, 0.12],
    0x3b5c86,
    [-0.73, DECK + BENCH.high + 0.1, at],
    { ground: 'cloth', gloss: 0.05 },
    [0, 0.2, 0],
    0.02
  );
  const skates: Spot = [0.72, DECK + 0.02, 0.32];
  for (const [i, off] of [0, 0.13].entries()) {
    const [x, y, z] = [skates[0] + i * 0.03, skates[1], skates[2] + off];
    kit.block([0.24, 0.07, 0.075], 0x1b1a1c, [x, y + 0.075, z], { gloss: 0.4 }, undefined, 0.025);
    kit.block([0.1, 0.15, 0.08], 0x1b1a1c, [x + 0.07, y + 0.17, z], { gloss: 0.4 }, [0, 0, -0.08], 0.025);
    kit.box([0.27, 0.022, 0.006], 0xc3c8cb, [x, y + 0.016, z], METAL);
    kit.box([0.19, 0.022, 0.016], 0xc3c8cb, [x, y + 0.034, z], METAL);
    kit.box([0.075, 0.085, 0.082], 0xf2ead6, [x + 0.02, y + 0.17, z], { gloss: 0.2 }, [0, 0, 0.35]);
  }
}

function company(kit: TubeKit, fine: boolean) {
  const { high, back } = BENCH;
  const grain = fine ? 'near' : 'far';
  for (const [i, { side, z }] of RIDERS.entries())
    rider(kit, [0, 4, 1][i], high, [side * (back - 0.1), DECK, z], (-side * Math.PI) / 2, LOCALS, grain);
  bring(kit, fine, [GOOSE.side * 0.8, DECK + high, GOOSE.z], Math.PI / 2 - 0.5, sternGoose, 0.92);
}

interface Hung {
  name: FerryPrint;
  at: Spot;
  turn: number;
}

const onSide = (name: FerryPrint, side: number, y: number, z: number): Hung => ({
  name,
  at: [side * (WALL - 0.008), y, z],
  turn: (-side * Math.PI) / 2,
});
const CLOSET = { side: STAIR.x[1] + 0.054, front: STAIR.top + 0.054 };
const HANGINGS: readonly Hung[] = [
  onSide('jackets', 1, 2.23, 2.0),
  onSide('priority', -1, 1.18, GOOSE.z + 0.04),
  { name: 'lower', at: [0, DECK + 0.71, CRATES.from - 0.006], turn: Math.PI },
  { name: 'tickle', at: [0.5, 2.12, CRATES.from - 0.03], turn: Math.PI },
  { name: 'harbour', at: [CLOSET.side, 2.12, (STAIR.top - INNER) / 2], turn: Math.PI / 2 },
  { name: 'incase', at: [-0.76, 2.2, CLOSET.front], turn: 0 },
  { name: 'feet', at: [middle(END_WALLS[1].door), LINTEL + 0.055, INNER - 0.012], turn: Math.PI },
  { name: 'coffee', at: [KIOSK.x - 0.014, DECK + 0.5, middle(KIOSK.z)], turn: -Math.PI / 2 },
];

function prints(): THREE.BufferGeometry[] {
  return HANGINGS.map(({ name, at, turn }) =>
    ferryPrints.printSheet(name).applyMatrix4(new THREE.Matrix4().makeRotationY(turn).setPosition(...at))
  );
}

export const ferrySaloon: Interior = {
  key: 'toronto-ferry',
  reach: 11,
  print: { picture: ferryPrints.picture, gloss: 0.35 },
  parts: [
    {
      light: saloonLight,
      daylight: 0xb9b19c,
      build(kit, fine) {
        walls(kit, fine);
        planks(kit, fine);
        benches(kit, fine);
        racks(kit, fine);
        bridge(kit, fine);
        kiosk(kit, fine);
        if (fine) belongings(kit);
        company(kit, fine);
      },
      prints,
    },
  ],
};
