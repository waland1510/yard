import { sideBills } from '../premiere-front';
import type { Restyle } from '../world-set';
import { card, longDelay, marquee, sequel, theatreName } from './leicester-square-art';
import { hangBlinds, type Parked, park } from './parked';
import { condo, condoPicture, crane, streetcar } from './pieces';
import { rocco } from './rocco';
import { ledBoard } from './signs';
import { saloon } from './vehicle-art-riders';

const CONDOS = [
  [-15, 41, 11, 0xd9e6ea],
  [15.5, 35, 12, 0xffffff],
  [27, 46, 12, 0xb9cdd8],
  [-26.5, 33, 12, 0xf1e6d8],
] as const;
const STAR: Parked = { kind: 'streetcar', at: [0, 0.1, -19.5], pole: false };

export const leicesterSquare: Restyle = {
  without: ['premiere-name', 'premiere-sign', 'premiere-poster', 'premiere-bills'],
  atlas: [1024, 640],
  *add({ kit, atlas, fine, group }) {
    const name = atlas.cell('name', 480, 66, theatreName);
    const blind = atlas.cell('blind', 256, 48, ledBoard(['ON ITS WAY']));
    const aboard = atlas.cell('saloon', 250, 48, saloon);
    const sign = atlas.cell('sign', 960, 150, marquee);
    const posters = [atlas.cell('delay', 210, 374, longDelay), atlas.cell('sequel', 210, 374, sequel)];
    const glass = atlas.cell('condo', 128, 256, condoPicture);
    const cards = (
      [
        ['MIND', 'THE GAP', '#1c4a5a'],
        ['LOST', 'MITTEN', '#5a1c34'],
        ['SHUTTLE', 'BUS', '#3b4a1c'],
      ] as const
    ).map(([top, foot, tone]) => atlas.cell(top, 90, 136, card(top, foot, tone)));

    kit.pane(name, 0, 7.435, fine ? -22.56 : -22.21, 13.18, 1.75);
    kit.pane(sign, 0, 4.265, fine ? -19.58 : -19.44, 13.42, 2.09);
    for (const [i, side] of [-1, 1].entries()) {
      kit.pane(posters[i], side * 9.66, 2.75, fine ? -22.04 : -21.56, 3.84, 6.84);
      if (!fine) continue;
      for (let k = -1; k <= 1; k++) kit.pane(cards[k + 1], side * 9.66 + k * 1.24, 1.12, -22.03, 0.86, 1.29);
    }

    if (fine) {
      sideBills(kit, cards);
      yield* park(group, [STAR]);
      hangBlinds(kit, blind, STAR);
    } else streetcar(kit, STAR.at, 0, { blind, aboard }, 8);
    rocco(kit, [-1.25, 0.18, -11.6], { size: 1.35, yaw: 0.15 });
    kit.at(-1.25, 0.18, -11.6, 0.15, () => {
      for (const side of [-1, 1]) kit.ball('solid', 0xd1262c, [side * 0.1, 0.63, 0.25], [0.1, 0.075, 0.04]);
    });

    for (const [x, height, width, tone] of fine ? CONDOS : CONDOS.slice(0, 2))
      condo(kit, glass, [x, 0, -46], [width, height, width], tone);
    crane(kit, [3, 0, -50], 38, 0.5);
  },
};
