import * as THREE from 'three';
import type { ShowKit } from '../panem-vehicles';
import type { Point } from '../street-kit';
import { block, type Entrance, type Room } from '../vehicle-kit';
import { every } from '../vehicle-shell';
import { paradePrints } from './room-parade-prints';
import { CAR, FLOOR, FLUTES, grip, REACH, STEPS, sheet, shell, WALL } from './room-sunwheel-plan';

const SIDES = [1, -1] as const;
const QUARTER = Math.PI / 2;
const VELVET = 0xa92c3a;
const LINING = 0xf1e2c4;
const GOLD = 0xe2b04c;
const COPPER = 0xd98a52;
const SAFFRON = 0xf0a32e;
const WALNUT = 0x5b3521;
const TEAL = 0x17786f;

/** `OVER` must be higher than anybody jumps, or they leave over the rail. */
const [LOW, OVER] = [0.7, 3.4];
const TAIL = -1.72;
const SILK = { from: 0.38, to: 0.6, low: 1.65 };

const halfAt = (z: number) => WALL.half * Math.sqrt(Math.max(0, 1 - ((z - CAR.z) / WALL.deep) ** 2));
const sides = every(-1.5, -0.6, 0.1).flatMap((z) =>
  SIDES.map((side) => block(side * halfAt(z + 0.05), LOW, z, side * 1.2, OVER, z + 0.1))
);

export const SUNWHEEL_ROOM: Room = {
  bounds: block(-0.62, -0.2, STEPS[1].z0, 0.62, OVER, -0.3),
  solids: [
    block(-0.46, 0, -1.69, 0.46, FLOOR, -0.4),
    ...STEPS.map(({ y, z0, z1 }) => block(-0.35, 0, z0, 0.35, y, z1)),
    block(-0.62, -0.1, STEPS[1].z0, 0.62, 0, -1.69),
    ...sides,
    block(-1.2, LOW, -0.5, 1.2, OVER, -0.2),
  ],
  apron: SIDES.map((side) => block(side * SILK.from, SILK.low, TAIL - 0.75, side * SILK.to, OVER, TAIL + 0.2)),
  gates: [block(-0.6, LOW, TAIL, 0.6, OVER, -1.57), block(-0.62, 0, STEPS[1].z0 - 0.1, 0.62, OVER, TAIL)],
  gait: 'road',
};

const eye = (x: number, floor: number, z: number) => new THREE.Vector3(x, floor + 1.7, z);

export const SUNWHEEL_ENTRANCE: Entrance = {
  way: ({ x, z }) => [...(z < TAIL ? [] : [eye(x < 0 ? -1.7 : 1.7, 0, -2.4)]), eye(0, 0, -2.65)],
  inside: () => [eye(0, STEPS[0].y, -1.85), eye(0, FLOOR, -1.45), eye(0, FLOOR, -1.08)],
  solids: [block(-0.95, 0, -1.7, 0.95, 2.6, 2.3)],
};

const strip = ([low, high]: readonly [number, number], inset: number, across = FLUTES * 4) =>
  sheet(across, 1, (u, v) => shell(-REACH + u * REACH * 2, low + v * (high - low), inset));

function bead(kit: ShowKit, up: number, inset: number, radius: number) {
  const points = Array.from({ length: 28 }, (_, i) => shell(-REACH + (i / 27) * REACH * 2, up, inset));
  kit.tube('metal', GOLD, points, radius);
}

function padding(kit: ShowKit) {
  kit.put('satin', WALNUT, strip([0.04, 0.24], 0.056));
  bead(kit, 0.25, 0.066, 0.011);
  bead(kit, 0.9, 0.066, 0.009);
  const wide = (REACH * 2) / FLUTES;
  const [low, high] = [0.28, 0.87];
  for (let i = 0; i < FLUTES; i++) {
    const turn = -REACH + (i + 0.5) * wide;
    const cushion = sheet(6, 6, (u, v) => {
      const swell = Math.sqrt((1 - Math.abs(u * 2 - 1) ** 3) * (1 - Math.abs(v * 2 - 1) ** 4));
      const button = Math.exp(-(((u - 0.5) * wide * 0.58) ** 2 + ((v - 0.5) * 0.6) ** 2) / 0.0022);
      return shell(turn + (u - 0.5) * wide * 0.94, low + v * (high - low), 0.052 + swell * 0.075 - button * 0.05);
    });
    kit.put('satin', i % 2 ? VELVET : 0xb8343f, cushion);
    kit.ball('metal', GOLD, shell(turn, (low + high) / 2, 0.1), 0.012);
  }
}

