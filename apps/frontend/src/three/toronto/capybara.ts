import * as THREE from 'three';
import { WHOLE } from '../court-kit';
import { BALL, PEA } from '../goods-shapes';
import { limb } from '../stagecraft/bank-limb';
import type { Point, StreetKit } from '../street-kit';
import { ease, type Form, once, sculpted } from './bandit';

const SIDES = [-1, 1] as const;
const FUR = new THREE.Color(0x9c6c40);
const BACK = new THREE.Color(0x74492a);
const CHEEK = new THREE.Color(0xb98d5e);
const MUZZLE = new THREE.Color(0x4b3324);
const [FOOT, EYE] = [0x3d2b20, 0x120d0a];
const BLOSSOM = [0xffd9e6, 0xffc4d8, 0xfff0f4, 0xffb3cd];

const squared = (x: number, y: number, z: number, n: number) =>
  (Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n) ** (-1 / n);

const barrel: Form = (x, y, z) => {
  const out = squared(x, y, z, 2.35);
  const [front, rump] = [ease(0.3, 1, z), ease(-0.1, -0.8, z)];
  const coat = FUR.clone()
    .lerp(BACK, ease(0.1, 0.9, y) * 0.75)
    .lerp(CHEEK, ease(-0.2, -0.9, y) * 0.6);
  return {
    at: [
      x * out * (0.235 - 0.055 * front),
      0.45 + y * out * (0.235 - 0.03 * front) + 0.035 * rump + 0.2 * front,
      z * out * 0.46 - 0.02,
    ],
    coat,
  };
};

const face: Form = (x, y, z) => {
  const [front, back] = [ease(-0.2, 0.7, z), ease(0, -1, z)];
  const out = squared(x, y, z, 2 + 1.7 * front);
  const jaw = ease(0, -0.9, y);
  const coat = FUR.clone()
    .lerp(BACK, ease(0.35, 0.95, y) * 0.7)
    .lerp(CHEEK, ease(0.3, 0.8, Math.abs(x)) * ease(0.5, -0.1, y) * 0.75)
    .lerp(MUZZLE, ease(0.66, 0.92, z) * 0.92);
  return {
    at: [
      x * out * (0.122 - 0.022 * front + 0.016 * jaw * back),
      y * out * (0.128 - 0.014 * front * jaw) - 0.014 * back,
      z * out * 0.205,
    ],
    coat,
  };
};

const [FINE_BARREL, FINE_FACE] = [once(() => sculpted(30, 34, barrel)), once(() => sculpted(26, 30, face))];
const [PLAIN_BARREL, PLAIN_FACE] = [once(() => sculpted(9, 12, barrel)), once(() => sculpted(8, 12, face))];

function legs(kit: StreetKit, stride: number) {
  const build = kit.fine ? { sides: 10, steps: 9 } : { sides: 6, steps: 4 };
  for (const side of SIDES)
    for (const front of [true, false]) {
      const step = (front === side > 0 ? 1 : -1) * stride;
      const [x, z] = [side * (front ? 0.13 : 0.145), front ? 0.24 : -0.27];
      const leg = limb(
        front
          ? [
              [x * 0.9, 0.42, z, 0.1],
              [x, 0.26, z + step * 0.3, 0.068],
              [x, 0.13, z + step * 0.7 + 0.012, 0.043],
              [x, 0.03, z + step, 0.04],
            ]
          : [
              [x * 0.85, 0.44, z + 0.02, 0.15],
              [x, 0.28, z + step * 0.3 + 0.02, 0.098],
              [x, 0.14, z + step * 0.7 - 0.05, 0.046],
              [x, 0.03, z + step - 0.01, 0.041],
            ],
        build
      );
      kit.shape(leg, 'solid', FUR.clone().lerp(BACK, 0.45), [0, 0, 0], WHOLE);
      leg.dispose();
      const at: Point = [x, 0.024, z + step + 0.022];
      if (!kit.fine) {
        kit.ball('solid', FOOT, at, [0.05, 0.026, 0.075]);
        continue;
      }
      kit.shape(BALL, 'solid', FOOT, at, [0.048, 0.026, 0.066]);
      const toes = front ? 4 : 3;
      for (let toe = 0; toe < toes; toe++) {
        const off = toe - (toes - 1) / 2;
        const place: Point = [at[0] + off * 0.026, 0.014, at[2] + 0.066 - Math.abs(off) * 0.009];
        kit.shape(PEA, 'solid', FOOT, place, [0.014, 0.014, 0.028], [0, off * 0.18, 0]);
      }
    }
}

