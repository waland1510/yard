import { sash } from './carved-front';
import { ledge } from './front-shapes';
import type { UvRect } from './mesh-batch';
import type { Stock } from './stock-art';
import { type StreetKit, tinted } from './street-kit';

const PAINT = 0x24524a;
const PANEL = 0x1c4039;
const BOARD = 0x17332e;
const IRON = 0x1c2f2c;
const PLASTER = 0xb39470;
const STONE = 0xbdae96;
const GILT = 0xb0873f;

const PILLAR = 0.26;
const DOOR = 0.86;
const POST = 0.1;
const RISER = 0.64;
const GLASS = { from: 0.7, to: 2.64 };
const NAME = { y: 2.72, tall: 0.5 };
const GALLERY = { y: 3.42, out: 0.82, rail: 4.42 };
const UPPER = { y: 4.12, wide: 1.26, tall: 1.62 };

export interface Storeys {
  wide: number;
  tall: number;
  galleried: boolean;
  uppers: readonly number[];
  upper?: UvRect;
}

export interface Bay extends Storeys {
  door: -1 | 1;
  sign: UvRect;
  stock: Stock;
  front?: UvRect;
}

export interface Cafe extends Storeys {
  sign: UvRect;
  front?: UvRect;
}

function plan({ wide, door }: Bay) {
  const clear = wide - PILLAR;
  const glass = clear - DOOR - POST;
  return {
    clear,
    glass,
    glassAt: -door * (clear / 2 - glass / 2),
    doorAt: door * (clear / 2 - DOOR / 2),
    postAt: door * (clear / 2 - DOOR - POST / 2),
  };
}

function shopWindow(kit: StreetKit, x: number, wide: number) {
  kit.relief('solid', PAINT, [x, 0, 0], [wide, RISER, 0.12]);
  kit.relief('solid', PANEL, [x, 0, 0], [wide, 0.12, 0.15]);
  for (const side of [-1, 1])
    kit.relief('solid', PANEL, [x + (side * wide) / 4, 0.19, 0.12], [wide / 2 - 0.14, 0.36, 0.02]);
  kit.tooth('solid', PAINT, [x, RISER, 0], [wide, 0.06, 0.2]);
  kit.sheet('solid', tinted(PAINT, 1.2), [x - wide / 2, RISER + 0.06, 0.2], [wide, 0, 0], [0, 0, -0.2]);
  sash(kit, { x, y: GLASS.from, w: wide, h: GLASS.to - GLASS.from }, 0.03, [2, 1], PAINT);
  kit.relief('solid', PAINT, [x, 2.16, 0.02], [wide, 0.06, 0.07]);
}

function shopDoor(kit: StreetKit, x: number, door: number) {
  const leaf = DOOR - 0.14;
  for (const side of [-1, 1]) kit.relief('solid', PAINT, [x + side * (DOOR / 2 - 0.035), 0, 0], [0.07, 2.64, 0.12]);
  kit.relief('solid', PAINT, [x, 2.14, 0.02], [leaf, 0.09, 0.09]);
  kit.relief('solid', 0x8f8676, [x, 0, 0], [leaf, 0.05, 0.24]);
  kit.relief('solid', PANEL, [x, 0.05, 0.02], [leaf, 0.85, 0.05]);
  kit.relief('solid', PAINT, [x, 0.24, 0.07], [leaf - 0.2, 0.5, 0.015]);
  kit.relief('iron', GILT, [x, 0.06, 0.07], [leaf - 0.06, 0.14, 0.008]);
  sash(kit, { x, y: 0.9, w: leaf, h: 1.24 }, 0.03, [1, 1], PANEL);
  kit.rod('iron', GILT, [x - door * 0.27, 0.86, 0.12], [x - door * 0.27, 1.12, 0.12], 0.014);
  for (const y of [0.88, 1.1]) kit.rod('iron', GILT, [x - door * 0.27, y, 0.06], [x - door * 0.27, y, 0.12], 0.01);
}

function pillar(kit: StreetKit, x: number, { tall, galleried }: Storeys) {
  kit.relief('solid', PAINT, [x, 0, 0], [PILLAR, kit.fine ? GALLERY.y : tall, 0.17]);
  if (!kit.fine) return;
  kit.relief('solid', PANEL, [x, 0, 0], [PILLAR + 0.06, 0.32, 0.22]);
  kit.relief('solid', PANEL, [x, 0.5, 0.17], [PILLAR - 0.12, 2, 0.012]);
  kit.relief('solid', GILT, [x, NAME.y - 0.06, 0], [PILLAR + 0.04, 0.045, 0.2]);
  kit.relief('solid', PAINT, [x, GALLERY.y + 0.14, 0], [PILLAR, tall - GALLERY.y - 0.14, 0.1]);
  if (galleried) kit.slab('iron', IRON, [x, 3.1, 0.42], [0.05, 0.07, 0.86], [-0.7, 0, 0]);
}

function gallery(kit: StreetKit, wide: number) {
  const { y, out, rail } = GALLERY;
  kit.box('solid', PAINT, [0, y, out / 2], [wide, 0.14, out], 0x6d5a44);
  kit.box('iron', IRON, [0, rail, out - 0.06], [wide, 0.06, 0.08]);
  if (!kit.fine) {
    for (let i = 0; i < 3; i++)
      kit.sheet('iron', IRON, [((i + 0.5) / 3 - 0.5) * wide, y + 0.14, out - 0.05], [0.04, 0, 0], [0, 0.86, 0]);
    return;
  }
  kit.box('iron', IRON, [0, y + 0.2, out - 0.06], [wide, 0.035, 0.035]);
  kit.sheet('solid', GILT, [-wide / 2, y + 0.05, out + 0.002], [wide, 0, 0], [0, 0.03, 0]);
  const bars = Math.round(wide / 0.2);
  for (let i = 0; i < bars; i++) {
    const x = ((i + 0.5) / bars - 0.5) * wide;
    kit.rod('iron', IRON, [x, y + 0.14, out - 0.06], [x, rail, out - 0.06], 0.011);
  }
}

