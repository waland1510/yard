import { DISC, DRUM } from './front-shapes';
import { BALL, CAKE, DOLLOP, FLOWER, HOOP, LEAF, PAIL, PEA, RING, URN, VASE, WIRE } from './goods-shapes';
import { lathed } from './lathe';
import { pickFrom } from './rng';
import { along, BRASS, CLOTH, DARK, PALE, type Stand, shelf, steppedStand, tag, WOOD } from './shop-stand';
import { DOME, type Point, type Shade, type StreetKit, shade } from './street-kit';

const darker = (colour: Shade, by: number) => shade(colour).clone().multiplyScalar(by);

const PETALS = [0xc9526a, 0xd9ab48, 0xe9e2ee, 0x8f68b4, 0xd67a45, 0xb23a4c];
const GILT = 0xd9b45c;
const PAGES = 0xeadfc4;

function spine(kit: StreetKit, [x, y, z]: Point, [thick, high, deep]: Point, cover: Shade, kind: number) {
  kit.shelved('ware', cover, [x, y, z - deep / 2], [thick, high, deep]);
  const front = z + 0.0015;
  if (thick < 0.024) return;
  const band = (at: number, tall: number, ink: Shade) =>
    kit.slab('ware', ink, [x, y + high * at, front], [thick * 0.99, tall, 0.003]);
  if (kind % 3 === 0) for (const at of [0.12, 0.3, 0.86]) band(at, 0.005, GILT);
  if (kind % 3 !== 2) band(0.68, high * 0.17, kind % 2 ? darker(cover, 0.5) : PAGES);
  if (kind % 3 === 1) for (const at of [0.1, 0.9]) band(at, 0.011, darker(cover, 1.5));
  kit.slab('ware', kind % 2 ? GILT : 0x3a2c22, [x, y + high * 0.68, front + 0.002], [thick * 0.42, high * 0.1, 0.002]);
}

function spines(stand: Stand, y: number, z: number, tall: number) {
  const { kit, rng, width } = stand;
  let x = -width / 2 + 0.06;
  for (let i = 0; x < width / 2 - 0.1; i++) {
    if (rng() < 0.05) {
      const bust = 0.13 + rng() * 0.1;
      if (bust > 0.19)
        kit.shape(
          VASE,
          'ware',
          pickFrom(rng, [0x5c93a0, 0xc9b98f, 0x7d2f34]),
          [x + bust / 2, y, z - 0.06],
          [0.05, 0.17, 0.05]
        );
      x += bust;
      continue;
    }
    const [thick, high, colour] = [0.026 + rng() * 0.034, tall * (0.68 + rng() * 0.3), pickFrom(rng, CLOTH)];
    spine(kit, [x + thick / 2, y, z + rng() * 0.012], [thick - 0.002, high, 0.13], colour, i);
    x += thick;
  }
}

function openBook(kit: StreetKit, [x, y, z]: Point, turn: number) {
  kit.at(x, y, z, turn, () => {
    for (const side of [-1, 1]) {
      kit.slab('ware', 0x7a2f3a, [side * 0.083, 0.008, 0], [0.17, 0.006, 0.23], [0, 0, side * 0.09]);
      kit.slab('ware', 0xf4ecd6, [side * 0.078, 0.019, 0], [0.155, 0.014, 0.215], [0, 0, side * 0.12]);
      for (let k = 0; k < 7; k++)
        kit.slab(
          'ware',
          0x6a5d4c,
          [side * 0.078, 0.0275, -0.075 + k * 0.024],
          [0.11 - (k % 3) * 0.016, 0.001, 0.005],
          [0, 0, side * 0.12]
        );
    }
    kit.slab('ware', 0xa3242c, [0.004, 0.022, 0.06], [0.008, 0.003, 0.17]);
  });
}

