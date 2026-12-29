import * as THREE from 'three';
import {
  CAB_PANE,
  DOORWAY,
  END_PANES,
  LOWER_LIGHT,
  LOWER_PANES,
  REAR,
  STAIR,
  STOREY,
  UPPER_LIGHT,
  UPPER_PANES,
} from '../bus-plan';
import { between, type Paint, type Span, strip } from '../saloon-kit';
import type { Spot } from '../tube-light';
import { every } from '../vehicle-shell';
import { type Alcove, CLOTH, COPPER, type Corners, HONEY, JOINERY, LACQUER, TONES } from './room-library-kit';
import {
  ARCH_END,
  ARCH_IN,
  BOOKCASE,
  BULKHEAD,
  CORNER,
  COUNTER,
  DECKS,
  type Deck,
  DOOR,
  FLIGHT,
  HATCH,
  HOUSINGS,
  halfAt,
  LAMPS,
  LEDGE,
  lampsAlong,
  NOSE,
  RAIL,
  STEPS,
  TAIL,
  VAULT,
  WALL,
  WELL,
} from './room-library-plan';
import { type LibraryPrint, SIZES } from './room-library-prints';
import { NAMED_AT, SIGNS, type Sign } from './room-library-sky';
import { quads } from './room-nook';

const MOSS: Paint = { colour: TONES.moss, ...LACQUER };
const CAB: Paint = { colour: 0xb58a55, ...HONEY };
const EDGE: Paint = { colour: TONES.honey, ...HONEY };
const PLANKS = { ground: 'slats', gloss: 0.3 } as const;
const LINING = 0xa98d60;
const LINEN = [0xa892c6, 0xd2a043, 0xa892c6] as const;

export const LIGHT: readonly Span[] = [LOWER_LIGHT, UPPER_LIGHT, [UPPER_LIGHT[0] + STOREY, UPPER_LIGHT[1] + STOREY]];
const PANES = [LOWER_PANES, UPPER_PANES, UPPER_PANES] as const;
const SILL = 0.05;
const [LOWER, MIDDLE, TOP] = DECKS;
const { well: SHAFT } = STAIR;

function spansOf(deck: Deck, side: number): readonly Span[] {
  if (deck > 0) return [[deck === 1 && side < 0 ? DOOR : TAIL[deck] + CORNER, NOSE[deck] - CORNER]];
  if (side > 0) return [[DOOR, BULKHEAD]];
  return [
    [DOOR, BOOKCASE.z0 + 0.1],
    [BOOKCASE.z1 - 0.1, BULKHEAD],
  ];
}
const whole = (panes: readonly Span[], [from, to]: Span, least = 0.6): Span[] =>
  panes.flatMap(([z0, z1]): Span[] => {
    const [a, b] = [Math.max(z0, from), Math.min(z1, to)];
    return b - a > least ? [[a, b]] : [];
  });

type Grown = (grow: number, out: number) => Corners;

function surround(corners: Grown, deep: number) {
  const rings = [corners(0.026, -0.002), corners(-0.008, -0.017), corners(-0.008, deep)];
  return [0, 1].flatMap((ring) =>
    [0, 1, 2, 3].map((i) => {
      const next = (i + 1) % 4;
      return [rings[ring][i], rings[ring][next], rings[ring + 1][next], rings[ring + 1][i]];
    })
  );
}

function pierced(den: Alcove, side: number, along: Span, panes: readonly Span[], [low, high]: Span, pillar: Paint) {
  const at = (y: number) => [halfAt(y), y] as const;
  for (const gap of between(along, panes)) strip(den.kit, side, [at(low), at(high + 0.022)], gap, pillar);
  const frames = panes.flatMap(([z0, z1]) =>
    surround((grow, out) => {
      const [bottom, top, from, to] = [low - grow, high + grow, z0 - grow, z1 + grow];
      const spot = (y: number, z: number): Spot => [side * (halfAt(y) + out), y, z];
      return [spot(bottom, from), spot(bottom, to), spot(top, to), spot(top, from)];
    }, 0.06)
  );
  den.shape(quads(frames), EDGE.colour, undefined, JOINERY);
}

type Plot = readonly [x0: number, x1: number, z0: number, z1: number];

function plots(half: number, [from, to]: Span): Plot[] {
  return [
    [-half, half, from, -WELL.end],
    [-half, half, WELL.end, to],
    [-half, -WELL.half, -WELL.end, WELL.end],
    [WELL.half, half, -WELL.end, WELL.end],
  ];
}
const underTop = (half: number): Plot[] => [
  ...plots(half, [HATCH.z, NOSE[1] - CORNER]),
  [-half, FLIGHT.side, DOOR, HATCH.z],
];

function corked(den: Alcove, [x0, x1, z0, z1]: Plot, y: number) {
  const [size] = SIZES.cork;
  const cuts = (from: number, to: number) => {
    const inner = every(Math.ceil(from / size) * size, to, size).filter((at) => at > from + 1e-3 && at < to - 1e-3);
    return [from, ...inner, to];
  };
  const [xs, zs] = [cuts(x0, x1), cuts(z0, z1)];
  for (let i = 0; i + 1 < xs.length; i++)
    for (let k = 0; k + 1 < zs.length; k++) {
      const [a, b, c, d] = [xs[i], xs[i + 1], zs[k], zs[k + 1]];
      const [left, near] = [Math.floor((a + b) / 2 / size) * size, Math.floor((c + d) / 2 / size) * size];
      const [u0, u1, v0, v1] = [(a - left) / size, (b - left) / size, (c - near) / size, (d - near) / size];
      den.quad(
        'cork',
        [
          [b, y, c],
          [a, y, c],
          [a, y, d],
          [b, y, d],
        ],
        [u1, v0, u0, v1]
      );
    }
}

/** A floor as wide on either side of the middle, seen from above. */
export const level = ([x0, z0]: Span, [x1, z1]: Span, y: number): Spot[] => [
  [-x0, y, z0],
  [-x1, y, z1],
  [x1, y, z1],
  [x0, y, z0],
];

