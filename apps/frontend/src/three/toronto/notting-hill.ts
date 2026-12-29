import * as THREE from 'three';
import { peg, WHOLE } from '../court-kit';
import type { Profile } from '../lathe';
import { COUNTER, price } from '../market-stall';
import { gildedSign } from '../piazza-art';
import { fascia } from '../signboards';
import { limb } from '../stagecraft/bank-limb';
import { clearOut } from '../stagecraft/camden-market-tools';
import { beforeTheBoughs, clearBoxes, hangBoards, isUpright } from '../stagecraft/notting-hill-boards';
import { turned } from '../street-furniture';
import { type Point, type StreetKit, tinted } from '../street-kit';
import type { Restyle, Stage } from '../world-set';
import { cabbageHead, kaleBunch, plainBunch } from './notting-hill-greens';
import { gables, houseWindows, inThePlainTerrace, inTheTerrace } from './notting-hill-houses';
import { plainWhite } from './pieces';
import { rocco } from './rocco';
import { shopBoard } from './signs';

const PAVEMENT = 0.079;
const NAME = { y: 4.86, z: -8.9, wide: 4.6, high: 0.77 };
const GREENS = [0x2f6b35, 0x3d7f3c, 0x27592f];
const PURPLES = [0x5c3a6b, 0x6d4478, 0x4a2f5c];
const BRICKS = [0xb9553f, 0xc98a5c, 0xa84a3a].map((colour) => new THREE.Color(colour));
const [GOLD, IRON, CRATE] = [0xc9a24a, 0x20262b, 0x9a7750];
const SHOPS = { books: 'KALE', records: 'HEAVY KALE', bakery: 'KALE CROISSANTS' } as const;
const SIDES = [-1, 1] as const;
const hsl = { h: 0, s: 0, l: 0 };

/** Must be where portobello-stalls.ts puts its stalls and as wide, for their wheels, cloths and awnings stay. */
const STALLS = [
  { x: -11.9, z: -13.1, yaw: 0.06, wide: 3.9, plain: false, sign: 'KALE AGAIN', field: '#2f5a3c', crop: GREENS },
  { x: -5.205, z: -12.663, yaw: 0, wide: 4.1, plain: true, sign: 'KALE', field: '#2f6b35', crop: GREENS },
  { x: 5.205, z: -12.663, yaw: 0, wide: 4.1, plain: true, sign: 'ALSO KALE', field: '#5c3a6b', crop: PURPLES },
  { x: 11.9, z: -13.1, yaw: -0.06, wide: 3.9, plain: false, sign: 'STILL KALE', field: '#2f5a3c', crop: GREENS },
] as const;
const [FRONT_POST, BACK_POST] = [0.82, -0.78];
const CLOTH = PAVEMENT + COUNTER + 0.01;

const near = (a: number, b: number, reach: number) => Math.abs(a - b) < reach;

function isFrame(post: number, across: number, y: number, out: number) {
  if (near(across, post, 0.045) && (near(out, FRONT_POST, 0.05) || near(out, BACK_POST, 0.05))) return true;
  if (near(out, FRONT_POST, 0.03) && y > 1.8 && across > post - 0.52) return true;
  return near(out, 0.68, 0.12) && Math.hypot(across - post + 0.62, y - PAVEMENT - 0.45) < 0.47;
}

const isForSale = (x: number, y: number, z: number, part: string) =>
  STALLS.some((stall) => {
    const [dx, dz] = [x - stall.x, z - stall.z];
    const [c, s] = [Math.cos(stall.yaw), Math.sin(stall.yaw)];
    const [across, out] = [Math.abs(dx * c - dz * s), dx * s + dz * c];
    if (across > 2.05 || out < -1 || out > 1.5) return false;
    if (isFrame(stall.wide / 2 - 0.12, across, y, out)) return false;
    if (out > 0.741) return part !== 'set-mark' && y > PAVEMENT + 0.001 && y < 2.05;
    return y > CLOTH + 0.001 && y < 2.1;
  });

const onABarrow = (x: number, y: number, z: number) => {
  const [dx, dz] = [Math.abs(Math.abs(x) - 5.205), z + 12.663];
  if (dx > 2.3 || (Math.abs(dx - 1.937) < 0.01 && Math.abs(dz) < 0.01) || dz < -1 || dz > 1.3) return false;
  return dz > 0.53 ? y < 1 : y > 1.1 && y < 2.4;
};

const TIERS = [
  { z: -0.44, lift: 0.44 },
  { z: -0.08, lift: 0.22 },
  { z: 0.29, lift: 0 },
] as const;

