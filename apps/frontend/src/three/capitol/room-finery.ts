import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Grain } from '../figure-sculpt';
import { lathe, type Profile } from '../kept-faces';
import { type Dress, neighbour } from '../neighbour';
import { METAL, type Paint, SITTING } from '../saloon-kit';
import type { StillLook, StillPose } from '../still-figure';
import type { Spot, TubeKit } from '../tube-light';
import { block } from '../vehicle-kit';

export const GOLD = 0xd8a243;
export const [CHINA, LINEN] = [0xf4eee0, 0xefe5cf];
export const VELVET = { ground: 'cloth', gloss: 0.16 } as const;
const [TAU, QUARTER] = [Math.PI * 2, Math.PI / 2];
const GLAZE = { gloss: 0.75 } as const;

/** An even number of sides keeps the lid on its rim. */
export function drum(top: number, foot: number, tall: number, sides: number) {
  const side = new THREE.CylinderGeometry(top, foot, tall, sides, 1, true);
  const lid = new THREE.CircleGeometry(top, sides, QUARTER).rotateX(-QUARTER).translate(0, tall / 2, 0);
  const made = mergeGeometries([side, lid]);
  for (const part of [side, lid]) part.dispose();
  return made;
}

const round = (fine: boolean, near: number) => (fine ? near : Math.max(6, Math.round(near / 2)));

interface Back {
  along: (t: number) => readonly [x: number, z: number, outX: number, outZ: number];
  foot: number;
  top: (t: number) => number;
  channels: number;
  deep: number;
}

const ROLL = [
  [0.5, 0],
  [0.6, 0.45],
  [0.52, 0.86],
  [0.2, 1],
  [-0.24, 0.98],
  [-0.5, 0.8],
  [-0.5, 0],
] as const;

function channelled({ along, foot, top, channels, deep }: Back) {
  const steps = channels * 2;
  const [position, colour, index]: number[][] = [[], [], []];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const [x, z, outX, outZ] = along(t);
    const pad = Math.abs(Math.sin(t * channels * Math.PI)) ** 0.55;
    ROLL.forEach(([out, up], k) => {
      const reach = deep * (k < 4 ? out * (0.55 + 0.45 * pad) : out);
      position.push(
        x + outX * reach,
        foot + (top(t) - foot) * up - (k > 1 && k < 5 ? 0.02 * (1 - pad) : 0),
        z + outZ * reach
      );
      const shade = k < 4 ? 0.42 + 0.58 * pad : 0.8;
      colour.push(shade, shade, shade);
    });
  }
  const across = ROLL.length;
  for (let i = 0; i < steps; i++)
    for (let k = 0; k < across - 1; k++) {
      const a = i * across + k;
      index.push(a, a + 1, a + across, a + 1, a + across + 1, a + across);
    }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  made.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  made.setIndex(index);
  made.computeVertexNormals();
  return made;
}

const placed = (at: Spot, turn = 0) => new THREE.Matrix4().makeRotationY(turn).setPosition(...at);

export function padding(
  kit: TubeKit,
  at: Spot,
  turn: number,
  long: number,
  tall: number,
  { colour, ...weave }: Paint,
  fine: boolean
) {
  const along = (t: number) => [(t - 0.5) * long, 0, 0, 1] as const;
  const channels = Math.round(long / (fine ? 0.13 : 0.2));
  const panel = channelled({ along, foot: 0, top: () => tall, channels, deep: 0.07 });
  kit.shape(panel.applyMatrix4(placed(at, turn)), colour, [0, 0, 0], weave);
}

const TUB = { seat: 0.43, reach: 0.31, back: 0.98, arm: 0.66 };

/** `turn` must be 0 (facing +z) or Math.PI (facing -z): `lidOf` and `backOf` know no other. */
export interface TubPlace {
  x: number;
  z: number;
  turn: number;
}
const aheadOf = ({ turn }: TubPlace) => (turn === 0 ? 1 : -1);

export function lidOf(place: TubPlace, floor = 0) {
  const { x, z } = place;
  const ahead = aheadOf(place);
  return block(x - 0.31, floor, z - ahead * 0.22, x + 0.31, floor + SITTING, z + ahead * 0.42);
}

