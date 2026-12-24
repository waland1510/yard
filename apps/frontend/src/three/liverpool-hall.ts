import * as THREE from 'three';
import { ring } from './arch-work';
import { DISC } from './front-shapes';
import { GABLE } from './liverpool-front';
import { liverpoolTracks } from './liverpool-trains';
import { INDOORS, type SetKit } from './set-kit';
import { slattedBench } from './street-furniture';
import { lit, type Shade, type StreetKit, tinted } from './street-kit';
import { shedRoof } from './train-shed';

export const DECK = { y: 0.92, front: -23.4, back: -47.9 };
const HALL = -28;
const PAVILION = -26.6;
const HALF = 9.92;
const AISLE = 17.4;
const IRON = 0x1c433e;
const HAZE = new THREE.Color(0.05, 0.036, 0.036);

const seen = (r: number, g: number, b: number, far: number) =>
  new THREE.Color(r * 0.62, g * 0.6, b * 0.56).lerp(HAZE, Math.min(1, far * 0.7));

function deckEdge(kit: StreetKit, side: number) {
  const [from, to] = [DECK.front, PAVILION];
  kit.box('trim', 0x9c9080, [side * HALF, DECK.y - 0.1, (from + to) / 2], [0.12, 0.1, from - to]);
  if (!kit.fine) return;
  const x = side * (HALF - 0.12);
  for (const y of [DECK.y + 0.145, DECK.y + 1]) kit.rod('iron', IRON, [x, y, from - 0.12], [x, y, to], 0.028);
  const bars = 20;
  for (let i = 0; i <= bars; i++) {
    const z = from - 0.12 + (i / bars) * (to - from + 0.12);
    const post = i % bars === 0;
    kit.rod('iron', IRON, [x, DECK.y, z], [x, DECK.y + (post ? 1.16 : 1), z], post ? 0.034 : 0.012);
    if (post) kit.ball('iron', 0xb0873f, [x, DECK.y + 1.2, z], [0.055, 0.06, 0.055]);
  }
}

function steps(kit: StreetKit) {
  const stone = 0x9c9080;
  for (let i = 0; i < 6; i++) {
    const front = -21.3 - i * 0.36;
    // Narrower at the foot, to leave a way between the steps and the bus stop.
    const wide = (HALF - 1.92 + i * 0.36) * 2;
    const depth = front - DECK.front + 0.5;
    kit.box('trim', tinted(stone, 0.86 + i * 0.03), [0, 0.02 + i * 0.15, front - depth / 2], [wide, 0.15, depth]);
    if (kit.fine) kit.box('trim', 0xb59a3c, [0, 0.171 + i * 0.15, front - 0.05], [wide, 0.004, 0.05]);
  }
  const deep = DECK.front - DECK.back;
  kit.box('trim', 0x75695c, [0, 0, DECK.front - deep / 2], [HALF * 2, DECK.y - 0.01, deep]);
  for (const side of [-1, 1]) deckEdge(kit, side);
  kit.floor('trim', 0x8f8577, -HALF, HALL, HALF, DECK.front, DECK.y);
  kit.sheet(
    INDOORS,
    seen(0.36, 0.25, 0.16, 0),
    [-AISLE, DECK.y, HALL],
    [AISLE * 2, 0, 0],
    [0, 0, DECK.back - HALL],
    HAZE
  );
}

const FASCIAS = [
  [0.03, 0.09, 0.07],
  [0.2, 0.03, 0.03],
  [0.04, 0.05, 0.13],
  [0.24, 0.17, 0.08],
] as const;

