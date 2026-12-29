import * as THREE from 'three';
import type { Grain } from '../figure-sculpt';
import { neighbour } from '../neighbour';
import { METAL, type Span } from '../saloon-kit';
import type { StillLook, StillPose } from '../still-figure';
import type { Ground, Spot, TubeKit } from '../tube-light';
import { chamfered } from '../vehicle-coach';
import { FOLDS } from './room-prints';

export const SUGAR = {
  hot: 0xff4fa3,
  rose: 0xf784b8,
  blush: 0xfcc4db,
  petal: 0xffe3ee,
  pearl: 0xfff6fa,
  aqua: 0x7fdacf,
  lemon: 0xffe08a,
  lilac: 0xc6b2f2,
  gold: 0xe8bd73,
  plum: 0x7a1f52,
  silver: 0xd9dde6,
} as const;

export interface Look {
  ground?: Ground;
  gloss?: number;
}

export const PLASTIC: Look = { gloss: 0.42 };
export const CLOTH: Look = { ground: 'cloth', gloss: 0.06 };
export const SILVER = METAL;

export const slab = (kit: TubeKit, size: Spot, colour: number, at: Spot, look = PLASTIC, edge = 0.014, turn?: Spot) =>
  kit.shape(chamfered(...size, edge), colour, at, look, turn);

export type Place = (along: number, up: number) => Spot;
type Pair = readonly [along: number, up: number];

function shell(positions: number[], colours: number[], index: number[], uv?: number[]) {
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  made.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  if (uv) made.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  made.setIndex(index);
  made.computeVertexNormals();
  return made;
}

interface Lining {
  along: readonly number[];
  up: readonly number[];
  at: Place;
  hole?: (along: number, up: number) => boolean;
  colour: number;
  tone?: (along: number, up: number) => number;
  look?: Look;
}

export function lining(kit: TubeKit, { along, up, at, hole, colour, tone = () => 1, look = PLASTIC }: Lining) {
  const [positions, colours, index]: number[][] = [[], [], []];
  const hue = new THREE.Color(colour);
  for (const b of up)
    for (const a of along) {
      const shade = tone(a, b);
      positions.push(...at(a, b));
      colours.push(hue.r * shade, hue.g * shade, hue.b * shade);
    }
  const wide = along.length;
  for (let j = 0; j + 1 < up.length; j++)
    for (let i = 0; i + 1 < wide; i++) {
      if (hole?.((along[i] + along[i + 1]) / 2, (up[j] + up[j + 1]) / 2)) continue;
      const p = j * wide + i;
      index.push(p, p + 1, p + wide, p + 1, p + wide + 1, p + wide);
    }
  kit.painted(shell(positions, colours, index), look);
}

export interface Tile {
  corners: readonly [Spot, Spot, Spot, Spot];
  colour: number;
  tones?: readonly [number, number, number, number];
}

export function tiles(kit: TubeKit, pieces: readonly Tile[], look: Look = PLASTIC) {
  const [positions, colours, index]: number[][] = [[], [], []];
  const hue = new THREE.Color();
  for (const [i, { corners, colour, tones = [1, 1, 1, 1] }] of pieces.entries()) {
    hue.set(colour);
    corners.forEach((corner, k) => {
      positions.push(...corner);
      colours.push(hue.r * tones[k], hue.g * tones[k], hue.b * tones[k]);
    });
    const p = i * 4;
    index.push(p, p + 1, p + 2, p, p + 2, p + 3);
  }
  kit.painted(shell(positions, colours, index), look);
}

function footShade(stands: readonly THREE.Box3[], reach = 0.36, dark = 0.5) {
  return (x: number, z: number) => {
    let near = 1;
    for (const { min, max } of stands) {
      const [dx, dz] = [Math.max(min.x - x, 0, x - max.x), Math.max(min.z - z, 0, z - max.z)];
      near = Math.min(near, Math.hypot(dx, dz) / reach);
    }
    return dark + (1 - dark) * near * (2 - near);
  };
}

