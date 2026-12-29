import * as THREE from 'three';
import type { Bystander } from './bystanders';
import type { Rng } from './district-look';
import type { UvRect } from './mesh-batch';
import { makeRng, pickFloat } from './rng';
import { farBank } from './southbank-far-bank';
import type { FarFronts } from './southbank-far-fronts';
import { bookTable } from './southbank-trade';
import { iceCreamVan } from './southbank-van';
import { GALLEY } from './southbank-van-galley';
import type { VanPictures } from './southbank-van-paint';
import { bevelled, castBin, fishLamp } from './street-furniture';
import { type Point, type StreetKit, tinted } from './street-kit';
import { PAVEMENT_Y, ROAD_HALF } from './street-plan';
import { bench, festoon, tree } from './street-props';

export const BASIN = { from: 13.4, quays: 18.5 } as const;

const [IRON, GRANITE, TEAK] = [0x25312f, 0x9f998c, 0x8a5c38];
const LEAVES = [0x9fc96a, 0x86b95a, 0xb9d982];
const MAST = { x: 6.3, z: 13, high: 9.4 } as const;
const VAN = { x: 3.5, z: 11.2, yaw: Math.PI - 0.3 } as const;
const WHOLE: Point = [1, 1, 1];

interface SquarePictures {
  leaf: UvRect;
  flags: readonly UvRect[];
  banners: readonly UvRect[];
  fronts: FarFronts;
  van: VanPictures;
}

type Spot = readonly [x: number, z: number];

const EDGE: readonly Spot[] = [
  [12.6, BASIN.quays],
  [ROAD_HALF, BASIN.quays],
  [ROAD_HALF, BASIN.from],
  [-ROAD_HALF, BASIN.from],
  [-ROAD_HALF, BASIN.quays],
  [-12.6, BASIN.quays],
];

export function riverside(kit: StreetKit, rng: Rng, { leaf, flags, banners, fronts, van }: SquarePictures): void {
  glints(kit, makeRng(rng() * 2 ** 32));
  EDGE.slice(1).forEach((to, i) => railing(kit, EDGE[i], to));
  tree(kit, rng, leaf, -5.7, 10.4, 1.05, LEAVES);
  tree(kit, rng, leaf, 6, 15.9, 0.95, LEAVES);
  kit.at(-2.1, PAVEMENT_Y, 12.1, Math.PI, () => bench(kit, 0, 0, 0x9c6b42));
  kit.at(VAN.x, PAVEMENT_Y, VAN.z, VAN.yaw, () => iceCreamVan(kit, van));
  for (const [i, x] of [-MAST.x, MAST.x].entries()) {
    kit.rod('solid', 0xf6f1e4, [x, 0, MAST.z], [x, MAST.high, MAST.z], 0.06);
    kit.at(x, 0, MAST.z - 0.1, Math.PI, () =>
      kit.sheet('cloth', 0xffffff, [-0.6, 4.4, 0], [1.3, 0, 0], [0, 3.8, 0], 0xffffff, banners[i])
    );
  }
  festoon(
    MAST.x,
    MAST.high - 0.1,
    0.9,
    22,
    (x, y, i) =>
      kit.sheet('cloth', 0xffffff, [x - 0.22, y - 0.5, MAST.z], [0.44, 0, 0], [0, 0.5, 0], 0xffffff, flags[i % 6]),
    (a, b) => kit.rod('trim', 0xf6f1e4, a, b, 0.012),
    MAST.z
  );
  farBank(kit, fronts);
  if (!kit.fine) return;
  for (const x of [-5.7, 5.7]) kit.at(x, PAVEMENT_Y, BASIN.quays - 0.75, Math.PI, () => fishLamp(kit, IRON));
  kit.at(-3.7, PAVEMENT_Y, BASIN.from - 0.24, Math.PI, () => lifebuoy(kit));
  castBin(kit, -4.3, 12.7);
  for (const [x, z, yaw] of [
    [-4.5, 9.1, 0.12],
    [-4.7, 11.9, -0.06],
  ])
    kit.at(x, PAVEMENT_Y, z, Math.PI + yaw, () => bookTable(kit));
  for (const { x, z, yaw, cloth } of DECK_CHAIRS) kit.at(x, PAVEMENT_Y, z, yaw, () => deckChair(kit, cloth));
  kit.at(-4.5, 0, 64, Math.PI + 0.12, () => riverBoat(kit));
}

