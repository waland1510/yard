import * as THREE from 'three';
import { DISC, DRUM, RING } from './front-shapes';
import { BULB, lit, type Point, type Shade, type StreetKit } from './street-kit';

const [BRASS, STEEL, COPPER, CREAM, INK] = [0xb58d3f, 0xb9bdc4, 0xb0633a, 0xe9dfcc, 0x2a2420];

interface Paint {
  body: Shade;
  panel: Shade;
  field: Shade;
  top: Shade;
}

export function counter(goods: StreetKit, [x, y, z]: Point, wide: number, { body, panel, field, top }: Paint) {
  const front = z + 0.26;
  goods.box('solid', body, [x, y, z], [wide, 0.95, 0.52]);
  goods.box('solid', 0x201d1b, [x, y, front], [wide, 0.1, 0.03]);
  goods.box('solid', top, [x, y + 0.95, z + 0.02], [wide + 0.12, 0.05, 0.64]);
  const panels = Math.max(3, Math.round(wide / 0.6));
  for (let i = 0; i < panels; i++) {
    const middle = x + ((i + 0.5) / panels - 0.5) * wide;
    goods.box('solid', panel, [middle, y + 0.18, front], [wide / panels - 0.1, 0.68, 0.04]);
    goods.box('solid', field, [middle, y + 0.25, front + 0.022], [wide / panels - 0.24, 0.54, 0.02]);
  }
}

export function footRail(goods: StreetKit, [x, y, z]: Point, wide: number, reach: number) {
  goods.rod('solid', BRASS, [x - wide / 2, y, z], [x + wide / 2, y, z], 0.018);
  const stays = Math.max(3, Math.round(wide / 0.6));
  for (let i = 0; i <= stays; i++) {
    const at = x + (i / stays - 0.5) * (wide - 0.06);
    goods.rod('solid', BRASS, [at, y, z], [at, y, z - reach], 0.012);
  }
}

export function barStool(goods: StreetKit, [x, y, z]: Point) {
  goods.post('solid', STEEL, [x, y, z], 0.17, 0.02);
  goods.rod('solid', STEEL, [x, y, z], [x, y + 0.68, z], 0.024);
  goods.shape(RING, 'solid', BRASS, [x, y + 0.24, z], [0.13, 0.13, 0.13], [Math.PI / 2, 0, 0]);
  goods.post('solid', 0x7d2b22, [x, y + 0.67, z], 0.17, 0.05);
  goods.post('solid', 0xa8402f, [x, y + 0.72, z], 0.15, 0.025);
}

export function coffeeMachine(goods: StreetKit, [x, y, z]: Point) {
  goods.box('solid', INK, [x, y, z], [0.78, 0.05, 0.42]);
  for (const side of [-1, 1]) {
    goods.box('solid', STEEL, [x + side * 0.35, y + 0.05, z], [0.05, 0.4, 0.3]);
    goods.shape(RING, 'solid', BRASS, [x + side * 0.2, y + 0.27, z], [0.135, 0.135, 0.2], [0, Math.PI / 2, 0]);
    goods.rod('solid', STEEL, [x + side * 0.42, y + 0.36, z + 0.1], [x + side * 0.46, y + 0.12, z + 0.16], 0.012);
  }
  goods.shape(DRUM, 'solid', COPPER, [x + 0.33, y + 0.27, z], [0.135, 0.66, 0.135], [0, 0, Math.PI / 2]);
  goods.shape(DISC, 'solid', BRASS, [x, y + 0.27, z + 0.137], [0.062, 0.062, 1]);
  goods.shape(DISC, 'solid', CREAM, [x, y + 0.27, z + 0.139], [0.05, 0.05, 1]);
  goods.slab('solid', 0x7d2b22, [x + 0.012, y + 0.282, z + 0.141], [0.008, 0.046, 0.002], [0, 0, -0.8]);
  goods.box('solid', STEEL, [x, y + 0.45, z], [0.78, 0.02, 0.36]);
  for (let i = 0; i < 12; i++) {
    const at: Point = [x + ((i % 6) - 2.5) * 0.115, y + 0.47, z + (i < 6 ? 0.09 : -0.07)];
    goods.post('solid', i % 5 ? CREAM : 0x3c5a8c, at, 0.038, 0.055);
  }
}

