import * as THREE from 'three';
import { HEART } from '../confections';
import { LID } from '../dream-lids';
import { DISC, DRUM, FINE_RING } from '../front-shapes';
import { lathed } from '../lathe';
import { DOME, lit, type Point, type Shade, type StreetKit, tinted } from '../street-kit';

const [GOLD, WHITE] = [0xf2be58, 0xfff6f8];

/** A dressing-table mirror as tall as a house, with its bulbs. */
export function vanityMirror(kit: StreetKit, [x, y, z]: Point, radius: number) {
  kit.at(x, y, z, 0, () => {
    kit.shape(DRUM, 'trim', 0xff8fbf, [0, 0, 0], [radius * 0.95, 0.7, radius * 0.6]);
    kit.shape(DRUM, 'trim', GOLD, [0, 0.6, 0], [radius * 0.98, 0.22, radius * 0.62]);
    const middle = radius * 1.3 + 0.7;
    kit.shape(DRUM, 'trim', 0xff8fbf, [0, middle, -0.5], [radius * 1.2, 0.5, radius * 1.2], [Math.PI / 2, 0, 0]);
    kit.shape(LID, 'trim', 0xffa9cf, [0, middle, 0], [radius * 1.2, radius * 1.2, 1]);
    kit.shape(FINE_RING, 'trim', GOLD, [0, middle, 0.02], [radius * 1.2, radius * 1.2, 2]);
    kit.shape(FINE_RING, 'trim', GOLD, [0, middle, 0.05], [radius * 0.92, radius * 0.92, 1.6]);
    kit.shape(DISC, 'glow', lit(0xbfe6f4, 0.95), [0, middle, 0.06], [radius * 0.9, radius * 0.9, 1]);
    for (const [at, wide] of [
      [-0.32, 0.16],
      [-0.08, 0.07],
    ])
      kit.slab(
        'glow',
        lit(0xffffff, 1.05),
        [at * radius, middle + radius * 0.1, 0.08],
        [wide * radius, radius * 1.15, 0.01],
        [0, 0, -0.6]
      );
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      const at: Point = [Math.sin(angle) * radius * 1.06, middle + Math.cos(angle) * radius * 1.06, 0.2];
      kit.ball(i % 2 ? 'beat' : 'offbeat', lit(0xffedbd, 1.8), at, [0.23, 0.23, 0.23]);
    }
    kit.shape(HEART, 'trim', 0xf2388f, [0, middle + radius * 1.12, 0.1], [1.5, 1.5, 1.6]);
  });
}

const ROUND = [new THREE.SphereGeometry(1, 12, 8), new THREE.SphereGeometry(1, 28, 18)];

const orb = (kit: StreetKit, colour: Shade, at: Point, size: Point) =>
  kit.shape(ROUND[kit.fine ? 1 : 0], 'trim', colour, at, size);

function polish(kit: StreetKit, size: number, colour: number) {
  orb(kit, colour, [0, size * 0.75, 0], [size * 0.72, size * 0.8, size * 0.6]);
  kit.shape(DRUM, 'trim', GOLD, [0, size * 1.45, 0], [size * 0.3, size * 0.12, size * 0.3]);
  kit.shape(DRUM, 'trim', 0xe23a86, [0, size * 1.55, 0], [size * 0.27, size * 1.35, size * 0.27]);
  kit.shape(DOME, 'trim', 0xe23a86, [0, size * 2.9, 0], [size * 0.27, size * 0.16, size * 0.27]);
}

function scent(kit: StreetKit, size: number, colour: number) {
  kit.slab('trim', colour, [0, size * 0.8, 0], [size * 1.4, size * 1.6, size * 0.6]);
  kit.slab('trim', tinted(colour, 1.12), [0, size * 0.8, size * 0.28], [size * 1.16, size * 1.36, 0.2]);
  kit.slab('trim', WHITE, [0, size * 0.75, size * 0.33], [size * 0.8, size * 0.6, 0.05]);
  kit.shape(HEART, 'trim', 0xe23a86, [0, size * 0.55, size * 0.35], [size * 0.42, size * 0.42, 0.4]);
  kit.shape(DRUM, 'trim', GOLD, [0, size * 1.6, 0], [size * 0.24, size * 0.32, size * 0.24]);
  orb(kit, tinted(colour, 0.9), [0, size * 2.25, 0], [size * 0.42, size * 0.42, size * 0.42]);
}

/** A powder brush with its bristles up. */
const BRISTLES = lathed(
  [
    [0.36, 0],
    [0.52, 0.5],
    [0.72, 1.05],
    [0.7, 1.35],
    [0.45, 1.62],
    [0, 1.72],
  ],
  18
);

function brush(kit: StreetKit, size: number, colour: number) {
  kit.shape(DRUM, 'trim', WHITE, [0, 0, 0], [size * 0.3, size * 0.9, size * 0.3]);
  kit.shape(DRUM, 'trim', GOLD, [0, size * 0.9, 0], [size * 0.38, size * 0.55, size * 0.38]);
  kit.shape(BRISTLES, 'trim', tinted(0xffe6ee, 0.96), [0, size * 1.42, 0], [size, size, size]);
  kit.shape(BRISTLES, 'trim', colour, [0, size * 1.42 + size * 0.86, 0], [size * 1.02, size * 0.53, size * 1.02]);
}

const THINGS = [polish, scent, brush];
const TONES = [0xff9cc6, 0xc7a8f0, 0x9fe3d3, 0xffd98a, 0xff7a9c, 0xa6d8f5];

export type Thing = readonly [x: number, z: number, size: number, kind: 0 | 1 | 2];

/** The horizon is a dressing table. */
export function dressingTable(kit: StreetKit, things: readonly Thing[]) {
  things.forEach(([x, z, size, kind], i) => {
    kit.at(x, 7, z, (i % 3) * 0.2 - 0.2, () => THINGS[kind](kit, size, TONES[i % TONES.length]));
  });
}

/** Hangs from the hook of a crane. */
export function scentOnAHook(kit: StreetKit, [x, y, z]: Point, colour: number) {
  kit.at(x, y - 3.4, z, 0.3, () => scent(kit, 1.25, colour));
}
