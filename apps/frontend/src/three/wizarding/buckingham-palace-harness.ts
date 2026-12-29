import * as THREE from 'three';
import { WHOLE } from '../court-kit';
import { mix, Sculpt, type Tone } from '../figure-sculpt';
import type { StreetKit } from '../street-kit';
import { type Inlay, inlaid } from '../wizard-lathe';

const [BRIGHT, STEEL, SHADE, MAIL] = [0xc4cbdb, 0x9aa2b6, 0x6a7186, 0x343846];
const [GILT, BRASS] = [0xf0cb78, 0xd6a548];

const tint = (colour: number, by = 1): Tone => {
  const { r, g, b } = new THREE.Color(colour);
  return [r * by, g * by, b * by];
};

function keeled(shape: THREE.BufferGeometry, by: number) {
  const { position } = shape.attributes;
  for (let i = 0; i < position.count; i++) {
    const [x, z] = [position.getX(i), position.getZ(i)];
    const r = Math.hypot(x, z);
    if (z > 0) position.setZ(i, z + by * Math.min(1, z / r) ** 8);
  }
  shape.computeVertexNormals();
  return shape;
}

const SHIN: readonly Inlay[] = [
  [0.044, -0.885, MAIL],
  [0.05, -0.862, SHADE],
  [0.056, -0.858, BRASS],
  [0.058, -0.848, GILT],
  [0.053, -0.838, BRASS],
  [0.053, -0.838, STEEL],
  [0.058, -0.76, STEEL],
  [0.075, -0.65, BRIGHT],
  [0.079, -0.59, STEEL],
  [0.069, -0.508, STEEL],
  [0.074, -0.496, BRASS],
  [0.075, -0.486, GILT],
  [0.07, -0.476, BRASS],
  [0.059, -0.474, MAIL],
  [0.057, -0.42, MAIL],
  [0.064, -0.392, MAIL],
  [0.079, -0.395, BRIGHT],
  [0.083, -0.356, STEEL],
  [0.074, -0.354, SHADE],
  [0.085, -0.357, BRIGHT],
  [0.089, -0.316, STEEL],
  [0.08, -0.314, SHADE],
  [0.091, -0.317, BRIGHT],
  [0.097, -0.2, STEEL],
  [0.101, -0.118, STEEL],
  [0.106, -0.112, BRASS],
  [0.107, -0.1, GILT],
  [0.1, -0.094, BRASS],
  [0.092, -0.092, MAIL],
  [0.085, 0.05, MAIL],
];

const PLAIN_SHIN: readonly Inlay[] = [
  [0.05, -0.87, SHADE],
  [0.058, -0.85, GILT],
  [0.054, -0.835, STEEL],
  [0.077, -0.63, BRIGHT],
  [0.069, -0.504, STEEL],
  [0.075, -0.486, GILT],
  [0.058, -0.47, MAIL],
  [0.064, -0.395, MAIL],
  [0.083, -0.39, BRIGHT],
  [0.099, -0.12, STEEL],
  [0.107, -0.1, GILT],
  [0.085, 0.05, MAIL],
];

const KNEE: readonly Inlay[] = [
  [0, 0, GILT],
  [0.011, 0.003, GILT],
  [0.013, -0.006, BRASS],
  [0.013, -0.006, BRIGHT],
  [0.034, -0.017, STEEL],
  [0.055, -0.041, STEEL],
  [0.064, -0.068, STEEL],
  [0.07, -0.07, BRASS],
  [0.071, -0.08, GILT],
  [0.064, -0.086, SHADE],
];
const PLAIN_KNEE: readonly Inlay[] = [
  [0, 0, GILT],
  [0.034, -0.017, BRIGHT],
  [0.064, -0.068, STEEL],
  [0.071, -0.08, GILT],
];

const FOOT = [
  [-0.088, 0.012, 0.046],
  [-0.074, 0.036, 0.074],
  [-0.044, 0.05, 0.096],
  [0.004, 0.053, 0.1],
  [0.05, 0.052, 0.084],
  [0.1, 0.05, 0.064],
  [0.148, 0.043, 0.049],
  [0.186, 0.027, 0.036],
  [0.208, 0.008, 0.02],
] as const;
const SOLE = -0.92;
const [TOES, HEEL] = [0.154, 0.004];

