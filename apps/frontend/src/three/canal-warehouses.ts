import { type CarvedFront, carvedFront, type Opening, type Storey } from './carved-front';
import {
  ARCHIVOLT,
  beam,
  CONE,
  DISC,
  type Hole,
  ledge,
  pierced,
  RING,
  reveal,
  TRIANGLE,
  wallSkin,
} from './front-shapes';
import { loadingDoor, plankedLeaves } from './loading-doors';
import type { UvRect } from './mesh-batch';
import { downpipe } from './roof-tops';
import { bevelled } from './street-furniture';
import { lit, type Point, type StreetKit, shade, tinted, wallUv } from './street-kit';

type Rng = () => number;

export const WAREHOUSE = { x: 13.24, z: -30.6, width: 12.94 };
const BAY = 3.1;
const REST = WAREHOUSE.width - BAY;
const WHOLE: Point = [1, 1, 1];
const STONE = 0xa99c86;
const RED = 0x84503f;
const FRAME = 0x23292d;
const IRON = 0x1d2024;
const DOORS = [0x2c4a46, 0x5b2a22, 0x33425a];

export const MURAL = { width: 9.2, height: 5.75, foot: 1.35, shift: BAY / 2 };

const iron = { width: 1.42, arched: true, panes: [4, 5], head: 'plain' } as const;
const LOFTS: Record<'left' | 'right', { storeys: readonly Storey[]; wall: number; gable: boolean }> = {
  left: {
    wall: 0x8c6b52,
    gable: true,
    storeys: [
      { height: 7.6, columns: 1 },
      { height: 3.5, columns: 4, course: true, opening: { ...iron, height: 2.35, sill: 0.5 } },
      { height: 3.4, columns: 4, opening: { ...iron, height: 2.2, sill: 0.45 } },
    ],
  },
  right: {
    wall: 0x93634c,
    gable: false,
    storeys: [
      { height: 7.6, columns: 1 },
      { height: 4.1, columns: 4, course: true, opening: { ...iron, height: 2.6, sill: 0.55 } },
    ],
  },
};

function archBands(kit: StreetKit, storeys: readonly Storey[], width: number) {
  let base = 0;
  for (const { height, columns, opening } of storeys) {
    if (opening) {
      const { width: w, height: h, sill } = opening;
      for (let i = 0; i < columns; i++) {
        const x = ((i + 0.5) / columns - 0.5) * width;
        const spring = base + sill + h - w / 2;
        for (const [size, out, dye] of [
          [w, 0.07, RED],
          [w * 1.19, 0.045, 0x6f4032],
        ])
          kit.shape(ARCHIVOLT, 'solid', dye, [x, spring, 0], [size, size, out]);
        kit.box('trim', STONE, [x, spring + w / 2 - 0.02, 0.05], [0.2, 0.34, 0.1]);
      }
    }
    base += height;
  }
}

function bayDoor(kit: StreetKit, hole: Hole, paint: number, open: boolean, rng: Rng) {
  const { x, y, w, h } = hole;
  const back = 0.26;
  reveal(kit, hole, back, STONE);
  if (open) {
    kit.room(
      { kind: 'shop', room: [4, 3.4, 7, 0.1], panes: [1, 1], light: 1, drapes: 0 },
      [x, y, -back],
      [w, h],
      rng()
    );
    kit.box('solid', 0x8a6b45, [x - 0.45, y, -0.12], [0.72, 0.62, 0.3]);
    kit.box('solid', 0x9a7a50, [x + 0.35, y, -0.1], [0.6, 0.45, 0.28]);
  }
  kit.at(x, y, 0.04 - back, 0, () => plankedLeaves(kit, w, h - 0.02, paint, open));
  kit.slab('iron', IRON, [x, y + h + 0.13, 0.02], [w + 0.5, 0.26, 0.1]);
}