export function backOf(place: TubPlace, floor = 0) {
  const { x, z } = place;
  const behind = -aheadOf(place);
  return block(x - 0.26, floor, z + behind * 0.24, x + 0.26, floor + TUB.back, z + behind * 0.38);
}

export const taken = ({ x, z }: TubPlace, floor = 0) => block(x - 0.3, floor, z - 0.3, x + 0.3, floor + 1.4, z + 0.3);

export function tubChair(kit: TubeKit, at: Spot, turn: number, cloth: Paint, fine: boolean) {
  const { colour, ...weave } = cloth;
  const { seat, reach, back, arm } = TUB;
  const place = placed(at, turn);
  const put = (geometry: THREE.BufferGeometry, hue: number, look = weave as Omit<Paint, 'colour'>) =>
    kit.shape(geometry.applyMatrix4(place), hue, [0, 0, 0], look);
  const open = 1.98;
  put(
    channelled({
      along: (t) => {
        const angle = (t * 2 - 1) * open;
        return [Math.sin(angle) * reach, -Math.cos(angle) * reach * 0.94, -Math.sin(angle), Math.cos(angle)];
      },
      foot: 0.2,
      top: (t) => arm + (back - arm) * Math.cos((t * 2 - 1) * 1.35) ** 2,
      channels: fine ? 7 : 5,
      deep: 0.1,
    }),
    colour
  );
  const cushion = lathe(
    [
      [0, seat],
      [reach * 0.74, seat - 0.004],
      [reach * 0.95, seat - 0.06],
      [reach * 0.9, 0.12],
    ],
    round(fine, 12)
  );
  put(cushion, colour);
  put(
    new THREE.CylinderGeometry(reach * 0.96, reach * 0.9, 0.035, round(fine, 12), 1, true).translate(0, 0.11, 0),
    GOLD,
    METAL
  );
  put(
    new THREE.CylinderGeometry(reach * 0.62, reach * 0.7, 0.1, round(fine, 8), 1, true).translate(0, 0.05, 0),
    0x23160f
  );
}

export function banquette(kit: TubeKit, at: Spot, turn: number, long: number, cloth: Paint, fine: boolean) {
  const { colour, ...weave } = cloth;
  const place = placed(at, turn);
  const put = (geometry: THREE.BufferGeometry, hue: number, look = weave as Omit<Paint, 'colour'>) =>
    kit.shape(geometry.applyMatrix4(place), hue, [0, 0, 0], look);
  const [seat, deep] = [0.43, 0.5];
  put(
    channelled({
      along: (t) => [(t - 0.5) * long, 0.05, 0, 1],
      foot: 0.36,
      top: (t) => 0.94 + 0.05 * Math.sin(t * Math.PI),
      channels: Math.round(long / (fine ? 0.145 : 0.25)),
      deep: 0.1,
    }),
    colour
  );
  const places = Math.max(1, Math.round(long / 0.6));
  for (let i = 0; i < places; i++) {
    const wide = long / places;
    const [x, z] = [(i + 0.5) * wide - long / 2, 0.07 + deep / 2];
    const [y, tall] = [seat - 0.07, 0.14];
    const cushion = fine ? soft(wide - 0.008, tall, deep, 0.05) : new THREE.BoxGeometry(wide - 0.01, tall, deep);
    put(cushion.translate(x, y, z), colour);
  }
  put(new THREE.BoxGeometry(long, seat - 0.2, deep - 0.05).translate(0, (seat - 0.2) / 2 + 0.06, deep / 2), 0x3a2114, {
    ground: 'timber',
    gloss: 0.6,
  });
  put(new THREE.BoxGeometry(long, 0.03, 0.02).translate(0, seat - 0.15, deep + 0.03), GOLD, METAL);
  for (const end of [-1, 1]) {
    const bolster = new THREE.CylinderGeometry(0.075, 0.075, deep - 0.02, round(fine, 12)).rotateX(QUARTER);
    put(bolster.translate(end * (long / 2 - 0.06), seat + 0.09, 0.08 + deep / 2), colour);
    put(
      new THREE.CircleGeometry(0.05, round(fine, 12)).translate(end * (long / 2 - 0.06), seat + 0.09, 0.08 + deep),
      GOLD,
      METAL
    );
  }
}

