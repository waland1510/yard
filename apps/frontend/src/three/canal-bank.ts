import * as THREE from 'three';
import { CHAMBER, copings, LOCK_HEAD, mooring, QUAY } from './canal-lock';
import { WAREHOUSE } from './canal-warehouses';
import { bushInStreet } from './foliage';
import { GROUND_TILE, groundMaterial } from './ground-surfaces';
import { railings } from './ironwork';
import { MeshBatch } from './mesh-batch';
import { BANK, WATER } from './mile-end-canal';
import { signMark } from './street-decals';
import { bevelled, castLantern, cycleStands, slattedBench, turned } from './street-furniture';
import { lit, type Point, type StreetKit, tinted, wallUv } from './street-kit';

const CORNER = 10.95;
const EDGE = CORNER + BANK;
const STONE = 0xa79f90;
const IRON = 0x1b2026;
const WHOLE: Point = [1, 1, 1];
const GREENS = [0x4a5f36, 0x58703e, 0x3c5230, 0x6b7a42];
const REEDS = [0x71824a, 0x5d7340, 0x7c8a52, 0x4c6338];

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
    const at = (share: number): Point => {
      const bent = share * (0.55 + 0.8 * share);
      return [root[0] + lean[0] * bent, root[1] + lean[1] * share, root[2] + lean[2] * bent];
    };
    const dye = REEDS[Math.floor(rng() * REEDS.length)];
    const turn = rng() * 3;
    const sway = head ? 0 : 0.35;
    for (const { from, to, wide, low, high } of BLADE) {
      const [a, b] = [at(from), at(to)];
      kit.sheet(
        'cloth',
        tinted(dye, high),
        b,
        [Math.cos(turn) * wide, 0, Math.sin(turn) * wide],
        [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
        tinted(dye, low),
        [sway, 1 - to ** 2, sway, 1 - from ** 2]
      );
    }
    if (head) bulrush(kit, at(BLADE[1].from), at(1), turn);
  }
}

const BLADE = [
  { from: 0, to: 0.55, wide: 0.026, low: 0.4, high: 0.8 },
  { from: 0.55, to: 1, wide: 0.014, low: 0.8, high: 1.15 },
] as const;

const MACE = [
  [0.001, 0],
  [0.017, 0.02],
  [0.022, 0.12],
  [0.022, 0.86],
  [0.016, 0.97],
  [0.004, 1],
] as const;
const PEAT = 0x523d1b;
const UPRIGHT = new THREE.Vector3(0, 1, 0);

function bulrush(kit: StreetKit, joint: Point, tip: Point, luck: number) {
  const stalk = new THREE.Vector3(tip[0] - joint[0], tip[1] - joint[1], tip[2] - joint[2]);
  const { x, y, z } = new THREE.Euler().setFromQuaternion(
    new THREE.Quaternion().setFromUnitVectors(UPRIGHT, stalk.clone().normalize())
  );
  const foot = stalk
    .clone()
    .multiplyScalar(0.46)
    .add(new THREE.Vector3(...joint));
  const size: Point = [1, stalk.length() * 0.4, 1];
  kit.shape(turned('bulrush', MACE, 7), 'solid', tinted(PEAT, 0.8 + (luck % 1) * 0.4), foot.toArray(), size, [x, y, z]);
}

const CURB = { wide: 0.46, high: 0.26, foot: 0.02, back: -0.04 } as const;

function parapet(kit: StreetKit, brick: number) {
  const { wide, high, foot, back } = CURB;
  const newel = (x: number) => kit.shape(turned('canal newel', NEWEL, 12), 'iron', IRON, [x, foot + high, back], WHOLE);
  for (const side of [-1, 1]) {
    const length = BANK * Math.SQRT2;
    const run = length + 0.05 + back - wide / 2;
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
      kit.at((side * (length + 0.1 - run)) / 2, foot, back, 0, () => copings(kit, run, [wide, high]));
      const spans = 3;
      for (let i = 0; i < spans; i++) {
        const [from, to] = [i, i + 1].map((k) => (k / spans - 0.5) * length);
        kit.at(0, foot + high, back, 0, () => railings(kit, [from + 0.1, 0], [to - 0.1, 0], 0.98, IRON));
      }
      for (let i = 1; i <= spans; i++) newel(side * (i / spans - 0.5) * length);
      if (side < 0) return;
      const corner = -(length / 2 + back);
      kit.at(corner, foot, back, 0, () => copings(kit, wide, [wide, high]));
      newel(corner);
    });
  }
}

const BED = { front: 0.5, back: -0.94, outer: 5.35, meets: 4.89, top: 0.62 } as const;