function loadingBay(kit: StreetKit, wall: number, heights: readonly number[], paint: number, rng: Rng) {
  const total = heights.reduce((sum, height) => sum + height, 0);
  let base = 0;
  for (const [i, height] of heights.entries()) {
    const from = base;
    base += height;
    const hole: Hole = { x: 0, y: i ? 0.12 : 0.05, w: 1.9, h: Math.min(2.55, height - 0.8) };
    const tone = (y: number) => tinted(wall, 0.84 + (0.16 * y) / total);
    kit.at(0, from, 0, 0, () => {
      pierced(BAY, height, [hole], wallSkin(kit, tone(from), tone(base), height));
      bayDoor(kit, hole, paint, i === 1, rng);
      ledge(kit, STONE, [0, hole.y - 0.14, 0], [2.2, 0.14, 0.14]);
      if (i === 0) return;
      kit.slab('solid', 0x54483a, [0, 0.02, 0.56], [1.8, 0.07, 0.84]);
      for (const side of [-1, 1]) kit.rod('iron', IRON, [side * 0.86, 0.05, 0.94], [side * 0.98, 1.35, 0.02], 0.022);
    });
  }
  const beamY = total - 0.55;
  kit.slab('iron', IRON, [0, beamY, 0.75], [0.16, 0.3, 1.7]);
  kit.rod('iron', IRON, [0, beamY - 0.9, 0.02], [0, beamY - 0.12, 1.2], 0.05);
  kit.shape(RING, 'iron', 0x3a3c40, [0, beamY - 0.36, 1.42], [0.2, 0.2, 0.7], [0, Math.PI / 2, 0]);
  const hook = heights[0] + 2.2;
  kit.rod('solid', 0xb3a37f, [0, hook, 1.42], [0, beamY - 0.5, 1.42], 0.024);
  kit.shape(RING, 'iron', IRON, [0, hook - 0.12, 1.42], [0.11, 0.13, 0.5]);
}

function tieRods(kit: StreetKit, xs: readonly number[], ys: readonly number[]) {
  for (const y of ys) {
    for (const x of xs) {
      kit.shape(DISC, 'iron', 0x2b2422, [x, y, 0.05], [0.15, 0.15, 1]);
      kit.shape(RING, 'iron', 0x2b2422, [x, y, 0.045], [0.15, 0.15, 0.5]);
    }
  }
}

function corbels(kit: StreetKit, width: number, y: number, wall: number) {
  const count = Math.round(width / 0.32);
  for (let i = 0; i < count; i++)
    kit.box('solid', tinted(wall, 0.85), [((i + 0.5) / count - 0.5) * width, y, 0.07], [0.17, 0.26, 0.14]);
  kit.box('wall', wall, [0, y + 0.26, 0.07], [width, 0.3, 0.16]);
}

function gable(kit: StreetKit, wall: number, rng: Rng) {
  const { width } = WAREHOUSE;
  const [half, rise] = [width / 2, 3.5];
  kit.shape(TRIANGLE, 'wall', wall, [0, 0.55, 0], [width, rise, 1], [0, 0, 0], wallUv(0, 0, width, rise));
  kit.box('wall', wall, [0, 0, -0.17], [width, 0.56, 0.34]);
  const slope = Math.atan2(rise, half);
  for (const side of [-1, 1]) {
    kit.slab(
      'trim',
      STONE,
      [(side * half) / 2, 0.62 + rise / 2, 0.02],
      [Math.hypot(half, rise) + 0.1, 0.18, 0.5],
      [0, 0, -side * slope]
    );
    kit.shape(bevelled(0.7, 0.4, 0.56, 0.04), 'trim', STONE, [side * (half - 0.1), 0.7, 0.02], WHOLE);
  }
  const [middle, r] = [2.62, 0.46];
  const bars = { colour: shade(FRAME), width: 0.04 };
  kit.room(
    { kind: 'shop', room: [4, 3, 6, 1], panes: [3, 3], light: 1, drapes: 0, bars },
    [0, middle - r, 0.02],
    [r * 2, r * 2],
    rng()
  );
  kit.shape(RING, 'trim', STONE, [0, middle, 0.03], [r * 1.22, r * 1.22, 1.7]);
  kit.shape(RING, 'solid', RED, [0, middle, 0.03], [r * 1.42, r * 1.42, 1.2]);
}

function pictureLamps(kit: StreetKit, y: number) {
  for (const side of [-1, 1]) {
    const x = side * MURAL.width * 0.27;
    kit.rod('iron', IRON, [x, y + 0.25, 0], [x, y + 0.3, 1.05], 0.03);
    kit.rod('iron', IRON, [x, y - 0.25, 0], [x, y + 0.26, 0.6], 0.018);
    kit.shape(CONE, 'iron', IRON, [x, y - 0.02, 1.12], [0.24, 0.3, 0.24], [-0.35, 0, 0]);
    kit.ball('glow', lit(0xffe0b0, 2), [x, y, 1.1], [0.11, 0.07, 0.11]);
    kit.light({ colour: 0xffd3a0, intensity: 0.62, reach: 9, size: 1, hooded: true }, [x, y - 0.1, 1.5]);
  }
}

