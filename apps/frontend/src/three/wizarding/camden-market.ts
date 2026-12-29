import * as THREE from 'three';
import { bystanders } from '../bystanders';
import { DISC } from '../front-shapes';
import { steamPlumes } from '../marylebone-art';
import { SIGNS } from '../stagecraft/camden-market-signs';
import { clearOut, relight, sendHome } from '../stagecraft/camden-market-tools';
import { lit, type StreetKit } from '../street-kit';
import type { Restyle, Stage } from '../world-set';
import { hauntedBand } from './camden-market-band';
import { giantCauldron } from './camden-market-cauldron';
import { grillDragon } from './camden-market-dragon';
import { duellingWands } from './camden-market-wands';

const PAVEMENT = 0.069;

/** The boot, the record, the neon round the boards, and the star of it over the roofs. */
function modern(x: number, y: number, z: number, part: string) {
  if (z < -29.4 && y > 9.8 && Math.abs(x) < 2.2 && part !== 'set-wall') return y > 11.4 || part === 'set-iron';
  if (x > 7.5 && x < 13.6 && y > (part === 'set-iron' ? 3.3 : 3.95) && y < 9.9 && z > -16.6 && z < -14.2) return true;
  if (Math.hypot(x + 10.84, y - 6.95) < 2.95 && z > -16.62 && z < -15.2) return true;
  if (part !== 'set-glow') return false;
  if (z < -16.4 && z > -16.8 && y > 7) return true;
  if (Math.abs(Math.abs(x) - 4.42) < 0.12 && z > -16.2 && z < -15.8 && y > 3.3) return true;
  return z > -9.9 && z < -9.6 && (y < 1.1 || Math.abs(Math.abs(Math.abs(x) - 4.69) - 2.18) < 0.08);
}

function weathervane(kit: StreetKit) {
  kit.at(0, 11.2, -30, 0, () => {
    kit.rod('trim', 0x1d1b22, [0, -2, 0], [0, 1.1, 0], 0.06);
    kit.shape(DISC, 'glow', lit(0xffdf9a, 1.1), [0, 1.9, 0], [0.92, 0.92, 1]);
    kit.shape(DISC, 'trim', 0x2a2148, [0.36, 2.06, 0.03], [0.8, 0.8, 1]);
  });
}

const LISTENERS: Parameters<typeof bystanders>[1]['people'] = [
  { at: [-3.2, -7.55], yaw: 1.75, act: 'chat' },
  { at: [-3.05, -8.75], yaw: 1.4, act: 'wait' },
  { at: [3.35, -7.6], yaw: -1.8, act: 'wait' },
  { at: [3.3, -8.8], yaw: -1.45, act: 'chat', woman: true },
];

function listeners({ london, quality, onTick }: Stage) {
  onTick(
    bystanders(london, {
      seed: 1414,
      quality,
      wardrobe: 'north',
      ground: PAVEMENT,
      people: LISTENERS,
    })
  );
}

export const camdenMarket: Restyle = {
  signs: SIGNS,
  atlas: [1024, 512],
  without: ['painted-glow'],
  *add(stage) {
    const { kit, group, london, fine, onTick } = stage;
    clearOut(london, modern);
    yield;
    sendHome(london, (part) => part instanceof THREE.Group && part.getObjectByName('camden-stick') !== undefined);
    relight(london, ({ colour, x, z }) => {
      if (z > -8.8 && Math.abs(x) < 3 && Math.abs(x) > 2) return 0xffb066;
      if (colour === 0x4ce0d0) return 0x9cf08a;
      return colour === 0xff4a78 || colour === 0xff5a80 ? 0xffa55a : colour;
    });
    giantCauldron(stage);
    duellingWands(stage);
    hauntedBand(stage);
    grillDragon(stage);
    yield;
    if (fine) listeners(stage);
    weathervane(kit);
    const { steam, time } = steamPlumes(group);
    steam(10.6, 8.7, -14.2, 4.4, 4.6);
    onTick((t) => {
      time.value = t;
    });
  },
};
