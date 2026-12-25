import * as THREE from 'three';
import type { ShowKit } from '../panem-vehicles';
import type { Point } from '../street-kit';
import { leaningRaccoon, sternGoose } from './vehicle-critters';
import { placed } from './vehicle-prints';

const WHITE = 0xf6f3ea;
const GREEN = 0x1f5b45;
const BOOT = 0x7a2a24;
const DECK = 0x9b7a52;
const DARK = 0x20262a;
const GLASS = 0x22333d;
const BUFF = 0xe9c873;
const ORANGE = 0xe8622c;
const STEEL = 0xaab3b7;

const LONG = 3.95;
const WIDE = 1.5;
export const MAIN = 0.86;
export const HOUSE = { half: 1.12, long: 2.6, top: 2.0 } as const;
export const UPPER = { y: 2.08, half: 1.34, long: 3.05, rail: 0.52 } as const;
const PILOT = 2.1;

function halfWidth(along: number, up: number) {
  const share = Math.min(1, Math.abs(along));
  return WIDE * (0.82 + 0.18 * up) * (1 - share ** (2.6 + up * 1.4)) ** 0.62;
}

const sheer = (z: number) => 0.2 * (Math.abs(z) / LONG) ** 2.4;

function side(
  kit: ShowKit,
  colour: number,
  [low, high]: readonly [number, number],
  rows: number,
  lift = 0,
  finish: 'lacquer' | 'satin' = 'lacquer'
) {
  const steps = kit.fine ? 30 : 12;
  const position: number[] = [];
  const index: number[] = [];
  for (const way of [-1, 1]) {
    const base = position.length / 3;
    for (let r = 0; r <= rows; r++) {
      const y = low + ((high - low) * r) / rows;
      const up = THREE.MathUtils.clamp((y + 0.35) / 1.3, 0, 1);
      for (let i = 0; i <= steps; i++) {
        const turn = (i / steps - 0.5) * Math.PI;
        const along = Math.sin(turn);
        const z = along * LONG * (0.95 + 0.05 * up);
        position.push(way * (halfWidth(along, up) + lift), y + sheer(z) * up, z * (1 + lift / LONG));
      }
    }
    for (let r = 0; r < rows; r++) {
      for (let i = 0; i < steps; i++) {
        const a = base + r * (steps + 1) + i;
        const [b, c, d] = [a + 1, a + steps + 1, a + steps + 2];
        index.push(...(way > 0 ? [a, c, b, b, c, d] : [a, b, c, b, d, c]));
      }
    }
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  made.setIndex(index);
  made.computeVertexNormals();
  kit.put(finish, colour, made);
}

function deck(kit: ShowKit) {
  const steps = kit.fine ? 16 : 8;
  const plan = new THREE.Shape();
  for (const way of [1, -1]) {
    for (let i = 0; i <= steps; i++) {
      const along = way * (i / steps - 0.5) * 2;
      const [x, z] = [way * halfWidth(along, 0.85) * 0.97, along * LONG * 0.97];
      if (way > 0 && i === 0) plan.moveTo(x, z);
      else plan.lineTo(x, z);
    }
  }
  kit.put('satin', DECK, new THREE.ShapeGeometry(plan).rotateX(Math.PI / 2), [0, MAIN - 0.12, 0]);
}

function hull(kit: ShowKit) {
  side(kit, BOOT, [-0.35, 0.12], 1, 0, 'satin');
  side(kit, WHITE, [0.12, 1.06], kit.fine ? 4 : 2);
  side(kit, GREEN, [0.7, 0.86], 1, 0.02);
  side(kit, GREEN, [1.03, 1.1], 1, 0.03);
  deck(kit);
  for (const end of [-1, 1]) {
    kit.rod('lacquer', GREEN, [0, 0.1, end * LONG * 0.965], [0, 1.32, end * LONG * 1.012], 0.05);
    for (const x of [-0.5, 0, 0.5]) {
      if (!kit.fine && x) continue;
      kit.ball('satin', DARK, [x, 0.42, end * (LONG - 0.03 - x * x * 0.55)], [0.17, 0.2, 0.12]);
    }
  }
}

function house(kit: ShowKit) {
  const { half, long, top } = HOUSE;
  const tall = top - MAIN + 0.12;
  kit.box('lacquer', WHITE, [half * 2, tall, long * 2], [0, MAIN - 0.12 + tall / 2, 0], undefined, 0.12);
  kit.box('lacquer', GREEN, [half * 2 + 0.03, 0.05, long * 2 + 0.03], [0, 1.16, 0], undefined, 0.015);
  const { y, half: wide, long: reach } = UPPER;
  kit.box('lacquer', WHITE, [wide * 2, 0.1, reach * 2], [0, y - 0.02, 0], undefined, 0.04);
  kit.box('lacquer', GREEN, [wide * 2 + 0.04, 0.045, reach * 2 + 0.04], [0, y - 0.03, 0], undefined, 0.015);
  kit.box('satin', DECK, [wide * 2 - 0.12, 0.02, reach * 2 - 0.12], [0, y + 0.032, 0], undefined, 0);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1])
      kit.rod('satin', GREEN, [sx * 1.02, MAIN - 0.1, sz * 2.86], [sx * 1.02, y, sz * 2.86], 0.035);
  }
}

