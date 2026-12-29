import { lathed } from '../lathe';
import type { Spot } from '../tube-light';
import { Dealer, openBook, pile } from './room-library-books';
import { CUPS, cup } from './room-library-cups';
import { facingTail } from './room-library-decks';
import { type Alcove, burnished, CHINA, CLOTH, COPPER, HONEY, JOINERY, LACQUER, TONES } from './room-library-kit';
import { librarian } from './room-library-people';
import { BOOKCASE, BULKHEAD, COUNTER, DECKS, HOUSINGS, LEDGE, TEA } from './room-library-plan';
import type { Volume } from './room-library-spines';
import { quads } from './room-nook';

const { floor: FLOOR } = DECKS[0];
const { x: END, z0: FRONT, z1: BACK, top: TOP } = COUNTER;
const IRON = { gloss: 0.45 } as const;

function counter(den: Alcove) {
  const [from, wide, deep] = [-1.15, END + 1.15, BACK - FRONT];
  const [middle, along] = [from + wide / 2, (FRONT + BACK) / 2];
  const tall = TOP - FLOOR - 0.04;
  den.board([wide, tall, deep - 0.03], TONES.moss, [middle, FLOOR + tall / 2, along + 0.004], LACQUER, 'tulb');
  den.board([wide + 0.03, 0.04, deep + 0.05], TONES.honey, [middle + 0.015, TOP - 0.02, along], HONEY, 'l');
  den.board([wide, 0.012, 0.012], TONES.copper, [middle, TOP - 0.05, FRONT + 0.008], COPPER, 'flt');
  const face = FRONT + 0.0155;
  const left = -BOOKCASE.front + 0.012;
  den.quad('dado', [
    [END - 0.006, FLOOR, face],
    [left, FLOOR, face],
    [left, TOP - 0.06, face],
    [END - 0.006, TOP - 0.06, face],
  ]);
  const side = den.at([END + 0.003, 0, along], Math.PI / 2);
  for (const way of [1, -1] as const) side.wing('dusk', [way * 0.004, TOP - 0.4, 0], 0.16, way);
  const [low, out] = [FLOOR + 0.15, FRONT - 0.035];
  den.pipe(
    [
      [left, low, out],
      [END - 0.03, low, out],
    ],
    0.014,
    TONES.copper,
    COPPER,
    6
  );
  for (const x of [left + 0.05, -0.4, END - 0.08])
    den.board([0.016, 0.016, 0.05], TONES.copper, [x, low, FRONT - 0.01], COPPER, 'fb');
}

function bell(den: Alcove, at: Spot) {
  const here = den.at(at, 0.5);
  const sides = den.fine ? 8 : 5;
  const brass = 0xd9a441;
  const leaf = (side: number): Spot[] => [
    [0, 0.004, 0],
    [side * 0.03, 0.012, 0.03],
    [side * 0.075, 0.006, 0.012],
    [side * 0.034, 0.012, -0.02],
  ];
  here.shape(quads([leaf(1), leaf(-1)]), 0x8a9a4a, undefined, COPPER);
  here.pipe(
    [
      [0, 0, 0],
      [-0.012, 0.075, 0],
      [0.012, 0.128, 0],
      [0.045, 0.118, 0],
    ],
    0.0042,
    0x9aa04c,
    COPPER,
    3,
    2
  );
  const flower = lathed(
    [
      [0.036, 0],
      [0.026, 0.012],
      [0.023, 0.034],
      [0.012, 0.05],
      [0.002, 0.054],
    ],
    sides
  );
  here.shape(burnished(flower, brass), 0xffffff, [0.047, 0.062, 0], COPPER, [0, 0, -0.22]);
  here.ball(brass, [0.042, 0.058, 0], [0.008, 0.011, 0.008], COPPER, undefined, 4);
}

function stamps(den: Alcove, [x, y, z]: Spot) {
  const pad = den.at([x, y, z], 0.18);
  pad.board([0.13, 0.014, 0.085], TONES.copper, [0, 0.007, 0], COPPER, 'u');
  pad.board([0.112, 0.003, 0.068], 0x3b2a6b, [0, 0.0145, 0], CLOTH, 'ulrfb');
  pad.box([0.13, 0.085, 0.006], TONES.copper, [0, 0.052, 0.053], COPPER, [0.3, 0, 0]);
  const handle = [
    [0.016, 0],
    [0.015, 0.02],
    [0.006, 0.028],
    [0.013, 0.058],
    [0, 0.072],
  ] as const;
  for (const [i, [dx, dz]] of (
    [
      [-0.115, -0.01],
      [-0.155, 0.02],
      [-0.15, -0.035],
    ] as const
  ).entries()) {
    const at: Spot = [dx, 0.012, dz];
    pad.board([0.034, 0.014, 0.026], 0x2a1d18, [dx, 0.007, dz], IRON, 'u');
    pad.shape(lathed(handle, den.fine ? 5 : 4), [TONES.rust, TONES.moss, TONES.ochre][i], at, CHINA);
  }
}