export function chequers(
  kit: TubeKit,
  [x0, x1]: Span,
  [z0, z1]: Span,
  y: number,
  size: number,
  [one, two]: readonly [number, number],
  stands: readonly THREE.Box3[]
) {
  const shade = footShade(stands);
  const hidden = (a0: number, a1: number, b0: number, b1: number) =>
    stands.some(({ min, max }) => min.x <= a0 && max.x >= a1 && min.z <= b0 && max.z >= b1);
  const [columns, rows] = [Math.round((x1 - x0) / size), Math.round((z1 - z0) / size)];
  const [wide, deep] = [(x1 - x0) / columns, (z1 - z0) / rows];
  const pieces: Tile[] = [];
  for (let i = 0; i < columns; i++)
    for (let k = 0; k < rows; k++) {
      const [a, b] = [x0 + i * wide, z0 + k * deep];
      if (hidden(a, a + wide, b, b + deep)) continue;
      const spots = [
        [a, b],
        [a + wide, b],
        [a + wide, b + deep],
        [a, b + deep],
      ] as const;
      const [p, q, r, s] = spots.map(([x, z]): Spot => [x, y, z]);
      const [t, u, v, w] = spots.map(([x, z]) => shade(x, z));
      pieces.push({ corners: [p, q, r, s], colour: (i + k) % 2 ? one : two, tones: [t, u, v, w] });
    }
  tiles(kit, pieces, { gloss: 0.55 });
}

export function boards(
  kit: TubeKit,
  at: Place,
  [from, to]: Span,
  [low, high]: Span,
  colour: number,
  wide = 0.12,
  foot = 0.72
) {
  const count = Math.max(1, Math.round((to - from) / wide));
  const each = (to - from) / count;
  const pieces: Tile[] = [];
  for (let i = 0; i < count; i++) {
    const [a, b] = [from + i * each, from + (i + 1) * each];
    const luck = 0.97 + 0.05 * Math.abs(Math.sin(i * 12.7));
    const board = (left: number, right: number, tone: number) =>
      pieces.push({
        corners: [at(left, low), at(right, low), at(right, high), at(left, high)],
        colour,
        tones: [tone * foot, tone * foot, tone, tone],
      });
    board(a, b - 0.008, luck);
    board(b - 0.008, b, 0.6);
  }
  tiles(kit, pieces);
}

function softened([a0, a1]: Span, [b0, b1]: Span, radius: number, curve = 3, pieces = 1): Pair[] {
  const corners = [
    [a1 - radius, b0 + radius, -Math.PI / 2],
    [a1 - radius, b1 - radius, 0],
    [a0 + radius, b1 - radius, Math.PI / 2],
    [a0 + radius, b0 + radius, Math.PI],
  ];
  const line = corners.flatMap(([a, b, turn]) =>
    Array.from({ length: curve + 1 }, (_, i): Pair => {
      const angle = turn + ((i / curve) * Math.PI) / 2;
      return [a + Math.cos(angle) * radius, b + Math.sin(angle) * radius];
    })
  );
  return line.flatMap(([a, b], i) => {
    const [c, d] = line[(i + 1) % line.length];
    const parts = (i + 1) % (curve + 1) === 0 ? pieces : 1;
    return Array.from({ length: parts }, (_, k): Pair => [a + ((c - a) * k) / parts, b + ((d - b) * k) / parts]);
  });
}

interface Casing {
  colour: number;
  rim: number;
  thick?: number;
  radius?: number;
  pieces?: number;
  sides?: number;
}

