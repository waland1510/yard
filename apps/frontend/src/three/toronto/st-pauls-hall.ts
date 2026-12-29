import type * as THREE from 'three';
import { WHOLE } from '../court-kit';
import { BOTTLE, CUP, LOAF } from '../goods-shapes';
import type { Steps } from '../in-turns';
import { till } from '../shop-props';
import { type StillLook, type StillPose, stillFigure } from '../still-figure';
import { DOME, type StreetKit, tinted } from '../street-kit';
import { DARK } from './pieces';

const FEET: StillPose['feet'] = [
  [0.11, 0.08, 0.04],
  [-0.12, 0.08, -0.05],
];
const [CLERK, SELLER, POINTER, DRINKER, YOUTH, READER] = [0, 1, 2, 3, 4, 5];

const PEOPLE: readonly (readonly [StillLook, StillPose])[] = [
  [
    {
      skin: 0xc58c66,
      hair: 0x1d1512,
      hairstyle: 'tail',
      hat: { kind: 'cap', colour: 0x2f6fc4 },
      cut: 'jacket',
      coat: 0x2f6fc4,
      legs: 0x24262c,
      shoes: 0x17130f,
      shirt: 0xf6f1e4,
    },
    {
      hips: 0.93,
      lean: 0.06,
      glance: 0.2,
      feet: FEET,
      hands: [
        [0.3, 1.09, 0.3],
        [-0.26, 1.09, 0.32],
      ],
    },
  ],
  [
    {
      skin: 0xe0b08f,
      hair: 0x8a4b2a,
      hairstyle: 'crop',
      beard: true,
      hat: { kind: 'beanie', colour: 0xf2efe6 },
      cut: 'jacket',
      coat: 0xa83a34,
      legs: 0x2c3444,
      shoes: 0x2a1d16,
      shirt: 0xf6f1e4,
    },
    {
      hips: 0.93,
      lean: 0.08,
      glance: -0.3,
      feet: FEET,
      hands: [
        [0.28, 1.09, 0.32],
        [-0.1, 1.24, 0.42],
      ],
    },
  ],
  [
    {
      skin: 0x9a6647,
      hair: 0x1d1512,
      hairstyle: 'bob',
      cut: 'parka',
      coat: 0xe2a63a,
      legs: 0x24262c,
      shoes: 0x2a1d16,
      shirt: 0xf0ead8,
      scarf: 0x2f6fc4,
    },
    {
      hips: 0.93,
      nod: -0.16,
      glance: 0.12,
      feet: FEET,
      hands: [
        [0.24, 0.92, 0.12],
        [-0.2, 1.46, 0.4],
      ],
    },
  ],
  [
    {
      skin: 0xeec3a2,
      hair: 0x6b4326,
      hairstyle: 'crop',
      hat: { kind: 'cap', colour: 0x24497e },
      cut: 'coat',
      coat: 0x3f5a4a,
      legs: 0x39404c,
      shoes: 0x17130f,
      shirt: 0xe9e2cd,
      scarf: 0xf2efe6,
    },
    {
      hips: 0.93,
      glance: -0.2,
      feet: FEET,
      hands: [
        [0.24, 0.92, 0.12],
        [-0.09, 1.17, 0.29],
      ],
    },
  ],
  [
    {
      skin: 0x7a4a32,
      hair: 0x120d0b,
      hairstyle: 'curls',
      cut: 'jacket',
      coat: 0x3c5a8c,
      legs: 0x2b3140,
      shoes: 0xe6e1d6,
      shirt: 0xf2efe6,
      scarf: 0xc8402e,
    },
    {
      hips: 0.93,
      glance: 0.3,
      turn: 0.15,
      feet: FEET,
      hands: [
        [0.2, 0.98, 0.17],
        [-0.22, 0.95, 0.15],
      ],
    },
  ],
  [
    {
      skin: 0xe0b08f,
      hair: 0xdedad0,
      hairstyle: 'bun',
      cut: 'coat',
      coat: 0x7a3b5e,
      legs: 0x2c3444,
      shoes: 0x2a1d16,
      shirt: 0xe6dcc6,
      scarf: 0xf0b93a,
    },
    {
      hips: 0.93,
      nod: 0.3,
      feet: FEET,
      hands: [
        [0.09, 1.16, 0.3],
        [-0.09, 1.14, 0.3],
      ],
    },
  ],
];

interface Standing {
  who: number;
  x: number;
  out: number;
  yaw: number;
}

const SCENES: readonly (readonly Standing[])[] = [
  [
    { who: CLERK, x: 0.5, out: 0.3, yaw: -0.15 },
    { who: POINTER, x: -0.2, out: 1.55, yaw: Math.PI - 0.5 },
    { who: DRINKER, x: 0.78, out: 2, yaw: 0.35 },
  ],
  [
    { who: SELLER, x: 0.42, out: 0.3, yaw: -0.2 },
    { who: YOUTH, x: -0.42, out: 1.6, yaw: 2.1 },
  ],
  [
    { who: CLERK, x: 0.55, out: 0.3, yaw: 0.1 },
    { who: READER, x: 0.34, out: 1.8, yaw: -0.9 },
  ],
  [
    { who: SELLER, x: 0.5, out: 0.3, yaw: -0.1 },
    { who: DRINKER, x: -0.62, out: 1.9, yaw: 0.7 },
    { who: YOUTH, x: 0.16, out: 1.55, yaw: Math.PI + 0.3 },
  ],
];

