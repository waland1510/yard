import * as THREE from 'three';
import type { ShowKit } from '../panem-vehicles';
import type { Point } from '../street-kit';
import { AROUND, CAR, cuts, edgeAt, FLANK, FLAT, onBody, ROOF_RINGS, roofBand, sheet } from './vehicle-streetcar-shell';

const RED = 0xa5222b;
const DEEP = 0x6d141c;
const CREAM = 0xf3e6c6;
const GREY = 0x8d8a82;
const DARK = 0x191c20;
const GLASS = 0x1c2a33;
const CHROME = 0xc8cdd0;

export const TRUCKS = [-2.45, 2.45];
export const BLIND = { y: 2.77, face: 4.1 } as const;
const [LOW, HIGH] = [1.52, 2.2];
const PITCH = 0.75;

interface Window {
  at: number;
  wide: number;
  low: number;
  high: number;
  curved?: boolean;
}

const DOORS = [FLANK.far + 2.72, FLANK.far - 0.2];
const DOOR = 0.84;
const inDoor = (at: number) => DOORS.some((door) => Math.abs(door - at) < DOOR / 2 + 0.26);
const flank = (middle: number) =>
  Array.from({ length: 9 }, (_, i): Window => ({ at: middle + (i - 4) * PITCH, wide: 0.62, low: LOW, high: HIGH }));

const CORNER_WINDOW = { wide: 0.84, low: LOW, high: HIGH, curved: true };

export const WINDOWS: readonly Window[] = [
  ...flank(FLANK.near),
  ...flank(FLANK.far).filter(({ at }) => !inDoor(at)),
  { at: FLANK.tail, wide: 0.78, low: LOW, high: HIGH, curved: true },
  { ...CORNER_WINDOW, at: FLANK.tail - 0.95 },
  { ...CORNER_WINDOW, at: FLANK.tail + 0.95 },
];