function under(den: Alcove, [x0, x1, z0, z1]: Plot, y: number, colour: number) {
  const sheet = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
  den.shape(sheet, colour, [(x0 + x1) / 2, y, (z0 + z1) / 2], PLANKS, [Math.PI / 2, 0, 0]);
}

function inlay(den: Alcove, y: number, path: readonly (readonly [x: number, z: number])[], wide = 0.017) {
  const points = path.map(([x, z]) => new THREE.Vector2(x, z));
  const ways = points.slice(1).map((to, i) => to.clone().sub(points[i]).normalize());
  const sides = points.map((point, i): [Spot, Spot] => {
    const [before, after] = [ways[Math.max(0, i - 1)], ways[Math.min(ways.length - 1, i)]];
    const way = before.clone().add(after).normalize();
    const reach = wide / 2 / Math.max(0.3, way.dot(after));
    const [dx, dz] = [-way.y * reach, way.x * reach];
    return [
      [point.x + dx, y, point.y + dz],
      [point.x - dx, y, point.y - dz],
    ];
  });
  den.shape(
    quads(sides.slice(1).map(([left, right], i) => [sides[i][0], left, right, sides[i][1]])),
    TONES.inlay,
    undefined,
    COPPER
  );
}

function floorMoth(den: Alcove, [x, y, z]: Spot, size: number, turn: number) {
  const flat = den.tilted([x, y, z], [-Math.PI / 2, 0, turn]);
  for (const way of [1, -1] as const) flat.wing('ember', [way * size * 0.03, 0, 0], size, way);
}

function onWall(
  den: Alcove,
  name: LibraryPrint,
  side: number,
  along: Span,
  [low, high]: Span,
  start: number,
  share: Span
) {
  const wide = SIZES[name][0];
  for (const from of every(start - Math.ceil((start - along[0]) / wide) * wide, along[1], wide)) {
    const [z0, z1] = [Math.max(from, along[0]), Math.min(from + wide, along[1])];
    if (z1 - z0 < 1e-4) continue;
    const at = (y: number, z: number): Spot => [side * (halfAt(y) - 0.003), y, z];
    const [left, right] = side > 0 ? [z0, z1] : [z1, z0];
    const u = (z: number) => (side > 0 ? z - from : from + wide - z) / wide;
    den.quad(
      name,
      [at(low, left), at(low, right), at(high, right), at(high, left)],
      [u(left), share[0], u(right), share[1]]
    );
  }
}

const DADO = SIZES.dado[1];
const PANEL = SIZES.dado[0] / 2;
const STILE: Span = [0.003, 0.025];
const PAPER = SIZES.wallpaper[1];
const boards = (tall: number): Span => [Math.max(0, 1 - tall / DADO), 1];
const LEDGES = HOUSINGS.map(({ z0, z1 }): Span => [z0, z1]);

function panels(
  den: Alcove,
  side: number,
  along: Span,
  [low, high]: Span,
  start: number,
  share: Span,
  isPlain = false
) {
  const at = (y: number, z: number): Spot => [side * (halfAt(y) - 0.003), y, z];
  for (let i = Math.floor((along[0] - start) / PANEL + 1e-4); start + i * PANEL < along[1] - 1e-4; i++) {
    const [from, to] = [start + i * PANEL, start + (i + 1) * PANEL];
    const [z0, z1] = [Math.max(from, along[0]), Math.min(to, along[1])];
    const [left, right] = side > 0 ? [z0, z1] : [z1, z0];
    const half = Math.abs(i + (side > 0 ? 0 : 1)) % 2;
    const u = (z: number) => half / 2 + (side > 0 ? z - from : to - z) / PANEL / 2;
    const [u0, u1] = z1 - z0 > PANEL - 0.035 && !isPlain ? [u(left), u(right)] : STILE;
    den.quad('dado', [at(low, left), at(low, right), at(high, right), at(high, left)], [u0, share[0], u1, share[1]]);
  }
}

function wall(den: Alcove, deck: Deck, side: number) {
  const { floor, ceiling } = DECKS[deck];
  const light = LIGHT[deck];
  const start = PANES[deck][0][0] - SILL;
  const at = (y: number) => [halfAt(y), y] as const;
  const sill = light[0] - SILL;
  const top = [ceiling, ceiling, VAULT[0][1] + 0.004][deck];
  for (const along of spansOf(deck, side)) {
    const [middle, long] = [(along[0] + along[1]) / 2, along[1] - along[0]];
    strip(den.kit, side, [at(sill), at(light[0])], along, EDGE);
    const outer = side > 0 ? 'rfb' : 'lfb';
    den.board([0.04, 0.028, long], EDGE.colour, [side * (halfAt(sill) - 0.014), sill, middle], HONEY, outer);
    pierced(den, side, along, whole(PANES[deck], along), light, MOSS);
    const arches = deck ? [] : whole(LEDGES, along, 0.02);
    const clear = between(along, arches);
    for (const gap of clear) panels(den, side, gap, [floor, sill], start, boards(sill - floor));
    const above = LEDGE - 0.02;
    for (const arch of arches) panels(den, side, arch, [above, sill], start, boards(sill - above), true);
    onWall(den, 'wallpaper', side, along, [light[1] + 0.02, top], start, [
      0.25,
      0.25 + (top - light[1] - 0.02) / PAPER,
    ]);
    for (const [z0, z1] of clear)
      den.board(
        [0.016, 0.09, z1 - z0],
        TONES.shade,
        [side * (WALL - 0.009), floor + 0.045, (z0 + z1) / 2],
        LACQUER,
        `${outer}u`
      );
  }
}