export function books(stand: Stand): void {
  const { kit, rng, depth, height } = stand;
  for (const y of [0.78, 1.14, 1.5, 1.86]) {
    if (y + 0.3 > height) break;
    shelf(stand, y, 0.12);
    spines(stand, y, 0.18, 0.3);
  }
  for (const [x, i] of along(stand, 0.42)) {
    const [w, h] = [0.17 + rng() * 0.05, 0.25 + rng() * 0.05];
    if (i % 4 === 3) {
      let y = 0;
      for (let k = 0; k < 6; k++) {
        const [thick, turn] = [0.026 + rng() * 0.026, (rng() - 0.5) * 0.8];
        const cover = pickFrom(rng, CLOTH);
        kit.at(x, y, depth * 0.55, turn, () => {
          for (const at of [0.002, thick - 0.002]) kit.slab('ware', cover, [0, at, 0], [0.26, 0.004, 0.19]);
          kit.slab('ware', PAGES, [0, thick / 2, -0.004], [0.25, thick - 0.006, 0.172]);
          kit.slab('ware', cover, [0, thick / 2, 0.093], [0.26, thick, 0.005]);
          kit.slab('ware', GILT, [0, thick / 2, 0.0962], [0.13, thick * 0.32, 0.002]);
        });
        y += thick + 0.001;
      }
      continue;
    }
    if (i % 4 === 1) {
      openBook(kit, [x, 0.004, depth * 0.72], (rng() - 0.5) * 0.4);
      continue;
    }
    const [cover, ink] = [pickFrom(rng, CLOTH), pickFrom(rng, [PALE, GILT])];
    const lift = i % 4 === 2 ? 0.16 : 0;
    if (lift) kit.box('ware', WOOD, [x, 0, depth * 0.4], [0.24, lift, 0.2]);
    kit.at(x, lift + 0.012, depth * (lift ? 0.42 : 0.7), (rng() - 0.5) * 0.5, () => {
      const tip: Point = [-0.24, 0, 0];
      const on = (up: number, out: number): Point => [
        0,
        h / 2 + Math.cos(0.24) * up + Math.sin(0.24) * out,
        -Math.sin(0.24) * up + Math.cos(0.24) * out,
      ];
      kit.slab('ware', PAGES, on(0, -0.004), [w - 0.008, h - 0.01, 0.024], tip);
      kit.slab('ware', cover, on(0, 0.01), [w, h, 0.004], tip);
      kit.slab('ware', cover, on(0, -0.018), [w, h, 0.004], tip);
      kit.slab('ware', ink, on(h * 0.25, 0.0128), [w * 0.74, h * 0.09, 0.002], tip);
      kit.slab('ware', ink, on(h * 0.14, 0.0128), [w * 0.5, h * 0.05, 0.002], tip);
      kit.shape(DISC, 'ware', ink, on(-h * 0.12, 0.0128), [w * 0.27, w * 0.27, 1], tip);
      kit.shape(DISC, 'ware', darker(cover, 0.55), on(-h * 0.12, 0.0138), [w * 0.2, w * 0.2, 1], tip);
      kit.slab('ware', ink, on(-h * 0.4, 0.0128), [w * 0.6, h * 0.035, 0.002], tip);
      for (const side of [-1, 1])
        kit.rod('ware', BRASS, [side * w * 0.3, 0, 0.04], [side * w * 0.3, 0.03, 0.012], 0.004);
      kit.rod('ware', BRASS, [0, 0, -0.1], [0, h * 0.7, -0.05], 0.004);
    });
  }
}

