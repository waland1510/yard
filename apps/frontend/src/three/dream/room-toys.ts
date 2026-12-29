import * as THREE from 'three';
import { lathed } from '../lathe';
import type { Span } from '../saloon-kit';
import type { Spot, TubeKit } from '../tube-light';
import {
  CLOTH,
  type Drape,
  drape,
  type Look,
  PLASTIC,
  type Place,
  plump,
  puffyHeart,
  SILVER,
  SUGAR,
  slab,
  type Tile,
  tiles,
  tufted,
} from './room-kit';
import { type DreamPrint, dreamPrints } from './room-prints';

const SHINY: Look = { gloss: 0.75 };

interface Area {
  along: Span;
  up: Span;
}

const cuts = ([from, to]: Span, size: number, extra: readonly number[]) => {
  const all = [from, to, ...extra];
  for (let at = from + size; at < to; at += size) all.push(at);
  return all
    .filter((at) => at >= from && at <= to)
    .sort((a, b) => a - b)
    .filter((at, i, sorted) => i === 0 || at - sorted[i - 1] > 1e-4);
};

export function papered(
  name: DreamPrint,
  [wide, tall]: readonly [number, number],
  at: Place,
  { along, up }: Area,
  holes: readonly Area[] = []
) {
  const columns = cuts(
    along,
    wide,
    holes.flatMap((hole) => [...hole.along])
  );
  const rows = cuts(
    up,
    tall,
    holes.flatMap((hole) => [...hole.up])
  );
  const [position, uv, index]: number[][] = [[], [], []];
  for (let j = 0; j + 1 < rows.length; j++)
    for (let i = 0; i + 1 < columns.length; i++) {
      const [a0, a1, b0, b1] = [columns[i], columns[i + 1], rows[j], rows[j + 1]];
      const [a, b] = [(a0 + a1) / 2, (b0 + b1) / 2];
      if (holes.some((hole) => a > hole.along[0] && a < hole.along[1] && b > hole.up[0] && b < hole.up[1])) continue;
      const [column, row] = [Math.floor((a - along[0]) / wide), Math.floor((b - up[0]) / tall)];
      const base = position.length / 3;
      for (const [p, q] of [
        [a0, b0],
        [a1, b0],
        [a1, b1],
        [a0, b1],
      ]) {
        position.push(...at(p, q));
        uv.push((p - along[0]) / wide - column, (q - up[0]) / tall - row);
      }
      index.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  made.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  made.setIndex(index);
  made.computeVertexNormals();
  return dreamPrints.printed(made, name);
}

export function hung(name: DreamPrint, [x, y, z]: Spot, turn = 0, lean = 0, size = 1) {
  return dreamPrints.printSheet(name).scale(size, size, size).rotateX(lean).rotateY(turn).translate(x, y, z);
}

export function printedDrape(name: DreamPrint, shape: Drape, turn: number, at: Spot, fine: boolean) {
  const made = dreamPrints.printed(drape(shape, fine ? 11 : 8, 3), name);
  made.deleteAttribute('color');
  return made.rotateY(turn).translate(...at);
}

interface Hanging extends Area {
  side: number;
  x: number;
  hem?: number;
  tie?: number;
}

export function sideCurtains(
  name: DreamPrint,
  { side, x, along, up, hem = up[0] - 0.08, tie = 0.42 }: Hanging,
  fine: boolean
) {
  const [turn, half] = [(-side * Math.PI) / 2, (along[1] - along[0]) / 2 + 0.05];
  return [
    { from: along[0] - 0.05, to: along[0] - 0.05 + half },
    { from: along[1] + 0.05, to: along[1] + 0.05 - half },
  ].map(({ from, to }) =>
    printedDrape(name, { from: side * from, to: side * to, hem, top: up[1] + 0.06, tie }, turn, [side * x, 0, 0], fine)
  );
}

export function curtainRail(
  kit: TubeKit,
  { side, x, along, up, hem = up[0] - 0.08, tie = 0.42 }: Hanging,
  frill: number,
  fine: boolean
) {
  const [from, to, top] = [along[0] - 0.09, along[1] + 0.09, up[1] + 0.07];
  const at = side * x;
  kit.pipe(
    [
      [at, top, from],
      [at, top, to],
    ],
    0.011,
    SUGAR.pearl,
    PLASTIC,
    4
  );
  const folds = Math.max(3, Math.round((to - from) / 0.13));
  const made = drape(
    { from: side * from, to: side * to, hem: top - 0.13, top: top + 0.015, folds, deep: 0.04 },
    folds * 4,
    1,
    [side > 0 ? 0 : 1]
  );
  kit.shape(made, frill, [at - side * 0.062, 0, 0], CLOTH, [0, (-side * Math.PI) / 2, 0]);
  slab(kit, [0.1, 0.026, to - from + 0.03], frill, [at - side * 0.036, top + 0.022, (from + to) / 2], CLOTH, 0.006);
  if (!fine) return;
  const knot = hem + (up[1] + 0.06 - hem) * tie;
  for (const z of [along[0] - 0.02, along[1] + 0.02])
    kit.shape(puffyHeart(0.075, 0.03, 10, 1, false), SUGAR.hot, [at - side * 0.035, knot, z], PLASTIC, [
      0,
      (-side * Math.PI) / 2,
      0,
    ]);
  for (const z of [from, to]) kit.shape(new THREE.OctahedronGeometry(0.024), SUGAR.gold, [at, top, z], SHINY);
}

export function teddy(kit: TubeKit, [x, y, z]: Spot, size: number, colour: number, turn = 0, bow: number = SUGAR.hot) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const put = (dx: number, dy: number, dz: number): Spot => [
    x + (dx * c + dz * s) * size,
    y + dy * size,
    z + (dz * c - dx * s) * size,
  ];
  const ball = (tone: number, at: Spot, half: Spot) =>
    kit.shape(new THREE.SphereGeometry(size, 7, 4), tone, put(...at), CLOTH, [0, turn, 0], half);
  const pale = SUGAR.pearl;
  ball(colour, [0, 0.46, 0], [0.44, 0.48, 0.38]);
  ball(pale, [0, 0.46, 0.1], [0.3, 0.34, 0.32]);
  ball(colour, [0, 1.16, 0.04], [0.42, 0.38, 0.37]);
  ball(pale, [0, 1.07, 0.32], [0.18, 0.14, 0.14]);
  const dot = (tone: number, at: Spot, half: number) =>
    kit.shape(new THREE.OctahedronGeometry(half * size), tone, put(...at), SHINY, [0, turn, 0]);
  dot(0x5a2a44, [0, 1.13, 0.45], 0.07);
  for (const side of [1, -1]) {
    ball(colour, [side * 0.31, 1.47, 0], [0.15, 0.15, 0.08]);
    ball(pale, [side * 0.31, 1.46, 0.05], [0.09, 0.09, 0.05]);
    dot(0x33162a, [side * 0.15, 1.24, 0.35], 0.055);
    ball(colour, [side * 0.47, 0.62, 0.16], [0.14, 0.28, 0.14]);
    ball(colour, [side * 0.3, 0.17, 0.42], [0.18, 0.17, 0.32]);
    ball(pale, [side * 0.31, 0.18, 0.72], [0.11, 0.11, 0.05]);
    kit.shape(puffyHeart(0.3 * size, 0.14 * size, 8, 1, false), bow, put(side * 0.13, 0.84, 0.33), PLASTIC, [
      0,
      turn,
      side * Math.PI * 0.5,
    ]);
  }
}

