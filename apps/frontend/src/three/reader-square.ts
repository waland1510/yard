import * as THREE from 'three';
import { bookRow, lyingBook, openVolume } from './book-props';
import { pigeon, pipe, rose } from './court-finds';
import { darker, hedge, shutSides, WHOLE } from './court-kit';
import type { Reach, Rng } from './district-look';
import { isTimeFor } from './foliage-season';
import { DISC } from './front-shapes';
import type { House } from './house-plan';
import { railing } from './ironwork';
import type { Profile } from './lathe';
import type { UvRect } from './mesh-batch';
import { makeRng, pickFloat, pickFrom } from './rng';
import { limb, posed } from './stagecraft/bank-limb';
import { seated } from './still-figure';
import type { Painter, StreetAtlas } from './street-atlas';
import { bevelled, turned } from './street-furniture';
import { buildHouse } from './street-houses';
import { lit, type Point, type Shade, type StreetKit } from './street-kit';
import { FRONTAGE } from './street-plan';
import { bench, lantern, tree } from './street-props';
import { lettering } from './street-shops';

const GRANITE = 0xb9b0ae;
const BRONZE = 0x7f9c8d;
const OAK = 0x7a4f2e;
const BRASS = 0xb08a3c;
const YEW = [0x33573a, 0x3f6844, 0x2b4a33];
const IVY = [0x3a5f3a, 0x4a7042, 0x2f5034];

const reader: Painter = (ctx, _, w, h) => {
  const shine = ctx.createLinearGradient(0, 0, w, h);
  for (const [at, tone] of [
    [0, '#8d7440'],
    [0.45, '#c2a45e'],
    [1, '#7c6535'],
  ] as const)
    shine.addColorStop(at, tone);
  ctx.fillStyle = shine;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#3f3218';
  ctx.lineWidth = 4;
  ctx.strokeRect(11, 11, w - 22, h - 22);
  ctx.fillStyle = '#2a200e';
  lettering(ctx, 'THE UNKNOWN READER', w / 2, h * 0.27, w * 0.84, 40);
  lettering(ctx, 'on the last page since 1851', w / 2, h * 0.52, w * 0.78, 26, 'Georgia, serif');
  lettering(ctx, 'Please do not tell him how it ends.', w / 2, h * 0.76, w * 0.84, 24, 'italic Georgia, serif');
};

const swap: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = '#f4e6c4';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#7d2430';
  lettering(ctx, 'TAKE A BOOK · LEAVE A CLUE', w / 2, h * 0.54, w * 0.92, 34);
};

const bargain: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = '#26302c';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#f3efe2';
  lettering(ctx, 'ALL AT SIXPENCE', w / 2, h * 0.34, w * 0.88, 36);
  ctx.fillStyle = '#f2cf7a';
  lettering(ctx, 'endings sold separately', w / 2, h * 0.7, w * 0.84, 24, 'italic Georgia, serif');
};

const matePuzzle: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = '#fbf5e6';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#2a2521';
  for (const [i, line] of ['Your move, Mr. X.', 'Take your time.', 'We are only', 'watching.  – The Yard'].entries())
    lettering(ctx, line, w / 2, h * (0.2 + i * 0.2), w * 0.86, 24, 'italic Georgia, serif');
};

export const readerSigns = (atlas: StreetAtlas) => ({
  reader: atlas.cell('reader', 520, 230, reader),
  swap: atlas.cell('book-swap', 440, 66, swap),
  bargain: atlas.cell('book-bargain', 330, 158, bargain),
  mate: atlas.cell('chess-note', 230, 150, matePuzzle),
});

