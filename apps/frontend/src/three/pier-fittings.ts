import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { lathed } from './lathe';
import { type PierPrint, pierPrints } from './pier-prints';
import { DECK, GATE, type PierPaint, type PierSize, RAIL, STANCHIONS } from './river-pier';
import { bevelled, turned } from './street-furniture';
import { DOME, lit, type Point, type StreetKit, tinted } from './street-kit';

const WHOLE: Point = [1, 1, 1];
const [BRASS, ROPE, WOOD] = [0xb99a4e, 0xb09a6c, 0x8d6a45];

const RING = new THREE.TorusGeometry(1, 0.27, 10, 32);
const BAND = new THREE.TorusGeometry(1, 0.285, 10, 6, 0.5);
const LOOP = new THREE.TorusGeometry(1.33, 0.045, 5, 9, 1.07);
const TURN = new THREE.TorusGeometry(1, 0.13, 6, 22);

const BELL = lathed(
  [
    [0.105, 0],
    [0.112, 0.012],
    [0.086, 0.05],
    [0.066, 0.11],
    [0.052, 0.15],
    [0.022, 0.168],
    [0.02, 0.19],
    [0.001, 0.194],
  ],
  16
);

const BARREL = [
  [0.19, 0],
  [0.2, 0.01],
  [0.235, 0.16],
  [0.245, 0.29],
  [0.235, 0.42],
  [0.2, 0.57],
  [0.19, 0.58],
  [0.175, 0.58],
  [0.172, 0.555],
  [0.001, 0.555],
] as const;

type Hang = (name: PierPrint, at: Point, turn?: number) => void;
type Fit = (at: Point, turn: number, draw: (hang: Hang) => void) => void;

function timetable(kit: StreetKit, { iron, beam }: PierPaint, hang: Hang) {
  const [half, low, high] = [0.5, 0.98, 1.74];
  for (const side of [-1, 1]) {
    kit.shape(bevelled(0.075, 2.02, 0.075, 0.012), 'solid', beam, [side * half, 1.01, -0.03], WHOLE);
    kit.rod('iron', iron, [side * half, 1.86, 0], [side * half, 2.0, 0.16], 0.012);
    kit.slab('solid', tinted(beam, 0.8), [side * 0.29, 2.14, 0.03], [0.66, 0.035, 0.42], [0, 0, -side * 0.34]);
  }
  kit.shape(
    bevelled(1.02, high - low + 0.1, 0.045, 0.01),
    'solid',
    tinted(beam, 1.25),
    [0, (low + high) / 2, 0],
    WHOLE
  );
  for (const y of [low - 0.02, high + 0.02]) kit.slab('solid', beam, [0, y, 0.025], [1.0, 0.05, 0.05]);
  hang('times', [0, 1.01, 0.026]);
  kit.rod('iron', iron, [0, 1.94, 0.02], [0, 1.95, 0.24], 0.01);
  kit.shape(DOME, 'iron', iron, [0, 1.89, 0.25], [0.075, 0.055, 0.075]);
  kit.ball('glow', lit(0xffd9a0, 1.7), [0, 1.885, 0.25], [0.034, 0.03, 0.034]);
}

function rescueBoard(kit: StreetKit, band: number, hang: Hang) {
  const foot = 0.46;
  for (const side of [-1, 1])
    kit.shape(bevelled(0.06, 1.5, 0.05, 0.01), 'solid', 0xd9d0ba, [side * 0.22, 0.75, -0.04], WHOLE);
  kit.shape(bevelled(0.66, 1.0, 0.035, 0.01), 'solid', 0xd9d0ba, [0, foot + 0.48, 0], WHOLE);
  kit.slab('solid', 0xc9bfa6, [0, foot + 1.005, 0.03], [0.72, 0.03, 0.13], [0.14, 0, 0]);
  hang('rescue', [0, foot, 0.019]);
  const at: Point = [0, foot + 0.485, 0.095];
  const r = 0.236;
  kit.shape(RING, 'solid', 0xf0eadb, at, [r, r, r * 0.9]);
  for (let i = 0; i < 4; i++) {
    const turn = 0.53 + (i * Math.PI) / 2;
    kit.shape(BAND, 'trim', band, at, [r, r, r * 0.9], [0, 0, turn]);
    kit.shape(LOOP, 'trim', ROPE, [at[0], at[1], at[2] + 0.012], [r, r, r], [0, 0, turn + 0.5]);
  }
  for (const side of [-1, 1])
    kit.rod('iron', 0x3a3d40, [side * 0.09, at[1] + 0.155, 0.02], [side * 0.09, at[1] + 0.17, 0.2], 0.011);
}

