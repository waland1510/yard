import * as THREE from 'three';
import { lathed } from '../lathe';
import { type StillLook, seated } from '../still-figure';
import type { Spot } from '../tube-light';
import { Dealer, openBook, pile, shelfOfBooks } from './room-library-books';
import { CUPS, cup } from './room-library-cups';
import { type Alcove, burnished, CLOTH, COPPER, HONEY, LACQUER, TONES } from './room-library-kit';
import { paperLight } from './room-library-lights';
import { person } from './room-library-people';
import { DECKS, DESK, FLIGHT, READERS, STEPS, STOOL, TELESCOPE, WALL } from './room-library-plan';
import { SIZES } from './room-library-prints';
import { cushion, facingWall } from './room-library-seats';
import { quads } from './room-nook';

const { floor: FLOOR } = DECKS[2];
const SEAT = 0.4;
const HIPS = 0.33;

const KNITTER: StillLook = {
  skin: 0xbf8560,
  hair: 0x1c1512,
  hairstyle: 'crop',
  cut: 'jacket',
  coat: 0xd6c7a2,
  legs: 0x2f3b57,
  shoes: 0x5c3a26,
  shirt: 0x2c5f63,
  trim: 0x8a6a42,
};
const PUZZLER: StillLook = {
  skin: 0x7a4a30,
  hair: 0x1d1512,
  hairstyle: 'curls',
  cut: 'tee',
  coat: 0x2f7a78,
  legs: 0x39445c,
  shoes: 0x2a1c18,
  shirt: 0xe6cf8e,
  trim: 0xd9a03a,
};
const NODDER: StillLook = {
  skin: 0xcf9a78,
  hair: 0xd9d6cc,
  hairstyle: 'crop',
  beard: true,
  cut: 'jacket',
  coat: 0x7a4a3a,
  legs: 0x4a4a52,
  shoes: 0x1f1713,
  shirt: 0xe6dcc4,
};
const WHOLE_HEAD = [0, 1, 2, 3];
const NECK = SEAT + 0.13 + 0.62;
const place = (i: number): Spot => {
  const { side, z } = READERS[i];
  return [side * (WALL - HIPS), FLOOR, z];
};
export const NECKS = READERS.map((_, i): Spot => {
  const [x, y, z] = place(i);
  return [x, y + NECK, z];
});
export const NEEDLES: Spot = [place(0)[0] + 0.33, FLOOR + SEAT + 0.4, place(0)[2]];

function readers(den: Alcove, heads: number, needles: number) {
  const seats = READERS.map(({ side }, i) => den.at(place(i), (-side * Math.PI) / 2));
  const [knitter, puzzler, nodder] = seats;
  person(knitter, {
    look: KNITTER,
    head: heads,
    near: WHOLE_HEAD,
    hands: true,
    pose: seated(SEAT, {
      nod: 0.36,
      lean: 0.02,
      hands: [
        [0.075, SEAT + 0.37, 0.29],
        [-0.075, SEAT + 0.38, 0.29],
      ],
    }),
  });
  person(puzzler, {
    look: PUZZLER,
    head: heads + 1,
    near: WHOLE_HEAD,
    hands: true,
    pose: seated(SEAT, {
      nod: 0.2,
      lean: -0.12,
      feet: [
        [0.13, 0.08, 0.5],
        [-0.02, 0.08, 0.42],
      ],
      hands: [
        [0.155, SEAT + 0.46, 0.27],
        [-0.155, SEAT + 0.46, 0.27],
      ],
    }),
  });
  person(nodder, {
    look: NODDER,
    head: heads + 2,
    near: [0, 2, 3],
    asleep: true,
    pose: seated(SEAT, {
      nod: 0.42,
      lean: -0.05,
      hands: [
        [0.2, SEAT + 0.235, 0.24],
        [-0.21, SEAT + 0.23, 0.26],
      ],
    }),
  });

  const book = puzzler.tilted([0, SEAT + 0.55, 0.388], [0.1, 0, 0]);
  for (const side of [-1, 1]) {
    const half = book.at([0, 0, 0], side * 0.24);
    half.card('wayUp', [side * 0.088, 0, 0.006], [0, 0, Math.PI]);
    half.box([0.17, 0.24, 0.006], TONES.rust, [side * 0.088, 0, 0.001], CLOTH);
    half.board([0.15, 0.22, 0.014], TONES.paper, [side * 0.082, 0, -0.009], { gloss: 0.1 }, 'f');
  }

  const lap = nodder.tilted([0, SEAT + 0.262, 0.33], [0.16, 0, 0]);
  openBook(lap, 'atlas', [0, 0, 0], 0, 0.94, TONES.moss);

  const [x, y, z] = NEEDLES;
  den.loose(needles, () => {
    for (const side of [-1, 1])
      den.pipe(
        [
          [x - 0.05, y - 0.03, z + side * 0.1],
          [x + 0.055, y + 0.05, z - side * 0.075],
        ],
        0.0035,
        side > 0 ? TONES.copper : TONES.honey,
        { gloss: 0.6 },
        4
      );
  });
}

