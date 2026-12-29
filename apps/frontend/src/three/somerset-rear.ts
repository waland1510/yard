import { ARCHIVOLT, type Hole, ledge, pierced, reveal, SPANDREL, wallSkin } from './front-shapes';
import { course } from './masonry';
import { ASHLAR, BAY, casement, LEDGE, ledgeBand, SNOW, STONE, surround, TRIM } from './somerset-range';
import { type StreetKit, shade } from './street-kit';

type Rng = () => number;

interface Rear {
  bays: number;
  width: number;
  head: number;
  gate?: number;
  close?: 1 | -1;
}

const ROWS = [
  { y: 1.45, w: 1.3, h: 2.5 },
  { y: 6.65, w: 1.44, h: 2.7 },
  { y: 11.15, w: 1.3, h: 1.45 },
];
const GATE = { y: 0.12, w: 2.7, h: 4.1, arched: true };
const DOOR = 0x23392f;
const PIPE = 0x1b1f24;
const CORNICE = 1.15;
const EAVES = CORNICE * 0.55;

function carriageGate(kit: StreetKit, x: number) {
  const { y, w, h } = GATE;
  const spring = y + h - w / 2;
  const back = kit.fine ? -0.42 : 0.02;
  if (kit.fine) {
    kit.shape(SPANDREL, 'wall', ASHLAR, [x, spring, 0], [w, w, 1]);
    reveal(kit, { x, ...GATE }, 0.42, STONE, STONE, 'wall');
  }
  kit.sheet('trim', shade(DOOR).clone().multiplyScalar(0.6), [x - w / 2, y, back], [w, 0, 0], [0, h, 0]);
  kit.shape(ARCHIVOLT, 'trim', STONE, [x, spring, 0], [w * 1.12, w * 1.12, 0.1]);
  for (const side of [-1, 1]) {
    const leaf = x + (side * w) / 4;
    kit.relief('trim', DOOR, [leaf, y, back + 0.04], [w / 2 - 0.03, spring - y, 0.08]);
    for (const [low, high] of [
      [0.24, 1.1],
      [1.5, 0.92],
    ])
      kit.relief('trim', 0x2c4639, [leaf, y + low, back + 0.1], [w / 2 - 0.34, high, 0.05]);
    if (kit.fine) kit.box('solid', PIPE, [x + side * 0.1, y + 1.24, back + 0.12], [0.05, 0.22, 0.07]);
  }
  kit.relief('trim', STONE, [x, spring - 0.06, back + 0.07], [w, 0.14, 0.14]);
}

function crown(kit: StreetKit, width: number, head: number) {
  const ends = [-width / 2 - EAVES, width / 2 + EAVES] as const;
  course(kit, TRIM, [ends[0], ends[1]], head, CORNICE * 0.3, CORNICE * 0.16);
  kit.sheet('trim', STONE, [-width / 2, head, 0.02], [width, 0, 0], [0, CORNICE, 0]);
  course(kit, TRIM, ends, head + CORNICE * 0.72, CORNICE * 0.28, EAVES);
  kit.box('trim', SNOW, [0, head + CORNICE * 0.93, EAVES / 2], [width + EAVES * 2, CORNICE * 0.1, EAVES]);
  const top = head + CORNICE;
  kit.box('trim', STONE, [0, top, 0.1], [width + 0.42, 0.84, 0.32]);
  kit.box('trim', TRIM, [0, top + 0.84, 0.1], [width + 0.52, 0.16, 0.42]);
  kit.box('trim', SNOW, [0, top + 1, 0.1], [width + 0.5, 0.06, 0.39]);
}

function rainwater(kit: StreetKit, x: number, head: number) {
  kit.post('solid', PIPE, [x, 0.1, 0.16], 0.055, head - 0.75);
  if (!kit.fine) return;
  kit.box('solid', PIPE, [x, head - 0.7, 0.18], [0.34, 0.34, 0.26]);
  for (let y = 1.3; y < head - 1.5; y += 2.3) kit.box('solid', PIPE, [x, y, 0.1], [0.2, 0.08, 0.2]);
}

export function rear(kit: StreetKit, { bays, width, head, gate, close }: Rear, rng: Rng): void {
  const middles = Array.from({ length: bays }, (_, i) => (i - (bays - 1) / 2) * BAY);
  const rows = ROWS.filter(({ y }) => y < head);
  const windows = middles.flatMap((x, i) => rows.slice(i === gate ? 1 : 0).map((row): Hole => ({ x, ...row })));
  const arches = gate === undefined ? [] : [{ x: middles[gate], ...GATE }];
  const level = LEDGE - 0.6;
  for (const [y, high] of [
    [0, level],
    [level, head - level],
  ]) {
    const holes = [...windows, ...arches]
      .filter((hole) => hole.y >= y && hole.y < y + high)
      .map((hole) => ({ ...hole, y: hole.y - y }));
    kit.at(0, y, 0, 0, () => pierced(width, high, kit.fine ? holes : [], wallSkin(kit, 0x8f8579, ASHLAR, level)));
  }
  for (const hole of windows) {
    const near = close !== undefined && hole.x * close > (bays / 2 - 3) * BAY;
    casement(kit, hole, hole.h > 2 ? 4 : 2, near, rng);
    if (kit.fine || near) surround(kit, hole, 0.17);
    else ledge(kit, TRIM, [hole.x, hole.y - 0.16, 0], [hole.w + 0.4, 0.16, 0.18]);
  }
  for (const { x } of arches) carriageGate(kit, x);
  if (gate === undefined) kit.relief('trim', STONE, [0, 0, 0.05], [width + 0.2, 0.62, 0.1]);
  ledgeBand(kit, width, 0.34);
  crown(kit, width, head);
  for (const side of [-1, 1]) rainwater(kit, side * (bays / 2 - 1) * BAY, head);
}