function curtain(den: Alcove, deck: Deck, side: number, z: number) {
  const half = 0.17;
  const light = LIGHT[deck];
  const folds = den.fine ? 4 : 2;
  const drop = light[1] - light[0] + 0.1;
  const rows = [
    [0, 1, 0],
    [0.36, 0.72, 0.004],
    [0.62, 0.28, 0.02],
    [0.86, 0.5, 0.006],
    [1, 0.6, 0],
  ] as const;
  const made = new THREE.PlaneGeometry(1, 1, folds, rows.length - 1);
  const { position } = made.attributes;
  const [cloth, hem, hue] = [new THREE.Color(LINEN[deck]), new THREE.Color(LINEN[(deck + 1) % 2]), new THREE.Color()];
  const colours: number[] = [];
  for (let i = 0; i < position.count; i++) {
    const [column, row] = [i % (folds + 1), Math.floor(i / (folds + 1))];
    const [down, wide, out] = rows[row];
    const y = light[1] + 0.03 - down * drop;
    const isOut = column % 2 === 1;
    const fold = (isOut ? 0.034 : 0.006) * (0.55 + 0.45 * wide);
    position.setXYZ(
      i,
      side * (halfAt(y) - 0.014 - out - fold),
      y,
      z + side * -(column / folds - 0.5) * 2 * half * wide
    );
    hue.copy(row === rows.length - 1 ? hem : cloth).multiplyScalar(isOut ? 1 : 0.62);
    colours.push(hue.r, hue.g, hue.b);
  }
  made.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  made.computeVertexNormals();
  den.painted(made, CLOTH);
  const tie = light[1] + 0.03 - 0.63 * drop;
  const wall = halfAt(tie);
  const band = (out: number, y: number, end: number): Spot => [side * (wall - out), tie + y, z + end * half * 0.34];
  den.shape(
    quads([
      [band(0.064, -0.011, -1), band(0.064, -0.011, 1), band(0.064, 0.011, 1), band(0.064, 0.011, -1)],
      [band(0.004, 0.011, -1), band(0.004, 0.011, 1), band(0.064, 0.011, 1), band(0.064, 0.011, -1)],
      ...[-1, 1].map((end) => [
        band(0.004, -0.011, end),
        band(0.064, -0.011, end),
        band(0.064, 0.011, end),
        band(0.004, 0.011, end),
      ]),
    ]),
    TONES.copper,
    undefined,
    COPPER
  );
}

export const HANGINGS: readonly (readonly number[])[] = LAMPS.map(([lamps], deck) =>
  PANES[deck].map(([from]) => from - SILL).filter((z) => lampsAlong(lamps).every((at) => Math.abs(at - z) > 0.2))
);

function curtains(den: Alcove, deck: Deck, side: number) {
  const rod = LIGHT[deck][1] + 0.035;
  for (const [from, to] of spansOf(deck, side)) {
    den.pipe(
      [
        [side * (halfAt(rod) - 0.03), rod, from + 0.02],
        [side * (halfAt(rod) - 0.03), rod, to - 0.02],
      ],
      0.009,
      TONES.copper,
      COPPER,
      5
    );
    for (const z of HANGINGS[deck]) if (z > from + 0.16 && z < to - 0.16) curtain(den, deck, side, z);
  }
}

function crosswall(
  den: Alcove,
  z: number,
  [x0, x1]: Span,
  [floor, top]: Span,
  light: Span,
  { colour, ...look }: Paint,
  panes: readonly Span[],
  way = 1
) {
  const flat = (a: number, b: number, low: number, high: number): Spot[] => [
    [a, low, z],
    [b, low, z],
    [b, high, z],
    [a, high, z],
  ];
  const [low, high] = light;
  const pillars = between([x0, x1], panes).map(([a, b]) => flat(a, b, low, high));
  den.shape(quads([flat(x0, x1, floor, low), flat(x0, x1, high, top), ...pillars]), colour, undefined, look);
  const frames = panes.flatMap(([a, b]) =>
    surround((grow, out) => {
      const [left, right, bottom, over] = [a - grow, b + grow, low - grow, high + grow];
      const deep = z + way * out;
      return [
        [left, bottom, deep],
        [right, bottom, deep],
        [right, over, deep],
        [left, over, deep],
      ];
    }, 0.08)
  );
  den.shape(quads(frames), EDGE.colour, undefined, JOINERY);
}

function facing(
  den: Alcove,
  name: LibraryPrint,
  z: number,
  [x0, x1]: Span,
  [low, high]: Span,
  way: 1 | -1,
  share: Span = [0, 1]
) {
  const wide = SIZES[name][0];
  const count = Math.max(1, Math.round((x1 - x0) / wide));
  const used = count > 1 ? 1 : Math.min(1, (x1 - x0) / wide);
  for (let i = 0; i < count; i++) {
    const [a, b] = [x0 + ((x1 - x0) * i) / count, x0 + ((x1 - x0) * (i + 1)) / count];
    const [left, right] = way > 0 ? [a, b] : [b, a];
    den.quad(
      name,
      [
        [left, low, z],
        [right, low, z],
        [right, high, z],
        [left, high, z],
      ],
      [0, share[0], used, share[1]]
    );
  }
}

function papering(den: Alcove, z: number, across: Span, [low, high]: Span, way: 1 | -1) {
  for (let y = low; y < high - 0.02; y += PAPER)
    facing(den, 'wallpaper', z, across, [y, Math.min(high, y + PAPER)], way, [0, Math.min(1, (high - y) / PAPER)]);
}

function ceiling(den: Alcove, deck: 0 | 1, gaps: readonly Plot[], [from, to]: Span) {
  const y = DECKS[deck].ceiling;
  for (const plot of gaps) under(den, plot, y, LINING);
  const beams = PANES[deck].map(([z]) => z - SILL);
  for (const z of beams.filter((at) => at > from + 0.1 && at < to - 0.1 && Math.abs(at) > WELL.end + 0.03)) {
    den.board([WALL * 2, 0.034, 0.075], TONES.moss, [0, y - 0.017, z], LACQUER, 'tlr');
    den.board([WALL * 2, 0.006, 0.05], TONES.honey, [0, y - 0.037, z], HONEY, 'tlr');
  }
}