export function flowers(stand: Stand): void {
  const { kit, rng, depth, height } = stand;
  steppedStand(stand, 0x59684e);
  for (const row of [0, 1]) {
    for (const [x, i] of along(stand, 0.34, 0.14)) {
      const [y, z] = [row ? 0.34 : 0, row ? depth * 0.28 : depth * 0.72];
      const [petal, tall] = [PETALS[(i * 2 + row) % PETALS.length], 0.24 + rng() * 0.1];
      kit.shape(PAIL, 'ware', i % 2 ? 0x9aa0a2 : 0x5a6c62, [x, y, z], [0.088, 0.18, 0.088]);
      for (const at of [0.055, 0.12])
        kit.shape(
          HOOP,
          'ware',
          i % 2 ? 0x7d8486 : 0x43534a,
          [x, y + at, z],
          [0.074 + at * 0.08, 0.074 + at * 0.08, 0.05],
          [Math.PI / 2, 0, 0]
        );
      for (let k = 0; k < 9; k++) {
        const [turn, out] = [k * 2.4 + i, 0.02 + (k % 3) * 0.045];
        const head: Point = [x + Math.cos(turn) * out, y + 0.17 + tall - out * 0.7, z + Math.sin(turn) * out];
        const size = 0.043 + rng() * 0.014;
        if (i % 3 === 2) {
          kit.shape(
            DOLLOP,
            'ware',
            darker(petal, 0.85 + (k % 3) * 0.12),
            [head[0], head[1] - 0.02, head[2]],
            [size * 0.62, size * 1.35, size * 0.62],
            [0, k, 0]
          );
        } else {
          kit.shape(
            FLOWER,
            'ware',
            darker(petal, 0.86 + (k % 3) * 0.12),
            head,
            [size, size, size],
            [Math.sin(turn) * 0.5 + 0.35, k, -Math.cos(turn) * 0.5]
          );
          kit.shape(
            PEA,
            'ware',
            i % 2 ? 0xf0cf62 : 0x6d4a24,
            [head[0], head[1] + size * 0.2, head[2] + size * 0.1],
            [size * 0.2, size * 0.16, size * 0.2]
          );
        }
        if (k % 2 === 0) kit.rod('ware', 0x4a6e3d, [x, y + 0.15, z], head, 0.0045);
        if (k % 3 !== 2)
          kit.shape(
            LEAF,
            'ware',
            [0x4a6e3d, 0x3c5a34, 0x5d8048][k % 3],
            [x, y + 0.17, z],
            [0.16, 0.2, 0.13 + (k % 4) * 0.02],
            [-0.75, turn + 0.6, 0]
          );
      }
      if (i % 3 === 1) tag(kit, [x + 0.1, y, z + 0.08], 0.2);
    }
  }
  if (height < 1.7) return;
  for (const [x, i] of along(stand, 0.9, 0.35)) {
    const y = 1.5 + (i % 2) * 0.12;
    const z = 0.22;
    for (const turn of [0.5, 2.6, 4.7])
      kit.rod(
        'ware',
        0xb0a184,
        [x, Math.min(height, y + 0.55), z],
        [x + Math.cos(turn) * 0.12, y, z + Math.sin(turn) * 0.12],
        0.003
      );
    kit.shape(DOME, 'ware', 0x6b4a30, [x, y, z], [0.13, 0.12, 0.13], [Math.PI, 0, 0]);
    for (let k = 0; k < 16; k++) {
      const turn = k * 2.4;
      const fall = 0.25 + (k % 4) * 0.28;
      kit.shape(
        LEAF,
        'ware',
        [0x4a6e3d, 0x3c5a34, 0x5d8048][k % 3],
        [x, y + 0.01, z],
        [0.2, 0.2, 0.17 + (k % 3) * 0.05],
        [fall, turn, 0]
      );
      if (k % 3 === 0)
        kit.shape(
          FLOWER,
          'ware',
          PETALS[(i * 3 + 2) % 6],
          [x + Math.sin(turn) * 0.12, y + 0.05, z + Math.cos(turn) * 0.12],
          [0.034, 0.034, 0.034],
          [0.5, k, 0]
        );
    }
  }
}

const HORN = lathed(
  [
    [0.05, 0],
    [0.09, 0.3],
    [0.22, 0.62],
    [0.5, 0.86],
    [1, 1],
    [1.02, 1.01],
    [0.5, 0.88],
    [0.2, 0.64],
    [0.05, 0.3],
  ],
  18
);

function gramophone(kit: StreetKit, [x, y, z]: Point) {
  kit.box('ware', 0x6d4425, [x, y, z], [0.34, 0.14, 0.32]);
  kit.box('ware', 0x4c2d1b, [x, y, z], [0.36, 0.022, 0.34]);
  kit.box('ware', 0x4c2d1b, [x, y + 0.13, z], [0.36, 0.016, 0.34]);
  kit.shape(DISC, 'ware', 0x141216, [x, y + 0.155, z + 0.02], [0.135, 0.135, 1], [-Math.PI / 2, 0, 0]);
  kit.shape(DISC, 'ware', 0xb84a3c, [x, y + 0.157, z + 0.02], [0.045, 0.045, 1], [-Math.PI / 2, 0, 0]);
  kit.rod('ware', BRASS, [x + 0.18, y + 0.07, z], [x + 0.235, y + 0.07, z], 0.006);
  kit.rod('ware', BRASS, [x + 0.235, y + 0.07, z], [x + 0.235, y + 0.03, z + 0.01], 0.007);
  kit.rod('ware', BRASS, [x - 0.02, y + 0.15, z - 0.14], [x - 0.02, y + 0.33, z - 0.13], 0.016);
  kit.rod('ware', BRASS, [x - 0.02, y + 0.32, z - 0.13], [x + 0.045, y + 0.185, z + 0.04], 0.009);
  kit.shape(HORN, 'ware', 0xc99b42, [x - 0.02, y + 0.31, z - 0.14], [0.22, 0.4, 0.22], [0.95, 0, 0.12]);
}

