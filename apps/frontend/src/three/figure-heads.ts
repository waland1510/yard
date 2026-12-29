import type * as THREE from 'three';
import { IRIS, OWN } from './figure-cloth';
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

export function complexion(x: number, y: number, front: number, mouth = 1): [number, number, number] {
  const wide = Math.abs(x);
  const face = smooth(0.2, 0.7, front);
  const shadow =
    0.3 * hill(wide, 0.03, 0.017) * hill(y, 0.0745, 0.011) * face +
    0.26 * hill(wide, 0, mix(0.011, 0.017, mouth)) * hill(y, 0.026, 0.006) * face +
    0.16 * hill(wide, 0, 0.022) * hill(y, -0.006, 0.007) * face +
    0.3 * smooth(-0.028, -0.046, y);
  const lips = hill(wide, 0, 0.0215) * smooth(0.0, 0.004, y) * smooth(0.023, 0.018, y) * face * mouth;
  const line = 0.3 * hill(wide, 0, 0.021) * hill(y, 0.0115, 0.0032) * face * mouth;
  const flush =
    (0.07 * hill(wide, 0.046, 0.018) * hill(y, 0.042, 0.018) + 0.1 * hill(wide, 0, 0.014) * hill(y, 0.038, 0.01)) *
    face;
  const light = 1 - shadow - line;
  return [light * (1 + flush * 0.3), light * (1 - flush - lips * 0.2), light * (1 - flush - lips * 0.18)];
}

const CROWDING = 0.42;

const turnOf = (c: number, columns: number) => {
  const even = (c / columns) * Math.PI * 2;
  const angle = even - CROWDING * Math.sin(even);
  return angle > Math.PI ? angle - Math.PI * 2 : angle;
};

export function skullPoint(angle: number, y: number, out = 0): [x: number, y: number, z: number] {
  const [x, z] = around(station(SKULL, y), angle, 0.92);
  const size = Math.hypot(x, z) || 1;
  return [x * (1 + out / size), y, z * (1 + out / size)];
}

interface HeadPlan {
  rows: readonly number[];
  columns: number;
  whole: readonly number[];
}

const PLANS: Record<Grain, HeadPlan> = {
  near: {
    rows: [
      -0.05, -0.041, -0.027, -0.01, 0.002, 0.0115, 0.02, 0.0275, 0.036, 0.047, 0.058, 0.069, 0.08, 0.092, 0.112, 0.145,
      0.176, 0.196,
    ],
    columns: 20,
    whole: [0, 2, 5, 9, 13, 15, 16, 17],
  },
  far: {
    rows: [-0.048, -0.03, 0.008, 0.028, 0.04, 0.071, 0.094, 0.158, 0.196],
    columns: 12,
    whole: [0, 1, 2, 4, 6, 7, 8],
  },
};

function sculptHead(sculpt: Sculpt, { rows, columns, whole }: HeadPlan) {
  const behind = rows.map((_, r) => rows[Math.max(...whole.filter((row) => row <= r))]);
  return sculpt.sheet(rows.length, columns, (r, c) => {
    const even = turnOf(c, columns);
    const y = Math.cos(even) < -0.2 ? behind[r] : rows[r];
    const besideTheNose = c === 1 || c === columns - 1;
    const angle = besideTheNose ? even * (1 - 0.34 * hill(y, 0.056, 0.032)) : even;
    const [x, , z] = skullPoint(angle, y);
    const front = Math.cos(angle);
    const out = front > 0 ? relief(x, y) * smooth(0.1, 0.6, front) : 0;
    return { x, y, z: z + out, tone: complexion(x, y, front, 0) };
  });
}

const EAR: Record<Grain, readonly (readonly [size: number, out: number, tone: number])[]> = {
  near: [
    [0.62, -0.012, 0.8],
    [1, -0.003, 0.9],
    [1.02, 0.0022, 1.02],
    [0.74, -0.0002, 0.84],
    [0, -0.005, 0.5],
  ],
  far: [
    [1, -0.006, 0.9],
    [1, 0.002, 1],
    [0, -0.002, 0.66],
  ],
};

