import type * as THREE from 'three';
import { carvedFront, glazed, raiseFronts } from './carved-front';
import { beam, type Hole, ledge, pierced, reveal, TRIANGLE, wallSkin } from './front-shapes';
import { gableEnd } from './gable-end';
import { gardens } from './holborn-garden';
import { markLamp } from './lamp-light';
import { makeRng } from './rng';
import { lit, StreetKit, shade, wallUv } from './street-kit';

const BRICK = 0x8c5144;
const STONE = 0xc3b79d;
const PLINTH = 0x6d665a;
const PAINT = 0xe3d9c6;
const DOOR = 0x1f3a33;
const IRON = 0x15161a;
const OAK = 0x33271f;
const PLASTER = 0xc2b08f;
const TILES = 0x4b332c;
const LEAD = 0x2a2725;
const BAY = 4.075;

interface Range {
  width: number;
  bays: number;
  near: boolean;
  door?: number;
  stacks?: boolean;
}

const HOUSE = { deep: 4.8, eaves: 11.4, rise: 2.3, set: 0.5 } as const;
const FLOORS = [4.2, 7.65];

function frontDoor(kit: StreetKit, x: number) {
  kit.at(x, 0, 0, 0, () => {
    kit.box('trim', STONE, [0, 0, 0.42], [2, 0.16, 0.84]);
    for (const side of [-1, 1]) {
      kit.relief('trim', STONE, [side * 0.78, 0.16, 0.17], [0.28, 2.72, 0.34]);
      kit.relief('trim', STONE, [side * 0.78, 2.88, 0.2], [0.38, 0.16, 0.42]);
      for (const [y, h] of [
        [0.36, 0.72],
        [1.24, 0.98],
      ])
        kit.relief('trim', 0x2a4c43, [side * 0.29, y, 0.095], [0.42, h, 0.03]);
    }
    kit.relief('trim', STONE, [0, 3.04, 0.19], [1.96, 0.36, 0.4]);
    kit.relief('trim', STONE, [0, 3.4, 0.24], [2.2, 0.12, 0.52]);
    kit.relief('trim', DOOR, [0, 0.16, 0.05], [1.28, 2.26, 0.08]);
    kit.relief('trim', PAINT, [0, 2.42, 0.07], [1.28, 0.1, 0.14]);
    kit.sheet('glow', lit(0xffbd6a, 0.85), [-0.64, 2.52, 0.03], [1.28, 0, 0], [0, 0.52, 0]);
    for (const bar of [-0.3, 0, 0.3]) kit.relief('trim', PAINT, [bar, 2.52, 0.05], [0.035, 0.52, 0.04]);
    kit.box('glow', lit(0xc99851, 0.6), [0.05, 1.12, 0.13], [0.07, 0.07, 0.07]);
  });
}

