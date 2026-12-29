import { ring } from './arch-work';
import type { BakerArt } from './baker-art';
import { bookingHall } from './baker-booking-hall';
import { type Hole, ledge, reveal, TRIANGLE, tiled } from './front-shapes';
import { gasLantern } from './market-lanterns';
import { raisedWord } from './raised-word';
import { chimneyStack, houseFront } from './set-fronts';
import type { SetKit } from './set-kit';
import { lit, type StreetKit, tinted, wallUv } from './street-kit';

const BRICK = 0x7a463a;
const STONE = 0x968a7a;
const SLATE = 0x2a3038;
const COPPER = 0x47665c;
const CREAM = 0x9d9078;

const FRONT = -22.4;
const TOWER = { x: 9.75, wide: 4.1, base: 4.2, floors: 3, storey: 3.3 };
const EAVES = TOWER.base + TOWER.floors * TOWER.storey;
const ARCH: Hole = { x: 0.72, y: 0.14, w: 2.3, h: 3.05, arched: true };

function timetable(kit: StreetKit, art: BakerArt, side: -1 | 1) {
  const [x, w, h, y] = [side * -1.27, 0.98, 0.71, 1.26];
  kit.box('trim', 0x241012, [x, 0, 0.05], [1.5, 0.4, 0.1]);
  ledge(kit, STONE, [x, 0.4, 0], [1.52, 0.07, 0.15]);
  kit.pane(art.departures ?? art.chart, x, y, 0.045, w, h);
  for (const end of [-1, 1]) {
    kit.box('trim', 0x3a2418, [x + end * (w / 2 + 0.035), y - 0.07, 0.06], [0.07, h + 0.14, 0.09]);
    kit.box('trim', 0x3a2418, [x, end < 0 ? y - 0.07 : y + h, 0.06], [w, 0.07, 0.09]);
  }
  ledge(kit, 0x3a2418, [x, y + h + 0.07, 0], [w + 0.24, 0.06, 0.18]);
}

const REVEAL = { out: 0.035, deep: 0.4, lip: 0.02 } as const;

function stationFront(kit: StreetKit, art: BakerArt, side: -1 | 1) {
  const { wide, base } = TOWER;
  const hole = { ...ARCH, x: ARCH.x * side };
  const r = hole.w / 2;
  const spring = hole.y + hole.h - r;
  const clay = 0xffffff;
  const [left, right] = [hole.x - r, hole.x + r];
  const tiles = (x0: number, y0: number, x1: number, y1: number) =>
    tiled(kit, clay, art.faience, 1.2, [x0, y0, 0.02], [x1 - x0, 0, 0], [0, y1 - y0, 0], [x0 + 9, y0], clay, 'pane');
  if (kit.fine) {
    tiles(-wide / 2, 0, left, base);
    tiles(right, 0, wide / 2, base);
    tiles(left, spring + r, right, base);
    const steps = 14;
    for (let i = 0; i < steps; i++) {
      const [a, b] = [i, i + 1].map((k) => Math.PI * (1 - k / steps));
      const [x0, x1] = [hole.x + Math.cos(a) * r, hole.x + Math.cos(b) * r];
      const low = spring + Math.max(Math.sin(a), Math.sin(b)) * r;
      if (low < spring + r - 0.01) tiles(x0, low, x1, spring + r);
    }
    kit.at(0, 0, REVEAL.out, 0, () => reveal(kit, hole, REVEAL.out + REVEAL.deep, 0x4a1418, STONE));
    kit.box('trim', STONE, [hole.x, 0, 0.12], [hole.w + 0.3, hole.y, 0.5]);
    kit.at(hole.x, 0, 0, 0, () => bookingHall(kit, art, side, { w: hole.w, spring }));
    timetable(kit, art, side);
  } else {
    kit.pane(art.faience, 0, 0, 0.02, wide, base);
    kit.sheet(
      'glow',
      lit(0xb8743a, 0.5),
      [left, hole.y, 0.03],
      [hole.w, 0, 0],
      [0, spring - hole.y, 0],
      lit(0xffc27e, 0.9)
    );
    ring(kit, 'glow', lit(0xffc27e, 0.9), [hole.x, spring, 0.03], [0, r], { steps: 10 });
  }
  const deep = kit.fine ? { soffit: 0.11, rim: 0.11 } : {};
  ring(kit, 'trim', CREAM, [hole.x, spring, 0.13], [r - REVEAL.lip, r + 0.17], { steps: kit.fine ? 24 : 10, ...deep });
  for (const edge of [-1, 1])
    kit.box('trim', CREAM, [hole.x + edge * (r + 0.085 - REVEAL.lip / 2), 0, 0.08], [0.17 + REVEAL.lip, spring, 0.12]);
  kit.box('trim', CREAM, [hole.x, spring + r - 0.05, 0.12], [0.24, 0.36, 0.14]);
  kit.box('solid', 0x3a1014, [0, 3.52, 0.08], [wide, 0.56, 0.12]);
  raisedWord(
    kit,
    side < 0 ? art.station : art.trains,
    [hole.x - side * 0.1, 3.56, 0.145],
    [side < 0 ? 2.3 : 2.75, 0.48],
    0.05,
    0x2a1410
  );
  ledge(kit, CREAM, [0, 4.08, 0], [wide + 0.12, 0.16, 0.26]);
  for (const edge of [-1, 1]) gasLantern(kit, [hole.x + edge * (r + 0.42), 2.75, 0.34], 0.55, 0.1);
  kit.light({ colour: 0xffb768, intensity: 0.4, reach: 7, size: 1.2 }, [hole.x, 2.6, 0.7]);
}

