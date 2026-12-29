import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { UvRect } from './mesh-batch';
import type { Layer, Point, Shade, StreetKit } from './street-kit';

export type Garment = 'shirt' | 'jacket' | 'coat' | 'frock';

type Ring = readonly [y: number, half: number, deep: number];
type Cuff = readonly [x: number, y: number, half: number, deep: number];

interface Cut {
  body: readonly Ring[];
  sleeve: readonly Cuff[];
  around: number;
  folds: number;
  loose: number;
}

const CUTS: Record<Garment, Cut> = {
  shirt: {
    body: [
      [-0.8, 0.235, 0.05],
      [-0.6, 0.225, 0.054],
      [-0.4, 0.22, 0.056],
      [-0.24, 0.225, 0.054],
      [-0.165, 0.21, 0.05],
      [-0.115, 0.15, 0.042],
      [-0.088, 0.085, 0.046],
    ],
    sleeve: [
      [0.29, -0.33, 0.05, 0.052],
      [0.255, -0.23, 0.052, 0.052],
      [0.185, -0.14, 0.04, 0.042],
    ],
    around: 12,
    folds: 3,
    loose: 0.24,
  },
  jacket: {
    body: [
      [-0.86, 0.25, 0.062],
      [-0.64, 0.242, 0.066],
      [-0.44, 0.232, 0.066],
      [-0.27, 0.24, 0.066],
      [-0.175, 0.23, 0.06],
      [-0.115, 0.165, 0.05],
      [-0.082, 0.088, 0.054],
    ],
    sleeve: [
      [0.268, -0.76, 0.042, 0.048],
      [0.282, -0.52, 0.048, 0.054],
      [0.262, -0.28, 0.054, 0.058],
      [0.19, -0.145, 0.045, 0.05],
    ],
    around: 12,
    folds: 2,
    loose: 0.12,
  },
  coat: {
    body: [
      [-1.2, 0.275, 0.08],
      [-0.9, 0.255, 0.072],
      [-0.6, 0.235, 0.066],
      [-0.3, 0.24, 0.066],
      [-0.18, 0.232, 0.06],
      [-0.115, 0.165, 0.05],
      [-0.082, 0.088, 0.054],
    ],
    sleeve: [
      [0.272, -0.78, 0.045, 0.05],
      [0.288, -0.53, 0.05, 0.056],
      [0.264, -0.28, 0.055, 0.06],
      [0.19, -0.145, 0.045, 0.05],
    ],
    around: 12,
    folds: 3,
    loose: 0.2,
  },
  frock: {
    body: [
      [-1.14, 0.28, 0.095],
      [-0.86, 0.225, 0.08],
      [-0.6, 0.155, 0.06],
      [-0.52, 0.135, 0.052],
      [-0.36, 0.172, 0.058],
      [-0.2, 0.17, 0.05],
      [-0.125, 0.125, 0.04],
      [-0.095, 0.08, 0.044],
    ],
    sleeve: [
      [0.212, -0.29, 0.034, 0.04],
      [0.205, -0.205, 0.048, 0.05],
      [0.15, -0.14, 0.034, 0.038],
    ],
    around: 16,
    folds: 8,
    loose: 0.5,
  },
};

const HALF = 0.34;
const PROUD = 0.012;
const BOXY = 0.8;

type Coloured = readonly [spot: Point, tone: number];

const squarer = (v: number) => Math.sign(v) * Math.abs(v) ** BOXY;

function loft(rings: readonly (readonly Coloured[])[]): THREE.BufferGeometry {
  const around = rings[0].length;
  const index: number[] = [];
  for (let up = 1; up < rings.length; up++) {
    for (let i = 0; i < around; i++) {
      const [a, b] = [(up - 1) * around + i, (up - 1) * around + ((i + 1) % around)];
      index.push(a, b, b + around, a, b + around, a + around);
    }
  }
  return cloth(rings.flat(), index);
}

function cloth(corners: readonly Coloured[], index: readonly number[]): THREE.BufferGeometry {
  const made = new THREE.BufferGeometry();
  made.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      corners.flatMap(([spot]) => spot),
      3
    )
  );
  made.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(
      corners.flatMap(([, tone]) => [tone, tone, tone]),
      3
    )
  );
  made.setIndex([...index]);
  made.computeVertexNormals();
  return made;
}

const quad = (corners: readonly [Point, Point, Point, Point], tone: number) =>
  cloth(
    corners.map((spot) => [spot, tone] as const),
    [0, 1, 2, 0, 2, 3]
  );

function bodyOf({ body, around, folds, loose }: Cut): THREE.BufferGeometry {
  const [hem, neck] = [body[0][0], body[body.length - 1][0]];
  return loft(
    body.map(([y, half, deep]) =>
      Array.from({ length: around }, (_, i): Coloured => {
        const angle = (i / around) * Math.PI * 2;
        const slack = loose * ((neck - y) / (neck - hem)) ** 1.5;
        const fold = Math.cos(angle * folds + (folds < 8 ? 0.7 : 0));
        const swell = 1 + slack * fold;
        return [
          [squarer(Math.sin(angle)) * half * (1 + slack * fold * 0.12), y, squarer(Math.cos(angle)) * deep * swell],
          0.9 + Math.min(0.16, slack * 0.9) * fold,
        ];
      })
    )
  );
}