function brickRange(kit: StreetKit, { width, bays, near, door, stacks = true }: Range, rng: () => number) {
  const spacing = width / bays;
  const [paint, panes] = [PAINT, [3, 5]] as const;
  const at = (bay: number) => (bay - (bays - 1) / 2) * spacing;
  carvedFront(
    kit,
    {
      width,
      storeys: [
        {
          height: 4.2,
          columns: bays,
          blind: door === undefined ? [] : [door],
          opening: { width: 1.62, height: 2.75, sill: 0.8, panes, head: 'keystone' },
        },
        {
          height: 3.45,
          columns: bays,
          course: true,
          opening: { width: 1.56, height: 2.3, sill: 0.56, panes, head: 'lintel' },
        },
        {
          height: 3.3,
          columns: bays,
          course: true,
          opening: { width: 1.5, height: 2, sill: 0.56, panes: [3, 4], head: 'lintel' },
        },
      ],
      wall: BRICK,
      trim: STONE,
      frame: paint,
      reveal: 0.22,
      home: 0.4,
      cornice: 'dentils',
      near,
    },
    rng
  );
  const { eaves, rise, set, deep } = HOUSE;
  const ends = [-width / 2 - 0.03, width / 2 + 0.03];
  if (door !== undefined) {
    frontDoor(kit, at(door));
    ends.splice(1, 0, at(door) - 0.7, at(door) + 0.7);
  }
  for (let i = 0; i < ends.length; i += 2)
    kit.box('trim', PLINTH, [(ends[i] + ends[i + 1]) / 2, 0, 0.04], [ends[i + 1] - ends[i], 0.56, 0.2]);
  kit.sheet('trim', 0x2b3440, [-width / 2, eaves, -set], [width, 0, 0], [0, rise, set - deep / 2], 0x37424f);
  for (let i = 0; i <= bays; i++) {
    const x = (i - bays / 2) * spacing;
    for (let block = 0; block < 21; block++) {
      kit.box('trim', STONE, [x, 0.56 + block * 0.51, 0.02], [block % 2 ? 0.46 : 0.32, 0.47, 0.12]);
    }
  }
  for (let i = 0; i < bays; i++) {
    const x = at(i);
    if (i % 3 === 1) {
      if (!stacks) continue;
      kit.box('trim', BRICK, [x, eaves, -1.8], [1.6, 3.5, 0.9]);
      kit.box('trim', STONE, [x, eaves + 3.4, -1.8], [1.8, 0.2, 1.08]);
      for (const k of [-1, 0, 1]) kit.post('trim', 0x8a5a44, [x + k * 0.46, eaves + 3.6, -1.8], 0.14, 0.62);
      continue;
    }
    kit.at(x, eaves, -0.42, 0, () => {
      kit.box('trim', 0x37424f, [0, 0, -0.75], [1.5, 1.6, 1.4]);
      for (const side of [-1, 1]) kit.box('trim', paint, [side * 0.65, 0, 0], [0.18, 1.6, 0.14]);
      kit.shape(TRIANGLE, 'trim', STONE, [0, 1.6, 0.05], [1.8, 0.5, 1]);
      kit.box('trim', STONE, [0, 1.54, 0], [1.8, 0.1, 0.24]);
      const outlook = {
        kind: 'home',
        room: [2.6, 2.2, 3, 0.4],
        panes: [2, 4],
        light: kit.extra() < 0.34 ? 1 : 0,
        drapes: 1,
      } as const;
      kit.room({ ...outlook, bars: { colour: shade(paint), width: 0.03 } }, [0, 0.16, 0], [1.06, 1.36]);
    });
  }
}

function flank(kit: StreetKit, side: number, width: number, windows: boolean) {
  const { deep } = HOUSE;
  kit.at((side * width) / 2, 0, -deep / 2, (side * Math.PI) / 2, () => {
    const holes = windows ? FLOORS.map((y): Hole => ({ x: 0, y: y + 0.56, w: 1.2, h: 2.1 })) : [];
    gableEnd(kit, { ...HOUSE, wall: BRICK, trim: STONE, floors: FLOORS, holes });
    kit.relief('trim', PLINTH, [0, 0, 0.05], [deep, 0.56, 0.1]);
    for (const hole of holes) {
      const luck = kit.extra();
      const outlook = { kind: 'home', room: [3.4, 3.4, 3.6, 0.56], panes: [3, 4], drapes: 1 } as const;
      reveal(kit, hole, 0.2, STONE);
      glazed(kit, hole, { ...outlook, light: luck < 0.4 ? 1 : 0 }, { back: 0.2, frame: PAINT, near: false, luck });
      ledge(kit, STONE, [0, hole.y - 0.1, 0], [hole.w + 0.2, 0.1, 0.12]);
      ledge(kit, STONE, [0, hole.y + hole.h, 0], [hole.w + 0.24, 0.2, 0.07]);
    }
  });
}

interface Storey {
  foot: number;
  height: number;
  out: number;
  window: Hole;
  panes: readonly [number, number];
}

const STOREYS: readonly Storey[] = [
  { foot: 0.62, height: 2.5, out: 0, window: { x: 0, y: 0.55, w: 2.3, h: 1.4 }, panes: [8, 5] },
  { foot: 3.44, height: 2.72, out: 0.42, window: { x: 0, y: 0.92, w: 2.3, h: 1.42 }, panes: [8, 5] },
  { foot: 6.48, height: 2.3, out: 0.78, window: { x: 0, y: 0.8, w: 1.75, h: 1.12 }, panes: [6, 4] },
];
const EAVES = 8.78;
const GABLE = 3;

