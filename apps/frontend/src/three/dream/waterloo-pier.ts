import * as THREE from 'three';
import { heart, SWEETS } from '../confections';
import { cord } from '../cord';
import { LID } from '../dream-lids';
import { globeLamp, parasol } from '../dream-props';
import { CONE, DRUM, TRIANGLE } from '../front-shapes';
import { lathed } from '../lathe';
import type { UvRect } from '../mesh-batch';
import { BULB, lit, type Point, type StreetKit, tinted } from '../street-kit';

const [PINK, ROSE, CREAM, MINT, GOLD] = [0xff9cc8, 0xff5fa8, 0xfff4ea, 0x9fe0d4, 0xf0c060];
const PLANK = 0xf6dcc8;
export const DECK = 1.35;
const [FRONT, BACK] = [-34, -39.2];
const HALF = 23.2;

function railing(kit: StreetKit, a: Point, b: Point, bays: number) {
  const at = (share: number, up: number): Point => [
    a[0] + (b[0] - a[0]) * share,
    a[1] + (b[1] - a[1]) * share + up,
    a[2] + (b[2] - a[2]) * share,
  ];
  for (const [up, r] of [
    [1, 0.05],
    [0.22, 0.035],
  ])
    kit.rod('trim', CREAM, at(0, up), at(1, up), r);
  for (let i = 0; i <= bays; i++) {
    kit.rod('trim', CREAM, at(i / bays, 0), at(i / bays, 1.12), 0.06);
    kit.shape(BULB, 'trim', PINK, at(i / bays, 1.2), [0.1, 0.12, 0.1]);
    if (i === bays || !kit.fine) continue;
    kit.rod('trim', PINK, at(i / bays, 0.22), at((i + 1) / bays, 1), 0.025);
    kit.rod('trim', PINK, at(i / bays, 1), at((i + 1) / bays, 0.22), 0.025);
  }
}

function piles(kit: StreetKit, x: number, z: number) {
  kit.rod('trim', 0xe9b8cc, [x, -0.2, z], [x, DECK, z], 0.16);
  kit.shape(DRUM, 'trim', 0x7fb8ae, [x, 0, z], [0.18, 0.34, 0.18]);
}

function hut(kit: StreetKit, x: number, colour: number, stripe: number, i: number) {
  const [w, wall, rise, deep] = [2, 2.35, 1.15, 2];
  kit.at(x, DECK, BACK + 1.1, 0, () => {
    kit.box('solid', tinted(colour, 0.94), [0, 0, 0], [w, wall, deep], colour);
    const boards = 7;
    for (let k = 0; k < boards; k += 2)
      kit.sheet('trim', stripe, [-w / 2 + (k * w) / boards, 0, deep / 2 + 0.012], [w / boards, 0, 0], [0, wall, 0]);
    kit.shape(TRIANGLE, 'trim', colour, [0, wall, deep / 2 + 0.01], [w, rise, 1]);
    for (const side of [-1, 1]) {
      const slope = Math.atan2(rise, w / 2);
      const long = Math.hypot(rise, w / 2) + 0.34;
      kit.slab(
        'trim',
        CREAM,
        [side * (w / 4 + 0.06), wall + rise / 2 + 0.02, 0.08],
        [long, 0.12, deep + 0.4],
        [0, 0, -side * slope]
      );
      kit.box('trim', CREAM, [side * (w / 2 - 0.05), 0, deep / 2 + 0.02], [0.12, wall, 0.06]);
    }
    kit.box('trim', CREAM, [0, 0, deep / 2 + 0.03], [0.98, 1.92, 0.05]);
    kit.box('trim', i % 2 ? ROSE : MINT, [0, 0.04, deep / 2 + 0.06], [0.82, 1.8, 0.05]);
    heart(kit, [0, 1.12, deep / 2 + 0.12], 0.34, CREAM);
    heart(kit, [0, wall + 0.2, deep / 2 + 0.06], 0.56, i % 2 ? MINT : ROSE);
    kit.ball('trim', GOLD, [0.3, 0.92, deep / 2 + 0.13], [0.04, 0.04, 0.04]);
  });
}

