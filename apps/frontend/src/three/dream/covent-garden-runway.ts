import * as THREE from 'three';
import { heart } from '../confections';
import { DISC, HALF_DRUM } from '../front-shapes';
import type { Painter } from '../street-atlas';
import { lit, type Point, type StreetKit } from '../street-kit';
import type { Stage } from '../world-set';
import { loveHeart } from './camden-market-signs';
import { heartGate } from './covent-garden-flowers';

export const RUNWAY = { back: -13.75, front: -8.35, half: 1.2, round: 1.75, top: 0.52 } as const;
const GROUND = 0.066;
const HOT = 0xff3f94;
const GOLD = 0xf0c56a;
const HALF_MOON = new THREE.CircleGeometry(1, 28, Math.PI, Math.PI);

const roundel: Painter = (ctx, glow, w, h) => {
  const middle = w / 2;
  for (const [colour, r] of [
    ['#ff5fa8', 0.5],
    ['#fff4f9', 0.46],
    ['#ffb3d3', 0.36],
    ['#fff4f9', 0.33],
  ] as const) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(middle, middle, w * r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ff3f94';
  loveHeart(ctx, middle, middle + h * 0.03, w * 0.42);
  glow.fillStyle = 'rgba(120, 80, 100, 0.35)';
  glow.fillRect(0, 0, w, h);
};

function chair(kit: StreetKit, x: number, z: number, side: number) {
  kit.at(x, GROUND, z, -side * (Math.PI / 2), () => {
    kit.box('trim', 0xff8fc0, [0, 0.42, 0], [0.42, 0.07, 0.42]);
    for (const dx of [-0.18, 0.18])
      for (const dz of [-0.18, 0.18]) kit.rod('trim', GOLD, [dx, 0, dz], [dx, dz < 0 ? 0.98 : 0.42, dz], 0.017);
    kit.rod('trim', GOLD, [-0.18, 0.98, -0.18], [0.18, 0.98, -0.18], 0.017);
    if (kit.fine) heart(kit, [0, 0.55, -0.19], 0.36, 0xff8fc0);
  });
}

/** Where the front row sits, on either side. */
export const SEATS: readonly (readonly [x: number, z: number])[] = [-12.35, -11.6, -10.85].flatMap((z) => [
  [-2.05, z] as const,
  [2.05, z] as const,
]);

/** Out of the market hall, through a gate of roses, to a round end in the middle of the square. */
export function runway({ kit, atlas, fine }: Stage) {
  const { back, front, half, round, top } = RUNWAY;
  const deep = front - back;
  const rear = back - 0.35;
  const middle = (rear + front) / 2;
  const flat: Point = [-Math.PI / 2, 0, 0];
  kit.box('solid', 0xff9fcb, [0, GROUND, middle], [half * 2, top - GROUND - 0.04, front - rear], 0xffc4dc);
  kit.box('trim', 0xfff4f9, [0, top - 0.04, middle], [half * 2 + 0.1, 0.04, front - rear]);
  kit.shape(HALF_DRUM, 'solid', 0xff9fcb, [0, GROUND, front], [round, top - GROUND - 0.04, round]);
  kit.shape(HALF_DRUM, 'trim', 0xfff4f9, [0, top - 0.045, front], [round + 0.05, 0.045, round + 0.05]);
  kit.shape(HALF_MOON, 'trim', 0xfff4f9, [0, top + 0.001, front], [round + 0.05, round + 0.05, 1], flat);
  kit.shape(
    DISC,
    'pane',
    0xffffff,
    [0, top + 0.006, front - 0.05],
    [1.18, 1.18, 1],
    flat,
    atlas.cell('roundel', 256, 256, roundel)
  );
  for (const side of [-1, 1]) {
    kit.floor(
      'trim',
      0xffa9cf,
      side * (half - 0.14) - 0.05,
      back,
      side * (half - 0.14) + 0.05,
      front - 1.1,
      top + 0.004
    );
    const hearts = fine ? 6 : 3;
    for (let i = 0; i < hearts; i++) {
      const z = back + 0.6 + (i / (hearts - 1)) * (deep - 1.5);
      kit.at(side * (half + 0.012), GROUND + 0.05, z, side * (Math.PI / 2), () => heart(kit, [0, 0, 0], 0.32, HOT));
    }
  }
  const bulbs = fine ? 21 : 9;
  for (let i = 0; i <= bulbs; i++) {
    const angle = (i / bulbs) * Math.PI;
    const at: Point = [Math.cos(angle) * (round + 0.05), top - 0.1, front + Math.sin(angle) * (round + 0.05)];
    kit.bud('glow', lit(i % 2 ? 0xffd0e6 : 0xffe9b0, 1.8), at, 0.055, 0);
    if (i % 3 === 1)
      kit.at(Math.cos(angle) * round, GROUND + 0.05, front + Math.sin(angle) * round, Math.PI / 2 - angle, () =>
        heart(kit, [0, 0, 0.03], 0.32, HOT)
      );
  }
  const row = fine ? 14 : 6;
  for (const side of [-1, 1])
    for (let i = 0; i < row; i++)
      kit.bud(
        'glow',
        lit(i % 2 ? 0xffd0e6 : 0xffe9b0, 1.8),
        [side * (half + 0.06), top - 0.1, back + 0.2 + (i / row) * deep],
        0.05,
        0
      );

  kit.floor('trim', 0xff6fae, -1.1, -29.8, 1.1, rear, 0.098);
  for (const side of [-1, 1]) kit.floor('trim', GOLD, side * 1.05 - 0.06, -29.8, side * 1.05 + 0.06, rear, 0.101);
  if (fine) for (const [x, z] of SEATS) chair(kit, x, z, Math.sign(x));
  heartGate(kit, top, back + 0.35);
}
