import type { CarvedFront, Storey } from './carved-front';
import type { Steps } from './in-turns';
import type { GlowingLamp } from './lamp-auras';
import { lanternGlow, lanternString } from './paper-lanterns';
import {
  balcony,
  bladeSign,
  coolingUnit,
  type Eatery,
  eatery,
  kitchenDuct,
  type Reach,
  type Row,
  SHOP,
  shopLanterns,
  type Table,
} from './restaurant';
import { chimneyStack, houseFront } from './set-fronts';
import type { Point, StreetKit } from './street-kit';
import { festoon } from './street-props';

const FRONT = -13.98;
const LOT = 8.18;
const FIRST = 12.22;
const SERVED: readonly Table[] = ['tables', 'roast', 'shelves', 'tables', 'roast'];
const BRICK = [0x6b4a3c, 0x574a40, 0x7a4036, 0x5e5248, 0x6f5346];
const TRIM = [0x9a9082, 0x8a8074, 0xa39a8a, 0x837a6e];
const FRAME = [0xcfc8b8, 0x2f4a42, 0xd8d2c2, 0x3a2a24];
const LACQUER = [0x8d1418, 0x12483f, 0x6d1230, 0x1f3860, 0x7c2412];
const TUBE = [0xff3a22, 0x3fe0c8, 0xffa22e, 0xff4a7a, 0xff5a1e];

function upperFloors(index: number): Pick<CarvedFront, 'storeys' | 'cornice'> {
  const heads = ['lintel', 'keystone', 'hood'] as const;
  const head = heads[index % 3];
  const window = (width: number, height: number, sill: number): Omit<Storey, 'height'> => ({
    columns: 3,
    opening: { width, height, sill, panes: [2, 4], head, arched: index % 4 === 2 && sill > 0.7 },
  });
  return {
    cornice: index % 2 ? 'dentils' : 'plain',
    storeys: [
      { height: 3.3, course: true, ...window(1.34, 2.1, 0.62) },
      { height: 3.05, ...window(1.3, 1.9, 0.74) },
      { height: 2.7, ...window(1.24, 1.55, 0.72) },
    ],
  };
}

const reachOf = (index: number, beyond = 4): Reach => (index < 3 ? 'near' : index < beyond ? 'middle' : 'far');

const pairAt = (kit: StreetKit, at: number, y: number, z: number): Point[] =>
  [-at, at].map((x) => kit.world(x, y, z).toArray());

function* restaurantRow(row: Row, side: -1 | 1): Steps<Point[]> {
  const { set, art } = row;
  const { kit, rng } = set;
  const hung: Point[] = [];
  for (let index = 0; index < 5; index++) {
    const seed = index + (side > 0 ? 3 : 0);
    const near = index < 3;
    const [luck, home] = [rng(), 0.3 + rng() * 0.2];
    const storeys = upperFloors(seed);
    const height = SHOP + storeys.storeys.reduce((sum, { height }) => sum + height, 0);
    kit.at(side * (FIRST + LOT * index), 0, FRONT, 0, () => {
      const front: CarvedFront = {
        width: LOT,
        ...storeys,
        wall: BRICK[seed % 5],
        trim: TRIM[seed % 4],
        frame: FRAME[(seed + (luck > 0.5 ? 1 : 0)) % 4],
        home,
        near,
      };
      houseFront(kit, front, { depth: 6, base: SHOP }, rng);
      const shop: Eatery = {
        width: LOT,
        sign: art.signs[[0, 1, 2, 3, 4, 5, 1, 0][seed]],
        lacquer: LACQUER[seed % 5],
        serves: SERVED[seed % 5],
        door: side > 0 ? 1 : -1,
        menu: art.menus[0],
        tube: TUBE[seed % 5],
      };
      eatery(row, shop, reachOf(index));
      shopLanterns(kit, 3.51, 2.66, 1.25, 0.33, index ? 'middle' : 'near');
      hung.push(...pairAt(kit, 3.51, 2.66, 1.25));
      chimneyStack(kit, BRICK[seed % 5], [side * 2.8, height, -2.4]);
      if (index < 3) {
        bladeSign(
          kit,
          art.blades[seed % art.blades.length],
          -side * (LOT / 2 - 0.35),
          SHOP + 1.2,
          seed % 5 ? [1.02, 2.2] : [1.05, 1.25]
        );
        kit.light({ colour: 0xffb872, intensity: 0.6, reach: 9, size: 2.2 }, [0, 1.9, 1]);
      }
      if (!kit.fine) return;
      if (index % 2 === 1) balcony(kit, art, LOT - 1.2, SHOP + 0.52);
      if (index % 2 === 0) kitchenDuct(kit, side * 1.36, SHOP + 0.55, height + 1.1, !near);
      if (near) {
        coolingUnit(kit, -side * 1.3, SHOP + 3.5);
        if (index === 1) coolingUnit(kit, side * 1.35, SHOP + 6.6);
      }
      kit.rod('iron', 0x24262a, [side * (LOT / 2 - 0.12), 0, 0.1], [side * (LOT / 2 - 0.12), height - 0.3, 0.1], 0.055);
    });
    yield;
  }
  kit.at(side * 9.55, SHOP + 0.62, FRONT + 0.03, 0, () => {
    kit.box('iron', 0x17161a, [0, -0.03, 0], [1.72, 0.42, 0.05]);
    kit.pane(art.plate, 0, 0, 0.03, 1.66, 0.36);
  });
  return hung;
}

