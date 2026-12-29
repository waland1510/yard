import * as THREE from 'three';
import { lathed } from '../lathe';
import type { Spot } from '../tube-light';
import { Dealer, openBook, pile, shelfOfBooks } from './room-library-books';
import { CUPS, cup } from './room-library-cups';
import { type Alcove, burnished, CLOTH, COPPER, HONEY, LACQUER, TONES } from './room-library-kit';
import { CHAIRS, DECKS, MAP_TABLE, TABLE, TROLLEY, TROLLEYS, WALL } from './room-library-plan';
import { SIZES } from './room-library-prints';
import { alongWall, cushion, facingWall } from './room-library-seats';
import { quads } from './room-nook';

const { floor: FLOOR } = DECKS[1];

export const FALLING: Spot = [TROLLEYS[0].x, FLOOR + 0.8, TROLLEYS[0].z - 0.115];

export const FOLDED = { turn: Math.PI / 2 - 0.03, apart: 0.021 };

const END: readonly (readonly [x: number, y: number])[] = [
  [-0.17, 0.09],
  [0.17, 0.09],
  [0.17, 0.7],
  [0.145, 0.8],
  [0.085, 0.862],
  [0.04, 0.85],
  [0, 0.81],
  [-0.04, 0.85],
  [-0.085, 0.862],
  [-0.145, 0.8],
  [-0.17, 0.7],
];

function trolley(den: Alcove, i: number, part: number) {
  const { x, z, long } = TROLLEYS[i];
  const side = x > 0 ? 1 : -1;
  const { deep } = TROLLEY;
  den.loose(part, () => {
    const here = den.at([x, FLOOR, z], (-side * Math.PI) / 2);
    const half = long / 2;
    const outline = new THREE.Shape(END.map(([a, b]) => new THREE.Vector2(a, b)));
    for (const end of [-1, 1]) {
      here.shape(new THREE.ShapeGeometry(outline), TONES.moss, [end * half, 0, 0], LACQUER, [0, Math.PI / 2, 0]);
      const board = here.at([end * (half + 0.004), 0.6, 0], (end * Math.PI) / 2);
      for (const way of [1, -1] as const)
        board.wing(i ? 'dusk' : 'ember', [way * 0.004, 0, 0], 0.13, way, { scallops: 0 });
      for (const across of [-1, 1]) {
        const wheel = new THREE.CylinderGeometry(0.044, 0.044, 0.02, here.fine ? 7 : 5).rotateX(Math.PI / 2);
        here.shape(wheel, TONES.copper, [end * (half - 0.07), 0.046, across * (deep / 2 - 0.035)], COPPER);
      }
    }
    for (const y of [0.1, 0.45, 0.78]) {
      here.board([long, 0.02, deep], TONES.moss, [0, y, 0], LACQUER, 'lrf');
      here.board([long, 0.03, 0.012], TONES.honey, [0, y + 0.008, deep / 2], HONEY, 'lr');
    }
    here.pipe(
      [
        [-half - 0.006, 0.74, -0.1],
        [-half - 0.07, 0.8, -0.1],
        [-half - 0.07, 0.8, 0.1],
        [-half - 0.006, 0.74, 0.1],
      ],
      0.009,
      TONES.copper,
      COPPER,
      5,
      1
    );
    const dealer = new Dealer(20 + i * 44);
    const row = { from: -half + 0.012, to: half - 0.012, z: deep / 2 - 0.012, room: 0.3 };
    shelfOfBooks(here, dealer, { ...row, y: 0.11, filling: 'pile', seed: 3 + i });
    shelfOfBooks(here, dealer, { ...row, y: 0.46, filling: 'lean', seed: 8 + i });
    if (i === 0) shelfOfBooks(here, dealer, { ...row, y: 0.79, from: 0.066, filling: 'full', seed: 6, free: true });
    else pile(here, dealer, [-0.08, 0.79, 0.12], 4, 31, { cover: 'tuesday', back: true });
  });
}

function fallingBook(den: Alcove, halves: number) {
  const [x, y, z] = FALLING;
  const [wide, tall] = SIZES.pages;
  const half = wide / 2 - 0.02;
  for (const [i, way] of [1, -1].entries())
    den.loose(halves + i, () => {
      const here = den.at([x, y, z], -Math.PI / 2);
      const [a, b] = way > 0 ? [0.002, half] : [-half, -0.002];
      const leaf = (high: number): [Spot, Spot, Spot, Spot] => [
        [a, high, tall / 2 - 0.006],
        [b, high, tall / 2 - 0.006],
        [b, high, -tall / 2 + 0.006],
        [a, high, -tall / 2 + 0.006],
      ];
      here.quad('pages', leaf(0.018), way > 0 ? [0.5, 0, 1, 1] : [0, 0, 0.5, 1]);
      here.board([half - 0.004, 0.014, tall - 0.014], 0xdac9a0, [(a + b) / 2, 0.0105, 0], { gloss: 0.1 }, 'tu');
      here.box([half + 0.008, 0.005, tall], TONES.rust, [(a + b) / 2 + way * 0.003, 0.0025, 0], CLOTH);
    });
}