export function casing(
  kit: TubeKit,
  along: Span,
  up: Span,
  at: Place,
  out: Place,
  { colour, rim, thick = 0.022, radius = 0.12, pieces = 1, sides = 5 }: Casing
) {
  const curve = 3;
  const loop = softened(along, up, radius, curve, pieces);
  const flat: Tile[] = loop.map(([a, b], i) => {
    const [c, d] = loop[(i + 1) % loop.length];
    return { corners: [at(a, b), at(c, d), out(c, d), out(a, b)], colour, tones: [0.94, 0.94, 1.06, 1.06] };
  });
  const quarter = curve + pieces;
  const squares: Pair[] = [
    [along[1], up[0]],
    [along[1], up[1]],
    [along[0], up[1]],
    [along[0], up[0]],
  ];
  for (const [k, corner] of squares.entries())
    for (let i = 0; i < curve; i++) {
      const [p, q] = [loop[k * quarter + i], loop[k * quarter + i + 1]];
      flat.push({ corners: [at(...corner), at(...p), at(...q), at(...q)], colour });
    }
  tiles(kit, flat);
  const ring = loop.map(([a, b]) => new THREE.Vector3(...at(a, b)));
  kit.shape(tubeThrough(ring, thick, sides), rim, [0, 0, 0], PLASTIC);
}

/** The points must form a loop and lie close to one plane. */
function tubeThrough(points: readonly THREE.Vector3[], radius: number, sides: number) {
  const [positions, normals, index]: number[][] = [[], [], []];
  const n = points.length;
  const middle = points.reduce((sum, point) => sum.add(point), new THREE.Vector3()).divideScalar(n);
  const across = new THREE.Vector3();
  for (let i = 0; i < n; i++)
    across.add(
      points[i]
        .clone()
        .sub(middle)
        .cross(points[(i + 1) % n].clone().sub(middle))
    );
  across.normalize();
  points.forEach((point, i) => {
    const way = points[(i + 1) % n].clone().sub(points[(i + n - 1) % n]);
    const out = way.cross(across).normalize();
    for (let k = 0; k < sides; k++) {
      const turn = (k / sides) * Math.PI * 2;
      const away = out.clone().multiplyScalar(Math.cos(turn)).addScaledVector(across, Math.sin(turn));
      normals.push(...away);
      positions.push(...point.clone().addScaledVector(away, radius));
      const [a, b] = [i * sides + k, i * sides + ((k + 1) % sides)];
      const [c, d] = [((i + 1) % n) * sides + k, ((i + 1) % n) * sides + ((k + 1) % sides)];
      index.push(a, c, b, b, c, d);
    }
  });
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  made.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  made.setIndex(index);
  return made;
}

export interface Drape {
  from: number;
  to: number;
  hem: number;
  top: number;
  tie?: number;
  folds?: number;
  deep?: number;
}

export function drape(
  { from, to, hem, top, tie, folds = FOLDS, deep = 0.028 }: Drape,
  columns = 12,
  rows = 6,
  sides: readonly number[] = [0, 1]
) {
  const span = (v: number) => {
    if (tie === undefined) return 0.95 + 0.05 * v;
    return v > tie ? 0.32 + 0.68 * ((v - tie) / (1 - tie)) ** 1.5 : 0.32 + 0.2 * ((tie - v) / tie) ** 0.8;
  };
  const [positions, colours, uv, index]: number[][] = [[], [], [], []];
  for (const [layer, side] of sides.entries())
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= columns; i++) {
        const [u, v] = [i / columns, j / rows];
        const wave = Math.sin(u * folds * Math.PI * 2 + v * 0.9);
        const tied = tie === undefined ? 0 : Math.exp(-(((v - tie) / 0.1) ** 2));
        positions.push(
          from + (to - from) * u * span(v),
          hem + (top - hem) * v,
          deep * wave * (1 - 0.5 * tied) + 0.02 * tied
        );
        const shade = 0.86 + 0.14 * wave;
        colours.push(shade, shade, shade);
        uv.push(u, v);
        if (i === columns || j === rows) continue;
        const p = layer * (rows + 1) * (columns + 1) + j * (columns + 1) + i;
        const quad = [p, p + 1, p + columns + 1, p + 1, p + columns + 2, p + columns + 1];
        index.push(...((side === 1) !== to < from ? quad.reverse() : quad));
      }
  return shell(positions, colours, index, uv);
}

