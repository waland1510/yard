import * as THREE from 'three';
import { makeRng } from '../rng';
import type { Span } from '../saloon-kit';
import type { Spot } from '../tube-light';
import { Dealer, type Filling, shelfOfBooks } from './room-library-books';
import { type Alcove, COPPER, HONEY, LACQUER, TONES } from './room-library-kit';
import { BOOKCASE, DECKS, DRAWERS, LADDER } from './room-library-plan';
import { SIZES } from './room-library-prints';
import { DRAWER, LABEL } from './room-library-signs';
import { quads } from './room-nook';

const FLOOR = DECKS[0].floor;
const DEEP = 0.24;
const BOARDS = [0.5, 0.767, 1.033, 1.3, 1.567, 1.833] as const;
const CORNICE = 2.1;
const THICK = 0.022;
const POST = 0.16;
const [FIRST, SECOND] = BOOKCASE.posts;

interface Bay {
  parts: readonly number[];
  span: Span;
  boards: readonly (readonly [y: number, room: number, filling: Filling])[];
}
const ordinary = (fillings: readonly Filling[]) =>
  fillings.map((filling, i) => {
    const y = BOARDS[i];
    return [y, (BOARDS[i + 1] ?? CORNICE) - y - THICK, filling] as const;
  });
const BAYS: readonly Bay[] = [
  {
    parts: [0, 1, 2, 3, 4, 5],
    span: [BOOKCASE.z0 + 0.02, FIRST - POST / 2],
    boards: ordinary(['far', 'pile', 'lean', 'pileFirst', 'gap', 'lean']),
  },
  {
    parts: [5, 0, 3],
    span: [FIRST + POST / 2, 0.15],
    boards: [
      [BOARDS[0], 0.4, 'pileFirst'],
      [1.615, 0.196, 'gap'],
      [BOARDS[5], CORNICE - BOARDS[5] - THICK, 'pile'],
    ],
  },
  {
    parts: [3, 4, 5, 0, 1, 2],
    span: [0.17, SECOND - POST / 2],
    boards: ordinary(['far', 'full', 'gap', 'lean', 'pile', 'full']),
  },
  {
    parts: [1, 2, 0, 5, 3, 4],
    span: [SECOND + POST / 2, BOOKCASE.z1 - 0.018],
    boards: ordinary(['far', 'pile', 'full', 'pile', 'lean', 'pile']),
  },
];

function carcass(face: Alcove) {
  const [x0, x1] = [-BOOKCASE.z1, -BOOKCASE.z0];
  const [middle, wide] = [(x0 + x1) / 2, x1 - x0];
  const tall = DECKS[0].ceiling - FLOOR;
  const sheet = (color: number, corners: readonly Spot[]) => face.shape(quads([corners]), color, undefined, LACQUER);
  sheet(TONES.shade, [
    [x0, FLOOR, -DEEP],
    [x1, FLOOR, -DEEP],
    [x1, CORNICE, -DEEP],
    [x0, CORNICE, -DEEP],
  ]);
  for (const x of [x0 + 0.009, -0.16, x1 - 0.01])
    face.board([0.02, tall, DEEP + 0.004], TONES.moss, [x, FLOOR + tall / 2, -DEEP / 2 + 0.002], LACQUER, 'tub');
  for (const z of BOOKCASE.posts) {
    face.board([POST, tall, DEEP + 0.012], TONES.moss, [-z, FLOOR + tall / 2, -DEEP / 2 + 0.006], LACQUER, 'tub');
    for (const side of [-1, 1])
      face.board(
        [0.012, tall - 0.12, 0.008],
        TONES.honey,
        [-z + side * (POST / 2 - 0.012), FLOOR + tall / 2, 0.014],
        HONEY,
        'tub'
      );
  }
  face.board([wide, 0.08, DEEP + 0.02], TONES.moss, [middle, FLOOR + 0.04, -DEEP / 2 + 0.01], LACQUER, 'ub');
  face.board([wide, 0.05, DEEP + 0.026], TONES.moss, [middle, CORNICE + 0.025, -DEEP / 2 + 0.013], LACQUER, 'tb');
  face.board([wide, 0.012, 0.01], TONES.honey, [middle, CORNICE + 0.008, 0.03], HONEY, 'tb');

  for (const { span, boards } of BAYS) {
    const [a, b] = [-span[1], -span[0]];
    const faces = boards.flatMap(([y]): Spot[][] => {
      const top: Spot[] = [
        [a, y, 0],
        [b, y, 0],
        [b, y, -DEEP],
        [a, y, -DEEP],
      ];
      const under = top.map(([x, , z]): Spot => [x, y - THICK, z]).reverse();
      return y > 1.2 ? [top, under] : [top];
    });
    face.shape(quads(faces), TONES.moss, undefined, LACQUER);
    const edges = boards.map(([y]): Spot[] => [
      [a, y - THICK, 0.001],
      [b, y - THICK, 0.001],
      [b, y, 0.001],
      [a, y, 0.001],
    ]);
    face.shape(quads(edges), TONES.honey, undefined, HONEY);
  }
}

