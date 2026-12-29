import type * as THREE from 'three';
import { DYES, PELVIS, RIGHT } from './figure-bones';
import { between, forSitting, onLeg, type Pattern, SHOULDERS } from './figure-pattern';
import { type Grain, hill, mix, type Station, smooth } from './figure-sculpt';
import { Tailor } from './figure-tailor';

export type Costume = 'tunic' | 'tails' | 'tutu' | 'gown' | 'tee' | 'waistcoat' | 'fringes' | 'skater';

const BODICE: readonly Station[] = [
  [1.17, 0.157, 0.12, 0.105],
  [1.25, 0.168, 0.138, 0.113],
  [1.31, 0.172, 0.126, 0.117],
  [1.37, 0.166, 0.104, 0.114],
  [1.405, 0.148, 0.086, 0.1],
  [1.437, 0.106, 0.066, 0.082],
  [1.478, 0.056, 0.046, 0.058],
];

const plain = { pleats: [0.02, 4], sleeve: 0.058, cuff: 0.043, neckline: null, collar: 'round' } as const;

const PATTERNS: Record<Costume, Pattern> = {
  tunic: {
    ...plain,
    body: [
      [0.8, 0.192, 0.15, 0.158],
      [0.9, 0.176, 0.133, 0.143],
      [1.03, 0.15, 0.114, 0.108],
      [1.16, 0.169, 0.128, 0.116],
      [1.25, 0.182, 0.135, 0.123],
      ...SHOULDERS,
    ],
    pleats: [0.05, 5],
    sleeve: 0.06,
    cuff: 0.05,
    leg: 'trousers',
    collar: 'high',
  },
  tails: {
    ...plain,
    body: [[0.93, 0.166, 0.126, 0.134], [1.04, 0.153, 0.119, 0.112], [1.18, 0.168, 0.126, 0.116], ...SHOULDERS],
    leg: 'trousers',
    neckline: [0.42, 1.0],
    collar: 'lapels',
  },
  tutu: {
    ...plain,
    body: [[0.86, 0.15, 0.12, 0.135], [0.95, 0.158, 0.122, 0.13], [1.06, 0.128, 0.1, 0.094], ...BODICE],
    leg: 'tights',
  },
  gown: {
    ...plain,
    body: [
      [0.015, 0.31, 0.27, 0.43],
      [0.2, 0.228, 0.192, 0.262],
      [0.45, 0.182, 0.15, 0.172],
      [0.72, 0.186, 0.142, 0.163],
      [0.9, 0.184, 0.132, 0.157],
      [1.06, 0.134, 0.103, 0.097],
      ...BODICE,
    ],
    pleats: [0.13, 8],
    leg: 'none',
  },
  tee: {
    ...plain,
    body: [
      [0.82, 0.176, 0.136, 0.144],
      [0.92, 0.17, 0.13, 0.138],
      [1.05, 0.156, 0.121, 0.112],
      [1.18, 0.167, 0.125, 0.115],
      ...SHOULDERS,
    ],
    pleats: [0.04, 5],
    sleeve: 0.063,
    leg: 'trousers',
  },
  waistcoat: {
    ...plain,
    body: [[0.9, 0.166, 0.127, 0.13], [1.04, 0.15, 0.118, 0.11], [1.18, 0.166, 0.125, 0.115], ...SHOULDERS],
    leg: 'trousers',
    neckline: [0.34, 1.14],
  },
  fringes: {
    ...plain,
    body: [[0.84, 0.178, 0.138, 0.146], [1.04, 0.158, 0.122, 0.114], [1.18, 0.168, 0.126, 0.116], ...SHOULDERS],
    leg: 'trousers',
  },
  skater: {
    ...plain,
    body: [
      [0.7, 0.27, 0.222, 0.232],
      [0.8, 0.226, 0.182, 0.194],
      [0.94, 0.174, 0.132, 0.144],
      [1.06, 0.138, 0.105, 0.099],
      ...BODICE,
    ],
    pleats: [0.15, 9],
    sleeve: 0.05,
    cuff: 0.036,
    leg: 'tights',
  },
};

