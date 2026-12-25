import * as THREE from 'three';
import { sendHome } from '../stagecraft/camden-market-tools';
import type { Restyle } from '../world-set';
import { chariot } from './covent-garden-chariot';
import { feastTable } from './covent-garden-feast';
import { CEREMONY_SIGNS } from './covent-garden-signs';
import { banner, capitolArt, countdownPicture, screen, standard, torch } from './pieces';
import { flames, hovercraft } from './sky';

const PIAZZA = 0.066;
/** Just proud of the market clock, which the countdown covers. */
const HALL_FRONT = -19.6;

export const coventGarden: Restyle = {
  signs: CEREMONY_SIGNS,
  atlas: [1024, 512],
  add: ({ kit, atlas, group, london, onTick }) => {
    sendHome(london, (part) => part instanceof THREE.Group && part.getObjectByName('juggling-orb') !== undefined);
    const clock = atlas.cell('parade-countdown', 560, 300, countdownPicture('00:42', 'UNTIL THE CHARIOTS ROLL'));
    const { banner: cloth, seal } = capitolArt(atlas);

    screen(kit, clock, [0, 6.52, HALL_FRONT], [4.5, 2.41]);
    for (const side of [-1, 1]) {
      banner(kit, cloth, [side * 3.95, 9.5, HALL_FRONT], [1.35, 3]);
      standard(kit, cloth, [side * 9.3, PIAZZA, -7.4], 6.2, side < 0 ? 0 : Math.PI);
      chariot(kit, seal, [side * 7.6, PIAZZA, -7.9], -side * (Math.PI / 2));
    }

    const candles = feastTable(kit, [0, PIAZZA, -10.6], 5.2);
    const torches = [-1, 1].flatMap((side) => [
      torch(kit, [side * 4.6, PIAZZA, -6.5], 3.3),
      torch(kit, [side * 7.6, PIAZZA, -19.2], 3.6),
    ]);
    onTick(flames(group, torches, 0.8));
    onTick(flames(group, candles, 0.16));
    onTick(hovercraft(group, [{ centre: [0, 26, -24], radius: 30, speed: 6, from: 0.9 }]));
  },
};