function upperStorey(kit: StreetKit, { wide, tall, galleried, uppers }: Storeys) {
  const { y, wide: across, tall: high } = UPPER;
  kit.sheet('solid', PLASTER, [-wide / 2, 0, 0], [wide, 0, 0], [0, tall, 0]);
  if (galleried) gallery(kit, wide);
  else kit.relief('solid', PAINT, [0, GALLERY.y, 0], [wide, 0.14, 0.3]);
  if (!kit.fine) return;
  for (const x of uppers) {
    sash(kit, { x, y, w: across, h: high }, 0.03, [3, 4], 0xd8cbb0);
    for (const side of [-1, 1])
      kit.relief('trim', STONE, [x + side * (across / 2 + 0.06), y - 0.04, 0], [0.13, high + 0.08, 0.08]);
    ledge(kit, STONE, [x, y + high + 0.02, 0], [across + 0.42, 0.13, 0.14]);
    ledge(kit, STONE, [x, y - 0.12, 0], [across + 0.34, 0.09, 0.13]);
  }
  kit.relief('solid', GILT, [0, tall - 0.09, 0], [wide, 0.05, 0.05]);
}

function nameBoard(kit: StreetKit, wide: number) {
  kit.relief('solid', BOARD, [0, NAME.y - (kit.fine ? 0.08 : 0), 0], [wide, NAME.tall + 0.08, 0.17]);
  if (kit.fine) kit.relief('solid', PAINT, [0, NAME.y + NAME.tall, 0], [wide, GALLERY.y - NAME.y - NAME.tall, 0.24]);
}

export function bayJoinery(kit: StreetKit, bay: Bay, last: boolean) {
  const { wide, door } = bay;
  const { clear, glass, glassAt, doorAt, postAt } = plan(bay);
  upperStorey(kit, bay);
  pillar(kit, -wide / 2, bay);
  if (last) pillar(kit, wide / 2, bay);
  nameBoard(kit, clear);
  if (!kit.fine) return;
  shopWindow(kit, glassAt, glass);
  shopDoor(kit, doorAt, door);
  kit.relief('solid', PAINT, [postAt, 0, 0], [POST, GLASS.to, 0.14]);
}

const CAFE = { door: 1.64, foot: 0.08 };

export function cafeJoinery(kit: StreetKit, cafe: Cafe) {
  const { wide } = cafe;
  const clear = wide - PILLAR;
  upperStorey(kit, cafe);
  nameBoard(kit, clear);
  if (!kit.fine) return;
  const glass = (clear - CAFE.door) / 2;
  for (const side of [-1, 1]) {
    shopWindow(kit, side * (CAFE.door / 2 + glass / 2), glass);
    shopDoor(kit, side * (CAFE.door / 4), side);
  }
}

export function cafeWindows(kit: StreetKit, { wide, sign, front, upper, uppers }: Cafe) {
  const clear = wide - PILLAR;
  kit.pane(sign, 0, NAME.y + 0.02, 0.176, 4.2, NAME.tall - 0.04);
  if (front) kit.pane(front, 0, 0, 0.02, clear, NAME.y);
  if (upper) for (const x of uppers) kit.pane(upper, x, UPPER.y, 0.03, UPPER.wide, UPPER.tall);
  if (!kit.fine) return;
  kit.room(
    {
      kind: 'shop',
      room: [clear + 0.3, 3, 4.4, CAFE.foot],
      panes: [1, 1],
      light: 1,
      drapes: 0,
      guest: 'coffee',
      stock: 'cafe',
    },
    [0, CAFE.foot, 0.02],
    [clear, GLASS.to - CAFE.foot]
  );
  for (const x of uppers) upperRoom(kit, x);
}

function upperRoom(kit: StreetKit, x: number) {
  kit.room(
    { kind: 'home', room: [2.2, 2.6, 3, 0.7], panes: [3, 4], light: kit.extra() > 0.3 ? 0.62 : 0, drapes: 0.6 },
    [x, UPPER.y, 0.02],
    [UPPER.wide, UPPER.tall]
  );
}

export function bayWindows(kit: StreetKit, bay: Bay) {
  const { clear, glass, glassAt, doorAt } = plan(bay);
  kit.pane(bay.sign, 0, NAME.y + 0.05, 0.176, clear - 0.16, NAME.tall - 0.12);
  if (bay.front) kit.pane(bay.front, 0, 0, 0.02, clear, NAME.y);
  if (bay.upper) for (const x of bay.uppers) kit.pane(bay.upper, x, UPPER.y, 0.03, UPPER.wide, UPPER.tall);
  if (!kit.fine) return;
  const light = 0.72 + kit.extra() * 0.3;
  const shop = { kind: 'shop', drapes: 0, stock: bay.stock, light } as const;
  const tall = GLASS.to - GLASS.from;
  kit.room({ ...shop, room: [2.3, 3.1, 3.4, GLASS.from], panes: [2, 1] }, [glassAt, GLASS.from, 0.02], [glass, tall]);
  kit.room({ ...shop, room: [1.6, 3.1, 3.4, 0.9], panes: [1, 2] }, [doorAt, 0.9, 0.02], [DOOR - 0.14, GLASS.to - 0.9]);
  for (const x of bay.uppers) upperRoom(kit, x);
}
