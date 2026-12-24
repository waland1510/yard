import * as THREE from 'three';
import { CHAMBER, copings, LOCK_HEAD, mooring, QUAY } from './canal-lock';
import { WAREHOUSE } from './canal-warehouses';
import { bushInStreet } from './foliage';
import { DISC } from './front-shapes';
import { GROUND_TILE, groundMaterial } from './ground-surfaces';
import { railings } from './ironwork';
import { MeshBatch } from './mesh-batch';
import { BANK, WATER } from './mile-end-canal';
import { drape } from './raise-set';
import { bevelled, castLantern, cycleStands, slattedBench, turned } from './street-furniture';
import { lit, type Point, type StreetKit, tinted, wallUv } from './street-kit';

const CORNER = 10.95;
const EDGE = CORNER + BANK;
const STONE = 0xa79f90;
const IRON = 0x1b2026;
const WHOLE: Point = [1, 1, 1];
const GREENS = [0x4a5f36, 0x58703e, 0x3c5230, 0x6b7a42];
const REEDS = [0x71824a, 0x5d7340, 0x8b8a55, 0x4c6338];

const NEWEL = [
  [0.1, 0],
  [0.1, 0.12],
  [0.06, 0.18],
  [0.05, 0.98],
  [0.085, 1.02],
  [0.085, 1.07],
  [0.03, 1.1],
  [0.075, 1.17],
  [0.075, 1.23],
  [0.001, 1.3],
] as const;

