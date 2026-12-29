import * as THREE from 'three';
import { DISC } from './front-shapes';
import type { Profile } from './lathe';
import { limb } from './stagecraft/bank-limb';
import { type Point, type Shade, type StreetKit, shade } from './street-kit';

type Garment = 'gown' | 'skirt' | 'coat';

export interface Outfit {
  garment: Garment;
  cloth: Shade;
  trim: Shade;
  wood?: number;
}

const WOOD = 0xa89c8c;
const BRASS = 0xb08a48;
const WAIST = 1.125;

interface Cut {
  profile: Profile;
  deep: number;
  pleats: number;
}

const CUTS: Record<Garment, Cut> = {
  gown: {
    profile: [
      [0.43, 0.02],
      [0.36, 0.22],
      [0.26, 0.6],
      [0.185, 0.93],
      [0.12, WAIST],
      [0.152, 1.28],
      [0.15, 1.35],
      [0.128, 1.352],
    ],
    deep: 0.82,
    pleats: 9,
  },
  skirt: {
    profile: [
      [0.27, 0.5],
      [0.21, 0.74],
      [0.176, 0.95],
      [0.12, WAIST],
      [0.153, 1.28],
      [0.166, 1.39],
      [0.075, 1.465],
    ],
    deep: 0.76,
    pleats: 7,
  },
  coat: {
    profile: [
      [0.17, 0.56],
      [0.215, 0.55],
      [0.195, 0.85],
      [0.165, 1.08],
      [0.178, 1.28],
      [0.182, 1.4],
      [0.09, 1.48],
      [0.075, 1.52],
    ],
    deep: 0.72,
    pleats: 0,
  },
};

const TORSO: Profile = [
  [0.1, 0.88],
  [0.168, 0.95],
  [0.113, 1.13],
  [0.146, 1.28],
  [0.158, 1.39],
  [0.07, 1.46],
  [0.043, 1.5],
  [0.043, 1.6],
];

function sewn({ profile, deep, pleats }: Cut, sides: number): THREE.BufferGeometry {
  const made = new THREE.LatheGeometry(
    profile.map(([radius, y]) => new THREE.Vector2(radius, y)),
    sides
  );
  const { position } = made.attributes;
  const [foot, head] = [profile[0][1], profile[profile.length - 1][1]];
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const loose = pleats ? 0.09 * Math.max(0, 1 - (y - foot) / (head - foot)) : 0;
    const fold = 1 + loose * Math.sin(Math.atan2(x, z) * pleats);
    position.setXYZ(i, x * fold, y, z * fold * deep);
  }
  made.computeVertexNormals();
  return made;
}

const cache = new Map<string, THREE.BufferGeometry>();
function kept(name: string, make: () => THREE.BufferGeometry) {
  const known = cache.get(name) ?? make();
  cache.set(name, known);
  return known;
}

const HEAD = new THREE.SphereGeometry(1, 14, 10);
const HAND = new THREE.SphereGeometry(1, 8, 6).translate(0, -0.8, 0);
const DOWN = new THREE.Vector3(0, -1, 0);
const WHOLE: Point = [1, 1, 1];

function along(from: Point, to: Point): Point {
  const way = new THREE.Vector3(...to).sub(new THREE.Vector3(...from)).normalize();
  const { x, y, z } = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(DOWN, way));
  return [x, y, z];
}

