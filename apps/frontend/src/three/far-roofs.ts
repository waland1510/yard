import { course } from './masonry';
import { lit, type Shade, type StreetKit, shade, tinted } from './street-kit';

type Rng = () => number;

interface FarRow {
  from: number;
  to: number;
  z: number;
  low: number;
  high: number;
  walls: readonly number[];
  home: number;
  foot?: number;
}

const SLATE = [0x272c36, 0x2d2f35, 0x232a30];
const ROOMS = [lit(0xffc684, 0.75), lit(0xffb161, 0.6), lit(0xffe0b4, 0.8), lit(0xdfe8f2, 0.5)];
const DARK = shade(0x0a0e16);
const FRAME = shade(0x6f6a62);

function facade(kit: StreetKit, wall: Shade, [w, h]: readonly [number, number], home: number, rng: Rng) {
  const storeys = Math.max(3, Math.round(h / 3.2));
  const bays = Math.max(2, Math.round(w / 2.5));
  const [up, gap] = [h / storeys, w / bays];
  const run = [-w / 2, w / 2] as const;
  for (let row = 0; row < storeys; row++) {
    if (row === 1 || row === storeys - 1) course(kit, wall, run, row * up - 0.1, 0.24, 0.22);
    for (let i = 0; i < bays; i++) {
      const [on, luck] = [rng() < home, rng()];
      if (!on && !kit.fine) continue;
      const glass = on ? ROOMS[Math.floor(luck * ROOMS.length)] : DARK;
      const x = (i + 0.5) * gap - w / 2;
      const [wide, high] = [Math.min(1.05, gap * 0.38), up * (row === 0 ? 0.6 : 0.52)];
      kit.sheet('glow', glass, [x - wide / 2, row * up + up * 0.24, 0.03], [wide, 0, 0], [0, high, 0]);
      if (!kit.fine) continue;
      const sill = row * up + up * 0.24;
      kit.box('trim', wall, [x, sill - 0.12, 0.1], [wide + 0.3, 0.12, 0.2]);
      kit.sheet('trim', FRAME, [x - 0.03, sill, 0.05], [0.06, 0, 0], [0, high, 0]);
      for (const share of [0.33, 0.66])
        kit.sheet('trim', FRAME, [x - wide / 2, sill + high * share, 0.05], [wide, 0, 0], [0, 0.05, 0]);
    }
  }
  course(kit, wall, run, h - 0.3, 0.5, 0.5);
}

function mansard(kit: StreetKit, slate: Shade, [w, h]: readonly [number, number], home: number, rng: Rng) {
  const [rise, back] = [2.6, 1.3];
  kit.sheet('solid', slate, [-w / 2, h, -0.4], [w, 0, 0], [0, rise, -back]);
  kit.sheet('solid', slate, [-w / 2, h + rise, -0.4 - back], [w, 0, 0], [0, 0.2, -5]);
  for (const side of [-1, 1]) {
    const x = side * (w / 2 - 0.35);
    kit.box('trim', 0x5d4a40, [side * (w / 2 - 0.12), h, -3.3], [0.24, rise + 0.45, 5.6]);
    const stack = 0.7 + rng() * 0.9;
    kit.box('trim', 0x5d4a40, [x, h + rise * 0.4, -2], [0.62, rise * 0.6 + stack, 1.5]);
    for (let i = 0; i < 3; i++) kit.box('trim', 0x8a5a44, [x, h + rise + stack, -1.5 - i * 0.5], [0.22, 0.5, 0.22]);
  }
  const dormers = Math.max(1, Math.round(w / 3.4));
  for (let i = 0; i < dormers; i++) {
    const x = ((i + 0.5) / dormers - 0.5) * (w - 1.6);
    const on = rng() < home;
    kit.box('solid', slate, [x, h + 0.5, -0.8], [1.15, 1.7, 1.2]);
    if (on || kit.fine)
      kit.sheet('glow', on ? ROOMS[1] : DARK, [x - 0.36, h + 0.75, -0.19], [0.72, 0, 0], [0, 1.15, 0]);
  }
}

