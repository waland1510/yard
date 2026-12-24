import { carvedFront } from './carved-front';
import { ARCHIVOLT, beam, type Hole, ledge, pierced, reveal, TRIANGLE, wallSkin } from './front-shapes';
import { column, DRESSED, PORTLAND, pilaster } from './giant-order';
import { lathed } from './lathe';
import { royalArms } from './palace-arms';
import { makeRng } from './rng';
import { StreetKit, tinted } from './street-kit';

type Rng = () => number;

const PAINTED = 0xe8e3d6;
const PASSAGE = 0x1d1715;
const IRON = 0x17181c;
const GROUND = 5.46;
const NOBLE = 5.3;
const UPPER = 3.9;
const EAVES = GROUND + NOBLE + UPPER;
const FRIEZE = 1.5;
const PARAPET = EAVES + FRIEZE;
const COURSE = 0.5;

const BALUSTER = lathed(
  [
    [0.075, 0],
    [0.05, 0.1],
    [0.095, 0.3],
    [0.045, 0.62],
    [0.075, 0.74],
  ],
  6
);

function openAt({ y, w, h, arched }: Hole, at: number): number {
  if (at < y || at > y + h) return 0;
  const over = arched ? at - (y + h - w / 2) : 0;
  return over > 0 ? Math.sqrt(Math.max(0, (w / 2) ** 2 - over ** 2)) : w / 2;
}

function rusticated(kit: StreetKit, width: number, holes: readonly Hole[]): void {
  const rows = Math.round(GROUND / COURSE);
  const rise = GROUND / rows;
  for (let row = 0; row < rows; row++) {
    const [low, high] = [row * rise + 0.025, (row + 1) * rise - 0.025];
    const breaks = holes
      .map((hole) => ({ x: hole.x, half: Math.max(openAt(hole, low), openAt(hole, high)) }))
      .filter(({ half }) => half > 0)
      .sort((a, b) => a.x - b.x);
    let from = -width / 2;
    for (const { x, half } of [...breaks, { x: width / 2, half: 0 }]) {
      const to = x - half - (half > 0 ? 0.12 : 0);
      const run = to - from;
      if (run > 0.08) {
        const count = Math.max(1, Math.round(run / 1.05 + (row % 2) * 0.5));
        for (let i = 0; i < count; i++) {
          const [l, r] = [from + (run * i) / count + 0.018, from + (run * (i + 1)) / count - 0.018];
          beam(
            kit,
            'solid',
            tinted(0xffffff, 0.86 + kit.extra() * 0.2).multiply(tinted(PORTLAND, 1)),
            [l, low, r, high],
            0,
            0.075
          );
        }
      }
      from = x + half + 0.12;
    }
  }
}

function entablature(kit: StreetKit, width: number, out: number) {
  const y = EAVES;
  ledge(kit, DRESSED, [0, y, 0], [width, 0.2, out + 0.05]);
  ledge(kit, DRESSED, [0, y + 0.2, 0], [width, 0.22, out + 0.1]);
  ledge(kit, tinted(PORTLAND, 0.92), [0, y + 0.42, 0], [width, 0.46, out]);
  const teeth = Math.round(width / 0.62);
  for (let i = 0; i < teeth; i++) {
    const at = ((i + 0.5) / teeth - 0.5) * width;
    kit.slab('solid', DRESSED, [at, y + 1, out + 0.16], [0.24, 0.2, 0.36]);
  }
  ledge(kit, DRESSED, [0, y + 0.88, 0], [width, 0.05, out + 0.14]);
  ledge(kit, DRESSED, [0, y + 1.1, 0], [width + 0.5, 0.18, out + 0.5]);
  ledge(kit, DRESSED, [0, y + 1.28, 0], [width + 0.7, 0.16, out + 0.62]);
}