function wellhead(den: Alcove, deck: 0 | 1) {
  const [low, high] = [DECKS[deck].ceiling, DECKS[deck + 1].floor];
  const { half, end } = WELL;
  const [y, tall] = [(low + high) / 2, high - low + 0.05];
  for (const side of [-1, 1]) {
    den.board([0.05, tall, end * 2 + 0.1], TONES.honey, [side * (half + 0.005), y, 0], HONEY, 'fb');
    den.board([half * 2 + 0.06, tall, 0.05], TONES.honey, [0, y, side * (end + 0.005)], HONEY, 'lr');
  }
  const [x, z] = [half + 0.03, end + 0.03];
  const loop: Spot[] = [
    [-x, high, -z],
    [x, high, -z],
    [x, high, z],
    [-x, high, z],
    [-x, high, -z],
  ];
  for (let i = 0; i < 4; i++) railing(den, loop[i], loop[i + 1], i === 3);
}

function railing(den: Alcove, from: Spot, to: Spot, isLast = false, tall = RAIL) {
  const [a, b] = [new THREE.Vector3(...from), new THREE.Vector3(...to)];
  const lifted = (t: number, y: number): Spot => {
    const { x, y: floor, z } = a.clone().lerp(b, t);
    return [x, floor + y, z];
  };
  for (const [y, radius] of [
    [tall, 0.019],
    [0.1, 0.009],
  ])
    den.pipe([lifted(0, y), lifted(1, y)], radius, TONES.copper, COPPER, y === tall ? 6 : 4);
  const count = Math.max(1, Math.round(a.distanceTo(b) / (den.fine ? 0.18 : 0.36)));
  for (let i = 1; i < count; i++)
    den.pipe([lifted(i / count, 0.1), lifted(i / count, tall)], 0.007, TONES.copper, COPPER, 3);
  if (isLast) return;
  den.pipe([lifted(0, 0), lifted(0, tall + 0.03)], 0.016, TONES.copper, COPPER, 6);
  den.ball(TONES.honey, lifted(0, tall + 0.05), [0.031, 0.036, 0.031], HONEY, undefined, 4);
}

function corners(
  den: Alcove,
  [low, high]: Span,
  which: readonly (readonly [side: number, z: number, way: number])[],
  { colour, ...look }: Paint = MOSS
) {
  const faces = which.map(([side, z, way]): Spot[] => {
    const [below, above] = [low, high].map((y): [Spot, Spot] => [
      [side * halfAt(y), y, z - way * CORNER],
      [side * (halfAt(y) - CORNER), y, z],
    ]);
    return [below[0], below[1], above[1], above[0]];
  });
  den.shape(quads(faces), colour, undefined, look);
}

function housings(den: Alcove) {
  const share = boards(LEDGE - LOWER.floor);
  for (const { x, z0, z1 } of HOUSINGS)
    for (const side of [-1, 1]) {
      const [across, along] = [(side * (x + WALL)) / 2, (z0 + z1) / 2];
      const [wide, long] = [WALL - x, z1 - z0];
      const isRear = z1 < 0;
      den.board(
        [wide, LEDGE - LOWER.floor - 0.03, long],
        TONES.moss,
        [across, (LEDGE + LOWER.floor) / 2 - 0.015, along],
        LACQUER,
        isRear ? 'turl' : side > 0 ? 'turf' : 'tulf'
      );
      den.board(
        [wide + 0.03, 0.03, long + 0.03],
        TONES.honey,
        [across, LEDGE - 0.014, along],
        HONEY,
        `u${side > 0 ? 'r' : 'l'}${isRear ? '' : 'f'}`
      );
      if (!isRear) continue;
      const [left, right] = side > 0 ? [z0, z1] : [z1, z0];
      const inner = side * (x - 0.003);
      const used = long / SIZES.dado[0];
      for (const part of [0, 1]) {
        const at = (k: number) => left + ((right - left) * k) / 2;
        den.quad(
          'dado',
          [
            [inner, LOWER.floor, at(part)],
            [inner, LOWER.floor, at(part + 1)],
            [inner, LEDGE - 0.03, at(part + 1)],
            [inner, LEDGE - 0.03, at(part)],
          ],
          [part / 2, share[0], Math.min(1, part / 2 + used / 2), share[1]]
        );
      }
    }
}

const TOWARDS = { tail: 0, front: Math.PI } as const;
export const facingFront: Spot = [0, TOWARDS.tail, 0];
export const facingTail: Spot = [0, TOWARDS.front, 0];

function lowerDeck(den: Alcove) {
  const along: Span = [DOOR, BULKHEAD];
  const floor = LOWER.floor + 0.006;
  corked(den, [-BOOKCASE.front, WALL, ...along], floor);
  for (const ends of spansOf(0, -1)) corked(den, [-WALL, -BOOKCASE.front, ...ends], floor);
  inlay(den, floor + 0.003, [
    [0.66, DOOR + 0.02],
    [0.66, DOOR + 0.2],
    [0.36, -2.48],
    [0.36, 0.9],
    [0.36, 2.1],
  ]);
  inlay(den, floor + 0.003, [
    [0.36, 0.72],
    [0.02, 1.06],
    [-0.5, 1.06],
  ]);
  floorMoth(den, [0.36, floor + 0.005, -2.0], 0.2, Math.PI);
  housings(den);
  ceiling(den, 0, plots(WALL, along), along);
  const windows = END_PANES.slice(1);
  crosswall(den, BULKHEAD, [-WALL, WALL], [LOWER.floor, LOWER.ceiling], [1.34, 2.0], MOSS, windows);
  const behind = BULKHEAD - 0.004;
  den.quad(
    'dado',
    [
      [WALL, LEDGE - 0.02, behind],
      [COUNTER.x, LEDGE - 0.02, behind],
      [COUNTER.x, 1.31, behind],
      [WALL, 1.31, behind],
    ],
    [STILE[0], 0.7, STILE[1], 1]
  );

  const [aft, edge] = [DOOR + 0.03, DOORWAY.inner - 0.02];
  for (const x of [edge + 0.01, 1.125])
    den.board(
      [0.05, LOWER.ceiling - LOWER.floor, 0.09],
      TONES.honey,
      [x, (LOWER.ceiling + LOWER.floor) / 2, aft],
      JOINERY,
      x > 1 ? 'tur' : 'tu'
    );
  facing(den, 'dado', aft + 0.013, [-WALL, edge - 0.015], [LOWER.floor, LOWER.floor + DADO], 1);
  papering(den, aft + 0.013, [-WALL, edge - 0.015], [LOWER.floor + DADO, LOWER.ceiling], 1);
  den.board(
    [WALL + edge, 0.024, 0.024],
    TONES.honey,
    [(edge - WALL) / 2, LOWER.floor + DADO, aft + 0.018],
    HONEY,
    'blr'
  );
  den.card('rules', [-0.24, 1.7, aft + 0.017], facingFront);
  den.card('upstairs', [-0.7, 1.98, aft + 0.017], facingFront);
}

