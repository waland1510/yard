import type * as THREE from 'three';
import { raiseFronts } from './carved-front';
import { peg, WHOLE } from './court-kit';
import { bricksOver, type Hole, pierced, reveal, spandrels, wallSkin } from './front-shapes';
import { course } from './masonry';
import { makeRng } from './rng';
import { bevelled } from './street-furniture';
import { lit, StreetKit, tinted } from './street-kit';

const BRICK = 0x8a5c4a;
const INFILL = 0x74493b;
const STONE = 0x9c8f86;
const PLINTH = 0x443d49;
const STEEL = 0x2f3b40;
const IRON = 0x24262a;
const BRASS = 0x8a6a38;

export const FLANK = { out: 12.32, front: -22.5, long: 7.55, high: 9.6 } as const;
export const CASE = { along: 1.38, foot: 1.0 } as const;

const PILASTERS = [0.21, 2.55, 5, 7.34];
const BAYS = [1.38, 3.78, 6.17];
const DOOR = { along: 3.78, w: 1.5, h: 2.2, back: 0.16 } as const;

function exitDoor(kit: StreetKit, x: number) {
  const { w, h, back } = DOOR;
  const leaf = w / 2;
  for (const side of [-1, 1]) {
    kit.relief('trim', IRON, [x + side * (leaf - 0.03), 0, 0.03 - back], [0.06, h, 0.06]);
    const at = x + (side * leaf) / 2;
    kit.relief('solid', STEEL, [at, 0.02, 0.025 - back], [leaf - 0.07, h - 0.07, 0.05]);
    for (const [y, high] of [
      [0.32, 0.72],
      [1.22, 0.78],
    ])
      kit.shape(
        bevelled(leaf - 0.24, high, 0.03, 0.01),
        'solid',
        tinted(STEEL, 1.25),
        [at, y + high / 2, 0.055 - back],
        WHOLE
      );
    kit.box('iron', 0x8f9396, [at, 0.05, 0.056 - back], [leaf - 0.12, 0.2, 0.012]);
    const grip = x + side * 0.09;
    for (const y of [0.98, 1.24]) kit.box('iron', 0x8f9396, [grip, y, 0.085 - back], [0.025, 0.03, 0.07]);
    peg(kit, 'iron', 0x9da2a6, [grip, 0.93, 0.125 - back], [grip, 1.32, 0.125 - back], 0.013);
    for (const y of [0.3, 1.1, 1.9])
      kit.box('iron', IRON, [x + side * (leaf - 0.075), y, 0.055 - back], [0.03, 0.12, 0.03]);
  }
  kit.relief('trim', IRON, [x, h - 0.06, 0.03 - back], [w, 0.06, 0.06]);
  kit.relief('solid', tinted(STEEL, 0.6), [x, 0.02, 0.02 - back], [0.12, h - 0.07, 0.044]);
  kit.box('trim', STONE, [x, 0, 0.24], [w + 0.5, 0.11, 0.48]);
  for (const side of [-1, 1]) {
    const px = x + side * (leaf + 0.12);
    kit.slab('iron', IRON, [px, h + 0.16, 0.3], [0.04, 0.04, 0.72], [-0.6, 0, 0]);
    kit.box('iron', IRON, [px, h - 0.12, 0.02], [0.06, 0.56, 0.04]);
  }
  kit.slab('iron', 0x565c60, [x, h + 0.42, 0.34], [w + 0.5, 0.035, 0.74], [0.16, 0, 0]);
  kit.box('iron', IRON, [x, h + 0.32, 0.7], [w + 0.52, 0.07, 0.03]);
  kit.shape(bevelled(0.34, 0.14, 0.12, 0.03), 'iron', IRON, [x, h + 0.2, 0.06], WHOLE);
  kit.box('glow', lit(0xffc27e, 1.6), [x, h + 0.15, 0.115], [0.26, 0.085, 0.02]);
}

function louvres(kit: StreetKit, x: number, y: number, [w, h]: readonly [number, number]) {
  kit.sheet('iron', 0x101114, [x - w / 2, y, 0.012], [w, 0, 0], [0, h, 0]);
  for (const side of [-1, 1]) {
    kit.relief('iron', 0x4a5054, [x + side * (w / 2 + 0.03), y - 0.06, 0.05], [0.06, h + 0.12, 0.1]);
    kit.relief('iron', 0x4a5054, [x, side < 0 ? y - 0.06 : y + h, 0.05], [w, 0.06, 0.1]);
  }
  const slats = Math.round(h / 0.09);
  for (let i = 0; i < slats; i++)
    kit.slab('iron', 0x5a6064, [x, y + ((i + 0.5) * h) / slats, 0.05], [w, 0.012, 0.1], [0.7, 0, 0]);
}

function rainPipe(kit: StreetKit, x: number) {
  const { high } = FLANK;
  peg(kit, 'iron', IRON, [x, 0.14, 0.13], [x, high - 0.75, 0.13], 0.055);
  peg(kit, 'iron', IRON, [x, 0.16, 0.13], [x, 0.03, 0.26], 0.055);
  kit.shape(bevelled(0.34, 0.3, 0.24, 0.03), 'iron', IRON, [x, high - 0.62, 0.13], WHOLE);
  for (let y = 1; y < high - 1; y += 1.9) kit.box('iron', 0x33363b, [x, y, 0.09], [0.2, 0.05, 0.16]);
}

