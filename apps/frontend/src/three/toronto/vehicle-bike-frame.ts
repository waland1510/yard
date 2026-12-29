import * as THREE from 'three';
import type { Finish, ShowKit } from '../panem-vehicles';
import type { Point } from '../street-kit';
import type { Drawn, Pivot } from './vehicle-bike-rig';

export const TEAL = 0x1b8389;
export const CREAM = 0xf4ead2;
export const MUSTARD = 0xe5a92f;
export const HIDE = 0x6b4128;
export const CHROME = 0xc3c9cc;
export const RUBBER = 0x1b1c1e;

export const RADIUS = 0.34;
export const REAR = -0.54;
const FRONT = 0.58;
export const CRANK: Point = [0, 0.3, -0.06];
export const HEAD: Point = [0, 0.84, 0.4];
export const BARS: Point = [0, 1.15, 0.335];
export const STEERER = new THREE.Vector3(0, BARS[1] - 0.72, BARS[2] - 0.445).normalize();
export const GRIP: readonly [Point, Point] = [
  [0.35, 1.18, 0.12],
  [0.246, 1.195, 0.2],
];
export const SADDLE = 0.94;
export const BASKET = { y: 0.86, z: 0.68, tall: 0.24, half: 0.19 } as const;

export const PEDAL = { out: 0.15, up: -0.1, ahead: 0.115 } as const;
const pedalOn = (side: number): Point => [side * PEDAL.out, CRANK[1] + side * PEDAL.up, CRANK[2] + side * PEDAL.ahead];

export type BikeJoint = 'frame' | 'front' | 'frontWheel' | 'rearWheel' | 'crank' | 'leftPedal' | 'rightPedal' | 'prop';
export const PIVOTS: Readonly<Record<BikeJoint, Pivot<BikeJoint>>> = {
  frame: { at: [0, 0, 0] },
  front: { at: HEAD, on: 'frame' },
  frontWheel: { at: [0, RADIUS, FRONT], on: 'front' },
  rearWheel: { at: [0, RADIUS, REAR], on: 'frame' },
  crank: { at: CRANK, on: 'frame' },
  leftPedal: { at: pedalOn(1), on: 'crank' },
  rightPedal: { at: pedalOn(-1), on: 'crank' },
  prop: { at: [0.05, 0.28, -0.12], on: 'frame' },
};

export interface BikeLook {
  pedals: 0 | 1 | 2;
  near?: boolean;
}

const vec = (at: Point) => new THREE.Vector3(...at);

export function pipe(
  kit: ShowKit,
  finish: Finish,
  colour: number,
  points: readonly Point[],
  radius: number,
  near = true
) {
  if (!near || !kit.fine) return kit.tube(finish, colour, points, radius);
  const path = new THREE.CatmullRomCurve3(points.map(vec));
  return kit.put(
    finish,
    colour,
    new THREE.TubeGeometry(path, points.length * 4, radius, radius > 0.03 ? 12 : radius > 0.01 ? 9 : 5)
  );
}

export function bar(kit: ShowKit, finish: Finish, colour: number, from: Point, to: Point, radius: number, near = true) {
  if (!near || !kit.fine) return kit.rod(finish, colour, from, to, radius);
  const run = vec(to).sub(vec(from));
  const rod = new THREE.CylinderGeometry(radius, radius, run.length(), radius > 0.03 ? 14 : 10);
  rod.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), run.normalize()));
  return kit.put(finish, colour, rod, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2]);
}

const mirrored = ([x, y, z]: Point): Point => [-x, y, z];