function tied(den: Alcove, books: readonly Volume[]) {
  const [first, last] = [books[0], books[books.length - 1]];
  const top = books.reduce((sum, { wide }) => sum + wide, 0) + 0.002;
  const [t, off] = [0.0032, 0.0025];
  const [front, half] = [0.004 + off, last.tall / 2 + off];
  const middle = -last.deep / 2;
  const across = (x: number, y: number, z: number): [Spot, Spot] => [
    [x - t, y, z],
    [x + t, y, z],
  ];
  const along = (x: number, y: number): [Spot, Spot] => [
    [x, y, middle - t],
    [x, y, middle + t],
  ];
  const ways: [Spot, Spot][][] = [
    [
      across(0, 0, front),
      across(0, top, front),
      across(0, top, -last.deep - 0.016),
      across(0, first.wide, -first.deep - 0.016),
      across(0, 0, -first.deep - 0.016),
    ],
    [
      along(-first.tall / 2 - 0.012, 0),
      along(-first.tall / 2 - 0.012, first.wide),
      along(-half - 0.006, top),
      along(half + 0.006, top),
      along(first.tall / 2 + 0.012, first.wide),
      along(first.tall / 2 + 0.012, 0),
    ],
  ];
  const strips = ways.flatMap((way) => way.slice(1).map((to, i): Spot[] => [way[i][0], way[i][1], to[1], to[0]]));
  const bow = [1, -1].flatMap((side): Spot[][] => [
    [
      [0, top, middle],
      [side * 0.03, top + 0.02, middle - 0.012],
      [side * 0.042, top + 0.006, middle],
      [side * 0.03, top + 0.012, middle + 0.012],
    ],
    [
      [0, top + 0.001, middle - 0.002],
      [side * 0.022, top + 0.001, middle + 0.034],
      [side * 0.026, top + 0.001, middle + 0.032],
      [0, top + 0.001, middle + 0.002],
    ],
  ]);
  den.shape(quads([...strips, ...bow]), 0xe8d9b4, undefined, CLOTH);
}

function onTheCounter(den: Alcove) {
  const z = (FRONT + BACK) / 2;
  openBook(den, 'ledger', [-0.5, TOP, z + 0.03], -0.06, 0.84, TONES.moss);
  stamps(den, [-0.8, TOP, z + 0.02]);
  bell(den, [-0.17, TOP, z - 0.06]);
  const ring = den.tilted([-0.155, TOP + 0.041, FRONT + 0.05], [0.6, Math.PI - 0.1, 0]);
  ring.card('ring', [0, 0, 0.004]);
  ring.board([0.19, 0.085, 0.008], TONES.copper, [0, 0, 0], COPPER, 'f');
  const dealer = new Dealer(61);
  const books = den.at([-0.04, TOP, BACK - 0.05], Math.PI + 0.3);
  tied(books, pile(books, dealer, [0, 0, 0], 5, 9, { cover: 'geese', back: true }));
}

function gate(den: Alcove) {
  const [z0, z1] = [BACK, TEA.z];
  const [low, high] = [FLOOR + 0.06, FLOOR + 0.9];
  const face = den.at([END - 0.02, 0, (z0 + z1) / 2], Math.PI / 2);
  const half = (z1 - z0) / 2;
  face.board([half * 2 - 0.02, high - low, 0.024], TONES.moss, [0, (low + high) / 2, 0], LACQUER, 'tflr');
  face.board([half * 2, 0.03, 0.04], TONES.honey, [0, high + 0.012, 0], HONEY, 'ulr');
  face.quad(
    'dado',
    [
      [-half + 0.012, low, 0.0135],
      [half - 0.012, low, 0.0135],
      [half - 0.012, high, 0.0135],
      [-half + 0.012, high, 0.0135],
    ],
    [0.5, 0, 1, 1]
  );
  face.card('staff', [0, high - 0.085, 0.016], undefined, 1.28);
}

function notices(den: Alcove) {
  const z = BULKHEAD - 0.004;
  den.card('tuesdays', [-0.2, 1.893, z], facingTail);
  den.card('today', [-0.2, 1.803, z], facingTail);
  for (const side of [-1, 1])
    den.board([0.003, 0.03, 0.003], TONES.copper, [-0.2 + side * 0.07, 1.828, z - 0.002], COPPER, 'futlr');
  den.card('borrow', [-0.2, 1.575, z], facingTail, 0.94);
  den.board([1.0, 0.172, 0.02], TONES.oak, [-0.5, 2.052, z - 0.008], HONEY, 'f');
  den.card('name', [-0.5, 2.052, z - 0.0195], facingTail);
}

