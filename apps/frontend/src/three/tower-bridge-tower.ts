import { type Hole, pierced, reveal, TRIANGLE } from './front-shapes';
import { strut } from './girders';
import { type GothicTier, gothicFront } from './gothic-front';
import {
  block,
  course,
  HIPPED,
  LANCET_PANE,
  OCTAGON,
  OCTAGON_SPIRE,
  OGIVE,
  PYRAMID,
  prism,
  teeth,
  turretShaft,
} from './masonry';
import { lit, type StreetKit } from './street-kit';

type Rng = () => number;

export const GRANITE = 0xa39d92;
const PORTLAND = 0xd0c6b1;
const SLATE = 0x343b45;
const GILT = 0xc79a48;
const DARK = 0x11151b;
const WARM = lit(0xffb765, 1);
const FOOT = 5.3;
const EAVES = 23.7;
const [HALF, DEEP] = [2.75, 3.14];

const RIVER: readonly GothicTier[] = [
  { from: FOOT, to: 7.2, window: { width: 2.3, sill: 5.8, head: 6.8 }, lights: [4, 1] },
  { from: 7.2, to: 11.6, window: { width: 2.1, sill: 8.3, head: 10.9 }, lights: [2, 2], ribs: 2 },
  { from: 11.6, to: 17.35, window: { width: 2.7, sill: 12.8, head: 16.7 }, lights: [3, 3], ribs: 1 },
  { from: 17.35, to: 20.96, window: { width: 2.5, sill: 18.2, head: 20.3 }, lights: [4, 2], ribs: 1 },
  { from: 20.96, to: EAVES, window: { width: 2.9, sill: 21.6, head: 23.2 }, lights: [5, 1] },
];
const ROAD: readonly GothicTier[] = [
  { from: 11.6, to: 17.35, window: { width: 2.7, sill: 12.8, head: 16.7 }, lights: [3, 3], ribs: 1 },
  { from: 17.35, to: 20.96 },
  { from: 20.96, to: EAVES, window: { width: 2.9, sill: 21.6, head: 23.2 }, lights: [5, 1] },
];

const PIER = prism([
  [-1, 0.6],
  [-0.62, 0.86],
  [0, 1],
  [0.62, 0.86],
  [1, 0.6],
  [1, -0.6],
  [0, -1],
  [-1, -0.6],
]);

/** The floodlights stand on the pier, so it must not go into the kit that they light. */
export function bridgePier(kit: StreetKit): void {
  const ringed = (y: number, high: number, grow: number, tone: number) =>
    kit.shape(PIER, 'trim', tone, [0, y, 0], [3.15 + grow, high, 6 + grow]);
  ringed(-0.4, 1.3, 0.12, 0x54534e);
  ringed(0.9, 3.7, 0, GRANITE);
  for (const y of kit.fine ? [1.55, 2.25, 2.95, 3.65] : []) ringed(y, 0.05, 0.035, 0x7f7a71);
  ringed(4.4, 0.24, 0.16, PORTLAND);
  ringed(4.64, 0.66, 0.02, GRANITE);
  ringed(5.24, 0.12, 0.1, PORTLAND);
  for (const x of [-1.7, 0, 1.7]) {
    const z = 5.4 - Math.abs(x) * 0.45;
    kit.box('iron', 0x23272b, [x, 5.36, z], [0.34, 0.2, 0.26]);
    kit.ball('glow', lit(0xffe2ba, 2.4), [x, 5.62, z], [0.13, 0.1, 0.1]);
  }
}

