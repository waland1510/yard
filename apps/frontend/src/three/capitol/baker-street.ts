import { nameBoard } from '../name-board';
import { cutLetters } from '../raised-word';
import { cutOut, oval, studyShade } from '../stagecraft/baker-street-shade';
import { BOOT, unseenSteps } from '../stagecraft/baker-street-steps';
import type { Painter } from '../street-atlas';
import { lit } from '../street-kit';
import type { Restyle } from '../world-set';
import { lampCarriage, sentryBox, stencilPicture } from './pieces';
import { hovercraft, searchlights, songbirds } from './sky';
import { ordersPicture, postedNotice } from './tower-hill-orders';

const GROUND = 0.06;
const FRONT = -18.6;
const GILT = { face: '#f4dc9a', edge: '#3a1a10', font: '700 {} Georgia, "Times New Roman", serif' };
const WATCH_LAMP = [4.3, GROUND, -12.6] as const;
const ROOF_LAMP = [-9.4, 17.4, -22] as const;
/** On the bare bricks between the street's name and the ledge that baker-house.ts runs above it. */
const STENCIL = { y: 6.28, size: 0.88 } as const;

/** Waist up, with a braid, a quiver and a bow held out in front. */
const ARCHER = [
  cutOut([
    [-0.3, 0],
    [-0.27, 0.58],
    [-0.2, 0.9],
    [-0.06, 1],
    [0.08, 0.99],
    [0.2, 0.88],
    [0.44, 0.96],
    [0.46, 0.89],
    [0.24, 0.66],
    [0.28, 0],
  ]),
  oval(0.01, 1.15, 0.135, 0.165),
  cutOut([
    [0.11, 1.17],
    [0.2, 1.13],
    [0.12, 1.1],
  ]),
  cutOut([
    [-0.08, 1.24],
    [-0.19, 1.1],
    [-0.23, 0.9],
    [-0.2, 0.72],
    [-0.14, 0.74],
    [-0.16, 0.9],
    [-0.12, 1.06],
    [-0.04, 1.12],
  ]),
  cutOut([
    [-0.2, 0.94],
    [-0.34, 1.34],
    [-0.3, 1.36],
    [-0.15, 0.97],
  ]),
  cutOut([
    [-0.24, 0.94],
    [-0.3, 1.42],
    [-0.26, 1.43],
    [-0.19, 0.95],
  ]),
  cutOut([
    [0.42, 0.3],
    [0.51, 0.6],
    [0.55, 0.93],
    [0.51, 1.26],
    [0.42, 1.56],
    [0.435, 1.5],
    [0.485, 1.25],
    [0.515, 0.93],
    [0.485, 0.61],
    [0.435, 0.36],
  ]),
  cutOut([
    [0.416, 0.3],
    [0.428, 0.3],
    [0.428, 1.56],
    [0.416, 1.56],
  ]),
];

/** The kit's songbird on a patch of whitewash, so that it shows on dark brick. */
const daubed: Painter = (ctx, glow, w, h) => {
  stencilPicture(ctx, glow, w, h);
  ctx.globalCompositeOperation = 'destination-over';
  ctx.fillStyle = '#cfc6b4';
  for (const [x, y, wide, tall, lean] of [
    [0.5, 0.42, 0.37, 0.3, -0.08],
    [0.47, 0.6, 0.4, 0.27, 0.06],
    [0.56, 0.5, 0.36, 0.38, 0.14],
  ]) {
    ctx.beginPath();
    ctx.ellipse(w * x, h * y, w * wide, h * tall, lean, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
};

export const bakerStreet: Restyle = {
  without: ['study-shadow'],
  signs: {
    plate: nameBoard({
      text: 'BAKER  STREET',
      field: '#7d1a1a',
      ink: '#f4dc9a',
      edge: '#e7c15a',
      font: '700 {} Georgia, serif',
      size: 0.6,
      glow: 0.5,
    }),
    shop: cutLetters({ ...GILT, text: 'APPROVED BOOKS', glow: 0.4 }),
    number: cutLetters({ ...GILT, text: '221B', glow: 0.3 }),
    station: cutLetters({ ...GILT, text: 'TRIBUTE TRAIN', glow: 0.5 }),
    trains: cutLetters({ ...GILT, text: 'TO THE PLATFORM', glow: 0.5 }),
  },
  add: (stage) => {
    const { kit, atlas, group, onTick } = stage;
    const stencil = atlas.cell('songbird', 192, 192, daubed);
    kit.pane(stencil, 0, STENCIL.y, FRONT + 0.03, STENCIL.size, STENCIL.size);
    studyShade(stage, ARCHER, 0x1a0d0a);

    const orders = atlas.cell(
      'informers',
      256,
      320,
      ordersPicture([
        { text: 'REBELS', size: 0.13, y: 0.32, ink: '#8f1d1b' },
        { text: 'HIDE IN THIS STREET', size: 0.06, y: 0.45 },
        { text: 'TELL A PEACEKEEPER', size: 0.062, y: 0.59 },
        { text: 'WHAT YOU HAVE SEEN', size: 0.062, y: 0.675 },
        { text: 'SILENCE IS TREASON', size: 0.056, y: 0.81, ink: '#8f1d1b' },
        { text: 'A REWARD IN GRAIN AND OIL', size: 0.04, y: 0.9 },
      ])
    );
    postedNotice(kit, orders, [1.9, GROUND, -12.2], [1.2, 1.5], -0.12, 0.85);
    sentryBox(kit, [-4, GROUND, -12.9], 2.5);
    lampCarriage(kit, WATCH_LAMP);
    kit.ball('glow', lit(0xfff2d0, 1.8), ROOF_LAMP, [0.3, 0.3, 0.3]);

    unseenSteps(stage, {
      way: [
        [-3.4, -10.6],
        [-1.6, -12.4],
        [-0.9, -14.2],
        [0, -16.1],
        [0, -16.9],
      ],
      colour: 0xff5a3a,
      print: BOOT,
      size: 0.3,
      faint: 0.2,
    });
    onTick(
      searchlights(group, [
        { at: [WATCH_LAMP[0], GROUND + 0.92, WATCH_LAMP[2]], reach: 60, speed: 0.26 },
        { at: ROOF_LAMP, reach: 70, speed: 0.19, from: 2.4 },
      ])
    );
    onTick(
      songbirds(group, [
        { centre: [0, 12.6, -19], radius: 6.5, speed: 3.2 },
        { centre: [-3, 14.8, -22], radius: 8, speed: -3.6, from: 2 },
        { centre: [3.4, 8.4, -15.6], radius: 2.6, speed: 2.4, from: 4.4 },
      ])
    );
    onTick(hovercraft(group, [{ centre: [0, 30, -22], radius: 27, speed: 6, from: 14.9 }]));
  },
};