const FROCK = [
  [0.17, 0],
  [0.166, 0.02],
  [0.112, 0.27],
  [0.064, 0.39],
  [0.09, 0.51],
  [0.08, 0.59],
  [0.02, 0.62],
] as const;

export function frock(kit: TubeKit, [x, y, z]: Spot, colour: number, sash: number, long = 1) {
  const down = 0.62 * long;
  kit.shape(lathed(FROCK, 10), colour, [x, y - 0.08 - down, z], CLOTH, undefined, [1, long, 0.36]);
  kit.shape(
    lathed(
      [
        [0.071, 0.366],
        [0.071, 0.412],
      ],
      8
    ),
    sash,
    [x, y - 0.08 - down, z],
    PLASTIC,
    undefined,
    [1, long, 0.4]
  );
  kit.pipe(
    [
      [x, y - 0.09, z],
      [x, y + 0.012, z],
    ],
    0.004,
    SUGAR.silver,
    SILVER,
    3
  );
}

export function heels(kit: TubeKit, [x, y, z]: Spot, colour: number, turn = 0) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  for (const side of [-0.035, 0.035]) {
    const put = (dy: number, dz: number): Spot => [x + side * c + dz * s, y + dy, z + dz * c - side * s];
    kit.pipe(
      [put(0.085, -0.075), put(0.078, -0.035), put(0.018, 0.035), put(0.011, 0.085)],
      0.017,
      colour,
      SHINY,
      5,
      1
    );
    kit.pipe([put(0.08, -0.078), put(0, -0.082)], 0.0065, colour, SHINY, 3);
    kit.shape(new THREE.SphereGeometry(0.024, 6, 4), colour, put(0.021, 0.068), SHINY, [0, turn, 0], [1, 0.85, 1.5]);
  }
}