function piping(tailor: Tailor, hem: number) {
  if (!tailor.near) return tailor;
  return tailor.lay(
    between(hem, 1.44, 12).map((y) => ({ y, from: -0.05, to: 0.02 })),
    2,
    0.0075,
    DYES.trim,
    1
  );
}

function epaulettes(tailor: Tailor, dye: number) {
  for (const side of [1, -1]) {
    const heights = tailor.near ? [1.375, 1.4, 1.425, 1.45, 1.47] : [1.385, 1.465];
    tailor.lay(
      heights.map((y, r) => {
        const half = mix(0.4, 0.26, r / (heights.length - 1));
        return { y, from: side * (Math.PI / 2 + 0.1) - half, to: side * (Math.PI / 2 + 0.1) + half };
      }),
      4,
      0.011,
      dye,
      0.96
    );
  }
  return tailor;
}

function tails(tailor: Tailor) {
  if (tailor.sits) return tailor;
  const rows = tailor.near ? 7 : 4;
  const low = 0.52;
  for (const side of [1, -1]) {
    for (const lining of [false, true]) {
      const columns = 4;
      tailor.sculpt.sheet(
        rows,
        columns,
        (r, c) => {
          const y = mix(low, 1.0, r / (rows - 1));
          const across = c / (columns - 1);
          const open = 0.03 + 0.1 * smooth(0.95, low, y);
          const reach = mix(0.72, 1.42, smooth(low, 0.98, y));
          const round = mix(open, reach, side > 0 === lining ? across : 1 - across);
          const spot = tailor.surface(Math.PI - side * round, y, lining ? 0.004 : 0.012);
          const sway = 1 + 0.12 * smooth(0.95, low, y);
          return {
            x: spot.x * sway,
            y: y + 0.03 * across * smooth(0.7, low, y),
            z: spot.z * sway,
            tone: lining ? 0.55 : 0.94 + 0.06 * Math.sin(round * 9),
            dye: DYES.coat,
            pulls: tailor.hold(spot.x, y),
          };
        },
        false
      );
    }
  }
  return tailor;
}

function tulle(tailor: Tailor) {
  const columns = tailor.near ? 44 : 18;
  const layers = tailor.near ? 4 : 2;
  const profile = tailor.near ? [0, 0.4, 0.75, 1] : [0, 1];
  for (let layer = 0; layer < layers; layer++) {
    const reach = mix(0.5, 0.36, layer / (layers - 1));
    const droop = 0.035 + layer * 0.03;
    const rows = [...profile, ...[...profile].reverse()];
    tailor.sculpt.sheet(rows.length, columns, (r, c) => {
      const [out, under] = [rows[r], r >= profile.length];
      const angle = (c / columns) * Math.PI * 2;
      const frill = Math.sin(c * 2.6 + layer * 2) * 0.6 + Math.sin(c * 1.7 + 1) * 0.4;
      const far = mix(0.128, reach * (1 + 0.035 * frill), out);
      return {
        x: Math.sin(angle) * far,
        y: 0.985 - layer * 0.012 - droop * out ** 1.6 + 0.02 * frill * out ** 2 - (under ? 0.004 : 0),
        z: Math.cos(angle) * far * 0.97 - 0.006,
        tone: (under ? 0.7 : 0.96) + 0.1 * frill * out - layer * 0.05 + 0.08 * out,
        dye: DYES.trim,
        pulls: [[PELVIS, 1]],
      };
    });
  }
  return tailor;
}

const STRAP: Record<Grain, readonly (readonly [y: number, round: number])[]> = {
  near: [
    [1.285, 0.6],
    [1.35, 0.7],
    [1.4, 0.9],
    [1.432, 1.3],
    [1.436, 1.85],
    [1.405, 2.25],
    [1.35, 2.42],
    [1.285, 2.5],
  ],
  far: [
    [1.285, 0.6],
    [1.395, 0.88],
    [1.436, 1.55],
    [1.395, 2.28],
    [1.285, 2.5],
  ],
};

