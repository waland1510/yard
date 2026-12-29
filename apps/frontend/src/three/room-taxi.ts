import * as THREE from 'three';
import type { Interior } from './interior';
import { ceilingLamp, METAL, type Paint, WOOD } from './saloon-kit';
import { type StillLook, seated, stillFigure } from './still-figure';
import { paneOf, TAXI_BODY, TAXI_CABIN, TAXI_DOOR } from './taxi-plan';
import { type TaxiPrint, taxiPrints } from './taxi-prints';
import { type Spot, type TubeKit, tubeLight } from './tube-light';
import { buttoned, cheeks, framed, lapped, lined, look, pleated, straight } from './upholstery';
import { block, type Room } from './vehicle-kit';
import { type Outline, type ShellFace, sweep } from './vehicle-shell';

export type DoorSide = 1 | -1;
export const flank = (side: DoorSide) => (side === 1 ? 'left' : 'right');

const FLOOR = 0.4;
const WALL = 0.8;
const DEEP = 0.04;
const CAP = 1.035;
const PARTITION = -0.03;
const BACK = { foot: 0.7, z: -1.47, lean: -0.16, tall: 0.55 };
const BENCH = { half: 0.57, high: 0.77, front: -0.98 };
const TIP_UP = { x: 0.37, high: 0.74, wide: 0.42, deep: 0.35 };
const DRIVER_X = -0.38;

const LEATHER: Paint = { colour: 0x476f55, gloss: 0.42 };
const DARK: Paint = { colour: 0x3b372f, gloss: 0.34 };
const CLOTH: Paint = { colour: 0xe2d4b0, gloss: 0.06 };
const WALNUT = 0x8a5f38;
const CHROME = 0xbabdc0;
const RUBBER = 0x15130f;
const ORIGIN: Spot = [0, 0, 0];

const DRIVER: StillLook = {
  skin: 0xc98e6c,
  hair: 0x6f675b,
  hairstyle: 'crop',
  cut: 'jacket',
  coat: 0x2f3a49,
  legs: 0x2a2a30,
  shoes: 0x1a1512,
  shirt: 0xd8d2c4,
  hat: { kind: 'cap', colour: 0x57503f },
  scarf: 0x7c2f28,
};

const FRAME = {
  deep: DEEP,
  cheek: { colour: RUBBER, gloss: 0.3 },
  bead: { colour: CHROME, ...METAL },
  thick: 0.011,
};

function walled(kit: TubeKit, face: ShellFace, outline: Outline, pane: Outline, paint: Paint) {
  const [colour, sheen] = look(paint);
  kit.shape(lined(TAXI_CABIN, face, outline, [pane], DEEP), colour, ORIGIN, sheen);
  framed(kit, TAXI_CABIN, face, pane, FRAME);
}

function doorway(side: DoorSide, at: 'body' | 'lining'): THREE.Vector3[] {
  const { front, rear, foot, low, bend, high } = TAXI_DOOR;
  const face = flank(side);
  const below = (z: number, y: number) =>
    at === 'body' ? TAXI_BODY.at(face, z, y, -0.003) : new THREE.Vector3(side * WALL, Math.max(y, FLOOR), z);
  const above = (z: number, y: number) => TAXI_CABIN.at(face, z, y, at === 'body' ? -0.003 : -DEEP);
  return [
    below(foot, low),
    below(front, low),
    below(front, bend),
    below(front, 0.985),
    above(front, 1),
    above(front, high),
    above(rear, high),
    above(rear, 1),
    below(rear, 0.985),
    below(rear, bend),
  ];
}

const edgeOf = (side: DoorSide) => cheeks(doorway(side, 'lining'), doorway(side, 'body'));

const SHELL = { half: 0.845, rear: -2.06, front: 1.02, eaves: 1.62, top: 1.77 };
const ABOVE = DEEP - 0.005;
const ceilingAt = (x: number, z: number) => TAXI_CABIN.at('top', x, z, -ABOVE);

