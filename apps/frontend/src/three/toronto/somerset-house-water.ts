import * as THREE from 'three';
import { CONE, made, type Quad } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import { lit, type Point, type StreetKit, tinted } from '../street-kit';
import { canoe } from './canoe';
import { CAR_RED, DARK, STEEL } from './pieces';
import { stillPerson } from './still-folk';

const QUAY = -36;
const FAR = -150;
const SIDES = [-1, 1] as const;

/** The lake, and the lamps of the city lying down in it. */
export function lake(kit: StreetKit, lamps: readonly (readonly [x: number, z: number, tone: number])[]) {
  kit.sheet('glow', lit(0x24447c, 0.42), [-170, 0.05, QUAY], [340, 0, 0], [0, 0, FAR - QUAY], lit(0x7a6fa6, 0.6));
  for (const [x, z, tone] of lamps)
    for (let i = 0; i < 5; i++) {
      const at = z + 3 + i * i * 1.1;
      if (at > QUAY - 0.5) break;
      const wide = 0.5 + i * 0.42;
      kit.floor('glow', lit(tone, 0.95 - i * 0.16), x - wide + (i % 2) * 0.5, at, x + wide, at + 0.5 + i * 0.12, 0.07);
    }
}

const STATIONS = [-1, -0.9, -0.62, -0.25, 0.25, 0.62, 0.9, 1];
const ribs = STATIONS.map((t) => {
  const wide = 0.5 * (1 - t * t) ** 0.7;
  const [rim, keel] = [0.36 + 0.24 * t ** 4, 0.1 * t ** 6];
  return { left: [t, rim, -wide] as Point, foot: [t, keel, 0] as Point, right: [t, rim, wide] as Point };
});
const canoeSkin = ribs.slice(1).flatMap((to, i): Quad[] => {
  const from = ribs[i];
  return [
    [from.foot, to.foot, to.right, from.right],
    [to.foot, from.foot, from.left, to.left],
  ];
});
/** Two long, one wide, and pointed at both ends. */
const HULL = made(canoeSkin, ([x, y]) => [x, y]);

const PAINTS = [0xd23a2c, 0xf2b632, 0x2f7d46, 0x2a66a8, 0xd23a2c] as const;

export function canoeRack(kit: StreetKit, [x, y, z]: Point, yaw: number) {
  kit.at(x, y, z, yaw, () => {
    for (const side of SIDES) {
      for (const depth of [-0.55, 0.55]) kit.box('solid', 0x7a5a3a, [side * 1.5, 0, depth], [0.14, 4.9, 0.14]);
      for (let i = 0; i < PAINTS.length; i++)
        kit.box('solid', 0x9a7248, [side * 1.5, 0.55 + i * 0.84, 0], [0.12, 0.1, 1.5]);
      for (const high of [0.05, 4.76]) kit.box('solid', 0x7a5a3a, [side * 1.5, high, 0], [0.1, 0.12, 1.2]);
    }
    PAINTS.forEach((paint, i) => {
      const place = new THREE.Matrix4().makeRotationX(Math.PI).setPosition((i % 2) * 0.3 - 0.15, 1.12 + i * 0.84, 0);
      kit.within(place, () => canoe(kit, paint));
    });
  });
}

function mast(kit: StreetKit, x: number, tall: number, sail: number) {
  kit.post('solid', 0xb98a52, [x, 1.2, 0], 0.13, tall);
  const canvas = lit(0xffe9cc, 0.82);
  kit.outline('glow', canvas, [
    [x + 0.25, 2.6],
    [x + sail, 2.4],
    [x + sail * 0.72, tall * 0.72],
    [x + 0.25, tall * 0.9],
  ]);
  kit.at(0, 0, 0.02, 0, () =>
    kit.outline('glow', lit(0xd5323a, 0.85), [
      [x + 0.25, tall * 0.38],
      [x + sail * 0.92, tall * 0.36],
      [x + sail * 0.87, tall * 0.47],
      [x + 0.25, tall * 0.5],
    ])
  );
  kit.ball('glow', lit(0xffd9a0, 2), [x, tall + 1.2, 0], [0.16, 0.16, 0.16]);
}