export function ears(sculpt: Sculpt, grain: Grain) {
  const [rings, columns] = [EAR[grain], grain === 'near' ? 10 : 6];
  for (const side of [-1, 1]) {
    sculpt.sheet(rings.length, columns, (r, c) => {
      const [size, out, tone] = rings[r];
      const angle = (c / columns) * Math.PI * 2;
      const [ahead, up] = [Math.cos(angle) * size + 0.12 * (1 - size), Math.sin(angle) * size];
      const wide = mix(0.0095, 0.0175, smooth(-1, 0.3, up));
      return {
        x: side * (0.0755 + 0.0055 * (1 - ahead) + out),
        y: 0.065 + up * 0.031,
        z: -0.007 + ahead * wide - up * 0.006,
        tone: [tone, tone * 0.86, tone * 0.82],
      };
    });
  }
  return sculpt;
}

function onFace(x: number, y: number, out: number) {
  const angle = Math.asin(Math.min(1, Math.abs(x) / station(SKULL, y)[1]) ** (1 / 0.92)) * Math.sign(x);
  const [px, , pz] = skullPoint(angle, y);
  return { x: px, y, z: pz + relief(px, y) + out };
}

const spread = (c: number, columns: number) => (c / (columns - 1)) * 2 - 1;

const upperLid = (u: number, outer: number) => 0.0061 * (1 - Math.abs(u) ** 2.3) + 0.0011 * u * outer;
const lowerLid = (u: number, outer: number) => -0.0045 * (1 - Math.abs(u) ** 2.2) + 0.0011 * u * outer;
const EYE = 0.0136;
const EYE_LINE = EYES.up - 0.0008;

type Lip = readonly [middle: number, corner: number, out: number, tone: Tone];
const LIPS: Record<Grain, readonly Lip[]> = {
  near: [
    [-0.0088, -0.0014, 0.0002, [0.92, 0.8, 0.76]],
    [-0.0048, -0.0007, 0.0021, [0.95, 0.68, 0.63]],
    [0, 0, 0.0006, [0.34, 0.16, 0.15]],
    [0.0037, 0.0004, 0.0018, [0.8, 0.52, 0.49]],
    [0.0074, 0.001, 0.0002, [0.9, 0.78, 0.74]],
  ],
  far: [
    [-0.0078, -0.0012, 0.0042, [0.94, 0.72, 0.68]],
    [-0.0011, -0.0007, 0.0044, [0.42, 0.22, 0.2]],
    [0.0011, 0.0007, 0.0044, [0.42, 0.22, 0.2]],
    [0.0068, 0.0012, 0.0042, [0.86, 0.66, 0.62]],
  ],
};

function mouth(sculpt: Sculpt, grain: Grain) {
  const [lips, columns] = [LIPS[grain], grain === 'near' ? 7 : 3];
  sculpt.sheet(
    lips.length,
    columns,
    (r, c) => {
      const [middle, corner, out, tone] = lips[r];
      const u = spread(c, columns);
      const bow = r === lips.length - 1 ? 0.0009 * (hill(Math.abs(u), 0.33, 0.2) - hill(u, 0, 0.16)) : 0;
      const y = 0.0112 + mix(middle, corner, u * u) + bow + 0.0019 * u * u;
      return { ...onFace(u * 0.0225, y, out), tone };
    },
    false
  );
}

const BROW: Tone = [0.32, 0.26, 0.23];

function features(sculpt: Sculpt, grain: Grain) {
  const near = grain === 'near';
  const columns = near ? 5 : 3;
  for (const side of [-1, 1]) {
    const patch = (rows: number, at: (u: number, r: number) => { x: number; y: number; out: number; tone: Tone }) =>
      sculpt.sheet(
        rows,
        columns,
        (r, c) => {
          const { x, y, out, tone } = at(spread(c, columns), r);
          return { ...onFace(x, y, out), tone };
        },
        false
      );
    const middle = side * EYES.apart;
    patch(2, (u, r) => ({
      x: middle + u * (EYE + 0.0014),
      y: EYE_LINE + (r === 1 ? upperLid(u, side) * 1.18 + 0.0008 : lowerLid(u, side) * 1.14 - 0.0003),
      out: 0.0026,
      tone: r === 1 ? 0.07 : 0.24,
    }));
    if (near)
      patch(3, (u, r) => ({
        x: middle + u * (EYE + 0.0018),
        y: EYE_LINE + [upperLid(u, side) + 0.0007, upperLid(u, side) + 0.0036, upperLid(u, side) * 0.5 + 0.0092][r],
        out: [0.0067, 0.0062, 0.0004][r],
        tone: [0.62, 1.02, 0.78][r],
      }));
    patch(2, (u, r) => {
      const outer = (u * side + 1) / 2;
      return {
        x: side * 0.0322 + u * 0.0205,
        y: 0.0888 + 0.0034 * Math.sin(Math.PI * (0.18 + outer * 0.72)) + (r - 0.5) * mix(0.0066, 0.0024, outer),
        out: 0.0034,
        tone: BROW,
      };
    });
  }
  mouth(sculpt, grain);
}