export function records(stand: Stand): void {
  const { kit, rng, depth, height } = stand;
  const vinyl = (x: number, y: number, z: number, ink: Shade) => {
    kit.shape(DISC, 'ware', 0x141216, [x, y, z], [0.15, 0.15, 1]);
    for (const ring of [0.075, 0.1, 0.125, 0.146])
      kit.shape(WIRE, 'ware', 0x2f2b33, [x, y, z + 0.001], [ring, ring, 0.02]);
    kit.shape(DISC, 'ware', ink, [x, y, z + 0.003], [0.05, 0.05, 1]);
    kit.shape(DISC, 'ware', DARK, [x, y, z + 0.005], [0.006, 0.006, 1]);
  };
  const sleeve = (x: number, y: number, z: number, i: number) => {
    const [back, ink] = [pickFrom(rng, CLOTH), pickFrom(rng, [PALE, GILT, 0xb84a3c, 0x5c93a0])];
    const tip: Point = [-0.08, 0, 0];
    kit.slab('ware', back, [x, y + 0.16, z], [0.32, 0.32, 0.01], tip);
    const face = z + 0.007;
    kit.slab('ware', ink, [x, y + 0.29, face - 0.01], [0.27, 0.03, 0.002], tip);
    if (i % 4 === 0) {
      kit.shape(DISC, 'ware', ink, [x + 0.04, y + 0.15, face], [0.085, 0.085, 1], tip);
      kit.shape(DISC, 'ware', darker(back, 0.5), [x + 0.075, y + 0.165, face + 0.002], [0.07, 0.07, 1], tip);
    } else if (i % 4 === 1) {
      kit.shape(DISC, 'ware', 0xd9a27e, [x, y + 0.17, face], [0.036, 0.046, 1], tip);
      kit.shape(DISC, 'ware', DARK, [x, y + 0.206, face - 0.001], [0.05, 0.022, 1], tip);
      kit.shape(DISC, 'ware', DARK, [x, y + 0.06, face], [0.09, 0.062, 1], tip);
      kit.slab('ware', PALE, [x, y + 0.095, face + 0.004], [0.026, 0.05, 0.002], tip);
    } else if (i % 4 === 2) {
      for (let k = 0; k < 5; k++)
        kit.slab(
          'ware',
          [ink, darker(ink, 0.7)][k % 2],
          [x - 0.1 + k * 0.05, y + 0.06 + ((k * 7) % 5) * 0.016 + 0.05, face],
          [0.036, 0.1 + ((k * 7) % 5) * 0.032, 0.002],
          tip
        );
    } else {
      for (const [dx, dy, r] of [
        [-0.05, 0.13, 0.055],
        [0.055, 0.18, 0.04],
        [0.03, 0.09, 0.025],
      ])
        kit.shape(DISC, 'ware', darker(ink, 0.6 + r * 8), [x + dx, y + dy, face], [r, r, 1], tip);
    }
  };
  for (const y of [0.85, 1.3, 1.75]) {
    if (y + 0.34 > height) break;
    shelf(stand, y, 0.08, 0.12, DARK);
    for (const [x, i] of along(stand, 0.46)) {
      if (i % 2) vinyl(x + 0.13, y + 0.16, 0.085, pickFrom(rng, [0xb84a3c, GILT, 0x5c93a0]));
      sleeve(x, y, 0.11, i + Math.round(y * 10));
    }
  }
  for (const [x, i] of along(stand, 0.95, 0.5)) {
    const z = depth * 0.55;
    if (i % 3 === 0) {
      kit.box('ware', WOOD, [x, 0, z], [0.44, 0.3, 0.38]);
      gramophone(kit, [x, 0.3, z]);
      continue;
    }
    for (const side of [-1, 1]) {
      kit.slab('ware', WOOD, [x, 0.13, z + side * 0.17], [0.7, 0.22, 0.016]);
      kit.slab('ware', WOOD, [x + side * 0.345, 0.15, z], [0.016, 0.26, 0.34]);
    }
    kit.box('ware', darker(WOOD, 0.6), [x, 0.02, z], [0.69, 0.02, 0.33]);
    for (let k = 0; k < 15; k++) {
      const [colour, lean] = [pickFrom(rng, CLOTH), 0.08 + rng() * 0.1];
      kit.slab('ware', colour, [x - 0.3 + k * 0.042, 0.19, z], [0.006, 0.3, 0.3], [0, 0, -lean]);
      if (k % 4 === 0) kit.slab('ware', PALE, [x - 0.3 + k * 0.042, 0.36, z + 0.05], [0.004, 0.06, 0.1], [0, 0, -lean]);
    }
    kit.slab('ware', PALE, [x, 0.14, z + 0.179], [0.2, 0.07, 0.003]);
    kit.slab('ware', 0x8d2320, [x, 0.14, z + 0.181], [0.14, 0.02, 0.002]);
  }
}

