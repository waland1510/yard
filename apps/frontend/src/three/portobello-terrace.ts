import { type CarvedFront, carvedFront, type Head } from './carved-front';
import { bushInStreet } from './foliage';
import { doorHole, doorway, frontWindow, pottedPlant, surround } from './front-doors';
import { beam, type Hole, ledge, pierced, wallSkin } from './front-shapes';
import type { Steps } from './in-turns';
import { railings } from './ironwork';
import type { UvRect } from './mesh-batch';
import { type Board, type House, rowOf, TERRACE } from './portobello-row';
import { dormer, downpipe, slates, stack } from './roof-tops';
import { shopBay } from './shop-bay';
import { bevelled, windowBox } from './street-furniture';
import { type Point, type Shade, type StreetKit, shade } from './street-kit';
import type { Goods } from './street-shops';

type Rng = () => number;
const WHOLE: Point = [1, 1, 1];
const TRIM = 0xf3ede0;
const FRAME = 0xf8f4ea;
const GREENS = [0x55753c, 0x688a45, 0x4a6a3a];
const GERANIUM = [0xd8435a, 0xe98aa0, 0xf6efe6, 0xc92f3f];
const WISTERIA = [0x9f8cc9, 0xb6a4da, 0x8a76b8];

const SHOPS: Record<Board, { paint: number; gilt: number; goods: Goods }> = {
  books: { paint: 0x143f38, gilt: 0xc9a253, goods: 'books' },
  records: { paint: 0x1d2c44, gilt: 0xc7b27a, goods: 'records' },
  bakery: { paint: 0x6b2438, gilt: 0xd9b36a, goods: 'cakes' },
};

const COLUMNS = 2;

function rustication(kit: StreetKit, wall: Shade, width: number, height: number, holes: readonly Hole[]) {
  const joint = shade(wall).clone().multiplyScalar(0.66);
  for (let y = 0.5; y < height - 0.3; y += 0.4) {
    let from = -width / 2;
    const stops = holes.filter((hole) => y > hole.y - 0.12 && y < hole.y + hole.h + 0.34).sort((a, b) => a.x - b.x);
    for (const hole of [...stops, { x: width / 2 + 0.22, w: 0 }]) {
      const to = hole.x - hole.w / 2 - 0.22;
      if (to > from + 0.05) kit.sheet('wall', joint, [from, y, 0.012], [to - from, 0, 0], [0, 0.028, 0]);
      from = hole.x + hole.w / 2 + 0.22;
    }
  }
}

function homeFront(kit: StreetKit, house: House, rng: Rng) {
  const { width, wall, side = 1, door: paint = 0x1f3a5c, wide } = house;
  const height = house.floors[0];
  const doorX = side * (width / 2 - 1.12);
  const door = { paint, trim: TRIM, fan: 0.36, hood: wide ? 'brackets' : 'flat' } as const;
  const window: Hole = { x: doorX - side * (wide ? 2.12 : 1.95), y: 0.98, w: wide ? 1.86 : 1.16, h: 1.74 };
  const holes = [doorHole(doorX, door), window];
  pierced(width, height, holes, wallSkin(kit, shade(wall).clone().multiplyScalar(0.94), wall, height));
  rustication(kit, wall, width, height, holes);
  beam(kit, 'wall', shade(wall).clone().multiplyScalar(0.8), [-width / 2, 0, width / 2, 0.34], 0, 0.05);
  const panes = [wide ? 4 : 2, 4] as const;
  frontWindow(kit, window, { panes, trim: TRIM, frame: FRAME, light: rng() < 0.1 ? 1 : 0, luck: rng() });
  doorway(kit, doorX, door);

  const [edge, gate] = [-side * (width / 2 - 0.12), doorX - side * 0.86];
  const front = 0.98;
  const kerb = shade(0xb9b0a0);
  kit.box('trim', kerb, [(edge + gate) / 2, 0, front], [Math.abs(edge - gate) + 0.12, 0.12, 0.14]);
  kit.at(0, 0.12, 0, 0, () => {
    railings(kit, [edge, front], [gate, front]);
    railings(kit, [gate, front], [gate, 0.06]);
  });
  const extra = kit.extra;
  const pots = [doorX + side * 0.72, gate - side * 0.3, gate - side * 0.72, window.x - side * 0.5];
  for (const [i, x] of pots.entries()) {
    if (Math.abs(x) > width / 2 - 0.16) continue;
    pottedPlant(kit, [x, 0, i === 0 ? 0.36 : 0.48 + extra() * 0.2], {
      size: 0.95 + extra() * 0.5,
      green: GREENS,
      blooms: i % 2 === 0 ? [GERANIUM[Math.floor(extra() * GERANIUM.length)]] : undefined,
      clay: extra() < 0.3 ? 0x5b6b72 : 0xa9603f,
    });
  }
}