function upperDeck(den: Alcove) {
  const floor = MIDDLE.floor + 0.006;
  const [wide, bend] = [WALL - CORNER, NOSE[1] - CORNER];
  for (const plot of plots(WALL, [DOOR, bend])) corked(den, plot, floor);
  corked(den, [-wide, wide, bend, NOSE[1]], floor);
  for (const [a, b] of [
    [wide, WALL],
    [-WALL, -wide],
  ]) {
    const [inner, outer] = a > 0 ? [a, b] : [b, a];
    const middle: Spot = [(a + b) / 2, floor, bend + CORNER / 2];
    const corner: Corners = [[outer, floor, bend], [inner, floor, bend], [inner, floor, NOSE[1]], middle];
    den.quad('cork', a > 0 ? corner : [corner[1], corner[0], middle, corner[2]], [0, 0, CORNER, CORNER]);
  }
  const round = (side: 1 | -1) =>
    [
      [0, -1.0],
      [side * 0.5, -1.0],
      [side * 0.72, -0.78],
      [side * 0.72, 0.78],
      [side * 0.5, 1.0],
      [0, 1.0],
    ] as const;
  for (const side of [1, -1] as const) inlay(den, floor + 0.003, round(side));
  inlay(den, floor + 0.003, [
    [-0.6, DOOR + 0.03],
    [-0.6, -2.62],
    [-0.24, -2.26],
    [0.78, -2.26],
    [0.78, FLIGHT.foot + 0.02],
  ]);
  inlay(den, floor + 0.003, [
    [0, -2.26],
    [0, -1.0],
  ]);
  inlay(den, floor + 0.003, [
    [0, 1.0],
    [0, 3.0],
  ]);
  floorMoth(den, [0, floor + 0.005, -1.62], 0.19, Math.PI);
  floorMoth(den, [0, floor + 0.005, 1.62], 0.19, Math.PI);
  ceiling(den, 1, underTop(WALL), [HATCH.z, NOSE[1]]);
  wellhead(den, 0);
  const front = level([WALL, bend], [wide, NOSE[1]], MIDDLE.ceiling);
  den.shape(quads([front.reverse()]), LINING, undefined, PLANKS);
  crosswall(den, NOSE[1], [-wide, wide], [MIDDLE.floor, MIDDLE.ceiling], LIGHT[1], MOSS, END_PANES);
  const low = LIGHT[1][0] - 0.03 - MIDDLE.floor;
  facing(den, 'dado', NOSE[1] - 0.006, [-wide, wide], [MIDDLE.floor, MIDDLE.floor + low], -1, boards(low));
  den.card('next', [0, 3.715, NOSE[1] - 0.02], facingTail);
  crosswall(den, TAIL[1], [SHAFT, wide], [MIDDLE.floor, TOP.floor], [2.94, 3.54], MOSS, [[0.034, 0.816]], -1);
  papering(den, TAIL[1] + 0.004, [SHAFT, wide], [3.6, TOP.floor - 0.02], 1);
  corners(
    den,
    [MIDDLE.floor, TOP.floor],
    [
      [1, NOSE[1], 1],
      [-1, NOSE[1], 1],
      [1, TAIL[1], -1],
    ]
  );

  const [foot, over] = [MIDDLE.floor, MIDDLE.ceiling];
  den.board(
    [0.014, over - foot + 0.06, DOOR - TAIL[1]],
    MOSS.colour,
    [SHAFT + 0.012, (over + foot) / 2, -3.41],
    LACQUER,
    'tufb'
  );
  den.board(
    [FLIGHT.side - SHAFT, over - foot, 0.03],
    MOSS.colour,
    [(FLIGHT.side + SHAFT) / 2, (over + foot) / 2, DOOR],
    LACQUER,
    'ul'
  );
  const jamb: Spot = [0.03 - WALL, (over + LOWER.ceiling) / 2, DOOR - 0.01];
  den.board([0.07, over - LOWER.ceiling, 0.05], TONES.honey, jamb, JOINERY, 'l');
  const [shaftAt, shaftWall] = [SHAFT - 0.06, REAR + 0.17];
  den.box(
    [0.08, over - LOWER.ceiling, 0.06],
    TONES.honey,
    [shaftAt, (over + LOWER.ceiling) / 2, shaftWall + 0.02],
    JOINERY
  );
  den.box([0.08, 0.06, DOOR - shaftWall], TONES.honey, [shaftAt, over - 0.02, (DOOR + shaftWall) / 2], HONEY);
  if (!den.fine) shaft(den);
  stairhall(den);
  const beside = -0.42;
  den.board([SHAFT - beside, 0.74, 0.026], MOSS.colour, [(beside + SHAFT) / 2, foot + 0.38, DOOR], LACQUER, 'ur');
  railing(den, [beside, foot, DOOR], [SHAFT, foot, DOOR]);
  flight(den);
}

function shaft(den: Alcove) {
  const [low, high] = [LOWER.ceiling, STAIR.top];
  const [back, across] = [REAR + 0.17, [-1.12, SHAFT] as const];
  const [x, y, z] = [(across[0] + across[1]) / 2, (low + high) / 2, (back + DOOR) / 2];
  const [wide, tall, deep] = [across[1] - across[0], high - low, DOOR - back];
  den.box([wide - CORNER, tall, 0.03], MOSS.colour, [x + CORNER / 2, y, back], LACQUER);
  den.box([0.04, tall, deep], MOSS.colour, [across[1], y, z], LACQUER);
  den.box([0.04, tall, deep - CORNER], MOSS.colour, [across[0], y, z + CORNER / 2], LACQUER);
  const cut: Spot = [across[0] + CORNER / 2, y, back + CORNER / 2];
  den.box([CORNER * Math.SQRT2, tall, 0.03], MOSS.colour, cut, LACQUER, [0, Math.PI / 4, 0]);
  den.box([wide, 0.04, deep - CORNER], TONES.honey, [x, high, z + CORNER / 2], HONEY);
  den.box([wide - CORNER, 0.04, CORNER], TONES.honey, [x + CORNER / 2, high, back + CORNER / 2], HONEY);
}