function striped(kit: StreetKit, [x, y, z]: Point, high: number, r: number) {
  const bands = Math.round(high / 0.55);
  for (let i = 0; i < bands; i++)
    kit.shape(DRUM, 'trim', i % 2 ? CREAM : ROSE, [x, y + (i * high) / bands, z], [r, high / bands, r]);
}

function gateway(kit: StreetKit, name: UvRect, x: number, z: number) {
  const half = 6.6;
  for (const side of [-1, 1]) {
    striped(kit, [x + side * half, DECK, z], 5.1, 0.26);
    kit.ball('trim', GOLD, [x + side * half, DECK + 5.3, z], [0.36, 0.36, 0.36]);
    heart(kit, [x + side * half, DECK + 5.6, z], 1.15, ROSE);
  }
  kit.box('trim', ROSE, [x, DECK + 3.35, z], [half * 2, 2, 0.24]);
  for (const y of [3.28, 5.32]) kit.box('trim', CREAM, [x, DECK + y, z], [half * 2 + 0.1, 0.13, 0.34]);
  kit.pane(name, x, DECK + 3.45, z + 0.14, half * 2 - 0.7, 1.82);
  const bulbs = kit.fine ? 27 : 14;
  for (let i = 0; i < bulbs; i++) {
    const at = x + (i / (bulbs - 1) - 0.5) * (half * 2 - 0.6);
    for (const y of [3.35, 5.38]) kit.shape(BULB, 'glow', lit(0xfff0c8, 1.5), [at, DECK + y, z + 0.2], [0.1, 0.1, 0.1]);
  }
}

const GIRTH = [1.75, 1.5, 1.32, 1.18, 1.06, 0.98];

function lighthouse(kit: StreetKit, [x, y, z]: Point) {
  kit.at(x, y, z, 0.3, () => {
    for (let i = 0; i < 5; i++) {
      const band = lathed(
        [
          [GIRTH[i], 0],
          [GIRTH[i + 1], 1],
        ],
        kit.fine ? 18 : 10
      );
      kit.shape(band, 'solid', i % 2 ? CREAM : ROSE, [0, i * 1.5, 0], [1, 1.5, 1]);
      band.dispose();
    }
    kit.shape(DRUM, 'trim', CREAM, [0, 7.5, 0], [1.42, 0.16, 1.42]);
    kit.shape(LID, 'trim', CREAM, [0, 7.66, 0], [1.42, 1.42, 1], [-Math.PI / 2, 0, 0]);
    for (let i = 0; i < 12; i++) {
      const [s, c] = [Math.sin((i * Math.PI) / 6), Math.cos((i * Math.PI) / 6)];
      const [s1, c1] = [Math.sin(((i + 1) * Math.PI) / 6), Math.cos(((i + 1) * Math.PI) / 6)];
      kit.rod('trim', PINK, [s * 1.36, 7.66, c * 1.36], [s * 1.36, 8.4, c * 1.36], 0.035);
      kit.rod('trim', PINK, [s * 1.36, 8.4, c * 1.36], [s1 * 1.36, 8.4, c1 * 1.36], 0.035);
      if (i % 2 === 0) kit.rod('trim', CREAM, [s * 0.86, 7.66, c * 0.86], [s * 0.86, 9.1, c * 0.86], 0.05);
    }
    kit.shape(DRUM, 'glow', lit(0xfff0b8, 1.35), [0, 7.7, 0], [0.62, 1.35, 0.62]);
    kit.shape(CONE, 'solid', ROSE, [0, 9.05, 0], [1.25, 1.25, 1.25]);
    heart(kit, [0, 10.15, 0], 1.05, 0xffd36e);
    kit.box('trim', MINT, [0, 0, 1.6], [0.95, 1.8, 0.2]);
    for (const y of [3.4, 5.4]) heart(kit, [0, y, 1.26 - (y - 3.4) * 0.1], 0.7, MINT);
  });
}