function last(z: number) {
  const next = Math.max(
    1,
    FOOT.findIndex(([at]) => at >= z)
  );
  const [a, b] = [FOOT[next - 1], FOOT[next]];
  const share = THREE.MathUtils.clamp((z - a[0]) / (b[0] - a[0]), 0, 1);
  return [mix(a[1], b[1], share), mix(a[2], b[2], share)] as const;
}

function sabaton(columns: number, lames: number) {
  const shoe = new Sculpt();
  const plate = (rows: readonly (readonly [z: number, size: number, colour: number])[]) =>
    shoe.sheet(
      rows.length,
      columns + 1,
      (r, c) => {
        const [z, size, colour] = rows[r];
        const [half, high] = last(z);
        const turn = (0.5 - c / columns) * Math.PI;
        const ridge = 0.006 * Math.cos(turn) ** 10;
        return {
          x: -Math.sin(turn) * half * size,
          y: SOLE + Math.max(0, Math.cos(turn)) ** 0.8 * high * size + ridge,
          z,
          tone: tint(colour, 0.72 + 0.28 * Math.cos(turn)),
        };
      },
      false
    );
  plate([
    [-0.088, 1, SHADE],
    [-0.074, 1, STEEL],
    [-0.044, 1, STEEL],
    [HEEL, 1.02, STEEL],
    [HEEL + 0.008, 1.05, BRIGHT],
    [HEEL + 0.009, 0.93, SHADE],
  ]);
  const each = (TOES - HEEL) / lames;
  for (let i = 0; i < lames; i++) {
    const end = HEEL + (i + 1) * each;
    plate([
      [end - each, 0.95, SHADE],
      [end - 0.004, 1.02, STEEL],
      [end + 0.004, 1.06, BRIGHT],
      [end + 0.005, 0.93, SHADE],
    ]);
  }
  plate([
    [TOES, 0.96, SHADE],
    [0.172, 1.02, STEEL],
    [0.19, 1, STEEL],
    [0.202, 1, BRASS],
    [0.208, 1, GILT],
  ]);
  shoe.sheet(
    FOOT.length,
    2,
    (r, c) => ({ x: (c ? 1 : -1) * FOOT[r][1], y: SOLE, z: FOOT[r][0], tone: tint(MAIL) }),
    false
  );
  return shoe.finish();
}

export function harness(kit: StreetKit, near: boolean) {
  const shin = keeled(near ? inlaid(SHIN, 18) : inlaid(PLAIN_SHIN, 9), 0.012);
  const knee = inlaid([...(near ? KNEE : PLAIN_KNEE)].reverse(), near ? 16 : 8);
  const shoe = near ? sabaton(10, 5) : sabaton(6, 3);
  kit.shape(shin, 'solid', 0xffffff, [0, 0, 0], WHOLE);
  kit.shape(knee, 'solid', 0xffffff, [0, -0.437, 0.09], [1, 1, 1.08], [Math.PI / 2, 0, 0]);
  kit.shape(shoe, 'solid', 0xffffff, [0, 0, 0], WHOLE);
  for (const made of [shin, knee, shoe]) made.dispose();
  for (const side of [-1, 1]) {
    if (!near) {
      kit.slab('solid', STEEL, [side * 0.066, -0.437, 0], [0.008, 0.085, 0.085], [Math.PI / 4, 0, 0]);
      continue;
    }
    for (let i = 0; i < 5; i++) {
      const turn = (i - 2) * 0.46 + Math.PI;
      kit.slab(
        'solid',
        i % 2 ? STEEL : BRIGHT,
        [side * 0.066, -0.437 + Math.sin(turn) * 0.036, 0.022 + Math.cos(turn) * 0.036],
        [0.007, 0.022, 0.056],
        [-turn, 0, 0]
      );
    }
    kit.ball('solid', BRASS, [side * 0.071, -0.437, 0.018], [0.006, 0.014, 0.014]);
    kit.ball('solid', BRASS, [side * 0.05, -0.8, -0.03], [0.012, 0.008, 0.012]);
  }
}

const [CLOTH, LINING] = [0x55307c, 0x8a5a24];
const FOLDS = 6;