function pedestal(kit: StreetKit, plaque: UvRect) {
  const block = (size: number, h: number, y: number, tone = 1, edge = 0.02) => {
    if (kit.fine) kit.shape(bevelled(size, h, size, edge), 'solid', darker(GRANITE, tone), [0, y + h / 2, 0], WHOLE);
    else kit.slab('solid', darker(GRANITE, tone), [0, y + h / 2, 0], [size, h, size]);
  };
  block(2.05, 0.15, 0, 0.86, 0.03);
  block(1.72, 0.14, 0.15, 0.94, 0.03);
  if (kit.fine) block(1.4, 0.1, 0.29, 0.9);
  if (kit.fine) block(1.3, 0.05, 0.39, 1);
  block(1.2, 0.72, kit.fine ? 0.44 : 0.29, 0.97, 0.014);
  if (kit.fine) block(1.28, 0.045, 1.11, 1);
  block(1.42, 0.1, kit.fine ? 1.155 : 1.01, 1, 0.024);
  kit.pane(plaque, 0, kit.fine ? 0.58 : 0.42, 0.612, 0.98, 0.433);
  if (!kit.fine) return;
  for (const side of [-1, 1])
    for (const y of [0.63, 0.965]) kit.ball('iron', 0x5a4724, [side * 0.455, y, 0.614], [0.012, 0.012, 0.006]);
}

const PLINTH = { fine: 1.255, plain: 1.11 };

const LAMP_NECK: readonly (readonly [number, number, number, number])[] = [
  [0, 0, 0, 0.017],
  [0, 0.75, 0, 0.015],
  [0, 1.6, 0.02, 0.014],
  [0, 1.93, 0.2, 0.013],
  [0, 1.96, 0.52, 0.012],
  [0, 1.86, 0.68, 0.012],
];
const LAMP_FOOT: Profile = [
  [0.13, 0],
  [0.13, 0.018],
  [0.1, 0.035],
  [0.04, 0.055],
  [0.024, 0.1],
];
const SHADE: Profile = [
  [0.19, 0],
  [0.195, 0.008],
  [0.17, 0.07],
  [0.1, 0.14],
  [0.05, 0.165],
  [0.03, 0.2],
  [0.001, 0.205],
];

function readingLamp(kit: StreetKit) {
  const sides = kit.fine ? 20 : 8;
  const neck = limb(LAMP_NECK, { sides: kit.fine ? 8 : 4, steps: kit.fine ? 20 : 7 });
  kit.shape(neck, 'iron', BRASS, [0, 0, 0], WHOLE);
  neck.dispose();
  kit.shape(turned('reading lamp foot', LAMP_FOOT, sides), 'iron', BRASS, [0, 0, 0], WHOLE);
  kit.shape(turned('reading lamp shade', SHADE, sides), 'iron', 0x1f5a45, [0, 1.67, 0.71], WHOLE, [0.16, 0, 0]);
  kit.shape(DISC, 'glow', lit(0xffd898, 1.7), [0, 1.678, 0.71], [0.17, 0.17, 1], [Math.PI / 2 + 0.16, 0, 0]);
  kit.light({ colour: 0xffc983, intensity: 0.16, reach: 5 }, [0, 1.5, 1.5]);
}

const LAST_PAGE = new THREE.Matrix4()
  .makeRotationY(Math.PI)
  .multiply(new THREE.Matrix4().makeRotationX(-0.72))
  .setPosition(0, 0.97, 0.47);