function shellOf(kit: TubeKit, fine: boolean) {
  const { front, rear } = TAXI_DOOR;
  const { half, eaves, top } = SHELL;
  const [cream, soft] = look(CLOTH);
  const [along, bend] = fine ? [14, 5] : [4, 2];
  const over = (face: ShellFace, sheet: readonly [number, number, number, number], up: number) =>
    kit.shape(lapped(TAXI_CABIN, face, sheet, [along, up], ABOVE), cream, ORIGIN, soft);
  for (const side of [1, -1] as const) {
    const face = flank(side);
    walled(kit, face, straight(SHELL.rear, 1, rear - 0.004, eaves), paneOf('quarter'), CLOTH);
    walled(kit, face, straight(front + 0.004, 1, SHELL.front, eaves), paneOf('driver'), DARK);
    over(face, [SHELL.rear, eaves - 0.03, SHELL.front, top], bend);
    kit.shape(edgeOf(side), 0x3a3a3a, ORIGIN, { ground: 'steel', gloss: 0.35 });
    const middle = new THREE.Vector3(0, 1, (front + rear) / 2);
    const seal = doorway(side, 'lining').map((at) => ({
      at: new THREE.Vector3(at.x + side * 0.014, at.y, at.z),
      out: at.clone().sub(middle).setX(0).normalize(),
    }));
    kit.shape(sweep(seal, 0.017, 6, true), RUBBER, ORIGIN, { gloss: 0.15 });
  }
  for (const [face, pane, paint] of [
    ['rear', 'rear', CLOTH],
    ['front', 'windscreen', DARK],
  ] as const) {
    walled(kit, face, straight(-half, 1, half, eaves), paneOf(pane), paint);
    over(face, [-half, eaves - 0.03, half, top], bend);
  }
  over('top', [-half, SHELL.rear, half, SHELL.front], along);
  if (fine)
    for (const z of [-1.5, -0.42, 0.3])
      kit.pipe(
        [-0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6].map((x): Spot => ceilingAt(x, z).toArray()),
        0.005,
        0xb9a982,
        { gloss: 0.1 },
        4,
        1
      );
  kit.box([WALL * 2, 0.012, 0.99], 0x57503f, [0, FLOOR - 0.004, -0.51], { ground: 'tread', gloss: 0.24 });
  kit.box([WALL * 2, 0.012, 1], 0x1d1b18, [0, FLOOR - 0.004, 0.45], { gloss: 0.1 });
  ceilingLamp(kit, [0, ceilingAt(0, -0.78).y + 0.002, -0.78], 0.085, CHROME, 0xffe3b4, 1.5);
}

function header(z: number): THREE.BufferGeometry {
  const xs = [-0.78, -0.72, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.72, 0.78];
  const over = xs.map((x) => ceilingAt(x, z)).map(({ x, y }) => new THREE.Vector2(x, y + 0.006));
  const [first, last] = [over[0], over[over.length - 1]];
  const sheet = new THREE.Shape([new THREE.Vector2(first.x, 1.6), new THREE.Vector2(last.x, 1.6), ...over.reverse()]);
  return new THREE.ShapeGeometry(sheet);
}

