import * as THREE from 'three';
import { FINE_RING, RING } from '../front-shapes';
import { lathed, type Profile } from '../lathe';
import { modelled } from '../modelled';
import { makeRng } from '../rng';
import type { Point, StreetKit } from '../street-kit';
import { pointedHat, sleeve } from './bond-street-hats';

const MIDNIGHT = new THREE.Color(0x2c3a90);
const INDIGO = new THREE.Color(0x141848);
const CLARET = new THREE.Color(0xa81c40);
const WINE = new THREE.Color(0x4e0a24);
const GOLD = new THREE.Color(0xe8a63c);
const CREAM = new THREE.Color(0xfff0d6);
const WHITE = new THREE.Color(1, 1, 1);

export const [HIS, HERS] = [-0.9, 0.95];

type Tone = (out: THREE.Color, y: number, angle: number, fold: number) => void;

/** Cloth hanging from the shoulders, with folds that grow deeper towards the hem. */
function draped(profile: Profile, { sides, pleats, tone }: { sides: number; pleats: number; tone: Tone }) {
  const shape = lathed(profile, sides);
  const { position } = shape.attributes;
  const top = profile[profile.length - 1][1];
  const color = new Float32Array(position.count * 3);
  const dye = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const angle = Math.atan2(x, z);
    const fold = Math.cos(angle * pleats);
    const deep = 1 + 0.085 * fold * Math.max(0, 1 - y / (top * 0.72));
    position.setXYZ(i, x * deep, y, z * deep * 0.86);
    tone(dye, y, angle, fold);
    dye.toArray(color, i * 3);
  }
  shape.setAttribute('color', new THREE.BufferAttribute(color, 3));
  shape.computeVertexNormals();
  return shape;
}

const ROBE: Profile = [
  [0.76, 0],
  [0.755, 0.075],
  [0.75, 0.085],
  [0.66, 0.6],
  [0.53, 1.2],
  [0.43, 1.72],
  [0.46, 2.15],
  [0.5, 2.5],
  [0.42, 2.7],
  [0.21, 2.8],
  [0.25, 3.04],
];
const GOWN: Profile = [
  [1.12, 0],
  [1.115, 0.08],
  [1.11, 0.09],
  [1.03, 0.51],
  [1.03, 0.52],
  [1.02, 0.59],
  [0.93, 0.6],
  [0.8, 1.06],
  [0.8, 1.07],
  [0.79, 1.14],
  [0.68, 1.15],
  [0.36, 1.62],
  [0.27, 1.8],
  [0.33, 2.1],
  [0.4, 2.36],
  [0.4, 2.44],
  [0.39, 2.45],
  [0.36, 2.52],
];

const star = (() => {
  const shape = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const [r, a] = [i % 2 ? 0.2 : 0.5, (i * Math.PI) / 4];
    shape[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r);
  }
  return new THREE.ShapeGeometry(shape);
})();

function embroidered(kit: StreetKit, profile: Profile, count: number, seed: number) {
  const rng = makeRng(seed);
  for (let i = 0; i < count; i++) {
    const y = 0.3 + 2.1 * ((i + rng() * 0.6) / count);
    const at = profile.findIndex(([, high]) => high > y);
    const [[r0, y0], [r1, y1]] = [profile[at - 1], profile[at]];
    const r = (r0 + ((r1 - r0) * (y - y0)) / (y1 - y0)) * 1.075 + 0.015;
    const angle = i * 2.4 + 0.5;
    const size = 0.13 + rng() * 0.14;
    const lean = -Math.atan2(r0 - r1, y1 - y0);
    kit.shape(
      star,
      'solid',
      GOLD,
      [Math.sin(angle) * r, y, Math.cos(angle) * r * 0.87],
      [size, size, 1],
      [lean, angle, 0]
    );
  }
}

function glove(kit: StreetKit, [x, y, z]: Point, colour: THREE.Color, turn: number) {
  kit.at(x, y, z, turn, () => {
    kit.ball('solid', colour, [0, 0, 0], [0.1, 0.07, 0.13]);
    for (let i = -1; i <= 1; i++) kit.rod('solid', colour, [i * 0.055, 0, 0.08], [i * 0.075, -0.02, 0.25], 0.03);
    kit.rod('solid', colour, [0.08, 0, 0.02], [0.17, 0.05, 0.1], 0.03);
  });
}

