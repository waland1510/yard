import { type Point, type StreetKit, tinted } from '../street-kit';
import { loft, type Rib } from './hyde-park-loft';

const LIGHT = 0xffffff;
const FOLD = 0xb8b0b4;

const fold = (z: number, w: number, h: number, tone: number, y = 0): Rib => ({ at: [0, y, z], size: [w, h], tone });

const LOOP = [
  fold(0.01, 0.07, 0.07, FOLD),
  fold(0.09, 0.1, 0.12, 0xd8d0d4, 0.01),
  fold(0.22, 0.13, 0.25, LIGHT, 0.045),
  fold(0.37, 0.145, 0.31, LIGHT, 0.07),
  fold(0.49, 0.125, 0.27, 0xefe6ea, 0.07),
  fold(0.55, 0.07, 0.16, 0xd8d0d4, 0.06),
  fold(0.565, 0.015, 0.05, FOLD, 0.06),
];

const tail = (side: 1 | -1): Rib[] =>
  (
    [
      [0.03, 0, 0, 0.05, 0.03, FOLD],
      [0.1, -0.2, 0.05, 0.08, 0.026, LIGHT],
      [0.2, -0.42, 0.02, 0.105, 0.02, 0xe6dde1],
      [0.27, -0.62, 0.07, 0.12, 0.018, LIGHT],
      [0.34, -0.8, 0.05, 0.125, 0.016, 0xefe6ea],
      [0.35, -0.82, 0.05, 0.06, 0.01, FOLD],
    ] as const
  ).map(([x, y, z, w, h, tone]) => ({ at: [side * x, y, z], size: [w, h], tone }));

type Grain = 'far' | 'plain' | 'rich';
const CUTS: Record<Grain, { sides: number; hem: number; steps: number }> = {
  far: { sides: 5, hem: 3, steps: 1 },
  plain: { sides: 8, hem: 5, steps: 1 },
  rich: { sides: 12, hem: 8, steps: 2 },
};

const sewn = (grain: Grain) => {
  const { sides, hem, steps } = CUTS[grain];
  const some = <T>(all: readonly T[]) => (grain === 'far' ? all.filter((_, i) => i !== 1 && i !== 2) : all);
  return {
    loop: loft(some(LOOP), sides, steps),
    tails: ([-1, 1] as const).map((side) => loft(some(tail(side)), hem, steps)),
  };
};

const cut = new Map<Grain, ReturnType<typeof sewn>>();

export function bow(kit: StreetKit, [x, y, z]: Point, size: number, colour: number) {
  const grain: Grain = kit.fine ? (size > 1.2 ? 'rich' : 'plain') : 'far';
  const parts = cut.get(grain) ?? sewn(grain);
  cut.set(grain, parts);
  const whole: Point = [size, size, size];
  for (const side of [-1, 1]) kit.shape(parts.loop, 'trim', colour, [x, y, z], whole, [0, (side * Math.PI) / 2, 0]);
  for (const end of parts.tails) kit.shape(end, 'trim', tinted(colour, 0.92), [x, y, z - size * 0.03], whole);
  const knot = tinted(colour, 0.84);
  if (kit.fine) kit.ball('trim', knot, [x, y + size * 0.02, z + size * 0.03], [size * 0.115, size * 0.14, size * 0.13]);
  else kit.bud('trim', knot, [x, y + size * 0.02, z + size * 0.05], size * 0.15, 0);
}