function bench(kit: TubeKit, fine: boolean) {
  const [green, sheen] = look(LEATHER);
  const { foot, z, lean, tall } = BACK;
  buttoned(kit, { size: [1.5, tall], at: [0, foot, z], turn: [lean, 0, 0], leather: LEATHER }, fine);
  kit.block([1.53, tall, 0.1], green, [0, foot + tall / 2 + 0.01, z - 0.1], sheen, [lean, 0, 0], 0.03);
  const top: Spot = [0, foot + tall - 0.012, z - 0.095];
  kit.pipe(
    [
      [-0.755, top[1], top[2]],
      [0.755, top[1], top[2]],
    ],
    0.045,
    green,
    sheen,
    10
  );

  const { half, high, front } = BENCH;
  const deep = front - z;
  kit.block([half * 2, 0.15, deep], green, [0, high - 0.085, front - deep / 2], sheen, undefined, 0.04);
  pleated(
    kit,
    {
      size: [half * 2 - 0.01, deep],
      at: [0, high - 0.018, front + 0.004],
      turn: [-Math.PI / 2, 0, 0],
      leather: LEATHER,
    },
    fine,
    0.095,
    0.034
  );
  kit.pipe(
    [
      [-half, high - 0.04, front + 0.002],
      [half, high - 0.04, front + 0.002],
    ],
    0.04,
    green,
    sheen,
    8
  );
  kit.box([half * 2, high - 0.13 - FLOOR, 0.02], 0x1f1d1a, [0, (high - 0.13 + FLOOR) / 2, front - 0.05], {
    gloss: 0.2,
  });
  kit.box([half * 2, 0.035, 0.012], CHROME, [0, FLOOR + 0.03, front - 0.036], METAL);
  if (fine)
    for (let i = 0; i < 7; i++)
      kit.box([0.36, 0.009, 0.012], 0x57544e, [0, FLOOR + 0.095 + i * 0.02, front - 0.036], METAL);

  for (const side of [1, -1]) {
    const middle = (half + WALL) / 2;
    const at = (y: number): Spot => [side * middle, y, front - deep / 2 - 0.02];
    kit.block([WALL - half, 0.48, deep + 0.05], green, at(FLOOR + 0.24), sheen, undefined, 0.03);
    kit.block([WALL - half + 0.02, 0.07, deep + 0.05], green, at(FLOOR + 0.5), sheen, undefined, 0.034);
    kit.box([0.075, 0.012, 0.11], CHROME, [side * middle, FLOOR + 0.538, front - 0.1], METAL);
    kit.box([0.055, 0.004, 0.09], 0x26231f, [side * middle, FLOOR + 0.546, front - 0.1]);
    kit.box([0.02, 0.2, 0.86], green, [side * (WALL + 0.006), 0.92, -1.45], sheen);
    kit.block([0.05, 0.034, 0.92], WALNUT, [side * (WALL - 0.004), CAP, -1.48], WOOD, undefined, 0.012);
  }

  kit.box([1.52, 0.02, 0.44], 0x54493a, [0, 1.072, -1.79], { ground: 'cloth', gloss: 0.04 });
  if (fine) parcels(kit);
}

function parcels(kit: TubeKit) {
  const shelf = 1.082;
  const box: Spot = [0.44, shelf + 0.075, -1.79];
  kit.shape(new THREE.CylinderGeometry(0.125, 0.12, 0.12, 24), 0xd9c7a0, [box[0], box[1] - 0.012, box[2]], {
    gloss: 0.12,
  });
  kit.shape(new THREE.CylinderGeometry(0.13, 0.13, 0.036, 24), 0x9c2f34, [box[0], box[1] + 0.058, box[2]], {
    gloss: 0.18,
  });
  kit.box([0.265, 0.004, 0.022], 0xeadfbf, [box[0], box[1] + 0.077, box[2]], undefined, [0, 0.4, 0]);
  kit.pipe(
    [
      [-0.62, shelf + 0.024, -1.86],
      [0.08, shelf + 0.024, -1.9],
    ],
    0.021,
    0x1c1c22,
    { ground: 'cloth', gloss: 0.12 },
    8
  );
  kit.pipe(
    [
      [0.08, shelf + 0.024, -1.9],
      [0.2, shelf + 0.024, -1.906],
      [0.235, shelf + 0.024, -1.88],
      [0.215, shelf + 0.024, -1.85],
      [0.18, shelf + 0.024, -1.856],
    ],
    0.011,
    0x8a5426,
    WOOD,
    7,
    4
  );
  const parcel: Spot = [0.02, BENCH.high + 0.05, -1.4];
  kit.block([0.2, 0.09, 0.13], 0xa9814f, parcel, { gloss: 0.08 }, [0, 0.3, 0], 0.006);
  for (const turn of [0, Math.PI / 2])
    kit.box([turn ? 0.134 : 0.204, 0.094, 0.004], 0xe9e0c9, parcel, undefined, [0, 0.3 + turn, 0]);
}

