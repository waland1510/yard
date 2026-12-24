import * as THREE from 'three';
import { bow } from '../confections';
import { type Point, type StreetKit, tinted } from '../street-kit';

const PINKS = [0xff4f9c, 0xff8fc0, 0xffc4dc, 0xfff4f0, 0xffb25e, 0xf02f86];
const DAISIES = [0xffffff, 0xffe06a, 0xc6a8ff, 0xff9ccb];
const LEAF = [0x9fdcae, 0xb9e8bf, 0x86cfa4];

interface Whorl {
  count: number;
  /** How far the petals stand up from lying flat. */
  tilt: number;
  long: number;
  turn: number;
  wide: number;
}

/** One across, opening towards z, with petals that cup upwards and darken where they meet. */
function flower(whorls: readonly Whorl[], [across, along]: readonly [number, number], cup: number) {
  const [spots, tones, order]: number[][] = [[], [], []];
  for (const { count, tilt, long, turn, wide } of whorls)
    for (let i = 0; i < count; i++) {
      const a = turn + (i / count) * Math.PI * 2;
      const first = spots.length / 3;
      for (let row = 0; row <= along; row++)
        for (let col = 0; col <= across; col++) {
          const [out, side] = [row / along, (col / across - 0.5) * 2];
          const breadth = wide * Math.sin(0.25 + out * 2.35) * side;
          const lean = tilt + cup * (1 - out) * 0.5 + 0.22 * side * side;
          const r = (0.06 + out) * long;
          const [cos, sin] = [Math.cos(a), Math.sin(a)];
          const flat = r * Math.cos(lean);
          spots.push(cos * flat - sin * breadth * long, sin * flat + cos * breadth * long, r * Math.sin(lean));
          const tone = 0.5 + 0.56 * out - 0.08 * Math.abs(side);
          tones.push(tone, tone, tone);
        }
      for (let row = 0; row < along; row++)
        for (let col = 0; col < across; col++) {
          const at = first + row * (across + 1) + col;
          order.push(at, at + across + 1, at + 1, at + 1, at + across + 1, at + across + 2);
        }
    }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  shape.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  shape.setIndex(order);
  shape.computeVertexNormals();
  return shape;
}

const PEONY: readonly Whorl[] = [
  { count: 7, tilt: 0.12, long: 0.52, turn: 0, wide: 0.5 },
  { count: 6, tilt: 0.55, long: 0.43, turn: 0.4, wide: 0.55 },
  { count: 5, tilt: 0.95, long: 0.32, turn: 0.1, wide: 0.6 },
  { count: 3, tilt: 1.25, long: 0.24, turn: 0.7, wide: 0.7 },
];
const DAISY: readonly Whorl[] = [{ count: 11, tilt: 0.14, long: 0.5, turn: 0, wide: 0.24 }];
const PETAL = { peony: flower(PEONY, [2, 3], 0.9), daisy: flower(DAISY, [2, 2], 0.3) };
const PLAIN = { peony: flower(PEONY.slice(0, 3), [1, 1], 0.9), daisy: flower(DAISY, [1, 1], 0.3) };

/** `tilt` turns it from facing z. */
function bloom(kit: StreetKit, i: number, at: Point, size: number, tilt: Point) {
  const shapes = kit.fine ? PETAL : PLAIN;
  if (i % 4 !== 3) {
    kit.shape(shapes.peony, 'trim', PINKS[(i * 5) % PINKS.length], at, [size, size, size], tilt);
    return;
  }
  kit.shape(shapes.daisy, 'trim', DAISIES[(i >> 2) % DAISIES.length], at, [size, size, size], tilt);
  kit.ball('trim', 0xffc23c, [at[0], at[1], at[2] + size * 0.06], [size * 0.13, size * 0.13, size * 0.08]);
}

const FROND = flower([{ count: 1, tilt: 0.1, long: 1, turn: 0, wide: 0.24 }], [2, 3], 0.2);