function reeds(kit: StreetKit, x: number, z: number, count: number, spread: number) {
  const rng = kit.extra;
  for (let i = 0; i < count; i++) {
    const [angle, away] = [rng() * Math.PI * 2, Math.sqrt(rng()) * spread];
    const root: Point = [x + Math.cos(angle) * away, WATER - 0.05, z + Math.sin(angle) * away * 0.6];
    const head = i % 9 === 0;
    const tall = (head ? 1.05 : 0.5) + rng() * 0.55;
    const lean: Point = [(rng() - 0.5) * 0.62, tall, (rng() - 0.5) * 0.4];
    const at = (share: number, bend = 0): Point => [
      root[0] + lean[0] * share * (1 + bend),
      root[1] + lean[1] * share,
      root[2] + lean[2] * share * (1 + bend),
    ];
    const dye = REEDS[Math.floor(rng() * REEDS.length)];
    const turn = rng() * 3;
    for (const [from, to, wide, low, high] of [
      [0, 0.55, 0.026, 0.4, 0.8],
      [0.55, 1, 0.014, 0.8, 1.15],
    ]) {
      const [a, b] = [at(from), at(to, 0.35)];
      drape(
        kit,
        tinted(dye, high),
        b,
        [Math.cos(turn) * wide, 0, Math.sin(turn) * wide],
        [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
        0.25,
        tinted(dye, low)
      );
    }
    if (head) kit.rod('solid', 0x4f3620, at(0.88), at(1.04), 0.022);
  }
}

function lilies(kit: StreetKit, x: number, z: number, count: number) {
  const rng = kit.extra;
  for (let i = 0; i < count; i++) {
    const [angle, away] = [rng() * Math.PI * 2, Math.sqrt(rng()) * 0.95];
    const r = 0.08 + rng() * 0.1;
    const at: Point = [x + Math.cos(angle) * away, WATER + 0.025 + i * 0.0006, z + Math.sin(angle) * away * 0.7];
    kit.shape(DISC, 'solid', tinted(0x3f5c34, 0.7 + rng() * 0.6), at, [r, r, 1], [-Math.PI / 2, 0, rng() * 6]);
    if (i % 7) continue;
    for (let k = 0; k < 6; k++)
      kit.slab(
        'solid',
        0xe9dcd6,
        [at[0] + Math.cos(k) * 0.03, at[1] + 0.03, at[2] + Math.sin(k) * 0.03],
        [0.05, 0.05, 0.02],
        [0.5, k, 0]
      );
  }
}

function parapet(kit: StreetKit, brick: number) {
  for (const side of [-1, 1]) {
    const length = BANK * Math.SQRT2;
    kit.at((side * BANK) / 2, 0, -CORNER - BANK / 2, (side * Math.PI) / 4, () => {
      kit.sheet(
        'wall',
        tinted(brick, 0.5),
        [length / 2, -0.2, -0.24],
        [-length, 0, 0],
        [0, 0.42, 0],
        brick,
        wallUv(0, 0, length, 0.42)
      );
      kit.at(0, 0.02, -0.04, 0, () => copings(kit, length + 0.1, [0.46, 0.26]));
      const spans = 3;
      for (let i = 0; i < spans; i++) {
        const [from, to] = [i, i + 1].map((k) => (k / spans - 0.5) * length);
        kit.at(0, 0.28, -0.04, 0, () => railings(kit, [from + 0.1, 0], [to - 0.1, 0], 0.98, IRON));
      }
      for (let i = 0; i <= spans; i++)
        kit.shape(turned('canal newel', NEWEL, 12), 'iron', IRON, [(i / spans - 0.5) * length, 0.28, -0.04], WHOLE);
    });
  }
}

function garden(kit: StreetKit, side: number, brick: number) {
  const rng = kit.extra;
  kit.at(side * 13.32, 0, -25.71, (side * Math.PI) / 4, () => {
    kit.box('wall', brick, [0, 0, 0.5], [10.7, 0.62, 0.26]);
    kit.at(0, 0.62, 0.5, 0, () => copings(kit, 10.8, [0.36, 0.09]));
    kit.box('solid', 0x2d251f, [0, 0, -0.2], [10.6, 0.56, 1.3]);
    for (let i = 0; i < 17; i++) {
      const x = ((i + 0.5) / 17 - 0.5) * 10.3;
      const tall = 0.26 + rng() * 0.24;
      const size: Point = [0.36 + rng() * 0.14, tall, 0.42];
      const colours = i % 4 === 1 ? [0x5b4a4e, 0x6d5358] : GREENS;
      bushInStreet(kit, rng, { size, colours, spray: i % 3 ? 'broad' : 'box', cards: 44, leaf: 0.2 }, [
        x,
        0.52 + tall,
        -0.15 + rng() * 0.3,
      ]);
      if (i % 3) continue;
      for (let k = 0; k < 6; k++) {
        const spot: Point = [x + (rng() - 0.5) * 0.7, 0.62 + tall * 1.5 + rng() * 0.12, 0.05 + rng() * 0.3];
        bushInStreet(
          kit,
          rng,
          { size: [0.1, 0.07, 0.09], colours: [i % 2 ? 0xb8506a : 0xd9cdbd], spray: 'blossom', cards: 6, leaf: 0.13 },
          spot
        );
      }
    }
  });
}

export function canalBanks(kit: StreetKit, brick: number) {
  parapet(kit, brick);
  for (const side of [-1, 1]) {
    const run = -LOCK_HEAD - EDGE;
    const [middle, inner] = [-(EDGE + run / 2), side * BANK];
    kit.sheet(
      'wall',
      tinted(brick, 0.45),
      [inner, -0.2, side > 0 ? LOCK_HEAD : -EDGE],
      [0, 0, side * run],
      [0, QUAY + 0.1, 0],
      brick,
      wallUv(0, 0, run, 0.69)
    );
    kit.at(inner + side * 0.24, QUAY - 0.13, middle, Math.PI / 2, () => copings(kit, run, [0.56, 0.15]));
    for (let step = 0; step < 3; step++) {
      const rise = (QUAY - 0.12) / 3;
      const size: Point = [2.95, rise * (step + 1), 0.4];
      kit.shape(
        bevelled(1, 1, 1, 0.02),
        'trim',
        tinted(STONE, 0.95 - step * 0.05),
        [side * 8.27, size[1] / 2, -18.25 - step * 0.36],
        size
      );
    }
    kit.box('wall', brick, [side * 9.86, 0, -24.8], [0.24, QUAY + 0.1, 11.4]);
    kit.at(side * 9.86, QUAY + 0.1, -24.8, Math.PI / 2, () => copings(kit, 11.4, [0.32, 0.08]));
    for (const z of [-19.4, -23.6, -27.9]) mooring(kit, side * 6.56, z);
    for (const z of [-20.3, -28.6]) {
      kit.at(side * 7.15, QUAY - 0.1, z, 0, () => castLantern(kit, IRON, lit(0xffd6a0, 1.5), 3.5));
      const near = z > -25;
      kit.light({ colour: 0xffb870, intensity: near ? 0.95 : 0.8, reach: 11, size: 0.5, hooded: true, key: near }, [
        side * 7.15,
        3.9,
        z,
      ]);
    }
    garden(kit, side, brick);
    const soil: Point[] = [
      [side * 9.9, 0.1, -22.3],
      [side * 18.3, 0.1, -30.7],
      [side * 9.9, 0.1, -30.7],
    ];
    kit.ground('solid', 0x38332a, side > 0 ? soil : [...soil].reverse());
    reeds(kit, side * 2.75, -14.35, 70, 0.55);
    reeds(kit, side * 5.75, -28.6, 60, 0.55);
    reeds(kit, side * 1.15, -12.85, 60, 0.5);
  }
  lilies(kit, 0.2, -13.9, 34);
  kit.at(-8.85, QUAY - 0.1, -22.1, Math.PI / 2, () => cycleStands(kit, 2));
  kit.at(9.2, QUAY - 0.1, -23.4, -Math.PI / 2, () => slattedBench(kit, 0, 0, 0x7a5a3c));
  kit.box('trim', 0x3f4a44, [CHAMBER + 2.9, QUAY, LOCK_HEAD - 2.6], [0.9, 1.05, 0.6]);
  kit.slab('trim', 0x2f3833, [CHAMBER + 2.9, QUAY + 1.09, LOCK_HEAD - 2.6], [1, 0.08, 0.72]);
}

export function towpath(): THREE.Mesh {
  const paving = new MeshBatch();
  const white = new THREE.Color(1, 1, 1);
  for (const side of [-1, 1]) {
    const [from, to] = [side * 8.27 - 1.47, side * 8.27 + 1.47];
    const corners: Point[] = [
      [from, QUAY - 0.115, -18.9],
      [to, QUAY - 0.115, -18.9],
      [to, QUAY - 0.115, WAREHOUSE.z],
      [from, QUAY - 0.115, WAREHOUSE.z],
    ];
    paving.fan(new THREE.Matrix4(), corners, white, GROUND_TILE.setts);
  }
  const mesh = new THREE.Mesh(paving.geometry(), groundMaterial('setts', { quality: 'high', wet: true }));
  mesh.name = 'towpath';
  mesh.receiveShadow = true;
  return mesh;
}

export const FESTOON = { half: WAREHOUSE.x - WAREHOUSE.width / 2 + 0.5, y: 10.4, z: WAREHOUSE.z + 0.35 };
