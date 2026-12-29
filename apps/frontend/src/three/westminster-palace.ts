import { type GothicTier, gothicFront } from './gothic-front';
import type { Steps } from './in-turns';
import {
  block,
  course,
  LANCET_PANE,
  OCTAGON,
  OCTAGON_SPIRE,
  OGEE,
  PYRAMID,
  pinnacle,
  teeth,
  turretShaft,
} from './masonry';
import { makeRng } from './rng';
import { lit, type StreetKit, tinted } from './street-kit';

export const STONE = 0xc6b594;
export const TRIM = 0xd3c4a4;
export const GILT = 0xc79a48;
export const IRON_ROOF = 0x3a424c;
const GRANITE = 0x77756f;
const LANTERN = lit(0xffc27a, 1.9);
const TERRACE = 1.56;
const RIVER_FRONT = -43.7;

const RANGE: readonly GothicTier[] = [
  { from: 0, to: 4.5, window: { width: 1.95, sill: 2.1, head: 3.95 }, ribs: 2 },
  { from: 4.5, to: 8.7, window: { width: 1.95, sill: 5.45, head: 8.3 }, lights: [3, 2], ribs: 2 },
  { from: 8.7, to: 11.2, window: { width: 1.95, sill: 9.2, head: 10.85 } },
];

interface Stage {
  top: number;
  out: number;
  width: number;
}

function buttress(kit: StreetKit, x: number, foot: number, stages: readonly Stage[], z = 0): void {
  let y = foot;
  stages.forEach(({ top, out, width }, i) => {
    kit.box('trim', TRIM, [x, y, z + out / 2], [width, top - y, out]);
    const next = stages[i + 1]?.out ?? 0;
    const back = out - next;
    kit.sheet('trim', TRIM, [x - width / 2, top, z + out], [width, 0, 0], [0, back * 1.1, -back]);
    y = top;
  });
}

function parapet(kit: StreetKit, width: number, y: number) {
  course(kit, TRIM, [-width / 2, width / 2], y, 0.26, 0.34);
  kit.box('trim', STONE, [0, y + 0.26, -0.06], [width, 0.62, 0.36]);
  if (kit.fine) {
    const ribs = Math.round(width / 0.5);
    for (let i = 0; i <= ribs; i++)
      kit.box('trim', TRIM, [(i / ribs - 0.5) * width, y + 0.26, 0.15], [0.06, 0.56, 0.07]);
  }
  course(kit, TRIM, [-width / 2, width / 2], y + 0.84, 0.12, 0.2);
  teeth(kit, STONE, [-width / 2, width / 2], Math.round(width / 0.75), y + 0.96, [0.55, 0.46, 0.34], -0.06);
}

function saint(kit: StreetKit, x: number, y: number, z: number) {
  kit.at(x, y, z, 0, () => {
    block(kit, 'trim', TRIM, [0, -0.2, 0.16], [0.36, 0.2, 0.32]);
    kit.shape(OCTAGON_SPIRE, 'trim', TRIM, [0, 0, 0.18], [0.17, 1.5, 0.15]);
    kit.bud('trim', TRIM, [0, 0.98, 0.18], 0.11, 0.3);
    block(kit, 'trim', TRIM, [0, 1.3, 0.16], [0.4, 0.14, 0.36]);
    kit.shape(PYRAMID, 'trim', TRIM, [0, 1.44, 0.16], [0.18, 0.7, 0.16]);
  });
}