function dial(kit: StreetKit, [x, y, z]: Point, size: number, hour: number, rim: Shade = BRASS) {
  kit.shape(DISC, 'ware', rim, [x, y, z], [size * 1.14, size * 1.14, 1]);
  kit.shape(HOOP, 'ware', darker(rim, 1.2), [x, y, z + 0.004], [size * 1.07, size * 1.07, size * 0.9]);
  kit.shape(DISC, 'ware', 0xf4eedd, [x, y, z + 0.006], [size, size, 1]);
  for (let k = 0; k < 12; k++) {
    const turn = (k / 12) * Math.PI * 2;
    const [long, wide] = k % 3 ? [0.1, 0.045] : [0.17, 0.075];
    kit.slab(
      'ware',
      DARK,
      [x + Math.sin(turn) * size * 0.84, y + Math.cos(turn) * size * 0.84, z + 0.0075],
      [size * wide, size * long, 0.001],
      [0, 0, -turn]
    );
  }
  for (const [turn, reach, thick] of [
    [hour * 0.52, 0.5, 0.05],
    [hour * 2.9, 0.78, 0.032],
  ])
    kit.rod(
      'ware',
      DARK,
      [x - Math.sin(turn) * size * 0.12, y - Math.cos(turn) * size * 0.12, z + 0.01],
      [x + Math.sin(turn) * size * reach, y + Math.cos(turn) * size * reach, z + 0.01],
      size * thick
    );
  kit.shape(PEA, 'ware', rim, [x, y, z + 0.01], [size * 0.07, size * 0.07, size * 0.05]);
}

function longcase(kit: StreetKit, x: number, tall: number, body: Shade, hour: number) {
  const z = 0.18;
  const [dark, pale] = [darker(body, 0.62), darker(body, 1.35)];
  kit.box('ware', body, [x, 0, z], [0.38, 0.32, 0.27]);
  kit.box('ware', dark, [x, 0, z], [0.41, 0.05, 0.3]);
  kit.box('ware', pale, [x, 0.3, z], [0.4, 0.028, 0.29]);
  kit.sheet('ware', pale, [x - 0.13, 0.09, z + 0.137], [0.26, 0, 0], [0, 0.17, 0]);
  kit.sheet('ware', body, [x - 0.115, 0.105, z + 0.139], [0.23, 0, 0], [0, 0.14, 0]);
  kit.box('ware', body, [x, 0.32, z], [0.27, tall - 0.77, 0.2]);
  const hood = tall - 0.45;
  kit.box('ware', body, [x, hood, z], [0.37, 0.4, 0.26]);
  kit.box('ware', pale, [x, hood - 0.02, z], [0.41, 0.03, 0.29]);
  kit.box('ware', pale, [x, hood + 0.39, z], [0.42, 0.03, 0.3]);
  kit.shape(DOME, 'ware', body, [x, hood + 0.42, z], [0.17, 0.11, 0.11]);
  for (const side of [-1, 0, 1])
    kit.shape(
      URN,
      'ware',
      BRASS,
      [x + side * 0.17, hood + (side ? 0.42 : 0.525), z + (side ? 0.08 : 0)],
      [0.018, 0.045, 0.018]
    );
  for (const side of [-1, 1])
    kit.rod(
      'ware',
      BRASS,
      [x + side * 0.165, hood + 0.02, z + 0.135],
      [x + side * 0.165, hood + 0.38, z + 0.135],
      0.011
    );
  dial(kit, [x, hood + 0.2, z + 0.133], 0.125, hour);
  const [low, high] = [0.42, hood - 0.09];
  kit.sheet('ware', 0x120e0d, [x - 0.085, low, z + 0.102], [0.17, 0, 0], [0, high - low, 0]);
  for (const side of [-1, 1])
    kit.slab('ware', pale, [x + side * 0.092, (low + high) / 2, z + 0.106], [0.014, high - low + 0.03, 0.012]);
  for (const y of [low, high]) kit.slab('ware', pale, [x, y, z + 0.106], [0.198, 0.014, 0.012]);
  const bob: Point = [x + Math.sin(hour) * 0.03, low + 0.17, z + 0.112];
  kit.rod('ware', BRASS, [x, high - 0.03, z + 0.11], bob, 0.004);
  kit.shape(DISC, 'ware', 0xd9b358, [bob[0], bob[1], bob[2] + 0.004], [0.048, 0.048, 1]);
  kit.shape(HOOP, 'ware', BRASS, bob, [0.048, 0.048, 0.05]);
  for (const side of [-1, 1]) {
    const y = low + 0.3 + side * 0.07;
    kit.rod('ware', BRASS, [x + side * 0.045, high - 0.03, z + 0.106], [x + side * 0.045, y + 0.1, z + 0.106], 0.0016);
    kit.shape(CAKE, 'ware', 0xc9a24a, [x + side * 0.045, y, z + 0.108], [0.016, 0.1, 0.012]);
  }
}