function balustrade(kit: StreetKit, width: number, y: number, z: number, bays: number): void {
  kit.box('solid', DRESSED, [0, y, z], [width, 0.2, 0.42]);
  kit.box('solid', DRESSED, [0, y + 0.94, z], [width, 0.16, 0.4]);
  const bay = width / bays;
  for (let b = 0; b <= bays; b++) {
    const x = b * bay - width / 2;
    kit.box('solid', PORTLAND, [x, y + 0.2, z], [0.42, 0.74, 0.36]);
    kit.box('solid', DRESSED, [x, y + 1.1, z], [0.5, 0.08, 0.46]);
    if (b === bays) continue;
    const count = Math.floor((bay - 0.5) / 0.3);
    for (let i = 0; i < count; i++) {
      const at = x + bay * 0.5 + (i - (count - 1) / 2) * 0.3;
      kit.shape(BALUSTER, 'solid', DRESSED, [at, y + 0.2, z], [1, 1, 1]);
    }
  }
}

function pediment(kit: StreetKit, half: number, y: number, rise: number, out: number) {
  kit.shape(TRIANGLE, 'solid', tinted(PORTLAND, 0.86), [0, y, out - 0.35], [half * 2, rise, 1]);
  const slope = Math.atan2(rise, half);
  const run = Math.hypot(half, rise) + 0.3;
  for (const side of [-1, 1]) {
    for (const [lift, thick, deep] of [
      [0.12, 0.26, 0.5],
      [0.36, 0.2, 0.86],
    ]) {
      kit.slab(
        'solid',
        DRESSED,
        [(side * half) / 2, y + rise / 2 + lift, out - 0.35 + deep / 2],
        [run, thick, deep],
        [0, 0, -side * slope]
      );
    }
    const teeth = Math.round(half / 0.62);
    for (let i = 1; i < teeth; i++) {
      const t = i / teeth;
      const spot = [side * half * (1 - t), y + rise * t - 0.12, out - 0.16] as const;
      kit.slab('solid', DRESSED, spot, [0.24, 0.17, 0.34], [0, 0, -side * slope]);
    }
  }
}

function wing(kit: StreetKit, width: number, rng: Rng) {
  const columns = 7;
  const gap = width / columns;
  const low = { width: 1.5, height: 2.9, sill: 1.25 };
  const holes = Array.from(
    { length: columns },
    (_, i): Hole => ({ x: (i + 0.5) * gap - width / 2, y: low.sill, w: low.width, h: low.height })
  );
  rusticated(kit, width, holes);
  carvedFront(
    kit,
    {
      width,
      storeys: [
        { height: GROUND, columns, opening: { ...low, panes: [3, 4], head: 'keystone', kind: 'office' } },
        {
          height: NOBLE,
          columns,
          course: true,
          opening: { width: 1.55, height: 3.3, sill: 0.85, panes: [3, 6], head: 'pediment' },
        },
        { height: UPPER, columns, opening: { width: 1.45, height: 2, sill: 0.75, panes: [3, 4], head: 'lintel' } },
      ],
      wall: PORTLAND,
      wallTop: tinted(PORTLAND, 1.06),
      trim: DRESSED,
      frame: PAINTED,
      reveal: 0.34,
      home: 0.4,
      warmth: 1,
      cornice: 'none',
      near: false,
    },
    rng
  );
  for (let i = 0; i <= columns; i++) pilaster(kit, i * gap - width / 2, GROUND + 0.1, EAVES, 0.74, 0.26);
  entablature(kit, width, 0.3);
  balustrade(kit, width, PARAPET, 0.1, columns);
  for (const i of [1, 3, 5]) {
    const x = (i + 0.5) * gap - width / 2;
    kit.box('solid', tinted(PORTLAND, 0.8), [x, PARAPET, -5], [1.9, 2.7, 1.3]);
    kit.box('solid', DRESSED, [x, PARAPET + 2.7, -5], [2.2, 0.24, 1.6]);
    for (const dx of [-0.55, 0, 0.55]) kit.post('solid', 0x8a4a34, [x + dx, PARAPET + 2.94, -5], 0.15, 0.6);
  }
}

function archway(kit: StreetKit, hole: Hole) {
  const { x, w, h } = hole;
  const spring = h - w / 2;
  reveal(kit, hole, 1.1, DRESSED, 0x4a443c, 'solid');
  kit.sheet('solid', PASSAGE, [x - w / 2, 0, -1.1], [w, 0, 0], [0, h, 0], tinted(0xb8743c, 0.7));
  kit.shape(ARCHIVOLT, 'solid', DRESSED, [x, spring, 0.01], [w, w, 0.16]);
  kit.box('solid', DRESSED, [x, h - 0.12, 0.1], [0.42, 0.72, 0.3]);
  for (let i = 0; i <= 10; i++) {
    const at = (i / 10 - 0.5) * (w - 0.1);
    const top = spring + Math.sqrt(Math.max(0, (w / 2) ** 2 - at ** 2));
    kit.slab('iron', IRON, [x + at, top / 2, -0.5], [i % 5 ? 0.035 : 0.08, top, 0.04]);
  }
  for (const y of [0.24, 1.25, spring]) kit.slab('iron', IRON, [x, y, -0.5], [w, 0.09, 0.05]);
}