function features(kit: StreetKit) {
  for (const side of SIDES) {
    const lean: Point = [-0.25, side * 0.5, side * -0.3];
    if (!kit.fine) {
      kit.ball('solid', MUZZLE, [side * 0.078, 0.128, -0.12], [0.03, 0.04, 0.02]);
      kit.ball('solid', EYE, [side * 0.107, 0.066, -0.012], [0.014, 0.02, 0.022]);
      continue;
    }
    kit.shape(BALL, 'solid', BACK, [side * 0.078, 0.126, -0.125], [0.031, 0.04, 0.016], lean);
    kit.shape(BALL, 'solid', MUZZLE, [side * 0.08, 0.126, -0.115], [0.023, 0.03, 0.011], lean);
    kit.shape(BALL, 'solid', BACK, [side * 0.1005, 0.066, -0.012], [0.0115, 0.022, 0.03]);
    kit.shape(BALL, 'iron', EYE, [side * 0.105, 0.065, -0.009], [0.0115, 0.0165, 0.02]);
    kit.shape(PEA, 'ware', 0xffffff, [side * 0.115, 0.072, -0.002], [0.003, 0.004, 0.004]);
    kit.shape(BALL, 'solid', EYE, [side * 0.042, 0.052, 0.199], [0.013, 0.009, 0.01], [0, 0, side * 0.5]);
    for (let i = 0; i < 4; i++)
      kit.rod(
        'solid',
        0xd8c4a4,
        [side * 0.075, -0.012 - i * 0.012, 0.17],
        [side * 0.2, -0.002 - i * 0.03, 0.185 - i * 0.012],
        0.0011
      );
  }
  if (!kit.fine) return;
  const smile = limb(
    [
      [-0.098, -0.052, 0.1, 0.0045],
      [-0.07, -0.062, 0.186, 0.0045],
      [0, -0.052, 0.205, 0.0045],
      [0.07, -0.062, 0.186, 0.0045],
      [0.098, -0.052, 0.1, 0.0045],
    ],
    { sides: 5, steps: 18 }
  );
  kit.shape(smile, 'solid', EYE, [0, 0, 0], WHOLE);
  smile.dispose();
  kit.slab('solid', EYE, [0, 0.0, 0.2045], [0.004, 0.08, 0.004]);
}

function flower(kit: StreetKit, [x, y, z]: Point, colour: number, nod: number) {
  if (!kit.fine) {
    kit.bud('solid', colour, [x, y, z], 0.05, nod);
    return;
  }
  kit.at(x, y, z, nod * 0.9, () => {
    for (let petal = 0; petal < 5; petal++) {
      const turn = (petal / 5) * Math.PI * 2;
      const [px, py] = [Math.sin(turn) * 0.03, Math.cos(turn) * 0.03];
      kit.shape(PEA, 'solid', colour, [px, py, 0], [0.021, 0.03, 0.009], [0.22 * Math.cos(turn), 0, -turn]);
    }
    kit.shape(PEA, 'solid', 0xf2b13a, [0, 0, 0.007], [0.011, 0.011, 0.009]);
  });
}

function twig(kit: StreetKit) {
  const branch = limb(
    [
      [-0.3, -0.09, 0.19, 0.009],
      [-0.05, -0.052, 0.207, 0.012],
      [0.16, -0.045, 0.2, 0.011],
      [0.38, 0.02, 0.17, 0.006],
    ],
    { sides: 6, steps: 12 }
  );
  kit.shape(branch, 'solid', 0x5a4036, [0, 0, 0], WHOLE);
  branch.dispose();
  const spots: readonly Point[] = [
    [0.17, 0.0, 0.215],
    [0.22, -0.07, 0.205],
    [0.27, 0.03, 0.2],
    [0.32, -0.03, 0.19],
    [0.38, 0.05, 0.175],
    [0.41, 0.0, 0.165],
    [-0.2, -0.05, 0.205],
    [-0.27, -0.12, 0.2],
    [-0.32, -0.07, 0.19],
  ];
  for (const [i, at] of spots.entries()) flower(kit, at, BLOSSOM[i % 4], i);
}

interface Mood {
  look?: number;
  stride?: number;
  twig?: boolean;
}

export function capybara(
  kit: StreetKit,
  at: Point,
  size: number,
  yaw: number,
  { look = 0, stride = 0.05, twig: carries = false }: Mood = {}
) {
  const place = new THREE.Matrix4().makeRotationY(yaw).setPosition(...at);
  kit.within(place.scale(new THREE.Vector3(size, size, size)), () => {
    kit.shape(kit.fine ? FINE_BARREL() : PLAIN_BARREL(), 'solid', 0xffffff, [0, 0, 0], WHOLE);
    legs(kit, stride);
    kit.at(0, 0.68, 0.45, look, () => {
      kit.shape(kit.fine ? FINE_FACE() : PLAIN_FACE(), 'solid', 0xffffff, [0, 0, 0.09], WHOLE);
      kit.at(0, 0, 0.09, 0, () => {
        features(kit);
        if (carries) twig(kit);
      });
    });
  });
}