export function handbag(kit: TubeKit, [x, y, z]: Spot, colour: number, turn = 0, size = 1) {
  const [w, h] = [0.24 * size, 0.17 * size];
  slab(kit, [w, h, 0.09 * size], colour, [x, y + h / 2, z], SHINY, 0.03, [0, turn, 0]);
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  kit.pipe(
    [-0.36, -0.3, 0, 0.3, 0.36].map((share, i): Spot => {
      const high = [0, 0.55, 0.85, 0.55, 0][i];
      return [x + share * w * c, y + h * (0.98 + high), z - share * w * s];
    }),
    0.008 * size,
    SUGAR.gold,
    SILVER,
    4,
    1
  );
  const off = 0.047 * size;
  kit.shape(puffyHeart(0.06 * size, 0.02, 12, 2, false), SUGAR.gold, [x + off * s, y + h * 0.62, z + off * c], SHINY, [
    0,
    turn,
    0,
  ]);
}

export function hatBox(kit: TubeKit, [x, y, z]: Spot, radius: number, tall: number, colour: number, ribbon: number) {
  kit.shape(new THREE.CylinderGeometry(radius, radius, tall, 14, 1, true), colour, [x, y + tall / 2, z], PLASTIC);
  kit.shape(
    new THREE.CylinderGeometry(radius * 1.04, radius * 1.04, tall * 0.26, 14),
    ribbon,
    [x, y + tall * 0.9, z],
    PLASTIC
  );
  for (const turn of [0, Math.PI / 2])
    kit.box([radius * 2.1, tall * 1.05, 0.02], ribbon, [x, y + tall * 0.53, z], PLASTIC, [0, turn + 0.5, 0]);
  for (const side of [1, -1])
    kit.shape(puffyHeart(0.08, 0.03, 8, 1), ribbon, [x + side * 0.03, y + tall * 1.12, z], PLASTIC, [
      0,
      0.5,
      side * 1.4,
    ]);
}

const ICINGS = [SUGAR.rose, SUGAR.aqua, SUGAR.lemon, SUGAR.lilac, SUGAR.pearl] as const;

function cupcake(kit: TubeKit, [x, y, z]: Spot, which: number, size = 1) {
  const icing = ICINGS[which % ICINGS.length];
  const paper = ICINGS[(which + 2) % ICINGS.length];
  const by: Spot = [size, size, size];
  kit.shape(
    lathed(
      [
        [0.02, 0],
        [0.03, 0.036],
      ],
      8
    ),
    paper,
    [x, y, z],
    PLASTIC,
    undefined,
    by
  );
  kit.shape(
    lathed(
      [
        [0.034, 0.034],
        [0.036, 0.047],
        [0.024, 0.06],
        [0.024, 0.069],
        [0, 0.092],
      ],
      8
    ),
    icing,
    [x, y, z],
    PLASTIC,
    undefined,
    by
  );
  kit.shape(new THREE.OctahedronGeometry(0.011 * size), SUGAR.hot, [x, y + 0.094 * size, z], SHINY);
}

export function cakeStand(kit: TubeKit, [x, y, z]: Spot, fine: boolean) {
  const plate = (radius: number, up: number) =>
    kit.shape(new THREE.CylinderGeometry(radius, radius * 0.94, 0.009, 12), SUGAR.pearl, [x, y + up, z], SHINY);
  plate(0.05, 0.006);
  plate(0.13, 0.05);
  plate(0.085, 0.19);
  kit.pipe(
    [
      [x, y, z],
      [x, y + 0.33, z],
    ],
    0.006,
    SUGAR.gold,
    SILVER,
    6
  );
  kit.shape(puffyHeart(0.06, 0.02, 10, 1), SUGAR.hot, [x, y + 0.35, z], SHINY);
  const ring = (count: number, radius: number, up: number, first: number) => {
    for (let i = 0; i < count; i++) {
      const turn = (i / count) * Math.PI * 2 + up * 4;
      cupcake(kit, [x + Math.cos(turn) * radius, y + up, z + Math.sin(turn) * radius], first + i);
    }
  };
  ring(fine ? 5 : 3, 0.09, 0.055, 0);
  if (fine) ring(2, 0.045, 0.195, 2);
}

