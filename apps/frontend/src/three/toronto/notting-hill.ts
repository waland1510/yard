import * as THREE from 'three';
import { gildedSign } from '../piazza-art';
import { fascia } from '../signboards';
import { clearOut } from '../stagecraft/camden-market-tools';
import { beforeTheBoughs, clearBoxes, hangBoards } from '../stagecraft/notting-hill-boards';
import { type Point, tinted } from '../street-kit';
import type { Restyle, Stage } from '../world-set';
import { curlyLeaf, gables, inThePlainTerrace, inTheTerrace } from './notting-hill-houses';
import { plainWhite, raccoon } from './pieces';
import { shopBoard } from './signs';

const PAVEMENT = 0.079;
const COUNTER = 0.86;
const NAME = { y: 4.86, z: -8.9, wide: 4.6, high: 0.77 };
const GREENS = [0x2f6b35, 0x3d7f3c, 0x27592f];
const PURPLES = [0x5c3a6b, 0x6d4478, 0x4a2f5c];
const BRICKS = [0xb9553f, 0xc98a5c, 0xa84a3a].map((colour) => new THREE.Color(colour));
const SHOPS = { books: 'KALE', records: 'HEAVY KALE', bakery: 'KALE CROISSANTS' } as const;
const hsl = { h: 0, s: 0, l: 0 };

const STALLS = [
  { x: -11.9, z: -13.1, plain: false, sign: 'KALE AGAIN', field: '#2f5a3c', crop: GREENS },
  { x: -5.205, z: -12.663, plain: true, sign: 'KALE', field: '#2f6b35', crop: GREENS },
  { x: 5.205, z: -12.663, plain: true, sign: 'ALSO KALE', field: '#5c3a6b', crop: PURPLES },
  { x: 11.9, z: -13.1, plain: false, sign: 'STILL KALE', field: '#2f5a3c', crop: GREENS },
] as const;

const onAStall = (x: number, y: number, z: number) =>
  STALLS.some((stall) => {
    const [dx, dz] = [Math.abs(x - stall.x), z - stall.z];
    if (dx > 2.2 || dz < -1.2 || dz > 1.7) return false;
    if (dz > 0.88) return y < 1;
    return dx < 1.85 && y > COUNTER + 0.02 && y < (dx > 1.4 ? 1.72 : 2.08);
  });

const onABarrow = (x: number, y: number, z: number) => {
  const [dx, dz] = [Math.abs(Math.abs(x) - 5.205), z + 12.663];
  if (dx > 2.3 || (Math.abs(dx - 1.937) < 0.01 && Math.abs(dz) < 0.01) || dz < -1 || dz > 1.3) return false;
  return dz > 0.53 ? y < 1 : y > 1.1 && y < 2.4;
};

function heaps({ kit, rng, atlas }: Stage, { x, z, plain, crop }: (typeof STALLS)[number]) {
  const bare = atlas.cell('white', 16, 16, plainWhite);
  const kale = (at: Point, size: number, luck: number) => {
    const tone = tinted(crop[Math.floor(luck * crop.length)], 1.1 + luck * 0.7);
    kit.shape(curlyLeaf, 'cloth', tone, at, [size, size, size], [0.25, luck * 6, 0], bare);
  };
  const [across, rows] = kit.fine ? [8, 3] : [6, 2];
  for (let row = 0; row < rows; row++)
    for (let i = 0; i < across; i++) {
      const spot: Point = [
        x + ((i + 0.5 + (row % 2) * 0.3) / across - 0.52) * 3.7,
        PAVEMENT + COUNTER + (rows - 1 - row) * 0.22,
        z - 0.42 + (row * 0.9) / rows,
      ];
      kale(spot, 0.32 + rng() * 0.07, rng());
    }
  if (!plain) return;
  for (const side of [-1, 0, 1]) {
    const [bx, bz] = [x + side * 1.15, z + 1.12];
    kit.box('solid', 0x9a7750, [bx, PAVEMENT, bz], [0.9, 0.3, 0.5], 0x3a2c1c);
    for (const k of [-1, 1]) kale([bx + k * 0.22, PAVEMENT + 0.24, bz], 0.3, rng());
  }
}

