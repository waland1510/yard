import * as THREE from 'three';
import type { ShowKit } from '../panem-vehicles';
import type { Point } from '../street-kit';
import { BACK_WINDOWS, DOORS, openings, SLITS, WINDOWS, WINDSCREEN } from './vehicle-streetcar-plan';
import {
  CAR,
  cuts,
  dome,
  edgeAt,
  FLANK,
  type Hole,
  onBody,
  pieces,
  ROOF,
  rim,
  roundTrip,
  sheet,
  skin,
} from './vehicle-streetcar-shell';

const RED = 0xa5222b;
const DEEP = 0x6d141c;
const CREAM = 0xf3e6c6;
const GREY = 0x8d8a82;
const DARK = 0x191c20;
const GLASS = 0x1c2a33;
const CHROME = 0xc8cdd0;

export const TRUCKS = [-2.45, 2.45];
export const BLIND = { y: 2.77, face: 4.1 } as const;
const BELT = 1.22;
const LEAF = [0.72, 2.16] as const;

function hoop(kit: ShowKit, colour: number, y: number, radius: number, lift: number) {
  const holes = DOORS.filter(({ low, high }) => y > low && y < high);
  const inDoor = (at: number) => holes.some(({ from, to }) => at > from && at < to);
  const ends = holes.flatMap(({ from, to }) => [from, to]);
  const stops = [...roundTrip(kit.fine), ...ends].sort((a, b) => a - b);
  stops.forEach((from, i) => {
    const to = stops[i + 1] ?? stops[0] + 2 * FLANK.tail;
    if (inDoor((from + to) / 2)) return;
    const [a, b] = [from, to].map((s): Point => onBody(s, y, lift).toArray());
    if (kit.fine) kit.rod('metal', colour, a, b, radius);
    else kit.thread(colour, a, b, radius);
  });
}

function shell(kit: ShowKit) {
  const { fine } = kit;
  const [stops, holes] = [roundTrip(fine), openings(fine)];
  const wall = (colour: number, ...heights: number[]) => kit.put('lacquer', colour, skin(heights, holes, stops));
  wall(DEEP, 0.28, 0.44);
  if (fine) wall(RED, 0.44, 0.58, 0.72, BELT);
  else wall(RED, 0.44, 0.72, BELT);
  wall(CREAM, BELT, 1.52, 2.2, CAR.eaves);
  hoop(kit, CHROME, BELT + 0.005, 0.02, 0.006);
  kit.put('lacquer', RED, dome(ROOF.slice(0, 3), stops));
  kit.put('satin', GREY, dome(ROOF.slice(2), stops));
  kit.box('satin', GREY, [0.66, 0.16, 5.6], [0, 3.0, 0], undefined, 0.05);
  for (const z of fine ? [-1.9, 1.0, 1.9] : [])
    kit.box('satin', 0x716e67, [0.86, 0.1, 0.5], [0, 3.06, z], undefined, 0.03);
}

function frames(kit: ShowKit) {
  const { fine } = kit;
  const round = (hole: Hole, wide: number, colour: number, lift: number) => {
    for (const strip of rim(hole, wide, lift, fine)) kit.put('lacquer', colour, strip);
  };
  for (const pane of WINDOWS) {
    round(pane, 0.035, DARK, 0.006);
    if (fine) kit.put('lacquer', CHROME, sheet([pane.from, pane.to], [1.95, 1.972], 0.004, [1, 1]));
  }
  for (const pane of [...BACK_WINDOWS, ...WINDSCREEN]) round(pane, 0.035, DARK, 0.018);
  for (const door of DOORS) round(door, 0.03, DEEP, 0.01);
  if (!fine) return;
  for (const slit of SLITS) round(slit, 0.015, CHROME, 0.005);
  for (const side of [-1, 1]) {
    const wiper = [onBody(side * 0.3, 1.42, 0.05), onBody(side * 0.62, 1.94, 0.05)].map((p): Point => p.toArray());
    kit.rod('satin', DARK, wiper[0], wiper[1], 0.009);
  }
}

export function streetcarShut(kit: ShowKit) {
  const { fine } = kit;
  const fill = ({ from, to, low, high, curved }: Hole, colour: number, lift: number) =>
    kit.put('lacquer', colour, sheet([from, to], [low, high], lift, [curved ? (fine ? 6 : 2) : 1, pieces(low, high)]));
  for (const pane of WINDSCREEN) fill(pane, GLASS, 0.01);
  for (const pane of BACK_WINDOWS) fill(pane, DARK, 0.01);
  if (fine)
    for (const slit of SLITS) kit.put('glow', 0xffffff, sheet([slit.from, slit.to], [slit.low, slit.high], 0, [1, 1]));
  for (const door of DOORS) {
    fill(door, DEEP, 0.004);
    const [middle, leaf] = [(door.from + door.to) / 2, (door.to - door.from) / 4];
    for (const at of fine ? [-1.5, -0.5, 0.5, 1.5] : [-1, 1]) {
      const [glass, half] = [middle + at * leaf, fine ? 0.085 : 0.17];
      kit.put('glow', 0xffffff, sheet([glass - half, glass + half], LEAF, 0.012, [1, pieces(...LEAF)]));
      if (fine) kit.put('lacquer', DEEP, sheet([glass - half, glass + half], [1.28, 1.34], 0.016, [1, 1]));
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

const UNDER_FLOOR = [Math.PI * 0.95, Math.PI * 1.1] as const;

function trucks(kit: ShowKit) {
  for (const z of TRUCKS) {
    kit.box('satin', DARK, [1.5, 0.21, 1.9], [0, 0.295, z], undefined, 0.03);
    for (const dz of [-0.52, 0.52]) {
      for (const side of [-1, 1]) {
        const tyre = new THREE.CylinderGeometry(0.3, 0.3, 0.1, kit.fine ? 14 : 7, 1, false, ...UNDER_FLOOR);
        kit.put('metal', 0x565c60, tyre.rotateZ(Math.PI / 2), [side * 0.72, 0.33, z + dz]);
      }
    }
  }
}

export function trolleyPole(kit: ShowKit) {
  kit.box('satin', DARK, [0.4, 0.14, 0.7], [0, 3.14, -0.7]);
  kit.rod('satin', DARK, [0, 3.18, -0.75], [0, 4.86, -4.05], 0.036, 0.022);
  kit.hoop('metal', CHROME, 0.07, 0.025, [0, 4.9, -4.12], [0, Math.PI / 2, 0]);
  const [hold, tip] = [onBody(FLANK.tail + 0.5, 1.42, 0.06).toArray(), [0, 4.82, -4.05] as Point];
  kit.thread(0xb39a68, tip, hold, 0.011);
  kit.rod('satin', DARK, [hold[0], hold[1] - 0.1, hold[2] + 0.02], [hold[0], hold[1] + 0.1, hold[2] + 0.02], 0.07);
}

export function streetcarHull(kit: ShowKit) {
  shell(kit);
  frames(kit);
  lampsAndBumpers(kit);
  trucks(kit);
}

export function streetcarBody(kit: ShowKit) {
  streetcarHull(kit);
  trolleyPole(kit);
}