function sprig(kit: StreetKit, i: number, at: Point, size: number, turn: number) {
  for (const side of [-0.4, 0.4])
    kit.shape(FROND, 'trim', LEAF[(i + (side > 0 ? 1 : 0)) % 3], at, [size, size, size], [0, 0, turn + side]);
}

const HALL = { middle: 6.39, radius: 6.02, z: -19.55 };

/** Heaped on the crown of the market's arch and trailing down both sides of it. */
export function archBouquet(kit: StreetKit) {
  const { middle, radius, z } = HALL;
  const along = kit.fine ? 26 : 13;
  for (const side of [-1, 1])
    for (let i = 0; i < along; i++) {
      const share = i / (along - 1);
      const angle = Math.PI / 2 - side * (0.32 + share * 1.12);
      const reach = radius + ((i * 7) % 5) * 0.09 - 0.14;
      const at: Point = [Math.cos(angle) * reach, middle + Math.sin(angle) * reach, z + ((i * 3) % 4) * 0.07];
      const size = (1.12 - share * 0.55) * (kit.fine ? 1 : 1.3) * (0.85 + ((i * 11) % 7) * 0.05);
      sprig(kit, i, [at[0], at[1], z - 0.12], size * 1.05, angle + (i % 2 ? 0.5 : -0.4));
      bloom(kit, i + (side > 0 ? 7 : 0), at, size, [-0.12, side * 0.16, i * 1.3]);
    }

  const crown = middle + radius + 0.35;
  const heap = kit.fine ? 46 : 24;
  for (let i = 0; i < heap; i++) {
    const [angle, share] = [i * 2.39996, Math.sqrt((i + 0.5) / heap)];
    const [dx, dy] = [Math.cos(angle) * share, Math.sin(angle) * share];
    const at: Point = [
      dx * 3.0,
      crown + 0.75 + dy * (dy > 0 ? 1.95 : 0.95) - dx * dx * 0.8,
      z + 0.95 - share * share * 0.85,
    ];
    const size = (1.42 - share * 0.4) * (kit.fine ? 1 : 1.22) * (0.88 + ((i * 5) % 6) * 0.045);
    bloom(kit, i, at, size, [-dy * 0.55, dx * 0.75, i]);
    if (share > 0.72) sprig(kit, i, [at[0] + dx * 0.5, at[1] + dy * 0.5, z - 0.05], size * 0.95, Math.atan2(dy, dx));
  }
  bow(kit, [0, crown - 0.42, z + 1.25], 2.3, 0xff2f8c);
}

/** A heart of roses to walk out of, with a curtain of ribbons inside it. */
export function heartGate(kit: StreetKit, foot: number, z: number) {
  const on = (t: number): Point => {
    const a = t * Math.PI * 2;
    const [hx, hy] = [
      16 * Math.sin(a) ** 3,
      13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a),
    ];
    return [hx * 0.108, foot + 1.78 + hy * 0.105, z];
  };
  const count = kit.fine ? 58 : 30;
  for (let i = 0; i < count; i++) {
    const [x, y] = on(i / count);
    if (y < foot + 0.12) continue;
    bloom(kit, i, [x, y, z + (i % 2) * 0.07], (kit.fine ? 0.42 : 0.62) * (0.9 + (i % 3) * 0.12), [
      0,
      x * 0.14,
      i * 1.7,
    ]);
  }
  const strips = kit.fine ? 40 : 16;
  for (let i = 0; i < strips; i++) {
    const x = ((i + 0.5) / strips - 0.5) * 3.05;
    const lean = Math.abs(x) / 1.74;
    const top = foot + 3.02 - 0.36 * Math.abs(lean - 0.5) - (lean < 0.12 ? 0.42 : 0);
    const low = foot + Math.max(0.02, (lean - 0.36) * 2.5);
    if (top - low < 0.1) continue;
    kit.box(
      'trim',
      tinted([0xff5fa8, 0xffa9cf, 0xffd9ea, 0xff86bd][(i * 3) % 4], 0.95),
      [x, low, z - 0.09 - (i % 2) * 0.03],
      [(3.05 / strips) * 0.94, top - low, 0.015]
    );
  }
}
