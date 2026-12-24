import * as THREE from 'three';
import { carvedFront, raiseFronts, type Storey, sash } from './carved-front';
import { columnShaft, leafCapital } from './classical-parts';
import { bushInStreet } from './foliage';
import { ledge } from './front-shapes';
import { lathed } from './lathe';
import { makeRng } from './rng';
import { raiseDressing } from './set-dressing';
import { handbag, mannequin, plinth, raiseDisplays, showcase } from './shop-window';
import { windowBox } from './street-furniture';
import { BULB, lit, type Point, type Shade, StreetKit, shade } from './street-kit';

export interface Boutique {
  x: number;
  z: number;
  yaw: number;
  /** From -2 on the far left to 2 on the far right. */
  index: number;
  height: number;
  paint: number;
}

const WIDTH = 11.8;
const DRESSED = 0xdccfb8;
const BRASS = 0x86683a;
const SHOP = { width: 3.84, height: 3.16, depth: 1.9, sill: 0.52 } as const;
const GROUND = 5.02;
const DIAMOND = lit(0xe8f2ff, 3.4);

const BUST = lathed(
  [
    [0.17, 0],
    [0.22, 0.06],
    [0.235, 0.2],
    [0.2, 0.32],
    [0.1, 0.42],
    [0.066, 0.5],
    [0.06, 0.7],
    [0, 0.71],
  ],
  16
).scale(1, 1, 0.62);

function necklace(goods: StreetKit, [x, y, z]: Point, velvet: Shade, stone: Shade) {
  goods.shape(BUST, 'solid', velvet, [x, y, z], [1.25, 1.25, 1.25]);
  for (let i = -8; i <= 8; i++) {
    const t = i / 8;
    const drop = 0.2 * (1 - t * t);
    const size = 0.012 + 0.012 * (1 - Math.abs(t));
    const spot: Point = [x + t * 0.125, y + 0.53 - drop, z + 0.085 + drop * 0.42];
    goods.shape(BULB, i % 2 ? 'glow' : 'solid', i % 2 ? DIAMOND : stone, spot, [size, size, size]);
  }
  goods.shape(BULB, 'solid', stone, [x, y + 0.29, z + 0.178], [0.032, 0.045, 0.024]);
}

function stock(goods: StreetKit, index: number, side: number, paint: number) {
  const { sill } = SHOP;
  const floor = (x: number, height: number): Point => [x, sill + height, -0.72];
  if (index === 0) {
    const gowns = side < 0 ? [0x1f3f8a, 0xa81534] : [0x6d1730, 0x0c5a49];
    for (const [i, x] of [-0.98, 0.92].entries()) {
      plinth(goods, [x, sill, -0.8], [1.05, 0.14 + i * 0.12, 0.9], 0x9c8d76);
      const turn = side * (i ? -0.3 : 0.28);
      mannequin(goods, floor(x, 0.14 + i * 0.12), { garment: 'gown', cloth: gowns[i], trim: 0xd7b06a }, turn);
    }
    plinth(goods, [0, sill, -0.5], [0.42, 0.5, 0.36], 0x94856f);
    handbag(goods, [0, sill + 0.5, -0.5], 0.28, side < 0 ? 0x2a2024 : 0xc79a5a);
    return;
  }
  if (index < 0) {
    for (const [x, high, stone] of [
      [-1.25, 0.62, 0x0d7a52],
      [0, 0.98, 0xb0152f],
      [1.25, 0.62, 0x2447a8],
    ] as const) {
      plinth(goods, [x, sill, -0.8], [0.74, high, 0.66], 0x2b2730);
      necklace(goods, [x, sill + high, -0.74], 0x15141a, stone);
    }
    for (const x of [-0.62, 0.62]) {
      plinth(goods, [x, sill, -0.42], [0.4, 0.24, 0.34], 0x3a3440);
      goods.slab('solid', 0xe9e0d0, [x, sill + 0.31, -0.44], [0.26, 0.02, 0.2], [0.6, 0, 0]);
      goods.shape(BULB, 'glow', DIAMOND, [x, sill + 0.35, -0.42], [0.022, 0.022, 0.022]);
    }
    return;
  }
  if (index === 2) {
    for (const [i, x] of [-1.1, 0.1, 1.25].entries()) {
      plinth(goods, [x, sill, -0.8], [0.8, 0.1, 0.8], 0x5b4632);
      const look = {
        garment: 'coat',
        cloth: [0x2c3347, 0x6b5136, 0x3d4a3f][i],
        trim: [0x8a8d96, 0x2a2523, 0xcfc4ae][i],
      };
      mannequin(goods, floor(x, 0.1), { ...look, garment: 'coat' }, [0.3, -0.1, -0.35][i]);
    }
    return;
  }
  for (const [row, high] of [0.34, 1.32].entries()) {
    goods.box(
      'solid',
      shade(paint).clone().multiplyScalar(1.6),
      [0, sill + high - 0.05, -0.95 - row * 0.4],
      [3.4, 0.05, 0.5]
    );
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.86 + row * 0.12;
      const leather = [0x8a1c30, 0x20242e, 0xb98a55, 0x5a2b1c, 0xd8cbb8, 0x7c2433, 0x3a4a3c, 0xa9672f][i + row * 4];
      handbag(goods, [x, sill + high, -0.92 - row * 0.4], 0.44 - (i % 2) * 0.09, leather);
    }
  }
}

