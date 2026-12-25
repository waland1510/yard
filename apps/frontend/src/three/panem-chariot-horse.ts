import * as THREE from 'three';
import { loft, mount, type Ring, type ShowKit, type ShowPaints, showpiece } from './panem-vehicles';
import type { Point } from './street-kit';

const COAT = 0x9a5230;
const SOCK = 0xeadcc2;
const MANE = 0xf3e5c9;
const HOOF = 0x2b211c;
const TEAL = 0x17786f;
const SAFFRON = 0xf0a32e;
const COPPER = 0xd98a52;
const LEATHER = 0x3a2219;

export const NECK: Point = [0, 1.2, 0.4];
export const DOCK: Point = [0, 1.22, -0.58];

const ring = (y: number, z: number, w: number, h: number, x = 0): Ring => ({ at: [x, y, z], w, h });

const BARREL = [
  ring(1.13, -0.64, 0.03, 0.05),
  ring(1.13, -0.58, 0.15, 0.18),
  ring(1.12, -0.44, 0.235, 0.27),
  ring(1.09, -0.2, 0.24, 0.255),
  ring(1.06, 0.06, 0.25, 0.265),
  ring(1.09, 0.28, 0.24, 0.285),
  ring(1.13, 0.45, 0.2, 0.27),
  ring(1.13, 0.56, 0.11, 0.18),
  ring(1.13, 0.6, 0.02, 0.05),
];

const FORELEG = [
  ring(1.02, 0.36, 0.1, 0.15),
  ring(0.78, 0.37, 0.075, 0.095),
  ring(0.62, 0.38, 0.052, 0.058),
  ring(0.54, 0.385, 0.056, 0.062),
  ring(0.45, 0.38, 0.036, 0.042),
  ring(0.2, 0.375, 0.034, 0.038),
  ring(0.13, 0.39, 0.046, 0.05),
  ring(0.07, 0.41, 0.042, 0.046),
];

/** One hoof up, as if the band had just begun. */
const PRANCING = [
  ring(1.02, 0.36, 0.1, 0.15),
  ring(0.86, 0.5, 0.075, 0.1),
  ring(0.76, 0.63, 0.052, 0.06),
  ring(0.68, 0.68, 0.056, 0.058),
  ring(0.6, 0.64, 0.037, 0.042),
  ring(0.4, 0.54, 0.034, 0.038),
  ring(0.33, 0.52, 0.046, 0.05),
  ring(0.28, 0.54, 0.042, 0.046),
];

const HINDLEG = [
  ring(1.05, -0.42, 0.12, 0.21),
  ring(0.8, -0.4, 0.095, 0.15),
  ring(0.64, -0.47, 0.058, 0.08),
  ring(0.53, -0.53, 0.052, 0.062),
  ring(0.44, -0.52, 0.038, 0.046),
  ring(0.2, -0.49, 0.035, 0.04),
  ring(0.13, -0.475, 0.047, 0.052),
  ring(0.07, -0.45, 0.043, 0.046),
];

const sheen = (x: number, y: number, z: number) =>
  0.9 + 0.16 * Math.sin(z * 4.2 + 1) * Math.sin(y * 7) + 0.05 * Math.sin(x * 21 + z * 17);

function leg(kit: ShowKit, rings: readonly Ring[], x: number) {
  const sides = kit.fine ? 8 : 5;
  const at = rings.map((each) => ({ ...each, at: [x, each.at[1], each.at[2]] as Point }));
  kit.put('satin', COAT, loft(at.slice(0, 6), sides, sheen));
  kit.put('satin', SOCK, loft(at.slice(5), sides));
  const [, y, z] = at[at.length - 1].at;
  const hoof = new THREE.CylinderGeometry(0.05, 0.068, 0.09, kit.fine ? 12 : 6);
  kit.put('lacquer', HOOF, hoof, [x, y - 0.03, z + 0.012]);
  if (!kit.fine) return;
  kit.hoop('metal', COPPER, 0.05, 0.009, [x, at[6].at[1] + 0.045, at[6].at[2] - 0.008], [Math.PI / 2, 0, 0]);
}

