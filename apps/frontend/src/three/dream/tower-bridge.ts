import type * as THREE from 'three';
import { HEART, heart, SWEETS } from '../confections';
import { DRUM, TRIANGLE } from '../front-shapes';
import { BALL } from '../goods-shapes';
import { lathed } from '../lathe';
import { limb } from '../stagecraft/bank-limb';
import { craft } from '../stagecraft/tower-bridge-craft';
import { prune } from '../stagecraft/tower-bridge-skyline';
import type { StreetKit } from '../street-kit';
import { BRIDGE_DEPTH, DECK } from '../tower-bridge-ships';
import type { Restyle } from '../world-set';
import { daylight, LAGOON } from './daylight';
import { satinBow } from './tower-bridge-bow';
import { swanBoats } from './tower-bridge-swans';
import { pinkYacht } from './tower-bridge-yacht';

const SATIN = 0xf23a8e;
const TOWER = 11.55;
const [SASH, WIDE] = [19.55, 1.3];

type River = THREE.Mesh<THREE.BufferGeometry, THREE.Material & { uniforms: Record<string, THREE.IUniform> }>;

const officeTower = (x: number, y: number, z: number, meshWidth: number) =>
  meshWidth > 150 && z > -91 && ((z < -75.5 && Math.abs(x) < 66) || (z < -69.4 && y > 8 && Math.abs(x + 33) < 5));
const cityFlag = (x: number, y: number, z: number) =>
  y > 32.3 && y < 33.2 && Math.abs(Math.abs(x) - 11.6) < 2.4 && z < -50 && z > -54;

function sash(kit: StreetKit) {
  const band = (x: number, z: number, wide: number, deep: number) => {
    for (const [grow, tall, tone] of [
      [0, WIDE, SATIN],
      [0.06, WIDE * 0.66, 0xff5aa4],
      [0.1, WIDE * 0.1, 0xffd0e3],
    ])
      kit.slab('trim', tone, [x, SASH, z], [wide + grow, tall, deep + grow]);
  };
  band(0, -BRIDGE_DEPTH, 17.4, 5.5);
  for (const side of [-1, 1]) band(side * TOWER, -BRIDGE_DEPTH, 6.4, 7.2);
}

const CAKES = [
  [-58, -84, 3.6],
  [-45, -83, 5],
  [-33.5, -80, 6.6],
  [-21.5, -84, 3.2],
  [21, -86, 3],
  [45, -85, 5.4],
  [57, -82, 4],
] as const;

/** The horizon is a patisserie. */
function cakes(kit: StreetKit) {
  CAKES.forEach(([x, z, size], n) => {
    kit.at(x, 0, z, 0, () => {
      let y = 2;
      for (let tier = 0; tier < 4; tier++) {
        const [radius, tall] = [size * (1 - tier * 0.21), size * 0.86];
        const sponge = SWEETS[(n + tier * 2) % SWEETS.length];
        kit.shape(DRUM, 'trim', sponge, [0, y, 0], [radius, tall, radius]);
        kit.shape(DRUM, 'trim', 0xfffaf4, [0, y + tall * 0.8, 0], [radius * 1.05, tall * 0.24, radius * 1.05]);
        for (let i = -3; i <= 3; i++) {
          const angle = i * 0.42 + tier * 0.2;
          const drip = tall * (0.16 + ((i * i + tier) % 3) * 0.1);
          const at = [Math.sin(angle) * radius, y + tall * 0.8 - drip * 0.5, Math.cos(angle) * radius] as const;
          kit.ball('trim', 0xfffaf4, at, [radius * 0.13, drip, radius * 0.1]);
          if (kit.fine) kit.ball('trim', 0xe8387f, [at[0] * 0.86, y + tall * 1.08, at[2] * 0.86], [0.24, 0.26, 0.24]);
        }
        y += tall;
      }
      if (n % 2) heart(kit, [0, y, 0], size * 0.7, 0xf0388c);
      else {
        kit.ball('trim', 0xe02a55, [0, y + size * 0.2, 0], [size * 0.22, size * 0.22, size * 0.22]);
        kit.rod('trim', 0x5aa36a, [0, y + size * 0.36, 0], [size * 0.16, y + size * 0.7, 0], 0.09);
      }
    });
  });
}

function bunting(kit: StreetKit) {
  for (const side of [-1, 1])
    for (let i = 0; i < 38; i++) {
      const x = side * (15 + i * 0.8);
      kit.shape(
        TRIANGLE,
        'trim',
        SWEETS[(i * 5) % SWEETS.length],
        [x, DECK - 0.95 - Math.abs(Math.sin(i * 0.52)) * 0.3, -BRIDGE_DEPTH + 2.42],
        [0.7, -0.95, 1]
      );
    }
}

