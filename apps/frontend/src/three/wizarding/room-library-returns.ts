import * as THREE from 'three';
import { lathed } from '../lathe';
import type { Spot } from '../tube-light';
import { Dealer, pile, shelfOfBooks } from './room-library-books';
import { facingFront } from './room-library-decks';
import { type Alcove, CLOTH, HONEY, LACQUER, TONES } from './room-library-kit';
import { BASKET, DECKS, DOOR, HOUSINGS, LEDGE, WALL } from './room-library-plan';
import { facingWall } from './room-library-seats';
import { quads } from './room-nook';

const { floor: FLOOR } = DECKS[0];

function crate(den: Alcove) {
  const { x, z0 } = HOUSINGS[0];
  const here = den.at([(x + WALL) / 2 - 0.012, LEDGE, z0 + 0.07], Math.PI);
  const [half, deep, high] = [0.2, 0.27, 0.135];
  for (const [y, ink] of [
    [0.035, TONES.honey],
    [high - 0.03, TONES.oak],
  ] as const)
    here.board([half * 2, 0.06, 0.012], ink, [0, y, 0], HONEY, 'lr');
  for (const end of [-1, 1])
    here.board([0.014, high + 0.01, deep], TONES.oak, [end * half, high / 2, -deep / 2 + 0.006], HONEY, 'u');
  here.board([half * 2, high, 0.012], TONES.oak, [0, high / 2, -deep + 0.006], HONEY, 'ulr');
  here.card('warm', [0, 0.042, 0.0075], undefined, 1.02);
  const row = { from: -half + 0.01, to: -0.012, y: 0.004, room: 0.3, z: -0.012 };
  shelfOfBooks(here, new Dealer(70), { ...row, filling: 'lean', seed: 4, free: true });
  const lain = here.at([0.005, 0.004, 0.006 - deep / 2], -Math.PI / 2);
  pile(lain, new Dealer(41), [0, 0, 0], 5, 9, { cover: 'tuesday', back: true });
  const beside = den.at([x + 0.25, LEDGE, z0 + 0.62], Math.PI / 2);
  pile(beside, new Dealer(112), [0, 0, 0], 3, 17, { cover: 'naps', back: true });
}

const FURLED = [
  [0.013, 0.625],
  [0.048, 0.6],
  [0.034, 0.44],
  [0.023, 0.35],
  [0.031, 0.18],
] as const;

function umbrella(den: Alcove, [x, y, z]: Spot, lean: number, colour: number, way: 1 | -1) {
  const one = den.tilted([x, y, z], [0, way * 0.25, lean]);
  const folds = den.fine ? 12 : 8;
  const made = new THREE.PlaneGeometry(1, 1, folds, FURLED.length - 1);
  const { position } = made.attributes;
  const [cloth, hue] = [new THREE.Color(colour), new THREE.Color()];
  const colours: number[] = [];
  for (let i = 0; i < position.count; i++) {
    const [column, row] = [i % (folds + 1), Math.floor(i / (folds + 1))];
    const [wide, high] = FURLED[row];
    const isIn = column % 2 === 1;
    const turn = (column / folds) * Math.PI * 2;
    const out = wide * (isIn ? 0.6 : 1);
    position.setXYZ(i, Math.sin(turn) * out, high + (isIn && row === 1 ? 0.028 : 0), Math.cos(turn) * out);
    hue.copy(cloth).multiplyScalar(isIn ? 0.5 : 1);
    colours.push(hue.r, hue.g, hue.b);
  }
  made.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  made.computeVertexNormals();
  one.painted(made, CLOTH);
  const strap = [
    [0.0255, 0.336],
    [0.0255, 0.362],
  ] as const;
  one.shape(lathed(strap, 6), TONES.honey, undefined, CLOTH);
  one.pipe(
    [
      [0, 0.6, 0],
      [0, 0.725, 0],
      [way * 0.014, 0.762, 0],
      [way * 0.042, 0.772, 0],
      [way * 0.066, 0.75, 0],
      [way * 0.068, 0.716, 0],
    ],
    0.0088,
    TONES.oak,
    LACQUER,
    den.fine ? 5 : 3,
    1
  );
}

function basket(den: Alcove) {
  const { z, deep, half } = BASKET;
  const wall = facingWall(den, 1);
  const here = wall.at([z, FLOOR, deep / 2 + 0.02]);
  const [sides, high] = [den.fine ? 9 : 6, 0.34];
  const rim = Array.from({ length: sides + 1 }, (_, i): readonly [number, number] => {
    const turn = (i / sides) * Math.PI * 2;
    return [Math.sin(turn), Math.cos(turn)];
  });
  rim.slice(1).forEach(([x1, z1], i) => {
    const [x0, z0] = rim[i];
    const [low, top] = [half * 0.8, half];
    here.quad(
      'wicker',
      [
        [x0 * low, 0.01, z0 * low],
        [x1 * low, 0.01, z1 * low],
        [x1 * top, high, z1 * top],
        [x0 * top, high, z0 * top],
      ],
      [0, 0, 0.4, 1]
    );
  });
  const inside = [
    [half * 1.05, high - 0.012],
    [half * 1.04, high + 0.008],
    [half * 0.9, high],
    [half * 0.8, high * 0.5],
    [0, high * 0.45],
  ] as const;
  here.shape(lathed(inside, sides), 0x7a5426, undefined, HONEY);
  umbrella(here, [-0.046, 0.05, 0.004], -0.02, 0x3f6138, 1);
  umbrella(here, [0.046, 0.05, -0.012], 0.02, TONES.rust, -1);
  const [gx, gz] = [-half * 0.72, half * 0.72];
  const glove = (points: readonly (readonly [number, number])[]) =>
    points.map(([a, b]): Spot => [gx + a * 0.72, high + b, gz + a * 0.72 + 0.006]);
  here.shape(
    quads([
      glove([
        [-0.03, 0.014],
        [0.03, 0.014],
        [0.034, -0.075],
        [-0.03, -0.075],
      ]),
      glove([
        [0.03, -0.02],
        [0.062, -0.075],
        [0.046, -0.085],
        [0.026, -0.055],
      ]),
      ...[-0.02, 0.0, 0.021].map((x, i) =>
        glove([
          [x - 0.009, -0.074],
          [x + 0.009, -0.074],
          [x + 0.007, -0.118 - (i % 2) * 0.012],
          [x - 0.007, -0.118 - (i % 2) * 0.012],
        ])
      ),
    ]),
    TONES.lilac,
    undefined,
    CLOTH
  );
  wall.card('found', [1.715, 1.02, 0.006]);
}

export function returns(den: Alcove) {
  crate(den);
  basket(den);
  den.card('route', [-0.78, 1.625, DOOR + 0.047], facingFront, 0.98);
}