function strut(
  kit: StreetKit,
  a: readonly [number, number],
  b: readonly [number, number],
  z: number,
  thick: number,
  out: number
) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const middle = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z + out / 2] as const;
  kit.slab('trim', OAK, middle, [Math.hypot(dx, dy), thick, out], [0, 0, Math.atan2(dy, dx)]);
}

function framing(kit: StreetKit, width: number, height: number, hole: Hole, braced: boolean) {
  const [half, inner] = [width / 2, hole.w / 2 + 0.09];
  const [low, high] = [hole.y - 0.08, hole.y + hole.h + 0.08];
  const spread = half - 0.1 - inner;
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 2; i++) {
      const x = side * (inner + (spread * i) / 2);
      beam(kit, 'trim', OAK, [x - 0.08, 0, x + 0.08, height], 0, 0.06);
    }
    beam(kit, 'trim', OAK, [side > 0 ? inner : -half, low - 0.07, side > 0 ? half : -inner, low + 0.07], 0, 0.05);
    if (braced) strut(kit, [side * (half - 0.12), 0.06], [side * (inner + 0.1), low - 0.04], 0, 0.13, 0.055);
    if (braced) strut(kit, [side * (inner + 0.1), high + 0.02], [side * (half - 0.12), height - 0.04], 0, 0.12, 0.055);
  }
  for (const y of [low, high]) beam(kit, 'trim', OAK, [-inner, y - 0.08, inner, y + 0.08], 0, 0.1);
  const under = Math.round((inner * 2) / 0.46);
  for (let i = 1; i < under; i++) {
    const x = -inner + (i / under) * inner * 2;
    beam(kit, 'trim', OAK, [x - 0.06, 0, x + 0.06, low], 0, 0.05);
    if (height - high > 0.3) beam(kit, 'trim', OAK, [x - 0.06, high, x + 0.06, height], 0, 0.05);
  }
}

function casement(kit: StreetKit, hole: Hole, panes: readonly [number, number]) {
  const luck = kit.extra();
  reveal(kit, hole, 0.1, OAK);
  const outlook = {
    kind: 'home',
    room: [3.6, 2.4, 3.8, hole.y],
    panes,
    light: luck < 0.44 ? 0.95 : 0,
    drapes: 0.55,
  } as const;
  glazed(kit, hole, outlook, { back: 0.1, frame: LEAD, near: false, luck });
  const lights = Math.round(hole.w / 0.56);
  for (let i = 1; i < lights; i++) {
    const x = hole.x - hole.w / 2 + (i / lights) * hole.w;
    beam(kit, 'trim', OAK, [x - 0.045, hole.y, x + 0.045, hole.y + hole.h], -0.08, 0.1);
  }
}

