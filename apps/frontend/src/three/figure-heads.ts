import type * as THREE from 'three';
import { around, type Grain, hill, mix, Sculpt, type Station, smooth, station, type Tone } from './figure-sculpt';

/** Heights are measured from the top of the neck, where a head turns. */
export const SKULL: readonly Station[] = [
  [-0.05, 0.024, 0.052, -0.012],
  [-0.043, 0.041, 0.075, 0.016],
  [-0.03, 0.05, 0.084, 0.044],
  [-0.008, 0.059, 0.087, 0.062],
  [0.014, 0.065, 0.088, 0.074],
  [0.04, 0.07, 0.087, 0.086],
  [0.068, 0.074, 0.087, 0.096],
  [0.095, 0.0765, 0.09, 0.103],
  [0.125, 0.077, 0.088, 0.105],
  [0.152, 0.071, 0.077, 0.098],
  [0.174, 0.057, 0.055, 0.078],
  [0.189, 0.035, 0.027, 0.048],
  [0.196, 0.004, 0.0, 0.012],
];

export const EYES = { apart: 0.0315, up: 0.07 } as const;
export const CROWN = 0.196;

export function relief(x: number, y: number) {
  const wide = Math.abs(x);
  const bridge = smooth(0.09, 0.036, y);
  const nose =
    (0.004 + 0.02 * bridge) *
    smooth(0.024, 0.034, y) *
    smooth(0.104, 0.082, y) *
    Math.exp(-((wide / mix(0.0075, 0.0125, bridge)) ** 2));
  const wings = 0.007 * hill(wide, 0.013, 0.006) * hill(y, 0.036, 0.008);
  const socket = -0.0095 * hill(wide, 0.031, 0.016) * hill(y, 0.071, 0.012);
  const brow = 0.004 * smooth(0.062, 0.03, wide) * hill(y, 0.09, 0.009);
  const cheek = 0.0045 * hill(wide, 0.047, 0.015) * hill(y, 0.05, 0.014);
  const hollow = -0.004 * hill(wide, 0.05, 0.014) * hill(y, 0.012, 0.018);
  const lips = 0.0045 * hill(wide, 0, 0.021) * (hill(y, 0.0165, 0.0045) + hill(y, 0.0065, 0.005));
  const seam = -0.0025 * hill(wide, 0, 0.022) * hill(y, 0.0115, 0.0025);
  const under = -0.004 * hill(wide, 0, 0.024) * hill(y, -0.006, 0.006);
  const chin = 0.006 * hill(wide, 0, 0.02) * hill(y, -0.026, 0.012);
  return nose + wings + socket + brow + cheek + hollow + lips + seam + under + chin;
}

export function complexion(x: number, y: number, front: number): [number, number, number] {
  const wide = Math.abs(x);
  const face = smooth(0.2, 0.7, front);
  const shadow =
    0.3 * hill(wide, 0.03, 0.017) * hill(y, 0.0745, 0.011) * face +
    0.26 * hill(wide, 0, 0.017) * hill(y, 0.026, 0.006) * face +
    0.16 * hill(wide, 0, 0.022) * hill(y, -0.006, 0.007) * face +
    0.3 * smooth(-0.028, -0.046, y);
  const lips = hill(wide, 0, 0.0215) * smooth(0.0, 0.004, y) * smooth(0.023, 0.018, y) * face;
  const line = 0.3 * hill(wide, 0, 0.021) * hill(y, 0.0115, 0.0032) * face;
  const flush =
    (0.07 * hill(wide, 0.046, 0.018) * hill(y, 0.042, 0.018) + 0.1 * hill(wide, 0, 0.014) * hill(y, 0.038, 0.01)) *
    face;
  const light = 1 - shadow - line;
  return [light * (1 + flush * 0.3), light * (1 - flush - lips * 0.2), light * (1 - flush - lips * 0.18)];
}