function gable(kit: StreetKit, width: number) {
  const foot = 24.1;
  kit.box('trim', GRANITE, [0, foot, -0.5], [width, 1.7, 1.2]);
  kit.shape(TRIANGLE, 'trim', GRANITE, [0, foot + 1.7, 0.1], [width, 1.9, 1]);
  for (const side of [-1, 1]) {
    const bar = { layer: 'trim', colour: PORTLAND, thick: 0.17, deep: 0.36 } as const;
    strut(kit, bar, [side * (width / 2 + 0.08), foot + 1.6], [0, foot + 3.72], 0.05);
    kit.box('trim', PORTLAND, [side * (width / 2), foot, 0.02], [0.3, 1.9, 0.36]);
    kit.shape(PYRAMID, 'trim', PORTLAND, [side * (width / 2), foot + 1.9, 0.02], [0.17, 0.95, 0.17]);
  }
  kit.sheet('solid', SLATE, [-width / 2, foot + 1.7, 0], [0, 0, -2.2], [width / 2, 1.9, 0]);
  kit.sheet('solid', SLATE, [width / 2, foot + 1.7, -2.2], [0, 0, 2.2], [-width / 2, 1.9, 0]);
  for (const x of [-0.42, 0.42]) {
    kit.shape(LANCET_PANE, 'glow', x < 0 ? WARM : DARK, [x, foot + 0.42, 0.115], [0.5, 1.5, 1]);
    if (kit.fine) kit.shape(OGIVE, 'trim', PORTLAND, [x, foot + 1.55, 0.2], [0.72, 0.5, 0.1]);
  }
  kit.rod('solid', GILT, [0, foot + 3.7, 0.05], [0, foot + 4.5, 0.05], 0.035);
  kit.bud('solid', GILT, [0, foot + 4.1, 0.05], 0.1, 0.4);
}

function gateway(kit: StreetKit, width: number) {
  const arch: Hole = { x: 0, y: 0.9, w: 2.9, h: 4.6 };
  const wall = (x0: number, y0: number, x1: number, y1: number) =>
    kit.sheet('trim', GRANITE, [x0, FOOT + y0, 0], [x1 - x0, 0, 0], [0, y1 - y0, 0]);
  pierced(width, 11.6 - FOOT, [arch], wall);
  const head = 1.9;
  const top = FOOT + arch.y + arch.h;
  kit.at(0, FOOT, 0, 0, () => reveal(kit, arch, 1.4, GRANITE, DARK));
  kit.shape(OGIVE, 'trim', PORTLAND, [0, top - head, 0.05], [arch.w, head, 0.6]);
  kit.shape(OGIVE, 'trim', GRANITE, [0, top - head, -0.7], [arch.w, head, 0.5]);
  kit.sheet('glow', lit(0x8a5a2c, 0.5), [-1.45, FOOT + arch.y, -1.4], [2.9, 0, 0], [0, arch.h, 0], lit(0x4a2d16, 0.4));
}

function roof(kit: StreetKit) {
  kit.shape(HIPPED, 'solid', SLATE, [0, 24.2, 0], [2.3, 4.9, 2.7]);
  block(kit, 'solid', GILT, [0, 29.1, 0], [2.05, 0.12, 2.4]);
  if (kit.fine) {
    for (let i = -4; i <= 4; i++)
      kit.shape(PYRAMID, 'solid', GILT, [i * 0.24, 29.22, 1.14], [0.05, i % 2 ? 0.3 : 0.5, 0.03]);
    for (const y of [25.4, 26.7, 27.9]) {
      const share = 1 - ((y - 24.2) / 4.9) * 0.58;
      block(kit, 'solid', 0x2b313a, [0, y, 0], [4.62 * share, 0.05, 5.42 * share]);
    }
  }
  turretShaft(kit, PORTLAND, [0, 29.2, 0], 0.34, 30, [29.8]);
  kit.shape(OCTAGON_SPIRE, 'solid', SLATE, [0, 30, 0], [0.42, 1.9, 0.42]);
  kit.rod('solid', GILT, [0, 31.7, 0], [0, 33.6, 0], 0.035);
  kit.at(0, 32.75, 0, 0.25, () => {
    kit.box('trim', 0xd6d2c8, [0.68, 0, 0], [1.3, 0.74, 0.03]);
    kit.relief('trim', 0xa3202b, [0.68, 0.3, 0.01], [1.3, 0.14, 0.03]);
    kit.relief('trim', 0xa3202b, [0.52, 0, 0.01], [0.14, 0.74, 0.03]);
  });
}