export function plump(wide: number, tall: number, deep: number, steps = 6, back = true) {
  const [positions, colours, index]: number[][] = [[], [], []];
  for (const side of back ? [1, -1] : [1])
    for (let j = 0; j <= steps; j++)
      for (let i = 0; i <= steps; i++) {
        const [u, v] = [(i / steps) * 2 - 1, (j / steps) * 2 - 1].map((t) => Math.sin((t * Math.PI) / 2));
        const swell = Math.sqrt(Math.max(0, (1 - u ** 4) * (1 - v ** 4)));
        positions.push(
          (u * wide * (1 - 0.07 * (1 - v * v) * Math.abs(u))) / 2,
          (v * tall * (1 - 0.07 * (1 - u * u) * Math.abs(v))) / 2,
          (side * deep * swell) / 2
        );
        const shade = 0.8 + 0.2 * swell;
        colours.push(shade, shade, shade);
        if (i === steps || j === steps) continue;
        const p = (side > 0 ? 0 : (steps + 1) ** 2) + j * (steps + 1) + i;
        const quad = [p, p + 1, p + steps + 1, p + 1, p + steps + 2, p + steps + 1];
        index.push(...(side > 0 ? quad : quad.reverse()));
      }
  return shell(positions, colours, index);
}

const WELT = 0.66;

export function tufted(wide: number, tall: number, deep: number, [columns, rows]: Pair, steps = 4) {
  const [positions, colours, index]: number[][] = [[], [], []];
  const [across, up] = [Math.round(columns * steps), Math.round(rows * steps)];
  for (let j = 0; j <= up; j++)
    for (let i = 0; i <= across; i++) {
      const [u, v] = [i / steps, j / steps];
      const swell = Math.abs(Math.sin(Math.PI * (u + v)) * Math.sin(Math.PI * (u - v))) ** 0.45;
      const rim = Math.min(i, across - i, j, up - j);
      const plump = rim > 1 ? 0.25 + 0.75 * swell : rim * WELT;
      positions.push((i / across - 0.5) * wide, (j / up - 0.5) * tall, deep * plump);
      const shade = 0.6 + 0.4 * swell;
      colours.push(shade, shade, shade);
      if (i === across || j === up) continue;
      const p = j * (across + 1) + i;
      index.push(p, p + 1, p + across + 1, p + 1, p + across + 2, p + across + 1);
    }
  return shell(positions, colours, index);
}

export function rolls(wide: number, tall: number, deep: number, count: number, steps = 4) {
  const [positions, colours, index]: number[][] = [[], [], []];
  const [across, rows] = [count * steps, [0, 0.12, 0.88, 1]];
  for (const [j, v] of rows.entries())
    for (let i = 0; i <= across; i++) {
      const swell = Math.abs(Math.sin((Math.PI * i) / steps)) ** 0.6;
      const end = v > 0 && v < 1 ? 1 : 0;
      positions.push((i / across - 0.5) * wide, (v - 0.5) * tall, deep * (0.3 + 0.7 * swell) * end);
      const shade = 0.62 + 0.38 * swell * (0.7 + 0.3 * end);
      colours.push(shade, shade, shade);
      if (i === across || j === rows.length - 1) continue;
      const p = j * (across + 1) + i;
      index.push(p, p + 1, p + across + 1, p + 1, p + across + 2, p + across + 1);
    }
  return shell(positions, colours, index);
}

const HEART = new THREE.Shape()
  .moveTo(0, -0.5)
  .bezierCurveTo(-0.25, -0.22, -0.55, -0.02, -0.55, 0.24)
  .bezierCurveTo(-0.55, 0.52, -0.14, 0.56, 0, 0.28)
  .bezierCurveTo(0.14, 0.56, 0.55, 0.52, 0.55, 0.24)
  .bezierCurveTo(0.55, -0.02, 0.25, -0.22, 0, -0.5);