function partition(kit: TubeKit, fine: boolean) {
  const [green, sheen] = look(LEATHER);
  const z = PARTITION;
  kit.box([WALL * 2, CAP - FLOOR, 0.03], DARK.colour, [0, (CAP + FLOOR) / 2, z + 0.015], { gloss: 0.3 });
  kit.box([WALL * 2 - 0.02, 0.09, 0.008], CHROME, [0, FLOOR + 0.05, z - 0.003], { ground: 'steel', gloss: 0.6 });
  kit.block([WALL * 2 - 0.02, 0.04, 0.07], WALNUT, [0, CAP, z], WOOD, undefined, 0.014);
  const [cream, soft] = look(CLOTH);
  kit.shape(header(z), cream, [0, 0, z], soft);
  kit.block([1.36, 0.1, 0.036], WALNUT, [0, 1.662, z], WOOD, undefined, 0.012);

  const [low, high] = [1.068, 1.606];
  const upright = (x: number, thick: number, at = z) =>
    kit.box([thick, high - low, 0.024], CHROME, [x, (high + low) / 2, at], METAL);
  for (const y of [low, high]) kit.box([1.44, 0.022, 0.05], CHROME, [0, y, z], METAL);
  upright(0.02, 0.022);
  for (const side of [1, -1])
    kit.box([0.05, high - low, 0.03], DARK.colour, [side * 0.735, (high + low) / 2, z], { gloss: 0.3 }, [
      0,
      0,
      side * 0.11,
    ]);
  const pane = { from: 0.055, to: 0.67 };
  for (const x of [pane.from, pane.to]) upright(x, 0.014, z - 0.02);
  for (const y of [low + 0.016, high - 0.016])
    kit.box([pane.to - pane.from, 0.014, 0.014], CHROME, [(pane.from + pane.to) / 2, y, z - 0.02], METAL);
  kit.block([0.022, 0.09, 0.03], CHROME, [pane.from + 0.03, 1.31, z - 0.036], METAL, undefined, 0.009);

  const { x, high: seat, wide, deep } = TIP_UP;
  const lid = -x;
  kit.block([wide, 0.055, deep], green, [lid, seat - 0.045, z - deep / 2 - 0.02], sheen, undefined, 0.024);
  pleated(
    kit,
    {
      size: [wide - 0.03, deep - 0.02],
      at: [lid, seat - 0.022, z - 0.03],
      turn: [-Math.PI / 2, 0, Math.PI],
      leather: LEATHER,
    },
    fine,
    0.1,
    0.024
  );
  kit.block([wide, 0.2, 0.04], green, [lid, 0.9, z - 0.02], sheen, undefined, 0.018);
  kit.block([wide, deep, 0.055], green, [x, 0.83, z - 0.045], sheen, undefined, 0.024);
  kit.box([wide - 0.02, deep - 0.02, 0.01], 0x17150f, [x, 0.83, z - 0.076], { gloss: 0.3 });
  for (const end of [-1, 1]) {
    kit.pipe(
      [
        [lid + end * (wide / 2 - 0.04), seat - 0.07, z - deep + 0.03],
        [lid + end * (wide / 2 - 0.04), FLOOR + 0.13, z - 0.01],
      ],
      0.009,
      CHROME,
      METAL
    );
    kit.pipe(
      [
        [end * 0.655, 1.13, z - 0.02],
        [end * 0.655, 1.16, z - 0.07],
        [end * 0.655, 1.42, z - 0.07],
        [end * 0.655, 1.45, z - 0.02],
      ],
      0.011,
      CHROME,
      METAL,
      7,
      3
    );
  }
}