/** Two sets of evening clothes with nobody in them, arm in arm. Their hems are at y = 0. */
export function couple(fine: boolean) {
  return modelled((kit) => {
    const [sides, round] = fine ? [54, 10] : [27, 6];
    const his: Tone = (out, y, angle, fold) => {
      const front = Math.abs(angle);
      out.copy(MIDNIGHT).lerp(INDIGO, 0.5 - fold * 0.5);
      if (y < 0.08 || (front > 0.12 && front < 0.26) || y > 2.95) out.copy(GOLD);
      else if (front < 0.12) out.copy(CREAM);
    };
    const hers: Tone = (out, y, _, fold) => {
      out.copy(CLARET).lerp(WINE, 0.5 - fold * 0.5);
      if (y < 0.085 || (y > 0.515 && y < 0.595) || (y > 1.065 && y < 1.145) || y > 2.445) out.copy(GOLD);
    };
    kit.at(HIS, 0, 0, Math.PI / 2, () => {
      kit.shape(draped(ROBE, { sides, pleats: 9, tone: his }), 'solid', WHITE, [0, 0, 0], [1, 1, 1]);
      embroidered(kit, ROBE, fine ? 34 : 14, 11);
      kit.shape(fine ? FINE_RING : RING, 'solid', GOLD, [0.13, 3.34, 0.2], [0.085, 0.085, 0.1]);
      for (const side of [-1, 1])
        sleeve(
          kit,
          'solid',
          CREAM,
          [
            [side * 0.02, 3.2, 0.24],
            [side * 0.17, 3.15, 0.25],
            [side * 0.3, 3.22, 0.2],
            [side * 0.29, 3.32, 0.18],
          ],
          [0.055, 0.012],
          { sides: 6 }
        );
      const tilted = new THREE.Matrix4().makeRotationZ(-0.1).scale(new THREE.Vector3(0.56, 0.68, 0.56));
      kit.within(tilted.setPosition(0, 3.52, 0), () => pointedHat(kit, 'solid', MIDNIGHT, GOLD, fine ? 18 : 10));
    });
    kit.at(HERS, 0, 0, -Math.PI / 2, () => {
      kit.shape(draped(GOWN, { sides, pleats: 13, tone: hers }), 'solid', WHITE, [0, 0, 0], [1, 1, 1]);
      embroidered(kit, GOWN, fine ? 26 : 10, 23);
      for (let i = 0; i < 13; i++) {
        const angle = (i / 13) * Math.PI * 2;
        const drop = Math.max(0, Math.cos(angle)) * 0.13;
        const size = 0.03 + drop * 0.14;
        kit.ball('solid', CREAM, [Math.sin(angle) * 0.17, 2.78 - drop, Math.cos(angle) * 0.17], [size, size, size]);
      }
      for (const side of [-1, 1]) kit.ball('solid', GOLD, [side * 0.19, 3.02, 0.02], [0.035, 0.07, 0.035]);
      const tilted = new THREE.Matrix4().makeRotationX(-0.16).scale(new THREE.Vector3(0.6, 0.5, 0.6));
      kit.within(tilted.setPosition(0, 3.26, -0.04), () => pointedHat(kit, 'solid', CLARET, GOLD, fine ? 18 : 10));
      sleeve(
        kit,
        'solid',
        CREAM,
        [
          [0.3, 3.34, 0],
          [0.5, 3.62, -0.15],
          [0.62, 3.6, -0.5],
          [0.52, 3.36, -0.78],
        ],
        [0.09, 0.03],
        { sides: 6 }
      );
    });
    const arm = (colour: THREE.Color, path: readonly Point[], widths: readonly [number, number]) =>
      sleeve(kit, 'solid', colour, path, widths, { sides: round });
    arm(
      MIDNIGHT,
      [
        [HIS, 2.58, 0.36],
        [-0.62, 2.28, 0.92],
        [-0.18, 2.5, 1.34],
      ],
      [0.17, 0.27]
    );
    arm(
      MIDNIGHT,
      [
        [HIS, 2.58, -0.36],
        [-0.34, 2.12, -0.72],
        [0.36, 1.92, -0.5],
      ],
      [0.17, 0.27]
    );
    arm(
      CREAM,
      [
        [HERS, 2.4, 0.34],
        [0.62, 2.2, 0.9],
        [0.08, 2.5, 1.42],
      ],
      [0.08, 0.05]
    );
    arm(
      CREAM,
      [
        [HERS, 2.4, -0.34],
        [0.2, 2.42, -0.62],
        [-0.52, 2.72, -0.38],
      ],
      [0.08, 0.05]
    );
    glove(kit, [-0.06, 2.52, 1.44], WHITE, 0.6);
    glove(kit, [0.52, 1.9, -0.42], WHITE, 1.2);
    glove(kit, [-0.6, 2.74, -0.34], CREAM, -1.4);
  });
}
