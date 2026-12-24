import { type Hole, pierced, reveal } from './front-shapes';
import { course, LANCET_PANE, OGIVE } from './masonry';
import type { Outlook } from './room-glass';
import { lit, type Shade, type StreetKit, shade } from './street-kit';

type Rng = () => number;

export interface GothicTier {
  from: number;
  to: number;
  window?: { width: number; sill: number; head: number };
  lights?: readonly [across: number, up: number];
  ribs?: number;
}

interface GothicFront {
  width: number;
  columns: number;
  tiers: readonly GothicTier[];
  stone: Shade;
  trim: Shade;
  home: number;
}

const BACK = 0.42;
const LEAD = shade(0x14171b);
const LAMPLIT = [lit(0xffc070, 1.25), lit(0xffa95c, 0.95), lit(0xffd69a, 1.1)];
const UNLIT = shade(0x0d1420);
const PLAIN: readonly [number, number] = [3, 1];

function gothicWindow(
  kit: StreetKit,
  { x, y, w, h }: Hole,
  {
    lights: [across, up],
    trim,
    room,
    lamp,
    luck,
  }: {
    lights: readonly [number, number];
    trim: Shade;
    room: Outlook['room'];
    lamp: number;
    luck: number;
  }
): void {
  const wide = w / across;
  const high = h / up;
  const head = Math.min(wide * 0.78, high * 0.5);
  if (!kit.fine) {
    const glass = lamp > 0 ? LAMPLIT[Math.floor(luck * LAMPLIT.length)] : UNLIT;
    for (let i = 0; i < across; i++) {
      const at = x - w / 2 + (i + 0.5) * wide;
      kit.shape(LANCET_PANE, 'glow', glass, [at, y, 0.02], [wide * 0.76, h, 1]);
    }
    for (let k = 1; k < up; k++)
      kit.sheet('trim', trim, [x - w / 2, y + k * high - 0.09, 0.03], [w, 0, 0], [0, 0.18, 0]);
    return;
  }
  reveal(kit, { x, y, w, h }, BACK, trim);
  const [mullion, deep] = [Math.min(0.12, wide * 0.17), BACK - 0.05];
  for (let i = 1; i < across; i++)
    kit.box('trim', trim, [x - w / 2 + i * wide, y, -BACK + deep / 2], [mullion, h, deep]);
  for (let k = 0; k < up; k++) {
    if (k > 0) course(kit, trim, [x - w / 2, x + w / 2], y + k * high - 0.06, 0.12, deep, -BACK);
    for (let i = 0; i < across; i++) {
      const at = x - w / 2 + (i + 0.5) * wide;
      kit.shape(OGIVE, 'trim', trim, [at, y + (k + 1) * high - head, -BACK + deep], [wide, head, deep * 0.8]);
    }
  }
  const outlook: Outlook = {
    kind: 'home',
    room,
    panes: [across * 2, up * 3],
    light: lamp,
    drapes: luck > 0.55 ? 0.5 : 0,
    bars: { colour: LEAD, width: 0.028 },
  };
  kit.room(outlook, [x, y, -BACK], [w, h], luck);
}

export function gothicFront(kit: StreetKit, { width, columns, tiers, stone, trim, home }: GothicFront, rng: Rng): void {
  const gap = width / columns;
  const groove = shade(stone).clone().multiplyScalar(0.62);
  for (const { from, to, window, lights = PLAIN, ribs = 0 } of tiers) {
    const wall = (x0: number, y0: number, x1: number, y1: number) =>
      kit.sheet('trim', stone, [x0, from + y0, 0], [x1 - x0, 0, 0], [0, y1 - y0, 0]);
    const holes: Hole[] = [];
    for (let i = 0; i < columns && window; i++) {
      const [y, h] = [window.sill - from, window.head - window.sill];
      holes.push({ x: (i + 0.5) * gap - width / 2, y, w: window.width, h });
    }
    pierced(width, to - from, kit.fine ? holes : [], wall);
    for (const hole of holes) {
      const lamp = rng() < home ? 0.7 + rng() * 0.4 : 0;
      gothicWindow(
        kit,
        { ...hole, y: from + hole.y },
        { lights, trim, room: [gap, to - from, 5, hole.y], lamp, luck: rng() }
      );
      if (!window) continue;
      course(kit, trim, [hole.x - hole.w / 2 - 0.12, hole.x + hole.w / 2 + 0.12], window.sill - 0.14, 0.14, 0.16);
      if (ribs === 0) continue;
      const count = lights[0] * (kit.fine ? ribs : 1);
      for (const [low, high] of [
        [from + 0.16, window.sill - 0.14],
        [window.head + 0.1, to - 0.05],
      ]) {
        if (high - low < 0.25) continue;
        for (let i = 0; i <= count; i++) {
          const at = hole.x - hole.w / 2 + (i / count) * hole.w;
          if (!kit.fine) {
            kit.sheet('trim', groove, [at - 0.07, low, 0.02], [0.14, 0, 0], [0, high - low, 0]);
            continue;
          }
          kit.box('trim', trim, [at, low, 0.045], [0.07, high - low, 0.09]);
          if (i === count || high - low < 0.5) continue;
          const each = hole.w / count;
          kit.shape(OGIVE, 'trim', trim, [at + each / 2, high - each * 0.7, 0.07], [each, each * 0.7, 0.07]);
        }
      }
    }
    if (from > 0) course(kit, trim, [-width / 2, width / 2], from - 0.05, 0.2, 0.2);
  }
}