const byVan = (along: number, out: number): Spot => [
  VAN.x + Math.cos(VAN.yaw) * along + Math.sin(VAN.yaw) * out,
  VAN.z - Math.sin(VAN.yaw) * along + Math.cos(VAN.yaw) * out,
];

const APRON = { coat: 0xf2ecdf, shirt: 0xd4697d, bag: undefined, rucksack: undefined, scarf: undefined } as const;

export const COMPANY: readonly Bystander[] = [
  {
    at: byVan(-0.28, GALLEY.out),
    y: PAVEMENT_Y + GALLEY.floor,
    yaw: VAN.yaw,
    woman: true,
    wears: { ...APRON, scale: 0.9, hat: { kind: 'cap', colour: 0xd4697d } },
  },
  { at: byVan(-1.25, 1.62), yaw: VAN.yaw + Math.PI + 0.35, act: 'chat', wears: { weave: 'plain' } },
  {
    at: byVan(-0.72, 1.55),
    yaw: VAN.yaw + Math.PI - 0.1,
    wears: { scale: 0.68, weave: 'plain', bag: undefined, hat: undefined },
  },
  { at: [-0.15, BASIN.from - 0.48], yaw: 0.42, woman: true, act: 'chat', wears: { weave: 'plain' } },
  { at: [0.58, BASIN.from - 0.46], yaw: -0.38, woman: false, act: 'chat', wears: { weave: 'plain' } },
  { at: [-4.1, 10.45], yaw: Math.PI + 0.2, act: 'queue', wears: { weave: 'plain' } },
  { at: [-5.05, 13.05], yaw: Math.PI - 0.1, act: 'queue', wears: { weave: 'plain' } },
];

function glints(kit: StreetKit, rng: Rng) {
  if (kit.fine) return;
  kit.floor('trim', tinted(0x3f98ae, 1), -60, BASIN.from, 60, 87, 0.02);
  for (let i = 0; i < 90; i++) {
    const z = BASIN.from + 1.5 + rng() ** 1.6 * 58;
    const x = pickFloat(rng, -1, 1) * (z < BASIN.quays + 2 ? 4 : 9 + z * 0.55);
    const w = pickFloat(rng, 0.6, 2.4);
    kit.floor(i % 3 ? 'glow' : 'pulse', i % 2 ? 0xdff6f4 : 0x9fdce2, x, z, x + w, z + 0.09 + z * 0.0025, 0.05);
  }
}

function railing(kit: StreetKit, [x0, z0]: Spot, [x1, z1]: Spot) {
  const long = Math.hypot(x1 - x0, z1 - z0);
  const bays = Math.max(1, Math.round(long / 1.5));
  kit.at(x0, PAVEMENT_Y, z0, Math.atan2(z0 - z1, x1 - x0), () => {
    if (!kit.fine) {
      for (let i = 0; i <= bays; i++)
        kit.rod('solid', IRON, [(i / bays) * long, 0, 0], [(i / bays) * long, 1.1, 0], 0.035);
      for (const y of [0.62, 1.1]) kit.rod('solid', IRON, [0, y, 0], [long, y, 0], 0.035);
      return;
    }
    kit.slab('trim', tinted(GRANITE, 1.06), [long / 2, 0.04, 0], [long + 0.4, 0.16, 0.42]);
    for (let i = 0; i <= bays; i++) {
      const x = (i / bays) * long;
      kit.shape(bevelled(0.065, 0.98, 0.045, 0.008), 'iron', IRON, [x, 0.6, 0], WHOLE);
      kit.slab('iron', IRON, [x, 0.135, 0], [0.16, 0.03, 0.14]);
    }
    for (const y of [0.36, 0.6, 0.84]) kit.rod('iron', IRON, [0, y, 0], [long, y, 0], 0.013);
    kit.slab('iron', IRON, [long / 2, 1.075, 0], [long, 0.02, 0.06]);
    kit.shape(bevelled(1, 0.055, 0.13, 0.014), 'solid', TEAK, [long / 2, 1.11, 0], [long + 0.12, 1, 1]);
  });
}

const FLOAT = new THREE.TorusGeometry(1, 0.27, 8, 24);
{
  const [orange, white] = [new THREE.Color(0xe2562a), new THREE.Color(0xf3efe4)];
  const { position } = FLOAT.attributes;
  const tones = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) ((i % 25) % 6 < 2 ? white : orange).toArray(tones, i * 3);
  FLOAT.setAttribute('color', new THREE.BufferAttribute(tones, 3));
}