const HAZEL: Tone = [0.24, 0.12, 0.055];

interface Paint {
  plain: (tone: Tone) => Tone;
  iris: Tone;
}

function eyes(sculpt: Sculpt, grain: Grain, { plain, iris }: Paint) {
  const near = grain === 'near';
  const pupil = plain([0.012, 0.012, 0.014]);
  const rings: readonly (readonly [size: number, tone: Tone])[] = near
    ? [
        [0, pupil],
        [0.0027, pupil],
        [0.0028, iris],
        [0.0058, iris],
      ]
    : [
        [0, pupil],
        [0.0056, iris],
      ];
  const [wide, round] = near ? [5, 9] : [3, 5];
  for (const side of [-1, 1]) {
    const lay = (u: number, dy: number, out: number, tone: Tone) => {
      const y = Math.min(upperLid(u, side), Math.max(lowerLid(u, side), dy));
      return { ...onFace(side * EYES.apart + u * EYE, EYE_LINE + y, out), tone };
    };
    sculpt.sheet(
      2,
      wide,
      (r, c) => {
        const u = spread(c, wide);
        return r === 1 ? lay(u, 1, 0.0036, plain([0.4, 0.38, 0.37])) : lay(u, -1, 0.0036, plain([0.8, 0.77, 0.73]));
      },
      false
    );
    sculpt.sheet(
      rings.length,
      round,
      (r, c) => {
        const angle = (c / (round - 1)) * Math.PI * 2;
        const [size, tone] = rings[r];
        return lay((Math.sin(angle) * size) / EYE, 0.0006 + Math.cos(angle) * size, 0.0052, tone);
      },
      false
    );
    const glint = plain([2.4, 2.4, 2.4]);
    sculpt.sheet(2, 2, (r, c) => lay((0.0008 + c * 0.0017) / EYE, 0.0016 + r * 0.0017, 0.006, glint), false);
  }
  return sculpt;
}

export const figureEyes = (grain: Grain): THREE.BufferGeometry =>
  eyes(new Sculpt(), grain, { plain: (tone) => tone, iris: HAZEL }).finish();

function face(grain: Grain) {
  const sculpt = new Sculpt();
  sculptHead(sculpt, PLANS[grain]);
  ears(sculpt, grain);
  features(sculpt, grain);
  return sculpt;
}

export const figureHead = (grain: Grain): THREE.BufferGeometry => face(grain).finish();

export const FACE = {
  name: 'head',
  model: (grain: Grain): THREE.BufferGeometry =>
    eyes(face(grain), grain, {
      plain: (tone) => {
        const [r, g, b] = typeof tone === 'number' ? [tone, tone, tone] : tone;
        return [r + OWN, g + OWN, b + OWN];
      },
      iris: [IRIS + 1, IRIS + 1, IRIS + 1],
    }).finish(),
};

interface Cap {
  hem: (angle: number) => number;
  thick: (angle: number, down: number) => number;
  loose?: number;
  tuck?: (angle: number, down: number) => number;
}

const SHELLS: Record<Grain, { rows: number; spare: number }> = {
  near: { rows: 8, spare: 0 },
  far: { rows: 4, spare: 0.005 },
};

const fall = (r: number, rows: number, height: number) => {
  const down = Math.min(1, r / (rows - 1));
  if (rows > 4) return Math.sin((down * Math.PI) / 2) ** 1.15 * 0.55 + down * 0.45;
  return r === 0 ? 0 : mix(Math.min(0.4, 0.052 / height), 1, Math.min(1, (r - 1) / (rows - 2)));
};

const PARTING = { x: 0, z: -0.014 };

