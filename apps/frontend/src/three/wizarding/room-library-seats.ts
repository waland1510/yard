import * as THREE from 'three';
import { lathed } from '../lathe';
import type { Span } from '../saloon-kit';
import type { Spot } from '../tube-light';
import { type Alcove, CLOTH, HONEY, JOINERY, LACQUER, TONES } from './room-library-kit';
import { BENCHES, type Bench, DECKS, type Deck, POUFFES, SOFA, SOFAS, WALL } from './room-library-plan';
import { SIZES } from './room-library-prints';
import { quads } from './room-nook';

const SEAT = 0.44;
type Bend = readonly [y: number, z: number];

type Ends = readonly [first: boolean, last: boolean];
const BOTH: Ends = [true, true];

function stuffed(den: Alcove, section: readonly Bend[], [x0, x1]: Span, colour: number, ends = BOTH) {
  const count = section.length;
  const made = new THREE.BufferGeometry();
  const spots = [x0, x1].flatMap((x) => section.map(([y, z]): Spot => [x, y, z]));
  made.setAttribute('position', new THREE.Float32BufferAttribute(spots.flat(), 3));
  made.setIndex(section.slice(1).flatMap((_, i) => [i, i + 1, i + 1 + count, i, i + 1 + count, i + count]));
  made.computeVertexNormals();
  den.shape(made, colour, undefined, CLOTH);
  const foot: Bend = [section[count - 1][0], section[0][1]];
  for (const [k, x] of [x0, x1].entries()) {
    if (!ends[k]) continue;
    const end = new THREE.BufferGeometry();
    const rim = [foot, ...section].map(([y, z]): Spot => [x, y, z]);
    end.setAttribute('position', new THREE.Float32BufferAttribute(rim.flat(), 3));
    end.setIndex(section.slice(1).flatMap((_, i) => [0, i + 1, i + 2]));
    end.computeVertexNormals();
    den.shape(end, colour, undefined, CLOTH);
  }
}

function seam(den: Alcove, section: readonly Bend[], x: number, colour: number) {
  const foot: Bend = [section[section.length - 1][0], section[0][1]];
  const line = section.map(([y, z]): Bend => {
    const far = Math.hypot(y - foot[0], z - foot[1]) || 1;
    return [y + ((y - foot[0]) / far) * 0.0016, z + ((z - foot[1]) / far) * 0.0016];
  });
  const strips = line.slice(1).map(([y, z], i): Spot[] => {
    const [low, deep] = line[i];
    return [
      [x - 0.0035, low, deep],
      [x - 0.0035, y, z],
      [x + 0.0035, y, z],
      [x + 0.0035, low, deep],
    ];
  });
  den.shape(quads(strips), colour, undefined, CLOTH);
}

const seatPad = ([y0, y1]: Span, [z0, z1]: Span): Bend[] => {
  const tall = y1 - y0;
  return [
    [y1 - tall * 0.28, z0],
    [y1, z0 + 0.04],
    [y1 + 0.008, (z0 + z1) / 2],
    [y1 - 0.004, z1 - 0.045],
    [y1 - tall * 0.34, z1 - 0.004],
    [y0, z1 - 0.012],
  ];
};
const backPad = ([y0, y1]: Span, [z0, z1]: Span, lean = 0.05): Bend[] => [
  [y1 - 0.02, z0],
  [y1, z0 + (z1 - z0) * 0.45 - lean],
  [y1 - 0.035, z1 - lean - 0.008],
  [(y0 + y1) / 2, z1 - lean * 0.3],
  [y0, z1],
];