function wheel(kit: ShowKit, z: number, near: boolean) {
  const { fine } = kit;
  const around = near ? (fine ? 40 : 18) : fine ? 22 : 12;
  const at: Point = [0, RADIUS, z];
  const ring = (radius: number, tube: number, sides: number) =>
    new THREE.TorusGeometry(radius, tube, sides, around).rotateY(Math.PI / 2);
  kit.put('satin', RUBBER, ring(RADIUS - 0.022, 0.024, fine ? (near ? 8 : 6) : 3), at);
  if (fine) kit.put('metal', CHROME, ring(RADIUS - 0.052, 0.012, 4), at);
  const spokes = fine ? (near ? 28 : 10) : 5;
  for (let i = 0; i < spokes; i++) {
    const turn = (i / spokes) * Math.PI * 2;
    const [dy, dz] = [Math.cos(turn) * (RADIUS - 0.05), Math.sin(turn) * (RADIUS - 0.05)];
    const radius = fine ? (near ? 0.0022 : 0.0035) : 0.006;
    kit.thread(CHROME, [i % 2 ? 0.03 : -0.03, RADIUS, z], [0, RADIUS + dy, z + dz], radius);
  }
  bar(kit, 'metal', CHROME, [-0.06, RADIUS, z], [0.06, RADIUS, z], 0.028, near);
  if (!near) return;
  for (const [turn, colour] of [
    [0.9, 0xff8a1c],
    [0.9 + Math.PI, 0xff8a1c],
  ])
    kit.box(
      'lacquer',
      colour,
      [0.022, 0.026, 0.07],
      [0, RADIUS + Math.cos(turn) * 0.2, z + Math.sin(turn) * 0.2],
      [-turn, 0, 0],
      0
    );
}

function guard(kit: ShowKit, z: number, near: boolean) {
  const behind = z < 0;
  const [radius, sides] = [RADIUS + 0.03, kit.fine ? (near ? 26 : 16) : 8];
  const [from, over] = [Math.PI * (behind ? 0.3 : 0.26), Math.PI * (behind ? 0.76 : 0.64)];
  const sheet = new THREE.CylinderGeometry(radius, radius, 0.075, sides, 1, true, from, over).rotateZ(Math.PI / 2);
  kit.put('lacquer', CREAM, sheet, [0, RADIUS, z]);
}

function frame(kit: ShowKit, near: boolean) {
  const { fine } = kit;
  const seat: Point = [0, 0.7, -0.215];
  const axle: Point = [0, RADIUS, REAR];
  pipe(
    kit,
    'lacquer',
    TEAL,
    [HEAD, [0, 0.62, 0.3], [0, 0.4, 0.14], CRANK, [0, 0.3, -0.3], axle],
    fine ? 0.036 : 0.042,
    near
  );
  bar(kit, 'lacquer', TEAL, CRANK, seat, 0.028, near);
  bar(kit, 'lacquer', TEAL, [0, 0.72, 0.445], HEAD, 0.034, near);
  for (const side of [-1, 1])
    bar(kit, 'lacquer', TEAL, [side * 0.02, 0.62, -0.2], [side * 0.05, RADIUS, REAR], 0.013, near);
  bar(kit, 'metal', CHROME, seat, [0, SADDLE - 0.08, -0.265], 0.016, near);
  const hide = (at: Point, size: Point) =>
    near && fine
      ? kit.put('satin', HIDE, new THREE.SphereGeometry(1, 20, 12), at, [0, 0, 0], size)
      : kit.ball('satin', HIDE, at, size);
  hide([0, SADDLE - 0.045, -0.33], [0.11, 0.045, 0.12]);
  hide([0, SADDLE - 0.05, -0.2], [0.045, 0.032, 0.12]);
  guard(kit, REAR, near);
  kit.box('lacquer', CREAM, [0.022, 0.1, 0.56], [-0.075, 0.32, -0.29], [-0.06, 0, 0], 0.01);
  kit.ball('lacquer', 0xe02a1c, [0, 0.62, REAR - 0.3], [0.036, 0.036, 0.024]);
}