function soft(w: number, h: number, d: number, r: number) {
  const outline = new THREE.Shape();
  const [x, y] = [w / 2 - r, h / 2 - r];
  outline.absarc(x, y, r, 0, QUARTER);
  outline.absarc(-x, y, r, QUARTER, Math.PI);
  outline.absarc(-x, -y, r, Math.PI, Math.PI * 1.5);
  outline.absarc(x, -y, r, Math.PI * 1.5, TAU);
  const made = new THREE.ExtrudeGeometry(outline, {
    depth: d - r,
    bevelEnabled: true,
    bevelSize: 0,
    bevelThickness: r / 2,
    bevelSegments: 1,
    curveSegments: 2,
  });
  return made.translate(0, 0, -d / 2 + r / 2);
}

export function roundTable(
  kit: TubeKit,
  [x, floor, z]: Spot,
  radius: number,
  high: number,
  top: number,
  fine: boolean,
  cloth?: number
) {
  const sides = round(fine, 16);
  const y = floor + high;
  kit.shape(new THREE.CircleGeometry(radius, sides).rotateX(-QUARTER), cloth ?? top, [x, y, z], {
    gloss: cloth === undefined ? 0.85 : 0.1,
  });
  if (cloth === undefined)
    kit.shape(
      new THREE.CylinderGeometry(radius + 0.008, radius + 0.008, 0.028, sides, 1, true),
      GOLD,
      [x, y - 0.012, z],
      METAL
    );
  else {
    const skirt = new THREE.CylinderGeometry(radius + 0.004, radius + 0.03, 0.26, Math.round(sides * 1.6), 1, true);
    const { position } = skirt.attributes;
    for (let i = 0; i < position.count; i++) {
      if (position.getY(i) > 0) continue;
      const fold = 1 + 0.07 * Math.sin(Math.atan2(position.getZ(i), position.getX(i)) * (sides / 3));
      position.setXYZ(i, position.getX(i) * fold, position.getY(i), position.getZ(i) * fold);
    }
    skirt.computeVertexNormals();
    kit.shape(skirt, cloth, [x, y - 0.14, z], { ground: 'cloth', gloss: 0.08 });
  }
  const stem = lathe(
    [
      [0.17, 0],
      [0.16, 0.02],
      [0.05, 0.05],
      [0.028, 0.16],
      ...(cloth === undefined ? ([[0.04, high * 0.55]] as const) : []),
      [0.026, high * 0.62],
      ...(cloth === undefined ? ([[0.07, high - 0.02]] as const) : []),
    ],
    round(fine, cloth === undefined ? 10 : 7)
  );
  kit.shape(stem, GOLD, [x, floor, z], METAL);
}

export function cake(kit: TubeKit, [x, y, z]: Spot, colours: readonly number[], fine: boolean, size = 1) {
  const sides = fine ? 14 : 8;
  kit.shape(drum(0.15 * size, 0.07 * size, 0.014, sides), CHINA, [x, y + 0.05, z], GLAZE);
  kit.shape(new THREE.CylinderGeometry(0.02, 0.06, 0.045, round(fine, 8), 1, true), GOLD, [x, y + 0.022, z], METAL);
  let top = y + 0.057;
  colours.forEach((colour, i) => {
    const radius = (0.125 - i * 0.034) * size;
    const tall = 0.07 * size;
    kit.shape(drum(radius, radius, tall, sides), colour, [x, top + tall / 2, z], { gloss: 0.4 });
    const icing = new THREE.CylinderGeometry(radius + 0.006, radius + 0.007, tall * 0.4, sides, 1, true);
    const { position } = icing.attributes;
    for (let k = 0; k < position.count; k++)
      if (position.getY(k) < 0) position.setY(k, position.getY(k) - (k % 3 === 0 ? 0.024 : 0) * size);
    kit.shape(icing, CHINA, [x, top + tall * 0.82, z], { gloss: 0.5 });
    const pearls = fine && size > 1 ? Math.round(radius * 45) : 0;
    for (let k = 0; k < pearls; k++) {
      const angle = (k / pearls) * TAU;
      kit.shape(
        new THREE.OctahedronGeometry(0.011 * size, 0),
        GOLD,
        [x + Math.cos(angle) * radius, top + 0.006, z + Math.sin(angle) * radius],
        METAL
      );
    }
    top += tall;
  });
  kit.shape(new THREE.SphereGeometry(0.02 * size, round(fine, 8), 5), 0xd9304a, [x, top + 0.014 * size, z], {
    gloss: 0.9,
  });
}