export function cushion(den: Alcove, print: 'linen' | 'saffron', at: Spot, turn: Spot, size = 0.34, thick = 0.055) {
  const here = den.tilted(at, turn);
  const half = size / 2;
  const [edge, corner] = [0.013, 0.006];
  const made = new THREE.PlaneGeometry(size, size, 2, 2);
  const { position } = made.attributes;
  for (let i = 0; i < position.count; i++) {
    const [x, y] = [position.getX(i) / half, position.getY(i) / half];
    const isCorner = Math.abs(x) + Math.abs(y) > 1.5;
    const isMiddle = Math.abs(x) + Math.abs(y) < 0.5;
    const drawn = isCorner || isMiddle ? 1 : 0.92;
    position.setXYZ(i, x * half * drawn, y * half * drawn, isMiddle ? thick : isCorner ? corner : edge);
  }
  made.computeVertexNormals();
  here.sheet(print, made);
  const rim = Array.from({ length: 8 }, (_, i): readonly [x: number, y: number, z: number] => {
    const turn = (i * Math.PI) / 4;
    const [x, y] = [Math.sign(Math.round(Math.cos(turn) * 9)), Math.sign(Math.round(Math.sin(turn) * 9))];
    return i % 2 ? [x * half, y * half, corner] : [x * half * 0.92, y * half * 0.92, edge];
  });
  const band = rim.map(([x0, y0, up0], i): Spot[] => {
    const [x1, y1, up1] = rim[(i + 1) % rim.length];
    return [
      [x0 * 0.98, y0 * 0.98, -up0],
      [x1 * 0.98, y1 * 0.98, -up1],
      [x1, y1, up1],
      [x0, y0, up0],
    ];
  });
  here.shape(quads(band), print === 'linen' ? 0x8f7ab3 : 0xb0792a, undefined, CLOTH);
}

const windowSeats = (deck: Deck) => BENCHES.filter((bench) => bench.deck === deck);

export const facingWall = (den: Alcove, side: 1 | -1) => den.at([side * WALL, 0, 0], (-side * Math.PI) / 2);
export const alongWall = (side: 1 | -1, z: number) => side * z;

function windowSeat(den: Alcove, { deck, side, z0, z1, deep }: Bench) {
  const { floor } = DECKS[deck];
  const face = facingWall(den, side);
  const [a, b] = [alongWall(side, z0), alongWall(side, z1)];
  const [from, to] = [Math.min(a, b), Math.max(a, b)];
  const [middle, long] = [(from + to) / 2, to - from];
  const top = floor + SEAT;
  const [cloth, other] = deck ? [TONES.ochre, TONES.lilac] : [TONES.lilac, TONES.ochre];

  face.board([long, 0.045, deep - 0.02], TONES.honey, [middle, top - 0.14, (deep - 0.02) / 2], HONEY, 'tb');
  face.board([long, 0.08, deep - 0.05], TONES.shade, [middle, floor + 0.04, (deep - 0.05) / 2], LACQUER, 'tub');
  const [low, high] = [floor + 0.08, top - 0.1625];
  const front = deep - 0.05;
  const board = (x: number): Spot[] => [
    [x, low, 0],
    [x, low, front],
    [x, high, front],
    [x, high, 0],
  ];
  face.shape(quads([board(from + 0.001), board(to - 0.001)]), TONES.moss, undefined, LACQUER);
  const bays = Math.max(1, Math.round(long / 0.84));
  for (let i = 0; i <= bays; i++) {
    const x = from + 0.012 + ((long - 0.024) * i) / bays;
    face.board([0.024, high - low, 0.04], TONES.honey, [x, (low + high) / 2, front - 0.018], JOINERY, 'tub');
  }
  const [wide, tall] = SIZES.pocket;
  for (let i = 0; i < bays; i++) {
    const [x0, x1] = [from + 0.026 + ((long - 0.024) * i) / bays, from - 0.002 + ((long - 0.024) * (i + 1)) / bays];
    const share = Math.min(1, (x1 - x0) / wide);
    face.quad(
      'pocket',
      [
        [x0, low, front - 0.018],
        [x1, low, front - 0.018],
        [x1, Math.min(high, low + tall), front - 0.018],
        [x0, Math.min(high, low + tall), front - 0.018],
      ],
      i % 2 ? [1 - share, 0, 1, 1] : [0, 0, share, 1]
    );
  }
  const pad = seatPad([top - 0.117, top], [0.02, deep]);
  stuffed(face, pad, [from, to], cloth);
  for (let i = 0; i < bays; i++) {
    const ends: Span = [from + (long * i) / bays, from + (long * (i + 1)) / bays];
    stuffed(face, backPad([top, top + 0.3], [0.012, 0.12]), ends, i % 2 ? cloth : other, [i === 0, i === bays - 1]);
    if (i) seam(face, pad, ends[0], deck ? 0x7a5718 : 0x5d4d78);
  }
}