/** A two-masted schooner lying along x, bow to the left. */
export function schooner(kit: StreetKit, [x, y, z]: Point, yaw: number) {
  kit.at(x, y, z, yaw, () => {
    kit.shape(HULL, 'solid', 0x14304a, [0, -0.6, 0], [9.2, 5.6, 3.4]);
    kit.box('solid', 0xf0e7d4, [0.2, 1.3, 0], [14.2, 0.22, 2.7]);
    kit.box('solid', 0xb98a52, [2.8, 1.5, 0], [3.4, 0.9, 1.5]);
    for (let i = 0; i < 4; i++) kit.box('glow', lit(0xffd08a, 1.4), [1.7 + i * 0.75, 1.75, 0.76], [0.42, 0.36, 0.02]);
    kit.rod('solid', 0xb98a52, [-6.6, 1.7, 0], [-11.4, 3.2, 0], 0.11);
    mast(kit, -2.6, 13.5, 4.4);
    mast(kit, 2.4, 15.5, 5.6);
    for (const [from, to] of [
      [-10.6, 12.4],
      [-8, 9.4],
    ])
      kit.outline('glow', lit(0xffe9cc, 0.7), [
        [from, 3],
        [-3.1, from < -9 ? 6.2 : 3],
        [-2.9, to],
      ]);
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const sag = Math.sin(Math.PI * ((t * 3) % 1)) * 0.7;
      const [px, py] =
        t < 1 / 3
          ? [-11.4 + t * 3 * 8.8, 3.2 + t * 3 * 11.4]
          : t < 2 / 3
            ? [-2.6 + (t * 3 - 1) * 5, 14.7 + (t * 3 - 1) * 2]
            : [2.4 + (t * 3 - 2) * 6, 16.7 - (t * 3 - 2) * 14.6];
      kit.ball('glow', lit(0xffcf8a, 1.8), [px, py - sag, 0.1], [0.11, 0.11, 0.11]);
    }
  });
}

export function quayRail(kit: StreetKit, line: readonly number[]) {
  for (let i = 0; i + 3 < line.length; i += 2) {
    const [x, z, toX, toZ] = line.slice(i, i + 4);
    const long = Math.hypot(toX - x, toZ - z);
    const posts = Math.round(long / 2.4);
    kit.at((x + toX) / 2, 0, (z + toZ) / 2, Math.atan2(z - toZ, toX - x), () => {
      for (let post = 0; post <= posts; post++) {
        const at = (post / posts - 0.5) * long;
        kit.box('solid', DARK, [at, 0, 0], [0.09, 1.12, 0.09]);
        if (kit.fine) kit.ball('solid', STEEL, [at, 1.16, 0], [0.07, 0.07, 0.07]);
      }
      kit.box('solid', STEEL, [0, 1.02, 0], [long, 0.07, 0.07]);
      for (const y of kit.fine ? [0.28, 0.52, 0.76] : [0.55]) kit.box('solid', DARK, [0, y, 0], [long, 0.035, 0.035]);
    });
  }
}

/** Two poles for the strings of lamps that used to hang from the palace. */
export function lampPoles(kit: StreetKit) {
  for (const side of SIDES)
    for (const z of [-12.7, -17.7]) {
      kit.post('solid', DARK, [side * 21.1, 0.1, z], 0.12, 15.2);
      kit.box('solid', 0x55606a, [side * 21.1, 0.1, z], [0.7, 0.5, 0.7]);
    }
}

const HUT = { w: 6.4, h: 3.3, d: 3, wide: 4.2, sill: 1.12, lintel: 2.78 } as const;

