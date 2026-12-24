import * as THREE from 'three';
import { cord } from './cord';
import type { DreamArt } from './dream-houses';
import { bistro, CREAM, globeLamp, palm, parasol, planter } from './dream-props';
import { CONE, DISC, DRUM } from './front-shapes';
import type { House } from './house-plan';
import type { UvRect } from './mesh-batch';
import { pickFloat, pickFrom } from './rng';
import { type Point, type Shade, type StreetKit, tinted } from './street-kit';
import { bench, tree } from './street-props';
import { houseRow } from './theme-houses';

type Rng = () => number;

export const BLOSSOM = [0xffc9dc, 0xffb0cc, 0xfff0f4, 0xf396b8];
const STONE = 0xf2e2d6;

function fountain(kit: StreetKit, spray: UvRect, z: number) {
  const water = 0xa9dce4;
  kit.at(0, 0.05, z, 0, () => {
    const bowl = (y: number, r: number, tall: number) => {
      kit.shape(DRUM, 'solid', STONE, [0, y, 0], [r, tall, r]);
      kit.shape(DRUM, 'solid', tinted(STONE, 1.04), [0, y + tall - 0.08, 0], [r + 0.09, 0.12, r + 0.09]);
      kit.shape(
        DISC,
        'trim',
        tinted(STONE, 1.05),
        [0, y + tall + 0.04, 0],
        [r + 0.09, r + 0.09, 1],
        [-Math.PI / 2, 0, 0]
      );
      kit.shape(DISC, 'trim', water, [0, y + tall + 0.05, 0], [r - 0.14, r - 0.14, 1], [-Math.PI / 2, 0, 0]);
    };
    bowl(0, 2.7, 0.5);
    kit.shape(DRUM, 'solid', STONE, [0, 0.5, 0], [0.42, 0.9, 0.42]);
    kit.shape(CONE, 'solid', STONE, [0, 1.52, 0], [1.42, -0.55, 1.42]);
    bowl(1.42, 1.36, 0.14);
    kit.shape(DRUM, 'solid', STONE, [0, 1.6, 0], [0.22, 0.75, 0.22]);
    kit.shape(CONE, 'solid', STONE, [0, 2.42, 0], [0.74, -0.32, 0.74]);
    bowl(2.36, 0.7, 0.1);
    kit.shape(CONE, 'solid', STONE, [0, 2.42, 0], [0.3, 0.75, 0.3]);
    kit.ball('solid', 0xe7a3b4, [0, 3.2, 0], [0.17, 0.17, 0.17]);
    for (let i = 0; i < 8; i++)
      kit.at(0, 0, 0, (i * Math.PI) / 4 + 0.2, () => {
        for (const [y, w, h] of [
          [0.5, 1.9, 1.9],
          [1.55, 0.95, 1.2],
        ]) {
          kit.sheet('cutout', 0xf4feff, [0.3, y, 0], [w, 0, 0], [0, h, 0], 0xffffff, spray);
          kit.sheet('cutout', 0xf4feff, [0.3 + w, y, 0], [-w, 0, 0], [0, h, 0], 0xffffff, [
            spray[2],
            spray[1],
            spray[0],
            spray[3],
          ]);
        }
      });
  });
}

export function plaza(kit: StreetKit, rng: Rng, art: DreamArt, spray: UvRect, house: (rng: Rng) => House) {
  fountain(kit, spray, 14.2);
  for (const side of [-1, 1]) {
    palm(kit, rng, side * 4.9, 11, pickFloat(rng, 5.6, 6.6));
    palm(kit, rng, side * 6.6, 17.6, pickFloat(rng, 6.4, 7.8));
    kit.at(side * 3.2, 0, 9.2, Math.PI, () => globeLamp(kit, true));
    kit.at(side * 5.2, 0, 13.6, Math.PI + side * 0.5, () => {
      parasol(kit, 0, 0, 1.35, side < 0 ? [0xf0a2b6, CREAM] : [0x9ed3cc, CREAM]);
      bistro(kit, 0, 0.55, side < 0 ? 0xf0a2b6 : 0x8fc4bc);
    });
    kit.at(side * 4.7, 0, 9.4, Math.PI, () => planter(kit, rng, art.leaf, 0, 0, 1.7, 0xf0b8c0));
    kit.at(side * 2.4, 0, 18.2, Math.PI, () => bench(kit, 0, 0, 0xf4e6da));
  }
  tree(kit, rng, art.blossom, -6.9, 10.4, 1.05, BLOSSOM, 0x8c6e66, 'cherry');
  houseRow(kit, rng, house);
}

const PROFILE = [
  [0.27, -1.3],
  [0.55, -0.86],
  [0.83, -0.42],
  [0.98, 0],
  [1, 0.24],
  [0.92, 0.56],
  [0.72, 0.82],
  [0.4, 0.98],
  [0, 1.03],
].map(([x, y]) => new THREE.Vector2(x, y));
const PANEL = new THREE.LatheGeometry(PROFILE, 2, 0, Math.PI / 6);
const PLAIN_PANEL = new THREE.LatheGeometry(
  PROFILE.filter((_, i) => i % 2 === 0),
  1,
  0,
  Math.PI / 6
);