function balcony(kit: StreetKit, width: number) {
  const [half, out] = [width / 2 - 0.42, 0.66];
  kit.shape(bevelled(1, 0.13, 1, 0.02), 'trim', TRIM, [0, -0.03, out / 2 + 0.02], [half * 2 + 0.12, 1, out + 0.12]);
  for (const x of [-half + 0.2, -half / 3, half / 3, half - 0.2])
    kit.shape(bevelled(0.13, 0.3, 0.42, 0.03), 'trim', TRIM, [x, -0.2, 0.2], WHOLE, [0.35, 0, 0]);
  kit.at(0, 0.04, 0, 0, () => {
    railings(kit, [-half, out], [half, out], 0.86);
    railings(kit, [-half, 0.04], [-half, out], 0.86);
    railings(kit, [half, out], [half, 0.04], 0.86);
    const rng = kit.extra;
    for (const side of [-1, 1]) {
      const x = side * half * 0.56;
      kit.box('solid', 0x2f3a33, [x, 0.42, out + 0.12], [half * 0.72, 0.17, 0.18]);
      bushInStreet(kit, rng, { size: [half * 0.38, 0.17, 0.16], colours: GREENS, cards: 46, leaf: 0.19 }, [
        x,
        0.66,
        out + 0.14,
      ]);
      for (let i = 0; i < 7; i++) {
        const spot = [x + (i / 6 - 0.5) * half * 0.72, 0.6 + rng() * 0.24, out + 0.2 + rng() * 0.08] as const;
        const colours = [GERANIUM[Math.floor(rng() * GERANIUM.length)]];
        bushInStreet(kit, rng, { size: [0.11, 0.08, 0.08], colours, spray: 'blossom', cards: 7, leaf: 0.13 }, spot);
      }
    }
  });
}

function wisteria(kit: StreetKit, width: number, side: number, ground: number) {
  const rng = kit.extra;
  const foot = side * (width / 2 - 0.24);
  const stem: Point[] = [
    [foot, 0, 0.12],
    [foot - side * 0.05, 1.1, 0.09],
    [foot + side * 0.03, 2.2, 0.1],
    [foot - side * 0.12, ground + 0.02, 0.17],
    [side * 0.6, ground + 0.24, 0.2],
    [-side * (width / 2 - 0.5), ground + 0.12, 0.17],
  ];
  for (let i = 1; i < stem.length; i++) kit.rod('bark', 0x8d7a66, stem[i - 1], stem[i], 0.062 - i * 0.008);
  for (let i = 0; i < 44; i++) {
    const x = side * (width / 2 - 0.25) - side * (i / 43) * (width - 0.7);
    const y = ground + 0.16 + Math.sin(i * 1.7) * 0.1;
    const leafy = {
      size: [0.2, 0.12, 0.12],
      colours: [0x8fae52, 0xa7bd66],
      spray: 'willow',
      cards: 6,
      leaf: 0.17,
    } as const;
    bushInStreet(kit, rng, leafy, [x, y + 0.04, 0.22]);
    const drop = 0.26 + rng() * 0.3;
    for (let k = 0; k < 4; k++) {
      const size: Point = [0.085 - k * 0.016, drop / 4, 0.075 - k * 0.014];
      const flower = { size, colours: WISTERIA, spray: 'blossom', cards: 9, leaf: 0.1 } as const;
      bushInStreet(kit, rng, flower, [x + (rng() - 0.5) * 0.06, y - 0.04 - drop * (k + 0.3) * 0.36, 0.3]);
    }
  }
}