function shopfront(kit: StreetKit, goods: StreetKit, { index, paint }: Boutique) {
  const lighter = shade(paint).clone().multiplyScalar(1.5);
  for (const side of [-1, 1]) {
    const x = side * 3.44;
    kit.box('trim', paint, [x, 0, -0.04], [SHOP.width + 0.1, SHOP.sill, 0.24]);
    kit.box('trim', lighter, [x, 0.12, -0.02], [SHOP.width - 0.3, 0.28, 0.24]);
    kit.box('trim', BRASS, [x, SHOP.sill, 0.02], [SHOP.width + 0.1, 0.045, 0.2]);
    for (const edge of [-1, 1]) {
      kit.box('trim', BRASS, [x + (edge * SHOP.width) / 2, SHOP.sill, 0.02], [0.05, SHOP.height, 0.08]);
    }
    kit.box('trim', BRASS, [x, SHOP.sill + SHOP.height - 0.05, 0.02], [SHOP.width, 0.05, 0.08]);
    goods.at(x, 0, 0, 0, () => {
      const back = index === 0 ? 0xb39f7e : index < 0 ? 0x8ba59c : index === 1 ? 0xa57f6c : 0x8f7a5c;
      showcase(goods, { ...SHOP, back, floor: index < 0 ? 0x4a5552 : 0x8d7d65 });
      for (let i = 0; i < 4; i++) {
        const panel = (i - 1.5) * 0.92;
        for (const [px, w] of [
          [panel - 0.38, 0.03],
          [panel + 0.38, 0.03],
        ]) {
          goods.box('solid', shade(back).clone().multiplyScalar(1.25), [px, 0.9, -SHOP.depth + 0.02], [w, 2.4, 0.03]);
        }
      }
      stock(goods, index, side, paint);
    });
  }
  for (const x of [-5.63, -1.28, 1.28, 5.63]) {
    kit.box('trim', paint, [x, 0, 0], [0.52, 3.72, 0.44]);
    kit.box('trim', lighter, [x, 0, 0.03], [0.6, 0.42, 0.5]);
    kit.box('trim', lighter, [x, 0.66, 0.05], [0.28, 2.6, 0.4]);
    kit.box('trim', paint, [x, 0.72, 0.056], [0.2, 2.48, 0.4]);
    kit.box('trim', lighter, [x, 3.46, 0.03], [0.62, 0.2, 0.52]);
    kit.box('trim', BRASS, [x, 3.4, 0.04], [0.58, 0.04, 0.5]);
  }
  kit.box('trim', paint, [0, 3.68, 0], [WIDTH, 1.22, 0.62]);
  ledge(kit, lighter, [0, 3.68, 0.31], [WIDTH, 0.12, 0.08]);
  ledge(kit, lighter, [0, 4.78, 0.31], [WIDTH, 0.12, 0.2]);
  ledge(kit, lighter, [0, 4.9, 0.1], [WIDTH, 0.13, 0.6]);
  const dark = 0x57504a;
  kit.sheet('trim', dark, [-WIDTH / 2, 0, -4.5], [WIDTH, 0, 0], [0, GROUND, 0]);
  kit.sheet('trim', dark, [-WIDTH / 2, 3.69, -4.5], [WIDTH, 0, 0], [0, 0, 4.5]);
  doorway(kit, goods, paint);
}