const SHAFT_WALLS = [
  [-1.0785, DOOR],
  [-1.0785, REAR + 0.1865],
  [SHAFT - 0.0415, REAR + 0.1865],
  [SHAFT - 0.0415, DOOR],
] as const;

function stairhall(den: Alcove) {
  const [low, middle, high] = [LOWER.ceiling + 0.02, LIGHT[1][0] - SILL, STAIR.top - 0.02];
  SHAFT_WALLS.slice(1).forEach(([x1, z1], i) => {
    const [x0, z0] = SHAFT_WALLS[i];
    const long = Math.hypot(x1 - x0, z1 - z0);
    const at = (gone: number, y: number): Spot => [x0 + ((x1 - x0) * gone) / long, y, z0 + ((z1 - z0) * gone) / long];
    const piece = (
      name: LibraryPrint,
      [a, b]: Span,
      [bottom, top]: Span,
      crop: readonly [number, number, number, number]
    ) => den.quad(name, [at(a, bottom), at(b, bottom), at(b, top), at(a, top)], crop);
    const side = (long - PANEL) / 2;
    const plain = [STILE[0], boards(middle - low)[0], STILE[1], 1] as const;
    if (i) {
      piece('dado', [0, side], [low, middle], plain);
      piece('dado', [side, long - side], [low, middle], [i === 1 ? 0 : 0.5, plain[1], i === 1 ? 0.5 : 1, 1]);
      piece('dado', [long - side, long], [low, middle], plain);
    } else piece('dado', [0, long], [low, middle], plain);
    for (let from = 0; from < long - 1e-3; from += PAPER)
      for (let y = middle; y < high - 1e-3; y += PAPER) {
        const [to, top] = [Math.min(long, from + PAPER), Math.min(high, y + PAPER)];
        piece('wallpaper', [from, to], [y, top], [0, 0, (to - from) / PAPER, (top - y) / PAPER]);
      }
  });
}

const VERSE: readonly LibraryPrint[] = [
  'riserOne',
  'riserMore',
  'riserPage',
  'riserAnd',
  'riserThen',
  'riserOne',
  'riserMore',
];

type Tread = Omit<(typeof STEPS)[number], 'y'>;

function inTheCorner({ x0, x1, z0, z1 }: Tread): Tread[] {
  const cut = 0.1;
  return [
    { x0, x1, z0: z0 + cut, z1 },
    { x0, x1: x1 - cut, z0, z1: z0 + cut - 0.012 },
  ];
}

function flight(den: Alcove) {
  const { side, foot, back, rise, landing } = FLIGHT;
  STEPS.forEach(({ x0, x1, z0, z1, y }, i) => {
    const [w, d] = [x1 - x0, z1 - z0];
    const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2];
    const isFirst = i < 3;
    if (z1 > DOOR + 0.1)
      den.board([w, y - MIDDLE.floor - 0.03, d], TONES.shade, [x, (y + MIDDLE.floor - 0.03) / 2, z], LACQUER, 'turfb');
    const treads = i === 2 ? inTheCorner({ x0, x1, z0, z1 }) : [{ x0, x1, z0, z1 }];
    for (const { x0: a, x1: b, z0: c, z1: e } of treads)
      den.board(
        [b - a + 0.012, 0.032, e - c + 0.012],
        TONES.oak,
        [(a + b) / 2, y - 0.016, (c + e) / 2],
        HONEY,
        isFirst ? 'urb' : 'ulfb'
      );
    if (isFirst) den.board([w, 0.02, 0.026], TONES.copper, [x, y - 0.008, z1 + 0.004], COPPER, 'bur');
    else den.board([0.026, 0.02, d], TONES.copper, [x1 + 0.004, y - 0.008, z], COPPER, 'lufb');
    const [low, high] = [y - rise, y - 0.03];
    if (isFirst)
      den.quad(VERSE[i], [
        [x0, low, z1 + 0.003],
        [x1, low, z1 + 0.003],
        [x1, high, z1 + 0.003],
        [x0, high, z1 + 0.003],
      ]);
    else
      den.quad(VERSE[i], [
        [x1 + 0.003, low, z1],
        [x1 + 0.003, low, z0],
        [x1 + 0.003, high, z0],
        [x1 + 0.003, high, z1],
      ]);
  });
  den.quad(VERSE[6], [
    [landing + 0.003, TOP.floor - rise, DOOR],
    [landing + 0.003, TOP.floor - rise, back],
    [landing + 0.003, TOP.floor - 0.03, back],
    [landing + 0.003, TOP.floor - 0.03, DOOR],
  ]);
  const last: Spot = [landing + 0.004, TOP.floor - 0.008, (DOOR + back) / 2];
  den.board([0.026, 0.02, DOOR - back], TONES.copper, last, COPPER, 'lufb');
  railing(den, [side - 0.02, MIDDLE.floor + rise * 0.6, foot + 0.02], [side - 0.02, MIDDLE.floor + rise * 2.7, DOOR]);

  spareBookmarks(den, [SHAFT, side]);
}

const RIBBONS = [TONES.lilac, TONES.ochre, TONES.rust, TONES.linen, 0x7f9f6a, TONES.lilac, TONES.rust, TONES.ochre];