export function puffyHeart(size: number, deep: number, points = 20, rings = 3, back = true) {
  const line = HEART.getSpacedPoints(points).slice(0, points);
  const [positions, colours, index]: number[][] = [[], [], []];
  for (const side of back ? [1, -1] : [1]) {
    const first = positions.length / 3;
    positions.push(0, 0, (side * deep) / 2);
    colours.push(1, 1, 1);
    for (let ring = 1; ring <= rings; ring++)
      for (const { x, y } of line) {
        const share = ring / rings;
        const out = Math.sin((share * Math.PI) / 2);
        positions.push(x * out * size, y * out * size, (side * deep * Math.cos((share * Math.PI) / 2)) / 2);
        const shade = 1 - 0.22 * share ** 3;
        colours.push(shade, shade, shade);
      }
    for (let i = 0; i < points; i++) {
      const next = (i + 1) % points;
      const faces = [first, first + 1 + next, first + 1 + i];
      for (let ring = 1; ring < rings; ring++) {
        const [inner, outer] = [first + 1 + (ring - 1) * points, first + 1 + ring * points];
        faces.push(inner + i, inner + next, outer + i, inner + next, outer + next, outer + i);
      }
      index.push(...(side > 0 ? faces : faces.reverse()));
    }
  }
  return shell(positions, colours, index);
}

export function fairyLights(kit: TubeKit, hooks: readonly Spot[], each: number, sag: number, power = 1.7) {
  const inks = [0xfff0c8, 0xffa8d2, 0xfff0c8, 0xa8f0e6];
  for (let i = 0; i + 1 < hooks.length; i++) {
    const [a, b] = [new THREE.Vector3(...hooks[i]), new THREE.Vector3(...hooks[i + 1])];
    const spots = Array.from({ length: each + 1 }, (_, k): Spot => {
      const t = k / each;
      const at = a.clone().lerp(b, t);
      return [at.x, at.y - sag * 4 * t * (1 - t), at.z];
    });
    kit.pipe(
      spots.filter((_, k) => k % 2 === 0 || k === each),
      0.004,
      SUGAR.pearl,
      PLASTIC,
      3,
      1
    );
    for (const [k, [x, y, z]] of spots.slice(1).entries())
      kit.glow(new THREE.OctahedronGeometry(0.0145), inks[(i + k) % inks.length], power, [x, y - 0.016, z]);
  }
}

export function discoBall(kit: TubeKit, [x, y, z]: Spot, radius: number, ceiling: number, fine: boolean) {
  const [rows, around] = fine ? [9, 16] : [5, 8];
  const spot = (i: number, k: number, r: number): Spot => {
    const [up, turn] = [(i / rows) * Math.PI, (k / around) * Math.PI * 2];
    return [x + Math.sin(up) * Math.cos(turn) * r, y + Math.cos(up) * r, z + Math.sin(up) * Math.sin(turn) * r];
  };
  const inks = [0xffffff, 0xffc4e2, 0xe6ecff, 0xffffff, 0xd6c6ff, 0xffffff, 0xbff5ec];
  const pieces: Tile[] = [];
  for (let i = 0; i < rows; i++)
    for (let k = 0; k < around; k++) {
      const luck = Math.abs(Math.sin(i * 31.7 + k * 12.3));
      const tone = 0.55 + luck * 0.75;
      pieces.push({
        corners: [
          spot(i + 0.05, k + 0.05, radius),
          spot(i + 0.05, k + 0.95, radius),
          spot(i + 0.95, k + 0.95, radius),
          spot(i + 0.95, k + 0.05, radius),
        ],
        colour: inks[Math.floor(luck * 97) % inks.length],
        tones: [tone, tone, tone, tone],
      });
    }
  tiles(kit, pieces, { ground: 'steel', gloss: 0.95 });
  kit.shape(new THREE.SphereGeometry(radius * 0.94, 8, 6), 0x5a4a62, [x, y, z], { gloss: 0.5 });
  kit.pipe(
    [
      [x, y + radius, z],
      [x, ceiling, z],
    ],
    0.007,
    SUGAR.silver,
    SILVER,
    5
  );
}

