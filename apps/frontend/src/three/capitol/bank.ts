import { DISC } from '../front-shapes';
import { nameBoard } from '../name-board';
import type { Restyle } from '../world-set';
import { ledgerPicture, oddsTape } from './bank-odds';
import { banner, brazier, CRIMSON, capitolArt, MARBLE, screen } from './pieces';
import { flames, hovercraft, sponsorGifts } from './sky';
import { victorStatue } from './victors';

const BOARD = { x: 11.05, y: 1, z: -25.4, size: [6.2, 3.3] } as const;

export const bank: Restyle = {
  without: ['gherkin', 'bank-second-hand', 'bank-tape', 'bank-sign', 'bank-dial'],
  atlas: [1024, 512],
  add: ({ kit, atlas, group, fine, onTick, keep }) => {
    const art = capitolArt(atlas);
    const name = atlas.cell(
      'exchange-name',
      500,
      46,
      nameBoard({
        text: 'THE SPONSORS’ EXCHANGE',
        field: '#7d1a1a',
        ink: '#f4dc9a',
        edge: '#e7c15a',
        font: '700 {} Georgia, serif',
        size: 0.7,
      })
    );
    const odds = atlas.cell(
      'exchange-odds',
      372,
      198,
      ledgerPicture('TRIBUTE ODDS', [
        ['DISTRICT 1', '3-1', 1],
        ['DISTRICT 2', '5-2', -1],
        ['DISTRICT 4', '4-1', 1],
        ['DISTRICT 7', '9-1', -1],
        ['DISTRICT 11', '12-1', 1],
        ['DISTRICT 12', '40-1', 1],
      ])
    );
    const gifts = atlas.cell(
      'exchange-gifts',
      372,
      198,
      ledgerPicture('GIFTS BY PARACHUTE', [
        ['MATCHES', '25'],
        ['BROTH', '45', 1],
        ['BREAD', '60', 1],
        ['WATER', '80', 1],
        ['NIGHT GLASSES', '350', -1],
        ['BURN SALVE', '900', 1],
      ])
    );

    const [front, y, z] = fine ? [-23.5, 11.05, -24.9] : [-23.15, 11.56, -24.2];
    kit.box('solid', CRIMSON, [0, 7.3, front - 0.1], [13.3, 1.36, 0.2]);
    kit.pane(name, 0, 7.4, front + 0.03, 12.9, 1.16);
    kit.shape(DISC, 'pane', 0xffffff, [0, y, z], [1.96, 1.96, 1], [0, 0, 0], art.seal);
    onTick(oddsTape(group, fine ? -26.64 : -26.1, keep));

    for (const side of [-1, 1]) {
      kit.box('solid', MARBLE, [side * BOARD.x, 0, BOARD.z - 0.1], [BOARD.size[0] + 0.7, BOARD.y, 0.7]);
      screen(kit, side < 0 ? odds : gifts, [side * BOARD.x, BOARD.y, BOARD.z], BOARD.size);
      banner(kit, art.banner, [side * 5.22, 7, -23.95], [0.9, 3.7]);
      victorStatue(kit, [side * 3.3, 0.05, -20], 1.35, -side * 0.25, {
        arms: side < 0 ? 'spear' : 'trident',
        leftHanded: side < 0,
      });
    }
    onTick(
      flames(
        group,
        [-5.4, 5.4].map((x) => brazier(kit, [x, 0.05, -13.4], 1.3)),
        1.2
      )
    );
    onTick(
      sponsorGifts(group, [
        { x: -4, z: -15, top: 18 },
        { x: 5, z: -17, top: 21, from: 0.4 },
        { x: 0, z: -21, top: 24, from: 0.7 },
      ])
    );
    onTick(hovercraft(group, [{ centre: [0, 30, -34], radius: 26, speed: 6.5, from: 2 }]));
  },
};