function wall(kit: ShowKit, colour: number, heights: readonly number[], lift = 0) {
  const stops = roundTrip(kit.fine);
  const position: number[] = [];
  const index: number[] = [];
  for (const y of heights) for (const s of stops) position.push(...onBody(s, y, lift).toArray());
  for (let i = 0; i < heights.length - 1; i++) {
    for (let k = 0; k < stops.length; k++) {
      const [a, b] = [i * stops.length + k, i * stops.length + ((k + 1) % stops.length)];
      index.push(a, b, a + stops.length, b, b + stops.length, a + stops.length);
    }
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  made.setIndex(index);
  made.computeVertexNormals();
  kit.put('lacquer', colour, made);
}

/** Close together round the ends, far apart along the flanks. */
function roundTrip(fine: boolean) {
  const end = AROUND / 4 - FLAT / 2;
  const steps = fine ? 10 : 4;
  const quarter = cuts(0, end, steps);
  return [
    ...quarter,
    ...quarter.map((s) => AROUND / 2 - s).reverse(),
    ...quarter.slice(1).map((s) => AROUND / 2 + s),
    ...quarter
      .slice(1)
      .map((s) => AROUND - s)
      .reverse(),
  ];
}

function hoop(kit: ShowKit, colour: number, y: number, radius: number, lift: number) {
  const stops = roundTrip(kit.fine);
  const points = stops.map((s): Point => onBody(s, y, lift).toArray());
  points.forEach((from, i) => {
    const to = points[(i + 1) % points.length];
    if (kit.fine) kit.rod('metal', colour, from, to, radius);
    else kit.thread(colour, from, to, radius);
  });
}

function shell(kit: ShowKit) {
  const { fine } = kit;
  wall(kit, DEEP, [0.28, 0.44]);
  wall(kit, RED, fine ? [0.44, 0.58, 0.72, 1.34] : [0.44, 0.72, 1.34]);
  wall(kit, CREAM, [1.34, 1.52, 2.2, CAR.eaves]);
  hoop(kit, CHROME, 1.35, 0.022, 0.006);
  const stops = roundTrip(fine);
  kit.put('lacquer', RED, roofBand(0, 2, stops));
  kit.put('satin', GREY, roofBand(2, ROOF_RINGS, stops));
  kit.box('satin', GREY, [0.66, 0.16, 5.6], [0, 3.0, 0], undefined, 0.05);
  for (const z of fine ? [-1.9, 1.0, 1.9] : [])
    kit.box('satin', 0x716e67, [0.86, 0.1, 0.5], [0, 3.06, z], undefined, 0.03);
}

function windows(kit: ShowKit) {
  const { fine } = kit;
  const pane = (at: number, wide: number, low: number, high: number, curve: number, colour = DARK, lift = 0.006) =>
    kit.put('lacquer', colour, sheet([at - wide / 2, at + wide / 2], [low, high], lift, [curve, 1]));
  for (const { at, wide, low, high, curved } of WINDOWS) {
    pane(at, wide + 0.07, low - 0.035, high + 0.035, curved ? (fine ? 5 : 2) : 1, DARK, curved ? 0.028 : 0.006);
    if (curved || !fine) continue;
    kit.put('glow', 0xffffff, sheet([at - wide / 2, at + wide / 2], [2.31, 2.43], 0.01, [1, 1]));
    pane(at, wide, 1.98, 2.0, 1, CHROME, 0.02);
  }
  for (const side of [-1, 1]) {
    pane(side * 0.42, 0.78, 1.5, 2.24, fine ? 5 : 2, GLASS, 0.028);
    pane(side * 1.2, 0.66, 1.5, 2.24, fine ? 5 : 2, GLASS, 0.028);
    const wiper = [onBody(side * 0.3, 1.5, 0.05), onBody(side * 0.62, 2.0, 0.05)].map((p): Point => p.toArray());
    if (fine) kit.rod('satin', DARK, wiper[0], wiper[1], 0.009);
  }
  for (const door of DOORS) {
    pane(door, DOOR, 0.46, 2.3, 1, DEEP, 0.012);
    for (const leaf of [-1, 1]) {
      const at = door + leaf * DOOR * 0.245;
      kit.put('glow', 0xffffff, sheet([at - 0.15, at + 0.15], [0.86, 2.2], 0.02, [1, 1]));
      if (fine) pane(at, 0.3, 1.5, 1.53, 1, DEEP, 0.026);
    }
  }
}

function lampsAndBumpers(kit: ShowKit) {
  const { fine } = kit;
  const round = (at: number, y: number, radius: number, finish: 'glow' | 'lacquer', colour: number) => {
    const { nx, nz } = edgeAt(at);
    const turn: Point = [0, Math.atan2(nx, nz), 0];
    kit.hoop('metal', CHROME, radius, radius * 0.2, onBody(at, y, 0.02).toArray(), turn);
    kit.put(
      finish,
      colour,
      new THREE.SphereGeometry(1, fine ? 14 : 7, fine ? 8 : 4),
      onBody(at, y, 0.01).toArray(),
      turn,
      [radius, radius, radius * 0.45]
    );
  };
  round(0, 1.02, 0.17, 'glow', 0xffffff);
  for (const side of [-1, 1]) {
    round(side * 0.86, 0.98, 0.06, 'lacquer', 0xf0912a);
    round(FLANK.tail + side * 0.72, 1.0, 0.085, 'lacquer', 0xd81f16);
    round(FLANK.tail + side * 0.72, 0.8, 0.055, 'lacquer', 0xf0912a);
  }
  for (const middle of [0, FLANK.tail]) {
    const points = cuts(middle - 1.0, middle + 1.0, fine ? 10 : 4).map((s): Point => onBody(s, 0.48, 0.05).toArray());
    kit.tube('metal', CHROME, points, 0.045);
  }
  for (const end of [-1, 1]) {
    kit.box('satin', DARK, [1.9, 0.37, 0.5], [0, BLIND.y, end * (BLIND.face - 0.24)], undefined, 0.05);
    kit.box('lacquer', RED, [2.0, 0.05, 0.56], [0, BLIND.y + 0.2, end * (BLIND.face - 0.24)], undefined, 0.02);
  }
}

function trucks(kit: ShowKit) {
  for (const z of TRUCKS) {
    kit.box('satin', DARK, [1.5, 0.22, 1.9], [0, 0.3, z], undefined, 0.03);
    for (const dz of [-0.52, 0.52]) {
      for (const side of [-1, 1]) {
        const tyre = new THREE.CylinderGeometry(0.3, 0.3, 0.1, kit.fine ? 20 : 10).rotateZ(Math.PI / 2);
        kit.put('metal', 0x565c60, tyre, [side * 0.72, 0.33, z + dz]);
      }
    }
  }
}

function trolleyPole(kit: ShowKit) {
  kit.box('satin', DARK, [0.4, 0.14, 0.7], [0, 3.14, -0.7]);
  kit.rod('satin', DARK, [0, 3.18, -0.75], [0, 4.86, -4.05], 0.036, 0.022);
  kit.hoop('metal', CHROME, 0.07, 0.025, [0, 4.9, -4.12], [0, Math.PI / 2, 0]);
  const [hold, tip] = [onBody(FLANK.tail + 0.5, 1.42, 0.06).toArray(), [0, 4.82, -4.05] as Point];
  kit.thread(0xb39a68, tip, hold, 0.011);
  kit.rod('satin', DARK, [hold[0], hold[1] - 0.1, hold[2] + 0.02], [hold[0], hold[1] + 0.1, hold[2] + 0.02], 0.07);
}

export function streetcarBody(kit: ShowKit) {
  shell(kit);
  windows(kit);
  lampsAndBumpers(kit);
  trucks(kit);
  trolleyPole(kit);
}