function label(face: Alcove, i: number, [x, y, z]: Spot) {
  const { columns, rows, wide, tall } = LABEL;
  const [column, row] = [i % columns, Math.floor(i / columns)];
  const size = 0.82;
  face.quad(
    'labels',
    [
      [x - (wide * size) / 2, y - tall * size, z],
      [x + (wide * size) / 2, y - tall * size, z],
      [x + (wide * size) / 2, y, z],
      [x - (wide * size) / 2, y, z],
    ],
    [column / columns, row / rows, (column + 1) / columns, (row + 1) / rows]
  );
}

const cellOf = (column: number, row: number) =>
  [column / DRAWER.columns, 1 - (row + 1) / DRAWER.rows, (column + 1) / DRAWER.columns, 1 - row / DRAWER.rows] as const;
const OPEN = { column: 2, row: 5 };

function cardIndex(face: Alcove) {
  const [x0, x1] = [-DRAWERS.z1, -DRAWERS.z0];
  const { low, high, out } = DRAWERS;
  const [middle, wide, tall] = [(x0 + x1) / 2, x1 - x0, high - low];
  face.board([wide + 0.034, tall + 0.02, DEEP], TONES.oak, [middle, low + tall / 2, -DEEP / 2 - 0.004], HONEY, 'tblr');
  face.quad('drawers', [
    [x0, low, 0.001],
    [x1, low, 0.001],
    [x1, high, 0.001],
    [x0, high, 0.001],
  ]);
  const at = (column: number, row: number): readonly [number, number] => [
    x0 + (column + 0.5) * DRAWER.wide,
    high - (row + 0.5) * DRAWER.tall,
  ];
  if (face.fine) {
    const knobs = Array.from({ length: DRAWER.columns * DRAWER.rows }, (_, i): Spot[][] => {
      const [column, row] = [i % DRAWER.columns, Math.floor(i / DRAWER.columns)];
      const [x, y] = at(column, row);
      const isOpen = column === OPEN.column && row === OPEN.row;
      const [w, z, down] = [0.009, isOpen ? out + 0.002 : 0.002, y - 0.024];
      const tip: Spot = [x, down, z + 0.013];
      const rim: Spot[] = [
        [x - w, down, z],
        [x, down - w, z],
        [x + w, down, z],
        [x, down + w, z],
      ];
      return [
        [rim[0], rim[1], tip, tip],
        [rim[1], rim[2], tip, tip],
        [rim[2], rim[3], tip, tip],
        [rim[3], rim[0], tip, tip],
      ];
    }).flat();
    const made = new THREE.BufferGeometry();
    made.setAttribute('position', new THREE.Float32BufferAttribute(knobs.flat(2), 3));
    made.setIndex(knobs.flatMap((_, i) => [i * 4, i * 4 + 1, i * 4 + 2]));
    made.computeVertexNormals();
    face.shape(made, TONES.copper, undefined, COPPER);
  }

  const [x, y] = at(OPEN.column, OPEN.row);
  const [half, deep] = [DRAWER.wide / 2 - 0.005, DRAWER.tall / 2 - 0.006];
  const [floor, rim] = [y - deep, y + deep];
  const wood: Spot[][] = [
    [
      [x - half, floor, 0.002],
      [x + half, floor, 0.002],
      [x + half, floor, out],
      [x - half, floor, out],
    ],
    ...[-1, 1].map((side): Spot[] => [
      [x + side * half, floor, 0.002],
      [x + side * half, floor, out],
      [x + side * half, rim, out],
      [x + side * half, rim, 0.002],
    ]),
    [
      [x - half, floor, out - 0.012],
      [x + half, floor, out - 0.012],
      [x + half, rim, out - 0.012],
      [x - half, rim, out - 0.012],
    ],
  ];
  face.shape(quads(wood), TONES.oak, undefined, HONEY);
  face.box([half * 2, 0.006, 0.013], TONES.honey, [x, rim - 0.002, out - 0.006], HONEY);
  const hole = 0.003;
  const mouth: Spot[] = [
    [x - half, floor, hole],
    [x + half, floor, hole],
    [x + half, rim, hole],
    [x - half, rim, hole],
  ];
  face.shape(quads([mouth]), 0x150c07);
  face.quad(
    'drawers',
    [
      [x - DRAWER.wide / 2 + 0.002, y - DRAWER.tall / 2 + 0.002, out],
      [x + DRAWER.wide / 2 - 0.002, y - DRAWER.tall / 2 + 0.002, out],
      [x + DRAWER.wide / 2 - 0.002, y + DRAWER.tall / 2 - 0.002, out],
      [x - DRAWER.wide / 2 + 0.002, y + DRAWER.tall / 2 - 0.002, out],
    ],
    cellOf(OPEN.column, OPEN.row)
  );
  questions(face, [x, floor, 0], out);
}