function roof(kit: StreetKit, width: number, foot: number, ridge: number, deep: number) {
  const metal = kit.fine ? tinted(IRON_ROOF, 0.9 + kit.extra() * 0.2) : IRON_ROOF;
  kit.sheet('solid', metal, [-width / 2, foot, -0.5], [width, 0, 0], [0, ridge - foot, -deep]);
  kit.box('solid', IRON_ROOF, [0, ridge, -deep - 0.5], [width, 0.16, 0.2]);
  if (!kit.fine) return;
  const rolls = Math.round(width / 0.75);
  for (let i = 0; i <= rolls; i++) {
    const x = (i / rolls - 0.5) * width;
    kit.rod('solid', metal, [x, foot, -0.47], [x, ridge, -deep - 0.47], 0.045);
    kit.shape(PYRAMID, 'solid', GILT, [x, ridge + 0.16, -deep - 0.5], [0.05, 0.42, 0.05]);
    if (i < rolls) kit.shape(PYRAMID, 'solid', IRON_ROOF, [x + 0.37, ridge + 0.16, -deep - 0.5], [0.09, 0.22, 0.03]);
  }
}

function dormer(kit: StreetKit, x: number, y: number, z: number, lamp: boolean) {
  kit.box('trim', STONE, [x, y, z], [1.15, 1.35, 1]);
  kit.shape(PYRAMID, 'solid', IRON_ROOF, [x, y + 1.35, z], [0.66, 1.5, 0.66]);
  kit.rod('solid', GILT, [x, y + 2.7, z], [x, y + 3.1, z], 0.025);
  kit.shape(LANCET_PANE, 'glow', lamp ? lit(0xffb765, 1.1) : 0x0b1018, [x, y + 0.2, z + 0.51], [0.5, 0.95, 1]);
}

function ventTurret(kit: StreetKit, x: number, z: number, foot: number, top: number, radius: number) {
  turretShaft(kit, STONE, [x, foot, z], radius, top, [top - 1.9, top - 0.3]);
  if (kit.fine) {
    for (let i = 0; i < 8; i++) {
      kit.at(x, top - 1.55, z, (i * Math.PI) / 4, () =>
        kit.shape(LANCET_PANE, 'solid', 0x121418, [0, 0, radius * 0.93], [radius * 0.42, 1.15, 1])
      );
    }
  }
  kit.shape(OGEE, 'solid', IRON_ROOF, [x, top, z], [radius * 0.98, radius * 3.1, radius * 0.98]);
  kit.rod('solid', GILT, [x, top + radius * 3, z], [x, top + radius * 3.9, z], 0.03);
}

interface TowerPlan {
  x: number;
  size: readonly [width: number, depth: number, height: number];
  columns: number;
  turret: number;
  tiers: readonly GothicTier[];
}

function riverTower(kit: StreetKit, plan: TowerPlan, rng: () => number) {
  const { x, size, columns, turret, tiers } = plan;
  const [width, depth, height] = size;
  const side = x < 0 ? 1 : -1;
  const face = (wide: number, count: number) => {
    gothicFront(kit, { width: wide, columns: count, tiers, stone: STONE, trim: TRIM, home: 0.36 }, rng);
    parapet(kit, wide, height);
    if (!kit.fine) return;
    for (let i = 1; i < count; i++) {
      const at = (i / count - 0.5) * wide;
      buttress(kit, at, 0, [
        { top: height * 0.5, out: 0.42, width: 0.42 },
        { top: height - 0.4, out: 0.28, width: 0.36 },
      ]);
    }
  };
  kit.at(x, 0, RIVER_FRONT, 0, () => face(width, columns));
  kit.at(x + (side * width) / 2, 0, RIVER_FRONT - depth / 2, (side * Math.PI) / 2, () =>
    face(depth, Math.max(1, Math.round((columns * depth) / width)))
  );
  kit.box('solid', IRON_ROOF, [x, height, RIVER_FRONT - depth / 2], [width, 0.3, depth]);
  const rings = [...tiers.map(({ from }) => from).filter((y) => y > 1), height, height + 1.5];
  for (const [across, back] of [[-1, 0], [1, 0], [side, 1], ...(kit.fine ? [[-side, 1]] : [])]) {
    const [cx, cz] = [x + (across * width) / 2, RIVER_FRONT - back * depth];
    const top = height + 1.7;
    turretShaft(kit, STONE, [cx, 0, cz], turret, top, rings);
    kit.shape(OGEE, 'solid', IRON_ROOF, [cx, top, cz], [turret * 0.95, turret * 4.2, turret * 0.95]);
    kit.rod('solid', GILT, [cx, top + turret * 4, cz], [cx, top + turret * 5, cz], 0.04);
    if (!kit.fine) continue;
    for (let i = 0; i < 8; i += 2) {
      kit.at(cx, 0, cz, ((i + 0.5) * Math.PI) / 4, () => {
        for (const y of rings.slice(0, -1))
          kit.box('trim', TRIM, [0, y + 0.4, turret], [0.09, Math.min(2.6, height * 0.2), 0.12]);
        kit.shape(OCTAGON_SPIRE, 'trim', TRIM, [0, top, turret * 1.02], [turret * 0.16, turret * 1.5, turret * 0.16]);
      });
    }
  }
}