const turnOf = (c: number, columns: number, crowd: number) => {
  const even = (c / columns) * Math.PI * 2;
  return even - crowd * Math.sin(even);
};

export function skullPoint(angle: number, y: number, out = 0): [x: number, y: number, z: number] {
  const [x, z] = around(station(SKULL, y), angle, 0.92);
  const size = Math.hypot(x, z) || 1;
  return [x * (1 + out / size), y, z * (1 + out / size)];
}

interface HeadPlan {
  rows: readonly number[];
  columns: number;
}

const PLANS: Record<Grain, HeadPlan> = {
  near: {
    rows: [
      -0.05, -0.041, -0.027, -0.008, 0.006, 0.0115, 0.018, 0.027, 0.037, 0.048, 0.06, 0.071, 0.082, 0.093, 0.112, 0.145,
      0.176, 0.196,
    ],
    columns: 20,
  },
  far: { rows: [-0.048, -0.03, 0.008, 0.028, 0.04, 0.071, 0.092, 0.145, 0.196], columns: 12 },
};

function sculptHead(sculpt: Sculpt, { rows, columns }: HeadPlan) {
  return sculpt.sheet(rows.length, columns, (r, c) => {
    const y = rows[r];
    const angle = turnOf(c, columns, 0.42);
    const [x, , z] = skullPoint(angle, y);
    const front = Math.cos(angle);
    const out = front > 0 ? relief(x, y) * smooth(0.1, 0.6, front) : 0;
    return { x, y, z: z + out, tone: complexion(x, y, front) };
  });
}

export function ears(sculpt: Sculpt, grain: Grain) {
  const [rows, columns] = grain === 'near' ? [5, 7] : [3, 4];
  for (const side of [-1, 1]) {
    sculpt.sheet(rows, columns, (r, c) => {
      const up = r / (rows - 1) - 0.5;
      const turn = (c / columns) * Math.PI * 2;
      const full = Math.sqrt(Math.max(0.02, 1 - (up * 1.9) ** 2));
      const depth = Math.cos(turn) * mix(0.011, 0.018, up + 0.5) * full;
      const flare = Math.sin(turn) * side;
      return {
        x: side * (0.0755 + 0.006 * full + Math.max(0, -depth) * 0.4) + side * flare * 0.0065 * full,
        y: 0.066 + up * 0.062,
        z: -0.004 + depth - up * 0.008,
        tone: [0.95 - 0.3 * hill(flare, 1, 0.45) * full, 0.8 - 0.3 * hill(flare, 1, 0.45) * full, 0.76],
      };
    });
  }
  return sculpt;
}

function features(sculpt: Sculpt, near: boolean) {
  for (const side of [-1, 1]) {
    const patch = (columns: number, at: (u: number, v: number) => { x: number; y: number; out: number }, tone: Tone) =>
      sculpt.sheet(
        2,
        columns,
        (r, c) => {
          const { x, y, out } = at((c / (columns - 1)) * 2 - 1, r);
          const angle = Math.asin(Math.min(1, x / station(SKULL, y)[1]) ** (1 / 0.92)) * side;
          const [px, , pz] = skullPoint(angle, y);
          return { x: px, y, z: pz + relief(px, y) + out, tone };
        },
        false
      );
    patch(
      near ? 5 : 3,
      (u, v) => ({
        x: EYES.apart + u * side * 0.0125,
        y: EYES.up + (v - 0.5) * 0.0105 * (1 - u * u * 0.85) - 0.001,
        out: 0.0028,
      }),
      0.13
    );
    patch(
      near ? 4 : 3,
      (u, v) => ({
        x: 0.033 + u * side * 0.0185,
        y: 0.0895 - u * u * 0.003 + u * 0.0015 + v * 0.0052 * (1 - 0.4 * u),
        out: 0.0032,
      }),
      0.36
    );
  }
}