function rail(kit: ShowKit) {
  const [from, to] = [-1.62, 1.62];
  const along = (a: number, b: number, count: number) =>
    Array.from({ length: count + 1 }, (_, i) => grip(a + ((b - a) * i) / count));
  kit.tube('metal', GOLD, along(from, to, 26), 0.016);
  const holds = 4;
  for (let i = 0; i < holds; i++) {
    const [a, b] = [i, i + 1].map((k) => from + 0.06 + ((to - from - 0.12) * k) / holds);
    kit.tube('satin', 0x8f2230, along(a + 0.07, b - 0.07, 12), 0.027);
  }
  for (let i = 0; i <= holds; i++) {
    const turn = from + 0.06 + ((to - from - 0.12) * i) / holds;
    kit.ball('metal', GOLD, grip(turn), 0.03);
    kit.rod('metal', GOLD, grip(turn), shell(turn, 0.8, 0.04), 0.011);
  }
}

function rug(kit: ShowKit) {
  const [y, z] = [FLOOR + 0.002, -1.2];
  const flat = (shape: THREE.BufferGeometry, colour: number, lift: number) =>
    kit.put('satin', colour, shape.rotateX(-QUARTER), [0, y + lift, z]);
  flat(new THREE.CircleGeometry(0.29, 32), TEAL, 0);
  flat(new THREE.RingGeometry(0.27, 0.285, 32), SAFFRON, 0.002);
  const on = (turn: number, reach: number): Point => [Math.sin(turn) * reach, y + 0.003, z + Math.cos(turn) * reach];
  const rays = 16;
  for (let i = 0; i < rays; i++) {
    const turn = (i / rays) * Math.PI * 2;
    kit.leaf(
      'satin',
      i % 2 ? LINING : SAFFRON,
      on(turn - 0.17, 0.12),
      on(turn + 0.17, 0.12),
      on(turn, i % 2 ? 0.2 : 0.25)
    );
  }
  flat(new THREE.CircleGeometry(0.105, 24), SAFFRON, 0.003);
  for (const side of SIDES) kit.box('satin', GOLD, [0.014, 0.006, 0.98], [side * 0.295, y, CAR.z - 0.08], undefined, 0);
  kit.box('metal', GOLD, [0.8, 0.012, 0.035], [0, FLOOR + 0.002, -1.675], undefined, 0);
  for (const { y: top, z0 } of STEPS)
    kit.box('metal', GOLD, [0.7, 0.02, 0.02], [0, top - 0.004, z0 + 0.008], undefined, 0);
}

const hook = (turn: number): Point => shell(turn, 0.97, -0.2);

