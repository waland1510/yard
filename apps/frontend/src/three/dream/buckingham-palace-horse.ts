import * as THREE from 'three';
import { CONE, FINE_RING, RING } from '../front-shapes';
import { BALL, PEA } from '../goods-shapes';
import { lathed } from '../lathe';
import { modelled } from '../modelled';
import { type Cast, clay, type Limb, type Lump, sculpt, sculptAhead } from '../sculpture';
import { type Joint, limb } from '../stagecraft/bank-limb';
import type { Point } from '../street-kit';

const COAT = new THREE.Color(0xfffaf6);
const HOLLOWS = new THREE.Color(0xcfa8c4);
const MANE = 0xff8fc4;
const DEEP = 0xf2509c;
const GOLD = 0xf6c65a;

const BODY: (Lump | Limb)[] = [
  { at: [0, 1.24, -0.05], size: [0.32, 0.35, 0.74] },
  { at: [0, 1.3, 0.48], size: [0.27, 0.35, 0.34] },
  { at: [0, 1.33, -0.62], size: [0.33, 0.35, 0.4] },
  { from: [0, 1.42, 0.6], to: [0, 1.98, 0.9], thick: [0.25, 0.14] },
  { at: [0, 2.08, 1.0], size: [0.105, 0.13, 0.17] },
  { from: [0, 2.08, 1.04], to: [0, 1.82, 1.34], thick: [0.115, 0.075] },
  { from: [0.16, 1.12, 0.54], to: [0.15, 0.62, 0.55], thick: [0.12, 0.07] },
  { from: [0.15, 0.62, 0.55], to: [0.15, 0.18, 0.52], thick: [0.068, 0.045] },
  { from: [-0.16, 1.12, 0.56], to: [-0.15, 0.92, 1.0], thick: [0.12, 0.072] },
  { from: [-0.15, 0.92, 1.0], to: [-0.15, 0.55, 0.88], thick: [0.068, 0.045] },
  { from: [0.18, 1.14, -0.7], to: [0.17, 0.7, -0.84], thick: [0.18, 0.085] },
  { from: [0.17, 0.7, -0.84], to: [0.16, 0.18, -0.74], thick: [0.072, 0.045] },
  { from: [-0.18, 1.14, -0.68], to: [-0.17, 0.7, -0.72], thick: [0.18, 0.085] },
  { from: [-0.17, 0.7, -0.72], to: [-0.16, 0.18, -0.6], thick: [0.072, 0.045] },
];

const field = clay(BODY, 0.1);

const castAt = (fine: boolean): Cast => ({
  low: [-0.5, 0.06, -1.15],
  high: [0.5, 2.34, 1.5],
  cell: fine ? 0.05 : 0.1,
  colour: COAT,
  patina: HOLLOWS,
});

export const ponyAhead = (fine: boolean) => sculptAhead(field, castAt(fine));

const WHOLE: Point = [1, 1, 1];
export const TRACE = { side: 0.36, y: 0.785, z: -1.49 };
export const TERRET: Point = [0, 1.7, -0.1];

const SADDLE = { axis: 1.24, from: -0.36, to: 0.16, reach: 2.05 };

function saddlecloth(fine: boolean) {
  const hem = fine ? [0, 0.05, 0.13, 0.15] : [0, 0.1];
  const rows = [...hem, ...(fine ? [0.38, 0.62] : []), ...hem.map((share) => 1 - share).reverse()];
  const inside = Array.from({ length: fine ? 11 : 5 }, (_, i) => 0.1 + (0.8 * i) / (fine ? 10 : 4));
  const columns = [0, 0.02, 0.07, ...inside, 0.93, 0.98, 1];
  const cloth = new THREE.PlaneGeometry(1, 1, columns.length - 1, rows.length - 1);
  const { position } = cloth.attributes;
  const tones = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const [u, v] = [columns[i % columns.length], rows[Math.floor(i / columns.length)]];
    const angle = (0.5 - u) * 2 * SADDLE.reach;
    const [side, up, z] = [Math.sin(angle), Math.cos(angle), THREE.MathUtils.lerp(SADDLE.from, SADDLE.to, v)];
    let [low, high] = [0.1, 0.7];
    while (high - low > 0.002) {
      const middle = (low + high) / 2;
      if (field(side * middle, SADDLE.axis + up * middle, z) < 0) low = middle;
      else high = middle;
    }
    const isHem = u === 0 || u === 1 || v === 0 || v === 1;
    const r = low + (isHem ? -0.05 : fine ? 0.022 : 0.04);
    position.setXYZ(i, side * r, SADDLE.axis + up * r, z);
    const isTrim = fine && (Math.min(u, 1 - u) < 0.08 || Math.min(v, 1 - v) < 0.14);
    new THREE.Color(isTrim ? GOLD : DEEP).toArray(tones, i * 3);
  }
  cloth.setAttribute('color', new THREE.BufferAttribute(tones, 3));
  cloth.computeVertexNormals();
  return cloth;
}

const HOOF = lathed(
  [
    [0, 0],
    [0.08, 0],
    [0.074, 0.07],
    [0.058, 0.17],
    [0.05, 0.19],
    [0, 0.19],
  ],
  12
);
const PLAIN_HOOF = new THREE.CylinderGeometry(0.058, 0.08, 0.19, 6).translate(0, 0.095, 0);

const mane = (y: number, z: number, long: number, wide: number): Joint[] => [
  [-0.05, y - 0.03, z, 0.03],
  [0.03, y + 0.05, z - 0.02, 0.07],
  [wide, y - long * 0.25, z - 0.01, 0.075],
  [wide + 0.05, y - long * 0.65, z + 0.03, 0.05],
  [wide + 0.03, y - long, z - 0.02, 0.004],
];