function doorway(kit: StreetKit, goods: StreetKit, paint: number) {
  const back = -1.05;
  for (const side of [-1, 1]) kit.box('trim', paint, [side * 1.08, 0, back / 2 - 0.1], [0.1, 3.7, 1]);
  kit.box('trim', 0xcfc6b8, [0, 0, back / 2], [2.1, 0.09, 1.1]);
  kit.sheet('trim', shade(paint), [-1.05, 3.69, back], [2.1, 0, 0], [0, 0, 1.05]);
  for (const side of [-1, 1]) {
    const x = side * 0.5;
    for (const edge of [-0.46, 0.46]) kit.box('trim', BRASS, [x + edge, 0.09, back], [0.075, 3.05, 0.07]);
    for (const [y, h] of [
      [0.09, 0.3],
      [2.44, 0.07],
      [3.08, 0.08],
    ]) {
      kit.box('trim', BRASS, [x, y, back], [0.98, h, 0.07]);
    }
    kit.rod('trim', 0xe8cd93, [side * 0.12, 0.95, back + 0.09], [side * 0.12, 1.75, back + 0.09], 0.018);
  }
  goods.at(0, 0, back, 0, () => {
    showcase(goods, { width: 2.06, height: 3.58, depth: 3.2, sill: 0.1, back: 0xa88a63, floor: 0x5f2b2f });
    goods.box('solid', 0x4b2f1f, [0, 0.1, -2.7], [1.3, 0.78, 0.42], 0x8b6238);
    goods.rod('solid', 0xd9cdbb, [0, 0.88, -2.7], [0, 1.16, -2.7], 0.07);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      const spot: Point = [Math.sin(a) * 0.16, 1.28 + (i % 3) * 0.09, -2.7 + Math.cos(a) * 0.12];
      goods.shape(BULB, 'solid', i % 3 ? 0xb9334a : 0xf0e2cc, spot, [0.075, 0.07, 0.075]);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      goods.ball('glow', lit(0xffdca8, 3), [Math.sin(a) * 0.24, 2.6, -1.5 + Math.cos(a) * 0.24], [0.04, 0.06, 0.04]);
    }
  });
}

function balcony(iron: StreetKit, x: number, y: number) {
  iron.box('solid', DRESSED, [x, y - 0.16, 0.34], [1.96, 0.14, 0.66]);
  for (const side of [-1, 1]) iron.box('solid', DRESSED, [x + side * 0.7, y - 0.42, 0.24], [0.14, 0.27, 0.4]);
  for (const h of [0.06, 0.84]) iron.box('iron', 0x15161a, [x, y + h, 0.62], [1.9, 0.045, 0.045]);
  for (let i = 0; i <= 14; i++) iron.box('iron', 0x15161a, [x + (i / 14 - 0.5) * 1.88, y, 0.62], [0.022, 0.86, 0.022]);
  for (const side of [-1, 1]) {
    iron.box('iron', 0x15161a, [x + side * 0.94, y + 0.84, 0.32], [0.04, 0.045, 0.6]);
    for (let i = 0; i < 4; i++) iron.box('iron', 0x15161a, [x + side * 0.94, y, 0.1 + i * 0.15], [0.022, 0.86, 0.022]);
  }
}

const GABLE = [
  [0.55, 0],
  [5.8, 0],
  [5.8, 2.1],
  [1.5, 2.1],
] as const;

function roof(kit: StreetKit, height: number, near: boolean) {
  const slate = 0x3c404b;
  kit.sheet('trim', slate, [-WIDTH / 2, height, -0.55], [WIDTH, 0, 0], [0, 2.1, -0.95], 0x4d525e);
  kit.box('trim', 0x2d3038, [0, height + 2.06, -3.6], [WIDTH, 0.14, 4.4]);
  kit.at(WIDTH / 2, height, 0, Math.PI / 2, () => kit.outline('trim', slate, GABLE));
  kit.at(-WIDTH / 2, height, 0, -Math.PI / 2, () =>
    kit.outline('trim', slate, GABLE.map(([x, y]) => [-x, y] as const).reverse())
  );
  for (let i = -2; i <= 2; i++) {
    const x = i * 2.36;
    kit.at(x, height + 0.12, -0.32, 0, () => {
      kit.box('trim', slate, [0, 0, -0.55], [1.24, 1.62, 1.02]);
      kit.box('trim', DRESSED, [-0.53, 0, 0], [0.18, 1.6, 0.12]);
      kit.box('trim', DRESSED, [0.53, 0, 0], [0.18, 1.6, 0.12]);
      ledge(kit, DRESSED, [0, 1.6, -0.06], [1.46, 0.14, 0.24]);
      const hole = { x: 0, y: 0.1, w: 0.86, h: 1.48 };
      if (near) sash(kit, hole, -0.02, [2, 4], 0xe8e2d6);
      const bars = near ? undefined : { colour: shade(0xe8e2d6), width: 0.022 };
      const light = kit.extra() < 0.3 ? 1 : 0;
      kit.room(
        { kind: 'home', room: [2.3, 2.2, 3, 0.4], panes: [2, 4], light, drapes: 1, bars },
        [0, 0.1, 0.0],
        [0.86, 1.48]
      );
    });
  }
}