export function cloak(kit: StreetKit, near: boolean) {
  const [columns, high, low] = [near ? 36 : 18, 1.45, 0.2];
  const cloth = new Sculpt();
  const drape = (rows: readonly (readonly [down: number, tone: Tone])[], inward: number) =>
    cloth.sheet(
      rows.length,
      columns + 1,
      (r, c) => {
        const [down, tone] = rows[r];
        const across = c / columns - 0.5;
        const turn = Math.PI - across * Math.PI * 0.94 * (inward ? -1 : 1);
        const wave = Math.cos(across * Math.PI * 2 * FOLDS);
        const reach = mix(0.205, 0.45, down ** 0.8) + wave * 0.032 * down ** 0.7 - inward;
        const light = 0.86 + 0.2 * wave * Math.min(1, down * 2);
        const [red, green, blue] = typeof tone === 'number' ? [tone, tone, tone] : tone;
        return {
          x: Math.sin(turn) * reach * 1.1,
          y: mix(high, low, down) + 0.012 * wave * down - 0.03 * Math.abs(across) * (1 - down),
          z: Math.cos(turn) * reach * 0.82 - 0.03,
          tone: [red * light, green * light, blue * light],
        };
      },
      false
    );
  const falls = near ? [0.935, 0.75, 0.55, 0.36, 0.2, 0.08, 0] : [0.6, 0.25, 0];
  const cloths = (colour: number) => falls.map((down) => [down, tint(colour, 0.8 + 0.2 * down)] as const);
  drape(
    [
      [1, tint(CLOTH)],
      [0.985, tint(CLOTH)],
    ],
    0
  );
  drape(
    [
      [0.985, tint(GILT)],
      [0.96, tint(BRASS)],
    ],
    0
  );
  drape([[0.96, tint(CLOTH)], ...cloths(CLOTH)], 0);
  if (near) drape([[1, tint(LINING)], ...cloths(LINING)], 0.007);
  const made = cloth.finish();
  kit.shape(made, 'solid', 0xffffff, [0, 0, 0], WHOLE);
  made.dispose();
}

const PLUMES = [
  { lean: 0, long: 1, colour: 0xb8243f },
  { lean: 0.42, long: 0.82, colour: 0x92193a },
  { lean: -0.42, long: 0.82, colour: 0x92193a },
] as const;

export function plume(kit: StreetKit, near: boolean) {
  const [rows, columns] = near ? [13, 5] : [7, 3];
  const line = new THREE.CatmullRomCurve3(
    [
      [0, 0.41, -0.05],
      [0, 0.52, -0.085],
      [0, 0.56, -0.2],
      [0, 0.47, -0.33],
      [0, 0.32, -0.375],
      [0, 0.27, -0.33],
    ].map(([x, y, z]) => new THREE.Vector3(x, y, z))
  );
  const feathers = new Sculpt();
  for (const { lean, long, colour } of PLUMES)
    feathers.sheet(
      rows + 1,
      columns,
      (r, c) => {
        const along = (r / rows) * long;
        const [spot, way] = [line.getPoint(along), line.getTangent(along)];
        const across = c / (columns - 1) - 0.5;
        const wide = 0.022 + 0.13 * Math.sin(Math.min(1, (along / long) ** 0.75) * 2.6);
        const barb = (r % 2 ? 0.014 : -0.014) * Math.abs(across) * 2;
        const hang = Math.abs(across) ** 1.5 * wide * 0.8;
        const x = across * wide + Math.sin(lean) * along * 0.16;
        return {
          x,
          y: spot.y - way.z * -hang * 0.4 + way.y * barb - hang * 0.7,
          z: spot.z + way.z * barb,
          tone: tint(colour, (r % 2 ? 1.18 : 0.8) * (0.7 + 0.6 * (along / long)) * (c === (columns - 1) / 2 ? 1.5 : 1)),
        };
      },
      false
    );
  const made = feathers.finish();
  kit.shape(made, 'solid', 0xffffff, [0, 0, 0], WHOLE);
  made.dispose();
  const socket = inlaid(
    [
      [0.03, 0.385, BRASS],
      [0.034, 0.405, GILT],
      [0.024, 0.415, BRASS],
      [0.019, 0.445, BRASS],
      [0.024, 0.455, GILT],
      [0.012, 0.46, SHADE],
    ],
    near ? 10 : 6
  );
  kit.shape(socket, 'solid', 0xffffff, [0, 0, -0.045], WHOLE);
  socket.dispose();
}