function scarf(den: Alcove) {
  const [kx, ky, kz] = NEEDLES;
  const floor = FLOOR + 0.017;
  const lane = -3.32;
  const path: Spot[] = [
    [kx + 0.005, ky - 0.02, kz],
    [kx + 0.015, ky - 0.14, kz],
    [kx + 0.035, ky - 0.215, kz],
    [kx + 0.09, ky - 0.24, kz],
    [kx + 0.125, ky - 0.255, kz],
    [kx + 0.15, ky - 0.32, kz - 0.005],
    [kx + 0.175, FLOOR + 0.26, kz - 0.015],
    [kx + 0.2, FLOOR + 0.1, kz - 0.025],
    [kx + 0.25, FLOOR + 0.082, kz - 0.03],
    [kx + 0.31, floor + 0.012, kz - 0.06],
    [kx + 0.3, floor, kz - 0.24],
    [-0.12, floor, kz - 0.42],
    [0.12, floor, kz - 0.56],
    [0.06, floor, kz - 0.8],
    [-0.32, floor, kz - 0.86],
    [-0.42, floor, -3.12],
    [-0.28, floor, lane],
    [FLIGHT.landing - 0.02, floor, lane],
  ];
  const down = [...STEPS.slice(3)].reverse();
  down.forEach(({ x0, x1, y }, i) => {
    const over = x0 + 0.012;
    path.push(
      [over, y + FLIGHT.rise + 0.004, lane],
      [over + 0.01, y + 0.05, lane],
      [over + 0.035, y + 0.014, lane],
      [x1 - (i < down.length - 1 ? 0.01 : 0.055), y + 0.012, lane]
    );
  });
  const each = 12;
  const points = new THREE.CatmullRomCurve3(
    path.map((spot) => new THREE.Vector3(...spot)),
    false,
    'catmullrom',
    0.12
  ).getPoints(each * (path.length - 1));
  const gone = [0];
  for (const [i, point] of points.slice(1).entries()) gone.push(gone[i] + point.distanceTo(points[i]));
  const all = gone[gone.length - 1];

  const [repeat, wide] = SIZES.scarf;
  const stride = den.fine ? repeat / 2 : repeat;
  const knots = path.map((_, i) => gone[i * each]).slice(1, -1);
  const stops = [
    ...Array.from({ length: Math.ceil((all - 0.01) / stride) }, (_, i) => i * stride),
    ...knots.filter((at) => Math.abs(at - Math.round(at / stride) * stride) > 0.012),
    all,
  ].sort((a, b) => a - b);
  const rows = stops.map((stop) => {
    const i = Math.max(
      1,
      gone.findIndex((sum) => sum >= stop - 1e-9)
    );
    const at = points[i - 1].clone().lerp(points[i], (stop - gone[i - 1]) / (gone[i] - gone[i - 1]));
    const way = points[i]
      .clone()
      .sub(points[i - 1])
      .normalize();
    const side = new THREE.Vector3(-way.z, 0, way.x);
    if (side.lengthSq() < 0.02) side.set(0, 0, 1);
    side.normalize();
    const edge = (across: number, up = 0): Spot =>
      at
        .clone()
        .addScaledVector(side, across * (wide / 2))
        .addScaledVector(side.clone().cross(way), up)
        .toArray();
    return { edge, high: at.y };
  });
  const under: Spot[][] = [];
  rows.slice(1).forEach(({ edge }, i) => {
    const before = rows[i];
    const from = Math.floor((stops[i] + stops[i + 1]) / 2 / repeat) * repeat;
    const [u0, u1] = [(stops[i] - from) / repeat, (stops[i + 1] - from) / repeat];
    den.quad('scarf', [before.edge(1), edge(1), edge(-1), before.edge(-1)], [u0, 0, u1, 1]);
    if (stops[i] < 1 && before.high > floor + 0.02)
      under.push([before.edge(1, -0.004), edge(1, -0.004), edge(-1, -0.004), before.edge(-1, -0.004)]);
  });
  den.shape(quads(under), 0x8f7ab3, undefined, CLOTH);
  const [hem, lastStep] = [rows[rows.length - 1], down[down.length - 1]];
  const strands = [-0.9, -0.54, -0.18, 0.18, 0.54, 0.9].map((across, i): Spot[] => {
    const [a, b] = [hem.edge(across - 0.11), hem.edge(across + 0.11)];
    const tip = (spot: Spot): Spot => [
      lastStep.x1 - 0.004 - (i % 2) * 0.008,
      spot[1] - 0.006,
      spot[2] + (i % 3) * 0.004,
    ];
    return [a, tip(a), tip(b), b];
  });
  for (const odd of [0, 1])
    den.shape(quads(strands.filter((_, i) => i % 2 === odd)), odd ? TONES.lilac : TONES.ochre, undefined, CLOTH);
  for (const [i, dz] of [-0.27, 0.25].entries())
    den.ball(
      i ? TONES.lilac : TONES.ochre,
      [kx + 0.15 - i * 0.02, FLOOR + 0.05, kz + dz],
      [0.045, 0.043, 0.045],
      CLOTH,
      undefined,
      6
    );
}

