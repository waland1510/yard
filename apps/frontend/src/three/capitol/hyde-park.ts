import { CONE } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import { WATER_LEVEL } from '../serpentine';
import { BULB, lit, type StreetKit } from '../street-kit';
import type { Restyle } from '../world-set';
import { cornucopia, supplies } from './arena-gear';
import { brazier, countdownPicture, GILT, MARBLE, SOOT, tributePlate } from './pieces';
import { flames, hovercraft, type Patrol, songbirds } from './sky';
import { wreath } from './victors';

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

const BOARD = { y: 8.4, z: -50, w: 12, h: 6.4 } as const;
const BRIDGE_DECK = 4.97;

function countdownBoard(kit: StreetKit, picture: UvRect) {
  const { y, z, w, h } = BOARD;
  kit.at(0, 0, z, 0, () => {
    kit.slab('solid', SOOT, [0, y + h / 2, -0.3], [w + 0.7, h + 0.7, 0.5]);
    kit.pane(picture, 0, y, 0, w, h);
    for (const side of [-1, 1]) {
      kit.slab('solid', GILT, [side * (w / 2 + 0.2), y + h / 2, 0], [0.34, h + 0.72, 0.3]);
      kit.slab('solid', GILT, [0, y + h / 2 + side * (h / 2 + 0.2), 0], [w + 0.72, 0.34, 0.3]);
      const x = side * (w / 2 - 1.4);
      kit.box('solid', MARBLE, [x, BRIDGE_DECK, -0.3], [1.1, 0.6, 1.1]);
      kit.box('solid', 0x3a3d44, [x, BRIDGE_DECK + 0.6, -0.3], [0.42, y - BRIDGE_DECK - 0.7, 0.42]);
      kit.box('solid', GILT, [x, y - 0.62, -0.3], [0.62, 0.24, 0.62]);
      kit.rod('solid', 0x3a3d44, [x, y + 1.6, -0.6], [x, BRIDGE_DECK, -1.8], 0.12);
      for (const up of [0, 1])
        kit.ball('solid', GILT, [side * (w / 2 + 0.2), y - 0.2 + up * (h + 0.4), 0.12], [0.34, 0.34, 0.26]);
    }
    kit.at(0, y + h + 1.02, 0, 0, () => {
      wreath(kit, 'solid', GILT, 0.82, kit.fine ? 14 : 8);
      kit.shape(CONE, 'solid', GILT, [0, 0.12, 0], [0.24, -0.72, 0.2]);
      kit.shape(BULB, 'solid', lit(0xffb84a, 1.4), [0, 0.3, 0], [0.17, 0.34, 0.12]);
    });
  });
}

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
    countdownBoard(kit, count);

    onTick(flames(group, fires, 0.9));
    onTick(songbirds(group, BIRDS));
    onTick(hovercraft(group, [{ centre: [0, 26, -24], radius: 34, speed: 6, from: 6.3 }]));
  },
};
