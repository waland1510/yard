import { FURNITURE } from './room-furniture';
import { GUESTS, type Guest, guestNumber, POSES } from './room-guests';
import type { Outlook } from './room-outlook';
import type { RoomKind } from './room-picture';
import { type Dice, roomDice } from './window-dice';

type Hue = readonly [r: number, g: number, b: number];

/** `THINGS` and `HANGINGS` must keep the order of the painted pictures in room-furniture.ts. */
export const THINGS = {
  home: ['sofa', 'table', 'armchair', 'sideboard'],
  office: ['desk', 'bureau', 'drawing', 'meeting', 'chesterfield'],
  shop: ['counter', 'customers', 'pyramid'],
} as const satisfies Record<RoomKind, readonly string[]>;
export const HANGINGS = {
  home: ['bookcase', 'fireplace', 'dresser', 'gallery'],
  office: ['binders', 'whiteboard', 'map', 'door', 'evidence', 'portraits', 'pigeonholes', 'notices'],
  shop: [],
} as const satisfies Record<RoomKind, readonly string[]>;

/** In room-furniture.ts, two counters and then two tables must follow the things of a shop. */
export const [COUNTERS, TABLES] = [THINGS.shop.length, THINGS.shop.length + 2];

export type Thing = (typeof THINGS)[RoomKind][number];
export type Hanging = (typeof HANGINGS)[RoomKind][number];
export type Wall = 'back' | 'right' | 'left';
export type Trade = 'pub' | 'cafe';

/** One row for each of `THINGS.home`, in its order: indices into `HANGINGS.home`. */
const BEHIND = [
  [3, 0],
  [2, 3],
  [1, 0],
  [3, 3],
] as const;
export const [SIDEBOARD, SIDEBOARD_DEEP] = [THINGS.home.indexOf('sideboard'), 0.48];
export const HIGH = 3.6;
export const RAIL = 2.7;
export const LAMP_HEIGHT = 3.05;
export const [HOME_PLANE, FAR_PLANE, NEAR_PLANE] = [0.56, 0.64, 0.34];
export const CLEAR_OF_WALLS = 0.42;
/** Must be the same measures as `bayFaces` in house-plan.ts. */
export const BAY = { deep: 0.95, step: 0.5 } as const;
const PICKS = 71;

const isTrade = (guest: Guest) => {
  const first = POSES.indexOf(GUESTS[guest][0]);
  return `who >= ${first} && who < ${first + GUESTS[guest].length}`;
};
const column = (k: 0 | 1) => `ivec${BEHIND.length}(${BEHIND.map((pair) => pair[k]).join(', ')})`;

/** Must agree with `windowPlan` below, or a room changes when somebody walks up to its window. */
export const ROOM_CHOICES = /* glsl */ `
  float roomSlots(float long_) { return max(1., floor(long_ / 2.)); }
  vec4 roomChoices(vec4 size, float number, int who) {
    vec4 pick = roomDice(vec2(number, ${PICKS}.));
    if (roomKind == 0) {
      int thing = int(pick.x * ${THINGS.home.length}.);
      int back = pick.y < .5 ? ${column(0)}[thing] : ${column(1)}[thing];
      return vec4(back, back + 1, back + 2, thing);
    }
    if (roomKind == 1) {
      float first = floor(pick.x * ${HANGINGS.office.length}.);
      float ahead = first + roomSlots(size.x);
      return vec4(first, ahead, ahead + roomSlots(size.z), floor(pick.y * ${THINGS.office.length}.));
    }
    float trade = ${isTrade('drinkers')} ? 1. : ${isTrade('coffee')} ? 2. : 0.;
    return vec4(trade, 0., 0., floor(pick.x * ${THINGS.shop.length}.));
  }`;

interface Hung {
  what: Hanging;
  wall: Wall;
  along: number;
}

export interface Stood {
  what: Thing;
  slot: number;
  x: number;
  away: number;
}

interface Drapes {
  drawn: number;
  closed: boolean;
  dye: Hue;
  blind: number;
}

interface Visitor {
  who: Guest;
  pose: number;
  take: number;
  x: number;
  back: number;
  way: 1 | -1;
}

export interface Opening {
  x: number;
  back: number;
  yaw: number;
  w: number;
  h: number;
}