function suitcase(kit: TubeKit, [w, h, d]: Spot, at: Spot, colour: number, turn: number) {
  kit.block([w, h, d], colour, at, { ground: 'cloth', gloss: 0.2 }, [0, turn, 0], 0.03);
  for (const end of [-0.29, 0.29]) {
    const out = [Math.cos(turn) * end * w, -Math.sin(turn) * end * w];
    kit.box([0.035, h + 0.01, d + 0.01], 0x3b2415, [at[0] + out[0], at[1], at[2] + out[1]], { gloss: 0.35 }, [
      0,
      turn,
      0,
    ]);
  }
  kit.pipe(
    [
      [at[0] - 0.07, at[1] + h / 2, at[2]],
      [at[0] - 0.05, at[1] + h / 2 + 0.035, at[2]],
      [at[0] + 0.05, at[1] + h / 2 + 0.035, at[2]],
      [at[0] + 0.07, at[1] + h / 2, at[2]],
    ],
    0.01,
    0x3b2415,
    { gloss: 0.35 },
    6,
    3
  );
}

export const METER: Spot = [0.155, 1.135, 0.638];

function cab(kit: TubeKit, fine: boolean) {
  const [dark, sheen] = look(DARK);
  for (const side of [1, -1]) {
    kit.box([0.02, CAP - FLOOR, 0.98], dark, [side * (WALL + 0.01), (CAP + FLOOR) / 2, 0.46], sheen);
    kit.block([0.05, 0.034, 0.9], WALNUT, [side * (WALL - 0.004), CAP, 0.47], WOOD, undefined, 0.012);
  }
  kit.block([1.56, 0.05, 0.36], 0x1a1917, [0, 1.055, 0.82], { gloss: 0.18 }, undefined, 0.02);
  kit.block([1.56, 0.24, 0.05], WALNUT, [0, 0.93, 0.665], WOOD, undefined, 0.016);
  kit.box([1.56, 0.4, 0.03], dark, [0, 0.61, 0.7], sheen);

  const wheel: Spot = [DRIVER_X, 1.03, 0.5];
  const tilt: Spot = [-0.55, 0, 0];
  kit.shape(new THREE.TorusGeometry(0.2, 0.013, fine ? 7 : 4, fine ? 32 : 14), 0x15130f, wheel, { gloss: 0.6 }, tilt);
  for (const turn of [0, 2.1, -2.1])
    kit.box(
      [0.022, 0.2, 0.01],
      CHROME,
      [wheel[0] + Math.sin(turn) * 0.1, wheel[1] - Math.cos(turn) * 0.085, wheel[2] + Math.cos(turn) * 0.052],
      METAL,
      [tilt[0], 0, turn]
    );
  kit.pipe([wheel, [DRIVER_X, 0.86, 0.72]], 0.024, 0x15130f, { gloss: 0.4 }, 8);

  const [green, gloss] = look(LEATHER);
  kit.block([0.52, 0.12, 0.42], green, [DRIVER_X, 0.62, 0.27], gloss, undefined, 0.04);
  kit.block([0.52, 0.46, 0.09], green, [DRIVER_X, 0.87, 0.07], gloss, [-0.08, 0, 0], 0.036);
  const { body, head } = stillFigure(
    DRIVER,
    seated(0.24, {
      nod: 0.02,
      hands: [
        [0.17, 0.68, 0.25],
        [-0.17, 0.66, 0.24],
      ],
    }),
    fine ? 'near' : 'far'
  );
  const place = new THREE.Matrix4().setPosition(DRIVER_X, FLOOR, 0.23);
  for (const part of [body, ...head]) kit.painted(part.applyMatrix4(place), { ground: 'cloth', gloss: 0.05 });

  suitcase(kit, [0.56, 0.42, 0.2], [0.42, FLOOR + 0.215, 0.44], 0x7a4a26, 0.06);
  suitcase(kit, [0.42, 0.3, 0.16], [0.4, FLOOR + 0.155, 0.2], 0x35505c, -0.08);

  const [x, y, z] = METER;
  kit.block([0.25, 0.13, 0.1], 0x151412, [x, y, z + 0.052], { gloss: 0.45 }, undefined, 0.016);
  kit.box([0.2, 0.066, 0.006], 0x060505, [x, y, z + 0.0035], { gloss: 0.7 });
  kit.pipe(
    [
      [x - 0.125, y + 0.01, z + 0.05],
      [x - 0.17, y + 0.03, z + 0.05],
    ],
    0.006,
    CHROME,
    METAL
  );
  kit.box([0.005, 0.045, 0.075], 0xa3231f, [x - 0.17, y + 0.035, z + 0.05], { gloss: 0.4 });

  kit.block([0.26, 0.085, 0.022], 0x151412, [0, 1.545, 0.585], { gloss: 0.4 }, [0.1, 0, 0], 0.01);
  kit.pipe(
    [
      [0, 1.56, 0.59],
      [0, 1.63, 0.6],
    ],
    0.008,
    CHROME,
    METAL
  );
  if (!fine) return;
  kit.pipe(
    [
      [0.05, 1.51, 0.58],
      [0.05, 1.425, 0.58],
    ],
    0.0015,
    0xcfc7b4
  );
  kit.shape(new THREE.SphereGeometry(0.021, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0x1b1a1c, [0.05, 1.404, 0.58], {
    gloss: 0.25,
  });
  kit.shape(new THREE.CylinderGeometry(0.036, 0.036, 0.004, 14), 0x1b1a1c, [0.05, 1.404, 0.58], { gloss: 0.25 });
  for (const at of [-0.078, 0.078])
    kit.glow(new THREE.TorusGeometry(0.0615, 0.0022, 4, 24), 0xffb45c, 0.7, [DRIVER_X + at, 0.93, 0.636]);
}

function doorTrim(kit: TubeKit, side: DoorSide, fine: boolean) {
  const face = flank(side);
  const inward: Spot = [0, (-side * Math.PI) / 2, 0];
  const [green, sheen] = look(LEATHER);
  const [from, to] = [TAXI_DOOR.rear + 0.006, TAXI_DOOR.front - 0.006];
  const [middle, long] = [(from + to) / 2, to - from];
  const at = (away: number, y: number, z: number): Spot => [side * away, y, z];

  kit.box([0.02, CAP - FLOOR - 0.01, long], green, at(WALL + 0.01, (CAP + FLOOR + 0.01) / 2, middle), sheen);
  pleated(
    kit,
    { size: [long - 0.1, 0.29], at: at(WALL, 0.575, middle), turn: inward, leather: LEATHER },
    fine,
    0.088,
    0.02
  );
  kit.block([0.014, 0.1, long - 0.05], WALNUT, at(WALL - 0.004, 0.935, middle), WOOD, undefined, 0.006);
  kit.block([0.05, 0.034, long], WALNUT, at(WALL - 0.004, CAP, middle), WOOD, undefined, 0.012);
  kit.box([0.012, 0.05, long - 0.02], CHROME, at(WALL - 0.002, FLOOR + 0.04, middle), { ground: 'steel', gloss: 0.6 });

  walled(kit, face, straight(from, 1, to, TAXI_DOOR.high - 0.004), paneOf('door'), DARK);

  kit.block([0.06, 0.05, 0.3], green, at(WALL - 0.028, 0.868, -0.68), sheen, undefined, 0.02);
  kit.pipe(
    [at(WALL, 0.945, -0.58), at(WALL - 0.036, 0.945, -0.565), at(WALL - 0.036, 0.945, -0.4), at(WALL, 0.945, -0.385)],
    0.0095,
    CHROME,
    METAL,
    7,
    3
  );
  kit.shape(new THREE.CylinderGeometry(0.026, 0.03, 0.014, 16), CHROME, at(WALL - 0.014, 0.8, -0.24), METAL, [
    0,
    0,
    Math.PI / 2,
  ]);
  kit.pipe([at(WALL - 0.024, 0.8, -0.24), at(WALL - 0.03, 0.735, -0.185)], 0.0075, CHROME, METAL);
  kit.shape(new THREE.SphereGeometry(0.015, 10, 7), 0x1a1815, at(WALL - 0.044, 0.733, -0.183), { gloss: 0.6 });
  kit.box([0.008, 0.05, 0.05], CHROME, at(WALL - 0.012, 0.935, -0.15), METAL);
  kit.pipe([at(WALL - 0.02, 0.935, -0.15), at(WALL - 0.032, 0.935, -0.255)], 0.007, CHROME, METAL);
  if (!fine) return;
  kit.block([0.02, 0.17, 0.5], green, at(WALL - 0.034, 0.535, -0.52), sheen, undefined, 0.009);
  kit.pipe(
    [at(WALL - 0.034, 0.622, -0.765), at(WALL - 0.045, 0.612, -0.52), at(WALL - 0.034, 0.622, -0.275)],
    0.0085,
    green,
    sheen
  );
}

const lamp = { gap: 0, first: 0 };
const passing = [1, -1].map((side) => ({
  at: [side * 2.2, 2.5] as const,
  gap: 17,
  first: 0,
  span: [-40, 40] as const,
  colour: 0xffb868,
  power: 0.7,
  reach: 1.6,
}));

const light = () =>
  tubeLight(
    [
      { ...lamp, at: [0, 1.7], span: [-0.9, -0.66], colour: 0xffd6a0, power: 1.8, reach: 0.72 },
      { ...lamp, at: [-0.1, 1.12], span: [0.44, 0.56], colour: 0xffa95c, power: 0.6, reach: 0.4 },
      ...passing,
    ],
    0x5f5142,
    [0, 100, 1]
  );
const PASSING = [2, 3];
const DAYLIGHT = 0xa39c8d;

type Hang = (name: TaxiPrint, at: Spot, turn?: Spot, size?: number) => void;

function printed(draw: (hang: Hang) => void): THREE.BufferGeometry[] {
  const made: THREE.BufferGeometry[] = [];
  draw((name, at, turn = ORIGIN, size = 1) => {
    const place = new THREE.Matrix4().compose(
      new THREE.Vector3(...at),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),
      new THREE.Vector3(size, size, size)
    );
    made.push(taxiPrints.printSheet(name).applyMatrix4(place));
  });
  return made;
}

