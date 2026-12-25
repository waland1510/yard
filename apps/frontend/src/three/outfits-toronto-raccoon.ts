import * as THREE from 'three';
import { around, type Grain, mix, Sculpt, type Spot, station } from './figure-sculpt';
import { HEAD_Y, type Wearer } from './outfit-kit';
import {
  AMBER,
  BLACK,
  CHIN,
  CLOSE,
  CREAM,
  CROWN,
  DARK,
  type Fur,
  furFor,
  GREY,
  HEAD,
  PINK,
  toneOf,
} from './outfits-toronto-fur';

const SIDES = [-1, 1] as const;

interface Plan {
  rows: number;
  columns: number;
  ear: readonly [columns: number, rows: number];
  eye: readonly [columns: number, rows: number];
  snout: number;
}

const HEADS: Record<Grain, Plan> = {
  near: { rows: 40, columns: 56, ear: [16, 10], eye: [14, 9], snout: 24 },
  far: { rows: 15, columns: 22, ear: [9, 6], eye: [7, 5], snout: 12 },
};
/** For the ones who only peep out. */
const PEEPERS: Record<Grain, Plan> = {
  near: { rows: 22, columns: 32, ear: [10, 7], eye: [9, 6], snout: 14 },
  far: { rows: 11, columns: 16, ear: [7, 5], eye: [5, 4], snout: 8 },
};

function skull({ rows, columns }: Plan) {
  const heights = Array.from({ length: rows }, (_, r) =>
    mix(CHIN, CROWN, (1 - Math.cos((r / (rows - 1)) * Math.PI)) / 2)
  );
  const geometry = new Sculpt()
    .sheet(
      rows,
      columns + 1,
      (r, c) => {
        const [x, z] = around(station(HEAD, heights[r]), (c / columns) * Math.PI * 2 - Math.PI, CLOSE);
        return { x, y: heights[r], z };
      },
      false
    )
    .finish();
  const uv = heights.flatMap((y) =>
    Array.from({ length: columns + 1 }, (_, c) => [c / columns, (y - CHIN) / (CROWN - CHIN)]).flat()
  );
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const normals = geometry.getAttribute('normal');
  for (let r = 0; r < rows; r++) {
    const [first, last] = [r * (columns + 1), r * (columns + 1) + columns];
    const joined = new THREE.Vector3().fromBufferAttribute(normals, first);
    joined.add(new THREE.Vector3().fromBufferAttribute(normals, last)).normalize();
    for (const i of [first, last]) normals.setXYZ(i, joined.x, joined.y, joined.z);
  }
  return geometry;
}

const SNOUT = [
  [0.04, 0.09, 0.07, -0.058],
  [0.09, 0.08, 0.06, -0.06],
  [0.13, 0.062, 0.048, -0.062],
  [0.162, 0.046, 0.037, -0.061],
  [0.183, 0.029, 0.025, -0.058],
  [0.192, 0, 0, -0.056],
] as const;

function muzzle({ snout: columns }: Plan) {
  const [cream, bridge] = [toneOf(CREAM), toneOf(DARK)];
  const sculpt = new Sculpt().sheet(SNOUT.length, columns, (r, c) => {
    const [z, wide, tall, y] = SNOUT[r];
    const angle = (c / columns) * Math.PI * 2;
    const top = Math.cos(angle) > 0.86;
    return { x: Math.sin(angle) * wide, y: y + Math.cos(angle) * tall, z, tone: top ? bridge : cream };
  });
  for (const side of SIDES) {
    for (const [y, out, size] of [
      [-0.03, 0.03, 0.024],
      [-0.062, 0.036, 0.026],
      [-0.092, 0.026, 0.024],
    ] as const) {
      const wide = station(HEAD, y)[1];
      sculpt.bar([side * wide * 0.86, y + 0.004, 0.03], [side * (wide + out), y - 0.022, 0], size, 0.001, 5, cream);
    }
  }
  return sculpt;
}

function ears(sculpt: Sculpt, [x, y]: readonly [number, number], { ear: [columns, rows] }: Plan) {
  for (const side of SIDES) {
    sculpt.ball(side * x, y, -0.012, 0.05, 0.06, 0.02, columns, rows, toneOf(CREAM));
    sculpt.ball(side * x, y - 0.002, -0.016, 0.0475, 0.0565, 0.022, columns, rows, toneOf(DARK));
    sculpt.ball(side * x, y - 0.008, 0.001, 0.031, 0.04, 0.012, columns, rows, toneOf(PINK));
  }
}

function eyes({ eye: [columns, rows] }: Plan) {
  const sculpt = new Sculpt();
  for (const side of SIDES) {
    const [x, y, z] = [side * 0.056, 0.007, 0.1];
    sculpt.ball(x, y, z, 0.0215, 0.0185, 0.012, columns, rows, toneOf(CREAM));
    sculpt.ball(x + side * 0.001, y - 0.001, z + 0.0055, 0.0145, 0.0145, 0.0092, columns, rows, toneOf(AMBER));
    sculpt.ball(x + side * 0.001, y - 0.001, z + 0.0098, 0.0075, 0.0085, 0.0062, columns, rows, toneOf(BLACK));
    sculpt.ball(x - 0.005, y + 0.005, z + 0.0142, 0.0028, 0.0028, 0.002, 6, 4, toneOf(CREAM, 1.3));
  }
  sculpt.ball(0, -0.047, 0.187, 0.0235, 0.0175, 0.0155, columns, rows, toneOf(BLACK));
  return sculpt.finish();
}

