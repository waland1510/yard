import type * as THREE from 'three';
import type { Vec } from './figure-maths';
import { type Grain, hill, mix, type Pulls, Sculpt, smooth } from './figure-sculpt';

export interface Breed {
  tall: number;
  long: number;
  wide: number;
  deep: number;
  skull: number;
  snout: number;
  proud: number;
  legs: number;
  ears: 'up' | 'flop';
  tail: 'stub' | 'brush' | 'whip';
  fluff: number;
  /** Dark round the eyes, with rings on the tail. */
  masked?: boolean;
  colours: { coat: number; belly: number; face: number; socks: number; tip: number };
}

export const BREEDS = {
  corgi: {
    tall: 0.29,
    long: 0.42,
    wide: 0.088,
    deep: 0.095,
    skull: 0.066,
    snout: 0.075,
    proud: 0.13,
    legs: 0.024,
    ears: 'up',
    tail: 'stub',
    fluff: 0.05,
    colours: { coat: 0xb8743a, belly: 0xe2d8c8, face: 0xe2d8c8, socks: 0xe2d8c8, tip: 0xb8743a },
  },
  labrador: {
    tall: 0.57,
    long: 0.56,
    wide: 0.108,
    deep: 0.135,
    skull: 0.082,
    snout: 0.105,
    proud: 0.15,
    legs: 0.034,
    ears: 'flop',
    tail: 'whip',
    fluff: 0.02,
    colours: { coat: 0xb8935c, belly: 0xc9ab7c, face: 0xc09c68, socks: 0xc4a474, tip: 0xc4a474 },
  },
  terrier: {
    tall: 0.36,
    long: 0.33,
    wide: 0.078,
    deep: 0.094,
    skull: 0.06,
    snout: 0.075,
    proud: 0.13,
    legs: 0.023,
    ears: 'flop',
    tail: 'stub',
    fluff: 0.06,
    colours: { coat: 0xd8cfc0, belly: 0xe0d9cc, face: 0x8a5a38, socks: 0xd8cfc0, tip: 0x6b4630 },
  },
  bulldog: {
    tall: 0.36,
    long: 0.4,
    wide: 0.13,
    deep: 0.12,
    skull: 0.095,
    snout: 0.05,
    proud: 0.06,
    legs: 0.036,
    ears: 'flop',
    tail: 'stub',
    fluff: 0.015,
    colours: { coat: 0xcbb898, belly: 0xe0d8c8, face: 0xb08a62, socks: 0xe0d8c8, tip: 0xcbb898 },
  },
  fox: {
    tall: 0.38,
    long: 0.45,
    wide: 0.072,
    deep: 0.09,
    skull: 0.056,
    snout: 0.095,
    proud: 0.1,
    legs: 0.019,
    ears: 'up',
    tail: 'brush',
    fluff: 0.05,
    colours: { coat: 0xa85a28, belly: 0xd8cbb8, face: 0xd2c0a8, socks: 0x2a1d18, tip: 0xdcd2c2 },
  },
  poodle: {
    tall: 0.44,
    long: 0.38,
    wide: 0.1,
    deep: 0.115,
    skull: 0.066,
    snout: 0.095,
    proud: 0.2,
    legs: 0.036,
    ears: 'flop',
    tail: 'whip',
    fluff: 0.16,
    colours: { coat: 0xff9fd0, belly: 0xffc4e2, face: 0xffc4e2, socks: 0xff9fd0, tip: 0xffc4e2 },
  },
  cat: {
    tall: 0.25,
    long: 0.31,
    wide: 0.055,
    deep: 0.062,
    skull: 0.045,
    snout: 0.028,
    proud: 0.07,
    legs: 0.015,
    ears: 'up',
    tail: 'whip',
    fluff: 0.03,
    colours: { coat: 0x23202a, belly: 0x2d2935, face: 0x2d2935, socks: 0x23202a, tip: 0x23202a },
  },
  raccoon: {
    tall: 0.27,
    long: 0.4,
    wide: 0.112,
    deep: 0.125,
    skull: 0.074,
    snout: 0.06,
    proud: 0.045,
    legs: 0.024,
    ears: 'up',
    tail: 'brush',
    fluff: 0.08,
    masked: true,
    colours: { coat: 0x7d7873, belly: 0xa49d92, face: 0xe4ded2, socks: 0x2b2729, tip: 0x241f21 },
  },
} as const satisfies Record<string, Breed>;