/** Under glass, since it is the last one. */
function lastCabbage({ kit, atlas, fine }: Stage) {
  const [x, z] = [0, -9.7];
  kit.box('solid', 0x2a2f36, [x, PAVEMENT, z], [2.1, 0.1, 1.1]);
  kit.box('solid', 0xeee8da, [x, PAVEMENT + 0.1, z], [1.8, 0.86, 0.8]);
  kit.box('solid', 0x2a2f36, [x, PAVEMENT + 0.96, z], [1.94, 0.06, 0.94]);
  kit.pane(
    atlas.cell('last', 380, 170, shopBoard('LAST CABBAGE', '#2a2f36', '#f3d58a', 0)),
    x,
    0.24,
    z + 0.41,
    1.7,
    0.76
  );
  const top = PAVEMENT + 1.02;
  const bare = atlas.cell('white', 16, 16, plainWhite);
  kit.ball('solid', 0xb4d886, [x, top + 0.31, z], [0.27, 0.27, 0.27]);
  for (const [tone, size, turn, lift] of [
    [0x6fa64a, 0.4, 0, 0.02],
    [0x86bb5a, 0.33, 0.8, 0.08],
    [0xa3cf74, 0.27, 1.9, 0.18],
  ])
    kit.shape(curlyLeaf, 'cloth', tone, [x, top + lift, z], [size, size, size], [0, turn, 0], bare);
  for (const [px, pz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ])
    kit.post('solid', 0xc9a24a, [x + px * 0.44, top, z + pz * 0.36], 0.018, 0.8);
  for (const side of [-1, 1]) {
    kit.slab('solid', 0xc9a24a, [x, top + 0.8, z + side * 0.36], [0.92, 0.03, 0.03]);
    kit.slab('solid', 0xc9a24a, [x + side * 0.44, top + 0.8, z], [0.03, 0.03, 0.75]);
  }
  raccoon(kit, [1.55, PAVEMENT, z + 0.1], { size: 1.3, yaw: -0.75 });
  if (fine) for (const side of [-1, 1]) kit.post('solid', 0xc9a24a, [x + side * 1.35, PAVEMENT, z + 0.7], 0.03, 0.9);
}

function nameBanner({ kit, atlas }: Stage) {
  const { y, z, wide, high } = beforeTheBoughs(NAME);
  kit.box('solid', 0xf4eddc, [0, y - 0.06, z - 0.06], [wide + 0.14, high + 0.12, 0.08]);
  kit.pane(atlas.cell('town', 860, 144, shopBoard('CABBAGETOWN', '#23492f', '#f6e7bd', 0)), 0, y, z, wide, high);
  for (const side of [-1, 1])
    kit.rod('solid', 0x4a3a2a, [side * wide * 0.47, y + high, z - 0.04], [side * 6.1, 7.1, -9.6], 0.03);
}

export const nottingHill: Restyle = {
  atlas: [1024, 512],
  paint: (colour, { name, ground, glows }) => {
    if (name !== '' || ground || glows) return;
    colour.getHSL(hsl, THREE.SRGBColorSpace);
    if (hsl.l < 0.55 || hsl.l > 0.86 || hsl.s < 0.18) return;
    colour.copy(BRICKS[Math.floor(hsl.h * 6) % BRICKS.length]).multiplyScalar(0.7 + hsl.l * 0.5);
  },
  add: (stage) => {
    const { kit, atlas, london, fine } = stage;
    clearOut(london, (x, y, z, part) => {
      if (part === 'set-cloth' && z < -17.4) return false;
      if (part === 'set-iron' && y > 5.9 && y < 6.9 && z > -19.5) return false;
      return (fine && onAStall(x, y, z)) || inTheTerrace(x, y, z);
    });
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
    gables(kit);
    nameBanner(stage);
    lastCabbage(stage);
    for (const stall of STALLS) {
      if (!fine && !stall.plain) continue;
      heaps(stage, stall);
      const picture = atlas.cell(stall.sign, 300, 66, shopBoard(stall.sign, stall.field, '#fff8e8', 0));
      kit.slab('solid', 0xf4eddc, [stall.x, 3.36, stall.z + 0.72], [3.3, 0.74, 0.06]);
      kit.pane(picture, stall.x, 3.04, stall.z + 0.76, 3.2, 0.64);
    }
  },
};