const tail = (aside: number, i: number): Joint[] => [
  [aside * 0.03, 1.52, -0.94, 0.03],
  [aside * 0.07, 1.5, -1.12 - (i % 3) * 0.03, 0.06],
  [aside * 0.13, 1.16, -1.25 - (i % 2) * 0.05, 0.075],
  [aside * 0.12, 0.8, -1.2 - (i % 3) * 0.04, 0.062],
  [aside * 0.09, 0.5 - (i % 3) * 0.05, -1.3 + (i % 2) * 0.05, 0.004],
];

const plume = (lean: number, tall: number): Joint[] => [
  [0, 2.23, 0.98, 0.014],
  [lean * 0.1, 2.24 + tall * 0.32, 0.99, 0.05],
  [lean * 0.25, 2.24 + tall * 0.7, 0.97, 0.078],
  [lean * 0.42, 2.24 + tall, 0.89, 0.066],
  [lean * 0.55, 2.24 + tall * 1.02, 0.78, 0.042],
  [lean * 0.62, 2.24 + tall * 0.88, 0.71, 0.004],
];

/** A white pony in harness, stepping towards z. */
export const pony = (fine: boolean) =>
  modelled((kit) => {
    const cast = sculpt(field, castAt(fine));
    kit.shape(cast, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
    if (!fine)
      for (const part of BODY) {
        if ('from' in part && part.thick[1] < 0.05) kit.rod('solid', COAT, part.from, part.to, 0.055);
      }
    for (const [x, y, z, lift] of [
      [0.15, 0, 0.53, 0],
      [-0.15, 0.38, 0.84, 0.35],
      [0.16, 0, -0.73, 0],
      [-0.16, 0, -0.59, 0],
    ])
      kit.shape(fine ? HOOF : PLAIN_HOOF, 'solid', GOLD, [x, y, z], WHOLE, [lift, 0, 0]);
    const strand = (joints: readonly Joint[], i: number, steps: number) =>
      kit.shape(
        limb(joints, { sides: fine ? 6 : 4, steps: fine ? steps : 4 }),
        'solid',
        i % 2 ? MANE : DEEP,
        [0, 0, 0],
        WHOLE
      );
    const locks = fine ? 13 : 6;
    for (let i = 0; i < locks; i++) {
      const s = i / (locks - 1);
      const [y, z, long] = [2.24 - s * 0.7, 0.93 - s * 0.55, 0.34 + 0.14 * Math.sin(s * 3) + (i % 3) * 0.03];
      strand(mane(y, z, long, 0.13 + s * 0.09), i, 9);
    }
    const hairs = fine ? 9 : 4;
    for (let i = 0; i < hairs; i++) strand(tail((i / (hairs - 1)) * 2 - 1, i), i, 13);
    for (const side of [-1, 1]) {
      kit.shape(CONE, 'solid', COAT, [side * 0.065, 2.16, 0.94], [0.04, 0.15, 0.03], [-0.15, 0, -side * 0.2]);
      kit.ball('solid', 0x2a1a30, [side * 0.1, 2.08, 1.1], [0.018, 0.027, 0.03]);
      kit.ball('solid', 0xd89ab8, [side * 0.045, 1.8, 1.4], [0.016, 0.02, 0.012]);
      kit.rod('solid', DEEP, [side * 0.115, 2.14, 1.0], [side * 0.085, 1.88, 1.27], 0.012);
      const trace: Joint[] = [
        [side * 0.3, 1.32, 0.52, 0.02],
        [side * 0.375, 1.2, 0.08, 0.02],
        [side * 0.39, 1.09, -0.45, 0.02],
        [side * 0.405, 0.98, -0.85, 0.02],
        [side * 0.375, 0.85, -1.22, 0.02],
        [side * TRACE.side, TRACE.y, TRACE.z, 0.02],
      ];
      const rein: Joint[] = [
        [side * 0.085, 1.89, 1.27, 0.009],
        [side * 0.24, 1.85, 0.72, 0.009],
        [side * 0.2, 1.78, 0.3, 0.009],
        [side * 0.03, TERRET[1], TERRET[2], 0.009],
      ];
      for (const [line, steps] of [
        [trace, 14],
        [rein, 10],
      ] as const)
        kit.shape(limb(line, { sides: fine ? 6 : 3, steps: fine ? steps : 5 }), 'solid', DEEP, [0, 0, 0], WHOLE);
    }
    kit.rod('solid', DEEP, [-0.09, 1.9, 1.26], [0.09, 1.9, 1.26], 0.016);
    kit.shape(
      new THREE.TorusGeometry(1, 0.13, fine ? 8 : 4, fine ? 28 : 12),
      'solid',
      GOLD,
      [0, 1.38, 0.5],
      [0.31, 0.41, 0.4],
      [-0.35, 0, 0]
    );
    kit.shape(saddlecloth(fine), 'solid', 0xffffff, [0, 0, 0], WHOLE);
    kit.shape(fine ? FINE_RING : RING, 'solid', GOLD, TERRET, [0.055, 0.055, 0.12]);
    for (const lean of [-0.55, 0, 0.55])
      kit.shape(
        limb(plume(lean, lean ? 0.42 : 0.54), { sides: fine ? 9 : 5, steps: fine ? 14 : 6 }),
        'solid',
        lean ? MANE : 0xfff2f8,
        [0, 0, 0],
        WHOLE
      );
    kit.shape(fine ? BALL : PEA, 'solid', GOLD, [0, 2.22, 0.98], [0.055, 0.055, 0.055]);
  });