function cornerTurret(kit: StreetKit) {
  const top = 25.3;
  turretShaft(kit, GRANITE, [0, 0, 0], 0.64, top, [7.1, 11.5, 17.25, 20.86, 23.6, 25]);
  if (kit.fine) {
    for (let i = 0; i < 8; i++) {
      kit.at(0, 0, 0, (i * Math.PI) / 4, () => {
        for (const y of [8.6, 13.6, 18.6]) kit.sheet('solid', DARK, [-0.06, y, 0.6], [0.12, 0, 0], [0, 1.1, 0]);
        kit.box('trim', PORTLAND, [0, top, 0.6], [0.24, 0.34, 0.16]);
        kit.shape(OGIVE, 'trim', PORTLAND, [0, 24.35, 0.66], [0.4, 0.3, 0.07]);
      });
    }
  }
  kit.shape(OCTAGON_SPIRE, 'solid', 0x59605f, [0, top, 0], [0.62, 3.5, 0.62]);
  kit.shape(OCTAGON, 'solid', GILT, [0, top + 2.3, 0], [0.25, 0.09, 0.25]);
  kit.rod('solid', GILT, [0, top + 3.4, 0], [0, top + 4.2, 0], 0.03);
  kit.bud('solid', GILT, [0, top + 3.7, 0], 0.1, 0.2);
}

export function bridgeTower(kit: StreetKit, inner: 1 | -1, rng: Rng): void {
  const parts = { columns: 1, stone: GRANITE, trim: PORTLAND, home: 0.55 };
  kit.box('solid', DARK, [0, FOOT, 0], [HALF * 2 - 1.6, 5.2, DEEP * 2 - 1.2]);
  kit.box('solid', DARK, [0, 11, 0], [HALF * 2 - 1.2, 13, DEEP * 2 - 1.2]);
  kit.box('trim', GRANITE, [0, FOOT, -DEEP + 0.3], [HALF * 2, EAVES - FOOT, 0.6]);
  const crown = (width: number) => {
    course(kit, PORTLAND, [-width / 2, width / 2], EAVES, 0.4, 0.36);
    if (kit.fine)
      teeth(kit, PORTLAND, [-width / 2, width / 2], Math.round(width / 0.4), EAVES - 0.22, [0.5, 0.24, 0.3], 0.1);
    teeth(kit, PORTLAND, [-width / 2, width / 2], Math.round(width / 0.62), EAVES + 0.4, [0.55, 0.5, 0.3], 0.1);
    gable(kit, 2.1);
  };
  kit.at(0, 0, DEEP, 0, () => {
    gothicFront(kit, { ...parts, width: 4, tiers: RIVER }, rng);
    crown(4);
    kit.relief('trim', PORTLAND, [0, 20.6, 0.26], [3.3, 0.5, 0.52]);
    teeth(kit, PORTLAND, [-1.6, 1.6], 7, 20.2, [0.45, 0.4, 0.4], 0.18);
  });
  kit.at(inner * HALF, 0, 0, (inner * Math.PI) / 2, () => {
    gateway(kit, 5);
    gothicFront(kit, { ...parts, width: 5, tiers: ROAD }, rng);
    crown(5);
  });
  roof(kit);
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      if (!kit.fine && z < 0 && x !== inner) continue;
      kit.at(x * 2.44, 0, z * 2.86, 0, () => cornerTurret(kit));
    }
  }
}

export function gateTower(kit: StreetKit, rng: Rng): void {
  const tiers: readonly GothicTier[] = [
    { from: FOOT, to: 8.4 },
    { from: 8.4, to: 12, window: { width: 1.9, sill: 9.2, head: 11.2 }, lights: [3, 1], ribs: 1 },
  ];
  kit.box('solid', DARK, [0, FOOT, -0.2], [3.4, 6.6, 3.8]);
  kit.at(0, 0, 2.4, 0, () => {
    gothicFront(kit, { width: 4, columns: 1, tiers, stone: GRANITE, trim: PORTLAND, home: 0.5 }, rng);
    course(kit, PORTLAND, [-2, 2], 12, 0.34, 0.3);
    teeth(kit, PORTLAND, [-2, 2], 7, 12.34, [0.55, 0.42, 0.3], 0.1);
  });
  kit.box('trim', GRANITE, [0, FOOT, -0.4], [4.4, 6.9, 4.4]);
  kit.shape(HIPPED, 'solid', SLATE, [0, 12.3, 0], [1.9, 3.1, 2]);
  for (const x of [-1, 1]) {
    turretShaft(kit, GRANITE, [x * 2.1, 0, 2.2], 0.5, 13.2, [8.3, 11.9, 12.9]);
    kit.shape(OCTAGON_SPIRE, 'solid', 0x59605f, [x * 2.1, 13.2, 2.2], [0.5, 2.6, 0.5]);
    kit.rod('solid', GILT, [x * 2.1, 15.6, 2.2], [x * 2.1, 16.2, 2.2], 0.025);
  }
}