function lane(row: Row, side: -1 | 1): Point[] {
  const { set, art } = row;
  const { kit, rng } = set;
  const hung: Point[] = [];
  const lot = 4.85;
  for (let i = 0; i < 6; i++) {
    const near = i < 3;
    const seed = i * 2 + (side > 0 ? 1 : 0);
    kit.at(side * 7.48, 0, -20.03 - i * lot, (-side * Math.PI) / 2, () => {
      const wall = BRICK[(seed + 1) % 5];
      const window = (height: number) => ({ width: 1.1, height, sill: 0.7, panes: [2, 4] as const });
      const storeys: Storey[] = [
        { height: 3.5, columns: 2, course: true, opening: window(2) },
        { height: 3.2, columns: 2, opening: window(1.7) },
      ];
      const front = { width: lot, storeys, wall, trim: TRIM[seed % 4], frame: FRAME[seed % 4], home: 0.5, near };
      houseFront(kit, front, { depth: 4, base: SHOP }, rng);
      const shop: Eatery = {
        width: lot,
        sign: art.signs[(i + (side > 0 ? 3 : 1)) % 6],
        lacquer: LACQUER[(seed + 2) % 5],
        serves: SERVED[(i + 1) % 5],
        door: i % 2 ? 1 : -1,
        menu: art.menus[i % 3],
        tube: TUBE[(seed + 1) % 5],
      };
      eatery(row, shop, reachOf(i, 5));
      const picture = art.blades[(seed + 1) % art.blades.length];
      const single = (seed + 1) % art.blades.length === 0;
      bladeSign(kit, picture, side * 1.9, SHOP + 0.7 + (i % 2) * 0.9, single ? [1.2, 1.4] : [0.95, 2.1]);
      shopLanterns(kit, 1.95, 2.72, 1, 0.26, 'middle');
      hung.push(...pairAt(kit, 1.95, 2.72, 1));
      if (kit.fine && i % 2 === 0) kitchenDuct(kit, 0, SHOP + 0.5, SHOP + 7.6, !near);
      if (i < 3) kit.light({ colour: 0xffa866, intensity: 0.5, reach: 8, size: 1.8 }, [0, 2, 1]);
    });
  }
  return hung;
}

const STRINGS = [
  { half: 13, height: 7.75, sag: 1.6, z: -9.26, r: 0.36, count: 21, reach: 'near' as const, glow: 0.55 },
  ...Array.from({ length: 6 }, (_, i) => ({
    half: 7.2,
    height: 5.6 + i * 0.12,
    sag: 1.2,
    z: -19.31 - i * 4.391,
    r: 0.27,
    count: 13,
    reach: i < 2 ? ('middle' as const) : ('far' as const),
    glow: 1,
  })),
];

/** Returns the spots of its lanterns, for the glow they have on phones. */
export function* gerrardStreet(row: Row): Steps<GlowingLamp[]> {
  const { set } = row;
  const hung: GlowingLamp[] = [];
  for (const side of [-1, 1] as const) {
    hung.push(...(yield* restaurantRow(row, side)));
    hung.push(...lane(row, side));
    yield;
  }
  set.kit.at(0, 0, -46.4, 0, () => {
    const storeys: Storey[] = [3.6, 3.3, 3.1].map((height) => ({
      height,
      columns: 9,
      opening: { width: 1.2, height: 2, sill: 0.7, panes: [2, 4] },
    }));
    houseFront(
      set.kit,
      { width: 31, storeys, wall: BRICK[1], trim: TRIM[1], frame: FRAME[0], home: 0.45, near: false },
      { depth: 3 },
      set.rng
    );
  });
  for (const string of STRINGS) {
    const { half, height, sag, z, r, count, glow } = string;
    lanternString(set.kit, string);
    festoon(half, height, sag, count, (x, y) => hung.push([x, y - r * 2, z, glow]));
  }
  for (const x of [-9, 0, 9]) set.kit.light({ ...lanternGlow(1.1), key: x !== 0 }, [x, 6.9, -9.26]);
  return hung;
}