function statue(kit: StreetKit) {
  const dark = darker(BRONZE, 0.72);
  for (const [i, [w, h, d, turn]] of [
    [0.9, 0.15, 0.68, 0.14],
    [0.82, 0.12, 0.62, -0.1],
    [0.78, 0.15, 0.58, 0.05],
  ].entries())
    lyingBook(
      kit,
      [0, [0, 0.15, 0.27][i], -0.18],
      turn,
      [w, h, d],
      darker(BRONZE, 0.86 + i * 0.05),
      darker(BRONZE, 1.12)
    );
  posed(
    kit,
    {
      skin: BRONZE,
      hair: dark.getHex(),
      hairstyle: 'crop',
      hat: { kind: 'bowler', colour: darker(BRONZE, 0.88).getHex() },
      beard: true,
      scarf: darker(BRONZE, 0.94).getHex(),
      cut: 'coat',
      coat: darker(BRONZE, 0.95).getHex(),
      legs: darker(BRONZE, 0.8).getHex(),
      shoes: dark.getHex(),
      shirt: BRONZE,
    },
    seated(0.38, {
      lean: 0.1,
      nod: 0.3,
      feet: [
        [0.13, 0.08, 0.5],
        [-0.12, 0.08, 0.36],
      ],
      hands: [
        [0.17, 0.83, 0.38],
        [-0.17, 0.83, 0.38],
      ],
    }),
    { at: [0, 0, -0.08], size: 1.1, grain: kit.fine ? 'near' : 'far' }
  );
  kit.slab('iron', darker(BRONZE, 0.6), [0, 0.52, -0.1], [0.3, 0.22, 0.22]);
  kit.within(LAST_PAGE, () => openVolume(kit, 1.35, darker(BRONZE, 0.8), darker(BRONZE, 1.2), darker(BRONZE, 0.7)));
}

const FINIAL: Profile = [
  [0.03, 0],
  [0.034, 0.012],
  [0.018, 0.024],
  [0.03, 0.05],
  [0.02, 0.078],
  [0.001, 0.09],
];

function bookBox(kit: StreetKit, sign: UvRect) {
  const [w, h, d, y] = [0.66, 0.62, 0.32, 0.94];
  const [paint, trim, roof] = [0x2b6a74, 0xf0e6cf, 0x8c2f38];
  if (!kit.fine) {
    kit.slab('solid', OAK, [0, y / 2, 0], [0.1, y, 0.1]);
    kit.slab('solid', paint, [0, y + h / 2, -0.02], [w, h, d]);
    kit.at(0, y + 0.06, d / 2 - 0.04, 0, () => bookRow(kit, w - 0.12, { tall: 0.24, deep: 0.06 }));
    kit.at(0, y + 0.33, d / 2 - 0.04, 0, () => bookRow(kit, w - 0.12, { tall: 0.2, deep: 0.06 }));
  } else {
    kit.shape(bevelled(0.1, y, 0.1, 0.014), 'solid', OAK, [0, y / 2, -0.03], WHOLE);
    for (const side of [-1, 1]) kit.rod('solid', OAK, [side * 0.22, y, -0.03], [side * 0.03, y - 0.26, -0.03], 0.02);
    const panel = (size: Point, at: Point, tone: Shade = paint) =>
      kit.shape(bevelled(...size, 0.006), 'solid', tone, at, WHOLE);
    panel([w, 0.03, d], [0, y + 0.015, 0]);
    panel([w, 0.03, d], [0, y + h - 0.015, 0]);
    panel([w, h, 0.02], [0, y + h / 2, -d / 2 + 0.01], darker(trim, 0.8));
    panel([w - 0.04, 0.018, d - 0.05], [0, y + 0.31, -0.01], darker(trim, 0.8));
    for (const side of [-1, 1]) {
      panel([0.028, h, d], [side * (w / 2 - 0.014), y + h / 2, 0]);
      panel([0.045, h, 0.02], [side * (w / 2 - 0.022), y + h / 2, d / 2 + 0.008], trim);
    }
    for (const [at, tall] of [
      [y + 0.022, 0.045],
      [y + h - 0.022, 0.045],
      [y + 0.319, 0.016],
    ])
      panel([w, tall, 0.018], [0, at, d / 2 + 0.008], trim);
    kit.at(0, y + 0.03, d / 2 - 0.05, 0, () => bookRow(kit, w - 0.08, { tall: 0.26, deep: 0.18 }));
    kit.at(0, y + 0.32, d / 2 - 0.05, 0, () => bookRow(kit, w - 0.08, { tall: 0.235, deep: 0.18 }));
    kit.sheet('glass', 0xffffff, [-w / 2 + 0.03, y + 0.03, d / 2 + 0.012], [w - 0.06, 0, 0], [0, h - 0.06, 0]);
    kit.ball('iron', BRASS, [w / 2 - 0.045, y + 0.3, d / 2 + 0.028], [0.013, 0.013, 0.013]);
    kit.shape(turned('book box finial', FINIAL, 14), 'solid', trim, [0, y + h + 0.232, 0.02], WHOLE);
  }
  const slope = Math.atan2(0.2, 0.44);
  for (const side of [-1, 1]) {
    kit.slab('solid', roof, [side * 0.205, y + h + 0.125, 0.02], [0.47, 0.022, d + 0.16], [0, 0, side * -slope]);
    if (!kit.fine) continue;
    for (let i = 0; i < 4; i++) {
      const along = 0.05 + i * 0.105;
      kit.shape(
        bevelled(0.118, 0.014, d + 0.18, 0.004),
        'solid',
        darker(roof, i % 2 ? 0.88 : 1.04),
        [side * along * Math.cos(slope), y + h + 0.232 - along * Math.sin(slope), 0.02],
        WHOLE,
        [0, 0, side * (-slope + 0.07)]
      );
    }
  }
  kit.outline('solid', trim, [
    [-w / 2, y + h],
    [w / 2, y + h],
    [0, y + h + 0.17],
  ]);
  kit.at(0, 0, d / 2 + 0.002, 0, () =>
    kit.outline('solid', paint, [
      [-w / 2, y + h],
      [w / 2, y + h],
      [0, y + h + 0.17],
    ])
  );
  kit.pane(sign, 0, y - 0.105, d / 2 + 0.001, 0.62, 0.093);
  if (kit.fine) kit.shape(bevelled(0.65, 0.12, 0.016, 0.004), 'solid', OAK, [0, y - 0.058, d / 2 - 0.009], WHOLE);
}

