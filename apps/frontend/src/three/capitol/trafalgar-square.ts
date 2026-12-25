import type { Restyle } from '../world-set';
import {
  barrier,
  broadcastPicture,
  capitolArt,
  GILT,
  mastScreen,
  stage as platform,
  reapingBowl,
  SOOT,
  STEEL,
  torch,
} from './pieces';
import { flames, hovercraft } from './sky';

const PAVING = 0.066;
/** Between the bollards and where London's pigeons settle. */
const STAGE = { z: -9, wide: 9, deep: 2.8, high: 0.9 };
/** One each side, so Nelson's column still stands between them. */
const SCREEN = { x: 7.1, z: -13.3, wide: 4.6, high: 2.6, lift: 4.5, turn: 0.3 };
const HUNG = SCREEN.lift + SCREEN.high - 0.1;
const BANNER = { wide: 1.5, high: 3.3 };

export const trafalgarSquare: Restyle = {
  without: ['shopping-bags'],
  atlas: [1024, 512],
  add: ({ kit, atlas, group, fine, onTick }) => {
    const show = atlas.cell('reaping-broadcast', 720, 408, broadcastPicture('THE REAPING', 'ATTENDANCE IS MANDATORY'));
    const { banner, seal } = capitolArt(atlas);
    const { z, wide, deep, high } = STAGE;
    const top = PAVING + high;

    platform(kit, [0, PAVING, z], [wide, deep], high);
    for (const side of [-1, 1]) {
      reapingBowl(kit, [side * 2.5, top, z + 0.2]);
      kit.pane(seal, side * 3.1, PAVING + 0.14, z + deep / 2 + 0.02, 0.62, 0.62);
      barrier(kit, [side * 5.4, PAVING, -6.4], 6);
      barrier(kit, [side * 5.5, PAVING, z - 0.4], 3.6, Math.PI / 2);
    }
    kit.post('solid', SOOT, [0, top, z + 0.5], 0.028, 1.22);
    kit.ball('solid', STEEL, [0, top + 1.27, z + 0.5], [0.055, 0.08, 0.055]);

    for (const side of [-1, 1]) {
      kit.at(side * SCREEN.x, PAVING, SCREEN.z, -side * SCREEN.turn, () => {
        const inner = -side * (SCREEN.wide / 2);
        mastScreen(kit, show, [0, 0, 0], [SCREEN.wide, SCREEN.high], SCREEN.lift);
        kit.rod('solid', GILT, [inner, HUNG, 0], [inner - side * (BANNER.wide + 0.5), HUNG, 0], 0.04);
        kit.pane(banner, inner - side * (BANNER.wide / 2 + 0.3), HUNG - BANNER.high, 0.04, BANNER.wide, BANNER.high);
      });
    }

    if (fine) {
      const fires = [-1, 1].flatMap((side) => [
        torch(kit, [side * (wide / 2 + 0.5), PAVING, z + deep / 2 + 0.3], 3.4),
        torch(kit, [side * (wide / 2 + 0.5), PAVING, z - deep / 2 - 0.3], 3.4),
      ]);
      onTick(flames(group, fires, 0.8));
    }
    onTick(hovercraft(group, [{ centre: [0, 24, -22], radius: 34, speed: 6, from: 16.8 }]));
  },
};
