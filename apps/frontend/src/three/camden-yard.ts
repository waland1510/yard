import { awning } from './awnings';
import type { CamdenArt } from './camden-art';
import { posters } from './camden-goods';
import { lockup } from './camden-lockup';
import { giantBoot, giantRecord, marketSign, NEON, neonTube, roofStar, shopBoard } from './camden-signs';
import { sash } from './carved-front';
import { ledge } from './front-shapes';
import type { Steps } from './in-turns';
import { houseFront } from './set-fronts';
import type { SetKit } from './set-kit';
import { lit, type StreetKit, tinted, wallUv } from './street-kit';

const BRICK = 0xa87a62;
const DARK_BRICK = 0x7d564a;
const STONE = 0x93877a;
const IRON = 0x25242b;

const YARD = { front: -16.75, block: 11.65, wide: 10.91, alley: 4.95, end: -31 };
const GROUND = 4.6;

function warehouse(set: SetKit, art: CamdenArt, side: -1 | 1) {
  const { kit, rng } = set;
  const { block, front, wide } = YARD;
  kit.at(side * block, 0, front, 0, () => {
    houseFront(
      kit,
      {
        width: wide,
        storeys: [
          {
            height: 3.3,
            columns: 5,
            opening: {
              width: 1.42,
              height: 2.4,
              sill: 0.56,
              arched: true,
              panes: [3, 4],
              head: 'keystone',
              kind: 'home',
            },
            course: true,
          },
          {
            height: 3.1,
            columns: 5,
            opening: { width: 1.42, height: 2, sill: 0.5, panes: [3, 4], head: 'lintel', kind: 'home' },
            course: true,
          },
        ],
        wall: BRICK,
        trim: STONE,
        frame: 0x2b2d33,
        home: 0.46,
        drapes: 0.6,
        cornice: 'plain',
      },
      { depth: 7.5, base: GROUND },
      rng
    );
    const bay = wide / 3;
    const goods = (['clothes', 'shop', 'jackets'] as const).map((_, i, all) => all[side < 0 ? i : 2 - i]);
    goods.forEach((kind, i) => {
      kit.at((i - 1) * bay, 0, 0, 0, () => {
        const shown = (i - 1) * side >= 0;
        lockup(set, art, DARK_BRICK, {
          r: 1.36,
          spring: 1.72,
          width: bay,
          top: GROUND,
          goods: kind,
          lamp: shown ? 0.42 : 0,
        });
      });
    });
    const colour = side < 0 ? NEON.pink : NEON.teal;
    for (const [a, b] of side < 0 ? [[-5.3, -3.4]] : [[2.4, 5.3]]) {
      neonTube(kit, colour, [a, GROUND + 3.05, 0.16], [b, GROUND + 3.05, 0.16], 0.026);
    }
    if (!kit.fine) return;
    for (let i = 0; i <= 5; i++) {
      const x = (i / 5 - 0.5) * (wide - 0.36);
      kit.box('wall', BRICK, [x, GROUND, 0.06], [0.36, 5.9, 0.12]);
    }
    kit.rod('iron', IRON, [side * 5.2, 0, 0.18], [side * 5.2, 10.9, 0.18], 0.07);
    for (const y of [2.2, 5.6, 8.9]) kit.box('iron', IRON, [side * 5.2, y, 0.12], [0.22, 0.08, 0.2]);
  });
}

function signs(set: SetKit, art: CamdenArt) {
  const { kit } = set;
  const { front } = YARD;
  giantRecord(set, art, [-10.84, 6.95, front + 0.62], 2.75);
  shopBoard(kit, art.vinyl, [-14.9, 3.62, front], [3.7, 0.8]);
  giantBoot(set, art, [12.9, 4.35, front + 1.05]);
  shopBoard(kit, art.punk, [15.1, 3.62, front], [3.4, 0.8]);
  kit.light({ colour: 0xffcfa4, intensity: 0.7, reach: 8, size: 1.6, hooded: true }, [10.2, 9.4, front + 3.6]);
  kit.light({ colour: 0xffb0a0, intensity: 0.8, reach: 8, size: 1.6, hooded: true }, [-10.8, 10, front + 3.6]);
  roofStar(kit, [0, 12.7, -30]);
}