interface Pavilion {
  width: number;
  out: number;
  central?: boolean;
}

function pavilion(kit: StreetKit, { width, out, central = false }: Pavilion, rng: Rng) {
  const gap = width / 3;
  const archways = [-1, 0, 1].map((i): Hole => ({ x: i * gap, y: 0, w: 2.7, h: 4.35, arched: true }));
  const skin = wallSkin(kit, PORTLAND);
  pierced(width, GROUND, archways, skin);
  for (const hole of archways) archway(kit, hole);
  rusticated(kit, width, archways);
  kit.at(0, GROUND, 0, 0, () =>
    carvedFront(
      kit,
      {
        width,
        storeys: [
          {
            height: NOBLE,
            columns: 3,
            course: true,
            opening: { width: 1.9, height: 3.9, sill: 0.3, panes: [2, 6], head: 'pediment' },
          },
          { height: UPPER, columns: 3, opening: { width: 1.7, height: 2.1, sill: 0.8, panes: [3, 4], head: 'hood' } },
        ],
        wall: PORTLAND,
        wallTop: tinted(PORTLAND, 1.06),
        trim: DRESSED,
        frame: PAINTED,
        reveal: 0.4,
        home: central ? 0.75 : 0.4,
        warmth: 1,
        cornice: 'none',
        near: false,
      },
      rng
    )
  );
  const edges = [-1.5 * gap + 0.72, -gap / 2, gap / 2, 1.5 * gap - 0.72];
  for (const x of edges) {
    if (central) column(kit, x, 0.72, GROUND + 0.1, EAVES, 0.56);
    else pilaster(kit, x, GROUND + 0.1, EAVES, 1.06, 0.42);
  }
  const front = central ? 1.25 : 0.5;
  entablature(kit, width, front);
  pediment(kit, width / 2 + 0.2, PARAPET - 0.05, central ? 3.3 : 2.6, front + 0.4);
  if (central) royalArms(kit, PARAPET + 0.12, front + 0.12);
  for (const side of [-1, 1]) {
    kit.at((side * width) / 2, 0, -out / 2, (side * Math.PI) / 2, () => {
      wallSkin(kit, PORTLAND)(-out / 2, GROUND, out / 2, EAVES);
      rusticated(kit, out, []);
      entablature(kit, out, 0.1);
    });
  }
}

export function palaceStone(): StreetKit {
  const kit = new StreetKit(true, makeRng(1703));
  const rng = makeRng(102);
  for (const side of [-1, 1]) {
    kit.at(side * 22.105, 0, -44.8, 0, () => wing(kit, 26.94, rng));
    kit.at(side * 42.018, 0, -41.34, 0, () => pavilion(kit, { width: 13.6, out: 3.46 }, rng));
  }
  kit.at(0, 0, -40.515, 0, () => {
    pavilion(kit, { width: 17.56, out: 4.3, central: true }, rng);
    kit.box('solid', DRESSED, [0, GROUND - 0.42, 1.7], [17.3, 0.2, 3.4]);
    kit.box('solid', DRESSED, [0, GROUND - 0.22, 1.8], [17.7, 0.24, 3.7]);
    for (const x of [-8, -4.4, -1.46, 1.46, 4.4, 8])
      kit.box('solid', DRESSED, [x, GROUND - 1.35, 0.9], [0.46, 0.95, 1.6]);
    balustrade(kit, 17.3, GROUND + 0.02, 3.4, 6);
    for (let i = 0; i < 4; i++)
      kit.box('solid', tinted(DRESSED, 0.8 + i * 0.06), [0, 0, 0.9], [19 - i * 0.7, 0.15 * (i + 1), 5.4 - i * 0.8]);
  });
  return kit;
}