export function hut(kit: StreetKit, sign: UvRect, [x, y, z]: Point, yaw: number) {
  const { w, h, d, wide, sill, lintel } = HUT;
  const [front, back, cheek] = [d / 2, -d / 2, (w - wide) / 2];
  const [red, cream] = [0x8c3a2c, 0xf4ead0];
  kit.at(x, y, z, yaw, () => {
    kit.box('solid', red, [0, 0, back + 0.6], [w, h, 1.2]);
    kit.box('solid', red, [0, 0, front - 0.06], [w, sill, 0.12]);
    kit.box('solid', red, [0, lintel, front - 0.06], [w, h - lintel, 0.12]);
    for (const side of SIDES) {
      kit.box('solid', red, [(side * (w - cheek)) / 2, sill, front - 0.06], [cheek, lintel - sill, 0.12]);
      kit.box('solid', red, [side * (w / 2 - 0.06), 0, 0.75], [0.12, h, 1.5]);
      kit.at(side * (w / 2 - 0.13), 0, 0.6, (-side * Math.PI) / 2, () =>
        kit.sheet('glow', lit(0xffd6a0, 0.42), [-0.9, 0, 0], [1.8, 0, 0], [0, h, 0])
      );
    }
    kit.sheet('glow', lit(0xffdfae, 0.5), [-w / 2, 0, back + 1.21], [w, 0, 0], [0, h, 0], lit(0xffe9c2, 0.72));
    kit.sheet('glow', lit(0x6a4a30, 0.4), [-w / 2, 0.02, front - 0.1], [w, 0, 0], [0, 0, -1.7]);
    kit.sheet('glow', lit(0xffedcc, 0.7), [-w / 2, h - 0.05, back + 1.2], [w, 0, 0], [0, 0, 1.7]);
    for (const [row, up] of [1.62, 2.12].entries()) {
      kit.box('solid', 0x7a5a3a, [0, up, back + 1.36], [wide, 0.05, 0.28]);
      for (let i = 0; i < 12; i++) {
        const at: Point = [(i - 5.5) * 0.33, up + 0.05, back + 1.38];
        if (row) kit.post('solid', i % 3 ? 0x5a2418 : 0xe9b23c, at, 0.075, 0.2);
        else kit.post('solid', i % 2 ? 0xf6f1e6 : 0x2467ac, at, 0.06, 0.13);
      }
    }
    stillPerson(kit, 'veteran', 'waiting', { at: [-0.75, 0.2, 0.72], yaw: 0.2 });
    kit.box('solid', cream, [0, sill, front + 0.02], [wide + 0.3, 0.06, 0.62]);
    for (const at of [-1.4, 0, 1.4]) kit.box('solid', cream, [at, 0.2, front + 0.02], [0.06, sill - 0.2, 0.05]);
    kit.post('solid', STEEL, [1.15, sill + 0.06, front - 0.1], 0.17, 0.44);
    kit.ball('solid', DARK, [1.15, sill + 0.54, front - 0.1], [0.15, 0.06, 0.15]);
    for (const at of [0.1, 0.42, 0.74]) {
      kit.post('solid', 0xb3262a, [at, sill + 0.06, front + 0.12], 0.075, 0.16);
      kit.ball('solid', 0xffffff, [at, sill + 0.23, front + 0.12], [0.07, 0.035, 0.07]);
    }
    for (const side of SIDES)
      kit.box('solid', cream, [side * (wide / 2), sill, front + 0.01], [0.1, lintel - sill, 0.06]);
    kit.box('solid', cream, [0, lintel - 0.05, front + 0.01], [wide + 0.2, 0.1, 0.06]);
    kit.box('solid', tinted(STEEL, 0.6), [0, h, 0.1], [w + 0.6, 0.22, d + 0.6]);
    kit.box('trim', 0xf4f8fb, [0, h + 0.22, 0.1], [w + 0.4, 0.16, d + 0.4]);
    kit.box('solid', DARK, [0, h + 0.4, front], [w + 0.1, 1.5, 0.12]);
    for (const side of SIDES) kit.box('solid', DARK, [side * 2.4, h + 0.3, front - 0.3], [0.1, 1.2, 0.5]);
    kit.pane(sign, 0, h + 0.45, front + 0.07, w, 1.4);
    kit.light({ colour: 0xffcf94, intensity: 0.35, reach: 5 }, [0, 2.4, front + 0.5]);
  });
}

/** A lake buoy, for scale, and because it is red. */
export function buoy(kit: StreetKit, [x, y, z]: Point) {
  kit.shape(CONE, 'solid', CAR_RED, [x, y, z], [1.1, 3, 1.1]);
  kit.ball('pulse', lit(0xff4a3a, 2.4), [x, y + 3.2, z], [0.32, 0.32, 0.32]);
}
