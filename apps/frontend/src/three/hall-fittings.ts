import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { type HallPrint, hallPrints } from './hall-prints';
import { POSTER, POSTER_COUNT } from './tube-art';
import type { Spot, TubeKit } from './tube-light';

export interface Room {
  half: number;
  floor: number;
  ceiling: number;
  front: number;
  back: number;
}

const BRASS = 0xb08f4e;
const OAK = 0x7a4c29;
const IRON = 0x23282a;
const METAL = { ground: 'steel', gloss: 0.8 } as const;
const WOOD = { ground: 'timber', gloss: 0.5 } as const;
const ENAMEL = { gloss: 0.6 } as const;

const BENCH = { from: -2.36, to: -1.14, seat: 0.45, deep: 0.4 };
const SWEETS = { z: -0.68, wide: 0.42, tall: 1.2, deep: 0.23 };
const TICKETS = { z: -0.72, wide: 0.48, tall: 1.42, deep: 0.3 };
const RADIATOR = { from: -2.62, to: -1.9, tall: 0.66, deep: 0.15 };
const BOARD = { z: -1.42, wide: 0.56, tall: 0.84, foot: 0.26 };

const box = (x0: number, z0: number, x1: number, z1: number, tall: number) =>
  new THREE.Box3(new THREE.Vector3(Math.min(x0, x1), 0, z0), new THREE.Vector3(Math.max(x0, x1), tall, z1));

export const hallSolids = (half: number): THREE.Box3[] => [
  box(-half, BENCH.from, -half + BENCH.deep + 0.04, BENCH.to, 0.9),
  box(-half, SWEETS.z - SWEETS.wide / 2, -half + SWEETS.deep, SWEETS.z + SWEETS.wide / 2, 1.4),
  box(half, TICKETS.z - TICKETS.wide / 2, half - TICKETS.deep, TICKETS.z + TICKETS.wide / 2, 1.6),
  box(half, RADIATOR.from, half - RADIATOR.deep - 0.02, RADIATOR.to, 0.9),
  box(half, BOARD.z - BOARD.wide / 2, half - BOARD.foot, BOARD.z + BOARD.wide / 2, 1),
];

class Sheets {
  readonly prints: THREE.BufferGeometry[] = [];
  readonly posters: THREE.BufferGeometry[] = [];

  constructor(private readonly room: Room) {}

  wall(name: HallPrint, side: number, y: number, z: number, off: number) {
    const made = hallPrints.printSheet(name).rotateY((-side * Math.PI) / 2);
    this.prints.push(made.translate(side * (this.room.half - off), y, z));
  }

  dial(name: HallPrint, radius: number, side: number, y: number, z: number, off: number) {
    const made = hallPrints.printed(new THREE.CircleGeometry(radius, 36), name).rotateY((-side * Math.PI) / 2);
    this.prints.push(made.translate(side * (this.room.half - off), y, z));
  }

  floor(name: HallPrint, x: number, z: number, turn: number, lift: number) {
    const made = hallPrints
      .printSheet(name)
      .rotateX(-Math.PI / 2)
      .rotateY(turn);
    this.prints.push(made.translate(x, this.room.floor + lift, z));
  }

  add(name: HallPrint, place: THREE.Matrix4) {
    this.prints.push(hallPrints.printSheet(name).applyMatrix4(place));
  }

  poster(which: number, side: number, y: number, z: number, scale: number) {
    const made = new THREE.PlaneGeometry(POSTER.width * scale, POSTER.height * scale);
    const { uv } = made.attributes;
    for (let i = 0; i < uv.count; i++) uv.setX(i, (which + uv.getX(i)) / POSTER_COUNT);
    this.posters.push(made.rotateY((-side * Math.PI) / 2).translate(side * (this.room.half - 0.022), y, z));
  }
}

function frame(
  kit: TubeKit,
  { half }: Room,
  side: number,
  [y, z]: readonly [number, number],
  [wide, tall]: readonly [number, number],
  wood = OAK
) {
  const x = side * (half - 0.015);
  const rim = 0.045;
  kit.box([0.016, tall, wide], 0x2a211a, [side * (half - 0.008), y, z]);
  for (const edge of [-1, 1]) {
    kit.block([0.036, tall + rim * 2, rim], wood, [x, y, z + (edge * (wide + rim)) / 2], WOOD);
    kit.block([0.036, rim, wide], wood, [x, y + (edge * (tall + rim)) / 2, z], WOOD);
  }
}

