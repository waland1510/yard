import { DRUM } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import type { Painter } from '../street-atlas';
import { DOME, lit, type StreetKit, tinted } from '../street-kit';
import { CONCRETE } from './pieces';

const CENTRE = -60;
const PODIUM = 2.7;
const RADIUS = 18;
const STOREYS = 13;

/** Thirteen storeys of offices, some with somebody still waiting for the bus home. */
export const officePicture: Painter = (ctx, glow, w, h) => {
  const each = h / STOREYS;
  ctx.fillStyle = '#c9cfd2';
  ctx.fillRect(0, 0, w, h);
  glow.fillStyle = '#39404c';
  glow.fillRect(0, 0, w, h);
  for (let row = 0; row < STOREYS; row++)
    for (let column = 0; column < 6; column++) {
      const luck = (row * 11 + column * 7 + ((row * column) % 5) * 3) % 10;
      const spot = [(column / 6) * w + 1, row * each + each * 0.26, w / 6 - 2, each * 0.74] as const;
      ctx.fillStyle = luck < 5 ? '#ffd79a' : '#2f4756';
      ctx.fillRect(...spot);
      glow.fillStyle = luck < 5 ? ['#ffd28a', '#e7b26a', '#c08a4a'][luck % 3] : '#141d28';
      glow.fillRect(...spot);
    }
};

const ring = (angle: number, radius: number) => [Math.sin(angle) * radius, Math.cos(angle) * radius] as const;

function bentTower(kit: StreetKit, picture: UvRect, side: number, height: number) {
  const [from, to] = [1.02, 2.86];
  const steps = kit.fine ? 14 : 8;
  const tiers = Math.round(height / 21);
  const stone = [lit(0xffe6c4, 0.6), lit(0xb7bccb, 0.24)] as const;
  const edge = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const angle = side * (from + (to - from) * t);
    return { inner: ring(angle, RADIUS), outer: ring(angle, RADIUS + 0.7 + 3.4 * Math.sin(Math.PI * t) ** 0.8) };
  });
  const wall = ([ax, az]: readonly [number, number], [bx, bz]: readonly [number, number], shade: number) =>
    kit.sheet(
      'glow',
      stone[0].clone().multiplyScalar(shade),
      [ax, 0, az],
      [bx - ax, 0, bz - az],
      [0, height, 0],
      stone[1].clone().multiplyScalar(shade)
    );
  for (let i = 0; i < steps; i++) {
    const [a, b] = side > 0 ? [edge[i + 1], edge[i]] : [edge[i], edge[i + 1]];
    wall(b.outer, a.outer, i % 2 ? 1 : 0.86);
    for (let tier = 0; tier < tiers; tier++)
      kit.sheet(
        'pane',
        0xffffff,
        [a.inner[0], (tier * height) / tiers, a.inner[1]],
        [b.inner[0] - a.inner[0], 0, b.inner[1] - a.inner[1]],
        [0, height / tiers, 0],
        0xffffff,
        picture
      );
  }
  const [near, far] = [edge[0], edge[steps]];
  if (side > 0) {
    wall(near.inner, near.outer, 1.25);
    wall(far.outer, far.inner, 0.7);
  } else {
    wall(near.outer, near.inner, 1.25);
    wall(far.inner, far.outer, 0.7);
  }
}

/** Two bent towers with a saucer between them, on a platform at the back of the square. */
export function cityHall(kit: StreetKit, picture: UvRect) {
  kit.box('trim', tinted(CONCRETE, 0.8), [0, PODIUM - 0.4, CENTRE - 6], [58, 3.6, 34]);
  kit.box('glow', lit(0xffcf8e, 0.85), [0, PODIUM + 0.9, CENTRE + 11.05], [56, 1.5, 0.1]);
  for (let i = 0; i <= 18; i++)
    kit.box('trim', tinted(CONCRETE, 0.9), [(i / 18 - 0.5) * 56, PODIUM, CENTRE + 11.2], [0.5, 3.2, 0.4]);
  kit.at(0, PODIUM + 3, CENTRE, 0, () => {
    bentTower(kit, picture, -1, 40);
    bentTower(kit, picture, 1, 52);
    kit.at(0, 0, 3, 0, () => {
      kit.shape(DRUM, 'glow', lit(0xffd9a4, 0.55), [0, 0, 0], [3.4, 5, 3.4]);
      kit.shape(DOME, 'glow', lit(0xffe2ba, 0.62), [0, 6.6, 0], [10.6, 3.2, 10.6], [Math.PI, 0, 0]);
      kit.shape(DRUM, 'glow', lit(0xffb95e, 1.5), [0, 6.6, 0], [10.7, 0.9, 10.7]);
      kit.shape(DRUM, 'glow', lit(0xf2efe8, 0.75), [0, 7.5, 0], [11, 0.5, 11]);
      kit.shape(DOME, 'glow', lit(0xdfe2ea, 0.42), [0, 8, 0], [10.9, 3.3, 10.9]);
    });
  });
}