function balloon(kit: StreetKit, [x, y, z]: Point, size: number, colours: readonly Shade[]) {
  for (let i = 0; i < 12; i++)
    kit.shape(
      kit.fine ? PANEL : PLAIN_PANEL,
      'trim',
      colours[i % colours.length],
      [x, y, z],
      [size, size, size],
      [0, (i * Math.PI) / 6, 0]
    );
  kit.shape(DISC, 'trim', 0x6e5148, [x, y - size * 1.3, z], [size * 0.27, size * 0.27, 1], [Math.PI / 2, 0, 0]);
  kit.slab('trim', 0xa87c50, [x, y - size * 1.82, z], [size * 0.34, size * 0.26, size * 0.34]);
  for (const [dx, dz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ])
    kit.rod(
      'trim',
      0x8c6e5a,
      [x + dx * size * 0.16, y - size * 1.7, z + dz * size * 0.16],
      [x + dx * size * 0.18, y - size * 1.28, z + dz * size * 0.18],
      size * (kit.fine ? 0.012 : 0.03)
    );
}

function bigWheel(kit: StreetKit, x: number, z: number, radius: number) {
  const hub: Point = [x, radius + 5, z];
  const count = 16;
  const rim = (i: number, r: number, dz: number): Point => {
    const angle = (i / count) * Math.PI * 2;
    return [x + Math.cos(angle) * r, hub[1] + Math.sin(angle) * r, z + dz];
  };
  for (let i = 0; i < count; i++) {
    for (const dz of [-0.9, 0.9]) {
      kit.rod('trim', CREAM, rim(i, radius, dz), rim(i + 1, radius, dz), 0.2);
      kit.rod('trim', CREAM, [hub[0], hub[1], z + dz], rim(i, radius, dz), 0.09);
    }
    const [cx, cy] = rim(i, radius, 0);
    kit.box('trim', [0xf0a2b6, 0x9ed3cc, 0xf6d98e, 0xc7b4e2][i % 4], [cx, cy - 1.9, z], [1.5, 1.4, 1.5]);
    kit.shape(CONE, 'trim', CREAM, [cx, cy - 0.5, z], [1.05, 0.6, 1.05]);
  }
  for (const side of [-1, 1])
    for (const dz of [-2, 2]) kit.rod('trim', 0xe7dcd4, [x + side * radius * 0.5, 0, z + dz], hub, 0.32);
}

const HOTELS = [
  [-44, 22, 13],
  [-27, 30, 9],
  [-13, 17, 12],
  [14, 21, 11],
  [28, 34, 10],
  [43, 24, 14],
] as const;

export function seaside(kit: StreetKit, rng: Rng, arm: number) {
  kit.at(pickFloat(rng, -6, 6), 0, 126, Math.PI, () => {
    for (const [i, [x, h, w]] of HOTELS.entries()) {
      const wall = tinted(pickFrom(rng, [0xf2c4c6, 0xf7e3cd, 0xc8e2de, 0xd8d2ec, 0xf6dfae]), 0.96);
      const tall = h * pickFloat(rng, 0.85, 1.15);
      kit.box('trim', wall, [x, 0, 0], [w, tall, 9]);
      kit.box('trim', wall, [x, tall, 0], [w * 0.62, 2.6, 7]);
      kit.box('trim', CREAM, [x, tall, 0], [w * 0.16, 5.4, 7.4]);
      for (let y = 4; y < tall - 1; y += 3.1) {
        kit.sheet('trim', 0x86a9b4, [x - w / 2 + 0.8, y, 4.6], [w - 1.6, 0, 0], [0, 1.3, 0]);
        kit.box('trim', CREAM, [x, y - 0.5, 4.3], [w + 0.4, 0.32, 0.9]);
      }
      if (i % 2) kit.shape(CONE, 'trim', 0xe7a3a8, [x, tall + 5.4, 0], [w * 0.14, 2.6, w * 0.14]);
    }
    if (arm % 2 === 0) bigWheel(kit, pickFrom(rng, [-3, 4]), -4, 13);
  });
  for (let i = 0; i < 3; i++) {
    const stripes = pickFrom(rng, [
      [0xf08fa8, 0xfff2e2],
      [0x86c8c0, 0xfff2e2, 0xf6cf7c],
      [0xb9a2dc, 0xf6b9c8],
      [0xf4a97e, 0xfff2e2, 0xe57f9c],
    ]);
    balloon(
      kit,
      [(i - 1) * 24 + pickFloat(rng, -8, 8), pickFloat(rng, 30, 54), pickFloat(rng, 84, 128)],
      pickFloat(rng, 3.4, 5.4),
      stripes
    );
  }
}

const BUNTING = [0xef8fa8, 0xfff4e6, 0x8fcac0, 0xf6d080, 0xb9a6de];

export function bunting(kit: StreetKit, pennant: UvRect, half: number, height: number, z: number) {
  const sag = (x: number) => height - 1.2 * (1 - (x / half) ** 2);
  const count = 26;
  const each = (half * 2) / count;
  const reach = kit.fine ? 1 : 2;
  for (let i = 0; i < count; i++) {
    const [a, b, end] = [i, i + 1, i + reach].map((k) => -half + k * each);
    if (i % reach === 0) cord(kit, CREAM, [a, sag(a), z], [end, sag(end), z], 0.011);
    const colour = BUNTING[i % BUNTING.length];
    const [wide, drop] = [each * 0.84, 0.46];
    kit.sheet(
      'cloth',
      colour,
      [a + each * 0.08, sag(a) - drop, z],
      [wide, sag(b) - sag(a), 0],
      [0, drop, 0],
      colour,
      pennant
    );
  }
}