const PAWN: Profile = [
  [0.016, 0],
  [0.0165, 0.004],
  [0.013, 0.008],
  [0.007, 0.014],
  [0.0055, 0.026],
  [0.0095, 0.03],
  [0.0045, 0.032],
  [0.0085, 0.037],
  [0.0092, 0.043],
  [0.006, 0.049],
  [0.0005, 0.051],
];
const ROOK: Profile = [
  [0.02, 0],
  [0.0205, 0.006],
  [0.015, 0.012],
  [0.0115, 0.022],
  [0.011, 0.042],
  [0.0165, 0.047],
  [0.0165, 0.06],
  [0.011, 0.06],
  [0.01, 0.054],
];
const KING: Profile = [
  [0.022, 0],
  [0.0225, 0.007],
  [0.016, 0.014],
  [0.01, 0.026],
  [0.0085, 0.054],
  [0.0155, 0.059],
  [0.008, 0.063],
  [0.015, 0.082],
  [0.011, 0.088],
  [0.0005, 0.094],
];
const SQUARE = 0.062;

function chess(kit: StreetKit) {
  const [ivory, ebony] = [0xe9dcc0, 0x2f221b];
  const half = SQUARE * 4;
  for (let row = 0; row < 8; row++)
    for (let file = 0; file < 8; file++) {
      const [x, z] = [file * SQUARE - half, row * SQUARE - half];
      kit.floor('ware', (row + file) % 2 ? 0x4a3526 : 0xcdb98f, x, z, x + SQUARE, z + SQUARE, 0.0015);
    }
  const on = (file: number, row: number): Point => [(file - 3.5) * SQUARE, 0.0015, (row - 3.5) * SQUARE];
  const set = (name: string, profile: Profile, colour: Shade, places: readonly (readonly [number, number])[]) => {
    for (const [file, row] of places)
      kit.shape(turned(`chess ${name}`, profile, 14), 'ware', colour, on(file, row), WHOLE);
  };
  set('pawn', PAWN, ivory, [
    [0, 1],
    [1, 1],
    [4, 3],
    [6, 1],
    [7, 2],
  ]);
  set('pawn', PAWN, ebony, [
    [0, 6],
    [2, 5],
    [5, 6],
    [6, 5],
    [3, 4],
  ]);
  set('rook', ROOK, ivory, [[0, 0]]);
  set('rook', ROOK, ebony, [
    [3, 7],
    [1, 2],
  ]);
  set('king', KING, ivory, [[6, 0]]);
  set('king', KING, ebony, [
    [6, 7],
    [5, 2],
  ]);
  for (const [colour, file, row] of [
    [ivory, 6, 0],
    [ebony, 6, 7],
  ]) {
    const [x, y, z] = on(file, row);
    kit.slab('ware', colour, [x, y + 0.103, z], [0.004, 0.02, 0.004]);
    kit.slab('ware', colour, [x, y + 0.105, z], [0.013, 0.004, 0.004]);
  }
  kit.shape(turned('chess pawn', PAWN, 14), 'ware', ivory, [0.31, 0.016, 0.06], WHOLE, [0, 0.4, Math.PI / 2]);
  kit.shape(turned('chess rook', ROOK, 14), 'ware', ivory, [0.31, 0.0195, -0.05], WHOLE, [0, -0.5, Math.PI / 2]);
}

