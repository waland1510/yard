import { bevelled, turned } from './street-furniture';
import { type Point, type Shade, type StreetKit, tinted } from './street-kit';

const IRON = 0x1b1d20;
const CHINA = 0xf6f1e4;
const WHOLE: Point = [1, 1, 1];
const CLOSE = 16;
const CUPS_SHOW = 30;

const FOOT = [
  [0.05, 0],
  [0.055, 0.05],
  [0.032, 0.09],
  [0.026, 0.3],
  [0.036, 0.33],
  [0.026, 0.36],
  [0.026, 0.62],
  [0.07, 0.69],
] as const;

const TOP = [
  [0.001, 0],
  [0.325, 0],
  [0.34, 0.006],
  [0.342, 0.016],
  [0.334, 0.025],
  [0.001, 0.026],
] as const;

const RIM = [
  [0.341, 0.002],
  [0.347, 0.004],
  [0.347, 0.018],
  [0.341, 0.02],
] as const;

const SEAT = [
  [0.001, 0],
  [0.185, 0],
  [0.2, 0.008],
  [0.202, 0.024],
  [0.19, 0.034],
  [0.168, 0.036],
  [0.15, 0.03],
  [0.001, 0.028],
] as const;

const CUP = [
  [0.001, 0],
  [0.062, 0.002],
  [0.07, 0.01],
  [0.026, 0.008],
  [0.024, 0.014],
  [0.036, 0.034],
  [0.041, 0.064],
  [0.037, 0.064],
  [0.033, 0.054],
  [0.001, 0.052],
] as const;

const [PLAIN_FOOT, PLAIN_TOP, PLAIN_SEAT, PLAIN_CUP] = [
  [FOOT[0], FOOT[2], FOOT[6], FOOT[7]],
  [TOP[1], TOP[3], TOP[5]],
  [SEAT[1], SEAT[3], SEAT[5], SEAT[7]],
  [CUP[2], CUP[4], CUP[6], CUP[9]],
];

type Drink = 'coffee' | 'wine';

function place(kit: StreetKit, x: number, z: number, set: Drink) {
  if (set === 'coffee') {
    kit.shape(turned('coffee cup', CUP, 16), 'trim', CHINA, [x, 0.755, z], WHOLE);
    kit.shape(
      turned(
        'coffee',
        [
          [0.034, 0],
          [0.001, 0.0005],
        ],
        14
      ),
      'trim',
      0x3a2114,
      [x, 0.811, z],
      WHOLE
    );
    return;
  }
  kit.shape(
    turned(
      'goblet',
      [
        [0.032, 0],
        [0.03, 0.004],
        [0.005, 0.01],
        [0.005, 0.07],
        [0.03, 0.095],
        [0.034, 0.14],
        [0.028, 0.17],
      ],
      12
    ),
    'trim',
    0xcfd6d3,
    [x, 0.755, z],
    WHOLE
  );
}

function chair(kit: StreetKit, wood: Shade, close: boolean) {
  const seat = 0.44;
  const dark = tinted(0xffffff, 0.82).multiply(tinted(typeof wood === 'number' ? wood : wood.getHex(), 1));
  const pad = close ? turned('bentwood seat', SEAT, 22) : turned('plain seat', PLAIN_SEAT, 10);
  kit.shape(pad, 'solid', wood, [0, seat, 0], WHOLE);
  for (const [sx, sz] of [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ]) {
    kit.rod('trim', wood, [sx * 0.185, 0, sz * 0.185], [sx * 0.135, seat + 0.01, sz * 0.135], 0.0125);
  }
  const ring = 12;
  for (let i = 0; close && i < ring; i++) {
    const at = (k: number): Point => [
      Math.cos((k / ring) * Math.PI * 2) * 0.172,
      0.21,
      Math.sin((k / ring) * Math.PI * 2) * 0.172,
    ];
    kit.rod('trim', dark, at(i), at(i + 1), 0.0075);
  }
  for (const [wide, tall, from] of [
    [0.175, 0.43, seat],
    [0.105, 0.3, seat + 0.02],
  ]) {
    const steps = close ? 11 : 4;
    const at = (k: number): Point => {
      const turn = Math.PI * (k / steps);
      const up = Math.sin(turn) ** 0.62;
      return [-Math.cos(turn) * wide * (0.88 + 0.12 * up), from + up * tall, -0.15 - up * tall * 0.17];
    };
    for (let i = 0; i < steps; i++) kit.rod('trim', wood, at(i), at(i + 1), 0.0115);
  }
}