function tideBoard(kit: StreetKit, hang: Hang) {
  kit.shape(bevelled(0.42, 0.58, 0.03, 0.008), 'solid', 0x5b4430, [0, 0.72, 0.05], WHOLE);
  hang('tides', [0, 0.44, 0.066]);
  for (const side of [-1, 1]) {
    kit.rod('iron', 0x3a3d40, [side * 0.14, 1.0, 0.05], [side * 0.14, RAIL - DECK + 0.05, 0.02], 0.007);
    kit.rod('iron', 0x3a3d40, [side * 0.14, RAIL - DECK + 0.05, 0.03], [side * 0.14, RAIL - DECK + 0.05, -0.04], 0.007);
  }
  kit.slab('solid', 0x5b4430, [0, 0.435, 0.085], [0.36, 0.014, 0.05]);
  kit.rod('trim', 0xf4f1e6, [0.08, 0.448, 0.09], [0.13, 0.448, 0.086], 0.007);
}

function crate(kit: StreetKit, hang: Hang, name: 'eels' | 'wayUp', wood: number) {
  const [wide, tall, deep] = [0.56, 0.44, 0.46];
  kit.shape(
    bevelled(wide - 0.006, tall - 0.02, deep - 0.006, 0.006),
    'solid',
    tinted(wood, 0.72),
    [0, tall / 2, 0],
    WHOLE
  );
  for (let i = 0; i < 4; i++)
    kit.slab(
      'solid',
      tinted(wood, 0.92 + (i % 3) * 0.09),
      [0, tall - 0.006, -deep / 2 + 0.058 + i * 0.115],
      [wide + 0.01, 0.022, 0.106]
    );
  for (const [turn, out] of [
    [0, deep / 2],
    [Math.PI, deep / 2],
  ] as const)
    hang(name, [0, 0, (turn ? -1 : 1) * (out + 0.002)], turn);
  for (const side of [-1, 1])
    for (let i = 0; i < 4; i++)
      kit.slab(
        'solid',
        tinted(wood, 0.86 + (i % 2) * 0.14),
        [(side * wide) / 2, 0.055 + i * 0.11, 0],
        [0.016, 0.1, deep]
      );
}

function barrel(kit: StreetKit) {
  kit.shape(turned('pier barrel', BARREL, 14), 'solid', 0x7a5636, [0, 0, 0], WHOLE);
  for (const [y, r] of [
    [0.055, 0.213],
    [0.19, 0.241],
    [0.39, 0.241],
    [0.525, 0.213],
  ])
    kit.shape(TURN, 'iron', 0x4a4d50, [0, y, 0], [r, r, 0.09], [Math.PI / 2, 0, 0]);
}

function gull(kit: StreetKit) {
  for (const side of [-1, 1]) {
    kit.rod('trim', 0xd98a3a, [side * 0.026, 0, 0.005], [side * 0.024, 0.09, -0.004], 0.006);
    kit.slab('trim', 0xd98a3a, [side * 0.027, 0.004, 0.022], [0.034, 0.006, 0.045]);
    kit.shape(
      DOME,
      'trim',
      0x9aa4ac,
      [side * 0.048, 0.125, -0.035],
      [0.032, 0.062, 0.15],
      [-0.16, side * 0.09, side * 0.5]
    );
    kit.ball('trim', 0x1b1c1e, [side * 0.031, 0.247, 0.098], [0.006, 0.007, 0.007]);
  }
  kit.shape(DOME, 'trim', 0xf4f3ee, [0, 0.13, 0], [0.066, 0.062, 0.135], [-0.2, 0, 0]);
  kit.shape(DOME, 'trim', 0xf4f3ee, [0, 0.13, 0], [0.066, 0.055, 0.135], [Math.PI - 0.2, 0, 0]);
  kit.rod('trim', 0xf4f3ee, [0, 0.14, 0.06], [0, 0.23, 0.085], 0.036);
  kit.ball('trim', 0xf4f3ee, [0, 0.238, 0.088], [0.041, 0.04, 0.047]);
  kit.rod('trim', 0xe2b23c, [0, 0.232, 0.12], [0, 0.222, 0.178], 0.009);
  kit.slab('trim', 0x26282b, [0, 0.142, -0.17], [0.05, 0.014, 0.1], [0.12, 0, 0]);
}

function stringLights(kit: StreetKit, x: number, from: number, to: number) {
  const spans = Math.max(1, Math.round((to - from) / STANCHIONS));
  const [long, high] = [(to - from) / spans, RAIL + 0.07];
  const sag = (t: number) => high - 0.13 * (1 - (2 * t - 1) ** 2);
  for (let i = 0; i < spans; i++) {
    const at = (t: number): Point => [x, sag(t), from + (i + t) * long];
    for (let k = 0; k < 7; k++) {
      kit.rod('iron', 0x202325, at(k / 7), at((k + 1) / 7), 0.0045);
      const [, y, z] = at((k + 0.5) / 7);
      kit.rod('iron', 0x202325, [x, y, z], [x, y - 0.025, z], 0.009);
      kit.bud('glow', lit([0xffd28a, 0xffb765, 0xffe0ae][(i + k) % 3], 1.7), [x, y - 0.045, z], 0.024, k);
    }
  }
}