export function farRow(kit: StreetKit, { from, to, z, low, high, walls, home, foot = 0 }: FarRow, rng: Rng): void {
  let x = from;
  let last = -1;
  while (x < to - 3) {
    const w = Math.min(to - x, 6 + rng() * 9);
    const h = low + rng() * (high - low);
    let pick = Math.floor(rng() * walls.length);
    if (pick === last) pick = (pick + 1) % walls.length;
    last = pick;
    const wall = tinted(walls[pick], 0.85 + rng() * 0.25);
    const slate = SLATE[Math.floor(rng() * SLATE.length)];
    kit.at(x + w / 2, foot, z - rng() * 1.5, 0, () => {
      kit.box('trim', wall, [0, 0, -4], [w, h, 8]);
      facade(kit, wall, [w, h], home, rng);
      if (rng() < 0.72) mansard(kit, slate, [w, h + 0.2], home, rng);
      else kit.box('trim', wall, [rng() * 2 - 1, h, -4], [w * 0.4, 1.6, 3]);
    });
    x += w;
  }
}

const GLASS = 0x1d2833;
export const FAR_LAMPS = [lit(0xffdcae, 0.5), lit(0xdfe6e8, 0.34), lit(0xffc98a, 0.5)];
export const BEACON = lit(0xff3a2e, 1.8);

export interface FarTower {
  x: number;
  z: number;
  size: readonly [width: number, height: number];
  taper?: number;
}

export function farTower(kit: StreetKit, { x, z, size: [w, h], taper = 0 }: FarTower, rng: Rng): void {
  const floors = Math.round(h / 1.15);
  const wide = (share: number) => w * (1 - taper * share ** 1.6);
  kit.at(x, 0, z, 0, () => {
    const steps = taper ? 6 : 1;
    for (let i = 0; i < steps; i++) {
      const [low, high] = [wide(i / steps), wide((i + 1) / steps)];
      const [y, up] = [(h * i) / steps, h / steps];
      const [out, back] = [low / 2, high / 2];
      kit.sheet('solid', GLASS, [-out, y, out], [low, 0, 0], [out - back, up, back - out]);
      kit.sheet('solid', GLASS, [-out, y, -out], [0, 0, low], [out - back, up, out - back]);
      kit.sheet('solid', GLASS, [out, y, out], [0, 0, -low], [back - out, up, back - out]);
    }
    for (let floor = 1; floor < floors; floor++) {
      const share = floor / floors;
      const [y, across] = [share * h, wide(share)];
      if (kit.fine) kit.box('trim', 0x3a454e, [0, y, 0], [across + 0.1, 0.1, across + 0.1]);
      if (rng() < 0.42) continue;
      const run = across * (0.12 + rng() * 0.5);
      const from = (rng() - 0.5) * (across - run);
      const tone = FAR_LAMPS[Math.floor(rng() * FAR_LAMPS.length)];
      kit.sheet('glow', tone, [from - run / 2, y - 0.82, across / 2 + 0.07], [run, 0, 0], [0, 0.62, 0]);
      if (!kit.fine) continue;
      const bays = Math.round(run / 0.6);
      for (let i = 1; i < bays; i++)
        kit.sheet(
          'trim',
          0x2a333b,
          [from - run / 2 + i * 0.6, y - 0.82, across / 2 + 0.09],
          [0.09, 0, 0],
          [0, 0.62, 0]
        );
    }
    kit.box('solid', 0x2a3138, [0, h, 0], [wide(1) * 0.6, 0.8, wide(1) * 0.6]);
    if (h > 19) {
      kit.rod('solid', 0x3b434a, [0, h, 0], [0, h + 2.4, 0], 0.05);
      kit.bud('glow', BEACON, [0, h + 2.5, 0], 0.13, 0);
    }
  });
}
