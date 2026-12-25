import { CONE, DRUM, TRIANGLE } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import { DOME, lit, type Point, type StreetKit, tinted } from '../street-kit';
import { DARK, raccoon } from './pieces';

const [RED, YELLOW, BLUE, WHITE, BUTTER] = [0xd9302c, 0xffc62e, 0x2f7fc8, 0xfdf8ec, 0xffdc5e];
const PALE = tinted(0xfff2d8, 1.3);
const PLUSH = [0xff6fae, 0x4fb4e8, 0xffc62e, 0x8a5ad0, 0x52c08a, 0xff7a3c];
const SIDES = [-1, 1] as const;
const SIGN = 6.3;

export interface Stall {
  at: Point;
  wide: number;
  cloth: readonly [number, number];
  yaw?: number;
}

/** `inside` draws in the frame of the booth, whose counter is at 1.1 m. */
export function stall(kit: StreetKit, { at, wide, cloth, yaw = 0 }: Stall, inside?: () => void) {
  const [x, y, z] = at;
  const [half, deep, eaves] = [wide / 2, 2.6, 4.3];
  kit.at(x, y, z, yaw, () => {
    kit.box('solid', tinted(cloth[0], 0.7), [0, 0, -deep], [wide, eaves, 0.1]);
    kit.sheet(
      'glow',
      lit(0xffd08a, 0.62),
      [-half + 0.1, 1.1, -deep + 0.07],
      [wide - 0.2, 0, 0],
      [0, 3.1, 0],
      lit(0xffe2b0, 0.95)
    );
    for (const side of SIDES) {
      kit.box('solid', WHITE, [side * half, 0, 0], [0.14, eaves, 0.14]);
      kit.box('solid', tinted(cloth[0], 0.8), [side * half, 0, -deep / 2], [0.08, eaves, deep]);
    }
    const stripes = Math.round(wide / 0.5);
    const w = wide / stripes;
    for (let i = 0; i < stripes; i++) {
      const tone = cloth[i % 2];
      const left = -half + i * w;
      kit.box('solid', tone, [left + w / 2, 0, 0.1], [w, 1.1, 0.08]);
      kit.sheet('solid', tone, [left, eaves - 0.35, 0.95], [w, 0, 0], [0, 1.15, -2.2], tinted(tone, 1.15));
      kit.sheet('solid', tinted(tone, 0.85), [left, eaves - 0.75, 0.96], [w, 0, 0], [0, 0.4, 0]);
    }
    kit.box('solid', WHITE, [0, 1.1, 0], [wide + 0.1, 0.1, 0.6]);
    const bulbs = kit.fine ? stripes * 2 : stripes;
    for (let i = 0; i <= bulbs; i++)
      kit.bud('glow', lit(0xffd08a, 2.6), [-half + (i / bulbs) * wide, eaves - 0.82, 0.98], 0.075, 0);
    inside?.();
  });
}

export function giantButter(kit: StreetKit, [x, y, z]: Point) {
  kit.at(x, y, z, 0.3, () => {
    kit.rod('solid', 0xc09358, [0, 0, 0], [0, 1.4, 0], 0.17);
    kit.box('solid', 0xc9781e, [0, 0.95, 0], [1.9, 1.5, 1.3], 0xe09a38);
    kit.box('solid', BUTTER, [0, 2.45, 0], [1.6, 0.85, 1.05], tinted(BUTTER, 1.25));
    for (let i = 0; i < 9; i++) {
      const bx = -0.85 + (i % 5) * 0.42;
      kit.ball('solid', i % 2 ? 0xd98c2c : 0xb9681a, [bx, i < 5 ? 1.05 : 1.75, 0.6], [0.28, 0.3, 0.2]);
    }
    for (const [i, drip] of [-0.7, -0.25, 0.2, 0.62].entries())
      kit.ball('solid', tinted(BUTTER, 1.2), [drip, 2.36 - (i % 2) * 0.22, 0.64], [0.17, 0.42 + (i % 2) * 0.2, 0.1]);
    kit.ball('solid', WHITE, [0.62, 3.28, 0.1], [0.34, 0.2, 0.42]);
  });
}