const SCATTERED: readonly (readonly [deck: Deck, side: 1 | -1, z: number, print: 'linen' | 'saffron', turn: number])[] =
  [
    [0, 1, -1.18, 'saffron', 0.24],
    [0, 1, -0.86, 'linen', -0.2],
    [0, 1, 0.9, 'saffron', -0.3],
    [1, -1, -1.46, 'linen', -0.18],
    [1, 1, 1.5, 'linen', 0.3],
    [1, 1, 2.56, 'saffron', -0.22],
  ];

function scattered(den: Alcove, deck: Deck) {
  for (const [which, side, z, print, turn] of SCATTERED) {
    if (which !== deck) continue;
    cushion(
      facingWall(den, side),
      print,
      [alongWall(side, z), DECKS[deck].floor + SEAT + 0.185, 0.17],
      [-0.3, 0.12 * Math.sign(turn), turn],
      0.33
    );
  }
}

function sofa(den: Alcove, side: 1 | -1, z0: number, z1: number) {
  const { floor } = DECKS[2];
  const face = facingWall(den, side);
  const [from, to] = side > 0 ? [z0, z1] : [-z1, -z0];
  const [arm, plush] = [0.13, 0x7a63a6];
  const [seat, deep] = [floor + 0.4, SOFA.deep];
  const [middle, long] = [(from + to) / 2, to - from];
  face.board([long - 0.05, 0.05, deep - 0.08], TONES.shade, [middle, floor + 0.055, deep / 2], LACQUER, 'tub');
  const places = Math.max(1, Math.round((long - arm * 2) / 0.52));
  const wide = (long - arm * 2) / places;
  const pads = [
    [seatPad([floor + 0.08, seat], [0.1, deep]), [false, false]],
    [backPad([seat - 0.04, floor + 0.86], [0.02, 0.2], 0.09), BOTH],
  ] as const;
  for (const [pad, ends] of pads) {
    stuffed(face, pad, [from + arm, to - arm], plush, ends);
    for (let i = 1; i < places; i++) seam(face, pad, from + arm + wide * i, 0x3d2f5c);
  }
  for (const x of [from, to - arm]) {
    const wing: Bend[] = [
      [floor + 0.66, 0.02],
      [floor + 0.7, deep * 0.36],
      [floor + 0.64, deep - 0.09],
      [floor + 0.52, deep + 0.005],
      [floor + 0.36, deep - 0.035],
      [floor + 0.05, deep - 0.02],
    ];
    stuffed(face, wing, [x, x + arm], TONES.ochre);
    const turn = x === from ? -Math.PI / 2 : Math.PI / 2;
    const out = face.at([x === from ? x - 0.003 : x + arm + 0.003, 0, 0], turn);
    out.wing('dusk', [turn > 0 ? -0.09 : 0.09, floor + 0.4, 0], 0.34, turn > 0 ? -1 : 1, { scallops: 0 });
  }
}

export function sofas(den: Alcove) {
  for (const { side, z0, z1 } of SOFAS) sofa(den, side, z0, z1);
}

export function pouffes(den: Alcove) {
  const { floor } = DECKS[2];
  POUFFES.forEach(({ x, z }, i) => {
    const here = den.at([x, floor + 0.006, z], i * 0.7 + 0.2);
    const section = [
      [0.18, 0],
      [0.232, 0.06],
      [0.19, 0.142],
      [0, 0.138],
    ] as const;
    here.shape(lathed(section, den.fine ? 11 : 7), i ? TONES.ochre : TONES.lilac, undefined, CLOTH);
    here.ball(i ? TONES.lilac : TONES.ochre, [0, 0.142, 0], [0.02, 0.01, 0.02], CLOTH, undefined, 4);
  });
}

export function windowSeatsOf(den: Alcove, deck: Deck) {
  for (const bench of windowSeats(deck)) windowSeat(den, bench);
  scattered(den, deck);
}