export function clocks(stand: Stand): void {
  const { kit, rng, depth, height } = stand;
  for (const [x, i] of along(stand, 1.15, 0.3)) {
    const body = pickFrom(rng, [0x5a3520, 0x7a4c29, 0x3d2a22]);
    longcase(kit, x, Math.min(height - 0.16, 1.85 + (i % 2) * 0.12), body, i * 1.7 + 1);
  }
  for (const [x, i] of along(stand, 0.52)) {
    if (i % 2) {
      const z = depth * 0.78;
      const body = pickFrom(rng, [0x5a3a26, 0x7a4c29, 0x2c2422]);
      kit.box('ware', darker(body, 0.7), [x, 0, z], [0.33, 0.025, 0.15]);
      kit.box('ware', body, [x, 0.025, z], [0.3, 0.09, 0.13]);
      kit.shape(DOME, 'ware', body, [x, 0.115, z], [0.13, 0.16, 0.065]);
      dial(kit, [x, 0.14, z + 0.07], 0.072, i + rng() * 9);
      for (const side of [-1, 1])
        kit.shape(PEA, 'ware', BRASS, [x + side * 0.13, 0.008, z + 0.055], [0.014, 0.012, 0.014]);
    } else {
      const z = depth * 0.72;
      const paint = pickFrom(rng, [0x9d3a30, 0x35606b, 0xc9b98f]);
      kit.shape(DRUM, 'ware', paint, [x, 0.115, z], [0.082, 0.07, 0.082], [Math.PI / 2, 0, 0]);
      dial(kit, [x, 0.115, z + 0.072], 0.076, i + rng() * 9, 0xc9c4b8);
      for (const side of [-1, 1]) {
        kit.shape(DOME, 'ware', BRASS, [x + side * 0.05, 0.195, z + 0.03], [0.036, 0.03, 0.036], [0, 0, -side * 0.45]);
        kit.rod('ware', DARK, [x + side * 0.035, 0.05, z + 0.03], [x + side * 0.07, 0, z + 0.04], 0.007);
      }
      kit.rod('ware', BRASS, [x, 0.19, z + 0.03], [x, 0.235, z + 0.03], 0.003);
      kit.shape(PEA, 'ware', DARK, [x, 0.238, z + 0.03], [0.012, 0.01, 0.012]);
      kit.shape(HOOP, 'ware', BRASS, [x, 0.252, z + 0.03], [0.03, 0.022, 0.05]);
    }
    if (i % 3 === 0) tag(kit, [x + 0.15, 0, depth * 0.88], 0.1);
  }
}

const TOWELS = [0x9a4a42, 0x4b6f86, 0xd6d1c4, 0x7d8c58, 0xd6a24a];