function heaps({ kit, rng, atlas }: Stage, { x, z, yaw, plain, crop }: (typeof STALLS)[number]) {
  const bare = atlas.cell('white', 16, 16, plainWhite);
  const bunch = kit.fine ? kaleBunch() : plainBunch();
  const kale = (at: Point, size: number, luck: number) => {
    const tone = tinted(crop[Math.floor(luck * crop.length)], 1.15 + luck * 0.7);
    kit.shape(bunch, 'cloth', tone, at, [size, size, size], [0.22, luck * 6, 0], bare);
  };
  const [across, wide] = [kit.fine ? 8 : 6, 3.52];
  kit.at(x, PAVEMENT, z, yaw, () => {
    for (const [row, { z: out, lift }] of TIERS.slice(kit.fine ? 0 : 1).entries()) {
      if (lift) {
        kit.box('solid', CRATE, [0, COUNTER, out], [wide, lift, 0.36]);
        kit.box('solid', tinted(CRATE, 0.8), [0, COUNTER + lift - 0.02, out + 0.17], [wide + 0.04, 0.07, 0.03]);
      }
      for (let i = 0; i < across; i++)
        kale(
          [((i + 0.5 + (row % 2) * 0.3) / across - 0.52) * wide, COUNTER + lift, out - 0.03],
          0.3 + rng() * 0.07,
          rng()
        );
    }
    if (kit.fine) for (const card of [-1.2, 0.1, 1.3]) price(kit, [card, COUNTER + 0.12, 0.56]);
    if (!plain) return;
    for (const side of [-1, 0, 1]) {
      kit.box('solid', CRATE, [side * 1.15, 0, 1.12], [0.9, 0.3, 0.5], 0x3a2c1c);
      for (const k of SIDES) kale([side * 1.15 + k * 0.22, 0.24, 1.12], 0.3, rng());
    }
  });
}

const STANCHION: Profile = [
  [0, 0],
  [0.16, 0],
  [0.165, 0.02],
  [0.05, 0.05],
  [0.024, 0.09],
  [0.022, 0.82],
  [0.04, 0.84],
  [0.04, 0.88],
  [0.02, 0.9],
  [0.045, 0.945],
  [0.03, 0.985],
  [0, 1],
];

function rope(kit: StreetKit, line: readonly Point[]) {
  const cord = limb(
    line.map(([x, y, z]) => [x, y, z, 0.021] as const),
    kit.fine ? { sides: 8, steps: 18 } : { sides: 5, steps: 8 }
  );
  kit.shape(cord, 'solid', 0x9b2335, [0, 0, 0], WHOLE);
  cord.dispose();
}

/** Under glass, since it is the last one. */
function lastCabbage({ kit, atlas, glaze }: Stage) {
  const [z, tall, top] = [-9.7, 0.8, 1.02];
  const sign = atlas.cell('last', 380, 170, shopBoard('LAST CABBAGE', '#2a2f36', '#f3d58a', 0));
  const bare = atlas.cell('white', 16, 16, plainWhite);
  kit.at(0, PAVEMENT, z, 0, () => {
    kit.box('solid', 0x2a2f36, [0, 0, 0], [2.1, 0.1, 1.1]);
    kit.box('solid', 0xeee8da, [0, 0.1, 0], [1.8, 0.86, 0.8]);
    kit.box('solid', 0x2a2f36, [0, 0.96, 0], [1.94, 0.06, 0.94]);
    for (const turn of [0, Math.PI]) kit.at(0, 0, 0, turn, () => kit.pane(sign, 0, 0.16, 0.41, 1.7, 0.76));
    kit.shape(cabbageHead(), 'cloth', 0xffffff, [0, top + 0.33, 0], [0.29, 0.29, 0.29], [0.1, 0.4, 0], bare);
    for (const px of SIDES)
      for (const pz of SIDES) kit.post('solid', GOLD, [px * 0.44, top, pz * 0.36], 0.018, tall + 0.015);
    for (const height of [0.015, tall])
      for (const side of SIDES) {
        kit.slab('solid', GOLD, [0, top + height, side * 0.36], [0.92, 0.03, 0.03]);
        kit.slab('solid', GOLD, [side * 0.44, top + height, 0], [0.03, 0.03, 0.75]);
      }
    for (const [turn, out, wide] of [
      [0, 0.36, 0.86],
      [Math.PI / 2, 0.44, 0.7],
      [Math.PI, 0.36, 0.86],
      [-Math.PI / 2, 0.44, 0.7],
    ])
      kit.at(0, 0, 0, turn, () => glaze([0, top, out], [wide, tall]));
    kit.within(new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, top + tall, 0), () =>
      glaze([0, -0.35, 0], [0.86, 0.7])
    );

    const stanchion = turned('cabbage stanchion', STANCHION, kit.fine ? 14 : 7);
    for (const px of SIDES)
      for (const pz of SIDES) kit.shape(stanchion, 'solid', GOLD, [px * 1.45, 0, pz * 0.85], WHOLE);
    rope(kit, [
      [-1.45, 0.86, 0.85],
      [-1.46, 0.6, 0],
      [-1.45, 0.86, -0.85],
    ]);
    rope(kit, [
      [-1.45, 0.86, -0.85],
      [0, 0.52, -0.87],
      [1.45, 0.86, -0.85],
    ]);
    rope(kit, [
      [1.45, 0.86, -0.85],
      [1.49, 0.5, -0.79],
      [1.5, 0.05, -0.72],
      [1.62, 0.024, -0.45],
      [1.98, 0.024, -0.3],
    ]);
    rocco(kit, [1.55, 0, 0.1], { size: 1.3, yaw: -0.75 });
  });
}