const REACH = 7;
export const TAXI_VIEW = [REACH - 0.4, REACH - 1.2] as const;
const print = { picture: taxiPrints.picture, gloss: 0.3 };

export const taxiInterior: Interior = {
  key: 'taxi',
  reach: REACH,
  print,
  parts: [
    {
      light,
      outside: PASSING,
      daylight: DAYLIGHT,
      build: (kit, fine) => {
        shellOf(kit, fine);
        bench(kit, fine);
        partition(kit, fine);
        cab(kit, fine);
      },
      prints: () =>
        printed((hang) => {
          const back: Spot = [0, Math.PI, 0];
          const behind = PARTITION - 0.032;
          hang('licence', [0.572, 1.163, behind], back);
          hang('fares', [0.382, 1.184, behind], back);
          hang('hush', [0.36, 1.535, behind], back);
          hang('clock', [0, 1.662, PARTITION - 0.0185], back);
          hang('lost', [TIP_UP.x, 0.835, PARTITION - 0.082], back);
          hang('hold', [-TIP_UP.x, 0.985, PARTITION - 0.0165], back);
          hang('newspaper', [-0.26, 1.084, -1.69], [-Math.PI / 2, 0, 0.16]);
          hang('dials', [DRIVER_X, 0.93, 0.6385], back);
          hang('mirror', [0, 1.545, 0.5725], [-0.1, Math.PI, 0]);
        }),
    },
  ],
};