function bench(kit: TubeKit, { half, floor }: Room) {
  const { from, to, seat } = BENCH;
  const long = to - from;
  const middle = (from + to) / 2;
  const wall = -half;
  for (let i = 0; i < 5; i++)
    kit.block([0.064, 0.026, long], OAK, [wall + 0.09 + i * 0.074, floor + seat, middle], WOOD);
  for (let i = 0; i < 3; i++)
    kit.block([0.022, 0.075, long], OAK, [wall + 0.05 - i * 0.008, floor + seat + 0.14 + i * 0.1, middle], WOOD);
  for (const z of [from + 0.12, middle, to - 0.12]) {
    const x = wall + 0.05;
    kit.pipe(
      [
        [x + 0.33, floor + seat - 0.02, z],
        [x + 0.31, floor + 0.24, z],
        [x + 0.36, floor + 0.02, z],
      ],
      0.015,
      IRON,
      METAL
    );
    kit.pipe(
      [
        [x + 0.02, floor + 0.02, z],
        [x + 0.05, floor + 0.22, z],
        [x + 0.01, floor + seat + 0.38, z],
      ],
      0.015,
      IRON,
      METAL
    );
    kit.pipe(
      [
        [x + 0.33, floor + seat - 0.03, z],
        [x + 0.2, floor + seat - 0.14, z],
        [x + 0.05, floor + seat - 0.05, z],
      ],
      0.011,
      IRON,
      METAL
    );
  }
}

function cabinet(kit: TubeKit, { half, floor }: Room, side: number, colour: number, size: typeof SWEETS) {
  const { z, wide, tall, deep } = size;
  const x = side * (half - deep / 2);
  kit.block([deep, tall, wide], colour, [x, floor + 0.07 + tall / 2, z], ENAMEL, [0, 0, 0], 0.018);
  kit.block([deep + 0.03, 0.09, wide + 0.04], IRON, [x, floor + 0.045, z], METAL);
  kit.block([deep + 0.035, 0.05, wide + 0.05], BRASS, [x, floor + 0.07 + tall + 0.015, z], METAL);
  const crest = new THREE.CylinderGeometry(wide * 0.36, wide * 0.36, deep * 0.7, 20, 1, false, 0, Math.PI);
  kit.shape(crest.rotateZ(Math.PI / 2), colour, [x, floor + 0.1 + tall, z], ENAMEL, [0, 0, 0], [1, 0.6, 1]);
}

function radiator(kit: TubeKit, { half, floor }: Room) {
  const { from, to, tall, deep } = RADIATOR;
  const x = half - deep / 2 - 0.015;
  const count = 9;
  for (let i = 0; i < count; i++) {
    const z = from + 0.04 + ((to - from - 0.08) * i) / (count - 1);
    kit.block(
      [deep, tall - 0.12, 0.052],
      0xc9bfa4,
      [x, floor + 0.1 + (tall - 0.12) / 2, z],
      { gloss: 0.45 },
      [0, 0, 0],
      0.024
    );
  }
  for (const y of [0.17, tall - 0.09])
    kit.pipe(
      [
        [x, floor + y, from + 0.02],
        [x, floor + y, to - 0.02],
      ],
      0.026,
      0xc9bfa4,
      { gloss: 0.45 },
      8
    );
  for (const z of [from + 0.05, to - 0.05]) kit.box([deep * 0.8, 0.1, 0.03], 0xb9ae92, [x, floor + 0.05, z]);
  kit.pipe(
    [
      [x, floor + 0.17, to - 0.02],
      [x, floor + 0.16, to + 0.06],
      [x, floor + 0.09, to + 0.08],
      [x, floor, to + 0.08],
    ],
    0.014,
    BRASS,
    METAL
  );
  kit.shape(new THREE.SphereGeometry(0.03, 10, 7), 0x2b1d14, [x, floor + 0.21, to + 0.045], ENAMEL);
}