const INDOORS = 1.35;
const [STAND, TOP] = [0.82, 0.99];
const TONES = [0x2c5794, 0x9c2a30, 0x2a6a5a] as const;

const WARES: readonly ((kit: StreetKit) => void)[] = [
  (kit) => {
    kit.box('solid', 0xc9ced2, [-0.42, TOP, STAND - 0.02], [0.56, 0.05, 0.3]);
    for (let i = 0; i < 4; i++) {
      const x = -0.62 + i * 0.135;
      kit.shape(LOAF, 'solid', tinted(0xd99a55, INDOORS), [x, TOP + 0.05, STAND], [0.1, 0.09, 0.22]);
      kit.ball('solid', tinted(0xa8452c, INDOORS), [x, TOP + 0.125, STAND], [0.022, 0.022, 0.125]);
      kit.ball('solid', tinted(0xf0b93a, INDOORS), [x, TOP + 0.143, STAND], [0.007, 0.009, 0.1]);
    }
    for (const [i, tone] of [0xc02f2a, 0xe8b02e].entries())
      kit.shape(BOTTLE, 'solid', tone, [-0.02 + i * 0.09, TOP, STAND + 0.08], [0.034, 0.21, 0.034]);
  },
  (kit) => {
    for (const [i, tone] of [0x2f6fc4, 0xf2efe6, 0xc8402e, 0xf0b93a].entries()) {
      const x = -0.68 + i * 0.21;
      for (let k = 0; k < 3; k++)
        kit.box('solid', tinted(tone, INDOORS - k * 0.12), [x, TOP + k * 0.045, STAND], [0.17, 0.042, 0.26]);
      kit.box('solid', 0x24497e, [x, TOP + 0.01, STAND + 0.13], [0.05, 0.12, 0.012]);
    }
  },
  (kit) => {
    kit.box('solid', 0x35506a, [-0.45, TOP, STAND], [0.5, 0.04, 0.34]);
    kit.shape(DOME, 'solid', tinted(0xf6f7f4, INDOORS), [-0.45, TOP + 0.04, STAND], [0.17, 0.13, 0.15]);
    for (const x of [-0.5, -0.4]) kit.box('solid', 0xb9c2c8, [x, TOP + 0.04, STAND], [0.012, 0.134, 0.24]);
    for (let i = 0; i < 3; i++)
      kit.box('solid', i % 2 ? 0xf2efe6 : 0xf0b93a, [-0.06, TOP + i * 0.02, STAND + 0.04], [0.15, 0.018, 0.2]);
  },
];

/** The people of the halls. Each is modelled once and stands behind several doors. */
export function* hallFolk({ fine }: Pick<StreetKit, 'fine'>): Steps<THREE.BufferGeometry[][]> {
  const folk: THREE.BufferGeometry[][] = [];
  for (const [look, pose] of PEOPLE) {
    const { body, head } = stillFigure(look, pose, fine ? 'near' : 'far');
    folk.push([body, ...head]);
    yield;
  }
  return folk;
}

/** Draw it with the hall's back wall at z = 0 and its doors ahead. `kind` is the picture on that wall. */
export function serveHall(kit: StreetKit, folk: readonly THREE.BufferGeometry[][], place: number, kind: number) {
  const tone = tinted(TONES[kind], INDOORS);
  kit.box('solid', tone, [0, 0, STAND], [1.86, TOP - 0.05, 0.4]);
  kit.box('solid', DARK, [0, 0, STAND + 0.01], [1.88, 0.09, 0.42]);
  kit.box('solid', tinted(0xf4ead2, INDOORS), [0, TOP - 0.05, STAND], [1.96, 0.05, 0.5]);
  for (const side of [-1, 1])
    kit.box('solid', tinted(0xf4ead2, 1.1), [side * 0.47, 0.2, STAND + 0.205], [0.76, 0.56, 0.02], tone);
  WARES[kind](kit);
  till(kit, [0.62, TOP, STAND - 0.02]);
  for (const { who, x, out, yaw } of SCENES[place % SCENES.length])
    kit.at(x, 0, out, yaw, () => {
      for (const part of folk[who]) kit.shape(part, 'solid', tinted(0xffffff, INDOORS), [0, 0, 0], WHOLE);
      if (who !== DRINKER) return;
      kit.shape(CUP, 'solid', tinted(0xf6f1e4, INDOORS), [-0.05, 1.14, 0.34], [0.05, 0.13, 0.05]);
      kit.post('solid', 0x2f6fc4, [-0.05, 1.17, 0.34], 0.036, 0.05);
    });
}