export const RUMP = 0;
export const RIBS = 1;
export const HEAD = 2;
export const TAIL = 3;
/** Two bones a leg, upper then lower: front left, front right, hind left, hind right. */
export const LEG = 4;

export const COAT = { coat: 0, belly: 1, face: 2, socks: 3, dark: 4, collar: 5, tip: 6 } as const;

const FRONT = { joint: 0.62, upper: 0.36, lower: 0.27 };
const HIND = { joint: 0.72, upper: 0.42, lower: 0.34 };

export interface Frame {
  rests: readonly Vec[];
  legs: readonly { upper: number; lower: number }[];
}

export function beastFrame({ tall, long, wide, proud, deep }: Breed): Frame {
  const legs = [FRONT, FRONT, HIND, HIND];
  return {
    legs: legs.map(({ upper, lower }) => ({ upper: upper * tall, lower: lower * tall })),
    rests: [
      [0, tall * 0.76, -long * 0.4],
      [0, tall * 0.74, long * 0.3],
      [0, tall + proud - deep * 0.1, long * 0.5 + proud * 0.55],
      [0, tall * 0.86, -long * 0.56],
      ...legs.flatMap(({ joint, upper }, i): Vec[] => {
        const x = (i % 2 ? -1 : 1) * wide * 0.62;
        const z = i < 2 ? long * 0.33 : -long * 0.4;
        return [
          [x, tall * joint, z],
          [x, tall * (joint - upper), z],
        ];
      }),
    ],
  };
}

const TRUNK: readonly (readonly [along: number, up: number, wide: number, deep: number])[] = [
  [-0.6, 0.83, 0.2, 0.2],
  [-0.55, 0.81, 0.62, 0.6],
  [-0.42, 0.785, 0.95, 0.86],
  [-0.2, 0.79, 0.84, 0.74],
  [0.04, 0.76, 0.95, 0.92],
  [0.25, 0.725, 1, 1.08],
  [0.42, 0.74, 0.84, 1],
];