function mapTable(den: Alcove) {
  const { x, z0, z1, high } = MAP_TABLE;
  const here = facingWall(den, -1);
  const [from, to] = [alongWall(-1, z1), alongWall(-1, z0)];
  const [middle, long, deep] = [(from + to) / 2, to - from, WALL - x];
  const top = FLOOR + high;
  here.board([long, 0.03, deep], TONES.honey, [middle, top - 0.015, deep / 2], HONEY, 'b');
  here.board([long - 0.04, 0.1, 0.02], TONES.moss, [middle, top - 0.08, deep - 0.04], LACQUER, 'tlr');
  for (const end of [from + 0.045, to - 0.045])
    here.board([0.05, high - 0.03, 0.05], TONES.moss, [end, FLOOR + (high - 0.03) / 2, deep - 0.055], LACQUER, 'tu');
  here.board([long - 0.04, 0.02, deep - 0.06], TONES.oak, [middle, FLOOR + 0.2, deep / 2 - 0.01], HONEY, 'ub');
  here.card('maps', [middle, top - 0.082, deep - 0.027], undefined, 1);
  const sides = here.fine ? 6 : 4;
  const inks = [TONES.paper, 0xd9c08a, TONES.linen, 0xc9a56c, TONES.ochre, TONES.linen];
  for (const [i, ink] of inks.entries()) {
    const second = i > 3;
    const at: Spot = [
      middle - 0.27 + (i % 4) * 0.17 + (second ? 0.085 : 0),
      FLOOR + (second ? 0.325 : 0.25),
      deep - 0.05 - (i % 3) * 0.03,
    ];
    const roll = new THREE.CylinderGeometry(0.036, 0.036, 0.42, sides, 1, true).rotateX(Math.PI / 2);
    here.shape(roll, ink, [at[0], at[1], at[2] - 0.21], { gloss: 0.1 });
    here.shape(new THREE.RingGeometry(0.012, 0.036, sides, 1), ink, at, { gloss: 0.1 });
  }

  const [wide, tall] = SIZES.map;
  const [left, share] = [middle - 0.4, 0.74];
  const right = left + wide * share;
  const y = top + 0.003;
  const [near, far] = [deep - 0.035, deep - 0.035 - tall];
  here.quad(
    'map',
    [
      [left, y, near],
      [right, y, near],
      [right, y, far],
      [left, y, far],
    ],
    [0, 0, share, 1]
  );
  const lip = here.at([0, 0, (near + far) / 2]);
  lip.quad(
    'map',
    [
      [right, y, tall / 2],
      [right + 0.03, y + 0.014, tall / 2],
      [right + 0.03, y + 0.014, -tall / 2],
      [right, y, -tall / 2],
    ],
    [share, 0, share + 0.04, 1]
  );
  const roll = new THREE.CylinderGeometry(0.03, 0.03, tall, here.fine ? 8 : 5, 1, true).rotateX(Math.PI / 2);
  lip.shape(roll, 0xd9c08a, [right + 0.034, top + 0.034, 0], { gloss: 0.1 });
  const heavy = burnished(
    lathed(
      [
        [0.03, 0],
        [0.032, 0.012],
        [0.012, 0.022],
        [0.016, 0.04],
        [0, 0.05],
      ],
      here.fine ? 7 : 5
    ),
    TONES.copper
  );
  here.shape(heavy, 0xffffff, [left + 0.05, y, far + 0.05], COPPER);
  cup(here, [left + 0.5, y + 0.002, near - 0.055], CUPS[4], 1.2);
}