export interface WindowPlan {
  kind: RoomKind;
  trade?: Trade;
  seed: number;
  across: number;
  up: number;
  depth: number;
  sill: number;
  windows: readonly Opening[];
  front: number;
  luck: Dice;
  more: Dice;
  high: boolean;
  light: number;
  lampHue: Hue;
  warmth: number;
  telly: boolean;
  paint: Hue;
  hung: Hung[];
  stood: Stood[];
  pendant?: 'shade' | 'globe';
  drapes?: Drapes;
  guest?: Visitor;
}

const PAINTS: readonly Hue[] = [
  [0.62, 0.55, 0.44],
  [0.42, 0.5, 0.47],
  [0.55, 0.32, 0.26],
  [0.34, 0.4, 0.52],
];
const CREAM: Hue = [0.86, 0.82, 0.74];

const roomPaint = (dice: number): Hue => PAINTS[Math.min(3, Math.floor(dice * 4))];

export const blend = (a: Hue, b: Hue, share: number): Hue => [
  a[0] + (b[0] - a[0]) * share,
  a[1] + (b[1] - a[1]) * share,
  a[2] + (b[2] - a[2]) * share,
];

const [STAINED, STAIN]: [Hue, number] = [[0.2, 0.108, 0.055], 0.16];
export const BOARDED = 1.25;

export function tradePaint(paint: Hue, trade?: Trade): readonly [wood: Hue, above: Hue] {
  const [r, g, b] = paint;
  return [blend(STAINED, paint, STAIN), trade === 'cafe' ? blend(paint, CREAM, 0.5) : [r * 0.6, g * 0.6, b * 0.6]];
}

const vec3 = (hue: Hue) => `vec3(${hue.join(', ')})`;
/** Has to give the same as `tradePaint` above. */
export const TRADE_PAINT = /* glsl */ `
  const vec3 ROOM_CREAM = ${vec3(CREAM)};
  vec3 roomWood(vec3 paint) { return mix(${vec3(STAINED)}, paint, ${STAIN}); }
  vec3 roomAboveWood(vec3 paint) { return vRoomSet.x > 1.5 ? mix(paint, ROOM_CREAM, .5) : paint * .6; }`;

const slots = (long: number) => Math.max(1, Math.floor(long / 2));
const between = (from: number, value: number, to: number) => Math.min(Math.max(value, from), Math.max(from, to));

function hungIn(kind: RoomKind, size: Record<Wall, number>, pick: Dice, more: Dice): Hung[] {
  const walls = ['back', 'right', 'left'] as const;
  if (kind === 'home') {
    const back = BEHIND[Math.floor(pick[0] * THINGS.home.length)][pick[1] < 0.5 ? 0 : 1];
    return walls.map((wall, i) => {
      const long = size[wall];
      const along = long < 2.4 ? long / 2 : between(0.86, long * (0.3 + 0.4 * more[0]), long - 0.86);
      return { what: HANGINGS.home[(back + i) % HANGINGS.home.length], wall, along };
    });
  }
  if (kind !== 'office') return [];
  let next = Math.floor(pick[0] * HANGINGS.office.length);
  return walls.flatMap((wall) => {
    const count = slots(size[wall]);
    const each = size[wall] / count;
    return Array.from({ length: count }, (_, slot) => ({
      what: HANGINGS.office[next++ % HANGINGS.office.length],
      wall,
      along: (slot + 0.5) * each,
    }));
  });
}

function stoodIn(kind: RoomKind, across: number, depth: number, luck: Dice, pick: Dice, served: boolean): Stood[] {
  if (across < 1.5 || depth < 2.4) return [];
  const names = THINGS[kind];
  const first = Math.floor(pick[Number(kind === 'office')] * names.length);
  const count = Math.max(1, Math.floor(across / 2.3));
  const each = across / count;
  const planes =
    kind === 'home'
      ? [[1, HOME_PLANE]]
      : [
          [0, FAR_PLANE],
          [1, NEAR_PLANE],
        ];
  return planes
    .flatMap(([plane, part]) =>
      Array.from({ length: count }, (_, slot) => {
        const dice = roomDice(slot + plane * 13, Math.floor(luck[1] * 89));
        const which = served ? plane : (first + slot + (kind === 'home' ? 0 : plane)) % names.length;
        const painted = served ? [COUNTERS, TABLES + (slot % 2)][plane] : which;
        const loose = Math.max(0, (each - FURNITURE[kind][painted].wide) / 2 - CLEAR_OF_WALLS);
        const atWall = kind === 'home' && which === SIDEBOARD && count === 1;
        return {
          what: names[which],
          slot,
          x: (slot + 0.5) * each + loose * (dice[2] * 2 - 1),
          away: atWall ? depth - SIDEBOARD_DEEP : depth * part,
          left: count > 1 && dice[3] < 0.16 && !(served && plane === 0),
        };
      })
    )
    .flatMap(({ left, ...thing }) => (left ? [] : [thing]));
}