function clock(kit: TubeKit, room: Room, sheets: Sheets) {
  const [side, y, z] = [1, 2.3, TICKETS.z];
  const rim = new THREE.CylinderGeometry(0.235, 0.25, 0.09, 32).rotateZ((side * Math.PI) / 2);
  kit.shape(rim, OAK, [side * (room.half - 0.045), y, z], WOOD);
  kit.shape(
    new THREE.TorusGeometry(0.216, 0.014, 8, 36).rotateY(Math.PI / 2),
    BRASS,
    [side * (room.half - 0.092), y, z],
    METAL
  );
  sheets.dial('clock', 0.215, side, y, z, 0.0935);
}

function chalkboard(kit: TubeKit, room: Room, sheets: Sheets) {
  const { z, wide, tall, foot } = BOARD;
  const lean = Math.asin((foot - 0.05) / tall);
  const place = new THREE.Matrix4()
    .makeTranslation(room.half - foot, room.floor + 0.012, z)
    .multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2))
    .multiply(new THREE.Matrix4().makeRotationX(-lean));
  sheets.add('service', place.clone().multiply(new THREE.Matrix4().makeTranslation(0, tall / 2, 0.019)));
  kit.painted(
    coloured(new THREE.BoxGeometry(wide, tall, 0.036).translate(0, tall / 2, 0), 0x5b3a20).applyMatrix4(place),
    WOOD
  );
}

function coloured(geometry: THREE.BufferGeometry, colour: number) {
  const { r, g, b } = new THREE.Color(colour);
  const count = geometry.attributes.position.count;
  const hues = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) hues.set([r, g, b], i * 3);
  return geometry.setAttribute('color', new THREE.BufferAttribute(hues, 3));
}

function pigeon(kit: TubeKit, floor: number, [x, z]: readonly [number, number], turn: number) {
  const place = new THREE.Matrix4().makeRotationY(turn).setPosition(x, floor, z);
  const part = (geometry: THREE.BufferGeometry, colour: number, at: Spot, size: Spot = [1, 1, 1], tip = 0) => {
    const own = new THREE.Matrix4().compose(
      new THREE.Vector3(...at),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(tip, 0, 0)),
      new THREE.Vector3(...size)
    );
    kit.painted(coloured(geometry, colour).applyMatrix4(own).applyMatrix4(place), { ground: 'cloth', gloss: 0.25 });
  };
  const ball = () => new THREE.SphereGeometry(1, 14, 10);
  part(ball(), 0x7d828c, [0, 0.105, 0], [0.056, 0.058, 0.098], -0.22);
  part(ball(), 0x5b8f7a, [0, 0.165, 0.072], [0.031, 0.05, 0.033], 0.3);
  part(ball(), 0x6d727d, [0, 0.21, 0.088], [0.0245, 0.0245, 0.028]);
  part(new THREE.ConeGeometry(0.0075, 0.026, 7).rotateX(Math.PI / 2), 0x3a3634, [0, 0.206, 0.122]);
  part(new THREE.BoxGeometry(0.05, 0.01, 0.1), 0x4a4f59, [0, 0.105, -0.115], [1, 1, 1], 0.2);
  for (const side of [-1, 1]) {
    part(ball(), 0x989da6, [side * 0.042, 0.112, -0.022], [0.02, 0.042, 0.088], -0.12);
    part(new THREE.BoxGeometry(0.004, 0.05, 0.012), 0x33363c, [side * 0.061, 0.112, -0.045], [1, 1, 1], -0.12);
    part(new THREE.SphereGeometry(0.0046, 8, 6), 0xe07a24, [side * 0.0215, 0.214, 0.096]);
    part(new THREE.CylinderGeometry(0.0038, 0.0038, 0.052, 6), 0xb5533f, [side * 0.02, 0.027, 0.012]);
    part(new THREE.BoxGeometry(0.016, 0.005, 0.038), 0xb5533f, [side * 0.02, 0.003, 0.02]);
  }
}