const CUP = [
  [0.017, 0],
  [0.02, 0.006],
  [0.034, 0.024],
  [0.039, 0.05],
] as const;

export function teacup(kit: TubeKit, [x, y, z]: Spot, colour: number, turn = 0) {
  kit.shape(
    lathed(
      [
        [0.03, 0],
        [0.062, 0.01],
      ],
      10
    ),
    SUGAR.pearl,
    [x, y, z],
    SHINY
  );
  kit.shape(lathed(CUP, 8), colour, [x, y + 0.005, z], SHINY);
  kit.shape(new THREE.CircleGeometry(0.036, 8), 0xb8683f, [x, y + 0.046, z], { gloss: 0.8 }, [-Math.PI / 2, 0, 0]);
  const at: Spot = [x + Math.cos(turn) * 0.045, y + 0.032, z - Math.sin(turn) * 0.045];
  kit.shape(new THREE.TorusGeometry(0.014, 0.004, 3, 7), colour, at, SHINY, [0, turn, 0]);
}

export function kettle(kit: TubeKit, [x, y, z]: Spot, colour: number, turn = 0) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const put = (across: number, up: number): Spot => [x + across * c, y + up, z - across * s];
  kit.shape(
    lathed(
      [
        [0.088, 0],
        [0.102, 0.03],
        [0.095, 0.09],
        [0.052, 0.135],
        [0, 0.146],
      ],
      12
    ),
    colour,
    [x, y, z],
    SHINY
  );
  kit.shape(new THREE.SphereGeometry(0.016, 6, 4), SUGAR.pearl, [x, y + 0.158, z], SHINY);
  kit.pipe([put(0.085, 0.05), put(0.13, 0.075), put(0.158, 0.135)], 0.014, colour, SHINY, 6, 2);
  kit.pipe([put(-0.06, 0.12), put(-0.055, 0.19), put(0.055, 0.19), put(0.06, 0.12)], 0.009, SUGAR.pearl, SHINY, 5, 2);
}

export function posy(kit: TubeKit, [x, y, z]: Spot, colour: number, fine: boolean, size = 1) {
  const by: Spot = [size, size, size];
  kit.shape(
    lathed(
      [
        [0.03, 0],
        [0.044, 0.03],
        [0.03, 0.085],
        [0.038, 0.11],
      ],
      8
    ),
    colour,
    [x, y, z],
    SHINY,
    undefined,
    by
  );
  const inks = [SUGAR.hot, SUGAR.pearl, SUGAR.lemon, SUGAR.rose, SUGAR.lilac];
  const petals: Tile[] = [];
  for (let i = 0; i < (fine ? 5 : 3); i++) {
    const turn = i * 2.4;
    const [out, up] = [(i ? 0.05 : 0) * size, (0.215 - (i % 3) * 0.028) * size];
    const head: Spot = [x + Math.cos(turn) * out, y + up, z + Math.sin(turn) * out];
    kit.pipe([[x, y + 0.08 * size, z], head], 0.003 * size, 0x4fa06a, CLOTH, 3);
    const tip = (angle: number, far: number, high: number): Spot => [
      head[0] + Math.cos(angle) * far * size,
      head[1] + high * size,
      head[2] + Math.sin(angle) * far * size,
    ];
    for (let k = 0; k < 6; k++) {
      const angle = (k / 6) * Math.PI * 2;
      petals.push({
        corners: [head, tip(angle - 0.44, 0.026, 0.008), tip(angle, 0.04, 0.002), tip(angle + 0.44, 0.026, 0.008)],
        colour: inks[i],
        tones: [0.7, 1, 1.05, 1],
      });
    }
    kit.shape(
      new THREE.OctahedronGeometry(0.013 * size),
      SUGAR.lemon,
      [head[0], head[1] + 0.006 * size, head[2]],
      PLASTIC
    );
  }
  tiles(kit, petals, CLOTH);
}