export const DRAWN = { blind: [0.22, 0.6], curtain: [0.3, 0.5] } as const;

function drapesOf(h: number, half: number, luck: Dice, more: Dice, guest: boolean): Drapes {
  const closed = !guest && more[1] > 0.84;
  const [blind, curtain] = [DRAWN.blind[guest ? 0 : 1], DRAWN.curtain[guest ? 0 : 1]];
  return {
    drawn: half * (closed ? 1.02 : 0.16 + (curtain - 0.16) * more[1]),
    closed,
    dye: luck[0] >= 0.45 ? CREAM : roomPaint((luck[2] * 7.3) % 1),
    blind: luck[2] > 0.6 ? h * blind * more[0] : 0,
  };
}

const seedOf = (luck: number) => Math.floor(luck * 4096);

function placeOf(onSill: boolean, wide: number, dice: number, bay: boolean) {
  if (!bay) return (dice - 0.5) * wide * (onSill ? 0.55 : 0.3);
  return dice < 0.5 ? (dice - 0.25) * 0.8 - BAY.step : (dice - 0.75) * 0.8 + BAY.step;
}

export function visitorOf({ guest, bay }: Outlook, wide: number, luck: number): Visitor | undefined {
  const pose = guestNumber(guest, (luck * 7.31) % 1) - 1;
  if (!guest || pose < 0) return undefined;
  const seed = seedOf(luck);
  const { back, onSill = false, lettered } = POSES[pose];
  return {
    who: guest,
    pose,
    take: GUESTS[guest].indexOf(POSES[pose]),
    x: placeOf(onSill, wide, roomDice(43, seed)[2], bay !== undefined),
    back,
    way: lettered || roomDice(seed, 17)[2] > 0.5 ? 1 : -1,
  };
}

const TRADES: Partial<Record<Guest, Trade>> = { drinkers: 'pub', coffee: 'cafe' };

/** All `windows` must have the same sill and height: the plan takes only one of each. */
export function windowPlan(outlook: Outlook, windows: readonly Opening[], luck: number): WindowPlan {
  const { kind, room, light, drapes, guest, bay } = outlook;
  const [across, up, depth, sill] = room;
  const [{ w, h }] = windows;
  const seed = seedOf(luck);
  const [dice, more, pick] = [roomDice(seed, 17), roomDice(43, seed), roomDice(seed, PICKS)];
  const usual = kind === 'office' ? (dice[3] < 0.22 ? 0.12 : 0.55 + 0.37 * dice[3]) : 1 - 0.4 * dice[3];
  const warmth = outlook.warmth ?? usual;
  const visitor = visitorOf(outlook, w, luck);
  const telly = visitor?.who === 'telly';
  const trade = guest && kind === 'shop' ? TRADES[guest] : undefined;
  const pendant = more[1] > 0.62 || kind === 'office' ? 'globe' : 'shade';
  const front = bay ? BAY.deep : 0;
  const long = depth - front;
  return {
    kind,
    trade,
    seed,
    across,
    up,
    depth,
    sill,
    windows,
    front,
    luck: dice,
    more,
    high: kind === 'office' && up > HIGH,
    light: light * (0.6 + 0.55 * dice[1]),
    lampHue: blend([0.86, 0.95, 1], [1, 0.62, 0.33], warmth),
    warmth,
    telly,
    paint: roomPaint(dice[1]),
    hung: hungIn(kind, { back: across, right: long, left: long }, pick, more),
    stood: stoodIn(kind, across, depth, dice, pick, trade !== undefined),
    pendant: trade || (kind === 'office' ? up > HIGH : more[2] >= 0.2) ? pendant : undefined,
    drapes: drapes < 0.5 ? undefined : drapesOf(h, w / 2, dice, more, visitor !== undefined),
    guest: visitor,
  };
}
