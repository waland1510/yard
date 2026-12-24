import { HEART } from '../confections';
import { DRUM } from '../front-shapes';
import { lathed } from '../lathe';
import type { UvRect } from '../mesh-batch';
import type { Painter } from '../street-atlas';
import { lit, type StreetKit, tinted } from '../street-kit';

const GOLD = 0xf6c35c;
const CREAM = 0xfff0ee;
const ROSE = 0xf48fbb;

/** Roof tiles for a cone: as wide as the eaves at the bottom, and the picture narrows with the roof. */
export const tiles: Painter = (ctx, _, w, h) => {
  const [columns, rows] = [22, 15];
  const [each, course] = [w / columns, h / rows];
  ctx.fillStyle = '#b9aab4';
  ctx.fillRect(0, 0, w, h);
  for (let r = rows; r >= 0; r--) {
    for (let c = -1; c <= columns; c++) {
      const tone = 214 + ((((c + columns) % columns) * 37 + r * 53) % 41);
      const [x, y] = [(c + 0.5 + (r % 2) * 0.5) * each, r * course];
      for (const [drop, colour] of [
        [3, 'rgba(96, 40, 78, 0.45)'],
        [0, `rgb(${tone}, ${tone - 4}, ${tone - 2})`],
      ] as const) {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.ellipse(x, y + course * 0.3 + drop, each * 0.48, course * 0.62, 0, 0, Math.PI);
        ctx.rect(x - each * 0.48, y - course * 0.7, each * 0.96, course * 1.02 + drop);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.fillRect(x - each * 0.28, y - course * 0.1, 2, course * 0.6);
    }
  }
};

const HAT = lathed(
  [
    [1.04, -0.02],
    [1.06, 0.012],
    [0.9, 0.06],
    [0.7, 0.2],
    [0.46, 0.44],
    [0.24, 0.7],
    [0.03, 1],
  ],
  28
);
const PLAIN_HAT = lathed(
  [
    [1.05, 0],
    [0.7, 0.2],
    [0.24, 0.7],
    [0.03, 1],
  ],
  12
);
/** The lathe's rings are not evenly spaced, so the tiles are laid by height instead. */
for (const hat of [HAT, PLAIN_HAT]) {
  const { position, uv } = hat.attributes;
  for (let i = 0; i < position.count; i++) uv.setY(i, Math.max(0, position.getY(i)));
}

export interface Turret {
  at: readonly [x: number, y: number, z: number];
  /** At the eaves. */
  radius: number;
  tall: number;
  colour: number;
}

/** A tall pointed roof with a gilded tip. Its flag flies from `flagAt`. */
export function pointedRoof(kit: StreetKit, tiled: UvRect, { at: [x, y, z], radius, tall, colour }: Turret) {
  kit.shape(kit.fine ? HAT : PLAIN_HAT, 'cutout', colour, [x, y, z], [radius, tall, radius], [0, 0, 0], tiled);
  kit.shape(DRUM, 'trim', CREAM, [x, y - radius * 0.1, z], [radius * 0.98, radius * 0.1, radius * 0.98]);
  kit.shape(DRUM, 'trim', GOLD, [x, y - radius * 0.115, z], [radius * 1.01, radius * 0.045, radius * 1.01]);
  kit.rod('trim', GOLD, [x, y + tall * 0.97, z], [x, y + tall + radius * 1.25, z], radius * 0.026 + 0.02);
  const ball = radius * 0.11;
  kit.ball('trim', GOLD, [x, y + tall + ball * 0.6, z], [ball, ball, ball]);
  if (!kit.fine) return;
  for (const turn of [-0.6, 0.6])
    kit.at(x, y + tall * 0.13, z, turn, () => {
      const [out, wide] = [radius * 0.82, radius * 0.3];
      kit.slab('trim', CREAM, [0, wide * 0.5, out - wide], [wide, wide, wide * 2]);
      for (const side of [-1, 1])
        kit.slab(
          'trim',
          tinted(colour, 0.9),
          [side * wide * 0.36, wide * 1.2, out - wide * 0.9],
          [wide, wide * 0.12, wide * 2.3],
          [0, 0, side * -0.8]
        );
      kit.shape(HEART, 'trim', ROSE, [0, wide * 0.16, out + 0.01], [wide * 0.72, wide * 0.72, 0.1]);
    });
}

export const flagAt = ({ at: [x, y, z], radius, tall }: Turret) => [x, y + tall + radius * 0.95, z] as const;

/** The round wall between the battlements and a roof. */
export function lantern(kit: StreetKit, { at: [x, y, z], radius }: Turret, tall: number) {
  const wall = radius * 0.8;
  kit.shape(DRUM, 'trim', CREAM, [x, y - tall, z], [wall, tall, wall]);
  for (let i = -2; i <= 2; i++)
    kit.at(x, y - tall * 0.75, z, i * 0.52, () => {
      kit.slab('trim', ROSE, [0, tall * 0.3, wall], [0.5, tall * 0.66, 0.08]);
      kit.slab('glow', lit(0xffe0b0, 1), [0, tall * 0.3, wall + 0.03], [0.3, tall * 0.5, 0.06]);
    });
}

/** The tallest tower of all, with a heart for a window and a balcony to be rescued from. */
export function heartTower(kit: StreetKit, [x, y, z]: readonly [number, number, number], radius: number, tall: number) {
  kit.shape(DRUM, 'trim', CREAM, [x, y, z], [radius, tall, radius]);
  for (const [share, grow] of [
    [0.36, 0.1],
    [0.94, 0.2],
  ])
    kit.shape(DRUM, 'trim', ROSE, [x, y + tall * share, z], [radius + grow, 0.36, radius + grow]);
  const sill = y + tall * 0.6;
  kit.shape(HEART, 'trim', ROSE, [x, sill - 0.1, z + radius + 0.02], [3.5, 3.7, 1]);
  kit.shape(HEART, 'glow', lit(0xff9cc6, 1.25), [x, sill + 0.32, z + radius + 0.12], [2.8, 2.9, 0.9]);
  kit.shape(DRUM, 'trim', CREAM, [x, sill - 0.9, z + radius * 0.75], [1.9, 0.3, 1.3]);
  for (let i = -5; i <= 5; i++) {
    const angle = (i / 5) * 1.45;
    const at = [x + Math.sin(angle) * 1.82, sill - 0.6, z + radius * 0.75 + Math.cos(angle) * 1.22] as const;
    kit.rod('trim', GOLD, at, [at[0], at[1] + 0.8, at[2]], 0.05);
  }
}