export function mooringLine(kit: StreetKit, from: Point, to: Point, sag: number) {
  const at = (t: number): Point => [
    from[0] + (to[0] - from[0]) * t,
    from[1] + (to[1] - from[1]) * t - sag * (1 - (2 * t - 1) ** 2),
    from[2] + (to[2] - from[2]) * t,
  ];
  for (let i = 0; i < 9; i++) kit.rod('trim', tinted(ROPE, i % 2 ? 0.9 : 1.05), at(i / 9), at((i + 1) / 9), 0.017);
}

export function dressPier(kit: StreetKit, { width, from, to }: PierSize, paint: PierPaint): THREE.BufferGeometry {
  const prints: THREE.BufferGeometry[] = [];
  const edge = width / 2 - 0.08;
  const stand: Fit = ([x, y, z], turn, draw) => {
    const hang: Hang = (name, at, spin = 0) => {
      const sheet = pierPrints.printSheet(name).rotateY(spin);
      sheet.computeBoundingBox();
      const foot = sheet.boundingBox?.min.y ?? 0;
      prints.push(
        sheet
          .translate(at[0], at[1] - foot, at[2])
          .rotateY(turn)
          .translate(x, y, z)
      );
    };
    kit.at(x, y, z, turn, () => draw(hang));
  };
  const inward = -Math.PI / 2;

  stand([edge - 0.09, DECK, 2.0], inward, (hang) => rescueBoard(kit, paint.buoy, hang));
  stand([edge - 0.08, DECK, 3.62], inward, (hang) => timetable(kit, paint, hang));
  stand([edge, DECK, 5.0], inward, (hang) => tideBoard(kit, hang));
  stand([edge - 0.32, DECK, 6.02], inward + 0.07, (hang) => crate(kit, hang, 'eels', WOOD));
  stand([edge - 0.31, DECK, 6.64], inward - 0.05, (hang) => crate(kit, hang, 'wayUp', 0xa9824f));
  stand([edge - 0.27, DECK + 0.446, 6.32], inward + 0.32, (hang) => crate(kit, hang, 'wayUp', 0xa9824f));
  stand([edge - 0.3, DECK, to - 1.12], 0, () => barrel(kit));

  const post = from + 0.12;
  stand([width / 2 + 0.02, 0, post - 0.062], Math.PI, (hang) => {
    kit.shape(bevelled(0.47, 0.61, 0.03, 0.008), 'solid', 0x33413a, [0, 1.69, 0], WHOLE);
    hang('rules', [0, 1.4, 0.016]);
  });
  stand([-width / 2 - 0.02, 0, post - 0.058], Math.PI, (hang) => {
    kit.slab('solid', 0x33413a, [0, 1.45, 0], [0.26, 0.12, 0.02]);
    hang('bell', [0, 1.4, 0.011]);
  });
  kit.at(-width / 2 + 0.24, 1.72, post, 0, () => {
    kit.rod('iron', paint.iron, [-0.24, 0.24, 0], [0.03, 0.24, 0], 0.016);
    kit.rod('iron', paint.iron, [-0.24, 0.08, 0], [-0.06, 0.24, 0], 0.01);
    kit.shape(BELL, 'iron', BRASS, [0, 0.04, 0], WHOLE);
    kit.ball('iron', 0x5a4a2a, [0, 0.03, 0], [0.024, 0.024, 0.024]);
    kit.rod('trim', ROPE, [0, 0.02, 0], [0.01, -0.3, 0], 0.009);
    kit.ball('trim', ROPE, [0.01, -0.32, 0], [0.024, 0.034, 0.024]);
  });
  stand([-edge + 0.03, DECK, GATE.from - 0.55], Math.PI / 2, (hang) => {
    kit.slab('solid', 0x33302a, [0, 0.67, 0], [0.64, 0.13, 0.016]);
    hang('step', [0, 0.615, 0.009]);
  });
  const perch = new THREE.Matrix4().makeRotationY(inward + 0.5).setPosition(edge, RAIL + 0.055, 5.72);
  kit.within(perch.scale(new THREE.Vector3(1.4, 1.4, 1.4)), () => gull(kit));

  for (const side of [-1, 1]) {
    if (side > 0) stringLights(kit, edge + 0.045, from + 0.3, to - 0.15);
    else {
      stringLights(kit, -edge - 0.045, from + 0.3, GATE.from);
      stringLights(kit, -edge - 0.045, GATE.to, to - 0.15);
    }
  }
  return mergeGeometries(prints);
}
