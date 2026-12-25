import type { StreetKit } from '../street-kit';
import type { Restyle } from '../world-set';
import { SIGNS } from './liverpool-street-boards';
import { banner, barrier, brazier, CRIMSON, capitolArt, GILT, sentryBox } from './pieces';
import { flames, hovercraft } from './sky';

const PLAZA = 0.06;
const DECK = 0.92;
const STEPS = { foot: -21.3, tread: 0.36, rise: 0.15, count: 6 } as const;
const GATE = -20.45;

/** Runs from the gate up the steps and across the deck, lying just clear of the stair noses. */
function carpet(kit: StreetKit, half: number) {
  const [from, top] = [STEPS.foot + 0.35, STEPS.foot - STEPS.tread * (STEPS.count - 1) - 0.05];
  const [low, high] = [PLAZA + 0.015, DECK + 0.045];
  const strip = (x: number, w: number, colour: number, lift: number) => {
    kit.sheet('solid', colour, [x, low + lift, GATE + 2], [w, 0, 0], [0, 0, from - GATE - 2]);
    kit.sheet('solid', colour, [x, low + lift, from], [w, 0, 0], [0, high - low, top - from]);
    kit.sheet('solid', colour, [x, high + lift, top], [w, 0, 0], [0, 0, -1.9]);
  };
  strip(-half, half * 2, CRIMSON, 0);
  for (const side of [-1, 1]) strip(side * half - 0.06, 0.12, GILT, 0.004);
}

export const liverpoolStreet: Restyle = {
  signs: SIGNS,
  without: ['city-train'],
  add: ({ kit, atlas, group, onTick }) => {
    const art = capitolArt(atlas);
    for (const side of [-1, 1]) {
      banner(kit, art.banner, [side * 12.91, 15.6, -26.3], [2.2, 4.77]);
      banner(kit, art.banner, [side * 8, 7, -23.62], [1.2, 2.6]);
      sentryBox(kit, [side * 5.9, DECK, -24.7]);
      barrier(kit, [side * 4.4, PLAZA, GATE], 4.4);
    }
    banner(kit, art.banner, [0, 7, -23.62], [1.2, 2.6]);
    carpet(kit, 1.3);
    onTick(
      flames(
        group,
        [-1, 1].map((side) => brazier(kit, [side * 1.8, PLAZA, GATE], 1.1))
      )
    );
    onTick(hovercraft(group, [{ centre: [0, 22, -18], radius: 32, speed: 6, from: 8.4 }]));
  },
};