export function warehouse(kit: StreetKit, side: -1 | 1, board: UvRect, rng: Rng) {
  const { storeys, wall, gable: pointed } = LOFTS[side < 0 ? 'left' : 'right'];
  const { x, z, width } = WAREHOUSE;
  const total = storeys.reduce((sum, { height }) => sum + height, 0);
  const front: CarvedFront = {
    width: REST,
    storeys,
    wall: tinted(wall, 0.84),
    wallTop: wall,
    trim: STONE,
    frame: FRAME,
    reveal: 0.24,
    home: 0.42,
    drapes: 0.5,
    cornice: 'none',
    near: false,
  };
  kit.at(side * x, 0, z, 0, () => {
    kit.at((side * BAY) / 2, 0, 0, 0, () => {
      carvedFront(kit, front, rng);
      archBands(kit, storeys, REST);
      tieRods(kit, [-REST / 4, 0, REST / 4], pointed ? [11] : []);
      pictureLamps(kit, MURAL.foot + MURAL.height + 0.3);
    });
    const heights = pointed ? [3.9, 3.7, 3.5, 3.4] : [3.9, 3.7, 4.1];
    kit.at((-side * REST) / 2, 0, 0, 0, () => loadingBay(kit, wall, heights, DOORS[side < 0 ? 0 : 1], rng));
    for (const at of [-width / 2 + 0.2, (-side * REST) / 2 + (side * BAY) / 2, width / 2 - 0.2])
      kit.box('wall', tinted(wall, 0.95), [at, 0, 0.05], [0.42, total, 0.14]);
    beam(kit, 'trim', tinted(STONE, 0.8), [-width / 2, 0, width / 2, 0.5], 0, 0.1);
    corbels(kit, width, total - 0.3, wall);
    kit.at(0, total + 0.26, 0, 0, () => {
      if (pointed) {
        gable(kit, wall, rng);
        return;
      }
      kit.box('wall', wall, [0, 0, -0.1], [width, 1, 0.34]);
      kit.shape(bevelled(width + 0.16, 0.16, 0.56, 0.03), 'trim', STONE, [0, 1.06, -0.06], WHOLE);
    });
    const letters = pointed ? total + 1.02 : total + 0.36;
    kit.pane(board, pointed ? 0 : (side * BAY) / 2, letters, pointed ? 0.02 : 0.085, 6.2, 0.68, 0xc9c2b2);
    const run = 11;
    kit.sheet(
      'wall',
      tinted(wall, 0.72),
      [(-side * width) / 2, 0, side > 0 ? -run : 0],
      [0, 0, side * run],
      [0, total + 0.6, 0],
      wall,
      wallUv(0, 0, run, total + 0.6)
    );
    downpipe(kit, (side * width) / 2 - side * 0.55, total - 0.4, IRON);
  });
}

const ROW = [
  { wall: 0x84614c, floors: 4, factory: true },
  { wall: 0x9a7a5c, floors: 3, factory: false },
  { wall: 0x7a5a4a, floors: 5, factory: true },
  { wall: 0x8d6a55, floors: 3, factory: false },
  { wall: 0x8a5f4b, floors: 4, factory: true },
  { wall: 0x927458, floors: 4, factory: false },
] as const;
const WIDE = 9.05;

export function workshops(kit: StreetKit, side: -1 | 1, rng: Rng) {
  const order = side < 0 ? [1, 2, 0, 3, 5, 4] : [0, 1, 2, 3, 4, 5];
  kit.at(side * 23.93, 0, -33.77, (side * Math.PI) / 4, () => {
    for (const [i, which] of order.entries()) {
      const { wall, floors, factory } = ROW[which];
      const columns = factory ? 5 : 4;
      const opening: Opening = {
        width: factory ? 1.3 : 1.1,
        height: 1.95,
        sill: 0.75,
        arched: factory,
        panes: factory ? [4, 4] : [2, 4],
      };
      const height = 3.4 * floors + 0.3;
      kit.at(side * i * WIDE, 0, 0, 0, () => {
        carvedFront(
          kit,
          {
            width: WIDE,
            storeys: Array.from({ length: floors }, (_, floor) => ({
              height: floor ? 3.4 : 3.7,
              columns,
              course: floor === 1,
              blind: floor ? undefined : [2],
              opening,
            })),
            wall: tinted(wall, 0.85),
            wallTop: wall,
            trim: STONE,
            frame: factory ? FRAME : 0xd8d0be,
            home: 0.36,
            cornice: 'plain',
            near: false,
          },
          rng
        );
        const door = (2.5 / columns - 0.5) * WIDE;
        loadingDoor(kit, { x: door, y: 0.12, w: 1.3, h: 2.28 }, DOORS[i % 3]);
        beam(kit, 'trim', STONE, [door - 0.9, 2.54, door + 0.9, 2.8], 0, 0.12);
        kit.box('wall', wall, [0, height, -0.2], [WIDE, 0.7, 0.4]);
        for (const end of [-1, 1])
          kit.sheet(
            'wall',
            tinted(wall, 0.9),
            [(end * WIDE) / 2, 0, end > 0 ? 0 : -9],
            [0, 0, -end * 9],
            [0, height + 0.7, 0],
            wall,
            wallUv(0, 0, 9, height + 0.7)
          );
      });
    }
  });
}