/** Its columns must stand where those of the head are, or skin shows between them. */
function shell(sculpt: Sculpt, grain: Grain, { hem, thick, loose = 0.1, tuck }: Cap) {
  const { rows, spare } = SHELLS[grain];
  const { columns } = PLANS[grain];
  const top = thick(Math.PI / 2, 0);
  return sculpt.sheet(rows + 1, columns, (r, c) => {
    const angle = turnOf(c, columns);
    if (r === 0) return { ...PARTING, y: CROWN + top + spare, tone: 0.96 };
    const down = Math.min(1, r / (rows - 1));
    const y = mix(CROWN, hem(angle), fall(r, rows, CROWN - hem(angle)));
    const lock = 0.6 * Math.sin(angle * 5 + down * 2.4) + 0.4 * Math.sin(angle * 3 - down * 3.1 + 1.3);
    const under = r === rows;
    const full = mix(top, thick(angle, down), smooth(0, 0.35, down)) + spare;
    const out = under ? 0.001 : full * (1 + loose * lock * smooth(0.05, 0.4, down));
    const [x, , z] = skullPoint(angle, Math.max(y, 0.02), out);
    const rise = (1 - smooth(0, 0.45, down)) * (top + spare);
    const pull = tuck?.(angle, down) ?? 1;
    const strand = 0.13 * Math.sin((c % columns) * 2.4) * smooth(0.05, 0.4, down);
    return {
      x: x * pull,
      y: y + rise + (under ? 0.004 : 0),
      z: z * pull,
      tone: under
        ? 0.4
        : 0.96 + strand + 0.6 * loose * lock - 0.14 * smooth(0.75, 1, down) + 0.1 * hill(down, 0.35, 0.16),
    };
  });
}

const facing = (angle: number) => Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)));

const cropHem = (angle: number) => {
  const a = facing(angle);
  const front = mix(0.147, 0.12, smooth(0.45, 1.0, a)) + 0.004 * hill(a, 0.5, 0.22);
  const burn = mix(front, 0.056, smooth(1.0, 1.36, a));
  const ear = mix(burn, 0.1, hill(a, 1.66, 0.24));
  return mix(ear, 0.008, smooth(1.85, 2.3, a));
};

const tiedHem = (angle: number) => {
  const a = facing(angle);
  return mix(0.147, mix(0.082, 0.014, smooth(1.9, 2.6, a)), smooth(0.45, 1.35, a));
};

const curtain = (low: number, open: number) => (angle: number) => {
  const a = facing(angle);
  return mix(0.142 - 0.02 * smooth(0.2, 0.8, a), low, smooth(open, open + 0.32, a));
};

export function crop(grain: Grain) {
  return shell(new Sculpt(), grain, {
    hem: cropHem,
    thick: (angle, down) => {
      const a = facing(angle);
      const crown = 0.018 + 0.006 * hill(a, 0.3, 0.9) + 0.004 * Math.sin(angle);
      const edge = mix(0.0115, 0.0042, smooth(0.3, 1.1, a));
      return mix(crown, edge, smooth(0.35, 1, down));
    },
  }).finish();
}

export function bob(grain: Grain) {
  return shell(new Sculpt(), grain, {
    hem: (angle) => {
      const a = facing(angle);
      const strands = 0.013 * Math.sin(angle * 7 + 0.8) * smooth(1, 1.4, a);
      return curtain(-0.045, 0.82)(angle) + 0.016 * hill(a, 1.15, 0.35) + strands;
    },
    thick: (angle, down) => {
      const a = facing(angle);
      return mix(0.016, mix(0.007, 0.027, smooth(0.7, 1.2, a)), smooth(0.2, 0.7, down)) + 0.003 * Math.sin(angle + 0.6);
    },
    tuck: (angle, down) => 1 - 0.17 * smooth(0.72, 1.04, down) * smooth(0.9, 1.7, facing(angle)),
    loose: 0.17,
  }).finish();
}

export function long(grain: Grain) {
  return shell(new Sculpt(), grain, {
    hem: (angle) =>
      curtain(-0.15, 0.85)(angle) + 0.05 * hill(facing(angle), 1.3, 0.35) + 0.02 * Math.sin(angle * 5 + 0.5),
    thick: (angle, down) => mix(0.015, 0.031, smooth(0.25, 0.7, down)) * smooth(0.45, 1.1, facing(angle)) + 0.007,
    tuck: (angle, down) =>
      1 + (0.1 * smooth(0.6, 0.86, down) - 0.16 * smooth(0.84, 1.02, down)) * smooth(1.4, 2.4, facing(angle)),
    loose: 0.2,
  }).finish();
}

const tied = (grain: Grain) =>
  shell(new Sculpt(), grain, {
    hem: tiedHem,
    thick: (_, down) => mix(0.013, 0.0045, smooth(0.4, 1, down)),
    loose: 0.06,
  });

export function bun(grain: Grain) {
  const [columns, rows] = grain === 'near' ? [10, 6] : [6, 4];
  return tied(grain).ball(0, 0.13, -0.137, 0.043, 0.041, 0.037, columns, rows, 0.94).finish();
}