export const taxiDoors: Record<DoorSide, Interior> = { 1: trimOf(1), [-1]: trimOf(-1) };

function trimOf(side: DoorSide): Interior {
  return {
    key: `taxi-door-${side}`,
    reach: REACH,
    print,
    parts: [
      {
        light,
        outside: PASSING,
        daylight: DAYLIGHT,
        build: (kit, fine) => doorTrim(kit, side, fine),
        prints: () =>
          printed((hang) => {
            const inward: Spot = [0, (-side * Math.PI) / 2, 0];
            hang('latch', [side * (WALL - 0.0125), 0.935, -0.79], inward);
            hang('streets', [side * (WALL - 0.0225), 0.655, -0.47], inward);
          }),
      },
    ],
  };
}

export { edgeOf as doorEdge };

/** Below `FLOOR`, which is a higher step up than `createRoomFooting` allows. */
const SOLE = 0.29;
const STREET = 0.05;
/** `KERB` must be over 0.4 metres beyond `OUTER`: any nearer the street lets nobody stand. */
const [OUTER, KERB] = [1.05, 1.5];
const DUCK = 1.14;
const [TAIL, NOSE] = [-1.66, 0];
const WHOLE = { crouched: 1.54, seated: 1.46 };

const both = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) =>
  ([1, -1] as const).map((side) => block(side * x0, y0, z0, side * x1, y1, z1));