function gable(kit: StreetKit, width: number) {
  const half = width / 2 + 0.16;
  kit.shape(TRIANGLE, 'wall', PLASTER, [0, 0, 0], [width, GABLE, 1]);
  const at = (y: number) => half * (1 - y / GABLE);
  for (const y of [0.08, 1.15]) beam(kit, 'trim', OAK, [-at(y) + 0.1, y - 0.08, at(y) - 0.1, y + 0.08], 0, 0.08);
  for (const x of [-1.2, -0.62, 0.62, 1.2]) {
    beam(kit, 'trim', OAK, [x - 0.07, 0.1, x + 0.07, Math.min(1.1, GABLE * (1 - Math.abs(x) / half) - 0.1)], 0, 0.05);
  }
  for (const side of [-1, 1]) {
    strut(kit, [side * 0.1, 2.5], [side * 0.85, 1.2], 0, 0.12, 0.05);
    strut(kit, [side * half, -0.05], [0, GABLE + 0.08], 0.16, 0.26, 0.09);
    strut(kit, [side * (half - 0.12), -0.02], [side * 0.05, GABLE - 0.12], 0.02, 0.1, 0.15);
    const run = [side * -half, GABLE + 0.2, 0] as const;
    kit.sheet(
      'trim',
      TILES,
      [side * half, -0.08, side > 0 ? 0.28 : -2.9],
      [0, 0, side > 0 ? -3.18 : 3.18],
      run,
      0x5b3f35
    );
  }
  const hole = { x: 0, y: 0.32, w: 0.86, h: 0.72 };
  kit.box('trim', OAK, [0, hole.y - 0.1, 0.03], [hole.w + 0.24, 0.1, 0.2]);
  const outlook = {
    kind: 'home',
    room: [2.4, 2, 3, 0.5],
    panes: [4, 4],
    light: kit.extra() < 0.4 ? 0.9 : 0,
    drapes: 0.4,
  } as const;
  kit.room({ ...outlook, bars: { colour: shade(LEAD), width: 0.022 } }, [0, hole.y, 0.02], [hole.w, hole.h]);
  for (const side of [-1, 1])
    kit.box('trim', OAK, [side * (hole.w / 2 + 0.05), hole.y - 0.05, 0.03], [0.1, 0.86, 0.14]);
  kit.post('trim', OAK, [0, GABLE - 0.1, 0.2], 0.05, 0.62);
}

function timberBay(kit: StreetKit, index: number, rng: () => number) {
  if (index % 2) {
    kit.box('wall', 0x9a8f7f, [-1.84, 0, -0.1], [0.39, 0.62, 0.3]);
    kit.box('wall', 0x9a8f7f, [0.72, 0, -0.1], [2.63, 0.62, 0.3]);
  } else {
    kit.box('wall', 0x9a8f7f, [0, 0, -0.1], [BAY, 0.62, 0.3]);
  }
  STOREYS.forEach(({ foot, height, out, window, panes }, floor) => {
    kit.at(0, foot, out, 0, () => {
      const door = floor === 0 && index % 2 === 1;
      const hole = door ? { ...window, x: 0.72, w: 1.7 } : window;
      const holes = door ? [hole, { x: -1.12, y: -0.56, w: 1.04, h: 2.2 }] : [hole];
      const tone = shade(PLASTER)
        .clone()
        .multiplyScalar(0.9 + rng() * 0.18);
      pierced(BAY, height, holes, wallSkin(kit, tone.clone().multiplyScalar(0.82), tone, height));
      casement(kit, hole, panes);
      if (door) {
        kit.box('trim', OAK, [-1.12, -0.62, -0.16], [1.04, 2.26, 0.08]);
        for (const x of [-1.66, -0.58]) kit.box('trim', OAK, [x, -0.62, -0.09], [0.1, 2.3, 0.24]);
        kit.slab('trim', OAK, [-1.12, 1.67, -0.09], [1.18, 0.1, 0.24]);
        for (let i = -2; i <= 2; i++) kit.box('trim', 0x46352a, [-1.12 + i * 0.2, -0.6, -0.1], [0.17, 2.2, 0.03]);
        for (const y of [-0.2, 1.1]) kit.box('iron', IRON, [-1.12, y, -0.07], [0.9, 0.05, 0.02]);
        kit.box('trim', 0x8b8272, [-1.12, -0.62, 0.24], [1.3, 0.14, 0.5]);
        for (const x of [-1.72, -0.52, 1.9]) beam(kit, 'trim', OAK, [x - 0.09, 0, x + 0.09, height], 0, 0.07);
        beam(kit, 'trim', OAK, [-1.75, 1.66, 1.98, 1.82], 0, 0.08);
        beam(kit, 'trim', OAK, [-0.2, 0.42, 1.98, 0.54], 0, 0.08);
      } else {
        framing(kit, BAY, height, hole, floor === 1);
      }
    });
    const next = STOREYS[floor + 1]?.out ?? out + 0.12;
    const top = foot + height;
    const gap = (STOREYS[floor + 1]?.foot ?? EAVES) - top;
    const deep = Math.max(0.16, gap);
    kit.slab('trim', OAK, [0, top + deep / 2, (next + out) / 2 - 0.1], [BAY, deep, next - out + 0.3]);
    kit.box('trim', 0x44352a, [0, top + 0.06, next + 0.04], [BAY, 0.12, 0.1]);
    if (floor === 2) return;
    for (const x of [-BAY / 2 + 0.12, -0.68, 0.68, BAY / 2 - 0.12]) {
      kit.slab('trim', OAK, [x, top - 0.16, out + (next - out) * 0.42], [0.14, 0.5, 0.12], [0.86, 0, 0]);
    }
  });
  kit.at(0, EAVES, STOREYS[2].out + 0.06, 0, () => gable(kit, BAY));
}