export function fryer(kit: StreetKit, wide: number) {
  for (let i = 0; i < 6; i++) {
    const x = ((i + 0.5) / 6 - 0.5) * (wide - 0.8);
    if (i === 3) continue;
    kit.rod('solid', 0xc09358, [x, 1.2, 0], [x, 1.5, 0], 0.03);
    kit.ball('solid', i % 2 ? 0xd98c2c : 0xb9681a, [x, 1.68, 0], [0.2, 0.26, 0.17]);
    kit.ball('solid', BUTTER, [x, 1.88, 0.05], [0.13, 0.13, 0.13]);
  }
  raccoon(kit, [0.36, 1.2, -0.5], { size: 1.45, yaw: 0.25 });
  kit.box('solid', WHITE, [0.36, 2.26, -0.45], [0.4, 0.2, 0.34]);
  kit.ball('solid', WHITE, [0.36, 2.55, -0.45], [0.32, 0.2, 0.28]);
}

export function prizes(kit: StreetKit, wide: number) {
  const count = 6;
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.5) / count - 0.5) * (wide - 0.4);
    raccoon(kit, [x, 2.05, -1.9], { size: 1.05, pose: kit.fine ? 'sitting' : 'peeking', fur: PLUSH[i] });
  }
  kit.box('solid', WHITE, [0, 1.96, -2], [wide - 0.2, 0.08, 0.9]);
  raccoon(kit, [0.45, 1.2, -0.02], { size: 1.3, yaw: 0.2 });
}

export function tent(
  kit: StreetKit,
  [x, y, z]: Point,
  radius: number,
  height: number,
  cloth: readonly [number, number]
) {
  const sides = 12;
  kit.at(x, y, z, 0, () => {
    kit.shape(DRUM, 'solid', tinted(cloth[1], 0.92), [0, 0, 0], [radius, height * 0.42, radius]);
    for (let i = 0; i < sides; i++) {
      const [a, b] = [(i / sides) * Math.PI * 2, ((i + 1) / sides) * Math.PI * 2];
      const [r, foot] = [radius * 1.12, height * 0.4];
      const [p, q]: [Point, Point] = [
        [Math.sin(a) * r, foot, Math.cos(a) * r],
        [Math.sin(b) * r, foot, Math.cos(b) * r],
      ];
      const [dx, dz] = [q[0] - p[0], q[2] - p[2]];
      const turn = (a + b) / 2;
      const flat = Math.cos(Math.PI / sides) * r;
      kit.at(0, 0, 0, turn, () =>
        kit.shape(
          TRIANGLE,
          'solid',
          cloth[i % 2],
          [0, foot, flat],
          [Math.hypot(dx, dz), Math.hypot(height * 0.6, flat), 1],
          [-Math.atan2(flat, height * 0.6), 0, 0]
        )
      );
    }
    kit.rod('solid', DARK, [0, height, 0], [0, height + 1.3, 0], 0.05);
    kit.shape(TRIANGLE, 'solid', cloth[0], [0, height + 1.05, 0], [0.5, 1, 1], [0, 0, -Math.PI / 2]);
    kit.ball('glow', lit(0xffd08a, 2.2), [0, height + 1.35, 0], [0.12, 0.12, 0.12]);
  });
}

export function helterSkelter(kit: StreetKit, [x, y, z]: Point, height: number) {
  const bands = 9;
  const radius = (share: number) => 2.5 - share * 1.15;
  kit.at(x, y, z, 0, () => {
    for (let i = 0; i < bands; i++) {
      const r = radius((i + 0.5) / bands);
      kit.shape(DRUM, 'solid', i % 2 ? WHITE : RED, [0, (i / bands) * height, 0], [r, height / bands, r]);
    }
    const steps = 54;
    const at = (i: number): Point => {
      const share = 1 - i / steps;
      const turn = share * Math.PI * 6.4;
      const r = radius(share) + 0.45;
      return [Math.sin(turn) * r, 0.6 + share * (height - 1.4), Math.cos(turn) * r];
    };
    for (let i = 0; i < steps; i++) {
      kit.rod('solid', YELLOW, at(i), at(i + 1), 0.24);
      if (i % 3 === 0) {
        const [bx, by, bz] = at(i);
        kit.bud('glow', lit(0xffd08a, 2.4), [bx * 1.1, by + 0.32, bz * 1.1], 0.12, 0);
      }
    }
    kit.shape(DRUM, 'solid', BLUE, [0, height, 0], [1.75, 0.2, 1.75]);
    for (let i = 0; i < 6; i++) {
      const turn = (i / 6) * Math.PI * 2;
      kit.rod(
        'solid',
        WHITE,
        [Math.sin(turn) * 1.4, height, Math.cos(turn) * 1.4],
        [Math.sin(turn) * 1.4, height + 1.7, Math.cos(turn) * 1.4],
        0.08
      );
    }
    kit.shape(CONE, 'solid', RED, [0, height + 1.7, 0], [2.1, 2.2, 2.1]);
    kit.ball('pulse', lit(0xffd08a, 2.4), [0, height + 4, 0], [0.2, 0.2, 0.2]);
  });
}

