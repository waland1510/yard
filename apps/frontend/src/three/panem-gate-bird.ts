import * as THREE from 'three';
import { flatUv, made, type Quad, RING } from './front-shapes';
import { modelled } from './modelled';
import { limb } from './stagecraft/bank-limb';
import { BULB, type Point, type StreetKit } from './street-kit';

const TONE = new THREE.Color(1, 1, 1);
const toned = (by: number) => TONE.clone().multiplyScalar(by);

/** A blade one unit long from its quill, ridged on both faces, bowed back and bent towards +x at the tip. */
function feather(stations: readonly (readonly [along: number, half: number])[]) {
  const rings = stations.map(([t, half]): Point[] => {
    const [x, z] = [0.36 * t * t, -1.8 * t * t];
    return [
      [x - half, t, z],
      [x, t, z + 0.5],
      [x + half, t, z],
      [x, t, z - 0.5],
    ];
  });
  const quads: Quad[] = [];
  for (let i = 1; i < rings.length; i++)
    for (let k = 0; k < 4; k++) {
      const [low, high, next] = [rings[i - 1], rings[i], (k + 1) % 4];
      quads.push([low[k], low[next], high[next], high[k]]);
    }
  return made(quads, flatUv);
}

const FEATHER = feather([
  [0, 0.3],
  [0.5, 0.52],
  [0.84, 0.4],
  [1, 0.02],
]);
const ROUGH_FEATHER = feather([
  [0, 0.34],
  [0.7, 0.5],
  [1, 0.02],
]);

interface Row {
  count: number;
  long: number;
  wide: number;
  out: number;
  z: number;
  tones: readonly [number, number];
}

const FINE_ROWS: readonly Row[] = [
  { count: 8, long: 1, wide: 0.19, out: 0.14, z: -0.05, tones: [0.74, 0.88] },
  { count: 7, long: 0.68, wide: 0.17, out: 0.1, z: 0, tones: [0.92, 1.04] },
  { count: 5, long: 0.4, wide: 0.17, out: 0.05, z: 0.05, tones: [1.12, 1.2] },
];
const ROUGH_ROWS: readonly Row[] = [
  { count: 5, long: 1, wide: 0.27, out: 0.14, z: -0.05, tones: [0.76, 0.9] },
  { count: 3, long: 0.6, wide: 0.3, out: 0.06, z: 0.03, tones: [1.08, 1.16] },
];
const [INNER, OUTER, SWEEP] = [0.24, 1.46, 0.42];

/** The longest feather stands a third of the way down the wing. */
const reach = (share: number) => 1 - 0.36 * Math.max(0, share - 0.3) ** 1.3 - 0.7 * Math.max(0, 0.3 - share);

function wing(kit: StreetKit, side: 1 | -1, rows: readonly Row[], blade: THREE.BufferGeometry) {
  const shoulder = new THREE.Matrix4().makeRotationY(side * SWEEP).setPosition(side * 0.13, 0.42, -0.04);
  kit.within(shoulder, () => {
    for (const { count, long, wide, out, z, tones } of rows)
      for (let i = 0; i < count; i++) {
        const share = i / (count - 1);
        const angle = INNER + share * (OUTER - INNER);
        const at: Point = [side * Math.sin(angle) * out, Math.cos(angle) * out, z];
        const size: Point = [side * wide, long * reach(share), 0.05];
        kit.shape(blade, 'solid', toned(tones[i % 2]), at, size, [-0.12, 0, -side * angle]);
      }
  });
}

type Joint = readonly [x: number, y: number, z: number, radius: number];

/** From the tail over the breast and up the neck, which bends aside so that the bill shows from the road. */
const BODY: readonly Joint[] = [
  [0, 0.43, -0.6, 0.03],
  [0, 0.36, -0.4, 0.13],
  [0, 0.31, -0.13, 0.215],
  [0, 0.35, 0.12, 0.205],
  [0.01, 0.5, 0.25, 0.115],
  [0.07, 0.68, 0.24, 0.078],
  [0.12, 0.85, 0.16, 0.066],
  [0.1, 1.01, 0.12, 0.062],
  [0.02, 1.1, 0.16, 0.07],
  [-0.07, 1.1, 0.2, 0.075],
  [-0.14, 1.07, 0.23, 0.03],
];

function bird(fine: boolean) {
  return (kit: StreetKit) => {
    const blade = fine ? FEATHER : ROUGH_FEATHER;
    const body = limb(BODY, fine ? { sides: 10, steps: 34 } : { sides: 5, steps: 14 });
    kit.shape(body, 'solid', TONE, [0, 0, 0], [1, 1, 1]);
    body.dispose();
    for (const side of [1, -1] as const) wing(kit, side, fine ? FINE_ROWS : ROUGH_ROWS, blade);
    kit.shape(BULB, 'solid', toned(0.7), [-0.25, 1.04, 0.255], [0.17, 0.034, 0.034], [0, 0.3, 0.24]);
    const crest = fine ? [0.35, 0.85, 1.3] : [0.7];
    for (const [i, angle] of crest.entries())
      kit.shape(blade, 'solid', toned(1.1), [0.0, 1.13, 0.15], [0.06, 0.34 - i * 0.05, 0.03], [-0.2, 0, -angle]);
    const tail = fine ? [-0.5, -0.25, 0, 0.25, 0.5] : [-0.3, 0.3];
    for (const [i, angle] of tail.entries())
      kit.shape(
        blade,
        'solid',
        toned(i % 2 ? 0.95 : 0.8),
        [0, 0.38, -0.42],
        [0.19, 0.46, 0.05],
        [-0.95, angle, -angle]
      );
    kit.box('solid', toned(0.8), [0, -0.1, -0.05], [0.86, 0.1, 0.8]);
    kit.box('solid', toned(0.95), [0, 0, -0.05], [0.7, 0.07, 0.64]);
    if (!fine) return;
    kit.shape(RING, 'solid', toned(1.05), [0, 0.1, -0.05], [0.27, 0.27, 0.9], [Math.PI / 2, 0, 0]);
    for (const side of [-1, 1]) kit.ball('solid', toned(1.05), [side * 0.14, 0.42, 0], [0.13, 0.17, 0.12]);
  };
}

const shapes = new Map<boolean, THREE.BufferGeometry>();

/** A crested water bird with its wings raised, one unit from its feet to its brow, looking along z. */
export function gateBird({ fine }: Pick<StreetKit, 'fine'>): THREE.BufferGeometry {
  const known = shapes.get(fine);
  if (known) return known;
  const shape = modelled(bird(fine));
  shapes.set(fine, shape);
  return shape;
}
