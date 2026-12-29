import { broomRider } from '../enchantments';
import { nameBoard } from '../name-board';
import type { Restyle } from '../world-set';
import { fickleBoards, SIGNS } from './liverpool-street-boards';
import { carpets } from './liverpool-street-carpets';
import { broomRack, runaway, trolleys } from './liverpool-street-luggage';

export const liverpoolStreet: Restyle = {
  signs: SIGNS,
  without: ['stansted-express', 'city-train'],
  *add(stage) {
    const { atlas, group, onTick, fine } = stage;
    carpets(stage);
    yield;
    fickleBoards(stage);
    trolleys(stage);
    runaway(stage);
    broomRack(
      stage,
      atlas.cell(
        'brooms',
        480,
        132,
        nameBoard({
          text: 'SHORT-STAY BROOMS',
          field: '#4a1224',
          ink: '#ffe2a0',
          font: '700 {} Georgia, serif',
          size: 0.5,
          glow: 0.5,
        })
      )
    );
    onTick(
      broomRider(group, { centre: [1, 13.4, -20], radius: 8.5, speed: -4.4, from: 1.1 }, 0x4a1a3a, 0xd9a24e, fine)
    );
    if (fine)
      onTick(broomRider(group, { centre: [-2, 17, -24], radius: 14, speed: -5.2, from: 4 }, 0x1f3a52, 0xc23a3a));
  },
};