function bridge(set: SetKit, art: CamdenArt) {
  const { kit } = set;
  const [half, z, low, high] = [6.15, -16.6, 3.3, 6.94];
  for (const side of [-1, 1]) {
    kit.box('wall', DARK_BRICK, [side * 5.6, 0, -17.5], [1.3, 7.3, 1.1]);
    posters(kit, art.gigs, [side * 5.6, 0.5, -16.94], [1.2, 2.5]);
  }
  for (const y of [low, high]) {
    kit.box('iron', IRON, [0, y, z], [half * 2, 0.34, 0.1]);
    for (const edge of [0.025, 0.335]) kit.slab('iron', IRON, [0, y + edge, z], [half * 2, 0.05, 0.42]);
  }
  marketSign(kit, art, [0, 3.62, z + 0.62]);
  kit.light({ colour: 0xff5a80, intensity: 0.6, reach: 12, size: 2.5 }, [0, 4.4, -14.2]);
  if (!kit.fine) return;
  kit.sheet('solid', 0x2a211d, [-half, low, z - 2.2], [half * 2, 0, 0], [0, 0, 2.2]);
  for (let i = 0; i <= 6; i++) {
    kit.box('iron', IRON, [(i / 3 - 1) * half * 0.98, low - 0.16, z - 1.1], [0.14, 0.18, 2.2]);
  }
  for (let i = -4; i <= 4; i++) {
    const x = (i / 4) * half * 0.98;
    kit.box('iron', IRON, [x, low, z + 0.04], [0.14, high - low, 0.12]);
    if (i === 4) continue;
    const next = ((i + 1) / 4) * half * 0.98;
    kit.rod('iron', IRON, [x, low + 0.3, z], [next, high, z], 0.035);
    kit.rod('iron', IRON, [x, high, z], [next, low + 0.3, z], 0.035);
  }
  for (let i = 0; i <= 44; i++) {
    const x = (i / 22 - 1) * half;
    for (const y of [low + 0.12, high + 0.12]) kit.bud('iron', 0x35343c, [x, y + (i % 2) * 0.1, z + 0.06], 0.028, i);
  }
}

function lane(set: SetKit, art: CamdenArt) {
  const { kit } = set;
  const [long, bays, top] = [13, 4, 4.4];
  for (const side of [-1, 1]) {
    kit.at(side * YARD.alley, 0, -24.5, -side * (Math.PI / 2), () => {
      if (!kit.fine) kit.box('wall', DARK_BRICK, [0, 0, -0.6], [long, 7.3, 1.2]);
      const kinds = (['jackets', 'clothes', 'shut', 'clothes', 'shop', 'jackets', 'clothes', 'shop'] as const).slice(
        side < 0 ? 0 : 4
      );
      for (let i = 0; i < bays; i++) {
        const nearFirst = side < 0 ? bays - 1 - i : i;
        kit.at(((nearFirst + 0.5) / bays - 0.5) * long, 0, 0, 0, () => {
          lockup(set, art, DARK_BRICK, {
            r: 1.18,
            spring: 1.7,
            width: long / bays,
            top,
            goods: kinds[i],
            lamp: i === 0 || i === 2 ? 0.36 : 0,
            near: i < 3,
          });
        });
      }
      if (!kit.fine) return;
      kit.sheet(
        'wall',
        DARK_BRICK,
        [-long / 2, top, 0],
        [long, 0, 0],
        [0, 2.9, 0],
        tinted(DARK_BRICK, 0.8),
        wallUv(0, top, long, 7.3)
      );
      ledge(kit, STONE, [0, top - 0.06, 0], [long, 0.14, 0.12]);
      ledge(kit, STONE, [0, 7.2, -0.3], [long, 0.12, 0.42]);
      kit.floor('solid', 0x1d1b20, -long / 2, -1.3, long / 2, 0, 7.3);
      [0, 1, 2].forEach((i) => {
        const x = (side < 0 ? 1 : -1) * (5.2 - i * 3.3);
        kit.box('iron', IRON, [x, 3.5, 0.5], [0.07, 0.62, 0.92]);
        const rect = art.shops[(i + (side < 0 ? 0 : 3)) % art.shops.length];
        kit.sheet('pane', 0xffffff, [x + 0.04, 3.55, 0.94], [0, 0, -0.88], [0, 0.52, 0], 0xffffff, rect);
        kit.sheet('pane', 0xffffff, [x - 0.04, 3.55, 0.06], [0, 0, 0.88], [0, 0.52, 0], 0xffffff, rect);
        kit.rod('iron', IRON, [x, 4.2, 0], [x, 4.2, 1], 0.018);
      });
    });
  }
}

const FAR_WALLS = [0x8a5f50, 0x9c7560, 0x74523f, 0x8f6a5c, 0xa07c62];

function backRow(set: SetKit, art: CamdenArt) {
  const { kit, rng } = set;
  const width = 5.22;
  for (let i = -2; i <= 2; i++) {
    const height = Math.round((8.9 + rng() * 6) / 3.1);
    kit.at(i * width, 0, YARD.end, 0, () => {
      houseFront(
        kit,
        {
          width,
          storeys: Array.from({ length: height - 1 }, () => ({
            height: 3.1,
            columns: 2,
            opening: { width: 1.5, height: 2, sill: 0.6, panes: [3, 3] as const, head: 'lintel' as const },
          })),
          wall: FAR_WALLS[i + 2],
          trim: STONE,
          frame: 0x2b2d33,
          home: 0.55,
          near: false,
        },
        { depth: 6, base: 4.2 },
        rng
      );
      const goods = (['shop', 'clothes', 'shop', 'clothes', 'shop'] as const)[i + 2];
      lockup(set, art, FAR_WALLS[i + 2], { r: 1.7, spring: 1.8, width, top: 4.2, goods, near: false });
    });
  }
}