function deck(kit: StreetKit) {
  const boards = kit.fine ? 58 : 12;
  for (let i = 0; i < boards; i++) {
    const x = -HALF + ((i + 0.5) / boards) * HALF * 2;
    kit.box(
      'trim',
      tinted(PLANK, 0.9 + ((i * 0.37) % 1) * 0.16),
      [x, DECK - 0.14, (FRONT + BACK) / 2],
      [((HALF * 2) / boards) * 0.95, 0.14, FRONT - BACK]
    );
  }
  kit.box('trim', ROSE, [0, DECK - 0.42, FRONT + 0.02], [HALF * 2, 0.3, 0.1]);
  for (let x = -21; x <= 21; x += 4.2) piles(kit, x, FRONT - 0.3);
}

/** The place where the carousel stands, out over the water. */
function stage(kit: StreetKit, [x, z]: readonly [number, number], reach: number) {
  kit.shape(
    new THREE.CylinderGeometry(1, 1, 1, 28).translate(0, 0.5, 0),
    'solid',
    CREAM,
    [x, DECK - 0.4, z],
    [reach, 0.4, reach]
  );
  kit.shape(
    new THREE.TorusGeometry(1, 0.03, 4, 32),
    'trim',
    ROSE,
    [x, DECK - 0.2, z],
    [reach, reach, 5],
    [Math.PI / 2, 0, 0]
  );
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * Math.PI * 2;
    piles(kit, x + Math.sin(angle) * reach * 0.86, z + Math.cos(angle) * reach * 0.86);
  }
}

function flags(kit: StreetKit, a: Point, b: Point, count: number, sag: number) {
  const at = (share: number): Point => [
    a[0] + (b[0] - a[0]) * share,
    a[1] + (b[1] - a[1]) * share - sag * 4 * share * (1 - share),
    a[2] + (b[2] - a[2]) * share,
  ];
  for (let i = 0; i < count; i++) {
    cord(kit, CREAM, at(i / count), at((i + 1) / count), 0.02);
    kit.shape(TRIANGLE, 'trim', SWEETS[i % SWEETS.length], at((i + 0.5) / count), [0.46, -0.6, 1]);
  }
}

export interface PierPlan {
  carousel: readonly [x: number, z: number];
  lighthouse: readonly [x: number, z: number];
  gate: number;
}

export function seasidePier(kit: StreetKit, name: UvRect, { carousel, lighthouse: light, gate }: PierPlan) {
  deck(kit);
  stage(kit, carousel, 5);
  stage(kit, light, 2.7);
  lighthouse(kit, [light[0], DECK, light[1]]);
  const huts: readonly (readonly [paint: number, stripe: number])[] = [
    [0xffb3d1, CREAM],
    [0xb9ecdf, CREAM],
    [0xffe3a3, CREAM],
    [0xd9c8fa, CREAM],
    [0xff8fbe, 0xffd9e8],
    [0xa9d8f5, CREAM],
  ];
  for (let i = 0; i < 9; i++) hut(kit, gate - 9.6 + i * 2.4, ...huts[i % huts.length], i);
  gateway(kit, name, gate, FRONT + 0.4);
  railing(kit, [carousel[0] + 5, DECK, FRONT], [gate - 6.9, DECK, FRONT], 2);
  railing(kit, [gate + 6.9, DECK, FRONT], [light[0] - 2.6, DECK, FRONT], 4);
  railing(kit, [-HALF, DECK, FRONT], [carousel[0] - 5, DECK, FRONT], 4);
  for (const x of [-21.4, gate + 9.8]) kit.at(x, DECK, FRONT - 0.6, 0, () => globeLamp(kit, true));
  flags(kit, [gate - 6.6, DECK + 5, FRONT + 0.4], [carousel[0] + 2.6, DECK + 5, carousel[1] + 2.6], 12, 0.5);
  flags(kit, [gate + 6.6, DECK + 5, FRONT + 0.4], [light[0], DECK + 7.4, light[1] + 1.4], 14, 0.9);
  for (const [x, colour] of [
    [gate - 3.4, PINK],
    [gate + 3.2, MINT],
  ])
    kit.at(x, DECK - 0.05, FRONT - 1.2, 0, () => parasol(kit, 0, 0, 1.4, [colour, CREAM]));
}
