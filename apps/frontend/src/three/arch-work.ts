import { type Corner, type Patch, sewn } from './front-shapes';
import { INDOORS } from './set-kit';
import { type Layer, type Point, type Shade, type StreetKit, shade } from './street-kit';
import { WALL_TILE } from './wall-relief';

const WHOLE: Point = [1, 1, 1];

function lay(kit: StreetKit, layer: Layer, colour: Shade, at: Point, patches: readonly Patch[]) {
  const geometry = sewn(patches);
  kit.shape(geometry, layer, colour, at, WHOLE);
  geometry.dispose();
}

export interface Sweep {
  /** Angles run anticlockwise from the right. */
  from?: number;
  to?: number;
  steps?: number;
  soffit?: number;
  rim?: number;
  under?: Shade;
}

const FRONT: Point = [0, 0, 1];

export function ring(
  kit: StreetKit,
  layer: Layer,
  colour: Shade,
  at: Point,
  [inner, outer]: readonly [number, number],
  { from = 0, to = Math.PI, steps = 24, soffit = 0, rim = 0, under }: Sweep = {}
) {
  const middle = (inner + outer) / 2;
  const angles = Array.from({ length: steps + 1 }, (_, i) => from + ((to - from) * i) / steps);
  const on = (r: number, a: number, z = 0): Point => [Math.cos(a) * r, Math.sin(a) * r, z];
  const [face, inside, outside] = [0, 1, 2].map(() => [] as Patch[]);
  for (let i = 0; i < steps; i++) {
    const [a, b] = [angles[i], angles[i + 1]];
    const flat = (r: number, angle: number): Corner => ({
      at: on(r, angle),
      facing: FRONT,
      uv: [r / WALL_TILE, (angle * middle) / WALL_TILE],
    });
    face.push([flat(inner, a), flat(outer, a), flat(outer, b), flat(inner, b)]);
    const turned = (r: number, angle: number, z: number, sign: number): Corner => ({
      at: on(r, angle, z),
      facing: on(sign, angle),
      uv: [z / WALL_TILE, (angle * r) / WALL_TILE],
    });
    if (soffit > 0) {
      inside.push([
        turned(inner, a, 0, -1),
        turned(inner, b, 0, -1),
        turned(inner, b, -soffit, -1),
        turned(inner, a, -soffit, -1),
      ]);
    }
    if (rim > 0) {
      outside.push([
        turned(outer, b, 0, 1),
        turned(outer, a, 0, 1),
        turned(outer, a, -rim, 1),
        turned(outer, b, -rim, 1),
      ]);
    }
  }
  lay(kit, layer, colour, at, [...face, ...outside]);
  if (soffit > 0) lay(kit, layer, under ?? colour, at, inside);
}

/** `y` is the springing of the arch, and `top` is measured up from there. */
export function overArch(kit: StreetKit, colour: Shade, [x, y, z]: Point, r: number, top: number, steps: number) {
  const corner = (px: number, py: number): Corner => ({
    at: [px, py, 0],
    facing: FRONT,
    uv: [(x + px) / WALL_TILE, (y + py) / WALL_TILE],
  });
  const points = Array.from({ length: steps + 1 }, (_, i) => {
    const angle = Math.PI * (1 - i / steps);
    return [Math.cos(angle) * r, Math.sin(angle) * r] as const;
  });
  lay(
    kit,
    'wall',
    colour,
    [x, y, z],
    points
      .slice(1)
      .map((to, i) => [corner(...points[i]), corner(...to), corner(to[0], top), corner(points[i][0], top)] as const)
  );
}

interface Vault {
  /** Middle of the springing at the near end; it runs towards -z. */
  at: Point;
  radius: number;
  length: number;
  bays: number;
  steps: number;
  /** `round` is 0 at the right springing and 1 at the left, `along` 0 at the near end. */
  tone: (round: number, along: number) => Shade;
}

export function vault(kit: StreetKit, { at, radius, length, bays, steps, tone }: Vault) {
  const corner = (i: number, k: number): Corner => {
    const angle = (Math.PI * i) / steps;
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    return {
      at: [c * radius, s * radius, (-length * k) / bays],
      facing: [-c, -s, 0],
      uv: [i / steps, k / bays],
      tone: shade(tone(i / steps, k / bays)),
    };
  };
  const patches = Array.from({ length: steps * bays }, (_, n): Patch => {
    const [i, k] = [n % steps, Math.floor(n / steps)];
    return [corner(i, k), corner(i + 1, k), corner(i + 1, k + 1), corner(i, k + 1)];
  });
  lay(kit, INDOORS, 0xffffff, at, patches);
}

export function lunetteBars(
  [r, below]: readonly [radius: number, below: number],
  uprights: readonly number[],
  rails: readonly number[],
  bar: (a: readonly [number, number], b: readonly [number, number]) => void
) {
  for (const x of uprights) if (Math.abs(x) < r) bar([x, -below], [x, Math.sqrt(r * r - x * x)]);
  for (const y of rails) {
    if (y >= r) continue;
    const reach = y <= 0 ? r : Math.sqrt(r * r - y * y);
    bar([-reach, y], [reach, y]);
  }
}