export function doll(kit: TubeKit, look: StillLook, pose: StillPose, at: Spot, turn = 0, face: Grain = 'far') {
  const place = new THREE.Matrix4().makeRotationY(turn).setPosition(...at);
  const clothes = face === 'near' ? 2 : 1;
  neighbour(look, pose, face).forEach((part, i) => {
    kit.painted(part.applyMatrix4(place), { gloss: i < clothes ? 0.22 : 0.34 });
  });
}

const TOY = { girth: 0.92, shoulders: 0.94, hips: 0.98, legs: 1.04, head: 1.1 };

export const DOLLS = {
  driver: {
    skin: 0xf2c7a6,
    hair: 0xf4d06a,
    hairstyle: 'tail',
    cut: 'tee',
    coat: SUGAR.pearl,
    legs: SUGAR.rose,
    shoes: SUGAR.hot,
    shirt: SUGAR.pearl,
    trim: SUGAR.hot,
    hat: { kind: 'cap', colour: SUGAR.hot },
    physique: TOY,
  },
  ruby: {
    skin: 0x8a5638,
    hair: 0x2b1712,
    hairstyle: 'curls',
    cut: 'dress',
    coat: SUGAR.lemon,
    legs: 0x8a5638,
    shoes: SUGAR.aqua,
    shirt: SUGAR.pearl,
    trim: SUGAR.hot,
    physique: TOY,
  },
  coral: {
    skin: 0xf6cfae,
    hair: 0xe0653a,
    hairstyle: 'bob',
    cut: 'skater',
    coat: SUGAR.aqua,
    legs: SUGAR.pearl,
    shoes: SUGAR.hot,
    shirt: SUGAR.pearl,
    trim: SUGAR.pearl,
    physique: TOY,
  },
  honey: {
    skin: 0xd9a074,
    hair: 0xff8fc4,
    hairstyle: 'bob',
    cut: 'tee',
    coat: SUGAR.lilac,
    legs: SUGAR.pearl,
    shoes: SUGAR.lemon,
    shirt: SUGAR.pearl,
    trim: SUGAR.hot,
    physique: TOY,
  },
  racer: {
    skin: 0xf0c4a2,
    hair: 0x9a4522,
    hairstyle: 'bun',
    scarf: SUGAR.lemon,
    cut: 'jacket',
    coat: SUGAR.aqua,
    legs: SUGAR.pearl,
    shoes: SUGAR.hot,
    shirt: SUGAR.pearl,
    trim: SUGAR.gold,
    physique: TOY,
  },
  captain: {
    skin: 0x6e4530,
    hair: 0x241318,
    hairstyle: 'tail',
    cut: 'jacket',
    coat: SUGAR.pearl,
    legs: SUGAR.pearl,
    shoes: SUGAR.hot,
    shirt: SUGAR.rose,
    trim: SUGAR.gold,
    hat: { kind: 'cap', colour: SUGAR.pearl },
    physique: TOY,
  },
  sunny: {
    skin: 0xe8b48c,
    hair: 0xf0c25a,
    hairstyle: 'bun',
    cut: 'skater',
    coat: SUGAR.lemon,
    legs: 0xe8b48c,
    shoes: 0xe8b48c,
    shirt: SUGAR.pearl,
    trim: SUGAR.hot,
    hat: { kind: 'brim', colour: SUGAR.pearl },
    physique: TOY,
  },
  jet: {
    skin: 0x5f3a26,
    hair: 0x1d1519,
    hairstyle: 'bun',
    cut: 'gown',
    coat: SUGAR.hot,
    legs: 0x5f3a26,
    shoes: SUGAR.pearl,
    shirt: SUGAR.pearl,
    trim: SUGAR.gold,
    physique: TOY,
  },
} as const satisfies Record<string, StillLook>;