export function bondFronts(
  group: THREE.Group,
  houses: readonly Boutique[],
  tubs: readonly (readonly [number, number])[]
) {
  const rng = makeRng(1785);
  const kit = new StreetKit(true, makeRng(1786));
  const goods = new StreetKit(true, makeRng(1787));
  const dressing = new StreetKit(true, makeRng(1788));
  const [shaft, capital] = [columnShaft(0), leafCapital()];
  for (const house of houses) {
    const { x, z, yaw, index, height } = house;
    const near = Math.abs(index) < 2;
    const wall = index % 2 ? 0xb8a892 : 0xcbbda4;
    const rise = height - GROUND;
    const upper = height > 14 ? [3.35, 3.1, rise - 6.45] : [3.45, rise - 3.45];
    const storeys = upper.map(
      (tall, level): Storey => ({
        height: tall,
        columns: 5,
        course: level > 0,
        opening: {
          width: 1.24,
          height: level === 0 ? 2.52 : 2.08 - level * 0.12,
          sill: level === 0 ? 0.16 : 0.42,
          panes: [2, 4],
          head: level === 0 ? (index ? 'hood' : 'pediment') : 'lintel',
        },
      })
    );
    kit.at(x, 0, z, yaw, () => {
      goods.at(x, 0, z, yaw, () => shopfront(kit, goods, house));
      kit.at(0, GROUND, -0.24, 0, () =>
        carvedFront(
          kit,
          {
            width: WIDTH,
            storeys,
            wall,
            trim: DRESSED,
            frame: 0xece6da,
            reveal: 0.2,
            home: 0.42,
            cornice: 'dentils',
            near,
          },
          rng
        )
      );
      for (const side of [-1, 1]) {
        kit.box('trim', wall, [side * (WIDTH / 2 - 0.05), GROUND, -3.97], [0.1, rise, 7.45]);
        for (let i = 0; i < Math.floor(rise / 0.62); i++) {
          kit.box(
            'trim',
            DRESSED,
            [side * (WIDTH / 2 - 0.24), GROUND + 0.06 + i * 0.62, -0.2],
            [i % 2 ? 0.5 : 0.36, 0.56, 0.16]
          );
        }
      }
      if (index === 0) {
        for (const at of [-3.54, -1.18, 1.18, 3.54]) {
          kit.box('trim', DRESSED, [at, GROUND + 0.02, 0.02], [0.52, 0.3, 0.5]);
          kit.shape(shaft, 'trim', DRESSED, [at, GROUND + 0.32, 0.02], [0.2, 5.72, 0.2]);
          kit.shape(capital, 'trim', DRESSED, [at, GROUND + 6.02, 0.02], [0.17, 0.42, 0.17]);
        }
      }
      roof(kit, height, near);
    });
    dressing.at(x, 0, z, yaw, () => {
      for (let bay = -2; bay <= 2; bay++) {
        const at = (bay * WIDTH) / 5;
        if (near) balcony(dressing, at, GROUND + 0.16);
        if (index === 0 && bay) {
          windowBox(dressing, dressing.extra, [at, GROUND + 0.18, 0.42], 1.5, [0xb81f3c, 0xe8dccb, 0xd0506a]);
        }
      }
    });
  }
  raiseFronts(kit, { recipe: { kind: 'stone', seed: 1675, wear: 0.55 }, shine: 1 }, group);
  raiseDisplays(goods, new THREE.Color(1.3, 1.08, 0.82), group);
  for (const [px, pz] of tubs) tub(dressing, px, pz);
  raiseDressing(dressing, group);
}

function tub(kit: StreetKit, x: number, z: number) {
  const rng = kit.extra;
  kit.box('solid', 0x1d2027, [x, 0.06, z], [0.94, 0.62, 0.94]);
  kit.box('solid', 0x2a2e37, [x, 0.14, z], [0.72, 0.42, 0.97]);
  kit.box('solid', 0x9a7a42, [x, 0.68, z], [1, 0.05, 1]);
  bushInStreet(kit, rng, { size: [0.52, 0.34, 0.52], colours: [0x3c5a2e, 0x4e6f38], cards: 130, leaf: 0.24 }, [
    x,
    0.98,
    z,
  ]);
  for (let i = 0; i < 16; i++) {
    const [a, r] = [i * 2.4, 0.46 * Math.sqrt((i + 0.5) / 16)];
    const spot: Point = [x + Math.cos(a) * r, 1.3 - r * r * 0.9, z + Math.sin(a) * r];
    const colours = [i % 4 ? 0xb3203a : 0xeadfce];
    bushInStreet(kit, rng, { size: [0.075, 0.06, 0.075], colours, spray: 'blossom', cards: 8, leaf: 0.11 }, spot);
  }
}