function gable(kit: StreetKit) {
  const { wide } = TOWER;
  const tall = 2.5;
  kit.shape(TRIANGLE, 'wall', BRICK, [0, EAVES + 0.5, -0.02], [wide, tall, 1], undefined, wallUv(0, 0, wide, tall));
  const slope = Math.hypot(wide / 2, tall);
  const lean = Math.atan2(tall, wide / 2);
  for (const side of [-1, 1]) {
    kit.slab(
      'trim',
      STONE,
      [(side * wide) / 4, EAVES + 0.54 + tall / 2, -0.12],
      [slope + 0.1, 0.15, 0.42],
      [0, 0, -side * lean]
    );
    kit.box('trim', STONE, [side * (wide / 2 - 0.1), EAVES + 0.4, -0.1], [0.44, 0.44, 0.5]);
    if (kit.fine) kit.ball('trim', STONE, [side * (wide / 2 - 0.1), EAVES + 0.98, -0.1], [0.17, 0.2, 0.17]);
  }
  kit.rod('iron', COPPER, [0, EAVES + tall + 0.5, -0.1], [0, EAVES + tall + 1.35, -0.1], 0.035);
  kit.ball('iron', COPPER, [0, EAVES + tall + 1.1, -0.1], [0.1, 0.12, 0.1]);
  ring(kit, 'trim', STONE, [0, EAVES + 1.32, 0.05], [0.36, 0.5], { to: Math.PI * 2, steps: 18, rim: 0.06 });
  ring(kit, 'glow', lit(0xf0a25e, 0.42), [0, EAVES + 1.32, 0.01], [0, 0.37], { to: Math.PI * 2, steps: 14 });
  for (const turn of [0, Math.PI / 2]) {
    const [dx, dy] = [Math.cos(turn) * 0.37, Math.sin(turn) * 0.37];
    kit.rod('trim', 0x2a2725, [-dx, EAVES + 1.32 - dy, 0.03], [dx, EAVES + 1.32 + dy, 0.03], 0.022);
  }
  kit.sheet('solid', SLATE, [-wide / 2, EAVES + 0.4, -0.2], [wide / 2, tall, 0], [0, 0, -6]);
  kit.sheet('solid', SLATE, [0, EAVES + 0.4 + tall, -0.2], [wide / 2, -tall, 0], [0, 0, -6]);
}

function mansard({ kit, rng }: SetKit) {
  const half = TOWER.x - TOWER.wide / 2 + 0.1;
  const [z, rise, back] = [-0.6, 2.5, 1.3];
  kit.box('wall', tinted(BRICK, 0.8), [0, EAVES - 3, z - 0.2], [half * 2, 3, 0.4]);
  ledge(kit, STONE, [0, EAVES - 0.1, z], [half * 2, 0.22, 0.4]);
  kit.sheet('solid', SLATE, [-half, EAVES + 0.1, z], [half * 2, 0, 0], [0, rise, -back], tinted(SLATE, 1.25));
  kit.box('iron', COPPER, [0, EAVES + rise + 0.08, z - back], [half * 2, 0.12, 0.16]);
  for (let i = -2; i <= 2; i++) {
    const x = i * 2.9;
    const lamp = rng() < 0.45;
    const luck = rng();
    kit.at(x, EAVES + 0.3, z - 0.12, 0, () => {
      kit.box('trim', STONE, [0, 0, -0.5], [1.3, 1.72, 1]);
      ledge(kit, STONE, [0, 1.72, -0.5], [1.5, 0.12, 0.66]);
      kit.shape(TRIANGLE, 'trim', STONE, [0, 1.84, 0.04], [1.5, 0.42, 1]);
      if (kit.fine) {
        kit.room(
          {
            kind: 'home',
            room: [2.4, 2.6, 3.4, 0.5],
            panes: [2, 4],
            light: lamp ? 0.7 : 0,
            drapes: 0.5,
            bars: { colour: tinted(0x6d675c, 1), width: 0.03 },
          },
          [0, 0.22, 0.02],
          [0.92, 1.34],
          luck
        );
      } else
        kit.sheet(
          'glow',
          lamp ? lit(0xffb768, 0.7) : lit(0x141722, 0.8),
          [-0.46, 0.22, 0.02],
          [0.92, 0, 0],
          [0, 1.34, 0]
        );
    });
  }
  for (const side of [-1, 1]) chimneyStack(kit, BRICK, [side * 6.2, EAVES + 1.2, z - 1.5], 4);
  if (!kit.fine) return;
  const cresting = 52;
  for (let i = 0; i <= cresting; i++) {
    const x = (i / cresting - 0.5) * half * 2;
    kit.rod('iron', COPPER, [x, EAVES + rise + 0.2, z - back], [x, EAVES + rise + 0.52, z - back], 0.018);
  }
}

export function bakerMansions(set: SetKit, art: BakerArt) {
  const { kit, rng } = set;
  const opening = { width: 1.06, height: 1.95, sill: 0.72, panes: [2, 4], head: 'keystone', kind: 'home' } as const;
  const storeys = Array.from({ length: TOWER.floors }, (_, floor) => ({
    height: TOWER.storey,
    columns: 2,
    opening,
    course: floor > 0,
  }));
  for (const side of [-1, 1] as const) {
    kit.at(side * TOWER.x, 0, FRONT, 0, () => {
      const front = { width: TOWER.wide, storeys, wall: BRICK, trim: STONE, frame: 0x6d675c, home: 0.42 };
      houseFront(kit, front, { depth: 7, base: TOWER.base, roof: SLATE }, rng);
      stationFront(kit, art, side);
      gable(kit);
    });
  }
  kit.at(0, 0, FRONT, 0, () => mansard(set));
}