const GATEPOST: Profile = [
  [0, 0],
  [0.2, 0],
  [0.2, 0.12],
  [0.15, 0.18],
  [0.13, 0.62],
  [0.16, 0.68],
  [0.085, 0.8],
  [0.07, 0.92],
];

function nameBanner({ kit, atlas }: Stage) {
  const { y, z, wide, high } = beforeTheBoughs(NAME);
  const name = atlas.cell('town', 860, 144, shopBoard('CABBAGETOWN', '#23492f', '#f6e7bd', 0));
  kit.box('solid', 0xf4eddc, [0, y - 0.06, z - 0.06], [wide + 0.14, high + 0.12, 0.08]);
  kit.pane(name, 0, y, z, wide, high);
  kit.at(0, 0, z, Math.PI, () => kit.pane(name, 0, y, 0.12, wide, high));
  if (isUpright()) {
    for (const side of SIDES)
      peg(kit, 'solid', 0x4a3a2a, [side * wide * 0.47, y + high, z - 0.04], [side * 3.2, 6.1, -9.7], 0.014);
    return;
  }
  for (const side of SIDES) {
    const x = side * (wide / 2 + 0.32);
    kit.shape(turned('cabbagetown post', GATEPOST, kit.fine ? 14 : 8), 'solid', IRON, [x, PAVEMENT, z - 0.02], WHOLE);
    kit.post('solid', IRON, [x, PAVEMENT + 0.9, z - 0.02], 0.065, y + high - 0.7);
    kit.ball('solid', GOLD, [x, y + high + 0.36, z - 0.02], [0.13, 0.13, 0.13]);
    for (const height of [y + 0.08, y + high - 0.08])
      peg(kit, 'solid', IRON, [x, height, z - 0.02], [side * (wide / 2 + 0.05), height, z - 0.02], 0.026);
    const brace = [
      [x - side * 0.04, y - 0.85, 0.022],
      [x - side * 0.12, y - 0.4, 0.022],
      [x - side * 0.42, y - 0.14, 0.022],
      [x - side * 0.86, y - 0.09, 0.016],
    ] as const;
    const scroll = limb(
      brace.map(([bx, by, r]) => [bx, by, z - 0.02, r] as const),
      kit.fine ? { sides: 7, steps: 12 } : { sides: 4, steps: 5 }
    );
    kit.shape(scroll, 'solid', IRON, [0, 0, 0], WHOLE);
    scroll.dispose();
  }
}

export const nottingHill: Restyle = {
  atlas: [1024, 704],
  paint: (colour, { name, ground, glows }) => {
    if (name !== '' || ground || glows) return;
    colour.getHSL(hsl, THREE.SRGBColorSpace);
    if (hsl.l < 0.55 || hsl.l > 0.86 || hsl.s < 0.18) return;
    colour.copy(BRICKS[Math.floor(hsl.h * 6) % BRICKS.length]).multiplyScalar(0.7 + hsl.l * 0.5);
  },
  *add(stage) {
    const { kit, atlas, london, fine } = stage;
    clearOut(london, (x, y, z, part) => {
      if (part === 'set-cloth' && z < -17.4) return false;
      if (part === 'set-iron' && y > 5.9 && y < 6.9 && z > -19.5) return false;
      return (fine && isForSale(x, y, z, part)) || inTheTerrace(x, y, z);
    });
    yield;
    if (!fine) clearBoxes(london, (x, y, z) => onABarrow(x, y, z) || inThePlainTerrace(x, y, z));
    const board = (name: keyof typeof SHOPS, ground: string) => fascia({ text: SHOPS[name], ground, ink: '#f3e2b0' });
    hangBoards(stage, {
      books: board('books', '#23492f'),
      records: board('records', '#1d2c44'),
      bakery: board('bakery', '#6b2438'),
      street: board('books', '#23492f'),
      title: (name) => gildedSign(SHOPS[name]),
      plate: () => gildedSign(SHOPS.books),
    });
    gables(kit, houseWindows(atlas));
    nameBanner(stage);
    lastCabbage(stage);
    for (const stall of STALLS) {
      if (!fine && !stall.plain) continue;
      heaps(stage, stall);
      const picture = atlas.cell(stall.sign, 300, 66, shopBoard(stall.sign, stall.field, '#fff8e8', 0));
      kit.at(stall.x, 0, stall.z, stall.yaw, () => {
        kit.slab('solid', 0xf4eddc, [0, 3.36, 0.72], [3.3, 0.74, 0.06]);
        kit.pane(picture, 0, 3.04, 0.76, 3.2, 0.64);
        for (const side of SIDES) peg(kit, 'solid', 0x8a6a48, [side * 1.3, 3.02, 0.7], [side * 1.3, 2.36, 0.82], 0.022);
      });
    }
  },
};