const PAINTS = [
  { wall: 0x3f6d72, trim: 0xb9ad98, shop: 0x7a2430, stripes: [0x8c2a34, 0xb9ad98] },
  { wall: 0x8a6a34, trim: 0x2a2a30, shop: 0x24323c, stripes: null },
  { wall: 0x6b4058, trim: 0xb0a48e, shop: 0x1f3f36, stripes: [0x24584c, 0xc4b99c] },
  { wall: 0x9a8f7c, trim: 0x6a6258, shop: 0x2a2a36, stripes: null },
  { wall: 0x8a5545, trim: 0x93877a, shop: 0x3a2a4a, stripes: [0x3a2a5a, 0xb99a4a] },
] as const;

function streetShop(kit: StreetKit, art: CamdenArt, index: number, width: number, door: -1 | 1) {
  const { shop, stripes } = PAINTS[index % PAINTS.length];
  const wide = width - 0.5;
  const [glassAt, glassWide] = [-door * 0.68, wide - 1.5];
  kit.box('solid', shop, [0, 2.86, 0.02], [wide + 0.2, 0.66, 0.34]);
  kit.pane(art.shops[index % art.shops.length], 0, 2.92, 0.2, wide - 0.2, 0.54);
  if (kit.fine) {
    kit.sheet('solid', 0x141318, [-width / 2, 0, -0.62], [width, 0, 0], [0, 3.6, 0]);
    kit.box('solid', shop, [glassAt, 0, -0.1], [glassWide, 0.5, 0.3]);
    kit.room(
      { kind: 'shop', room: [glassWide, 3, 5, 0.5], panes: [3, 1], light: index % 3 === 2 ? 0 : 0.9, drapes: 0 },
      [glassAt, 0.5, -0.12],
      [glassWide, 2.36]
    );
    sash(kit, { x: glassAt, y: 0.5, w: glassWide, h: 2.36 }, -0.1, [3, 1], shop);
    sash(kit, { x: door * (wide / 2 - 0.52), y: 0.08, w: 0.9, h: 2.7 }, -0.5, [2, 3], shop);
    kit.room(
      { kind: 'shop', room: [1, 3, 5, 0], panes: [2, 3], light: index % 3 === 2 ? 0 : 0.8, drapes: 0 },
      [door * (wide / 2 - 0.52), 0.08, -0.53],
      [0.9, 2.7]
    );
    kit.box('solid', shop, [door * (wide / 2 - 1.05), 0, -0.26], [0.16, 2.9, 0.6]);
  } else {
    const [low, high] = [lit(0xd88a4a, 0.4), lit(0xffc888, 0.8)];
    kit.sheet('glow', low, [glassAt - glassWide / 2, 0.5, 0.05], [glassWide, 0, 0], [0, 2.36, 0], high);
    kit.box('solid', shop, [door * (wide / 2 - 0.52), 0, 0.04], [0.9, 2.7, 0.06]);
  }
  for (const side of [-1, 1]) kit.box('solid', shop, [side * (wide / 2 + 0.05), 0, 0.02], [0.24, 2.9, 0.3]);
  if (stripes) awning(kit, stripes, glassAt, 2.16, glassWide);
}

function highStreet(set: SetKit, art: CamdenArt) {
  const { kit, rng } = set;
  const width = 5.22;
  for (const side of [-1, 1] as const) {
    [9, 12, 8, 10, 7].forEach((height, i) => {
      const { wall, trim } = PAINTS[(i + (side > 0 ? 2 : 0)) % PAINTS.length];
      const floors = Math.round((height - 3.6) / 2.9);
      kit.at(side * (19.8 + i * width), 0, -18.1, 0, () => {
        houseFront(
          kit,
          {
            width,
            storeys: Array.from({ length: floors }, (_, floor) => ({
              height: 2.9,
              columns: 2,
              opening: {
                width: 1.24,
                height: 1.9 - floor * 0.15,
                sill: 0.55,
                panes: [2, 2] as const,
                head: floor ? ('lintel' as const) : ('hood' as const),
              },
              course: floor === 0,
            })),
            wall,
            trim,
            frame: 0xb9b2a4,
            home: 0.36,
            near: i < 2,
          },
          { depth: 6, base: 3.6 },
          rng
        );
        streetShop(kit, art, i + (side > 0 ? 2 : 0), width, side);
      });
    });
  }
}

export function* camdenYard(set: SetKit, art: CamdenArt): Steps<void> {
  backRow(set, art);
  highStreet(set, art);
  for (const side of [-1, 1] as const) warehouse(set, art, side);
  yield;
  lane(set, art);
  bridge(set, art);
  signs(set, art);
}