function laidTable(kit: StreetKit, top: Shade, second: Drink) {
  kit.shape(turned('table foot', FOOT, 12, true), 'solid', IRON, [0, 0, 0], WHOLE);
  for (let i = 0; i < 3; i++) {
    const turn = (i / 3) * Math.PI * 2 + 0.5;
    const [cx, cz] = [Math.cos(turn), Math.sin(turn)];
    kit.rod('trim', IRON, [cx * 0.03, 0.1, cz * 0.03], [cx * 0.17, 0.05, cz * 0.17], 0.018);
    kit.rod('trim', IRON, [cx * 0.17, 0.05, cz * 0.17], [cx * 0.25, 0.012, cz * 0.25], 0.016);
  }
  kit.shape(turned('table top', TOP, 32), 'solid', top, [0, 0.728, 0], WHOLE);
  kit.shape(turned('table rim', RIM, 32), 'trim', 0xb08f4e, [0, 0.728, 0], WHOLE);
  place(kit, 0.17, 0.06, 'coffee');
  place(kit, -0.16, -0.07, second);
  kit.shape(bevelled(0.1, 0.15, 0.004, 0.001), 'trim', 0xf2ead6, [0.02, 0.827, -0.13], WHOLE, [-0.2, 0.3, 0]);
  kit.shape(bevelled(0.1, 0.15, 0.004, 0.001), 'trim', 0xe6dcc4, [0.02, 0.827, -0.17], WHOLE, [0.2, 0.3, 0]);
  kit.ball('trim', 0xd9b24a, [-0.03, 0.775, 0.12], [0.022, 0.028, 0.022]);
}

function plainTable(kit: StreetKit, top: Shade, cups: boolean) {
  kit.shape(turned('plain table foot', PLAIN_FOOT, 6, true), 'solid', IRON, [0, 0, 0], WHOLE);
  for (const turn of [0.5, 2.6, 4.7])
    kit.rod('trim', IRON, [0, 0.1, 0], [Math.cos(turn) * 0.25, 0.012, Math.sin(turn) * 0.25], 0.017);
  kit.shape(turned('plain table top', PLAIN_TOP, 12), 'solid', top, [0, 0.728, 0], WHOLE);
  if (!cups) return;
  const cup = turned('plain cup', PLAIN_CUP, 6);
  kit.shape(cup, 'trim', CHINA, [0.17, 0.755, 0.06], WHOLE);
  kit.shape(cup, 'trim', CHINA, [-0.16, 0.755, -0.07], WHOLE);
}

export function cafeTable(street: StreetKit, x: number, z: number, top: Shade, wood: Shade) {
  street.at(x, 0, z, 0, () => street.stall((kit) => laid(kit, top, wood)));
}

function laid(kit: StreetKit, top: Shade, wood: Shade) {
  const away = kit.seenFrom();
  const close = away < CLOSE;
  kit.at(0, 0, 0, kit.extra() * 0.5 - 0.25, () => {
    const second = kit.extra() < 0.5 ? 'coffee' : 'wine';
    if (close) laidTable(kit, top, second);
    else plainTable(kit, top, away < CUPS_SHOW);
  });
  for (const side of [-1, 1]) {
    const pulled = 0.6 + kit.extra() * 0.14;
    kit.at(side * pulled, 0, (kit.extra() - 0.5) * 0.12, -side * (Math.PI / 2) + (kit.extra() - 0.5) * 0.7, () =>
      chair(kit, wood, close)
    );
  }
}