function kiosk(kit: StreetKit, x: number, z: number, n: number) {
  const [w, foot, head] = [2.9, DECK.y + 0.42, 3.55];
  const strength = [0.95, 0.6, 1.1, 0.45, 0.8][n % 5];
  const [low, high] = [
    seen(0.95 * strength, 0.5 * strength, 0.19 * strength, 0),
    seen(1.5 * strength, 0.93 * strength, 0.45 * strength, 0),
  ];
  kit.sheet(INDOORS, low, [x - w / 2, foot, z], [w, 0, 0], [0, head - foot, 0], high);
  const dark = seen(0.045, 0.032, 0.026, 0);
  for (let i = 0; i < 4; i++) {
    const shelf = foot + 0.5 + i * 0.42;
    kit.sheet(INDOORS, dark, [x - w / 2 + 0.2, shelf, z + 0.02], [w * 0.36, 0, 0], [0, 0.05, 0]);
  }
  const people = 1 + Math.floor(kit.extra() * 3);
  for (let i = 0; i < people; i++) {
    const at = x + (kit.extra() - 0.35) * w * 0.55;
    const tall = 1.55 + kit.extra() * 0.25;
    kit.sheet(INDOORS, dark, [at - 0.2, DECK.y, z + 0.04], [0.4, 0, 0], [0, tall - 0.16, 0]);
    kit.shape(DISC, INDOORS, dark, [at, DECK.y + tall, z + 0.04], [0.13, 0.15, 1]);
  }
  const [r, g, b] = FASCIAS[n % FASCIAS.length];
  kit.sheet(
    INDOORS,
    seen(r, g, b, 0),
    [x - w / 2 - 0.12, head, z + 0.06],
    [w + 0.24, 0, 0],
    [0, 0.52, 0],
    seen(r * 1.8, g * 1.8, b * 1.8, 0)
  );
  kit.sheet(INDOORS, seen(1.3, 0.92, 0.5, 0), [x - w * 0.27, head + 0.2, z + 0.07], [w * 0.54, 0, 0], [0, 0.11, 0]);
  for (const edge of [-1, 1]) {
    kit.sheet(INDOORS, dark, [x + edge * (w / 2 + 0.06) - 0.09, DECK.y, z + 0.08], [0.18, 0, 0], [0, head - DECK.y, 0]);
  }
}

function farEnd(kit: StreetKit) {
  const z = DECK.back + 0.3;
  const { radius, spring } = GABLE;
  const [low, high] = [seen(0.26, 0.13, 0.08, 0.2), seen(0.1, 0.06, 0.05, 0.3)];
  kit.sheet(INDOORS, low, [-AISLE, DECK.y, z], [AISLE * 2, 0, 0], [0, spring - DECK.y, 0], high);
  const sky = seen(0.12, 0.1, 0.17, 0.1);
  ring(kit, INDOORS, sky, [0, spring, z - 0.1], [0, radius], { steps: 24, under: seen(0.4, 0.23, 0.2, 0.1) });
  const iron = seen(0.035, 0.045, 0.045, 0);
  for (const r of [3.4, 6.6, radius - 0.3])
    ring(kit, INDOORS, iron, [0, spring, z + 0.05], [r - 0.13, r + 0.13], { steps: 24 });
  for (let i = 0; i <= 12; i++) {
    const a = (Math.PI * i) / 12;
    kit.rod(
      INDOORS,
      iron,
      [0, spring, z + 0.05],
      [Math.cos(a) * radius, spring + Math.sin(a) * radius, z + 0.05],
      0.07
    );
  }
  kit.sheet(INDOORS, seen(0.22, 0.17, 0.12, 0), [-AISLE, spring - 0.3, z + 0.1], [AISLE * 2, 0, 0], [0, 0.5, 0]);
  for (let i = -4; i <= 4; i++) {
    const [x, r, sill, head] = [i * 3.5, 0.95, 5.75, 7.35];
    const [dusk, dim] = [seen(0.36, 0.21, 0.19, 0.1), seen(0.15, 0.12, 0.2, 0.1)];
    kit.sheet(INDOORS, dusk, [x - r, sill, z + 0.03], [r * 2, 0, 0], [0, head - sill, 0], dim);
    ring(kit, INDOORS, dim, [x, head, z + 0.03], [0, r], { steps: 10 });
    ring(kit, INDOORS, seen(0.36, 0.24, 0.15, 0), [x, head, z + 0.05], [r, r + 0.2], { steps: 10 });
    for (const dx of [-0.32, 0.32])
      kit.sheet(INDOORS, iron, [x + dx - 0.03, sill, z + 0.06], [0.06, 0, 0], [0, head + 0.88 - sill, 0]);
    for (const y of [6.3, 6.85, 7.4]) kit.sheet(INDOORS, iron, [x - r, y, z + 0.06], [r * 2, 0, 0], [0, 0.05, 0]);
    kit.ball(INDOORS, lit(0xffd49a, 3.4), [x + 1.75, 6.2, z + 0.3], [0.15, 0.18, 0.15]);
    kiosk(kit, x, z + 0.12, i + 4);
  }
  const walk = z + 1.6;
  kit.sheet(
    INDOORS,
    seen(0.1, 0.1, 0.09, 0),
    [-AISLE, 4.42, walk],
    [AISLE * 2, 0, 0],
    [0, 0.34, 0],
    seen(0.16, 0.14, 0.11, 0)
  );
  kit.sheet(INDOORS, seen(0.5, 0.34, 0.18, 0), [-AISLE, 5.72, walk], [AISLE * 2, 0, 0], [0, 0.06, 0]);
  const rails = kit.fine ? 116 : 40;
  for (let i = 0; i <= rails; i++) {
    kit.sheet(INDOORS, iron, [(i / rails - 0.5) * AISLE * 2, 4.76, walk], [0.04, 0, 0], [0, 0.96, 0]);
  }
  for (let i = 0; i < 9; i++) {
    const [x, coat] = [(kit.extra() - 0.5) * 24, 0.03 + kit.extra() * 0.08];
    kit.sheet(INDOORS, seen(coat * 1.6, coat, coat, 0), [x - 0.2, 4.76, walk - 0.2], [0.4, 0, 0], [0, 1.42, 0]);
    kit.shape(DISC, INDOORS, seen(0.24, 0.13, 0.08, 0), [x, 6.32, walk - 0.2], [0.12, 0.14, 1]);
  }
}

