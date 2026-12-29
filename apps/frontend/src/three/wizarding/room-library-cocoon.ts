import * as THREE from 'three';
import { lathed } from '../lathe';
import type { Spot } from '../tube-light';
import { type Alcove, CLOTH, COPPER, TONES } from './room-library-kit';
import { COCOON } from './room-library-plan';
import { type WingDust, wingSheet } from './room-library-wings';
import { quads } from './room-nook';

const { hook, top, tip } = COCOON;
const GIRTH = 0.182;
export const girthAt = (y: number) => {
  const share = THREE.MathUtils.clamp((y - tip) / (top - tip), 0, 1);
  return GIRTH * Math.sin(Math.PI * share ** 0.86) ** 0.55;
};

const PAPER = {
  root: [0xc05a1a, 0.34],
  ridge: [0xffc67c, 0.62],
  edge: [0xf09a48, 0.5],
  tip: [0xffd896, 0.8],
  under: [0xffbf6c, 0.78],
} as const;
const DYED = { ...PAPER, ridge: [0xe2b0d8, 0.6], edge: [0xb98ac4, 0.5], tip: [0xf0cbee, 0.74] } as const;

const lit = ([ink, power]: readonly [number, number]) => new THREE.Color(ink).multiplyScalar(power);
const round = (radius: number, turn: number, y: number): Spot => [Math.cos(turn) * radius, y, Math.sin(turn) * radius];