function spareBookmarks(den: Alcove, [from, to]: Span) {
  const [middle, floor, front] = [(from + to) / 2, MIDDLE.floor, DOOR + 0.0165];
  const tall = 0.62;
  den.quad(
    'dado',
    [
      [from, floor, front],
      [to, floor, front],
      [to, floor + tall, front],
      [from, floor + tall, front],
    ],
    [0, boards(tall)[0], 0.5, 1]
  );
  den.card('higher', [middle, floor + 1.37, front + 0.002], facingFront, 1.02);
  den.card('bookmarks', [middle, floor + 1.24, front + 0.002], facingFront);
  const rail = floor + 1.13;
  den.board([0.42, 0.036, 0.024], TONES.honey, [middle, rail, front + 0.012], JOINERY, 'b');
  const count = den.fine ? RIBBONS.length : 5;
  const half = 0.0125;
  RIBBONS.slice(0, count).forEach((ink, i) => {
    const x = middle + ((i + 0.5) / count - 0.5) * 0.39;
    const foot = rail - 0.19 - ((i * 5) % 8) * 0.02;
    const at = (across: number, y: number, out: number): Spot => [x + across, y, front + out];
    const lean = 0.006 - (i % 3) * 0.006;
    const strips = [-1, 1].map((side) => [
      at(side * half, rail + 0.006, 0.0265),
      at(0, rail + 0.006, 0.0285),
      at(lean, foot + 0.02, 0.014),
      at(lean + side * half, foot, 0.012),
    ]);
    den.shape(quads(strips), ink, undefined, CLOTH);
  });
}

const NIGHT: Paint = { colour: TONES.night, gloss: 0.2 };
const UNDER_ROOF = 5.6;

function topDeck(den: Alcove) {
  const [tail, nose] = [TAIL[2], NOSE[2]];
  const half = halfAt(4.2);
  const floor = TOP.floor + 0.006;
  for (const plot of [
    ...plots(half, [HATCH.z, nose]),
    [-half, FLIGHT.side, DOOR, HATCH.z],
    [-half, HATCH.x, tail, DOOR],
  ] as const)
    corked(den, plot, floor);
  inlay(den, floor + 0.003, [
    [HATCH.x - 0.02, -3.3],
    [-0.3, -3.3],
    [-0.3, -2.4],
    [0, -2.1],
    [0, -1.0],
  ]);
  for (const side of [1, -1])
    inlay(den, floor + 0.003, [
      [0, -1.0],
      [side * 0.5, -1.0],
      [side * 0.72, -0.78],
      [side * 0.72, 0.78],
      [side * 0.5, 1.0],
      [0, 1.0],
    ]);
  inlay(den, floor + 0.003, [
    [0, 1.0],
    [0, 2.5],
    [0.24, 2.74],
  ]);
  floorMoth(den, [0, floor + 0.005, 1.7], 0.19, Math.PI);
  wellhead(den, 1);

  const light = LIGHT[2];
  for (const [z, panes, low, way] of [
    [nose, END_PANES, TOP.floor, 1],
    [tail, END_PANES.map(([a, b]): Span => [a * 0.95, b * 0.95]), MIDDLE.ceiling, -1],
  ] as const) {
    const wide = halfAt(low) - CORNER;
    crosswall(den, z, [-wide, wide], [low, 5.36], light, MOSS, panes, way);
    const both = [
      [1, z, way],
      [-1, z, way],
    ] as const;
    corners(den, [low, VAULT[0][1]], both);
    corners(den, [VAULT[0][1], UNDER_ROOF], both, NIGHT);
    const gable = new THREE.Shape(VAULT.map(([x, y]) => new THREE.Vector2(x, y)));
    den.shape(new THREE.ShapeGeometry(gable), NIGHT.colour, [0, 0, z], { gloss: NIGHT.gloss });
    const tall = light[0] - 0.03 - TOP.floor;
    facing(den, 'dado', z - way * 0.006, [-wide, wide], [TOP.floor, TOP.floor + tall], way > 0 ? -1 : 1, boards(tall));
    papering(den, z - way * 0.006, [-wide, wide], [light[1] + 0.03, 5.36], way > 0 ? -1 : 1);
  }

  const [edge, step] = [FLIGHT.side, [MIDDLE.ceiling, TOP.floor] as const];
  const [y, tall] = [(step[0] + step[1]) / 2, step[1] - step[0] + 0.02];
  den.board([0.03, tall, HATCH.z - DOOR], TONES.honey, [edge, y, (HATCH.z + DOOR) / 2], HONEY, 'fb');
  den.board([half - edge, tall, 0.03], TONES.honey, [(half + edge) / 2, y, HATCH.z], HONEY, 'lr');
  const brim: Span = [TAIL[1] + CORNER, HATCH.z];
  const [outer, along, long] = [halfAt(y), (brim[0] + brim[1]) / 2, brim[1] - brim[0]];
  den.board([0.03, 0.11, long], TONES.moss, [outer - 0.013, y, along], LACQUER, 'rfb');
  den.board([0.012, 0.022, long], TONES.honey, [outer - 0.034, y - 0.04, along], HONEY, 'rfb');
  const posts: Spot[] = [
    [HATCH.x, TOP.floor, DOOR],
    [edge, TOP.floor, DOOR],
    [edge, TOP.floor, HATCH.z],
    [half - 0.03, TOP.floor, HATCH.z],
  ];
  posts.slice(1).forEach((to, i) => railing(den, posts[i], to));
  heavens(den);
}

const onVault = (x: number) => {
  const i = VAULT.findIndex(([at]) => at <= x);
  const [[x0, y0], [x1, y1]] = [VAULT[Math.max(0, i - 1)], VAULT[Math.max(1, i)]];
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
};

const FACETS = VAULT.slice(1).map(([x, y], i) => Math.hypot(x - VAULT[i][0], y - VAULT[i][1]));
const ARCH = FACETS.reduce((sum, facet) => sum + facet, 0);
const SKY: readonly (Sign | null)[] = [null, 'kettle', null, 'snail', 'glove'];

const NAMES = { kettle: 'kettleName', glove: 'gloveName', snail: 'snailName' } as const;

function overhead(share: number, z: number, under = 0): Spot {
  let gone = share * ARCH;
  const i = FACETS.findIndex((facet) => {
    if (gone <= facet) return true;
    gone -= facet;
    return false;
  });
  const [from, to] = [VAULT[Math.max(0, i)], VAULT[Math.max(0, i) + 1]];
  const t = gone / FACETS[Math.max(0, i)];
  const x = from[0] + (to[0] - from[0]) * t;
  return [x, onVault(x) - under, z];
}