function urn(den: Alcove) {
  const [x, z] = TEA.urn;
  const here = den.at([x, LEDGE, z], Math.PI + 0.35);
  const sides = den.fine ? 12 : 7;
  const turned = [
    [
      [0.102, 0],
      [0.099, 0.014],
      [0.066, 0.032],
      [0.106, 0.074],
      [0.116, 0.12],
      [0.116, 0.225],
      [0.088, 0.268],
    ],
    [
      [0.101, 0.264],
      [0.099, 0.28],
      [0.05, 0.312],
      [0.012, 0.32],
    ],
  ] as const;
  for (const part of turned) here.painted(burnished(lathed(part, sides), TONES.copper), COPPER);
  here.ball(TONES.honey, [0, 0.337, 0], [0.019, 0.02, 0.019], JOINERY, undefined, 6);
  for (const side of [-1, 1])
    here.pipe(
      [
        [side * 0.112, 0.222, 0],
        [side * 0.146, 0.234, 0],
        [side * 0.174, 0.216, 0],
        [side * 0.178, 0.18, 0],
        [side * 0.156, 0.154, 0],
        [side * 0.112, 0.146, 0],
      ],
      0.0085,
      TONES.honey,
      JOINERY,
      5,
      1
    );
  here.pipe(
    [
      [0, 0.105, 0.09],
      [0, 0.104, 0.15],
      [0, 0.072, 0.162],
    ],
    0.011,
    TONES.copper,
    COPPER,
    5,
    1
  );
  here.box([0.05, 0.007, 0.011], TONES.honey, [0, 0.13, 0.142], JOINERY);
  here.box([0.007, 0.026, 0.007], TONES.copper, [0, 0.118, 0.142], COPPER);
  for (const way of [1, -1] as const)
    here.wing('ember', [way * 0.003, 0.178, 0.1195], 0.058, way, { scallops: -1, turn: [0, way * 0.27, 0] });
}

function teaCorner(den: Alcove) {
  const [x0, x1] = [END, HOUSINGS[1].x];
  const [middle, wide] = [(x0 + x1) / 2, x1 - x0];
  const [z, deep] = [(TEA.z + BULKHEAD) / 2, BULKHEAD - TEA.z];
  den.board([wide + 0.01, 0.03, deep + 0.03], TONES.honey, [middle, LEDGE - 0.015, z - 0.012], HONEY, 'ufr');
  const face = TEA.z - 0.0035;
  den.quad(
    'dado',
    [
      [x1, FLOOR, face],
      [x0, FLOOR, face],
      [x0, LEDGE - 0.03, face],
      [x1, LEDGE - 0.03, face],
    ],
    [0.0, 0.2, 0.5, 1]
  );
  den.card('tea', [middle, 0.79, face - 0.004], facingTail, 1.12);
  CUPS.forEach((kind, i) => {
    cup(den, [x0 + 0.09 + i * 0.117, LEDGE + 0.002, z - 0.005 + (i % 2) * 0.03], kind, 2.2 + i * 1.3);
  });
  urn(den);
  const plate = den.at([x1 + 0.07, LEDGE, TEA.z - 0.13]);
  plate.shape(
    lathed(
      [
        [0.03, 0.002],
        [0.066, 0.013],
      ],
      den.fine ? 10 : 6
    ),
    0xcdbb94,
    undefined,
    CHINA
  );
  for (const [i, turn] of [0.3, 2.4, 4.4].entries())
    plate.shape(
      lathed(
        [
          [0.025, 0],
          [0.022, 0.009],
          [0, 0.01],
        ],
        den.fine ? 7 : 5
      ),
      [0xc58a45, 0xb0713a, 0xd2a05a][i],
      [Math.cos(turn) * 0.026, 0.009 + i * 0.003, Math.sin(turn) * 0.026],
      { gloss: 0.1 }
    );
}

function behindTheCounter(den: Alcove) {
  const { x, z0 } = HOUSINGS[1];
  const dealer = new Dealer(97);
  const books = den.at([-x - 0.2, LEDGE, z0 + 0.12], Math.PI - 0.2);
  pile(books, dealer, [0, 0, 0], 6, 21, { cover: 'naps' });
}

export function lendingDesk(den: Alcove, head: number) {
  counter(den);
  onTheCounter(den);
  gate(den);
  notices(den);
  behindTheCounter(den);
  librarian(den, head);
  teaCorner(den);
}