function centralLantern(kit: StreetKit) {
  kit.at(-14, 0, -54, 0, () => {
    turretShaft(kit, STONE, [0, 12, 0], 2.5, 17.6, [12.9, 17.3]);
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      kit.at(0, 13.6, 0, angle, () => {
        kit.shape(LANCET_PANE, 'glow', lit(0xffb35e, 1.15), [0, 0, 2.33], [0.95, 3.1, 1]);
        kit.box('trim', TRIM, [0, 0, 2.38], [0.1, 2.9, 0.1]);
      });
      const [px, pz] = [Math.sin(angle + Math.PI / 8) * 2.5, Math.cos(angle + Math.PI / 8) * 2.5];
      buttress(kit, px, 12, [{ top: 17.2, out: 0.3, width: 0.3 }], pz);
      pinnacle(kit, { stone: TRIM, tip: GILT }, [px, 17.2, pz], { r: 0.26, shaft: 1.1, spire: 2 });
    }
    kit.shape(OCTAGON, 'trim', STONE, [0, 17.6, 0], [1.7, 1.6, 1.7]);
    kit.shape(OCTAGON_SPIRE, 'solid', 0x4b4f4c, [0, 19.1, 0], [1.85, 9.4, 1.85]);
    for (let i = 1; i < 5; i++) {
      const wide = 1.85 * (1 - i / 5.1) * 1.06;
      kit.shape(OCTAGON, 'trim', TRIM, [0, 19.1 + i * 1.8, 0], [wide, 0.16, wide]);
    }
    kit.rod('solid', GILT, [0, 28.2, 0], [0, 29.4, 0], 0.05);
    kit.bud('glow', lit(0xffd9a0, 1.6), [0, 29.4, 0], 0.09, 0);
  });
}

/** The floodlights stand behind this wall, so it must not go into the kit that they light. */
export function riverTerrace(kit: StreetKit) {
  kit.box('trim', GRANITE, [0, -0.2, -43.5], [150, TERRACE + 0.2, 5.3]);
  course(kit, 0x8d8a82, [-75, 75], TERRACE - 0.16, 0.24, 0.16, -40.85);
  if (kit.fine) course(kit, 0x6d6b66, [-75, 75], 0.34, 0.2, 0.1, -40.85);
  for (let i = -24; i <= 24; i++) {
    const x = i * 2.8;
    if (kit.fine) kit.box('trim', GRANITE, [x + 1.4, -0.2, -40.8], [0.5, TERRACE + 0.1, 0.2]);
    kit.box('trim', 0x8d8a82, [x + 1.4, TERRACE + 0.08, -40.95], [0.34, 0.6, 0.34]);
    if (i % 2) continue;
    kit.rod('solid', 0x1c2022, [x, TERRACE, -41.2], [x, TERRACE + 1.35, -41.2], 0.045);
    kit.bud('glow', LANTERN, [x, TERRACE + 1.5, -41.2], 0.17, 0);
  }
  for (const y of kit.fine ? [0.32, 0.52] : [0.52])
    kit.box('solid', 0x1c2022, [0, TERRACE + y, -40.95], [150, 0.05, 0.05]);
}