function arm(kit: StreetKit, side: number, bent: boolean, { garment, cloth, wood = WOOD }: Outfit) {
  const bare = garment === 'gown';
  const shoulder: Point = [side * 0.15, 1.385, 0];
  const elbow: Point = bent ? [side * 0.33, 1.13, 0.02] : [side * 0.215, 1.12, -0.02];
  const wrist: Point = bent ? [side * 0.2, 0.98, 0.12] : [side * 0.225, 0.88, 0.06];
  const thick = bare ? 0.036 : 0.05;
  const half = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const sleeve = kept(`arm ${side} ${bent} ${bare} ${kit.fine}`, () =>
    limb(
      [
        [...shoulder, thick * 0.72],
        [...half(shoulder, elbow), thick * 0.95],
        [...elbow, thick * 0.86],
        [...half(elbow, wrist), thick * 0.78],
        [...wrist, bare ? 0.021 : 0.036],
      ],
      { sides: kit.fine ? 8 : 5, steps: kit.fine ? 10 : 5 }
    )
  );
  kit.shape(sleeve, 'solid', bare ? wood : cloth, [0, 0, 0], WHOLE);
  const joint = thick * 1.16;
  kit.shape(HEAD, 'solid', bare ? wood : cloth, shoulder, [joint, joint, joint]);
  const lie = along(elbow, wrist);
  if (!bare)
    kit.shape(
      DISC,
      'solid',
      shade(cloth).clone().multiplyScalar(0.6),
      wrist,
      [0.036, 0.036, 1],
      [lie[0] + Math.PI / 2, lie[1], lie[2]]
    );
  kit.shape(HAND, 'solid', wood, wrist, [0.019, 0.062, 0.034], lie);
  if (kit.fine)
    kit.rod(
      'solid',
      wood,
      [wrist[0], wrist[1] - 0.012, wrist[2] + 0.018],
      [wrist[0] - side * 0.012, wrist[1] - 0.058, wrist[2] + 0.052],
      0.0095
    );
}

export function windowDummy(kit: StreetKit, [x, y, z]: Point, outfit: Outfit, turn: number) {
  const { garment, cloth, trim, wood = WOOD } = outfit;
  const cut = CUTS[garment];
  const sides = kit.fine ? (cut.pleats ? 36 : 14) : cut.pleats ? 18 : 9;
  kit.at(x, y, z, turn, () => {
    kit.shape(
      kept(`torso ${kit.fine}`, () => sewn({ profile: TORSO, deep: 0.7, pleats: 0 }, kit.fine ? 14 : 8)),
      'solid',
      wood,
      [0, 0, 0],
      WHOLE
    );
    kit.shape(HEAD, 'solid', wood, [0, 1.68, 0.012], [0.072, 0.108, 0.088]);
    if (kit.fine)
      kit.shape(
        kept('collar', () => new THREE.CylinderGeometry(0.046, 0.046, 0.016, 10)),
        'solid',
        BRASS,
        [0, 1.555, 0],
        WHOLE
      );
    kit.shape(
      kept(`${garment} ${kit.fine}`, () => sewn(cut, sides)),
      'solid',
      cloth,
      [0, 0, 0],
      WHOLE
    );
    const pose = turn < 0 ? -1 : 1;
    for (const side of [-1, 1]) {
      arm(kit, side, side === pose, outfit);
      if (garment === 'gown') continue;
      const coat = garment === 'coat';
      kit.rod(
        'solid',
        coat ? trim : wood,
        [side * 0.085, 0.92, 0],
        [side * 0.1, 0.05, side * 0.04],
        coat ? 0.066 : 0.042
      );
      kit.box('solid', 0x1c1716, [side * 0.1, 0, 0.05 + side * 0.04], [0.08, 0.07, 0.24]);
    }
    if (garment === 'coat') {
      for (const side of [-1, 1])
        kit.sheet('solid', trim, [side * 0.05 - 0.04, 1.12, 0.137], [0.08, 0, 0], [side * 0.03, 0.32, -0.01]);
      return;
    }
    const band = kept(`band ${garment} ${kit.fine}`, () =>
      sewn(
        {
          profile: [
            [0.118, WAIST - 0.034],
            [0.143, WAIST - 0.03],
            [0.137, WAIST],
            [0.141, WAIST + 0.026],
            [0.118, WAIST + 0.03],
          ],
          deep: cut.deep,
          pleats: 0,
        },
        kit.fine ? 20 : 10
      )
    );
    kit.shape(band, 'solid', trim, [0, 0, 0], WHOLE);
    if (kit.fine) kit.box('solid', BRASS, [0, WAIST - 0.022, 0.143 * cut.deep], [0.05, 0.044, 0.014]);
  });
}