function body(kit: ShowKit, prancing: boolean) {
  const sides = kit.fine ? 16 : 9;
  kit.put('satin', COAT, loft(BARREL, sides, sheen));
  leg(kit, FORELEG, 0.13);
  leg(kit, prancing ? PRANCING : FORELEG, -0.13);
  leg(kit, HINDLEG, 0.13);
  leg(kit, HINDLEG, -0.13);

  const cloth = (grow: number, from: number, to: number, reach: number) =>
    loft(
      BARREL.slice(from, to).map(({ at, w, h }) => ({ at, w: w + grow, h: h + grow })),
      kit.fine ? 12 : 7,
      undefined,
      [-reach, reach]
    );
  kit.put('satin', SAFFRON, cloth(0.018, 2, 6, 1.92));
  kit.put('satin', TEAL, cloth(0.028, 2, 6, 1.76));
  if (kit.fine) {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const z = -0.42 + i * 0.138;
        kit.ball('metal', COPPER, [side * 0.268, 1.0, z], [0.012, 0.03, 0.022]);
      }
    }
  }
  const collar = BARREL[6];
  kit.hoop('lacquer', LEATHER, 0.25, 0.035, [0, 1.14, collar.at[2] + 0.02], [-0.18, 0, 0]);
  kit.ball('metal', COPPER, [0, 1.42, 0.42], 0.045);
  kit.hoop('satin', LEATHER, 0.262, 0.014, [0, 1.07, 0.16]);
}

function head(kit: ShowKit) {
  const { fine } = kit;
  const sides = fine ? 12 : 7;
  kit.put(
    'satin',
    COAT,
    loft(
      [
        ring(-0.12, -0.08, 0.13, 0.25),
        ring(0.08, 0.06, 0.112, 0.2),
        ring(0.27, 0.17, 0.088, 0.155),
        ring(0.43, 0.25, 0.074, 0.125),
        ring(0.53, 0.29, 0.06, 0.1),
      ],
      sides,
      sheen
    )
  );
  kit.put(
    'satin',
    COAT,
    loft(
      [
        ring(0.57, 0.2, 0.02, 0.03),
        ring(0.55, 0.25, 0.07, 0.085),
        ring(0.49, 0.36, 0.084, 0.115),
        ring(0.41, 0.47, 0.068, 0.092),
        ring(0.32, 0.57, 0.052, 0.068),
        ring(0.24, 0.65, 0.055, 0.064),
        ring(0.2, 0.69, 0.042, 0.046),
        ring(0.185, 0.705, 0.008, 0.01),
      ],
      sides,
      sheen
    )
  );
  const blaze = new THREE.SphereGeometry(1, 8, 5);
  kit.put('satin', SOCK, blaze, [0, 0.485, 0.5], [0.84, 0, 0], [0.022, 0.018, 0.17]);
  for (const side of [-1, 1]) {
    kit.put(
      'satin',
      COAT,
      new THREE.ConeGeometry(0.032, 0.13, fine ? 8 : 4),
      [side * 0.045, 0.67, 0.25],
      [0.12, 0, side * -0.16]
    );
    kit.ball('lacquer', 0x140d0a, [side * 0.076, 0.505, 0.4], [0.014, 0.024, 0.024]);
    if (!fine) continue;
    kit.ball('satin', 0x2c1a14, [side * 0.04, 0.235, 0.68], [0.012, 0.018, 0.016]);
    kit.rod('lacquer', LEATHER, [side * 0.078, 0.6, 0.27], [side * 0.058, 0.3, 0.575], 0.01);
    kit.hoop('metal', COPPER, 0.026, 0.007, [side * 0.064, 0.27, 0.6], [0, Math.PI / 2, 0]);
  }
  kit.hoop('lacquer', LEATHER, 0.066, 0.011, [0, 0.31, 0.57], [-0.85, 0, 0]);
  kit.hoop('lacquer', LEATHER, 0.088, 0.011, [0, 0.535, 0.31], [-0.5, 0, 0]);

  const locks = fine ? 10 : 5;
  for (let i = 0; i < locks; i++) {
    const t = i / (locks - 1);
    const [y, z] = [0.6 - t * 0.6, 0.16 - t * 0.26 - Math.sin(t * Math.PI) * 0.05];
    kit.put(
      'satin',
      MANE,
      new THREE.SphereGeometry(1, fine ? 6 : 5, 4),
      [0.045 + 0.02 * (i % 2), y - 0.045, z],
      [0.55, 0, 0.42],
      [0.035, 0.13 - t * 0.02, 0.055]
    );
  }
  const plumes = fine ? 7 : 3;
  for (let i = 0; i < plumes; i++) {
    const lean = (i / (plumes - 1) - 0.5) * 1.5;
    const long = 0.2 - Math.abs(lean) * 0.05;
    kit.put(
      'satin',
      i % 2 ? TEAL : SAFFRON,
      new THREE.SphereGeometry(1, fine ? 6 : 5, 4),
      [Math.sin(lean) * long, 0.66 + Math.cos(lean) * long, 0.21],
      [-0.12, 0, -lean],
      [0.042, long, 0.014]
    );
  }
  kit.ball('metal', COPPER, [0, 0.655, 0.215], 0.035);
}