function railing(kit: ShowKit) {
  const { y, half, long, rail } = UPPER;
  const [x, z] = [half - 0.05, long - 0.05];
  const corners: Point[] = [
    [-x, y, -z],
    [x, y, -z],
    [x, y, z],
    [-x, y, z],
  ];
  corners.forEach((from, i) => {
    const to = corners[(i + 1) % 4];
    const span = Math.hypot(to[0] - from[0], to[2] - from[2]);
    const posts = Math.max(2, Math.round(span / (kit.fine ? 0.44 : 1.3)));
    const spot = (t: number, up: number): Point => [
      from[0] + (to[0] - from[0]) * t,
      y + up,
      from[2] + (to[2] - from[2]) * t,
    ];
    for (let k = 0; k < posts; k++) kit.rod('satin', WHITE, spot(k / posts, 0), spot(k / posts, rail), 0.016);
    kit.rod('satin', GREEN, spot(0, rail), spot(1, rail), 0.032);
    for (const up of kit.fine ? [0.18, 0.35] : [0.26]) kit.thread(WHITE, spot(0, up), spot(1, up), 0.012);
  });
  for (const way of [-1, 1]) {
    for (const along of [-1.55, 1.55]) {
      const at: Point = [way * (half + 0.03), y + 0.28, along];
      const around = kit.fine ? 20 : 8;
      kit.put('satin', ORANGE, new THREE.TorusGeometry(0.2, 0.058, kit.fine ? 7 : 3, around).rotateY(Math.PI / 2), at);
      for (const turn of kit.fine ? [0, 1, 2, 3] : []) {
        const angle = (turn * Math.PI) / 2 + Math.PI / 4;
        const bit: Point = [at[0], at[1] + Math.cos(angle) * 0.2, at[2] + Math.sin(angle) * 0.2];
        kit.box('satin', WHITE, [0.13, 0.13, 0.07], bit, [angle, 0, 0], 0);
      }
    }
  }
}

function pilotHouse(kit: ShowKit, end: 1 | -1) {
  const { y } = UPPER;
  const z = end * PILOT;
  kit.box('lacquer', WHITE, [1.14, 0.5, 0.94], [0, y + 0.27, z], undefined, 0.05);
  kit.box('lacquer', GLASS, [1.06, 0.42, 0.86], [0, y + 0.72, z], undefined, 0);
  for (const sx of [-0.54, 0, 0.54]) {
    for (const sz of [-0.44, 0.44]) kit.box('lacquer', WHITE, [0.07, 0.46, 0.07], [sx, y + 0.72, z + sz], undefined, 0);
  }
  for (const sx of [-0.54, 0.54]) kit.box('lacquer', WHITE, [0.07, 0.46, 0.06], [sx, y + 0.72, z], undefined, 0);
  kit.box('lacquer', GREEN, [1.32, 0.08, 1.12], [0, y + 0.98, z], undefined, 0.03);
  kit.rod('satin', DARK, [0, y + 1.0, z], [0, y + 1.62, z], 0.02);
  kit.ball('glow', 0xffffff, [0, y + 1.66, z], 0.055);
}

function funnel(kit: ShowKit) {
  const { y } = UPPER;
  const pipe = (radius: number, tall: number) => new THREE.CylinderGeometry(radius, radius, tall, kit.fine ? 22 : 10);
  kit.put('lacquer', BUFF, pipe(0.32, 1.1), [0, y + 0.56, 0], [0, 0, 0], [1, 1, 1.25]);
  kit.put('lacquer', GREEN, pipe(0.33, 0.22), [0, y + 0.86, 0], [0, 0, 0], [1, 1, 1.25]);
  kit.put('satin', DARK, pipe(0.335, 0.24), [0, y + 1.22, 0], [0, 0, 0], [1, 1, 1.25]);
  for (const side of [-1, 1]) {
    kit.box('satin', GREEN, [0.34, 0.06, 1.5], [side * 0.82, y + 0.3, 0], undefined, 0.015);
    for (const dz of [-0.6, 0.6])
      kit.box('metal', STEEL, [0.26, 0.24, 0.05], [side * 0.82, y + 0.15, dz], undefined, 0);
  }
}

function festoon(kit: ShowKit) {
  const top = UPPER.y + 1.6;
  const bulbs = kit.fine ? 15 : 7;
  const spot = (t: number): Point => [0, top - Math.sin(t * Math.PI) * 0.16, (t - 0.5) * 2 * PILOT];
  for (let i = 0; i < bulbs - 1; i++) kit.thread(DARK, spot(i / (bulbs - 1)), spot((i + 1) / (bulbs - 1)), 0.009);
  for (let i = 1; i < bulbs - 1; i++) {
    const [x, y, z] = spot(i / (bulbs - 1));
    kit.put('glow', 0xffffff, new THREE.IcosahedronGeometry(0.042, 0), [x, y - 0.045, z]);
  }
}

const GOOSE: Point = [0.72, UPPER.y + UPPER.rail + 0.02, 0.05 - UPPER.long];

export function ferryBody(kit: ShowKit) {
  hull(kit);
  house(kit);
  railing(kit);
  pilotHouse(kit, 1);
  pilotHouse(kit, -1);
  funnel(kit);
  festoon(kit);
  placed(kit, GOOSE, [0, Math.PI - 0.7, 0], sternGoose, 1.25);
  for (const way of kit.fine ? [-1, 1] : [1])
    placed(kit, [way * UPPER.half, UPPER.y + UPPER.rail, way * 0.5], [0, (way * Math.PI) / 2, 0], leaningRaccoon);
}