export function beastBody(breed: Breed, grain: Grain): THREE.BufferGeometry {
  const near = grain === 'near';
  const { tall, long, wide, deep, skull, snout, legs, fluff } = breed;
  const { rests } = beastFrame(breed);
  const head = rests[HEAD];
  const sculpt = new Sculpt();
  const curl = (a: number, b: number) => 1 + fluff * Math.sin(a * 5 + b * 3.1) * Math.sin(b * 7 + a * 2);

  const throat = [
    ...TRUNK.map(([s, up, w, d]) => ({ y: up * tall, z: s * long, rx: w * wide, ry: d * deep, held: 0 })),
    ...[0.3, 0.75, 1].map((k) => ({
      y: mix(tall * 0.8, head[1], k),
      z: mix(long * 0.46, head[2] - skull * 0.2, k),
      rx: mix(wide * 0.62, skull * 0.72, k),
      ry: mix(deep * 0.72, skull * 0.74, k),
      held: k,
    })),
  ];
  const around = near ? 11 : 7;
  sculpt.sheet(throat.length, around, (r, c) => {
    const { y, z, rx, ry, held } = throat[r];
    const angle = (c / around) * Math.PI * 2;
    const [s, k] = [Math.sin(angle), Math.cos(angle)];
    const lump = curl(angle, r);
    const slope = held > 0 ? 0.75 : 0;
    const front = smooth(-0.18, 0.2, z / long);
    const pulls: Pulls = [
      [RUMP, 1 - front],
      [RIBS, front * (1 - held * 0.9)],
      [HEAD, held * 0.9],
    ];
    return {
      x: s * rx * lump,
      y: y + k * ry * lump * (1 - slope * 0.35),
      z: z - k * ry * slope * 0.7,
      tone: 0.86 + 0.2 * k,
      dye: k < -0.35 || (held > 0 && k < 0.1) ? COAT.belly : COAT.coat,
      pulls,
    };
  });

  const face: readonly (readonly [z: number, y: number, wide: number, tall: number, muzzle: boolean])[] = [
    [-0.95, 0.05, 0.2, 0.2, false],
    [-0.65, 0.06, 0.78, 0.76, false],
    [-0.05, 0.1, 1, 0.94, false],
    [0.5, 0.06, 0.86, 0.82, false],
    [0.82, -0.1, 0.6, 0.6, true],
    [0.85 + (snout / skull) * 0.45, -0.22, 0.46, 0.42, true],
    [0.85 + (snout / skull) * 0.85, -0.24, 0.4, 0.36, true],
    [0.85 + snout / skull, -0.24, 0.2, 0.2, true],
  ];
  const onHead: Pulls = [[HEAD, 1]];
  const cheeks = near ? 10 : 6;
  sculpt.sheet(face.length, cheeks, (r, c) => {
    const [z, y, w, h, muzzle] = face[r];
    const angle = (c / cheeks) * Math.PI * 2;
    const k = Math.cos(angle);
    const lump = curl(angle, r + 4);
    return {
      x: Math.sin(angle) * w * skull * (muzzle ? 1 : lump),
      y: head[1] + (y + k * h) * skull * (muzzle ? 1 : lump),
      z: head[2] + z * skull,
      tone: 0.92 + 0.14 * k,
      dye: breed.masked && z === 0.5 && k > -0.2 ? COAT.dark : muzzle || k < -0.4 ? COAT.face : COAT.coat,
      pulls: onHead,
    };
  });
  const bead = (x: number, y: number, z: number, r: number) =>
    sculpt.sheet(near ? 4 : 3, near ? 6 : 4, (row, c) => {
      const [lat, lon] = [(row / (near ? 3 : 2) - 0.5) * Math.PI, (c / (near ? 6 : 4)) * Math.PI * 2];
      return {
        x: x + Math.sin(lon) * Math.cos(lat) * r,
        y: y + Math.sin(lat) * r,
        z: z + Math.cos(lon) * Math.cos(lat) * r,
        dye: COAT.dark,
        pulls: onHead,
      };
    });
  bead(0, head[1] - skull * 0.08, head[2] + skull * 0.86 + snout, skull * 0.17);
  for (const side of [-1, 1]) {
    bead(side * skull * 0.42, head[1] + skull * 0.3, head[2] + skull * 0.68, skull * 0.13);
    const up = breed.ears === 'up';
    const [rows, columns] = near ? [5, 6] : [3, 4];
    sculpt.sheet(rows, columns, (r, c) => {
      const along = r / (rows - 1);
      const angle = (c / columns) * Math.PI * 2;
      const broad = up
        ? skull * 0.42 * (1 - along ** 1.4)
        : skull * mix(0.3, 0.42, Math.sin(along * 2.4)) * (along === 1 ? 0.3 : 1);
      const [u, v] = [Math.sin(angle) * broad, Math.cos(angle) * broad * 0.28];
      return up
        ? {
            x: side * skull * (0.52 + 0.14 * along) + u * 0.9,
            y: head[1] + skull * (0.62 + 1.15 * along),
            z: head[2] - skull * 0.16 + v,
            tone: Math.cos(angle) > 0.4 && along > 0 && along < 1 ? 0.55 : 0.95,
            dye: COAT.coat,
            pulls: onHead,
          }
        : {
            x: side * skull * (0.72 + 0.34 * Math.sin(along * 2.2)) + v * side,
            y: head[1] + skull * (0.72 - 1.35 * along),
            z: head[2] - skull * 0.12 + u + skull * 0.12 * along,
            tone: 0.8,
            dye: COAT.tip,
            pulls: onHead,
          };
    });
  }

  const tail = rests[TAIL];
  const [reach, thick] =
    breed.tail === 'brush' ? [0.36, 0.05] : breed.tail === 'whip' ? [tall * 0.55, tall * 0.035] : [0.06, 0.024];
  const links = breed.tail === 'stub' ? 3 : near ? 7 : 4;
  sculpt.sheet(links, near ? 7 : 5, (r, c) => {
    const along = r / (links - 1);
    const angle = (c / (near ? 7 : 5)) * Math.PI * 2;
    const full =
      breed.tail === 'brush'
        ? thick * (0.35 + 1.1 * Math.sin(Math.PI * along ** 0.8)) * (along === 1 ? 0.2 : 1)
        : thick * (1 - 0.7 * along);
    return {
      x: Math.sin(angle) * full,
      y: tail[1] + Math.cos(angle) * full,
      z: tail[2] + 0.02 - reach * along,
      tone: 0.95,
      dye: (breed.masked ? r % 2 === 1 : breed.tail === 'brush' && along > 0.72) ? COAT.tip : COAT.coat,
      pulls: [
        [TAIL, 1],
        [RUMP, r === 0 ? 1 : 0],
      ],
    };
  });

  const leg = (i: number) => {
    const hind = i > 1;
    const { joint, upper, lower } = hind ? HIND : FRONT;
    const [x, , z] = rests[LEG + i * 2];
    const top = joint * tall;
    const knee = top - upper * tall;
    const paw = knee - lower * tall;
    const rows: readonly (readonly [y: number, wide: number, deep: number, ahead: number, dye: number])[] = [
      [top + deep * 0.35, legs * 0.9, legs * 1.3, 0, COAT.coat],
      [top - upper * tall * 0.2, legs * (hind ? 1.7 : 1.4), legs * (hind ? 2.7 : 1.9), 0, COAT.coat],
      [mix(top, knee, 0.65), legs * 1.15, legs * (hind ? 1.8 : 1.3), 0, COAT.coat],
      [knee, legs * 0.85, legs * (hind ? 1.05 : 0.95), 0, COAT.socks],
      [mix(knee, paw, 0.55), legs * 0.72, legs * 0.78, 0, COAT.socks],
      [paw + legs * 0.9, legs * 0.85, legs * 1.05, legs * 0.3, COAT.socks],
      [paw + legs * 0.35, legs * 1.05, legs * 1.5, legs * 0.6, COAT.socks],
      [paw, legs * 0.8, legs * 1.2, legs * 0.6, COAT.socks],
    ];
    const used = near ? rows : rows.filter((_, r) => ![2, 4, 5].includes(r));
    const columns = near ? 7 : 5;
    sculpt.sheet(used.length, columns, (r, c) => {
      const [y, w, d, ahead, dye] = used[r];
      const angle = (c / columns) * Math.PI * 2;
      const low = smooth(knee + 0.03, knee - 0.03, y);
      const held = smooth(top - 0.04, top + deep * 0.35, y) * 0.8;
      const inside = Math.max(0, -Math.sign(x) * Math.sin(angle));
      return {
        x: x * (1 - 0.12 * hill(y, top, 0.08)) + Math.sin(angle) * w * curl(angle, r),
        y,
        z: z + ahead + Math.cos(angle) * d * curl(angle, r),
        tone: 0.95 - 0.35 * inside,
        dye,
        pulls: [
          [hind ? RUMP : RIBS, held],
          [LEG + i * 2, (1 - held) * (1 - low)],
          [LEG + i * 2 + 1, low],
        ],
      };
    });
  };
  for (const i of [0, 1, 2, 3]) leg(i);

  const [cy, cz] = [mix(tall * 0.8, head[1], 0.6), mix(long * 0.46, head[2] - skull * 0.2, 0.6)];
  sculpt.sheet(3, around, (r, c) => {
    const angle = (c / around) * Math.PI * 2;
    const band = (r - 1) * 0.014;
    const [rx, ry] = [mix(wide * 0.62, skull * 0.72, 0.6), mix(deep * 0.72, skull * 0.74, 0.6)];
    const grow = 1.12 + fluff * 0.4 - Math.abs(r - 1) * 0.02;
    return {
      x: Math.sin(angle) * rx * grow,
      y: cy + Math.cos(angle) * ry * grow * 0.74 + band * 0.7,
      z: cz - Math.cos(angle) * ry * grow * 0.52 + band * 0.7,
      dye: COAT.collar,
      pulls: [
        [RIBS, 0.46],
        [HEAD, 0.54],
      ],
    };
  });
  return sculpt.finish(true);
}