function writingDesk(den: Alcove) {
  const { x, z0, z1, high } = DESK;
  const here = facingWall(den, 1);
  const [middle, long, deep] = [(z0 + z1) / 2, z1 - z0, WALL - x];
  const top = FLOOR + high;
  here.board([long, 0.03, deep], TONES.honey, [middle, top - 0.015, deep / 2], HONEY, 'b');
  here.board([long - 0.04, 0.1, deep - 0.05], TONES.moss, [middle, top - 0.08, (deep - 0.05) / 2], LACQUER, 'tb');
  for (const side of [-1, 1]) {
    here.board(
      [0.05, high - 0.12, 0.05],
      TONES.moss,
      [middle + side * (long / 2 - 0.05), FLOOR + (high - 0.12) / 2, deep - 0.075],
      LACQUER,
      'tu'
    );
    here.board(
      [0.05, high - 0.12, 0.05],
      TONES.moss,
      [middle + side * (long / 2 - 0.05), FLOOR + (high - 0.12) / 2, 0.06],
      LACQUER,
      'tub'
    );
    here.board([0.34, 0.065, 0.012], TONES.oak, [middle + side * 0.2, top - 0.08, deep - 0.046], HONEY, 'b');
    here.ball(
      TONES.copper,
      [middle + side * 0.2, top - 0.08, deep - 0.032],
      [0.011, 0.011, 0.011],
      COPPER,
      undefined,
      5
    );
  }
  here.card('dear', [middle - 0.05, top + 0.003, deep - 0.17], [-Math.PI / 2, 0, 0], 1);
  here.card('gummed', [middle - 0.26, top + 0.003, deep - 0.15], [-Math.PI / 2, 0.3, 0], 1.1);
  const dealer = new Dealer(77);
  shelfOfBooks(here, dealer, {
    from: middle + 0.12,
    to: middle + long / 2 - 0.03,
    y: top,
    room: 0.26,
    z: 0.2,
    filling: 'lean',
    seed: 12,
    free: true,
  });
  pile(here, dealer, [middle - 0.31, top, 0.2], 3, 14, { cover: 'tuesday' });

  const pot = lathed(
    [
      [0.022, 0],
      [0.026, 0.018],
      [0.012, 0.034],
      [0.015, 0.042],
    ],
    here.fine ? 7 : 5
  );
  const ink: Spot = [middle + 0.08, top, deep - 0.2];
  here.shape(pot, 0x2b2350, ink, { gloss: 0.9 });
  const quill = (a: number, b: number): Spot => [ink[0] + a, top + 0.02 + b, ink[2]];
  here.shape(
    quads([[quill(0, 0), quill(0.035, 0.07), quill(0.075, 0.18), quill(0.03, 0.1)]]),
    TONES.linen,
    undefined,
    CLOTH
  );

  const lamp: Spot = [middle - 0.08, top, 0.13];
  const sides = here.fine ? 8 : 5;
  here.shape(
    burnished(
      lathed(
        [
          [0.062, 0],
          [0.055, 0.016],
          [0.011, 0.03],
          [0.008, 0.2],
          [0.02, 0.205],
        ],
        sides
      ),
      TONES.copper
    ),
    0xffffff,
    lamp,
    COPPER
  );
  paperLight(
    here,
    [
      [0.055, 0.19],
      [0.082, 0.225],
      [0.074, 0.275],
      [0.03, 0.312],
    ],
    sides,
    lamp,
    0.9
  );
  for (const way of [1, -1] as const)
    here.wing('ember', [lamp[0] + way * 0.006, lamp[1] + 0.245, lamp[2] + 0.086], 0.075, way, {
      scallops: 0,
      turn: [0, -way * 0.6, 0],
    });

  const stool = den.at([STOOL.x, FLOOR, STOOL.z]);
  for (let i = 0; i < 3; i++) {
    const turn = (i / 3) * Math.PI * 2 + 0.5;
    const out = (reach: number, y: number): Spot => [Math.cos(turn) * reach, y, Math.sin(turn) * reach];
    stool.pipe([out(0.15, 0), out(0.08, 0.42)], 0.013, TONES.oak, HONEY, 5);
  }
  const cap = [
    [0.13, 0.4],
    [0.165, 0.42],
    [0.15, 0.452],
    [0, 0.462],
  ] as const;
  stool.shape(lathed(cap, here.fine ? 11 : 7), TONES.lilac, undefined, CLOTH);
}