function umbrella(kit: TubeKit, { half, floor }: Room) {
  const [x, z] = [-half + BENCH.deep + 0.02, BENCH.to + 0.1];
  const tip: Spot = [x, floor + 0.01, z];
  const top: Spot = [x - 0.2, floor + 0.86, z - 0.05];
  const along = (t: number): Spot => [
    tip[0] + (top[0] - tip[0]) * t,
    tip[1] + (top[1] - tip[1]) * t,
    tip[2] + (top[2] - tip[2]) * t,
  ];
  kit.pipe([tip, top], 0.0075, 0x2c2c30, METAL);
  const cloth = new THREE.LatheGeometry(
    [
      [0.006, 0],
      [0.02, 0.06],
      [0.04, 0.34],
      [0.034, 0.52],
      [0.014, 0.58],
    ].map(([r, y]) => new THREE.Vector2(r, y)),
    9
  );
  const lean = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(top[0] - tip[0], top[1] - tip[1], top[2] - tip[2]).normalize()
  );
  const placed = new THREE.Matrix4().compose(new THREE.Vector3(...along(0.08)), lean, new THREE.Vector3(1, 1, 1));
  kit.painted(coloured(cloth, 0x17233d).applyMatrix4(placed), { ground: 'cloth', gloss: 0.12 });
  const crook = [0, 0.5, 1, 1.5, 2, 2.5, 3].map(
    (turn): Spot => [top[0] - 0.035 + Math.cos(turn) * 0.035, top[1] + Math.sin(turn) * 0.045, top[2]]
  );
  kit.pipe(crook, 0.0125, 0x8a5a2c, WOOD, 7, 2);
}

export function furnish(kit: TubeKit, room: Room) {
  const sheets = new Sheets(room);
  const { half, floor, front, back } = room;
  const scale = 0.79;
  for (const [i, which] of [0, 1, 2].entries()) {
    const z = -0.78 - i * 0.92;
    frame(kit, room, -1, [2.01, z], [POSTER.width * scale, POSTER.height * scale]);
    sheets.poster(which, -1, 2.01, z, scale);
  }
  frame(kit, room, 1, [2.02, -1.96], [1.36, 0.84]);
  sheets.wall('lines', 1, 2.02, -1.96, 0.022);
  sheets.wall('lost', 1, 1.96, -2.88, 0.008);

  bench(kit, room);
  cabinet(kit, room, -1, 0x23573f, SWEETS);
  sheets.wall('sweets', -1, floor + 0.07 + SWEETS.tall / 2, SWEETS.z, SWEETS.deep + 0.003);
  cabinet(kit, room, 1, 0x8f2620, TICKETS);
  sheets.wall('tickets', 1, floor + 0.07 + TICKETS.tall / 2, TICKETS.z, TICKETS.deep + 0.003);
  kit.block([0.07, 0.03, 0.26], BRASS, [half - TICKETS.deep - 0.03, floor + 0.7, TICKETS.z], METAL);
  clock(kit, room, sheets);
  radiator(kit, room);
  chalkboard(kit, room, sheets);

  sheets.floor('mat', 0, front - 0.36, 0, 0.022);
  kit.box([1.54, 0.016, 0.66], 0x1b1712, [0, floor + 0.012, front - 0.36]);
  for (const [x, z, turn] of [
    [0.72, -1.2, 0.5],
    [0.95, -2.62, 2.1],
    [-0.86, -2.72, -0.7],
    [-0.35, -1.62, 1.2],
    [1.06, -1.02, 2.8],
    [0.5, -1.9, 4.1],
  ])
    sheets.floor('litter', x, z, turn, 0.009);

  const paper = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
  paper
    .premultiply(new THREE.Matrix4().makeRotationY(1.35))
    .setPosition(-half + 0.24, floor + BENCH.seat + 0.022, -1.92);
  sheets.add('news', paper);
  umbrella(kit, room);
  pigeon(kit, floor, [-0.92, -0.98], 2.3);

  const out = new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0, 2.58, front - 0.03);
  sheets.add('stairs', new THREE.Matrix4().makeTranslation(0, 2.475, back + 0.05));
  kit.box([0.88, 0.13, 0.02], IRON, [0, 2.475, back + 0.035]);

  const joined = (parts: THREE.BufferGeometry[]) => {
    const made = mergeGeometries(parts);
    for (const part of parts) part.dispose();
    return made;
  };
  const wayOut = hallPrints.printSheet('wayOut').applyMatrix4(out);
  return { prints: joined(sheets.prints), posters: joined(sheets.posters), wayOut };
}
