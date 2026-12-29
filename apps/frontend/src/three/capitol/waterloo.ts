import type * as THREE from 'three';
import { CABINS, regild } from '../stagecraft/waterloo-wheel';
import type { Restyle } from '../world-set';
import {
  brazier,
  capitolArt,
  countdownPicture,
  GILT,
  lampCarriage,
  MARBLE,
  mastScreen,
  noticePicture,
  SOOT,
  standard,
} from './pieces';
import { flames, hovercraft, searchlights, sponsorGifts } from './sky';
import { clockFace, clockHand, dialPicture } from './waterloo-clock';

const RAFT = { x: -1.45, z: -40.6, deck: 0.5 };

const gilded = (colour: THREE.Color, { x, y, z }: THREE.Vector3, glows: boolean) => {
  const strength = Math.max(colour.r, colour.g, colour.b);
  if (glows) colour.set(0xffb84a).multiplyScalar(Math.min(1.3, 0.35 + strength * 0.5));
  else if (z < -1.5) colour.set(MARBLE).multiplyScalar(0.8);
  else if (Math.hypot(x, y) > 12.2) colour.set(GILT);
  else colour.set(0x2a2c33);
};

export const waterloo: Restyle = {
  without: CABINS,
  atlas: [1024, 512],
  add: ({ kit, atlas, group, london, onTick }) => {
    regild(london, gilded, 0x3a2a10);
    const dial = atlas.cell('arena-dial', 400, 400, dialPicture);
    const art = capitolArt(atlas);
    const countdown = atlas.cell(
      'arena-countdown',
      340,
      170,
      countdownPicture('09:41:07', 'UNTIL THE NEXT HOUR STRIKES')
    );
    const name = atlas.cell('arena-name', 480, 60, noticePicture('THE ARENA CLOCK', { size: 0.6 }));

    onTick(flames(group, clockFace(kit, dial, art.seal), 2.2));
    onTick(clockHand(group));

    const { x, z, deck } = RAFT;
    kit.box('solid', 0x3a3d44, [x, 0, z], [24, deck, 1.8], 0x4a4e57);
    mastScreen(kit, countdown, [x, deck, z + 0.2], [6.4, 2.4], 2.2);
    kit.slab('solid', SOOT, [x, deck + 1.55, z + 0.12], [6.2, 0.95, 0.1]);
    kit.pane(name, x, deck + 1.18, z + 0.18, 6, 0.75);
    standard(kit, art.banner, [x + 4.6, deck, z], 6.5);
    standard(kit, art.banner, [x - 4.6, deck, z], 6.5, Math.PI);
    for (const side of [-10, 10]) lampCarriage(kit, [x + side, deck, z]);
    onTick(searchlights(group, [{ at: [x - 10, deck + 0.95, z] }, { at: [x + 10, deck + 0.95, z], from: 2 }]));

    onTick(
      flames(
        group,
        [-2.5, 2.5].map((side) => brazier(kit, [side, 0.05, -11.2], 1.3)),
        1.2
      )
    );
    onTick(
      sponsorGifts(group, [
        { x: -9, z: -27, top: 22 },
        { x: 7, z: -22, top: 19, from: 0.3 },
        { x: 15, z: -34, top: 24, from: 0.6 },
        { x: -4, z: -35, top: 26, from: 0.8 },
      ])
    );
    onTick(
      hovercraft(group, [
        { centre: [-1.6, 33, -52], radius: 24, speed: 7, from: 1 },
        { centre: [10, 40, -70], radius: 34, speed: -6, from: 3, scale: 1.2 },
      ])
    );
  },
};