export function princesGates(kit: StreetKit, [x, y, z]: Point) {
  const stone = tinted(0xe9d9bd, 1.25);
  kit.at(x, y, z, 0.2, () => {
    for (const side of SIDES) {
      kit.box('solid', stone, [side * 3.5, 0, 0], [2.6, 8.4, 3]);
      kit.box('solid', stone, [side * 9.6, 5.2, 0], [10, 1.1, 2]);
      for (let i = 0; i < 6; i++) kit.post('solid', stone, [side * (5.6 + i * 1.72), 0.4, 0.2], 0.4, 4.8);
      kit.box('solid', 0xc4b497, [side * 9.6, 0, 0], [10, 0.4, 2.2]);
      kit.box('solid', stone, [side * 15.2, 0, 0], [1.6, 6.8, 2.4]);
      for (let i = 0; i < 3; i++) {
        kit.rod('solid', DARK, [side * (7 + i * 2.6), 6.3, 0], [side * (7 + i * 2.6), 9.2, 0], 0.05);
        kit.slab('solid', [RED, WHITE, BLUE][i], [side * (7 + i * 2.6) + 0.55, 8.8, 0], [1.05, 0.7, 0.04]);
      }
    }
    kit.box('solid', stone, [0, 6.6, 0], [9.8, 2.6, 3.2]);
    kit.box('solid', PALE, [0, 9.2, 0], [10.4, 0.4, 3.7]);
    kit.box('solid', stone, [0, 9.6, 0], [4.4, 1.3, 2.4]);
    kit.shape(CONE, 'solid', PALE, [0, 10.9, 0], [0.8, 3.2, 0.7]);
    kit.ball('solid', PALE, [0, 14, 0], [0.32, 0.4, 0.32]);
    const wing = [
      [0.15, 12.1],
      [1.1, 12],
      [2.5, 13.2],
      [3.1, 15.1],
      [1.6, 14.3],
      [0.2, 13.3],
    ] as const;
    kit.outline('solid', PALE, wing);
    kit.outline(
      'solid',
      PALE,
      [...wing].reverse().map(([wx, wy]) => [-wx, wy] as const)
    );
    kit.rod('solid', PALE, [0, 13.2, 0], [0.7, 15, 0.3], 0.13);
    kit.ball('glow', lit(0xffd08a, 2.2), [0.75, 15.3, 0.3], [0.26, 0.26, 0.26]);
  });
}

export function gateSign(kit: StreetKit, picture: UvRect, [x, y, z]: Point, [w, h]: readonly [number, number]) {
  kit.at(x, y, z, 0, () => {
    for (const side of SIDES) {
      const post = side * (w / 2 + 0.3);
      for (let i = 0; i < 11; i++) kit.post('solid', i % 2 ? WHITE : RED, [post, i * 0.72, 0], 0.24, 0.72);
      kit.shape(DOME, 'solid', YELLOW, [post, 7.92, 0], [0.4, 0.4, 0.4]);
    }
    kit.slab('solid', RED, [0, SIGN + h / 2, -0.1], [w + 0.5, h + 0.5, 0.2]);
    kit.pane(picture, 0, SIGN, 0.02, w, h);
    const across = kit.fine ? 26 : 13;
    for (let i = 0; i <= across; i++)
      for (const edge of [SIGN - 0.13, SIGN + 0.13 + h])
        kit.bud('pulse', lit(0xffd08a, 2.8), [((i / across) * 2 - 1) * (w / 2 + 0.12), edge, 0.06], 0.1, 0);
  });
}