export function washing(stand: Stand): void {
  const { kit, rng, depth } = stand;
  for (const [x, i] of along(stand, 0.68, 0.08)) {
    const middle = depth * 0.36;
    const face = middle + 0.25;
    kit.box('ware', 0xe4e7e6, [x, 0.04, middle], [0.62, 0.82, 0.5]);
    kit.box('ware', 0x4a5256, [x, 0, middle], [0.58, 0.045, 0.47]);
    kit.box('ware', 0xaeb7ba, [x, 0.86, middle], [0.62, 0.13, 0.46]);
    kit.box('ware', 0xf1f3f1, [x, 0.985, middle], [0.63, 0.014, 0.48]);
    kit.box('ware', 0xc3cacb, [x, 0.855, middle], [0.63, 0.01, 0.5]);
    const [y, z] = [0.43, face + 0.006];
    const wash = pickFrom(rng, TOWELS);
    kit.shape(DISC, 'ware', 0x151b1f, [x, y, z], [0.19, 0.19, 1]);
    for (let k = 0; k < 7; k++) {
      const turn = 3.4 + k * 0.42;
      kit.shape(
        PEA,
        'ware',
        k % 3 ? darker(wash, 0.7 + (k % 3) * 0.2) : TOWELS[(i + k) % 5],
        [x + Math.cos(turn) * (0.05 + (k % 2) * 0.055), y + Math.sin(turn) * 0.1 + 0.01, z + 0.004],
        [0.062, 0.045, 0.016],
        [0, 0, k]
      );
    }
    for (let k = 0; k < 5; k++)
      kit.shape(
        DISC,
        'ware',
        0xe9f3f6,
        [x - 0.1 + k * 0.052, y - 0.012 + (k % 2) * 0.02, z + 0.021],
        [0.013 + (k % 3) * 0.005, 0.013 + (k % 3) * 0.005, 1]
      );
    kit.shape(RING, 'ware', 0xc9d0d1, [x, y, z + 0.008], [0.205, 0.205, 0.24]);
    kit.shape(RING, 'ware', 0x6b7478, [x, y, z + 0.004], [0.225, 0.225, 0.1]);
    kit.slab('ware', 0xdfe4e4, [x + 0.222, y, z + 0.022], [0.026, 0.09, 0.02]);
    kit.box('ware', 0xd5dbdb, [x - 0.27, y - 0.06, face], [0.03, 0.12, 0.014]);
    const panel = middle + 0.231;
    kit.slab('ware', 0x2c353a, [x + 0.12, 0.925, panel], [0.28, 0.07, 0.006]);
    kit.slab('ware', 0x8fd0b4, [x + 0.06, 0.93, panel + 0.004], [0.09, 0.034, 0.003]);
    for (const dx of [0.15, 0.19, 0.23])
      kit.shape(DISC, 'ware', dx > 0.2 ? 0xd9594a : 0xe6ebea, [x + dx, 0.925, panel + 0.004], [0.011, 0.011, 1]);
    kit.shape(DRUM, 'ware', 0xe8ecec, [x - 0.17, 0.925, panel - 0.004], [0.04, 0.026, 0.04], [Math.PI / 2, 0, 0]);
    kit.slab('ware', 0x9c2f2a, [x - 0.17, 0.945, panel + 0.024], [0.006, 0.03, 0.004]);
    if (i % 3 === 1) {
      kit.shape(PAIL, 'ware', 0xc9a873, [x, 0.999, middle], [0.21, 0.2, 0.15]);
      for (const at of [0.05, 0.1, 0.15])
        kit.shape(
          HOOP,
          'ware',
          0x9c7a48,
          [x, 0.999 + at, middle],
          [0.163 + at * 0.2, 0.117 + at * 0.14, 0.09],
          [Math.PI / 2, 0, 0]
        );
      for (let k = 0; k < 6; k++)
        kit.shape(
          BALL,
          'ware',
          TOWELS[(k + i) % 5],
          [x - 0.13 + (k % 3) * 0.12, 1.19 + (k > 2 ? 0.035 : 0), middle + (k > 2 ? -0.05 : 0.05)],
          [0.085, 0.045, 0.07],
          [0, k, 0.2]
        );
    } else if (i % 3 === 2) {
      for (let k = 0; k < 4; k++)
        kit.slab(
          'ware',
          TOWELS[(k + i) % 5],
          [x - 0.12, 1.018 + k * 0.036, middle],
          [0.26 - k * 0.008, 0.033, 0.24],
          [0, (k % 2) * 0.05, 0]
        );
      kit.box('ware', 0xd9633a, [x + 0.16, 0.999, middle + 0.04], [0.13, 0.22, 0.06]);
      kit.shape(DISC, 'ware', 0xf6e9b4, [x + 0.16, 1.125, middle + 0.071], [0.045, 0.045, 1]);
      kit.slab('ware', 0x24508c, [x + 0.16, 1.125, middle + 0.073], [0.07, 0.022, 0.002]);
    }
  }
}