function basket(kit: ShowKit) {
  const { fine } = kit;
  const { y, z, tall, half } = BASKET;
  const tub = new THREE.CylinderGeometry(half * 1.42, half * 1.2, tall, 4, 1, true).rotateY(Math.PI / 4);
  kit.put('lacquer', MUSTARD, tub, [0, y + tall / 2, z], [0, 0, 0], [1, 1, 0.8]);
  kit.box('satin', 0x8a6420, [half * 1.7, 0.02, half * 1.36], [0, y + 0.01, z], undefined, 0);
  if (!fine) return;
  const [w, d] = [half * 1.01, half * 0.81];
  const rim: Point[] = [
    [-w, y + tall, z - d],
    [w, y + tall, z - d],
    [w, y + tall, z + d],
    [-w, y + tall, z + d],
  ];
  rim.forEach((from, i) => {
    kit.rod('metal', CHROME, from, rim[(i + 1) % 4], 0.012);
  });
}

function front(kit: ShowKit, near: boolean) {
  const [end, joint] = GRIP;
  for (const side of [-1, 1])
    bar(kit, 'lacquer', TEAL, [side * 0.045, 0.74, 0.44], [side * 0.05, RADIUS, FRONT], 0.016, near);
  bar(kit, 'metal', CHROME, HEAD, BARS, near ? 0.019 : 0.018, near);
  const half: readonly Point[] = [end, joint, [0.15, 1.18, 0.305]];
  pipe(kit, 'metal', CHROME, [...half, BARS, ...half.map(mirrored).reverse()], 0.014, near);
  for (const [from, to] of [GRIP, GRIP.map(mirrored)]) bar(kit, 'satin', HIDE, from, to, 0.022, near);
  if (kit.fine && !near) kit.ball('metal', MUSTARD, [-0.15, 1.2, 0.3], [0.035, 0.028, 0.035]);
  guard(kit, FRONT, near);
  basket(kit);
  kit.ball('glow', 0xffffff, [0, BASKET.y - 0.05, BASKET.z + 0.13], [0.045, 0.045, 0.03]);
}

function crank(kit: ShowKit, near: boolean) {
  const plate = new THREE.CylinderGeometry(0.1, 0.1, 0.024, kit.fine ? (near ? 28 : 18) : 8).rotateZ(Math.PI / 2);
  kit.put('lacquer', CREAM, plate, [-0.075, CRANK[1], CRANK[2]]);
  bar(kit, 'metal', CHROME, [-0.1, CRANK[1], CRANK[2]], [0.1, CRANK[1], CRANK[2]], 0.02, near);
  for (const side of [-1, 1]) {
    const [, y, z] = pedalOn(side);
    bar(kit, 'metal', CHROME, [side * 0.1, CRANK[1], CRANK[2]], [side * 0.1, y, z], 0.013, near);
  }
}

const pedal = (side: number) => (kit: ShowKit) => {
  const [x, y, z] = pedalOn(side);
  kit.box('satin', RUBBER, [0.09, 0.024, 0.085], [x, y, z], undefined, 0);
};

export function bikeParts({ pedals, near = false }: BikeLook): Drawn<BikeJoint> {
  return {
    frame: (kit) => frame(kit, near),
    front: (kit) => front(kit, near),
    frontWheel: (kit) => wheel(kit, FRONT, near),
    rearWheel: (kit) => wheel(kit, REAR, near),
    crank: (kit) => crank(kit, near),
    ...(pedals > 0 && { rightPedal: pedal(-1) }),
    ...(pedals > 1 && { leftPedal: pedal(1) }),
    ...(near && {
      prop: (kit: ShowKit) => {
        bar(kit, 'metal', CHROME, [0.05, 0.28, -0.12], [0.17, 0.006, -0.22], 0.011);
        kit.box('satin', RUBBER, [0.045, 0.014, 0.03], [0.175, 0.007, -0.222], undefined, 0);
      },
    }),
  };
}

/** Faces +z, wheels on the ground. */
export function cityBike(kit: ShowKit, look: BikeLook) {
  for (const draw of Object.values(bikeParts(look))) draw(kit);
}