function pennants(kit: StreetKit) {
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++)
      kit.slab(
        'trim',
        i % 2 ? 0xffffff : 0xff5fa8,
        [side * TOWER + 0.42 + i * 0.72, 32.95 - i * 0.05, -BRIDGE_DEPTH + Math.sin(i * 1.3) * 0.12],
        [0.74, 0.94 - i * 0.2, 0.05],
        [0, Math.sin(i * 1.3 + 0.8) * 0.18, -0.06]
      );
    kit.shape(HEART, 'trim', 0xf0388c, [side * TOWER, 33.4, -BRIDGE_DEPTH], [0.9, 0.9, 0.9]);
  }
}

const MOORING = { x: -4.2, y: 0.055, z: -14, bays: 4, bay: 1.5, sag: 0.17 };
const [STANCHION, FAR_STANCHION] = [
  lathed(
    [
      [0.21, 0],
      [0.21, 0.03],
      [0.08, 0.09],
      [0.05, 0.16],
      [0.045, 0.88],
      [0.08, 0.92],
      [0.08, 0.97],
      [0.03, 1],
    ],
    14
  ),
  lathed(
    [
      [0.21, 0],
      [0.06, 0.1],
      [0.05, 0.92],
      [0.1, 1.02],
      [0, 1.14],
    ],
    5
  ),
];
const [ROPE, FAR_ROPE] = [
  { sides: 7, steps: 12 },
  { sides: 4, steps: 4 },
].map((detail) =>
  limb(
    [0, 0.25, 0.5, 0.75, 1].map((t) => [t * MOORING.bay, -4 * t * (1 - t) * MOORING.sag, 0, 0.032] as const),
    detail
  )
);

function moorings(kit: StreetKit) {
  const { x, y, z, bays, bay } = MOORING;
  for (let i = 0; i < bays; i++) {
    const at = x + i * bay;
    kit.shape(kit.fine ? STANCHION : FAR_STANCHION, 'trim', 0xfff6fa, [at, y, z], [1, 1, 1]);
    if (kit.fine) kit.shape(BALL, 'trim', 0xe9b85a, [at, y + 1.06, z], [0.085, 0.085, 0.085]);
    for (const height of kit.fine ? [0.94, 0.5] : [0.94])
      kit.shape(kit.fine ? ROPE : FAR_ROPE, 'trim', SATIN, [at, y + height, z], [1, 1, 1]);
  }
}

export const towerBridge: Restyle = {
  paint: (colour, part) => {
    if (part.name === 'bridge-river') colour.set(0x1fa9b8);
  },
  *add({ kit, group, london, fine, onTick }) {
    prune(london, (x, y, z, width) => officeTower(x, y, z, width) || cityFlag(x, y, z));
    yield;
    if (!fine) daylight(london, 'bridge-river', LAGOON);
    cakes(kit);
    sash(kit);
    bunting(kit);
    pennants(kit);
    moorings(kit);

    const bow = craft('satin-bow', fine, 0.12, (own) => satinBow(own, 6.4, SATIN), { roughness: 0.34 });
    bow.position.set(0, SASH, -BRIDGE_DEPTH + 3.2);
    group.add(bow);

    const steamer = london.getObjectByName('thames-steamer');
    steamer?.clear();
    steamer?.add(craft('pink-yacht', fine, 0.1, pinkYacht, { roughness: 0.5 }));
    const river = london.getObjectByName('bridge-river') as River;
    const { steamerPaint, launchPaint } = river.material.uniforms;
    for (const hull of [steamerPaint, launchPaint]) hull?.value.set(0xffa9cf);
    yield;

    const glide = swanBoats(group, fine, [
      { centre: [-9.5, -24.5], reach: [3.6, 2.4], speed: 0.16, from: 1.2 },
      { centre: [2.4, -22.5], reach: [3, 1.8], speed: -0.18, from: 0.4 },
      { centre: [13.5, -25.5], reach: [4, 2.6], speed: 0.14, from: 3.4 },
      { centre: [-19.5, -30], reach: [3, 2], speed: -0.15, from: 5 },
    ]);
    onTick((t) => {
      glide(t);
      bow.rotation.set(0.012 * Math.sin(t * 0.9), 0, 0.012 * Math.sin(t * 0.7));
    });
  },
};