function telescope(den: Alcove) {
  const { x, z, high, tilt } = TELESCOPE;
  const here = den.at([x, FLOOR, z]);
  const head = high - 0.065;
  for (let i = 0; i < 3; i++) {
    const turn = (i / 3) * Math.PI * 2 + 0.55;
    here.pipe(
      [
        [Math.sin(turn) * 0.235, 0.012, Math.cos(turn) * 0.235],
        [Math.sin(turn) * 0.02, head - 0.04, Math.cos(turn) * 0.02],
      ],
      0.014,
      TONES.oak,
      HONEY,
      5
    );
  }
  here.ball(TONES.copper, [0, head - 0.01, 0], [0.036, 0.045, 0.036], COPPER, undefined, 7);
  const tube = here.tilted([0, high, 0], [Math.PI / 2 - tilt, 0, 0]);
  const sides = here.fine ? 9 : 6;
  const barrel = [
    [0.018, -0.4],
    [0.022, -0.3],
    [0.034, -0.29],
    [0.034, -0.05],
    [0.047, -0.03],
    [0.047, 0.3],
    [0.057, 0.31],
    [0.056, 0.36],
  ] as const;
  tube.painted(burnished(lathed(barrel, sides), TONES.copper), COPPER);
  tube.shape(new THREE.CircleGeometry(0.046, sides), 0x26324a, [0, 0.35, 0], { gloss: 1 }, [-Math.PI / 2, 0, 0]);
  tube.shape(new THREE.CircleGeometry(0.017, sides), 0x120e14, [0, -0.399, 0], { gloss: 1 }, [Math.PI / 2, 0, 0]);
  for (const way of [1, -1] as const)
    tube.wing('moss', [way * 0.004, 0.12, -0.052], 0.085, way, { scallops: -1, turn: [0, Math.PI - way * 0.5, 0] });
}

function comforts(den: Alcove) {
  const [left, right] = [facingWall(den, -1), facingWall(den, 1)];
  const y = FLOOR + SEAT + 0.18;
  cushion(left, 'saffron', [1.63, y, 0.21], [-0.3, 0.1, 0.16], 0.34);
  cushion(left, 'linen', [-1.64, y, 0.21], [-0.3, -0.1, -0.18], 0.34);
  cushion(right, 'linen', [2.3, y + 0.008, 0.21], [-0.3, -0.1, -0.14], 0.35);
  const pileAt = den.at([-0.86, FLOOR + 0.006, 3.3], 1.2);
  pile(pileAt, new Dealer(50), [0, 0, 0.07], 4, 41, { cover: 'naps', back: true });
  cup(den, [0.46, FLOOR + 0.01, 1.94], CUPS[2], 0.8);
  den.card('quiet', [1.112, 5.255, 1.17], [0, -Math.PI / 2, 0], 0.95);
}

export function quietRoom(den: Alcove, heads: number, needles: number) {
  readers(den, heads, needles);
  scarf(den);
  writingDesk(den);
  telescope(den);
  comforts(den);
}