const BOTTLES: readonly Profile[] = [
  [
    [0.036, 0.002],
    [0.038, 0.15],
    [0.014, 0.2],
    [0.013, 0.27],
  ],
  [
    [0.05, 0.004],
    [0.056, 0.06],
    [0.034, 0.12],
    [0.012, 0.15],
    [0.012, 0.23],
  ],
  [
    [0.03, 0.002],
    [0.044, 0.07],
    [0.022, 0.13],
    [0.036, 0.18],
    [0.012, 0.22],
    [0.012, 0.3],
  ],
];

export function bottle(kit: TubeKit, [x, y, z]: Spot, which: number, colour: number, fine: boolean) {
  const profile = BOTTLES[which % BOTTLES.length];
  kit.shape(lathe(profile, round(fine, 7)), colour, [x, y, z], { gloss: 0.95 });
  const top = profile[profile.length - 1][1];
  kit.shape(new THREE.OctahedronGeometry(0.02), GOLD, [x, y + top + 0.012, z], METAL);
}

export function coupe(kit: TubeKit, [x, y, z]: Spot, drink: number, fine: boolean) {
  const sides = round(fine, 7);
  const glass = lathe(
    [
      [0.032, 0],
      [0.005, 0.008],
      [0.005, 0.085],
      [0.03, 0.1],
      [0.047, 0.132],
    ],
    sides
  );
  kit.shape(glass, 0xe8f0ee, [x, y, z], { gloss: 1 });
  kit.glow(new THREE.CircleGeometry(0.043, sides).rotateX(-QUARTER), drink, 0.85, [x, y + 0.127, z]);
}

export function tableLamp(kit: TubeKit, [x, y, z]: Spot, colour: number, power: number, fine: boolean, size = 1) {
  const sides = round(fine, 8);
  const stem = lathe(
    [
      [0.05 * size, 0],
      [0.01 * size, 0.03],
      [0.018 * size, 0.09 * size],
      [0.008 * size, 0.2 * size],
    ],
    sides
  );
  kit.shape(stem, GOLD, [x, y, z], METAL);
  kit.glow(new THREE.CylinderGeometry(0.045 * size, 0.09 * size, 0.1 * size, sides, 1, true), colour, power, [
    x,
    y + 0.23 * size,
    z,
  ]);
  for (const [r, up] of [
    [0.046, 0.28],
    [0.092, 0.18],
  ])
    kit.shape(new THREE.CylinderGeometry(r * size, r * size, 0.01, sides, 1, true), GOLD, [x, y + up * size, z], METAL);
}

export function tieredLamp(
  kit: TubeKit,
  [x, y, z]: Spot,
  radius: number,
  colour: number,
  power: number,
  fine: boolean,
  drop = 0.045
) {
  const sides = round(fine, 12);
  const tiers = fine ? 3 : 2;
  for (let i = 0; i < tiers; i++) {
    const [r, low] = [radius * (1 - i * 0.3), y - 0.02 - i * drop];
    kit.glow(new THREE.CylinderGeometry(r, r * 0.94, drop * 0.76, sides, 1, true), colour, power, [x, low, z]);
    kit.glow(
      new THREE.RingGeometry(i < tiers - 1 ? r * 0.66 : 0, r * 0.94, sides).rotateX(QUARTER),
      colour,
      power * 0.8,
      [x, low - drop * 0.38, z]
    );
    kit.shape(
      new THREE.CylinderGeometry(r + 0.004, r + 0.002, 0.01, sides, 1, true),
      GOLD,
      [x, low - drop * 0.38, z],
      METAL
    );
  }
  kit.shape(new THREE.SphereGeometry(0.022, 6, 4), GOLD, [x, y - 0.03 - tiers * drop, z], METAL);
}

