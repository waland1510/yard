import * as THREE from 'three';
import { darker } from './court-kit';
import type { Profile } from './lathe';
import { bevelled } from './street-furniture';
import { type Layer, lit, type Point, type Shade, type StreetKit } from './street-kit';
import { glazed } from './wizard-lathe';

const shine = (turn: number, at: number, wide: number) => {
  const away = Math.atan2(Math.sin(turn - at), Math.cos(turn - at));
  return Math.exp(-((away / wide) ** 2));
};

const brewIn = (profile: Profile, full: number) =>
  glazed(profile, 16, (up, turn) => {
    const wet = up <= full;
    const body = wet ? 0.5 + 0.55 * (up / full) ** 2 : 0.34 + 0.2 * up;
    const rim = up > 0.93 ? 0.5 : 0;
    const light = 1.5 * shine(turn, 0.62, 0.2) + 0.45 * shine(turn, -1.1, 0.34);
    return new THREE.Color().setScalar(body + rim + light * (up > 0.08 ? 0.6 : 0.1));
  });

const ROUND: Profile = [
  [0, 0],
  [0.4, 0],
  [0.64, 0.02],
  [0.88, 0.11],
  [1, 0.26],
  [0.97, 0.39],
  [0.8, 0.51],
  [0.5, 0.6],
  [0.27, 0.66],
  [0.22, 0.72],
  [0.22, 0.91],
  [0.31, 0.94],
  [0.31, 0.985],
  [0.18, 1],
];
const POINTED: Profile = [
  [0, 0],
  [0.92, 0],
  [1, 0.025],
  [0.97, 0.07],
  [0.74, 0.27],
  [0.5, 0.47],
  [0.27, 0.66],
  [0.22, 0.72],
  [0.22, 0.91],
  [0.32, 0.94],
  [0.32, 0.985],
  [0.18, 1],
];
const TALL: Profile = [
  [0, 0],
  [0.9, 0],
  [1, 0.03],
  [1, 0.3],
  [1, 0.55],
  [0.88, 0.63],
  [0.48, 0.69],
  [0.36, 0.75],
  [0.36, 0.91],
  [0.48, 0.94],
  [0.48, 0.985],
  [0.3, 1],
];
const SQUAT: Profile = [
  [0, 0],
  [0.86, 0],
  [1, 0.06],
  [1, 0.3],
  [0.98, 0.52],
  [0.8, 0.65],
  [0.46, 0.72],
  [0.4, 0.78],
  [0.4, 0.9],
  [0.54, 0.93],
  [0.54, 0.985],
  [0.34, 1],
];

const VESSELS = [
  { glass: brewIn(ROUND, 0.42), neck: 0.2, chest: 1, at: 0.27 },
  { glass: brewIn(TALL, 0.6), neck: 0.33, chest: 1, at: 0.3 },
  { glass: brewIn(POINTED, 0.4), neck: 0.2, chest: 0.72, at: 0.27 },
  { glass: brewIn(SQUAT, 0.56), neck: 0.37, chest: 1, at: 0.3 },
] as const;

const CORK = glazed(
  [
    [0.86, 0],
    [1, 0.5],
    [1.04, 0.9],
    [0.9, 1],
    [0, 1],
  ],
  9,
  (up) => new THREE.Color().setScalar(0.7 + up * 0.4)
);

interface Brew {
  colour: number;
  kind: number;
  strength?: number;
  label?: Shade;
  layer?: Layer;
}

export function flask(
  kit: StreetKit,
  [x, y, z]: Point,
  [wide, tall]: readonly [number, number],
  { colour, kind, strength = 1.25, label, layer = 'solid' }: Brew
) {
  const { glass, neck, chest, at } = VESSELS[kind % VESSELS.length];
  kit.shape(glass, 'glow', lit(colour, strength), [x, y, z], [wide, tall, wide]);
  kit.shape(CORK, layer, 0xa87c48, [x, y + tall * 0.955, z], [wide * neck, tall * 0.13, wide * neck]);
  if (label === undefined) return;
  const [w, h] = [wide * 1.05, tall * 0.19];
  for (const [turn, tone] of [
    [-0.36, 0.86],
    [0.36, 1],
  ] as const)
    kit.at(x, y + tall * at, z, turn, () =>
      kit.shape(
        bevelled(1, 1, 1, 0.02),
        layer,
        darker(label, tone),
        [0, 0, wide * chest * 0.94],
        [w * 0.66, h, wide * 0.08]
      )
    );
}

const GINGER: Profile = [
  [0, 0],
  [0.6, 0],
  [0.62, 0.03],
  [0.8, 0.16],
  [0.95, 0.34],
  [1, 0.5],
  [0.94, 0.66],
  [0.76, 0.77],
  [0.54, 0.82],
  [0.53, 0.84],
  [0.6, 0.845],
  [0.61, 0.93],
  [0.5, 0.98],
  [0.13, 1],
  [0.17, 1.05],
  [0, 1.09],
];
const [PORCELAIN, COBALT] = [new THREE.Color(0xe9ecea), new THREE.Color(0x23438c)];
const PETALS = 7;

const ginger = (sides: number) =>
  glazed(GINGER, sides, (up, turn) => {
    const band = up < 0.05 || Math.abs(up - 0.76) < 0.045 || Math.abs(up - 0.86) < 0.05 || up > 0.97;
    const petal = Math.abs(up - 0.43) < 0.17 * (0.35 + 0.65 * Math.abs(Math.cos((turn * PETALS) / 2)));
    return PORCELAIN.clone().lerp(COBALT, band ? 0.92 : petal ? 0.7 : 0);
  });
const [NEAR_JAR, FAR_JAR] = [ginger(28), ginger(12)];

export function gingerJar(kit: StreetKit, at: Point, wide: number, tall: number, layer: Layer = 'solid') {
  kit.shape(kit.fine ? NEAR_JAR : FAR_JAR, layer, 0xffffff, at, [wide / 2, tall, wide / 2]);
}

const BOWL: Profile = [
  [0.5, 0],
  [0.52, 0.08],
  [0.42, 0.14],
  [0.44, 0.22],
  [0.8, 0.46],
  [0.98, 0.84],
  [1, 1],
  [0.88, 1],
  [0.8, 0.78],
  [0.44, 0.5],
  [0, 0.42],
];
const MORTAR = glazed(BOWL, 18, (up, turn) => new THREE.Color().setScalar(0.72 + 0.4 * up + 0.05 * Math.sin(turn * 5)));
const PESTLE = glazed(
  [
    [0, 0],
    [0.7, 0.02],
    [1, 0.1],
    [0.86, 0.22],
    [0.42, 0.34],
    [0.4, 0.8],
    [0.62, 0.92],
    [0.5, 0.99],
    [0, 1],
  ],
  10,
  () => new THREE.Color(1, 1, 1)
);

export function mortar(kit: StreetKit, [x, y, z]: Point, wide: number, stone: Shade, layer: Layer = 'solid') {
  kit.shape(MORTAR, layer, stone, [x, y, z], [wide / 2, wide * 0.72, wide / 2]);
  kit.shape(
    PESTLE,
    layer,
    darker(stone, 1.12),
    [x - wide * 0.1, y + wide * 0.36, z],
    [wide * 0.13, wide * 0.95, wide * 0.13],
    [0.12, 0, -0.62]
  );
  kit.shape(bevelled(1, 1, 1, 0.2), layer, 0x6f8a45, [x, y + wide * 0.33, z], [wide * 0.6, wide * 0.05, wide * 0.6]);
}