export function heartWheel(kit: TubeKit, at: Spot, radius: number, tilt: number, colour: number, fine: boolean) {
  kit.shape(new THREE.TorusGeometry(radius, 0.017, fine ? 5 : 4, fine ? 22 : 14), colour, at, SHINY, [tilt, 0, 0]);
  for (const turn of [0.35, Math.PI - 0.35, -Math.PI / 2]) {
    const spoke = new THREE.BoxGeometry(radius, 0.022, 0.012).translate(radius / 2, 0, 0).rotateZ(turn);
    kit.shape(spoke, SUGAR.silver, at, SILVER, [tilt, 0, 0]);
  }
  kit.shape(puffyHeart(radius * 0.78, 0.045, 14, 2, false), SUGAR.hot, at, SHINY, [tilt, 0, 0]);
}

/** Has no back, so it must lean on something. */
export function cushion(kit: TubeKit, at: Spot, size: number, colour: number, turn: Spot, look = CLOTH) {
  kit.shape(plump(size, size, size * 0.42, 6, false), colour, at, look, turn);
}

interface Couch {
  from: number;
  to: number;
  front: number;
  back: number;
  wall: number;
  floor: number;
  seat: number;
}

export function couch(kit: TubeKit, { from, to, front, back, wall, floor, seat }: Couch, fine: boolean) {
  const [inner, outer] = [from + 0.16, to - 0.02];
  const [long, middle] = [outer - inner, (inner + outer) / 2];
  const [low, high] = [floor + seat, floor + seat + 0.53];
  const [base, all] = [(front + wall) / 2, (from + to) / 2];
  slab(kit, [wall - front - 0.02, 0.24, to - from], SUGAR.hot, [base, floor + 0.15, all], CLOTH, 0.03);
  kit.box([0.012, 0.045, to - from], SUGAR.gold, [front + 0.01, floor + 0.03, all], SILVER);
  const places = Math.round(long / 0.72);
  for (let i = 0; i < places; i++) {
    const at = inner + ((i + 0.5) * long) / places;
    const size: Spot = [back - front + 0.06, 0.19, long / places - 0.012];
    slab(kit, size, SUGAR.rose, [(front + back) / 2, low - 0.095, at], CLOTH, 0.055);
  }
  const buttons = [Math.round(long / 0.28), 2] as const;
  const pad = tufted(long + 0.04, 0.56, 0.075, buttons, fine ? 4 : 2);
  kit.shape(pad, SUGAR.rose, [back, low + 0.24, middle], CLOTH, [0, -Math.PI / 2, 0]);
  const behind: Spot = [(back + wall) / 2 + 0.02, low + 0.2, middle];
  slab(kit, [wall - back + 0.04, 0.62, long + 0.04], SUGAR.hot, behind, CLOTH, 0.04);
  const roll = (a: Spot, b: Spot, thick: number, sides: number) =>
    kit.pipe([a, b], thick, SUGAR.hot, CLOTH, fine ? sides : 5);
  roll([back - 0.01, high, inner - 0.02], [back - 0.01, high, outer + 0.02], 0.045, 10);

  const [arm, z] = [floor + 0.6, from + 0.08];
  const side: Spot = [(front + back) / 2, (arm + floor) / 2, z];
  slab(kit, [back - front + 0.1, arm - floor - 0.06, 0.14], SUGAR.hot, side, CLOTH, 0.03);
  roll([front - 0.03, arm, z], [back + 0.04, arm, z], 0.082, 12);
  const facing: Spot = [0, -Math.PI / 2, 0];
  kit.shape(new THREE.CircleGeometry(0.082, 12), SUGAR.rose, [front - 0.031, arm, z], CLOTH, facing);
  kit.shape(puffyHeart(0.09, 0.03, 12, 1, false), SUGAR.gold, [front - 0.034, arm, z], SHINY, facing);
}

const BOTTLE = [
  [0.034, 0],
  [0.036, 0.01],
  [0.036, 0.12],
  [0.014, 0.17],
  [0.013, 0.22],
  [0, 0.222],
] as const;

export function bottle(kit: TubeKit, [x, y, z]: Spot, colour: number, tall = 1) {
  const by: Spot = [1, tall, 1];
  kit.shape(lathed(BOTTLE, 8), colour, [x, y, z], SHINY, undefined, by);
  kit.shape(new THREE.CylinderGeometry(0.037, 0.037, 0.05, 8, 1, true), SUGAR.pearl, [x, y + 0.07 * tall, z], PLASTIC);
}