function scales(den: Alcove) {
  const [gap, long, around] = den.fine ? [0.128, 0.215, 6] : [0.24, 0.36, 5];
  const position: number[] = [];
  const colour: number[] = [];
  const index: number[] = [];
  const put = (spots: readonly Spot[], hues: readonly THREE.Color[], faces: readonly number[]) => {
    const first = position.length / 3;
    position.push(...spots.flat());
    for (const { r, g, b } of hues) colour.push(r, g, b);
    index.push(...faces.map((corner) => first + corner));
  };
  const rows = Math.floor((top - tip - long) / gap);
  for (let row = 0; row <= rows; row++) {
    const low = tip + 0.05 + row * gap;
    const [middle, high] = [low + long * 0.46, low + long];
    const budClosed = 0.018 - girthAt(low);
    const flare = row ? 0.024 + 0.014 * Math.sin((Math.PI * row) / rows) : budClosed;
    const half = (Math.PI / around) * 1.12;
    const { root, ridge, edge, tip: end, under } = row % 3 === 1 ? DYED : PAPER;
    const [dark, warm, rim, bright, inner] = [root, ridge, edge, end, under].map(lit);
    for (let i = 0; i < around; i++) {
      const turn = ((i + (row % 2) / 2) / around) * Math.PI * 2;
      const [above, beside, below] = [girthAt(high) - 0.012, girthAt(middle) + 0.008, girthAt(low) + flare];
      const spots: Spot[] = [
        round(above, turn + half * 0.62, high),
        round(above, turn - half * 0.62, high),
        round(beside, turn - half, middle),
        round(below, turn, low),
        round(beside, turn + half, middle),
        round(beside + 0.012, turn, middle),
      ];
      if (den.fine) {
        put(spots, [dark, dark, rim, bright, rim, warm], [1, 0, 5, 2, 1, 5, 3, 2, 5, 4, 3, 5, 0, 4, 5]);
      } else put(spots.slice(0, 5), [dark, dark, rim, bright, rim], [1, 0, 4, 2, 1, 4, 3, 2, 4]);
      const back = spots.slice(2, 5).map(([x, y, z]): Spot => [x * 0.985, y, z * 0.985]);
      put(back, [inner, bright, inner], [0, 1, 2]);
    }
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  made.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  made.setIndex(index);
  made.computeVertexNormals();
  den.glow(made, 0xffffff, 1);
}

interface Flyer {
  y: number;
  kind: WingDust;
  pace: number;
  start: number;
}
export const FLYERS: readonly Flyer[] = [
  { y: 2.56, kind: 'ember', pace: 0.34, start: 0.6 },
  { y: 3.36, kind: 'dusk', pace: -0.27, start: 3.2 },
  { y: 4.98, kind: 'moss', pace: 0.3, start: 5.0 },
];
const ROUND = { x: 0.32, z: 0.43 };
const SPAN = 0.082;

const REACH = 0.25;
const TILT = 0.12;

export function flight({ y, pace, start }: Flyer, seconds: number): THREE.Matrix4 {
  const turn = start + seconds * pace;
  const way = Math.sign(pace);
  const [x, z] = [Math.cos(turn) * ROUND.x, Math.sin(turn) * ROUND.z];
  const heading = Math.atan2(-z * way, x * way);
  return new THREE.Matrix4()
    .makeRotationFromEuler(new THREE.Euler(-0.24, heading, way * TILT, 'YXZ'))
    .setPosition(x, y + 0.02 * Math.sin(seconds * 0.9 + start), z);
}
export const beat = (seconds: number, { start }: Flyer) =>
  0.34 + 0.62 * Math.sin(seconds * 5.1 + start * 3) * (0.62 + 0.38 * Math.sin(seconds * 0.7 + start));

const FUR = [
  [0, -0.052],
  [0.0095, -0.034],
  [0.0085, -0.006],
  [0.0135, 0.012],
  [0.0095, 0.03],
  [0, 0.044],
] as const;
const feeler = (side: number): Spot[] => [
  [side * 0.004, 0.008, 0.036],
  [side * 0.016, 0.02, 0.062],
  [side * 0.036, 0.028, 0.074],
  [side * 0.02, 0.026, 0.074],
];

function moth(den: Alcove, flyer: Flyer, body: number, wings: number) {
  const here = den.placed(flight(flyer, 0));
  const inwards = -Math.sign(flyer.pace);
  const rise = 0.05 + REACH * TILT;
  den.loose(body, () => {
    here.shape(lathed(FUR, den.fine ? 5 : 4).rotateX(Math.PI / 2), 0xb49a6c, [0, 0.004, 0], CLOTH);
    here.shape(quads([feeler(1), feeler(-1)]), 0x6b4a32, undefined, CLOTH);
    const wire: Spot[] = [
      [0, 0.014, 0],
      [inwards * REACH * 0.45, rise + 0.014, 0],
      [inwards * REACH, rise, 0],
    ];
    here.pipe(wire, 0.0022, TONES.copper, COPPER, 3, 2);
  });
  for (const [i, way] of ([1, -1] as const).entries())
    den.loose(wings + i, () => {
      const spread = here.placed(new THREE.Matrix4().makeRotationZ(way * beat(0, flyer)));
      for (const behind of [false, true])
        spread.sheet(
          flyer.kind,
          wingFlat(way, behind)
            .scale(SPAN, SPAN, SPAN)
            .translate(way * 0.005, 0.006, 0)
        );
    });
}

const wingFlat = (way: 1 | -1, behind: boolean) =>
  wingSheet(way === 1 ? -1 : 1, 0, behind)
    .rotateX(-Math.PI / 2)
    .rotateY(Math.PI);

export function cocoon(den: Alcove, part: number, moths: number) {
  den.loose(part, () => {
    scales(den);
    const rings = den.fine ? 6 : 5;
    const heart = Array.from({ length: rings + 1 }, (_, i): [number, number] => {
      const y = tip + 0.08 + ((top - tip - 0.11) * i) / rings;
      return [Math.max(0, girthAt(y) - 0.026), y];
    });
    den.glow(lathed(heart, den.fine ? 6 : 5), 0xffcf86, 0.95);
    den.pipe(
      [
        [0, top - 0.05, 0],
        [0, hook + 0.03, 0],
      ],
      0.009,
      TONES.copper,
      COPPER,
      5
    );
    const sides = den.fine ? 7 : 5;
    den.shape(
      lathed(
        [
          [0.085, top - 0.115],
          [0.07, top - 0.06],
          [0.022, top - 0.01],
          [0.012, top + 0.05],
        ],
        sides
      ),
      TONES.copper,
      undefined,
      COPPER
    );
    den.shape(
      lathed(
        [
          [0, tip],
          [0.015, tip + 0.024],
          [0.006, tip + 0.044],
          [0.025, tip + 0.062],
        ],
        sides
      ),
      TONES.copper,
      undefined,
      COPPER
    );
    for (const { y } of FLYERS)
      den.shape(
        new THREE.TorusGeometry(girthAt(y) + 0.03, 0.0055, 3, den.fine ? 11 : 8),
        TONES.copper,
        [0, y + 0.05, 0],
        COPPER,
        [Math.PI / 2, 0, 0]
      );
  });
  den.shape(
    new THREE.CylinderGeometry(0.03, 0.075, 0.035, den.fine ? 10 : 6),
    TONES.copper,
    [0, hook + 0.028, 0],
    COPPER
  );
  FLYERS.forEach((flyer, i) => {
    moth(den, flyer, moths + i, moths + FLYERS.length + i * 2);
  });
}