export function cakeStand(goods: StreetKit, [x, y, z]: Point) {
  goods.post('solid', CREAM, [x, y, z], 0.05, 0.13);
  goods.post('solid', CREAM, [x, y + 0.13, z], 0.19, 0.015);
  for (let i = 0; i < 7; i++) {
    const [turn, out] = [i * 1.047, i < 6 ? 0.12 : 0];
    const at: Point = [x + Math.cos(turn) * out, y + (i < 6 ? 0.175 : 0.23), z + Math.sin(turn) * out];
    goods.ball('solid', i % 2 ? 0xc98a4a : 0xa9632f, at, [0.055, 0.035, 0.055]);
  }
}

export function sweetTray(goods: StreetKit, [x, y, z]: Point, tone: Shade) {
  goods.box('solid', 0x8a6238, [x, y, z], [0.5, 0.03, 0.34]);
  goods.box('solid', CREAM, [x, y + 0.03, z], [0.46, 0.012, 0.3]);
  for (let i = 0; i < 20; i++) {
    const at: Point = [x + ((i % 5) - 2) * 0.086, y + 0.068, z + (Math.floor(i / 5) - 1.5) * 0.07];
    goods.shape(BULB, 'solid', (i * 7) % 5 ? tone : CREAM, at, [0.036, 0.03, 0.03]);
  }
}

export function scales(goods: StreetKit, [x, y, z]: Point) {
  goods.box('solid', INK, [x, y, z], [0.24, 0.035, 0.15]);
  goods.rod('solid', BRASS, [x, y + 0.03, z], [x, y + 0.3, z], 0.013);
  goods.ball('solid', BRASS, [x, y + 0.31, z], [0.02, 0.02, 0.02]);
  goods.rod('solid', BRASS, [x - 0.19, y + 0.29, z], [x + 0.19, y + 0.25, z], 0.009);
  for (const side of [-1, 1]) {
    const [at, top] = [x + side * 0.19, y + 0.27 - side * 0.02];
    for (const lean of [-1, 1]) goods.rod('solid', BRASS, [at, top, z], [at + lean * 0.07, top - 0.17, z], 0.004);
    goods.post('solid', BRASS, [at, top - 0.18, z], 0.085, 0.014);
  }
  goods.post('solid', 0x4a4a50, [x - 0.19, y + 0.124, z], 0.03, 0.05);
}

export function till(goods: StreetKit, [x, y, z]: Point) {
  goods.box('solid', 0x5c3a26, [x, y, z], [0.38, 0.1, 0.36]);
  goods.box('solid', BRASS, [x, y + 0.045, z + 0.18], [0.1, 0.018, 0.014]);
  goods.box('solid', 0x3a2a24, [x, y + 0.1, z - 0.07], [0.34, 0.2, 0.18]);
  goods.slab('solid', 0x7a5a34, [x, y + 0.155, z + 0.07], [0.32, 0.02, 0.2], [0.62, 0, 0]);
  for (let i = 0; i < 12; i++) {
    const row = Math.floor(i / 4);
    const at: Point = [x + ((i % 4) - 1.5) * 0.072, y + 0.13 + row * 0.042, z + 0.13 - row * 0.056];
    goods.post('solid', i % 5 ? CREAM : 0xa8402f, at, 0.017, 0.022);
  }
  goods.box('solid', BRASS, [x, y + 0.3, z - 0.07], [0.3, 0.085, 0.07]);
  goods.box('glow', lit(0xffe2b0, 1.2), [x, y + 0.315, z - 0.034], [0.24, 0.055, 0.004]);
}

