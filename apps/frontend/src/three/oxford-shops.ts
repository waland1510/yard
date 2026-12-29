import * as THREE from 'three';
import { DISC } from './front-shapes';
import { clothesRail, handbag, mannequin, plinth, showcase } from './shop-window';
import { type StreetKit, tinted } from './street-kit';

export const STONE = 0xc9beac;
export const DRESSED = 0xd8cebd;
export const QUARTER = Math.PI / 2;

type Around = (angle: number, out: number, draw: () => void) => void;

const SHOP = { width: 2.36, height: 2.72, depth: 1.5, sill: 0.46 } as const;
const COVERS = [0xb23a4c, 0xc98a3a, 0x5c2f63, 0x2f5a6d, 0xcfc3a8, 0x7b2430, 0x34406e, 0x8b9c6a] as const;
const CLOTHES = [0x1d2c4d, 0x43407f, 0xc9bcd6, 0xb0485c, 0x1f5a70, 0x2a2a2e] as const;

export function groundFloor(kit: StreetKit, goods: StreetKit, around: Around) {
  const rng = goods.extra;
  for (const side of [-1, 1]) {
    for (const offset of [0.15, 0.267, 0.383, 0.5]) {
      around(side * offset * QUARTER, 0, () => {
        kit.box('trim', 0x4a4543, [0, 0, 0.02], [0.66, 0.44, 0.42]);
        kit.box('trim', 0x7d7469, [0, 0.44, -0.03], [0.48, 2.82, 0.3]);
        for (let course = 0; course < 7; course++) {
          const tone = tinted(STONE, [0.92, 0.84, 0.88][course % 3]);
          kit.box('trim', tone, [0, 0.46 + course * 0.4, 0], [0.56, 0.37, 0.34]);
        }
        kit.box('trim', DRESSED, [0, 3.24, 0.02], [0.66, 0.16, 0.44]);
      });
    }
    for (let bay = 0; bay < 3; bay++) {
      const angle = side * (0.208 + bay * 0.117) * QUARTER;
      around(angle, 0.02, () => {
        kit.box('trim', 0x2a2228, [0, 0, -0.06], [SHOP.width + 0.2, SHOP.sill, 0.2]);
        for (const x of [-SHOP.width / 2, 0, SHOP.width / 2]) {
          kit.box('trim', 0x6d5a3e, [x, SHOP.sill, 0], [0.05, SHOP.height, 0.08]);
        }
        kit.box('trim', 0x6d5a3e, [0, SHOP.sill + 2.12, 0], [SHOP.width, 0.05, 0.08]);
        showcase(goods, { ...SHOP, back: side < 0 ? 0x5e3048 : 0x7d93a3, floor: side < 0 ? 0x2c1b22 : 0x9c938a });
        if (side < 0) records(goods, bay, rng);
        else fashion(goods, bay, rng);
      });
    }
  }
}

function records(goods: StreetKit, bay: number, rng: () => number) {
  const { sill } = SHOP;
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 6; col++) {
      const [x, y] = [(col - 2.5) * 0.38, sill + 0.24 + row * 0.38];
      const cover = COVERS[Math.floor(rng() * COVERS.length)];
      goods.sheet('ware', cover, [x - 0.155, y, -1.46], [0.31, 0, 0], [0, 0.31, 0.03]);
      const label = COVERS[Math.floor(rng() * COVERS.length)];
      goods.sheet('ware', label, [x - 0.1, y + 0.05 + rng() * 0.12, -1.45], [0.2, 0, 0], [0, 0.07, 0.008]);
    }
  }
  const r = [0.68, 0.74, 0.7][bay];
  goods.shape(DISC, 'ware', 0x0b0a0d, [0, sill + 1.28, -0.5], [r, r, 1]);
  for (const ring of [0.93, 0.78, 0.63, 0.5]) {
    goods.shape(DISC, 'ware', 0x2c2931, [0, sill + 1.28, -0.498 + (1 - ring) * 0.02], [r * ring, r * ring, 1]);
    goods.shape(
      DISC,
      'ware',
      0x0e0d11,
      [0, sill + 1.28, -0.497 + (1 - ring) * 0.02],
      [r * ring - 0.012, r * ring - 0.012, 1]
    );
  }
  goods.shape(DISC, 'ware', [0xd6455f, 0xd98d33, 0x3d87a3][bay], [0, sill + 1.28, -0.478], [r * 0.34, r * 0.34, 1]);
  goods.shape(DISC, 'ware', 0x141216, [0, sill + 1.28, -0.476], [r * 0.05, r * 0.05, 1]);
  for (const side of [-1, 1]) {
    goods.rod(
      'ware',
      0x8c8f96,
      [side * r * 0.6, sill + 1.28 + r * 0.8, -0.5],
      [side * r * 0.6, sill + 2.7, -0.5],
      0.006
    );
    plinth(goods, [side * 0.74, sill, -0.62], [0.62, 0.3, 0.42], 0x6b4a2f);
    for (let i = 0; i < 9; i++) {
      const cover = COVERS[Math.floor(rng() * COVERS.length)];
      goods.slab('ware', cover, [side * 0.74, sill + 0.36, -0.46 - i * 0.036], [0.5, 0.31, 0.012], [-0.16, 0, 0]);
    }
  }
}

function fashion(goods: StreetKit, bay: number, rng: () => number) {
  const { sill } = SHOP;
  const looks = [
    ['gown', 0x8f1f38, 0xd9b77a],
    ['coat', 0xb9955f, 0x26262c],
    ['skirt', 0x24405e, 0xd8d2c6],
    ['gown', 0x1c4a49, 0xc7c3ba],
    ['coat', 0x33343d, 0xb9b4aa],
    ['skirt', 0xc9a23e, 0x2a2024],
  ] as const;
  clothesRail(goods, [0, sill, -1.22], SHOP.width - 0.5, CLOTHES, rng);
  for (const [slot, x] of [
    [bay * 2, -0.62],
    [bay * 2 + 1, 0.6],
  ]) {
    const [garment, cloth, trim] = looks[slot];
    plinth(goods, [x, sill, -0.6], [0.7, 0.1, 0.6], 0x9c948a);
    goods.at(x, sill + 0.1, -0.6, 0, () => {
      goods.within(new THREE.Matrix4().makeScale(0.98, 0.98, 0.98), () =>
        mannequin(goods, [0, 0, 0], { garment, cloth, trim }, x < 0 ? 0.35 : -0.4)
      );
    });
  }
  plinth(goods, [0, sill, -0.42], [0.36, 0.42, 0.3], 0xa39b8f);
  handbag(goods, [0, sill + 0.42, -0.42], 0.27, [0x7a2230, 0x23303c, 0x8d5b2c][bay]);
}