function billCase(kit: StreetKit, x: number) {
  const [w, h] = [0.86, 1.29];
  const { foot } = CASE;
  for (const side of [-1, 1]) {
    kit.relief('trim', BRASS, [x + side * (w / 2 + 0.035), foot - 0.07, 0.05], [0.07, h + 0.14, 0.1]);
    kit.relief('trim', BRASS, [x, side < 0 ? foot - 0.07 : foot + h, 0.05], [w, 0.07, 0.1]);
  }
  kit.relief('trim', STONE, [x, foot - 0.17, 0.08], [w + 0.26, 0.09, 0.16]);
}

function flank(kit: StreetKit, side: 1 | -1) {
  const { long, high } = FLANK;
  const x = (along: number) => side * (along - long / 2);
  const windows = BAYS.map((bay): Hole => ({ x: x(bay), y: 5.35, w: 1.1, h: 2.05, rise: 0.2 }));
  const door: Hole = { x: x(DOOR.along), y: 0, w: DOOR.w, h: DOOR.h };
  const wall = tinted(BRICK, 1);
  pierced(long, high, [...windows.map((hole) => ({ ...hole, w: DOOR.w })), door], wallSkin(kit, BRICK, wall, high));
  for (const hole of windows) {
    const beside = (DOOR.w - hole.w) / 2;
    for (const end of [-1, 1]) {
      const from = hole.x + end * (hole.w / 2 + beside / 2) - beside / 2;
      kit.at(0, 0, 0, 0, () => wallSkin(kit, BRICK, wall, high)(from, hole.y, from + beside, hole.y + hole.h));
    }
    spandrels(kit, hole, BRICK);
    reveal(kit, hole, 0.1, INFILL, STONE, 'wall');
    kit.at(0, 0, -0.1, 0, () =>
      wallSkin(kit, INFILL)(hole.x - hole.w / 2, hole.y, hole.x + hole.w / 2, hole.y + hole.h)
    );
    kit.shape(bricksOver(hole, 0.24), 'wall', 0x9a6a54, [hole.x, hole.y + hole.h - 0.2, 0.004], WHOLE);
    kit.relief('trim', STONE, [hole.x, hole.y - 0.1, 0.06], [hole.w + 0.24, 0.1, 0.12]);
  }
  reveal(kit, door, DOOR.back, STONE, STONE);
  exitDoor(kit, door.x);
  for (const along of PILASTERS) {
    kit.relief('wall', BRICK, [x(along), 0.5, 0.06], [0.42, high - 1.2, 0.12]);
    kit.relief('trim', STONE, [x(along), high - 0.7, 0.08], [0.5, 0.14, 0.16]);
  }
  const ends = [-long / 2, long / 2] as const;
  for (const [from, to] of [
    [ends[0], door.x - door.w / 2],
    [door.x + door.w / 2, ends[1]],
  ] as const) {
    course(kit, PLINTH, [from, to], 0, 0.56, 0.16);
  }
  course(kit, STONE, ends, 4.4, 0.24, 0.17);
  course(kit, STONE, ends, high - 0.3, 0.34, 0.24);
  billCase(kit, x(CASE.along));
  louvres(kit, x(6.17), 1.5, [1.05, 0.8]);
  rainPipe(kit, x(5.42));
  kit.shape(bevelled(0.42, 0.6, 0.18, 0.02), 'iron', 0x59626a, [x(6.9), 1.35, 0.09], WHOLE);
  peg(kit, 'iron', 0x59626a, [x(6.9), 1.65, 0.05], [x(6.9), 4.38, 0.05], 0.022);
}

function plainFlank(kit: StreetKit, side: 1 | -1) {
  const { long, high } = FLANK;
  const x = (along: number) => side * (along - long / 2);
  const ends = [-long / 2, long / 2] as const;
  wallSkin(kit, BRICK)(ends[0], 0, ends[1], high);
  for (const along of PILASTERS) kit.relief('wall', BRICK, [x(along), 0.5, 0.06], [0.42, high - 1.2, 0.12]);
  for (const bay of BAYS) {
    kit.at(x(bay), 5.35, 0.02, 0, () => wallSkin(kit, tinted(INFILL, 0.6))(-0.55, 0, 0.55, 2.05));
    kit.relief('trim', STONE, [x(bay), 5.25, 0.06], [1.34, 0.1, 0.12]);
  }
  course(kit, PLINTH, ends, 0, 0.56, 0.16);
  course(kit, STONE, ends, 4.4, 0.24, 0.17);
  course(kit, STONE, ends, high - 0.3, 0.34, 0.24);
  const [door, leaf] = [x(DOOR.along), DOOR.w / 2];
  kit.relief('trim', STONE, [door, 0, 0.1], [DOOR.w + 0.3, DOOR.h + 0.15, 0.2]);
  for (const half of [-1, 1]) {
    kit.relief('trim', STEEL, [door + (half * leaf) / 2, 0.03, 0.215], [leaf - 0.04, DOOR.h - 0.03, 0.03]);
    kit.relief('trim', 0x9da2a6, [door + half * 0.1, 0.93, 0.26], [0.03, 0.39, 0.06]);
  }
}

const RECIPE = { kind: 'brick', seed: 1937, mortar: '#8d8378', wear: 0.9 } as const;
export const FLANK_FINISH = { recipe: RECIPE, shine: 1 } as const;

function onEitherSide(kit: StreetKit, draw: (kit: StreetKit, side: 1 | -1) => void) {
  for (const side of [-1, 1] as const)
    kit.at(side * FLANK.out, 0, FLANK.front - FLANK.long / 2, (side * Math.PI) / 2, () => draw(kit, side));
}

export const premiereFlanks = (kit: StreetKit) => onEitherSide(kit, flank);

export function plainFlanks(group: THREE.Group) {
  const kit = new StreetKit(false, makeRng(1937));
  onEitherSide(kit, plainFlank);
  raiseFronts(kit, FLANK_FINISH, group);
}