const LENGTH = BAY * 4;
const REAR = { wall: -4.5, ridge: -2.2, half: 2.46, end: 2.9 } as const;

function timberRear(kit: StreetKit) {
  kit.at(0, 0, REAR.wall, Math.PI, () => {
    kit.relief('wall', 0x9a8f7f, [0, 0, 0.05], [LENGTH, 0.62, 0.1]);
    STOREYS.forEach(({ foot, height, window }, floor) => {
      const tall = (STOREYS[floor + 1]?.foot ?? EAVES) - foot;
      for (let i = 0; i < 4; i++) {
        kit.at((i - 1.5) * BAY, foot, 0, 0, () => {
          const hole = { ...window, x: i % 2 ? -0.5 : 0.5, w: floor === 0 ? 1.1 : 1.5 };
          pierced(BAY, tall, [hole], wallSkin(kit, 0xa8977a, PLASTER, height));
          casement(kit, hole, [5, 4]);
          for (const x of [-BAY / 2 + 0.07, hole.x - hole.w / 2 - 0.08, hole.x + hole.w / 2 + 0.08])
            beam(kit, 'trim', OAK, [x - 0.09, 0, x + 0.09, tall], 0, 0.05);
          for (const y of [hole.y - 0.08, hole.y + hole.h + 0.08])
            beam(kit, 'trim', OAK, [-BAY / 2, y - 0.06, BAY / 2, y + 0.06], 0, 0.04);
          if (floor === 1) strut(kit, [-hole.x * 3.8, 0.06], [-hole.x * 0.9, hole.y - 0.12], 0, 0.14, 0.045);
        });
      }
      beam(kit, 'trim', 0x44352a, [-LENGTH / 2, foot + tall - 0.24, LENGTH / 2, foot + tall], 0, 0.12);
    });
  });
}

function timberRange(kit: StreetKit, rng: () => number) {
  for (let i = 0; i < 4; i++) kit.at((i - 1.5) * BAY, 0, 0, 0, () => timberBay(kit, i, rng));
  const [length, ridge] = [LENGTH, 11.9];
  kit.sheet('trim', TILES, [-length / 2, EAVES, 0.7], [length, 0, 0], [0, ridge - EAVES, -3], 0x5b3f35);
  timberRear(kit);
  const between = length - REAR.end * 2;
  kit.sheet(
    'trim',
    TILES,
    [between / 2, EAVES - 0.08, REAR.ridge - REAR.half],
    [-between, 0, 0],
    [0, GABLE + 0.28, REAR.half],
    0x5b3f35
  );
  kit.box('trim', 0x44352a, [0, ridge - 0.02, REAR.ridge], [length, 0.14, 0.26]);
  for (const x of [-BAY, BAY]) {
    kit.box('trim', BRICK, [x, 9.6, -2.4], [1.3, 4.3, 0.8]);
    kit.box('trim', 0x94513f, [x, 13.7, -2.4], [1.5, 0.22, 1]);
    for (const k of [-0.4, 0, 0.4]) kit.post('trim', 0x8a5a44, [x + k, 13.9, -2.4], 0.12, 0.6);
  }
  for (const end of [-1, 1]) {
    kit.at((end * length) / 2, 0, REAR.ridge, (end * Math.PI) / 2, () => {
      kit.box('wall', 0x9a8f7f, [0, 0, -0.1], [4.6, 0.62, 0.3]);
      for (const { foot, height, out, window } of STOREYS) {
        kit.at(0, foot, 0, 0, () => {
          const hole = { ...window, w: 1.3 };
          pierced(4.6, height + 0.32, [hole], wallSkin(kit, 0xa8977a, PLASTER, height));
          const [edge, tall] = [2.2 * -end - (end > 0 ? out : 0), height + 0.32];
          const plaster = wallUv(edge, 0, edge + out, tall);
          kit.sheet('wall', PLASTER, [edge, 0, 0], [out, 0, 0], [0, tall, 0], PLASTER, plaster);
          casement(kit, hole, [5, 5]);
          framing(kit, 4.6, height + 0.32, hole, true);
          beam(kit, 'trim', OAK, [-2.3, height, 2.3, height + 0.3], 0, 0.12);
        });
      }
      kit.at(0, EAVES, 0.04, 0, () => gable(kit, 4.6));
    });
  }
}