function roofTop(kit: StreetKit, { roof, wall }: House, width: number, next: number) {
  kit.box('wall', wall, [0, 0, -0.16], [width, 0.46, 0.3]);
  ledge(kit, TRIM, [0, 0.46, -0.34], [width, 0.09, 0.44]);
  if (roof === 'mansard') {
    slates(kit, [-width / 2 + 0.1, 0.1, -0.72], width - 0.2, [2.15, 1.05]);
    kit.box('solid', 0x767b81, [0, 2.24, -1.9], [width - 0.1, 0.07, 0.36]);
    for (const x of [-1, 1]) {
      kit.at(0, 0, -0.62, 0, () => dormer(kit, [x * width * 0.235, 0.5], [1.16, 1.5], TRIM, 0));
    }
  }
  const tall = roof === 'mansard' ? 3.3 : 2.5;
  kit.at(width / 2 - 0.1, 0, -1.9, 0, () => stack(kit, [1.25, tall + next, 0.62], 4, 0xcdbfa6, 'wall'));
}

function house(kit: StreetKit, spec: House, boards: Record<Board, UvRect>, rng: Rng) {
  const { width, wall, floors, heads, dress, shop, side = 1 } = spec;
  const [ground, first, second] = floors;
  const tone = shade(wall);
  const opening = (w: number, h: number, sill: number, head: Head) =>
    ({ width: w, height: h, sill, head, panes: [2, 4], kind: 'home' }) as const;
  const upper: CarvedFront = {
    width,
    wall: tone,
    wallTop: tone.clone().multiplyScalar(0.95),
    trim: TRIM,
    frame: FRAME,
    reveal: 0.2,
    home: 0.08,
    cornice: 'dentils',
    storeys: [
      { height: first, columns: COLUMNS, course: true, opening: opening(1.12, first - 1.15, 0.42, heads[0]) },
      { height: second, columns: COLUMNS, opening: opening(1.06, second - 1.36, 0.5, heads[1]) },
    ],
  };
  const height = ground + first + second;
  kit.at(0, ground, 0, 0, () => {
    carvedFront(kit, upper, rng);
    for (const [base, { opening: hole }] of [
      [0, upper.storeys[0]],
      [first, upper.storeys[1]],
    ] as const) {
      if (!hole) continue;
      for (let i = 0; i < COLUMNS; i++) {
        const x = ((i + 0.5) / COLUMNS - 0.5) * width;
        surround(kit, { x, y: base + hole.sill, w: hole.width, h: hole.height }, TRIM);
        if (dress === 'boxes' && base === 0)
          windowBox(kit, kit.extra, [x, hole.sill - 0.02, 0.2], 1.2, GERANIUM.slice(i, i + 3));
      }
    }
    if (dress === 'balcony') kit.at(0, 0.08, 0, 0, () => balcony(kit, width));
  });
  if (shop) {
    const { paint, gilt, goods } = SHOPS[shop];
    shopBay(kit, { width, height: ground, paint, gilt, board: boards[shop], light: 0.7, goods });
  } else homeFront(kit, spec, rng);
  if (dress === 'wisteria') wisteria(kit, width, side, ground);
  for (const [x, z, run] of [
    [-width / 2, -7, 7],
    [width / 2, 0, -7],
  ])
    kit.sheet('wall', tone, [x, 0, z], [0, 0, run], [0, height + 0.4, 0]);
  downpipe(kit, width / 2 - 0.09, height - 0.7, 0xe6dfcf);
  kit.at(0, height, 0, 0, () => roofTop(kit, spec, width, kit.extra() * 0.4));
}

export function* portobelloTerrace(kit: StreetKit, boards: Record<Board, UvRect>, rng: Rng): Steps<void> {
  const middles = rowOf(TERRACE.map(({ width }) => width));
  for (const [i, spec] of TERRACE.entries()) {
    kit.at(middles[i], 0, 0, 0, () => house(kit, spec, boards, rng));
    yield;
  }
}