const TABLE_LEG: Profile = [
  [0.26, 0],
  [0.26, 0.05],
  [0.22, 0.08],
  [0.12, 0.13],
  [0.095, 0.2],
  [0.12, 0.38],
  [0.1, 0.55],
  [0.15, 0.62],
  [0.24, 0.66],
];
const STOOL: Profile = [
  [0.2, 0],
  [0.2, 0.035],
  [0.14, 0.07],
  [0.11, 0.16],
  [0.14, 0.32],
  [0.2, 0.37],
  [0.215, 0.39],
  [0.215, 0.43],
  [0.2, 0.445],
  [0.001, 0.45],
];

const CARD = new THREE.Matrix4()
  .makeRotationY(Math.PI / 2 - 0.2)
  .multiply(new THREE.Matrix4().makeRotationX(-0.28))
  .setPosition(-0.35, 0.735, -0.06);

function chessTable(kit: StreetKit, note: UvRect) {
  const sides = kit.fine ? 24 : 7;
  kit.shape(turned('chess table', TABLE_LEG, sides), 'solid', GRANITE, [0, 0, 0], WHOLE);
  if (kit.fine) kit.shape(bevelled(0.82, 0.07, 0.82, 0.018), 'solid', darker(GRANITE, 1.05), [0, 0.695, 0], WHOLE);
  else kit.slab('solid', GRANITE, [0, 0.695, 0], [0.82, 0.07, 0.82]);
  for (const z of [-0.78, 0.78])
    kit.shape(turned('chess stool', STOOL, sides), 'solid', darker(GRANITE, 0.94), [0, 0, z], WHOLE);
  if (!kit.fine) return;
  kit.at(0, 0.731, 0, 0, () => chess(kit));
  kit.within(CARD, () => {
    kit.slab('ware', 0xf6efdc, [0, 0.055, -0.004], [0.17, 0.11, 0.004]);
    kit.pane(note, 0, 0.002, 0, 0.166, 0.108);
  });
}

export interface Square {
  reach?: Reach;
  signs: ReturnType<typeof readerSigns>;
  rail: UvRect;
  blossom: UvRect;
  blooms: readonly number[];
  wall: Shade;
  house: (rng: Rng) => House;
}

const HEART = 14.7;

function petals(kit: StreetKit, rng: Rng, x: number, z: number, blooms: readonly number[]) {
  for (let i = 0; i < 46; i++) {
    const [away, angle] = [Math.sqrt(rng()) * 2.6, rng() * Math.PI * 2];
    const [size, turn, bent] = [pickFloat(rng, 0.018, 0.034), rng() * Math.PI, pickFloat(rng, 0.002, 0.012)];
    kit.at(x + Math.sin(angle) * away, 0.088, z + Math.cos(angle) * away, turn, () =>
      kit.ground('trim', pickFrom(rng, blooms), [
        [0, 0, size],
        [size * 0.62, bent, 0],
        [0, 0.002, -size],
        [-size * 0.62, bent, 0],
      ])
    );
  }
}