function sleeveOf({ sleeve }: Cut, side: 1 | -1): THREE.BufferGeometry {
  return loft(
    sleeve.map(([x, y, half, deep]) =>
      Array.from({ length: 8 }, (_, i): Coloured => {
        const angle = (i / 8) * Math.PI * 2;
        const [across, out] = [Math.sin(angle), Math.cos(angle)];
        return [[side * x + across * half, y, out * deep], 0.86 + 0.1 * out - 0.08 * across * side];
      })
    )
  );
}

function frontAt({ body }: Cut, y: number): number {
  const above = body.findIndex(([at]) => at >= y);
  const [low, high] = [body[Math.max(0, above - 1)], body[Math.max(1, above)]];
  const share = (y - low[0]) / (high[0] - low[0]);
  return low[2] + (high[2] - low[2]) * share + PROUD;
}

function buttoned(cut: Cut): THREE.BufferGeometry[] {
  const at = (x: number, y: number, lift = 0): Point => [x, y, frontAt(cut, y) + lift];
  const hem = cut.body[0][0];
  const chest = -0.42;
  const pieces = [quad([at(0.004, hem), at(0.016, hem), at(0.016, chest), at(0.004, chest)], 0.35)];
  for (const side of [-1, 1] as const) {
    const lapel: [Point, Point, Point, Point] = [
      at(side * 0.012, chest, 0.002),
      at(side * 0.1, -0.24, 0.008),
      at(side * 0.092, -0.12, 0.004),
      at(side * 0.035, -0.12, 0.002),
    ];
    if (side < 0) lapel.reverse();
    pieces.push(quad(lapel, 0.66));
    const pocket = hem + 0.24;
    pieces.push(
      quad(
        [
          at(side * 0.13 - 0.055, pocket, 0.004),
          at(side * 0.13 + 0.055, pocket, 0.004),
          at(side * 0.13 + 0.055, pocket + 0.045, 0.004),
          at(side * 0.13 - 0.055, pocket + 0.045, 0.004),
        ],
        0.6
      )
    );
  }
  for (let i = 0; i < 3; i++) {
    const y = chest - 0.03 - i * 0.14;
    const [x, r] = [0.034, 0.012];
    pieces.push(
      cloth(
        Array.from({ length: 6 }, (_, k): Coloured => {
          const angle = (k / 6) * Math.PI * 2;
          return [[x + Math.cos(angle) * r, y + Math.sin(angle) * r, frontAt(cut, y) + 0.005], 0.3];
        }),
        [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5]
      )
    );
  }
  return pieces;
}

function band([y, half, deep]: Ring, high: number, tone: number, around = 12): THREE.BufferGeometry {
  return loft(
    [y, y + high].map((at) =>
      Array.from({ length: around }, (_, i): Coloured => {
        const angle = (i / around) * Math.PI * 2;
        return [[squarer(Math.sin(angle)) * half, at, squarer(Math.cos(angle)) * deep], tone];
      })
    )
  );
}

function sew(kind: Garment): THREE.BufferGeometry {
  const cut = CUTS[kind];
  const pieces = [bodyOf(cut), sleeveOf(cut, 1), sleeveOf(cut, -1)];
  const [y, half, deep] = cut.body[cut.body.length - 1];
  if (kind === 'jacket' || kind === 'coat') pieces.push(...buttoned(cut), band([y - 0.02, half, deep], 0.045, 0.7));
  if (kind === 'shirt') pieces.push(band([y - 0.008, half * 1.04, deep * 1.04], 0.02, 0.74));
  if (kind === 'frock') pieces.push(band([-0.54, 0.142, 0.058], 0.04, 0.5));
  const made = mergeGeometries(pieces);
  for (const piece of pieces) piece.dispose();
  const { position } = made.attributes;
  const long = -cut.body[0][0];
  made.setAttribute(
    'uv',
    new THREE.Float32BufferAttribute(
      Array.from({ length: position.count }, (_, i) => [
        Math.min(1, Math.max(0, position.getX(i) / (HALF * 2) + 0.5)),
        Math.min(1, Math.max(0, position.getY(i) / long + 1)),
      ]).flat(),
      2
    )
  );
  return made;
}

const HOOK = (() => {
  const curve = new THREE.CatmullRomCurve3(
    [
      [-0.026, -0.012],
      [-0.024, 0.014],
      [0, 0.027],
      [0.024, 0.014],
      [0.022, -0.012],
      [0, -0.034],
      [0, -0.09],
    ].map(([x, y]) => new THREE.Vector3(0, y, x))
  );
  return new THREE.TubeGeometry(curve, 9, 0.0035, 4);
})();

const sewn = new Map<Garment, THREE.BufferGeometry>();

function garment(kind: Garment): THREE.BufferGeometry {
  const known = sewn.get(kind);
  if (known) return known;
  const made = sew(kind);
  sewn.set(kind, made);
  return made;
}

export interface Hung {
  kind: Garment;
  dye: Shade;
  cloth: Layer;
  wire: Layer;
  picture?: UvRect;
}

export function hang(
  kit: StreetKit,
  { kind, dye, cloth: layer, wire, picture }: Hung,
  at: Point,
  turn: number,
  size = 1
) {
  const scale: Point = [size, size, size];
  kit.shape(garment(kind), layer, dye, at, scale, [0, turn, 0], picture);
  kit.shape(HOOK, wire, 0xa4a8ac, at, scale);
}