function gateWindow(kit: StreetKit, light: number) {
  const outlook = { kind: 'home', room: [2.4, 3, 3, 0.4], panes: [2, 5], light, drapes: 0 } as const;
  kit.room({ ...outlook, bars: { colour: shade(PAINT), width: 0.03 } }, [0, 0, 0.01], [0.86, 2.44]);
  kit.box('trim', STONE, [0, -0.14, 0.06], [1.2, 0.14, 0.24]);
  kit.box('trim', STONE, [0, 2.44, 0.05], [1.16, 0.22, 0.2]);
  for (const edge of [-1, 1]) kit.box('trim', STONE, [edge * 0.5, 0, 0.04], [0.14, 2.44, 0.14]);
}

export function courtRanges(group: THREE.Group) {
  const rng = makeRng(1586);
  const brick = new StreetKit(true, makeRng(1587));
  const timber = new StreetKit(true, makeRng(1588));
  const range = { width: 10.1, bays: 3, near: true };
  for (const side of [-1, 1]) {
    brick.at(side * 10.14, 0, -23.92, 0, () => {
      brickRange(brick, range, rng);
      brick.at(0, 0, -HOUSE.deep, Math.PI, () => brickRange(brick, { ...range, door: 1, stacks: false }, rng));
      for (const end of [-1, 1]) flank(brick, end, range.width, end === side);
    });
    timber.at(side * 14.28, 0, -16, (-side * Math.PI) / 2, () => timberRange(timber, rng));
    brick.at(side * 3.16, 9.72, -19.98, 0, () => gateWindow(brick, side < 0 ? 0.9 : 0));
  }
  for (const [x, light] of [
    [-3, 0],
    [0, 0.9],
    [3, 0.9],
  ])
    brick.at(x, 9.72, -26.58, Math.PI, () => gateWindow(brick, light));
  for (const x of [-11.8, -8.48, 8.48, 11.8]) {
    brick.at(x, 0, -23.62, 0, () => {
      brick.rod('iron', IRON, [0, 3.7, 0], [0, 3.7, 0.42], 0.025);
      brick.box('iron', IRON, [0, 3.56, 0.42], [0.2, 0.1, 0.2]);
      brick.box('glow', lit(0xffbd6a, 3), [0, 3.24, 0.42], [0.15, 0.3, 0.15]);
      brick.box('iron', IRON, [0, 3.2, 0.42], [0.18, 0.04, 0.18]);
    });
  }
  for (const side of [-1, 1]) {
    markLamp(group, { colour: 0xffa75a, intensity: 0.8, reach: 10, size: 0.8 }, { x: side * 10.1, y: 3.4, z: -22.4 });
  }
  brick.at(0, 0, -43, 0, () => {
    brickRange(brick, { width: 12.9, bays: 4, near: true, door: 1 }, rng);
    for (const end of [-1, 1]) flank(brick, end, 12.9, true);
  });
  gardens(brick, makeRng(1589));
  raiseFronts(brick, { recipe: { kind: 'brick', seed: 199, wear: 0.7 }, shine: 1.7 }, group);
  raiseFronts(timber, { recipe: { kind: 'render', seed: 1586, wear: 0.9 }, shine: 1.7 }, group);
}
