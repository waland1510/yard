import * as THREE from 'three';
import { makeRng, pickFloat } from './rng';
import { bevelled, castLantern, turned } from './street-furniture';
import { lit, type Point, type StreetKit, tinted } from './street-kit';

const WHOLE: Point = [1, 1, 1];
const DECK = 0.26;
const RAIL = 1.32;

const STANCHION = [
  [0.075, 0],
  [0.075, 0.03],
  [0.045, 0.06],
  [0.03, 0.12],
  [0.026, 0.5],
  [0.04, 0.54],
  [0.026, 0.58],
  [0.024, 1.02],
  [0.04, 1.06],
  [0.052, 1.1],
  [0.04, 1.145],
  [0.001, 1.16],
] as const;

const PILE = [
  [0.14, -1.6],
  [0.135, 0.86],
  [0.155, 0.87],
  [0.155, 0.96],
  [0.1, 1.04],
  [0.001, 1.09],
] as const;

const CLEAT = [
  [0.09, 0],
  [0.09, 0.02],
  [0.05, 0.04],
  [0.045, 0.13],
  [0.075, 0.16],
  [0.07, 0.19],
  [0.001, 0.2],
] as const;

const HOOP = new THREE.TorusGeometry(1, 0.27, 10, 28);
const BAND = new THREE.TorusGeometry(1, 0.285, 10, 6, 0.5);

export interface PierPaint {
  iron: number;
  plank: number;
  beam: number;
  /** The bands on the lifebuoy. */
  buoy: number;
}

export const LONDON_PIER: PierPaint = { iron: 0x24443a, plank: 0x7d6a54, beam: 0x4a3c2d, buoy: 0xb42a22 };

/** The pier runs out over the water along +z, from `from` to `to`. */
interface PierSize {
  width: number;
  from: number;
  to: number;
}

function planking(kit: StreetKit, { width, from, to }: PierSize, { plank, beam }: PierPaint) {
  const rng = makeRng(0x91e5);
  const pitch = 0.157;
  for (let z = from + pitch / 2, i = 0; z < to; z += pitch, i++) {
    const wear = 0.78 + 0.34 * rng();
    const long = width + pickFloat(rng, -0.02, 0.05);
    const at: Point = [pickFloat(rng, -0.015, 0.015), DECK - 0.03 + pickFloat(rng, -0.004, 0.004), z];
    kit.slab(
      'solid',
      tinted(plank, i % 7 === 3 ? wear * 1.16 : wear),
      at,
      [long, 0.055, pitch - 0.012],
      [0, pickFloat(rng, -0.004, 0.004), 0]
    );
    for (const x of [-width / 2 + 0.16, width / 2 - 0.16])
      kit.slab('trim', 0x37302a, [x, DECK - 0.0015, z], [0.022, 0.006, 0.022]);
  }
  for (const x of [-width / 2 + 0.05, width / 2 - 0.05]) {
    kit.slab('solid', beam, [x, DECK - 0.19, (from + to) / 2], [0.13, 0.26, to - from]);
  }
  for (let z = from + 0.4; z < to; z += 1.3)
    kit.slab('solid', tinted(beam, 0.7), [0, DECK - 0.2, z], [width - 0.1, 0.2, 0.16]);
}

function railing(kit: StreetKit, iron: number, x: number, from: number, to: number) {
  const count = Math.max(1, Math.round((to - from) / 1.3));
  for (let i = 0; i <= count; i++) {
    kit.shape(
      turned('pier stanchion', STANCHION, 10),
      'iron',
      iron,
      [x, DECK, from + ((to - from) * i) / count],
      WHOLE
    );
  }
  kit.rod('iron', iron, [x, RAIL + 0.03, from], [x, RAIL + 0.03, to], 0.027);
  for (const y of [0.55, 0.8, 1.06]) kit.rod('iron', iron, [x, y, from], [x, y, to], 0.012);
}

function chain(kit: StreetKit, a: Point, b: Point) {
  const links = 9;
  const at = (i: number): Point => {
    const t = i / links;
    return [a[0] + (b[0] - a[0]) * t, a[1] - 0.24 * (1 - (2 * t - 1) ** 2), a[2] + (b[2] - a[2]) * t];
  };
  for (let i = 0; i < links; i++) kit.rod('iron', 0x54575a, at(i), at(i + 1), 0.011);
}