function questions(face: Alcove, [x, y]: Spot, out: number) {
  const rng = makeRng(88);
  const count = face.fine ? 15 : 6;
  const [wide] = SIZES.gummed;
  for (let i = 0; i < count; i++) {
    const z = 0.018 + ((out - 0.04) * i) / (count - 1);
    const up = 0.012 + 0.05 * Math.sin((Math.PI * (i + 1)) / (count + 1)) + rng() * 0.022;
    face.card(
      'gummed',
      [x + (rng() - 0.5) * 0.012, y + up + 0.034, z],
      [-0.12 - rng() * 0.3, (rng() - 0.5) * 0.3, (rng() - 0.5) * 0.34],
      0.96
    );
  }
  const low = FLOOR + 0.013;
  const strewn = [
    [0.06, 0.1, 0.4],
    [-0.09, 0.2, 2.3],
    [0.11, 0.27, 1.2],
    [-0.02, 0.33, 0.1],
    [0.2, 0.14, 2.8],
    [-0.16, 0.36, 1.9],
  ] as const;
  for (const [i, [dx, z, turn]] of strewn.entries())
    face.quad('gummed', flat([x + dx, low + i * 0.0008, z], wide / 2, 0.035, turn));
}

const flat = ([x, y, z]: Spot, w: number, d: number, turn: number) => {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const at = (a: number, b: number): Spot => [x + a * c + b * s, y, z - a * s + b * c];
  return [at(-w, d), at(w, d), at(w, -d), at(-w, -d)] as const;
};

const RUNGS = 6;
function ladder(face: Alcove, part: number) {
  const [rail, front] = [2.062, 0.036];
  face.pipe(
    [
      [-BOOKCASE.z1 + 0.03, rail, front],
      [-BOOKCASE.z0 - 0.02, rail, front],
    ],
    0.011,
    TONES.copper,
    COPPER,
    6
  );
  for (const z of [BOOKCASE.z0 + 0.03, ...BOOKCASE.posts, BOOKCASE.z1 - 0.04])
    face.board([0.02, 0.03, front], TONES.copper, [-z, rail, front / 2], COPPER, 'fb');
  const [foot, top] = [BOOKCASE.front - LADDER.foot, front + 0.022];
  const at = (share: number): Spot => [
    -LADDER.z,
    FLOOR + 0.02 + (rail - 0.02 - FLOOR) * share,
    foot + (top - foot) * share,
  ];
  const tilt = -Math.atan2(foot - top, rail - FLOOR);
  const long = Math.hypot(foot - top, rail - FLOOR);
  const half = LADDER.wide / 2 - 0.016;
  face.loose(part, () => {
    for (const side of [-1, 1]) {
      const [x, y, z] = at(0.5);
      face.board([0.03, long + 0.06, 0.05], TONES.oak, [x + side * half, y + 0.02, z], HONEY, 'u', [tilt, 0, 0]);
      const wheel = new THREE.CylinderGeometry(0.03, 0.03, 0.016, face.fine ? 7 : 5).rotateZ(Math.PI / 2);
      face.shape(wheel, TONES.copper, [x + side * (half + 0.024), FLOOR + 0.036, foot - 0.004], COPPER);
      face.pipe(
        [
          [x + side * half, rail - 0.05, top + 0.014],
          [x + side * half, rail + 0.03, top - 0.002],
          [x + side * half, rail + 0.022, front - 0.018],
          [x + side * half, rail - 0.012, front - 0.018],
        ],
        0.006,
        TONES.copper,
        COPPER,
        4,
        1
      );
    }
    for (let i = 0; i < RUNGS; i++) {
      const [x, y, z] = at((i + 0.8) / (RUNGS + 0.4));
      face.board([half * 2, 0.02, 0.06], TONES.honey, [x, y, z], HONEY, 'lr');
    }
  });
}

export function bookcase(den: Alcove, ladderPart: number) {
  const face = den.at([-BOOKCASE.front, 0, 0], Math.PI / 2);
  carcass(face);
  const dealer = new Dealer(5);
  BAYS.forEach(({ span, boards, parts }, bay) => {
    boards.forEach(([y, room, filling], row) => {
      shelfOfBooks(face, dealer, {
        from: -span[1],
        to: -span[0],
        y,
        room,
        z: 0,
        filling,
        seed: bay * 11 + row * 3 + 1,
        part: parts[row],
      });
    });
  });
  cardIndex(face);
  ladder(face, ladderPart);
  const labels = [
    [0, 5],
    [0, 4],
    [0, 3],
    [0, 2],
    [2, 5],
    [2, 4],
    [2, 3],
    [2, 2],
    [1, 2],
    [1, 1],
    [3, 5],
    [3, 3],
  ] as const;
  for (const [i, [bay, row]] of labels.entries()) {
    const { span, boards } = BAYS[bay];
    label(face, i, [-(span[0] + span[1]) / 2, boards[row][0] + 0.004, 0.004]);
  }
  const ends = [
    [BOOKCASE.z0 - 0.003, Math.PI, 1],
    [BOOKCASE.z1 + 0.003, 0, -1],
  ] as const;
  for (const [z, turn, way] of ends) {
    const end = den.at([-BOOKCASE.front, 0, z], turn);
    for (const side of [1, -1] as const)
      end.wing('ember', [(way * DEEP) / 2 + side * 0.003, 1.68, 0], DEEP * 0.45, side, { scallops: 1 });
  }
}