export function wireless(goods: StreetKit, [x, y, z]: Point, high: number, tone: Shade) {
  goods.box('solid', tone, [x, y, z], [0.23, high, 0.2]);
  goods.shape(DISC, 'solid', 0xcfc1a0, [x - 0.045, y + high * 0.55, z + 0.102], [0.058, 0.058, 1]);
  goods.shape(DISC, 'solid', 0x57503f, [x - 0.045, y + high * 0.55, z + 0.103], [0.044, 0.044, 1]);
  goods.box('glow', lit(0xffc27a, 1.5), [x + 0.062, y + high * 0.62, z + 0.1], [0.06, 0.03, 0.004]);
  for (const up of [0.3, 0.14]) goods.post('solid', BRASS, [x + 0.062, y + high * up, z + 0.1], 0.013, 0.02);
}

const LAND = new THREE.Color(0xbd9c5c);
const SEA = new THREE.Color(0x4b7f95);
const SPHERE = (() => {
  const made = new THREE.SphereGeometry(1, 28, 18).toNonIndexed();
  const spots = made.attributes.position;
  const tones = new Float32Array(spots.count * 3);
  for (let i = 0; i < spots.count; i += 3) {
    const [x, y, z] = [spots.getX(i), spots.getY(i), spots.getZ(i)];
    const height = Math.sin(x * 3.1 + 1.2) + Math.sin(y * 3.7 - z * 2.3) + Math.sin(z * 4.3 + x * 1.9 + 0.6);
    for (let k = 0; k < 3; k++) (height > 0.55 ? LAND : SEA).toArray(tones, (i + k) * 3);
  }
  made.setAttribute('color', new THREE.BufferAttribute(tones, 3));
  return made;
})();

export function globe(goods: StreetKit, [x, y, z]: Point) {
  goods.post('solid', 0x5c3a22, [x, y, z], 0.14, 0.03);
  goods.rod('solid', BRASS, [x, y + 0.03, z], [x, y + 0.1, z], 0.02);
  goods.shape(SPHERE, 'solid', 0xffffff, [x, y + 0.36, z], [0.24, 0.24, 0.24], [0, 0.6, 0.4]);
  goods.shape(RING, 'solid', BRASS, [x, y + 0.36, z], [0.264, 0.264, 0.2]);
}

export function longcaseClock(goods: StreetKit, [x, y, z]: Point) {
  const [wood, dark] = [0x6b4326, 0x3d2516];
  goods.box('solid', wood, [x, y, z], [0.5, 0.36, 0.34]);
  goods.box('solid', wood, [x, y + 0.36, z], [0.36, 0.72, 0.26]);
  goods.box('solid', wood, [x, y + 1.08, z], [0.5, 0.5, 0.34]);
  for (const [up, wide] of [
    [0, 0.54],
    [0.34, 0.44],
    [1.05, 0.54],
    [1.56, 0.56],
    [1.62, 0.4],
  ])
    goods.box('solid', dark, [x, y + up, z], [wide, 0.06, 0.38]);
  goods.box('solid', dark, [x, y + 0.44, z + 0.13], [0.24, 0.56, 0.012]);
  goods.rod('solid', BRASS, [x, y + 0.98, z + 0.145], [x + 0.03, y + 0.62, z + 0.145], 0.006);
  goods.shape(DISC, 'solid', BRASS, [x + 0.032, y + 0.58, z + 0.148], [0.052, 0.052, 1]);
  const [face, front] = [y + 1.33, z + 0.172];
  goods.shape(DISC, 'solid', BRASS, [x, face, front], [0.2, 0.2, 1]);
  goods.shape(DISC, 'solid', 0xe8dcbc, [x, face, front + 0.002], [0.18, 0.18, 1]);
  for (let i = 0; i < 12; i++) {
    const turn = (i * Math.PI) / 6;
    const at: Point = [x + Math.sin(turn) * 0.152, face + Math.cos(turn) * 0.152, front + 0.004];
    goods.slab('solid', INK, at, [i % 3 ? 0.007 : 0.013, 0.032, 0.002], [0, 0, -turn]);
  }
  for (const [turn, long, wide] of [
    [5.32, 0.085, 0.014],
    [0.96, 0.125, 0.009],
  ])
    goods.slab(
      'solid',
      INK,
      [x + (Math.sin(turn) * long) / 2, face + (Math.cos(turn) * long) / 2, front + 0.007],
      [wide, long, 0.002],
      [0, 0, -turn]
    );
}