function heavens(den: Alcove) {
  const [from, to] = [TAIL[2], NOSE[2]];
  const long = (to - from) / SKY.length;
  SKY.forEach((sign, row) => {
    const [z0, z1] = [from + row * long, from + (row + 1) * long];
    let gone = 0;
    FACETS.forEach((facet, i) => {
      const [[xa, ya], [xb, yb]] = [VAULT[i], VAULT[i + 1]];
      const [a, b] = [gone / ARCH, (gone + facet) / ARCH];
      gone += facet;
      const corners: Corners = [
        [xa, ya, z1],
        [xb, yb, z1],
        [xb, yb, z0],
        [xa, ya, z0],
      ];
      if (sign) {
        den.quad(sign, corners, [a, 0, b, 1]);
        return;
      }
      const isSecond = i >= FACETS.length / 2;
      const u = (share: number) => {
        const half = share * 2 - (isSecond ? 1 : 0);
        return isSecond === row > 0 ? 1 - half : half;
      };
      den.quad('night', corners, [u(a), 0, u(b), 1]);
    });
    if (!sign) return;
    const [wide, tall] = SIZES[sign];
    const above = ([x, y]: readonly [number, number, ...number[]], under: number) =>
      overhead(0.5 + x / wide, z1 - (y / tall) * long, under);
    for (const [x, y, size] of SIGNS[sign].stars) star(den, above([x, y], 0.012), 0.026 * size);
    const threads = SIGNS[sign].lines.flatMap((path) =>
      path.slice(1).flatMap((to, i) => thread(path[i], to, wide).map((four) => four.map((at) => above(at, 0.007))))
    );
    den.glow(quads(threads), 0xf0c878, 0.62);
    const name = NAMES[sign];
    const [half, rise] = [SIZES[name][0] / 2, SIZES[name][1] / 2];
    const z = z1 - NAMED_AT[sign] * (long / tall);
    const high = onVault(half) - 0.003;
    den.quad(name, [
      [half, high, z + rise],
      [-half, high, z + rise],
      [-half, high, z - rise],
      [half, high, z - rise],
    ]);
  });
}

type Dot = readonly [x: number, y: number];
const FOLDS = FACETS.map((_, i) => FACETS.slice(0, i).reduce((sum, facet) => sum + facet, 0) / ARCH - 0.5).slice(1);

function thread(from: Dot, to: Dot, wide: number): Dot[][] {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const long = Math.hypot(dx, dy);
  const [across, up] = [(-dy / long) * 0.0048, (dx / long) * 0.0048];
  const cuts = FOLDS.map((fold) => (fold * wide - from[0]) / (dx || 1e-9)).filter((t) => t > 0 && t < 1);
  const stops = [0.04, ...cuts.sort((a, b) => a - b), 0.96];
  return stops.slice(1).map((t, i): Dot[] => {
    const [a, b] = [stops[i], t].map((share): Dot => [from[0] + dx * share, from[1] + dy * share]);
    return [
      [a[0] - across, a[1] - up],
      [b[0] - across, b[1] - up],
      [b[0] + across, b[1] + up],
      [a[0] + across, a[1] + up],
    ];
  });
}

function star(den: Alcove, at: Spot, size: number) {
  const slim = size * 0.2;
  const ray = (x: number, z: number): Spot[] => [
    [x, 0, 0],
    [0, 0, z],
    [-x, 0, 0],
    [0, 0, -z],
  ];
  den.glow(quads([ray(size, slim), ray(slim, size)]), 0xffe2a0, 1.25, at);
}

export function shellOf(den: Alcove, deck: Deck) {
  for (const side of [1, -1]) {
    wall(den, deck, side);
    curtains(den, deck, side);
  }
  [lowerDeck, upperDeck, topDeck][deck](den);
}

export const CAB_NOSE = 3.95;
export function cabWalls(den: Alcove) {
  const bend = CAB_NOSE - CORNER;
  const along: Span = [BULKHEAD + 0.02, bend];
  const at = (y: number) => [WALL, y] as const;
  const tall = LEDGE - LOWER.floor;
  for (const side of [1, -1]) {
    strip(den.kit, side, [at(LEDGE), at(LOWER_LIGHT[0])], along, CAB);
    strip(den.kit, side, [at(LOWER.floor), at(LEDGE)], [ARCH_END, bend], CAB);
    den.board(
      [WALL - ARCH_IN, tall, ARCH_END - along[0]],
      CAB.colour,
      [(side * (WALL + ARCH_IN)) / 2, LOWER.floor + tall / 2, (ARCH_END + along[0]) / 2],
      HONEY,
      side > 0 ? 'urb' : 'ulb'
    );
    pierced(den, side, along, [CAB_PANE], LOWER_LIGHT, CAB);
    strip(den.kit, side, [at(LOWER_LIGHT[1]), at(LOWER.ceiling)], along, CAB);
  }
  const nose = WALL - CORNER;
  const y = LOWER.floor + 0.006;
  const planks = [
    level([ARCH_IN, along[0]], [ARCH_IN, ARCH_END], y),
    level([WALL, ARCH_END], [WALL, bend], y),
    level([WALL, bend], [nose, CAB_NOSE], y),
  ];
  den.shape(quads(planks), 0x6a4a2e, undefined, PLANKS);
  under(den, [-WALL, WALL, ...along], LOWER.ceiling, 0xc9ab78);
  const front = level([WALL, bend], [nose, CAB_NOSE], LOWER.ceiling);
  den.shape(quads([front.reverse()]), 0xc9ab78, undefined, PLANKS);
  const ahead: Paint = { colour: CAB.colour, ...JOINERY };
  crosswall(den, CAB_NOSE, [-nose, nose], [LOWER.floor, LOWER.ceiling], [1.34, 2.06], ahead, END_PANES);
  const both = [
    [1, CAB_NOSE, 1],
    [-1, CAB_NOSE, 1],
  ] as const;
  corners(den, [LOWER.floor, LOWER.ceiling], both, CAB);
}
