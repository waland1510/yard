import { WATER_LEVEL } from '../serpentine';
import type { Restyle } from '../world-set';
import { brazier, cornucopia, countdownPicture, supplies, tributePlate } from './pieces';
import { flames, hovercraft, type Patrol, songbirds } from './sky';

/** London's rowing boat circles this spot six metres out, and the swans keep to the near water. */
const ISLAND = { z: -25, radius: 3.7, top: WATER_LEVEL + 0.22 };
const RING = 8.3;
const PLATES = 12;
const BIRDS: readonly Patrol[] = [
  { centre: [-3, 4.2, -10], radius: 3.4, speed: 3.2 },
  { centre: [4, 5.6, -13], radius: 5, speed: -4, from: 2 },
  { centre: [0, 7.5, -20], radius: 8, speed: 5, from: 4 },
  { centre: [-6, 6.2, -17], radius: 4.4, speed: -3.6, from: 1 },
  { centre: [2, 3.6, -9.5], radius: 2.6, speed: 2.8, from: 3 },
  { centre: [1, 5.2, -25], radius: 4.2, speed: -3, from: 5 },
];

export const hydePark: Restyle = {
  add: ({ kit, atlas, group, onTick }) => {
    const { z, radius, top } = ISLAND;
    kit.post('solid', 0x7f7a6a, [0, WATER_LEVEL - 0.5, z], radius + 0.45, 0.56);
    kit.post('solid', 0xcdb98c, [0, WATER_LEVEL - 0.4, z], radius, top - WATER_LEVEL + 0.4);
    cornucopia(kit, [0, top, z + 1.6], 0.95, 0.2);
    supplies(kit, [-0.4, top, z + 2.7], 1.25, 0.1);
    const fires = [-1, 1].map((side) => brazier(kit, [side * 2.9, top, z + 1.3], 0.9));

    for (let i = 0; i < PLATES; i++) {
      const turn = (i / PLATES) * Math.PI * 2;
      const [x, pz] = [Math.sin(turn) * RING, z + Math.cos(turn) * RING];
      kit.post('solid', 0x59626b, [x, WATER_LEVEL - 0.5, pz], 0.62, 0.62);
      tributePlate(kit, [x, WATER_LEVEL + 0.12, pz]);
    }

    const count = atlas.cell('arena-countdown', 480, 256, countdownPicture('00:42', 'UNTIL THE GONG'));
    kit.pane(count, 0, 9.2, -52.4, 12, 6.4);

    onTick(flames(group, fires, 0.9));
    onTick(songbirds(group, BIRDS));
    onTick(hovercraft(group, [{ centre: [0, 26, -24], radius: 34, speed: 6, from: 6.3 }]));
  },
};