export function readerSquare(kit: StreetKit, rng: Rng, square: Square) {
  const { signs, rail, blossom, blooms } = square;
  const half = FRONTAGE + 1.8;
  kit.floor('grass', 0xc9d8d2, -half, 9.2, half, 21.4, 0.07);
  kit.floor('paving', 0xe9dce0, -1.05, 9, 1.05, 21.4, 0.08);
  kit.floor('paving', 0xe9dce0, -3, HEART - 2.7, 3, HEART + 2.7, 0.082);
  kit.at(0, 0, 9, Math.PI, () => {
    for (const side of [-1, 1]) {
      railing(kit, rail, side * FRONTAGE, side * 1.3, 0, 1.25);
      lantern(kit, 0x15171c, lit(0xffc67a, 3.2), true, 2.5, side * 1.1);
      kit.light({ colour: 0xffb566, intensity: 0.4, reach: 9 }, [side * 1.1, 2.77, 0]);
      kit.box('solid', darker(GRANITE, 0.86), [side * 4.75, 0, 0], [6.9, 0.12, 0.24], GRANITE);
    }
  });
  for (const side of [-1, 1]) hedge(kit, rng, [side * 4.75, 0.05, 21.1], [7.1, 0.66, 0.6], YEW);
  const falling = makeRng(rng() * 2 ** 32);
  for (const [x, z, s] of [
    [-5.9, 13.4, 1.45],
    [5.7, 14.8, 1.55],
    [-6.6, 18.4, 1.4],
    [6.5, 18.9, 1.35],
  ]) {
    tree(kit, rng, blossom, x, z, s, blooms, 0x4f4048, 'cherry');
    if (isTimeFor('spring')) petals(kit, falling, x, z, blooms);
  }

  kit.at(0, 0.08, HEART, Math.PI, () => {
    pedestal(kit, signs.reader);
    const top = kit.fine ? PLINTH.fine : PLINTH.plain;
    kit.at(0, top, 0, 0, () => {
      kit.stall((near) => statue(near), { plain: true });
      kit.at(-0.6, 0, -0.16, 0.6, () => readingLamp(kit));
    });
    kit.stall((near) => {
      if (near.seenFrom() > 0 || !near.fine) return;
      pigeon(near, [-0.02, 2.735, -0.03], 0.8);
      pigeon(near, [0.78, 0.29, 0.6], 2.2, 0x8d7c74);
      pipe(near, [0.035, 2.3, 0.18], [0.07, 2.25, 0.33], darker(BRONZE, 0.7));
      rose(near, [0.2, 0.291, 0.74], 1.25);
    });
  });
  for (const side of [-1, 1])
    kit.at(side * 2.62, 0.03, HEART, -side * (Math.PI / 2), () =>
      kit.stall((near) => bench(near, 0, 0), { plain: true })
    );
  kit.at(1.85, 0.03, 11.1, Math.PI + 0.5, () => kit.stall((near) => bookBox(near, signs.swap), { plain: true }));
  kit.floor('paving', 0xd9ccd0, -5.1, 10.6, -2.9, 13.1, 0.083);
  kit.at(-4, 0.06, 11.85, 0.12, () => kit.stall((near) => chessTable(near, signs.mate), { plain: true }));

  shutSides(kit, rng, 22.95, { wall: square.wall, coping: GRANITE, door: 0x5a2338, climber: IVY }, square.reach);
  let x = -13;
  while (x < 13) {
    const next = square.house(rng);
    kit.at(x + next.width / 2, 0, 24.2, Math.PI, () => buildHouse(kit, next, rng, true));
    x += next.width;
  }
}
