import { HEART, STAR } from '../confections';
import { nameBoard } from '../name-board';
import { engine, HALL, TRACK, WALL } from '../stagecraft/kings-cross-engine';
import { type StreetKit, tinted } from '../street-kit';
import type { Restyle } from '../world-set';
import { heartFrame, heartSteam, plainFront, sweetheartWindow } from './kings-cross-heart';
import { balloonsRoundTheArches, bellhopCart, pinkCarpet, roseTrees } from './kings-cross-welcome';
import { bow } from './ribbon-bow';

const HOT = 0xff2f8a;

function finery(kit: StreetKit) {
  bow(kit, [0, 3.72, -0.12], 1.25, 0xffffff);
  kit.shape(STAR, 'trim', 0xffd36e, [0, 2.35, -0.2], [1.15, 1.15, 0.8]);
  for (const side of [-1, 1])
    kit.shape(HEART, 'trim', 0xffffff, [side * 1.02, 1.95, -2.9], [0.8, 0.8, 0.5], [0, Math.PI / 2, 0]);
}

function candyTrack(kit: StreetKit) {
  for (const side of [-1, 1])
    kit.slab('trim', 0xfffaf2, [HALL.x + side * 1.13, TRACK - 0.06, WALL + 3.6], [0.13, 0.12, 9]);
  for (let i = 0; i < 12; i++)
    kit.slab('trim', i % 2 ? 0xffffff : HOT, [HALL.x, TRACK - 0.2, WALL + 7.8 - i * 0.78], [2.9, 0.14, 0.36]);
}

export const kingsCross: Restyle = {
  signs: {
    name: nameBoard({
      text: '♥ King’s Cross ♥',
      field: '#d81b78',
      ink: '#ffffff',
      edge: '#ffd9ea',
      font: 'italic 700 {} "Snell Roundhand", "Brush Script MT", cursive',
      size: 0.8,
      glow: 0.3,
    }),
  },
  without: ['station-facade'],
  paint: (colour, { name }) => {
    if (name === 'set-wall') colour.multiply(tinted(0xffd3df, 0.8));
  },
  add: ({ kit, rng, group, fine, onTick }) => {
    onTick(sweetheartWindow(group, fine));
    heartFrame(kit);
    if (!fine) plainFront(kit);
    onTick(engine(group, fine, { paint: 0xff6fae, trim: 0xffd98a, dark: 0xd8187a, lamp: 0xfff0d0 }, finery));
    candyTrack(kit);
    onTick(heartSteam(group));
    balloonsRoundTheArches(kit, rng);
    pinkCarpet(kit);
    roseTrees(kit, rng);
    bellhopCart(kit);
  },
};
