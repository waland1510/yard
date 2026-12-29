import * as THREE from 'three';
import { clearOut, relight, sendHome } from '../stagecraft/camden-market-tools';
import type { Restyle } from '../world-set';
import { coalSacks, fireDrum, gameLine, hoarding, tradeBlanket } from './camden-market-hob';
import { SIGNS } from './camden-market-signs';
import {
  banner,
  barrier,
  broadcastPicture,
  capitolArt,
  noticePicture,
  screen,
  sentryBox,
  stencilPicture,
} from './pieces';
import { flames, hovercraft, songbirds } from './sky';

const NEON = [0xff4a78, 0xff5a80, 0x4ce0d0, 0xfa2078, 0x19ebff];

/** The boot, the record, the neon round the boards, and the star over the roofs. */
function modern(x: number, y: number, z: number, part: string) {
  if (z < -29.4 && y > 9.8 && Math.abs(x) < 2.2 && part !== 'set-wall') return y > 11.4 || part === 'set-iron';
  if (x > 7.5 && x < 13.6 && y > (part === 'set-iron' ? 3.3 : 3.95) && y < 9.9 && z > -16.6 && z < -14.2) return true;
  if (Math.hypot(x + 10.84, y - 6.95) < 2.95 && z > -16.62 && z < -15.2) return true;
  if (part !== 'set-glow') return false;
  if (z < -16.4 && z > -16.8 && y > 7) return true;
  if (Math.abs(Math.abs(x) - 4.42) < 0.12 && z > -16.2 && z < -15.8 && y > 3.3) return true;
  return z > -9.9 && z < -9.6 && (y < 1.1 || Math.abs(Math.abs(Math.abs(x) - 4.69) - 2.18) < 0.08);
}

export const camdenMarket: Restyle = {
  signs: SIGNS,
  atlas: [1024, 512],
  without: ['painted-glow'],
  paint: (colour, { name }) => {
    if (/wall/.test(name)) colour.multiplyScalar(0.66);
  },
  *add({ kit, atlas, group, london, onTick }) {
    clearOut(london, modern);
    yield;
    sendHome(london, (part) => part instanceof THREE.Group && part.getObjectByName('camden-stick') !== undefined);
    relight(london, ({ colour }) => (NEON.includes(colour) ? 0xffa55a : colour));
    const art = capitolArt(atlas);
    const watching = atlas.cell(
      'hob-screen',
      416,
      232,
      broadcastPicture('REAPING DAY TOMORROW', 'ATTENDANCE IS MANDATORY')
    );
    const curfew = atlas.cell('hob-curfew', 300, 100, noticePicture('CURFEW AT NIGHTFALL', { size: 0.36 }));
    const songbird = atlas.cell('hob-songbird', 160, 160, stencilPicture);

    const fires = [fireDrum(kit, [0.1, 0.07, -8.7]), fireDrum(kit, [12.7, 0.07, -10.1])];
    tradeBlanket(kit, [-1.25, 0.07, -7.5], 0.25);
    coalSacks(kit, [1.45, 0.07, -7.9], -0.3);
    gameLine(kit, 2.62, -9.72, -2.51, 2.51);
    hoarding(kit, curfew, songbird, [10.3, 0.07, -11.5], -0.65);
    sentryBox(kit, [-9.6, 0.07, -11.7], 0.6);
    barrier(kit, [-12.1, 0.07, -11.1], 2.6, 0.25);
    banner(kit, art.banner, [-10.84, 10.2, -16.4], [2.4, 5.2], 0.5);
    screen(kit, watching, [10.9, 4.9, -16.35], [5.2, 2.9]);

    onTick(flames(group, fires, 0.8));
    onTick(
      songbirds(group, [
        { centre: [0, 6.2, -12], radius: 5.5, speed: 4 },
        { centre: [10.1, 3.7, -11.2], radius: 1.9, speed: -2.6, from: 2 },
        { centre: [-3, 7.5, -14], radius: 3.2, speed: 3.2, from: 4 },
      ])
    );
    onTick(hovercraft(group, [{ centre: [0, 26, -30], radius: 30, speed: 6, from: 4 }]));
  },
};
