import { nameBoard } from '../name-board';
import { berths } from '../stagecraft/mile-end-boats';
import { expressTrain } from '../stagecraft/mile-end-wharf';
import { lit } from '../street-kit';
import type { Restyle } from '../world-set';
import { supplies } from './arena-gear';
import { bannerPicture } from './emblem';
import { netFloats } from './mile-end-floats';
import { catchStack, fishingBoat, netWall, tridentRack, wharfBoard, wharfPicture } from './mile-end-tackle';
import { banner, brazier, CRIMSON, mastScreen, noticePicture, sentryBox } from './pieces';
import { flames, hovercraft } from './sky';

const QUAY = 0.49;
const WATER = 0.075;

const hang = (fine: boolean) =>
  fine ? { x: 14.79, y: 4.225, z: -30.54, w: 9.2, h: 5.75 } : { x: 13.24, y: 5.01, z: -30.4, w: 12.37, h: 7.81 };

const painted = (text: string, field: string) =>
  nameBoard({ text, field, ink: '#f4dc9a', edge: '#e7c15a', font: '700 {} Georgia, serif', size: 0.6 });

export const mileEnd: Restyle = {
  atlas: [1024, 512],
  without: ['towpath-mural'],
  add: ({ kit, atlas, group, london, fine, onTick }) => {
    const place = hang(fine);
    wharfBoard(kit, { ...place, x: -place.x }, atlas.cell('wharf-board', 460, 288, wharfPicture));
    netWall(kit, place);
    const cloth = atlas.cell('wharf-banner', 96, 208, bannerPicture());
    for (const x of [-5.3, 5.3]) banner(kit, cloth, [x, 6.55, -34.68], [1.25, 2.7], 0.33);
    const curfew = atlas.cell('wharf-curfew', 300, 100, noticePicture('NO BOATS OUT AFTER DUSK', { size: 0.34 }));
    mastScreen(kit, curfew, [8.3, QUAY, -21.9], [2.4, 0.8], 2, -0.35);
    if (fine) {
      const fisheries = atlas.cell('wharf-fisheries', 480, 62, painted('FISHERIES · DISTRICT 4', '#0f3b46'));
      const quota = atlas.cell('wharf-quota', 480, 62, painted('CAPITOL QUOTA STORE', '#7d1a1a'));
      kit.pane(fisheries, -13.24, 15.42, -30.54, 7.1, 0.88);
      kit.pane(quota, 14.79, 11.96, -30.47, 7.1, 0.88);
    }
    const canal = atlas.cell('wharf-canal', 440, 54, painted('DISTRICT 4 WHARF', '#0f3b46'));
    if (fine) kit.pane(canal, 0, 5.86, -34.9, 5.6, 0.69);
    else kit.pane(canal, 0, 5.43, -34.75, 8.6, 1.06);

    supplies(kit, [-8.8, QUAY, -21.2], 0.9, 0.05);
    tridentRack(kit, -8.5, QUAY, -28.6, 0.29);
    catchStack(kit, 8.7, QUAY, -20.7, -0.4);
    sentryBox(kit, [8.8, QUAY, -29], -0.29);
    onTick(flames(group, [brazier(kit, [-9.1, QUAY, -26.4]), brazier(kit, [9, QUAY, -25.4])]));

    for (const berth of berths(london)) fishingBoat(kit, berth);
    onTick(netFloats(group, [0, WATER + 0.03, -19.4], 2.2, fine ? 18 : 12));
    expressTrain(london, { body: 0xe9ecef, stripe: CRIMSON, lamps: lit(0xffc981, 0.95) });
    onTick(hovercraft(group, [{ centre: [0, 15.5, -22], radius: 7, speed: 3, from: 2 }]));
  },
};