function shrub(kit: StreetKit, x: number, rose: boolean, bloom?: number) {
  const rng = kit.extra;
  const tall = 0.26 + rng() * 0.24;
  const z = -0.15 + rng() * 0.3;
  const size: Point = [0.36 + rng() * 0.14, tall, 0.42];
  for (let i = 0; i < 7; i++) {
    const [turn, out] = [i * 2.4 + rng(), 0.2 + rng() * 0.4];
    const tip: Point = [
      x + Math.cos(turn) * size[0] * out,
      BED.top - 0.1 + tall * (1 + rng() * 0.6),
      z + Math.sin(turn) * size[2] * out,
    ];
    kit.rod('bark', tinted(0x6a5440, 0.8 + rng() * 0.5), [x, BED.top - 0.1, z], tip, 0.009);
  }
  bushInStreet(
    kit,
    rng,
    { size, colours: rose ? [0x5b4a4e, 0x6d5358] : GREENS, spray: bloom ? 'box' : 'broad', cards: 96, leaf: 0.17 },
    [x, BED.top - 0.1 + tall, z]
  );
  if (!bloom) return;
  for (let k = 0; k < 6; k++) {
    const spot: Point = [x + (rng() - 0.5) * 0.6, BED.top + tall * 1.4 + rng() * 0.12, 0.05 + rng() * 0.25];
    bushInStreet(kit, rng, { size: [0.1, 0.07, 0.09], colours: [bloom], spray: 'blossom', cards: 6, leaf: 0.13 }, spot);
  }
}

function garden(kit: StreetKit, side: number, brick: number) {
  const { front, back, outer, meets, top } = BED;
  const wall = (z: number, thick: number, inner: number) => {
    const [middle, long] = [(-side * (inner - outer)) / 2, outer + inner];
    kit.box('wall', brick, [middle, 0, z], [long, top, thick]);
    kit.at(middle, top, z, 0, () => copings(kit, long, [thick + 0.1, 0.09]));
  };
  kit.at(side * 13.32, 0, -25.71, (side * Math.PI) / 4, () => {
    wall(front, 0.26, meets + front);
    wall(back, 0.22, meets + back);
    kit.box('wall', brick, [side * (outer - 0.11), 0, -0.23], [0.22, top, 1.2]);
    kit.at(side * (outer - 0.11), top, -0.22, Math.PI / 2, () => copings(kit, 1.08, [0.32, 0.09]));
    const soil: Point[] = [
      [side * 5.2, 0.54, 0.42],
      [-side * (meets + 0.42), 0.54, 0.42],
      [-side * (meets - 0.86), 0.54, -0.86],
      [side * 5.2, 0.54, -0.86],
    ];
    kit.ground('solid', 0x2d251f, side > 0 ? soil.reverse() : soil);
    const count = 16;
    for (let i = 0; i < count; i++)
      shrub(kit, side * (4.85 - (i / (count - 1)) * 9.2), i % 4 === 1, i % 3 ? undefined : i % 2 ? 0xb8506a : 0xd9cdbd);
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
  kit.at(-8.85, QUAY - 0.1, -22.1, Math.PI / 2, () => cycleStands(kit, 2));
  kit.at(9.2, QUAY - 0.1, -23.4, -Math.PI / 2, () => slattedBench(kit, 0, 0, 0x7a5a3c));
  kit.at(CHAMBER + 2.9, QUAY, LOCK_HEAD - 2.6, 0, () => locker(kit));
}

const LOCKER = 0x46564d;

function locker(kit: StreetKit) {
  const dark = tinted(LOCKER, 0.72);
  kit.box('solid', 0x5d5f60, [0, 0, 0], [0.86, 0.08, 0.56]);
  kit.shape(bevelled(0.92, 0.94, 0.6, 0.012), 'trim', LOCKER, [0, 0.55, 0], WHOLE);
  kit.slab('trim', dark, [0, 1.035, -0.1], [0.88, 0.07, 0.36]);
  kit.slab('trim', LOCKER, [0, 1.07, 0.01], [1.02, 0.035, 0.74], [0.13, 0, 0]);
  for (const side of [-1, 1]) {
    kit.shape(bevelled(0.415, 0.82, 0.024, 0.008), 'trim', tinted(LOCKER, 1.16), [side * 0.216, 0.55, 0.306], WHOLE);
    for (let i = 0; i < 4; i++)
      kit.slab('iron', IRON, [side * 0.216, 0.76 + i * 0.045, 0.321], [0.26, 0.016, 0.014], [0.5, 0, 0]);
    for (const y of [0.24, 0.84]) kit.slab('iron', IRON, [side * 0.4, y, 0.322], [0.09, 0.05, 0.014]);
    kit.slab('iron', IRON, [side * 0.47, 0.86, -0.02], [0.02, 0.06, 0.3]);
  }
  kit.slab('iron', 0xa9adab, [0.05, 0.56, 0.336], [0.03, 0.13, 0.04]);
  kit.slab('solid', 0xb08a3c, [0.05, 0.45, 0.336], [0.05, 0.05, 0.026]);
  signMark(kit, 'plate', [-0.216, 0.42, 0.3195], [0.13, 0.13]);
  const [handle, crank] = [0.5, 0.36];
  kit.slab('iron', 0x6d7173, [handle, 0.62, -0.02], [0.03, 0.52, 0.035]);
  kit.slab('iron', 0x6d7173, [handle, crank, 0.06], [0.03, 0.035, 0.18]);
  kit.slab('iron', 0x6d7173, [handle, 0.9, -0.02], [0.05, 0.08, 0.08]);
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