const WRAP = 2.05;
function wickerChair(den: Alcove, { x, z }: (typeof CHAIRS)[number], print: 'linen' | 'saffron') {
  const here = den.at([x, FLOOR, z]);
  const columns = here.fine ? 14 : 8;
  const ring = Array.from({ length: columns + 1 }, (_, i) => {
    const share = (i / columns) * 2 - 1;
    const turn = Math.PI + share * WRAP;
    const back = Math.max(0, 1 - Math.abs(share) / 0.62);
    const scallop = here.fine && back > 0 && i % 2 ? 0.035 : 0;
    return { turn, share, high: 0.63 + 0.5 * THREE.MathUtils.smoothstep(back, 0, 0.8) + scallop };
  });
  const at = ({ turn }: { turn: number }, out: number, y: number, lean = 0): Spot => {
    const [w, d] = [0.32 * out, 0.31 * out];
    return [Math.sin(turn) * w, y, Math.cos(turn) * d - lean];
  };
  const lean = (high: number) => 0.05 * Math.max(0, high - 0.6) * 1.6;
  const [wide] = SIZES.wicker;
  const straw = (faces: readonly [Spot, Spot, Spot, Spot], tall: number) =>
    here.quad('wicker', faces, [0, 0, 0.62, Math.min(1, tall / wide / 1.2)]);
  ring.slice(1).forEach((b, i) => {
    const a = ring[i];
    const cuts = [0.06, 0.34, 0.6];
    for (const [k, low] of cuts.entries()) {
      const [ha, hb] = [cuts[k + 1] ?? a.high, cuts[k + 1] ?? b.high];
      straw(
        [at(a, 1, low, lean(low)), at(b, 1, low, lean(low)), at(b, 1, hb, lean(hb)), at(a, 1, ha, lean(ha))],
        Math.max(ha, hb) - low
      );
      if (k === 0) continue;
      straw(
        [
          at(b, 0.93, low, lean(low)),
          at(a, 0.93, low, lean(low)),
          at(a, 0.93, ha, lean(ha)),
          at(b, 0.93, hb, lean(hb)),
        ],
        Math.max(ha, hb) - low
      );
    }
  });
  const rim = ring.slice(1).map((b, i): Spot[] => {
    const a = ring[i];
    return [
      at(a, 1.02, a.high + 0.004, lean(a.high)),
      at(b, 1.02, b.high + 0.004, lean(b.high)),
      at(b, 0.91, b.high + 0.004, lean(b.high)),
      at(a, 0.91, a.high + 0.004, lean(a.high)),
    ];
  });
  const [first, last] = [ring[0], ring[ring.length - 1]];
  const lips = [first, last].map((end): Spot[] => [
    at(end, 0.91, 0.06),
    at(end, 1.02, 0.06),
    at(end, 1.02, end.high + 0.004),
    at(end, 0.91, end.high + 0.004),
  ]);
  here.shape(quads([...rim, ...lips]), TONES.honey, undefined, HONEY);
  const [half, , front] = at(first, 1, 0);
  straw(
    [
      [-half, 0.06, front],
      [half, 0.06, front],
      [half, 0.36, front],
      [-half, 0.36, front],
    ],
    0.3
  );
  const pad = lathed(
    [
      [0.93, 0.33],
      [0.93, 0.41],
      [0.72, 0.445],
      [0, 0.45],
    ],
    columns
  ).scale(0.31, 1, 0.3);
  const { position } = pad.attributes;
  for (let i = 0; i < position.count; i++) position.setZ(i, Math.min(front + 0.022, position.getZ(i)));
  pad.computeVertexNormals();
  here.shape(pad, print === 'linen' ? TONES.ochre : TONES.lilac, undefined, CLOTH);
  cushion(here, print, [0.02, 0.61, -0.16], [-0.24, 0, x > 0 ? 0.1 : -0.12], 0.33);
}

function smallTable(den: Alcove) {
  const { x, z, high, half } = TABLE;
  const here = den.at([x, FLOOR, z]);
  const sides = here.fine ? 12 : 8;
  here.shape(
    burnished(
      lathed(
        [
          [0.13, 0.006],
          [0.11, 0.024],
          [0.018, 0.05],
          [0.016, high - 0.05],
          [0.05, high - 0.024],
        ],
        here.fine ? 7 : 5
      ),
      TONES.copper
    ),
    0xffffff,
    undefined,
    COPPER
  );
  here.shape(new THREE.CylinderGeometry(half, half, 0.024, sides), TONES.honey, [0, high - 0.012, 0], HONEY);
  openBook(here, 'pages', [-0.03, high, -0.02], Math.PI + 0.35, 0.62, TONES.moss);
  cup(here, [0.135, high + 0.002, 0.06], CUPS[0], 0.5);
}

export function readingRoom(den: Alcove, trolleys: number, halves: number) {
  for (const i of TROLLEYS.keys()) trolley(den, i, trolleys + i);
  fallingBook(den, halves);
  mapTable(den);
  CHAIRS.forEach((chair, i) => {
    wickerChair(den, chair, i ? 'linen' : 'saffron');
  });
  smallTable(den);
}
