import * as THREE from 'three';
import type { ShowKit } from '../panem-vehicles';
import type { Point } from '../street-kit';

export const TEAL = 0x1b8389;
export const CREAM = 0xf4ead2;
const MUSTARD = 0xe5a92f;
const RUBBER = 0x1b1c1e;
const HIDE = 0x6b4128;
const CHROME = 0xc3c9cc;

const RADIUS = 0.34;
const REAR = -0.54;
const FRONT = 0.58;
const CRANK: Point = [0, 0.3, -0.06];
const HEAD: Point = [0, 0.84, 0.4];
const BARS: Point = [0, 1.08, 0.32];

export interface BikeLook {
  pedals: 0 | 1 | 2;
  near?: boolean;
}

function wheel(kit: ShowKit, z: number, near: boolean) {
  const { fine } = kit;
  const around = near ? (fine ? 34 : 18) : fine ? 22 : 12;
  const at: Point = [0, RADIUS, z];
  const ring = (radius: number, tube: number, sides: number) =>
    new THREE.TorusGeometry(radius, tube, sides, around).rotateY(Math.PI / 2);
  kit.put('satin', RUBBER, ring(RADIUS - 0.022, 0.024, fine ? 6 : 3), at);
  if (fine) kit.put('metal', CHROME, ring(RADIUS - 0.052, 0.012, 4), at);
  const spokes = fine ? (near ? 18 : 10) : 5;
  for (let i = 0; i < spokes; i++) {
    const turn = (i / spokes) * Math.PI * 2;
    const [dy, dz] = [Math.cos(turn) * (RADIUS - 0.05), Math.sin(turn) * (RADIUS - 0.05)];
    kit.thread(CHROME, [i % 2 ? 0.03 : -0.03, RADIUS, z], [0, RADIUS + dy, z + dz], fine ? 0.0035 : 0.006);
  }
  kit.rod('metal', CHROME, [-0.06, RADIUS, z], [0.06, RADIUS, z], 0.028);
  const guard = new THREE.CylinderGeometry(
    RADIUS + 0.03,
    RADIUS + 0.03,
    0.075,
    fine ? 16 : 8,
    1,
    true,
    Math.PI * (z < 0 ? 0.3 : 0.26),
    Math.PI * (z < 0 ? 0.76 : 0.64)
  ).rotateZ(Math.PI / 2);
  kit.put('lacquer', CREAM, guard, at);
}

function frame(kit: ShowKit) {
  const { fine } = kit;
  const seat: Point = [0, 0.78, -0.24];
  kit.tube(
    'lacquer',
    TEAL,
    [HEAD, [0, 0.62, 0.3], [0, 0.4, 0.14], CRANK, [0, 0.3, -0.3], [0, RADIUS, REAR]],
    fine ? 0.036 : 0.042
  );
  kit.rod('lacquer', TEAL, CRANK, seat, 0.028);
  for (const side of [-1, 1]) {
    kit.rod('lacquer', TEAL, [side * 0.02, 0.7, -0.22], [side * 0.05, RADIUS, REAR], 0.013);
    kit.rod('lacquer', TEAL, [side * 0.045, 0.74, 0.44], [side * 0.05, RADIUS, FRONT], 0.016);
  }
  kit.rod('lacquer', TEAL, [0, 0.72, 0.445], HEAD, 0.034);
  kit.rod('metal', CHROME, seat, [0, 0.95, -0.29], 0.016);
  kit.ball('satin', HIDE, [0, 0.99, -0.33], [0.11, 0.045, 0.12]);
  kit.ball('satin', HIDE, [0, 0.985, -0.2], [0.045, 0.032, 0.12]);
  kit.rod('metal', CHROME, HEAD, BARS, 0.018);
  kit.tube(
    'metal',
    CHROME,
    [
      [-0.3, 1.1, 0.1],
      [-0.27, 1.13, 0.26],
      [-0.1, 1.09, 0.33],
      [0.1, 1.09, 0.33],
      [0.27, 1.13, 0.26],
      [0.3, 1.1, 0.1],
    ],
    0.014
  );
  for (const side of [-1, 1]) kit.rod('satin', HIDE, [side * 0.3, 1.1, 0.02], [side * 0.292, 1.115, 0.16], 0.022);
  if (fine) kit.ball('metal', MUSTARD, [0.14, 1.135, 0.32], [0.035, 0.028, 0.035]);
}

function basket(kit: ShowKit) {
  const { fine } = kit;
  const [y, z, tall, half] = [0.86, 0.68, 0.24, 0.19];
  const tub = new THREE.CylinderGeometry(half * 1.42, half * 1.2, tall, 4, 1, true).rotateY(Math.PI / 4);
  kit.put('lacquer', MUSTARD, tub, [0, y + tall / 2, z], [0, 0, 0], [1, 1, 0.8]);
  kit.box('satin', 0x8a6420, [half * 1.7, 0.02, half * 1.36], [0, y + 0.01, z], undefined, 0);
  if (fine) {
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
  kit.ball('glow', 0xffffff, [0, y - 0.05, z + 0.13], [0.045, 0.045, 0.03]);
}

function drive(kit: ShowKit, { pedals }: BikeLook) {
  const side = -0.075;
  kit.box('lacquer', CREAM, [0.022, 0.1, 0.56], [side, 0.32, -0.29], [-0.06, 0, 0], 0.01);
  const plate = new THREE.CylinderGeometry(0.1, 0.1, 0.024, kit.fine ? 18 : 8).rotateZ(Math.PI / 2);
  kit.put('lacquer', CREAM, plate, [side, CRANK[1], CRANK[2]]);
  kit.rod('metal', CHROME, [-0.1, CRANK[1], CRANK[2]], [0.1, CRANK[1], CRANK[2]], 0.02);
  for (let i = 0; i < 2; i++) {
    const way = i ? 1 : -1;
    const foot: Point = [way * 0.1, CRANK[1] - way * 0.12, CRANK[2] + way * 0.11];
    kit.rod('metal', CHROME, [way * 0.1, CRANK[1], CRANK[2]], foot, 0.013);
    if (i < pedals) kit.box('satin', RUBBER, [0.09, 0.024, 0.085], [way * 0.15, foot[1], foot[2]], undefined, 0);
  }
  kit.ball('lacquer', 0xe02a1c, [0, 0.62, REAR - 0.3], [0.036, 0.036, 0.024]);
}

/** Faces +z, wheels on the ground. */
export function cityBike(kit: ShowKit, look: BikeLook) {
  for (const z of [REAR, FRONT]) wheel(kit, z, Boolean(look.near));
  frame(kit);
  basket(kit);
  drive(kit, look);
}