export function figureHead(grain: Grain): THREE.BufferGeometry {
  const sculpt = new Sculpt();
  sculptHead(sculpt, PLANS[grain]);
  ears(sculpt, grain);
  features(sculpt, grain === 'near');
  return sculpt.finish();
}

interface Cap {
  hem: (angle: number) => number;
  thick: (angle: number, down: number) => number;
  strands: number;
  tuck?: (angle: number, down: number) => number;
}

function shell(sculpt: Sculpt, grain: Grain, { hem, thick, strands, tuck }: Cap) {
  const [rows, columns] = grain === 'near' ? [9, 22] : [5, 11];
  return sculpt.sheet(rows + 1, columns, (r, c) => {
    const angle = (c / columns) * Math.PI * 2;
    const down = Math.min(1, r / (rows - 1));
    const low = hem(angle);
    const y = mix(CROWN, low, Math.sin((down * Math.PI) / 2) ** 1.15 * 0.55 + down * 0.45);
    const lock = Math.sin(angle * strands + down * 2.2) * Math.sin(angle * (strands * 0.37) + 1.3);
    const under = r === rows;
    const full = mix(thick(Math.PI / 2, 0), thick(angle, down), smooth(0, 0.35, down));
    const out = under ? 0.001 : full * (1 + 0.2 * lock * smooth(0.05, 0.4, down));
    const [x, , z] = skullPoint(angle, Math.max(y, 0.02), out);
    const rise = (1 - smooth(0, 0.45, down)) * thick(Math.PI / 2, 0);
    const pull = tuck?.(angle, down) ?? 1;
    return {
      x: x * pull,
      y: y + rise + (under ? 0.004 : 0),
      z: z * pull,
      tone: under ? 0.4 : 0.92 + 0.26 * lock - 0.24 * smooth(0.75, 1, down) + 0.14 * hill(down, 0.35, 0.16),
    };
  });
}

const facing = (angle: number) => Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)));

const cropHem = (angle: number) => {
  const a = facing(angle);
  const front = mix(0.143, 0.118, smooth(0.35, 0.95, a));
  const burn = mix(front, 0.052, smooth(1.02, 1.32, a));
  const ear = burn + 0.05 * hill(a, 1.72, 0.17);
  return mix(ear, 0.004, smooth(1.75, 2.35, a));
};

const tiedHem = (angle: number) => {
  const a = facing(angle);
  return mix(0.146, mix(0.075, 0.012, smooth(1.9, 2.6, a)), smooth(0.45, 1.35, a));
};

const curtain = (low: number, open: number) => (angle: number) => {
  const a = facing(angle);
  return mix(0.14 - 0.02 * smooth(0.2, 0.8, a), low, smooth(open, open + 0.32, a));
};

export function crop(grain: Grain) {
  return shell(new Sculpt(), grain, {
    hem: cropHem,
    thick: (angle, down) => {
      const a = facing(angle);
      const top = 0.02 + 0.012 * hill(a, 0.3, 0.9) + 0.004 * Math.sin(angle);
      return mix(top, 0.0045, smooth(0.35, 0.95, down));
    },
    strands: 13,
  }).finish();
}

export function bob(grain: Grain) {
  return shell(new Sculpt(), grain, {
    hem: curtain(-0.045, 0.82),
    thick: (angle, down) => {
      const a = facing(angle);
      return (
        mix(0.016, mix(0.006, 0.026, smooth(0.7, 1.3, a)), smooth(0.2, 0.85, down)) + 0.004 * Math.sin(angle + 0.6)
      );
    },
    tuck: (angle, down) => 1 - 0.05 * smooth(0.85, 1, down) * smooth(1, 2, facing(angle)),
    strands: 15,
  }).finish();
}