const CONE = [
  [0.004, 0.075],
  [0.045, 0.13],
] as const;

export function cocktail(kit: TubeKit, [x, y, z]: Spot, drink: number, shade: number, turn = 0) {
  kit.shape(
    lathed(
      [
        [0.028, 0.004],
        [0, 0.006],
      ],
      9
    ),
    SUGAR.pearl,
    [x, y, z],
    SHINY
  );
  kit.pipe(
    [
      [x, y, z],
      [x, y + 0.08, z],
    ],
    0.004,
    SUGAR.pearl,
    SHINY,
    4
  );
  kit.shape(lathed(CONE, 9), drink, [x, y, z], SHINY);
  kit.shape(new THREE.CircleGeometry(0.042, 9), drink, [x, y + 0.124, z], SHINY, [-Math.PI / 2, 0, 0]);
  const [dx, dz] = [Math.cos(turn) * 0.05, Math.sin(turn) * 0.05];
  kit.pipe(
    [
      [x, y + 0.1, z],
      [x + dx, y + 0.185, z + dz],
    ],
    0.0025,
    SUGAR.gold,
    PLASTIC,
    3
  );
  const lean: Spot = [Math.sin(turn) * 0.45, 0, -Math.cos(turn) * 0.45];
  kit.shape(new THREE.ConeGeometry(0.042, 0.022, 8, 1, true), shade, [x + dx, y + 0.185, z + dz], CLOTH, lean);
}

export function stool(kit: TubeKit, [x, y, z]: Spot, high: number, colour: number) {
  kit.shape(new THREE.CylinderGeometry(0.11, 0.15, 0.02, 12), SUGAR.silver, [x, y + 0.01, z], SILVER);
  kit.pipe(
    [
      [x, y, z],
      [x, y + high - 0.07, z],
    ],
    0.022,
    SUGAR.silver,
    SILVER,
    7
  );
  const seat = [
    [0.13, high - 0.08],
    [0.15, high - 0.05],
    [0.145, high - 0.015],
    [0, high],
  ] as const;
  kit.shape(lathed(seat, 14), colour, [x, y, z], SHINY);
}

export function flamingo(kit: TubeKit, [x, y, z]: Spot, size: number, turn = 0) {
  const [c, s] = [Math.cos(turn) * size, Math.sin(turn) * size];
  const put = (dx: number, dy: number, dz: number): Spot => [x + dx * c + dz * s, y + dy * size, z + dz * c - dx * s];
  const ring = new THREE.TorusGeometry(0.3, 0.1, 7, 18).rotateX(Math.PI / 2);
  kit.shape(ring, SUGAR.rose, put(0, 0.1, 0), SHINY, [0, turn, 0], [size, size, size]);
  const neck = [
    [0.1, 0.3],
    [0.28, 0.42],
    [0.46, 0.4],
    [0.62, 0.3],
    [0.74, 0.31],
    [0.78, 0.4],
  ] as const;
  kit.pipe(
    neck.map(([up, ahead]) => put(0, up, ahead)),
    0.055 * size,
    SUGAR.rose,
    SHINY,
    7
  );
  const ball = (colour: number, at: Spot, half: Spot) =>
    kit.shape(new THREE.SphereGeometry(size, 8, 6), colour, at, SHINY, [0, turn, 0], half);
  ball(SUGAR.rose, put(0, 0.77, 0.42), [0.075, 0.075, 0.085]);
  ball(SUGAR.pearl, put(0, 0.735, 0.51), [0.036, 0.035, 0.05]);
  ball(0x2b1022, put(0, 0.7, 0.545), [0.026, 0.045, 0.026]);
  for (const side of [1, -1]) {
    ball(0x2b1022, put(side * 0.066, 0.79, 0.445), [0.012, 0.016, 0.016]);
    const wing = puffyHeart(0.3 * size, 0.1 * size, 12, 1, false);
    kit.shape(wing, SUGAR.hot, put(side * 0.4, 0.14, -0.02), SHINY, [0, turn + side * (Math.PI / 2), 0]);
  }
  kit.shape(puffyHeart(0.26 * size, 0.14 * size, 12, 1), SUGAR.hot, put(0, 0.24, -0.38), SHINY, [-0.5, turn, 0]);
}