export function* parliament(kit: StreetKit): Steps<void> {
  const rng = makeRng(115);
  kit.at(-15, 0, -46.5, 0, () => {
    gothicFront(kit, { width: 60, columns: 20, tiers: RANGE, stone: STONE, trim: TRIM, home: 0.4 }, rng);
    parapet(kit, 60, 11.2);
    roof(kit, 60, 12.1, 15.4, 3.3);
    for (let i = 0; i <= 20; i++) {
      const x = i * 3 - 30;
      const chief = i % 4 === 0;
      if (chief) {
        turretShaft(kit, STONE, [x, 0, 0.12], 0.5, 13.4, [4.45, 8.65, 11.2, 13.1]);
        kit.shape(OGEE, 'solid', IRON_ROOF, [x, 13.4, 0.12], [0.46, 1.9, 0.46]);
        kit.rod('solid', GILT, [x, 15.2, 0.12], [x, 15.9, 0.12], 0.03);
      } else {
        buttress(kit, x, 0, [
          { top: 4.5, out: 0.72, width: 0.56 },
          { top: 8.7, out: 0.56, width: 0.5 },
          { top: 11.5, out: 0.4, width: 0.44 },
        ]);
        pinnacle(kit, { stone: TRIM, tip: GILT }, [x, 11.5, 0.16], { r: 0.25, shaft: 1.5, spire: 1.9 });
        if (kit.fine) saint(kit, x, 5.7, 0.56);
      }
      if (i < 20 && i % 2 === 0) dormer(kit, x + 1.5, 12.2, -1.1, rng() < 0.4);
      if (i % 4 === 1) ventTurret(kit, x + 1.5, -3.6, 13, 17.4, 0.48);
    }
  });
  yield;
  const tall: readonly GothicTier[] = [
    { from: 0, to: 6.2, window: { width: 2.5, sill: 2.4, head: 5.5 }, ribs: 2 },
    { from: 6.2, to: 13.4, window: { width: 2.5, sill: 7.4, head: 12.8 }, lights: [3, 3], ribs: 2 },
    { from: 13.4, to: 21, window: { width: 2.5, sill: 14.6, head: 20.2 }, lights: [3, 3], ribs: 2 },
    { from: 21, to: 24.4, window: { width: 2.5, sill: 21.8, head: 23.8 }, lights: [4, 1] },
  ];
  riverTower(kit, { x: -34, size: [7.7, 7.7, 24.4], columns: 2, turret: 0.86, tiers: tall }, rng);
  yield;
  const low: readonly GothicTier[] = [
    { from: 0, to: 4.5, window: { width: 2.4, sill: 2.1, head: 3.95 }, ribs: 2 },
    { from: 4.5, to: 9.4, window: { width: 2.4, sill: 5.45, head: 8.8 }, lights: [3, 2], ribs: 2 },
    { from: 9.4, to: 14.6, window: { width: 2.4, sill: 10.6, head: 13.9 }, lights: [3, 2], ribs: 2 },
  ];
  for (const x of [-23, -7.7])
    riverTower(kit, { x, size: [4.4, 4.6, 14.6], columns: 1, turret: 0.52, tiers: low }, rng);
  riverTower(kit, { x: 13.4, size: [4.4, 4.6, 14.6], columns: 1, turret: 0.52, tiers: low }, rng);
  centralLantern(kit);

  kit.rod('solid', 0x8a8f94, [-34, 24.6, -47.5], [-34, 33, -47.5], 0.07);
  kit.at(-34, 31, -47.5, 0.35, () => {
    for (const [colour, z, w, h] of [
      [0x1b2f66, 0, 2.7, 1.5],
      [0xd8d4ca, 0.02, 2.7, 0.44],
      [0xa8222c, 0.04, 2.7, 0.26],
    ])
      kit.box('trim', colour, [1.4, 0.75 - h / 2, z], [w, h, 0.03]);
    kit.box('trim', 0xd8d4ca, [1.4, 0, 0.03], [0.44, 1.5, 0.03]);
    kit.box('trim', 0xa8222c, [1.4, 0, 0.05], [0.26, 1.5, 0.03]);
  });
}