function lifebuoy(kit: StreetKit) {
  kit.shape(bevelled(0.09, 1.9, 0.09, 0.012), 'iron', 0xc8362c, [0, 0.95, 0], WHOLE);
  kit.shape(bevelled(0.78, 0.86, 0.05, 0.02), 'iron', 0xc8362c, [0, 1.42, 0.05], WHOLE);
  kit.shape(bevelled(0.86, 0.06, 0.2, 0.015), 'iron', 0xc8362c, [0, 1.88, 0.1], WHOLE);
  kit.shape(FLOAT, 'solid', 0xffffff, [0, 1.42, 0.13], [0.265, 0.265, 0.24]);
  kit.sheet('trim', 0xf3efe4, [-0.24, 0.72, 0.05], [0.48, 0, 0], [0, 0.2, 0]);
  for (const [y, w] of [
    [0.85, 0.36],
    [0.78, 0.28],
  ])
    kit.sheet('trim', 0x2b3336, [-w / 2, y, 0.054], [w, 0, 0], [0, 0.028, 0]);
}

const DECK_CHAIRS = [
  { x: -0.72, z: 9.75, yaw: 0.2, cloth: 0xb5493f },
  { x: -1.55, z: 9.45, yaw: -0.14, cloth: 0x2f7780 },
];

function deckChair(kit: StreetKit, colour: number) {
  const [wood, half] = [0xa9814f, 0.29];
  const sag = (t: number): Point => [0, 0.98 - 0.6 * t - 0.17 * Math.sin(Math.PI * t), -0.46 + 0.84 * t];
  for (const x of [-half, half]) {
    kit.slab('solid', wood, [x, 0.5, 0], [0.035, 1.36, 0.05], [-0.79, 0, 0]);
    kit.slab('solid', wood, [x * 0.9, 0.22, -0.03], [0.03, 1, 0.045], [1.14, 0, 0]);
  }
  for (const t of [0, 1]) {
    const [, y, z] = sag(t);
    kit.rod('solid', wood, [-half, y, z], [half, y, z], 0.018);
  }
  const [stripes, steps] = [5, 5];
  const each = (half * 2 - 0.04) / stripes;
  for (let k = 0; k < steps; k++) {
    const [, y0, z0] = sag(k / steps);
    const [, y1, z1] = sag((k + 1) / steps);
    for (let i = 0; i < stripes; i++) {
      const cloth = i % 2 ? 0xf1ebdc : colour;
      const x = -half + 0.02 + i * each;
      kit.sheet('trim', cloth, [x, y1, z1], [each, 0, 0], [0, y0 - y1, z0 - z1]);
      kit.sheet('trim', tinted(cloth, 0.86), [x, y0, z0], [each, 0, 0], [0, y1 - y0, z1 - z0]);
    }
  }
}

function riverBoat(kit: StreetKit) {
  const [white, navy, red] = [0xeef0ec, 0x24405c, 0xc4473a];
  kit.slab('trim', navy, [0, 0.36, 0], [14, 0.72, 3.4]);
  kit.slab('trim', navy, [7.3, 0.5, 0], [2, 0.6, 2.4], [0, 0, 0.3]);
  kit.slab('trim', white, [0, 0.8, 0], [14.6, 0.2, 3.5]);
  kit.slab('trim', white, [-0.8, 1.55, 0], [10.4, 1.4, 2.8]);
  for (let i = 0; i < 9; i++) kit.slab('trim', 0x2f4652, [-5.2 + i * 1.12, 1.62, 1.41], [0.86, 0.72, 0.03]);
  kit.slab('trim', red, [-0.8, 2.3, 0], [10.9, 0.12, 3.1]);
  kit.slab('trim', white, [3.4, 2.95, 0], [1.9, 1.2, 1.9]);
  kit.slab('trim', 0x2f4652, [3.4, 3.12, 0.96], [1.6, 0.5, 0.03]);
  for (let i = 0; i < 7; i++) kit.rod('trim', white, [-5.8 + i * 1.3, 2.36, 1.45], [-5.8 + i * 1.3, 3.2, 1.45], 0.035);
  kit.rod('trim', white, [-5.8, 3.2, 1.45], [2, 3.2, 1.45], 0.035);
  kit.rod('trim', white, [-6.6, 0.9, 0], [-6.9, 3.4, 0], 0.05);
  kit.sheet('trim', red, [-6.95, 2.6, 0], [-1.2, 0.1, 0.1], [0, 0.75, 0]);
  kit.sheet('trim', red, [-8.15, 2.7, 0.1], [1.2, -0.1, -0.1], [0, 0.75, 0]);
}