interface Fit {
  wide: number;
  ears: readonly [number, number];
}

export function heartShades(kit: TubeKit, [x, y, z]: Spot, { wide, ears }: Fit, turn = 0, colour: number = SUGAR.hot) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const put = (dx: number, dy: number, dz: number): Spot => [x + dx * c + dz * s, y + dy, z + dz * c - dx * s];
  const [lens, wrap] = [wide * 1.1, 0.34];
  const [out, back] = [lens * 0.5 * Math.cos(wrap), lens * 0.5 * Math.sin(wrap)];
  for (const side of [1, -1]) {
    const at = put(side * wide * 0.54, 0, -back * 0.5);
    const facing: Spot = [0, turn + side * wrap, 0];
    kit.shape(puffyHeart(lens, lens * 0.2, 14, 1), colour, at, SHINY, facing);
    kit.shape(puffyHeart(lens * 0.74, lens * 0.27, 14, 1), 0x4a1838, at, { gloss: 1 }, facing);
    const arm = [
      put(side * (wide * 0.54 + out * 0.96), wide * 0.1, -back * 1.5),
      put(side * ears[0], wide * 0.12, -ears[1]),
      put(side * ears[0], -wide * 0.2, -ears[1] - wide * 0.24),
    ];
    kit.pipe(arm, wide * 0.085, colour, SHINY, 5, 2);
  }
  kit.pipe([put(-wide * 0.14, wide * 0.14, 0), put(wide * 0.14, wide * 0.14, 0)], wide * 0.085, colour, SHINY, 5);
}

export function poodle(kit: TubeKit, [x, y, z]: Spot, size: number, turn = 0, coat: number = SUGAR.rose) {
  const [c, s] = [Math.cos(turn) * size, Math.sin(turn) * size];
  const put = (dx: number, dy: number, dz: number): Spot => [x + dx * c + dz * s, y + dy * size, z + dz * c - dx * s];
  const ball = (colour: number, at: Spot, half: Spot, look = CLOTH) =>
    kit.shape(new THREE.SphereGeometry(size, 8, 5), colour, put(...at), look, [0, turn, 0], half);
  const skin = SUGAR.petal;
  ball(coat, [0, 0.13, -0.03], [0.11, 0.13, 0.13]);
  ball(coat, [0, 0.24, 0.05], [0.1, 0.11, 0.095]);
  for (const side of [1, -1]) {
    kit.pipe([put(side * 0.05, 0.2, 0.11), put(side * 0.052, 0.04, 0.14)], 0.02 * size, skin, CLOTH, 6);
    ball(coat, [side * 0.052, 0.045, 0.14], [0.042, 0.036, 0.042]);
    ball(skin, [side * 0.052, 0.012, 0.165], [0.026, 0.018, 0.034]);
    ball(coat, [side * 0.1, 0.06, 0.03], [0.05, 0.065, 0.09]);
    ball(coat, [side * 0.078, 0.4, 0.075], [0.034, 0.085, 0.046]);
  }
  kit.pipe([put(0, 0.27, 0.06), put(0, 0.38, 0.09)], 0.042 * size, skin, CLOTH, 7);
  ball(skin, [0, 0.42, 0.105], [0.058, 0.058, 0.066]);
  ball(skin, [0, 0.4, 0.17], [0.028, 0.026, 0.055]);
  ball(0x2b1022, [0, 0.41, 0.224], [0.013, 0.01, 0.01], SHINY);
  ball(coat, [0, 0.505, 0.075], [0.085, 0.07, 0.075]);
  kit.pipe([put(0, 0.12, -0.13), put(0, 0.26, -0.21)], 0.014 * size, skin, CLOTH, 5);
  ball(coat, [0, 0.29, -0.22], [0.045, 0.045, 0.045]);
  const collar = new THREE.TorusGeometry(0.047, 0.012, 5, 12).rotateX(Math.PI / 2 - 0.25);
  kit.shape(collar, SUGAR.gold, put(0, 0.33, 0.075), SHINY, [0, turn, 0], [size, size, size]);
  kit.shape(puffyHeart(0.045 * size, 0.016 * size, 10, 1, false), SUGAR.hot, put(0, 0.295, 0.142), SHINY, [0, turn, 0]);
  heartShades(kit, put(0, 0.432, 0.166), { wide: 0.062 * size, ears: [0.068 * size, 0.07 * size] }, turn);
}
