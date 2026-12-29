import { owls } from '../enchantments';
import { nameBoard } from '../name-board';
import { cutLetters } from '../raised-word';
import { cutOut, oval, studyShade } from '../stagecraft/baker-street-shade';
import { BOOT, unseenSteps } from '../stagecraft/baker-street-steps';
import { raven } from '../wizard-props';
import type { Restyle } from '../world-set';
import { huntingLens } from './baker-street-lens';
import { crystalBall, pipeAhead, roofPipe, smokeRings } from './baker-street-smoke';

const GILT = { face: '#f3cd7c', edge: '#3a1a10', font: '700 {} Georgia, "Times New Roman", serif' };

const WIZARD = [
  cutOut([
    [-0.33, 0],
    [-0.3, 0.6],
    [-0.2, 0.92],
    [-0.07, 1],
    [0.09, 0.98],
    [0.2, 0.86],
    [0.47, 1.02],
    [0.5, 0.95],
    [0.27, 0.62],
    [0.32, 0],
  ]),
  oval(0.01, 1.12, 0.14, 0.17),
  cutOut([
    [0.1, 1.12],
    [0.22, 1.09],
    [0.12, 1.05],
  ]),
  cutOut([
    [-0.33, 1.2],
    [0.32, 1.26],
    [0.31, 1.3],
    [0.16, 1.3],
    [0.02, 1.62],
    [-0.2, 1.78],
    [-0.13, 1.56],
    [-0.16, 1.26],
    [-0.33, 1.24],
  ]),
  cutOut([
    [0.46, 0.98],
    [0.62, 1.42],
    [0.645, 1.41],
    [0.5, 0.96],
  ]),
];

export const bakerStreet: Restyle = {
  without: ['study-shadow'],
  signs: {
    plate: nameBoard({
      text: '✦ BAKER STREET ✦',
      field: '#221433',
      ink: '#f3d58c',
      edge: '#b88a3c',
      font: '700 {} Georgia, serif',
      size: 0.66,
      glow: 0.7,
    }),
    shop: cutLetters({ ...GILT, text: 'CLUES & CURSES', glow: 0.6 }),
    number: cutLetters({ ...GILT, text: '221B', glow: 0.5 }),
    station: cutLetters({ ...GILT, text: 'PORTKEYS', glow: 0.7 }),
    trains: cutLetters({ ...GILT, text: 'THIS WAY, PROBABLY', glow: 0.7 }),
  },
  *add(stage) {
    yield* pipeAhead(stage.fine);
    const { kit, group, fine, onTick } = stage;
    huntingLens(stage);
    smokeRings(stage, roofPipe(kit, [-3.35, 13.1, -21]));
    crystalBall(stage, [4.72, 3.92, -17.95], 0.62);
    for (const side of [-1, 1]) raven(kit, [side * 6.55, 11.54, -18.7], side * -0.7);
    studyShade(stage, WIZARD, 0x1c0d18);
    unseenSteps(stage, {
      way: [
        [-3.4, -10.6],
        [-1.6, -12.4],
        [-0.9, -14.2],
        [0, -16.1],
        [0, -16.9],
      ],
      colour: 0x3fd0ff,
      print: BOOT,
      size: 0.3,
      faint: 0.3,
    });
    onTick(
      owls(
        group,
        [
          { centre: [-1, 15.4, -21], radius: 8.5, speed: 2.8, from: 0.9 },
          { centre: [3, 12.8, -15], radius: 6, speed: -3.2, from: 3.6 },
        ],
        fine
      )
    );
  },
};
