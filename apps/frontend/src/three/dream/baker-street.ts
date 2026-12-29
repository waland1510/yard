import * as THREE from 'three';
import { nameBoard } from '../name-board';
import { cutLetters } from '../raised-word';
import { cutOut, oval, studyShade } from '../stagecraft/baker-street-shade';
import { BARE, HEEL, unseenSteps } from '../stagecraft/baker-street-steps';
import type { Restyle } from '../world-set';
import { boutique, sketch } from './baker-street-art';
import { deerstalker, tweed } from './baker-street-hat';
import { heartSmoke } from './baker-street-hearts';
import { pinkShoe } from './baker-street-shoe';
import { heartGlass } from './baker-street-sign';

const SCRIPT = 'italic 700 {} "Snell Roundhand", "Brush Script MT", cursive';
const LETTER = { face: '#ffffff', edge: '#d81b78', font: '700 {} Georgia, "Times New Roman", serif' };
const PALE_BRICK = new THREE.Color(2.7, 1.95, 2.15);

const SLEUTH = [
  cutOut([
    [-0.36, 0],
    [-0.13, 0.52],
    [-0.21, 0.92],
    [-0.05, 1],
    [0.07, 1],
    [0.18, 0.88],
    [0.44, 0.98],
    [0.46, 0.91],
    [0.2, 0.74],
    [0.13, 0.52],
    [0.36, 0],
  ]),
  oval(0.01, 1.16, 0.14, 0.17),
  cutOut([
    [0.12, 1.18],
    [0.205, 1.13],
    [0.12, 1.1],
  ]),
  cutOut([
    [-0.1, 1.26],
    [-0.3, 1.24],
    [-0.42, 1.02],
    [-0.38, 0.74],
    [-0.27, 0.92],
    [-0.22, 1.1],
    [-0.08, 1.14],
  ]),
  cutOut([
    [-0.28, 1.27],
    [0.34, 1.24],
    [0.16, 1.32],
    [0.12, 1.42],
    [0.01, 1.48],
    [-0.1, 1.43],
    [-0.15, 1.33],
  ]),
  oval(0.5, 1.1, 0.13, 0.13),
];

export const bakerStreet: Restyle = {
  without: ['study-shadow'],
  paint: (colour, { name }) => {
    if (name === 'set-wall') colour.lerp(PALE_BRICK, 0.45);
  },
  signs: {
    plate: nameBoard({
      text: '♥ Baker Street ♥',
      field: '#d81b78',
      ink: '#ffffff',
      edge: '#ffd9ea',
      font: SCRIPT,
      size: 0.8,
      glow: 0.45,
    }),
    shop: cutLetters({ ...LETTER, text: 'CLUES & SHOES', glow: 0.35 }),
    number: cutLetters({ ...LETTER, text: '221B', glow: 0.3 }),
    station: cutLetters({ ...LETTER, text: 'STATION', glow: 0.3 }),
    trains: cutLetters({ ...LETTER, text: 'TO THE SALES', glow: 0.3 }),
    books: boutique,
    chart: sketch,
  },
  *add(stage) {
    const { kit, atlas } = stage;
    deerstalker(kit, atlas.cell('tweed', 256, 256, tweed), [0, 12, -21], 0.32, 0.36);
    heartGlass(stage, [-4.66, 6.6, -16.9], 2.3, -18.5);
    yield;
    pinkShoe(kit, [4.95, 3.9, -18.15], -Math.PI / 2, 1.7);
    yield;
    const tag = atlas.cell(
      'tag',
      230,
      64,
      nameBoard({
        text: 'NOT A CLUE',
        field: '#fff6ee',
        ink: '#d81b78',
        edge: '#ff5fa8',
        font: '700 {} Georgia, serif',
      })
    );
    kit.slab('trim', 0xfff6ee, [4.55, 3.5, -17.62], [2.24, 0.64, 0.05]);
    kit.pane(tag, 4.55, 3.2, -17.59, 2.16, 0.6);
    studyShade(stage, SLEUTH, 0xb01560);
    heartSmoke(
      stage,
      [
        [-5.1, 13.7, -20],
        [5.1, 13.7, -20],
      ],
      4,
      4.6,
      0.95
    );
    unseenSteps(stage, {
      way: [
        [-3.4, -10.6],
        [-1.6, -12.4],
        [-0.9, -14.2],
        [0, -16.1],
        [0, -16.9],
      ],
      colour: 0xf02f8c,
      print: `mix(${HEEL},${BARE},odd)`,
      size: 0.32,
      additive: false,
      faint: 0.45,
    });
  },
};