function straps(tailor: Tailor, dye: number) {
  const path = STRAP[tailor.near ? 'near' : 'far'];
  const [half, round] = [0.0095, 0.12];
  for (const side of [1, -1]) {
    tailor.sculpt.sheet(
      path.length,
      2,
      (r, c) => {
        const [before, [y, angle], after] = [path[Math.max(0, r - 1)], path[r], path[Math.min(path.length - 1, r + 1)]];
        const [climb, turn] = [after[0] - before[0], side * (after[1] - before[1]) * round];
        const aside = ((c * 2 - 1) * half) / Math.hypot(climb, turn);
        const spot = tailor.surface(side * angle + (climb * aside) / round, y - turn * aside, 0.003);
        return { ...spot, tone: 1, dye, pulls: tailor.hold(spot.x, spot.y) };
      },
      false
    );
  }
  return tailor;
}

function apron(tailor: Tailor) {
  const rows = tailor.near ? 7 : 4;
  return tailor
    .lay(
      between(0.4, 1.02, rows).map((y) => {
        const wide = mix(1.18, 1.0, smooth(0.5, 1, y));
        return { y, from: -wide, to: wide };
      }),
      tailor.near ? 8 : 5,
      0.016,
      DYES.trim,
      0.98
    )
    .belt(1.0, 0.03, DYES.trim, 0.9);
}

function flounces(tailor: Tailor) {
  const columns = tailor.near ? 22 : 9;
  const tiers = [0.78, 0.66, 0.54, 0.42, 0.3, 0.2];
  for (const [i, side] of [1, -1].entries()) {
    for (const [tier, top] of tiers.entries()) {
      const girth = 0.088 - 0.016 * smooth(0.7, 0.3, top) + 0.01 * hill(top, 0.2, 0.06);
      const rows = [
        [top, girth * 0.96, 0.7],
        [top - 0.05, girth + 0.022, 1],
        [top - 0.15, girth + 0.036, 0.92],
        [top - 0.13, girth + 0.012, 0.35],
      ] as const;
      tailor.sculpt.sheet(rows.length, columns, (r, c) => {
        const [y, wide, tone] = rows[r];
        const angle = (c / columns) * Math.PI * 2;
        const cut = r >= 2 && c % 2 ? 0.032 : 0;
        return {
          x: side * 0.09 + Math.sin(angle) * wide,
          y: y + cut,
          z: Math.cos(angle) * wide * 1.06 - 0.004,
          tone: tone * (c % 2 ? 0.82 : 1.05),
          dye: tier % 2 ? DYES.trim : DYES.legs,
          ...onLeg(y, i * RIGHT),
        };
      });
    }
  }
  return tailor;
}

const COSTUMERS: Record<Costume, (tailor: Tailor) => Tailor> = {
  tunic: (tailor) =>
    piping(epaulettes(tailor.trunk(), DYES.shirt), 0.8)
      .collar()
      .belt(1.0, 0.052, DYES.trim, 1)
      .sleeves()
      .cuffs(0.972, DYES.shirt)
      .legs()
      .stripe(DYES.coat, 0.9),
  tails: (tailor) =>
    tails(tailor.trunk().front()).collar().sleeves().cuffs(0.905, DYES.shirt, 1, 0.002).hands().legs().shoes(),
  tutu: (tailor) =>
    straps(tulle(tailor.trunk(1.3)), DYES.coat)
      .belt(1.04, 0.022, DYES.trim, 1)
      .arms()
      .hands()
      .legs(false)
      .shoes(false),
  gown: (tailor) => straps(tailor.trunk(1.3), DYES.coat).belt(1.05, 0.03, DYES.trim, 1).arms().hands(),
  tee: (tailor) => tailor.trunk().collar().sleeves(1.2).hands().legs().shoes(),
  waistcoat: (tailor) => apron(tailor.trunk().front()).collar().sleeves(undefined, DYES.shirt).hands().legs().shoes(),
  fringes: (tailor) => flounces(tailor.trunk().collar().sleeves(1.2).hands().legs()),
  skater: (tailor) => tailor.trunk().belt(1.045, 0.026, DYES.trim, 1).collar().sleeves().hands().legs().shoes(),
};

export const isCostume = (cut: string): cut is Costume => cut in COSTUMERS;

export function costumeBody(costume: Costume, grain: Grain, sits = false): THREE.BufferGeometry {
  const pattern = sits ? forSitting(PATTERNS[costume]) : PATTERNS[costume];
  return COSTUMERS[costume](new Tailor(pattern, grain)).neck().sculpt.finish(true);
}