/** Thick enough that `standsIn` counts nobody on the pavement as inside. */
export const doorGate = (side: DoorSide) =>
  block(side * (WALL - 0.02), 0, TAXI_DOOR.rear + 0.04, side * OUTER, 1.8, TAXI_DOOR.front);

export const TAXI_ROOM: Room = {
  bounds: block(-KERB, -0.5, TAIL, KERB, 2, NOSE),
  solids: [
    block(-OUTER, -0.5, TAIL, OUTER, SOLE, NOSE),
    ...both(WALL - 0.02, 0, TAIL, OUTER, 1.8, TAXI_DOOR.rear + 0.04),
    block(-OUTER, 0, PARTITION - 0.02, OUTER, 1.8, NOSE + 0.2),
    block(-OUTER, 0, TAIL - 0.2, OUTER, 1.8, BACK.z - 0.02),
    ...both(BENCH.half + 0.03, 0, BACK.z, WALL, SOLE + 0.55, BENCH.front - 0.02),
    block(-WALL, WHOLE.crouched + 0.1, TAIL, WALL, 2, NOSE),
  ],
  seats: [
    block(-DUCK, SOLE, TAIL, DUCK, WHOLE.crouched, NOSE),
    block(-WALL, SOLE, TAIL, WALL, WHOLE.seated, BENCH.front - 0.04),
    block(-TIP_UP.x - 0.2, SOLE, PARTITION - TIP_UP.deep, -TIP_UP.x + 0.2, WHOLE.seated, NOSE),
  ],
  apron: both(OUTER, -0.5, TAIL, KERB, STREET, NOSE),
  gait: 'road',
};

export const doorLeaf = (side: DoorSide, swing: number) =>
  [0.35, 0.6, 0.85, 1].map((along) => {
    const out = (TAXI_DOOR.front - TAXI_DOOR.rear) * along;
    const [x, z] = [side * (WALL + 0.03 + Math.sin(swing) * out), TAXI_DOOR.front - Math.cos(swing) * out];
    return block(x - 0.06, 0, z - 0.06, x + 0.06, 1.6, z + 0.06);
  });