export function drape(
  kit: TubeKit,
  at: Spot,
  turn: number,
  { wide, tall, tie }: { wide: number; tall: number; tie: number },
  { colour, ...weave }: Paint,
  fine: boolean
) {
  const folds = Math.max(2, Math.round(wide / 0.07));
  const [columns, levels] = [folds * (fine ? 3 : 2), [0, tie * 0.55, tie, tie + (tall - tie) * 0.35, tall]];
  const cloth = new THREE.PlaneGeometry(1, 1, columns, levels.length - 1);
  const { position } = cloth.attributes;
  const shades: number[] = [];
  for (let i = 0; i < position.count; i++) {
    const row = Math.floor(i / (columns + 1));
    const share = position.getX(i);
    const down = levels[row];
    const narrow = [1, 0.8, 0.42, 0.7, 0.9][row];
    const wave = Math.sin((share + 0.5) * folds * TAU);
    position.setXYZ(i, share * wide * narrow, -down, 0.022 * wave * (0.7 + 0.3 * narrow) + 0.022);
    const shade = 0.72 + 0.28 * wave;
    shades.push(shade, shade, shade);
  }
  cloth.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3));
  cloth.computeVertexNormals();
  const place = placed(at, turn);
  kit.shape(cloth.applyMatrix4(place), colour, [0, 0, 0], weave);
  const cord = new THREE.CylinderGeometry(wide * 0.24, wide * 0.24, 0.026, 6, 1, true).scale(1, 1, 0.3);
  kit.shape(cord.translate(0, -tie, 0.03).applyMatrix4(place), GOLD, [0, 0, 0], METAL);
}

const POST: Profile = [
  [0.11, 0],
  [0.1, 0.02],
  [0.017, 0.06],
  [0.017, 0.86],
  [0.034, 0.89],
  [0, 0.94],
];

export function velvetRope(kit: TubeKit, from: Spot, to: Spot, colour: number, fine: boolean, posts = [true, true]) {
  [from, to].forEach((at, i) => {
    if (posts[i]) kit.shape(lathe(POST, round(fine, 8)), GOLD, at, METAL);
  });
  const up = 0.83;
  const sag = 0.16;
  const points = [0, 0.2, 0.5, 0.8, 1].map((t): Spot => {
    const [x, y, z] = [0, 1, 2].map((k) => from[k] + (to[k] - from[k]) * t);
    return [x, y + up - sag * 4 * t * (1 - t), z];
  });
  kit.pipe(points, 0.019, colour, VELVET, 6, 2);
}

interface Manner {
  at: Spot;
  turn?: number;
  grain: Grain;
  dress?: Dress;
}

export function guest(kit: TubeKit, look: StillLook, pose: StillPose, { at, turn = 0, grain, dress }: Manner) {
  const place = placed(at, turn);
  for (const part of neighbour(look, pose, grain, dress))
    kit.painted(part.applyMatrix4(place), { ground: 'cloth', gloss: 0.14 });
}

function roses(kit: TubeKit, [x, y, z]: Spot, size: number, colours: readonly number[], fine: boolean) {
  const count = fine ? 13 : 7;
  kit.shape(
    new THREE.IcosahedronGeometry(0.42, fine ? 1 : 0),
    0x3f6b4c,
    [x, y, z],
    VELVET,
    [0, 0, 0],
    [size, size * 0.82, size]
  );
  for (let i = 0; i < count; i++) {
    const [lean, spin] = [Math.acos(1 - (1.3 * (i + 0.5)) / count), i * 2.4];
    const out = size * 0.42;
    kit.shape(new THREE.IcosahedronGeometry(size * (fine ? 0.115 : 0.15), 0), colours[i % colours.length], [
      x + Math.sin(lean) * Math.cos(spin) * out,
      y + Math.cos(lean) * out * 0.84,
      z + Math.sin(lean) * Math.sin(spin) * out,
    ]);
  }
}

const URN: Profile = [
  [0.15, 0],
  [0.13, 0.04],
  [0.05, 0.1],
  [0.06, 0.2],
  [0.2, 0.42],
  [0.24, 0.56],
  [0.21, 0.6],
];

export function rosesInUrn(kit: TubeKit, [x, y, z]: Spot, colours: readonly number[], fine: boolean) {
  kit.shape(lathe(URN, round(fine, 12)), GOLD, [x, y, z], METAL);
  roses(kit, [x, y + 0.84, z], 0.66, colours, fine);
}
