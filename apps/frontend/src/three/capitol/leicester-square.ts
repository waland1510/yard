import { nameBoard } from '../name-board';
import { sideBills } from '../premiere-front';
import type { Restyle } from '../world-set';
import { bannerPicture } from './emblem';
import { interviewSet, playbill } from './leicester-square-art';
import { barrier, brazier, broadcastPicture, countdownPicture, screen, stage, torch } from './pieces';
import { flames, hovercraft } from './sky';

const CARPET = 0.2;
const STAGE = { z: -20.3, wide: 3.7, deep: 2.4, tall: 0.8 };
const TOWER = 9.66;

export const leicesterSquare: Restyle = {
  without: ['premiere-name', 'premiere-sign', 'premiere-poster', 'premiere-bills'],
  atlas: [1040, 1024],
  add: ({ kit, atlas, group, fine, onTick }) => {
    const name = atlas.cell(
      'name',
      1000,
      134,
      nameBoard({
        text: 'THE  CAPITOL  PLAYHOUSE',
        field: '#1b1716',
        ink: '#f4dc9a',
        edge: '#8f1d1b',
        font: '700 {} Georgia, serif',
        size: 0.6,
      })
    );
    const marquee = atlas.cell('marquee', 1000, 156, countdownPicture('00:14:59', 'UNTIL THE INTERVIEWS BEGIN'));
    const live = atlas.cell(
      'big-screen',
      640,
      288,
      broadcastPicture('TONIGHT  ·  THE TRIBUTES SPEAK', 'LIVE ON EVERY SCREEN IN PANEM')
    );
    const bills = [
      playbill(
        {
          above: 'TONIGHT',
          title: ['THE', 'TRIBUTES'],
          below: ['IN THEIR', 'OWN WORDS'],
          small: ['ATTENDANCE', 'IS AN HONOUR'],
        },
        -1
      ),
      playbill(
        {
          above: 'TOMORROW',
          title: ['THE', 'ARENA'],
          below: ['AWAITS', 'THEM'],
          small: ['VIEWING IS', 'MANDATORY'],
        },
        1
      ),
    ].map((picture, i) => atlas.cell(`bill-${i}`, 180, 320, picture));
    const pennant = atlas.cell('bill', 130, 196, bannerPicture());

    kit.pane(name, 0, 7.435, fine ? -22.56 : -22.21, 13.18, 1.75);
    kit.pane(marquee, 0, 4.265, fine ? -19.58 : -19.44, 13.42, 2.09);
    screen(kit, live, [0, 9.45, -21.75], [10.4, 4.7]);
    for (const [i, side] of [-1, 1].entries()) {
      kit.pane(bills[i], side * TOWER, 2.75, fine ? -22.04 : -21.56, 3.84, 6.84);
      if (fine) for (let k = -1; k <= 1; k++) kit.pane(pennant, side * TOWER + k * 1.24, 1.12, -22.03, 0.86, 1.29);
      barrier(kit, [side * 6.3, 0.06, -13.7], 8.4, side * (Math.PI / 4));
    }
    if (fine) sideBills(kit, [pennant]);

    stage(kit, [0, CARPET, STAGE.z], [STAGE.wide, STAGE.deep], STAGE.tall);
    const floor = CARPET + STAGE.tall;
    interviewSet(kit, floor, STAGE.z - 0.35);
    const front = STAGE.z + STAGE.deep / 2 - 0.4;
    onTick(
      flames(group, [
        brazier(kit, [-1.48, floor, front], 0.8),
        brazier(kit, [1.48, floor, front], 0.8),
        torch(kit, [-2.5, 0.07, -10.25], 3),
        torch(kit, [2.5, 0.07, -10.25], 3),
      ])
    );
    onTick(hovercraft(group, [{ centre: [0, 31, -27], radius: 24, speed: 6, from: 15.9 }]));
  },
};