function lifebuoy(kit: StreetKit, band: number, x: number, z: number) {
  kit.shape(bevelled(0.08, 1.85, 0.08, 0.012), 'solid', 0xe9e2d2, [x, DECK + 0.92, z], WHOLE);
  kit.shape(bevelled(0.4, 0.07, 0.09, 0.012), 'solid', band, [x, DECK + 1.72, z], WHOLE);
  const at: Point = [x, DECK + 1.42, z - 0.1];
  kit.shape(HOOP, 'solid', 0xf0eadb, at, [0.24, 0.24, 0.24]);
  for (let i = 0; i < 4; i++) kit.shape(BAND, 'trim', band, at, [0.24, 0.24, 0.24], [0, 0, 0.53 + (i * Math.PI) / 2]);
}

function coil(kit: StreetKit, x: number, z: number) {
  for (let i = 0; i < 5; i++) {
    const r = 0.25 - i * 0.022;
    kit.shape(
      HOOP,
      'trim',
      tinted(0xa99468, i % 2 ? 0.86 : 1.02),
      [x, DECK + 0.03 + i * 0.034, z],
      [r, r, 0.07],
      [Math.PI / 2, 0, 0]
    );
  }
}

/** The name board is blank: `buildRiverPier` letters it, so both must agree on its place. */
export function timberPier(kit: StreetKit, size: PierSize, paint: PierPaint = LONDON_PIER) {
  const { width, from, to } = size;
  const { iron, beam, buoy } = paint;
  const edge = width / 2 - 0.08;
  planking(kit, size, paint);
  for (const z of [from + 0.25, from + 2.9, from + 5.5, to - 0.15]) {
    for (const side of [-1, 1]) {
      const x = side * (width / 2 + 0.1);
      kit.shape(turned('pier pile', PILE, 12), 'solid', beam, [x, 0, z], WHOLE);
      kit.shape(new THREE.CylinderGeometry(0.143, 0.146, 0.42, 12, 1, true), 'trim', 0x39452f, [x, 0.0, z], WHOLE);
    }
  }
  const gap = [from + 4.4, from + 6.2] as const;
  railing(kit, iron, edge, from + 0.3, to - 0.15);
  railing(kit, iron, -edge, from + 0.3, gap[0]);
  railing(kit, iron, -edge, gap[1], to - 0.15);
  chain(kit, [-edge, RAIL - 0.06, gap[0]], [-edge, RAIL - 0.06, gap[1]]);
  for (const x of [-edge, edge]) kit.rod('iron', iron, [x, RAIL + 0.03, to - 0.15], [0, RAIL + 0.03, to - 0.15], 0.027);
  for (const x of [-0.6, 0, 0.6])
    kit.shape(turned('pier stanchion', STANCHION, 10), 'iron', iron, [x, DECK, to - 0.15], WHOLE);
  for (const z of [gap[0] - 0.5, gap[1] + 0.35]) {
    kit.shape(HOOP, 'solid', 0x1a1b1d, [-width / 2 - 0.13, 0.08, z], [0.27, 0.27, 0.36], [0, Math.PI / 2, 0]);
  }
  for (const z of [gap[0] - 0.25, to - 0.55]) {
    kit.shape(turned('pier cleat', CLEAT, 12), 'iron', 0x26282b, [-edge + 0.22, DECK, z], WHOLE);
    kit.rod('iron', 0x26282b, [-edge + 0.22, DECK + 0.13, z - 0.17], [-edge + 0.22, DECK + 0.13, z + 0.17], 0.022);
  }
  coil(kit, 0.62, to - 0.75);
  lifebuoy(kit, buoy, edge - 0.1, from + 1.75);
  kit.at(edge - 0.16, DECK, to - 0.42, 0, () => castLantern(kit, iron, lit(0xffe0a8, 1.5), 2.5));

  for (const side of [-1, 1]) {
    const x = side * (width / 2 + 0.02);
    kit.shape(
      turned(
        'pier gate foot',
        [
          [0.13, 0],
          [0.13, 0.08],
          [0.085, 0.14],
          [0.07, 0.5],
        ],
        12,
        true
      ),
      'iron',
      iron,
      [x, DECK - 0.1, from + 0.12],
      WHOLE
    );
    kit.rod('iron', iron, [x, DECK, from + 0.12], [x, 2.86, from + 0.12], 0.052);
    kit.ball('iron', 0xb99a4e, [x, 2.93, from + 0.12], [0.075, 0.09, 0.075]);
    kit.rod('iron', iron, [x, 2.05, from + 0.12], [x - side * 0.36, 2.36, from + 0.12], 0.018);
  }
  kit.shape(bevelled(width + 0.1, 0.62, 0.05, 0.012), 'iron', iron, [0, 2.62, from + 0.12], WHOLE);
  for (const y of [2.29, 2.95])
    kit.shape(bevelled(width + 0.16, 0.045, 0.09, 0.012), 'iron', 0xb99a4e, [0, y, from + 0.12], WHOLE);
}