export function tail(grain: Grain) {
  const near = grain === 'near';
  const drop: readonly (readonly [y: number, z: number, wide: number, tone: number])[] = [
    [0.128, -0.098, 0.019, 0.9],
    [0.132, -0.118, 0.0135, 0.42],
    [0.131, -0.126, 0.0135, 0.42],
    [0.126, -0.139, 0.024, 1.02],
    [0.092, -0.161, 0.031, 0.96],
    [0.035, -0.161, 0.031, 1.03],
    [-0.035, -0.148, 0.023, 0.95],
    [-0.09, -0.138, 0.003, 0.9],
  ];
  return tied(grain)
    .tube(
      (near ? drop : drop.filter((_, i) => i !== 1 && i !== 3 && i !== 5)).map(([y, z, wide, tone]) => ({
        at: [0, y, z] as const,
        rx: wide,
        ry: wide * 0.8,
        tone,
      })),
      near ? 8 : 5
    )
    .finish();
}

export function curls(grain: Grain) {
  const [rows, spare, { columns }] = [grain === 'near' ? 9 : 5, grain === 'near' ? 0 : 0.003, PLANS[grain]];
  return new Sculpt()
    .sheet(rows + 1, columns, (r, c) => {
      if (r === 0) return { ...PARTING, y: CROWN + 0.034, tone: 0.94 };
      const angle = turnOf(c, columns);
      const down = Math.min(1, r / (rows - 1));
      const y = mix(CROWN, cropHem(angle) - 0.02 * smooth(1, 2, facing(angle)), down ** 0.9);
      const lump = Math.sin(angle * 6 + r * 2.4) * Math.cos(r * 2.1 + Math.sin(angle * 3));
      const under = r === rows;
      const out = under ? 0.001 : (0.036 - 0.019 * down ** 3) * (1 + 0.16 * lump) + spare;
      const [x, , z] = skullPoint(angle, y, out);
      return { x, y: y + (under ? 0.004 : 0.034 * (1 - down) ** 0.7), z, tone: under ? 0.4 : 0.94 + 0.2 * lump };
    })
    .finish();
}

const room = (angle: number) => {
  const a = facing(angle);
  return 0.002 + 0.006 * smooth(0.5, 1.4, a) + 0.004 * smooth(1.6, 2.8, a);
};

export const underHat = (style: (grain: Grain) => THREE.BufferGeometry, rim: number) => (grain: Grain) => {
  const hair = style(grain);
  const { position } = hair.attributes;
  const faces = [...(hair.index?.array ?? [])];
  const covered = (corner: number) => position.getY(corner) > rim + 0.004;
  hair.setIndex(faces.filter((_, i) => !faces.slice(i - (i % 3), i - (i % 3) + 3).every(covered)));
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), Math.min(position.getY(i), rim + 0.022), position.getZ(i)];
    const held = smooth(rim - 0.046, rim - 0.008, position.getY(i));
    const angle = Math.atan2(x, z);
    const [sx, , sz] = skullPoint(angle, y);
    const [far, skull] = [Math.hypot(x, z), Math.hypot(sx, sz)];
    const size = mix(far, Math.min(far, skull + room(angle)), held) / (far || 1);
    position.setXYZ(i, x * size, y, z * size);
  }
  hair.computeVertexNormals();
  return hair;
};

export function beard(grain: Grain) {
  const [rows, columns] = grain === 'near' ? [6, 15] : [4, 9];
  return new Sculpt()
    .sheet(
      rows,
      columns,
      (r, c) => {
        const across = spread(c, columns);
        const wide = Math.abs(across);
        const up = r / (rows - 1);
        const jaw = mix(-0.058, 0.028, smooth(0.42, 0.98, wide) ** 1.3);
        const cheek = mix(0.0275 - 0.004 * hill(across, 0, 0.07), 0.066, smooth(0.36, 0.92, wide));
        const y = mix(jaw, cheek, up);
        const edge = Math.min(1, 5 * up * (1 - up) + 0.02);
        const full = mix(0.0135, 0.003, smooth(0.45, 1, wide)) * edge;
        const [x, , z] = skullPoint(across * 1.42, Math.max(y, -0.044), 0.0012 + full);
        const lips = hill(across, 0, 0.17) * hill(y, 0.0118, 0.0088);
        return {
          x,
          y,
          z: z + Math.max(0, relief(x, Math.max(y, -0.04))) * 0.6 - 0.02 * lips,
          tone: 0.95 + 0.06 * Math.sin(c * 2.3 + r) - 0.2 * (r === 0 ? 1 : 0),
        };
      },
      false
    )
    .finish();
}
