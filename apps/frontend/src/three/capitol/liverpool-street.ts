import type { UvRect } from '../mesh-batch';
import type { StreetKit } from '../street-kit';
import type { Restyle } from '../world-set';
import { SIGNS } from './liverpool-street-boards';
import { banner, barrier, brazier, capitolArt, GILT, sentryBox } from './pieces';
import { type Course, type Flight, flight, redCarpet } from './red-carpet';
import { flames, hovercraft } from './sky';

const PLAZA = 0.06;
const DECK = 0.92;
const STEPS: Flight = { foot: -21.3, floor: PLAZA, first: 0.175, rise: 0.15, tread: 0.36, count: 6 };
const GATE = -20.45;

const COURSE: Course = [[GATE + 2, PLAZA], ...flight(STEPS), [-25.1, DECK]];

function canopyBanner(kit: StreetKit, cloth: UvRect, x: number) {
  for (const side of [-0.45, 0.45]) kit.rod('solid', GILT, [x + side, 7, -23.62], [x + side, 8.55, -23.62], 0.022);
  banner(kit, cloth, [x, 7, -23.62], [1.2, 2.6]);
}

export const liverpoolStreet: Restyle = {
  signs: SIGNS,
  without: ['city-train'],
  add: (stage) => {
    const { kit, atlas, group, onTick } = stage;
    const art = capitolArt(atlas);
    for (const side of [-1, 1]) {
      banner(kit, art.banner, [side * 12.91, 15.6, -26.3], [2.2, 4.77], 0.52);
      canopyBanner(kit, art.banner, side * 8);
      sentryBox(kit, [side * 5.9, DECK, -24.7]);
      barrier(kit, [side * 4.4, PLAZA, GATE], 4.4);
    }
    canopyBanner(kit, art.banner, 0);
    redCarpet(stage, COURSE, 1.3);
    onTick(
      flames(
        group,
        [-1, 1].map((side) => brazier(kit, [side * 1.8, PLAZA, GATE], 1.1))
      )
    );
    onTick(hovercraft(group, [{ centre: [0, 22, -18], radius: 32, speed: 6, from: 8.4 }]));
  },
};