function aisles(kit: StreetKit) {
  const iron: Shade = seen(0.035, 0.055, 0.05, 0.1);
  for (const side of [-1, 1]) {
    const run = 28.3 + DECK.back;
    const from = side < 0 ? -28.3 : DECK.back;
    const wall = (x: number, y: number, h: number, low: Shade, high: Shade) =>
      kit.sheet(INDOORS, low, [side * x, y, from], [0, 0, side < 0 ? run : -run], [0, h, 0], high);
    wall(AISLE, DECK.y, 7.9, seen(0.26, 0.13, 0.08, 0.2), seen(0.1, 0.06, 0.05, 0.3));
    wall(9.62, 8.2, 1.2, seen(0.1, 0.09, 0.07, 0.1), seen(0.05, 0.05, 0.045, 0.1));
    kit.sheet(
      INDOORS,
      HAZE,
      [side < 0 ? -AISLE : 9.6, 8.8, DECK.back],
      [AISLE - 9.6, 0, 0],
      [0, 0, -run],
      seen(0.12, 0.09, 0.08, 0.3)
    );
    // The trains cross this row between the second column and the last.
    for (const z of [-29.4, -33.4, -45.9]) {
      const x = side * 9.6;
      kit.rod(INDOORS, iron, [x, DECK.y, z], [x, 8.3, z], 0.15);
      kit.rod(INDOORS, seen(0.5, 0.38, 0.2, 0.2), [x, 7.1, z], [x, 7.25, z], 0.24);
      for (const end of [-1, 1]) kit.rod(INDOORS, iron, [x, 7, z], [x, 8.35, z + end * 1.35], 0.045);
      kit.ball(INDOORS, lit(0xffd49a, 4.2), [side * 13.2, 7.7, z], [0.5, 0.06, 0.12]);
    }
  }
}

function platform(kit: StreetKit) {
  const [half, near, top] = [2.62, -33.1, DECK.y + 0.4];
  const run = DECK.back - near;
  kit.sheet(INDOORS, seen(0.5, 0.42, 0.34, 0), [-half, DECK.y, near], [half * 2, 0, 0], [0, 0.4, 0]);
  kit.sheet(INDOORS, seen(0.44, 0.33, 0.22, 0), [-half, top, near], [half * 2, 0, 0], [0, 0, run], HAZE);
  for (const side of [-1, 1]) {
    kit.sheet(
      INDOORS,
      seen(0.8, 0.72, 0.6, 0),
      [side * (half - 0.09) - 0.09, top + 0.01, near],
      [0.18, 0, 0],
      [0, 0, run],
      HAZE
    );
    kit.sheet(
      INDOORS,
      seen(1, 0.66, 0.1, 0),
      [side * (half - 0.36) - 0.06, top + 0.012, near],
      [0.12, 0, 0],
      [0, 0, run],
      HAZE
    );
  }
  const iron = seen(0.035, 0.055, 0.05, 0);
  for (const z of [-34.6, -38.6, -42.6]) {
    kit.rod(INDOORS, iron, [0, top, z], [0, 7.6, z], 0.1);
    for (const side of [-1, 1]) {
      kit.rod(INDOORS, iron, [0, 5.2, z], [side * 0.8, 5.6, z], 0.04);
      kit.ball(INDOORS, lit(0xffd49a, 4), [side * 0.8, 5.4, z], [0.17, 0.2, 0.17]);
    }
    if (kit.fine) kit.at(1.1, top, z + 1.6, 0, () => slattedBench(kit, 0, 0, 0x6d4a30));
  }
}

export function liverpoolHall({ kit }: SetKit) {
  const { radius, spring } = GABLE;
  shedRoof(kit, { x: 0, spring, radius: radius - 0.24, length: 20, from: -28.1, dim: 0.42 });
  steps(kit);
  aisles(kit);
  farEnd(kit);
  platform(kit);
  liverpoolTracks(kit);
}