export function long(grain: Grain) {
  return shell(new Sculpt(), grain, {
    hem: (angle) => curtain(-0.15, 0.85)(angle) + 0.05 * hill(facing(angle), 1.3, 0.35) + 0.012 * Math.sin(angle * 5),
    thick: (angle, down) => mix(0.015, 0.03, smooth(0.3, 0.8, down)) * smooth(0.5, 1.2, facing(angle)) + 0.007,
    tuck: (angle, down) => 1 + 0.1 * smooth(0.65, 1, down) * smooth(1.4, 2.4, facing(angle)),
    strands: 13,
  }).finish();
}

export function bun(grain: Grain) {
  const sculpt = shell(new Sculpt(), grain, {
    hem: tiedHem,
    thick: (_, down) => mix(0.013, 0.004, smooth(0.4, 1, down)),
    strands: 17,
  });
  const [columns, rows] = grain === 'near' ? [10, 7] : [6, 4];
  return sculpt.ball(0, 0.13, -0.135, 0.042, 0.04, 0.036, columns, rows, 0.94).finish();
}

export function tail(grain: Grain) {
  const sculpt = shell(new Sculpt(), grain, {
    hem: tiedHem,
    thick: (_, down) => mix(0.013, 0.004, smooth(0.4, 1, down)),
    strands: 17,
  });
  const drop: readonly (readonly [number, number, number])[] = [
    [0.13, -0.1, 0.016],
    [0.138, -0.135, 0.022],
    [0.1, -0.158, 0.029],
    [0.04, -0.158, 0.03],
    [-0.03, -0.145, 0.024],
    [-0.09, -0.135, 0.006],
  ];
  return sculpt
    .tube(
      drop.map(([y, z, wide], i) => ({ at: [0, y, z] as const, rx: wide, ry: wide * 0.8, tone: i % 2 ? 1.05 : 0.88 })),
      grain === 'near' ? 8 : 5
    )
    .finish();
}

export function curls(grain: Grain) {
  const sculpt = new Sculpt();
  const [rows, columns] = grain === 'near' ? [10, 20] : [5, 10];
  return sculpt
    .sheet(rows + 1, columns, (r, c) => {
      const angle = (c / columns) * Math.PI * 2;
      const down = Math.min(1, r / (rows - 1));
      const y = mix(CROWN, cropHem(angle) - 0.02 * smooth(1, 2, facing(angle)), down ** 0.9);
      const lump = Math.sin(angle * 7 + r * 2.4) * Math.cos(r * 1.9 + Math.sin(angle * 5));
      const under = r === rows;
      const out = under ? 0.001 : (0.036 - 0.018 * down ** 3) * (1 + 0.22 * lump);
      const [x, , z] = skullPoint(angle, y, out);
      return { x, y: y + (under ? 0.004 : 0.034 * (1 - down) ** 0.7), z, tone: under ? 0.4 : 0.92 + 0.3 * lump };
    })
    .finish();
}

export function beard(grain: Grain) {
  const [rows, columns] = grain === 'near' ? [6, 13] : [4, 7];
  return new Sculpt()
    .sheet(
      rows,
      columns,
      (r, c) => {
        const across = (c / (columns - 1)) * 2 - 1;
        const angle = across * 1.32;
        const up = r / (rows - 1);
        const top = mix(0.024, 0.06, smooth(0.55, 1, Math.abs(across))) - 0.006 * hill(across, 0, 0.12);
        const y = mix(-0.058, top, up);
        const [x, , z] = skullPoint(
          angle,
          Math.max(y, -0.044),
          0.001 + 0.011 * Math.sin(Math.PI * Math.min(1, up * 1.02))
        );
        const mouth = hill(across, 0, 0.17) * hill(y, 0.01, 0.006);
        return {
          x,
          y,
          z: z + Math.max(0, relief(x, Math.max(y, -0.04))) * 0.6 - 0.01 * mouth,
          tone: 0.9 + 0.12 * Math.sin(c * 2.3 + r) - 0.35 * mouth,
        };
      },
      false
    )
    .finish();
}