/** Half shut: he has seen better detectives. */
function lids(sculpt: Sculpt, { eye: [columns, rows] }: Plan) {
  for (const side of SIDES)
    sculpt.ball(side * 0.056, 0.0185, 0.101, 0.0245, 0.0125, 0.0165, columns, rows, toneOf(BLACK, 2.2));
  const smirk: Spot[] = [
    [-0.03, -0.087, 0.149],
    [-0.012, -0.0925, 0.163],
    [0.012, -0.0915, 0.164],
    [0.036, -0.079, 0.15],
    [0.049, -0.062, 0.134],
  ];
  smirk.slice(1).forEach((to, i) => {
    sculpt.bar(smirk[i], to, 0.0045, 0.0045, 5, toneOf(BLACK));
  });
}

interface FaceOptions {
  /** Where the middle of an ear sits, so that it clears the brim of a hat. */
  ear?: readonly [x: number, y: number];
  /** Only a face in a gap: no neck, and less detail. */
  peeping?: boolean;
}

/** One raccoon's head, its middle at the origin of `parent`. */
export function addRaccoon(
  { grain, put }: Wearer,
  parent: THREE.Object3D,
  { face, coat, shine }: Fur,
  { ear = [0.112, 0.118], peeping = false }: FaceOptions = {}
) {
  const plan = (peeping ? PEEPERS : HEADS)[grain];
  put(parent, skull(plan), face);
  const trim = muzzle(plan);
  ears(trim, ear, plan);
  lids(trim, plan);
  if (!peeping) {
    const tone = toneOf(DARK);
    const rings = [-0.24, -0.16, -0.08].map((y, i) => ({
      at: [0, y, -0.02] as const,
      rx: 0.1 - i * 0.012,
      ry: 0.088,
      tone,
    }));
    trim.tube(rings, plan.eye[0]);
  }
  put(parent, trim.finish(), coat);
  put(parent, eyes(plan), shine);
}

const BANDS = 9;

const bushy = (along: number) =>
  (0.032 + 0.066 * Math.sin(Math.PI * Math.min(0.5, 0.06 + 0.7 * along)) ** 1.2) *
  Math.sqrt(Math.max(0, 1 - Math.max(0, (along - 0.84) / 0.16) ** 2));

function brush(side: number, grain: Grain) {
  const [steps, columns] = grain === 'near' ? [3, 16] : [1, 8];
  const path = new THREE.CatmullRomCurve3(
    [
      [0, 0, 0],
      [0.12, -0.1, -0.15],
      [0.32, -0.07, -0.22],
      [0.46, 0.12, -0.2],
      [0.46, 0.36, -0.16],
    ].map(([x, y, z]) => new THREE.Vector3(x * side, y, z))
  );
  const tip = grain === 'near' ? [0.35, 0.6, 0.8, 0.93, 1] : [0.6, 1];
  const rings = Array.from({ length: BANDS }, (_, band) => {
    const even = Array.from({ length: steps }, (_, step) => (step + 1) / steps);
    return [0, ...(band === BANDS - 1 ? tip : even)].map((k) => ({ along: (band + k) / BANDS, band }));
  }).flat();
  const [grey, black] = [toneOf(GREY), toneOf(BLACK)];
  return new Sculpt()
    .sheet(rings.length, columns, (r, c) => {
      const { along, band } = rings[r];
      const heading = path.getTangent(along);
      const across = new THREE.Vector3(0, 0, 1).addScaledVector(heading, -heading.z).normalize();
      const up = new THREE.Vector3().crossVectors(heading, across);
      const angle = (c / columns) * Math.PI * 2;
      const { x, y, z } = path
        .getPoint(along)
        .addScaledVector(across, Math.sin(angle) * bushy(along))
        .addScaledVector(up, Math.cos(angle) * bushy(along));
      return { x, y, z, tone: band % 2 ? grey : black };
    })
    .finish();
}

/** Comes out from under whatever he is wearing, low at the back, and round to where you can see it. */
export function addTail({ grain, torso, part, put }: Wearer, { coat }: Fur, root: Spot = [0, 0.66, -0.17], side = 1) {
  const tail = part(torso, root);
  put(tail, brush(side, grain), coat);
  return (amount: number) => {
    tail.rotation.set(-0.12 * amount, side * 0.2 * Math.sin(amount * Math.PI * 3), 0);
  };
}

/** Whatever he puts on, he is still a raccoon. Returns what to paint his paws with, and how to wag. */
export function raccoonHead(wearer: Wearer, options: FaceOptions & { root?: Spot; lift?: number } = {}) {
  const fur = furFor(wearer);
  wearer.head.position.y = HEAD_Y + (options.lift ?? 0);
  addRaccoon(wearer, wearer.head, fur, options);
  return { fur, wag: addTail(wearer, fur, options.root) };
}