function provisions(kit: ShowKit) {
  const [bx, by, bz] = hook(0.74);
  kit.put('metal', GOLD, new THREE.CylinderGeometry(0.105, 0.075, 0.15, 14, 1, true), [bx, by, bz]);
  for (const up of [-0.07, 0, 0.075])
    kit.hoop('metal', COPPER, 0.09 + up * 0.2, 0.007, [bx, by + up, bz], [QUARTER, 0, 0]);
  for (let i = 0; i < 26; i++) {
    const [turn, out] = [i * 2.4, 0.088 * Math.sqrt((i + 0.5) / 26)];
    const at: Point = [bx + Math.cos(turn) * out, by + 0.095 - out * 0.35, bz + Math.sin(turn) * out];
    kit.put(
      'satin',
      [0xf6b9c4, 0xc42a48, 0xf6ecd6, 0xe8607c][i % 4],
      new THREE.SphereGeometry(1, 5, 3),
      at,
      [i, i * 1.7, 0],
      [0.03, 0.008, 0.022]
    );
  }
  const [cx, cy, cz] = hook(-0.74);
  const bucket = [
    [0.062, -0.09],
    [0.082, 0.05],
    [0.092, 0.075],
    [0.084, 0.075],
  ].map(([r, up]) => new THREE.Vector2(r, up));
  kit.put('metal', 0xd9dde0, new THREE.LatheGeometry(bucket, 16), [cx, cy, cz]);
  kit.put('satin', 0xe6f2f4, new THREE.CircleGeometry(0.08, 12).rotateX(-QUARTER), [cx, cy + 0.055, cz]);
  for (let i = 0; i < 7; i++) {
    const at: Point = [cx + Math.cos(i * 2.4) * 0.05, cy + 0.062, cz + Math.sin(i * 2.4) * 0.05];
    kit.box('lacquer', 0xdff0f4, [0.03, 0.03, 0.03], at, [i, i * 2, 0], 0);
  }
  const neck: Point = [cx - 0.02, cy + 0.2, cz + 0.045];
  kit.rod('lacquer', 0x1d5a3a, [cx + 0.01, cy - 0.02, cz - 0.02], [cx - 0.006, cy + 0.12, cz + 0.02], 0.036, 0.034);
  kit.rod('lacquer', 0x1d5a3a, [cx - 0.006, cy + 0.12, cz + 0.02], neck, 0.034, 0.014);
  kit.rod('metal', GOLD, neck, [cx - 0.026, cy + 0.26, cz + 0.06], 0.017);
  for (const turn of [0.74, -0.74]) kit.rod('metal', GOLD, shell(turn, 0.98, 0.02), hook(turn), 0.012);
  kit.rod('metal', GOLD, [bx, by + 0.05, bz], [bx, by + 0.19, bz], 0.004);
}

function cape(kit: ShowKit) {
  const drop = [
    [0.42, 0.175],
    [0.8, 0.16],
    [1.03, 0.1],
    [1.085, 0.02],
    [1.0, -0.075],
    [0.62, -0.11],
    [0.26, -0.13],
  ] as const;
  const fold = (lift: number) =>
    sheet(10, drop.length - 1, (u, v) => {
      const [up, inset] = drop[Math.round(v * (drop.length - 1))];
      const hem = Math.abs(v - 0.5) * 2;
      const wave = Math.sin(u * 14) * 0.016 * hem;
      const way = inset > 0.05 ? 1 : -1;
      return shell(-1.72 + (u - 0.5) * (0.42 + hem * 0.16), up - (u - 0.5) * 0.05 * hem, inset + way * (wave + lift));
    });
  kit.put('satin', 0x1f2a4a, fold(0.012));
  kit.put('satin', 0xe2662a, fold(0));
}

function meter(kit: ShowKit, at: THREE.Matrix4) {
  const ring = (colour: number, made: THREE.BufferGeometry) => kit.put('metal', colour, made.applyMatrix4(at));
  ring(GOLD, new THREE.CylinderGeometry(0.092, 0.06, 0.045, 24).rotateX(QUARTER).translate(0, 0, -0.026));
  ring(COPPER, new THREE.TorusGeometry(0.09, 0.011, 7, 24));
}

const METER = new THREE.Matrix4()
  .makeRotationFromEuler(new THREE.Euler(-0.95, Math.PI, 0, 'YXZ'))
  .setPosition(0, 1.585, grip(0)[2] - 0.045);

export function fittings(kit: ShowKit) {
  padding(kit);
  rail(kit);
  rug(kit);
  provisions(kit);
  cape(kit);
  meter(kit, METER);
}

export function paradeSigns(): THREE.BufferGeometry[] {
  const { printed, printSheet } = paradePrints;
  const [, smileY, smileZ] = shell(0, 0.72, 0.19);
  const card = (name: 'petals' | 'bottle', turn: number, up: number, out: number) => {
    const [x, y, z] = hook(turn);
    const facing = turn + Math.PI;
    return printSheet(name)
      .rotateX(-0.45)
      .rotateY(facing)
      .translate(x + Math.sin(facing) * out, y + up, z + Math.cos(facing) * out);
  };
  return [
    printed(new THREE.CircleGeometry(0.083, 26), 'meter').translate(0, 0, 0.002).applyMatrix4(METER),
    printSheet('smile').rotateX(-0.42).rotateY(Math.PI).translate(0, smileY, smileZ),
    printSheet('cape')
      .rotateY(Math.PI)
      .translate(0, 0.325, STEPS[0].z0 + 0.012),
    card('petals', 0.74, 0.2, 0.006),
    card('bottle', -0.74, 0.14, 0.075),
  ];
}