function tail(kit: ShowKit) {
  const strands = [
    ring(0, 0.04, 0.03, 0.03),
    ring(0.01, -0.06, 0.042, 0.045),
    ring(-0.12, -0.16, 0.055, 0.06),
    ring(-0.36, -0.2, 0.062, 0.07),
    ring(-0.6, -0.17, 0.042, 0.055),
    ring(-0.76, -0.13, 0.008, 0.01),
  ];
  kit.put(
    'satin',
    MANE,
    loft(strands, kit.fine ? 10 : 5, (x, y) => 0.88 + 0.12 * Math.sin(x * 160 + y * 9))
  );
  kit.hoop('metal', COPPER, 0.052, 0.012, [0, -0.06, -0.12], [0.9, 0, 0]);
}

export const horseBody = (fine: boolean, prancing: boolean) =>
  showpiece(`horse-body-${prancing}`, fine, (kit) => body(kit, prancing));
export const horseHead = (fine: boolean) => showpiece('horse-head', fine, head);
export const horseTail = (fine: boolean) => showpiece('horse-tail', fine, tail);

export interface Horse {
  group: THREE.Group;
  move: (seconds: number) => void;
}

/** It faces +Z, and stands on y = 0. */
export function paradeHorse(fine: boolean, paints: ShowPaints, prancing: boolean, phase: number): Horse {
  const group = new THREE.Group();
  const trunk = new THREE.Group();
  mount(trunk, horseBody(fine, prancing), paints);
  const crest = new THREE.Group();
  crest.position.set(...NECK);
  mount(crest, horseHead(fine), paints);
  const brush = new THREE.Group();
  brush.position.set(...DOCK);
  mount(brush, horseTail(fine), paints);
  group.add(trunk, crest, brush);
  crest.rotation.set(0.04 * Math.sin(phase * 3), 0.12 * Math.sin(phase * 5), 0);

  return {
    group,
    move: (seconds) => {
      const t = seconds + phase * 7;
      const breath = Math.sin(t * 1.7);
      trunk.scale.set(1 + breath * 0.008, 1, 1);
      const toss = Math.max(0, Math.sin(t * 0.53)) ** 14;
      crest.rotation.x = breath * 0.018 - toss * 0.3 + toss * Math.sin(t * 13) * 0.07;
      crest.rotation.y = Math.sin(t * 0.37) * 0.14;
      const flick = Math.max(0, Math.sin(t * 0.71 + 2)) ** 10;
      brush.rotation.z = Math.sin(t * 1.1) * 0.06 + flick * Math.sin(t * 9) * 0.55;
      brush.rotation.x = 0.05 + flick * 0.25;
    },
  };
}
