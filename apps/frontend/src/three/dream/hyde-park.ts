import { plainLake, reflectionsOf } from '../stagecraft/hyde-park-lake';
import type { Restyle } from '../world-set';
import { heartBalloons } from './hyde-park-balloons';
import { swanFleet } from './hyde-park-fleet';
import { heartIsland, tune } from './hyde-park-island';
import { blossomTime, dressBridge, gingham, parkSign, picnic, signpost } from './hyde-park-shore';

export const hydePark: Restyle = {
  without: ['rowing-boat'],
  paint: (colour, { name }) => {
    const hsl = colour.getHSL({ h: 0, s: 0, l: 0 });
    if (name === 'grove-leaves') {
      if (hsl.h < 0.135 || hsl.h > 0.9) colour.setHSL(0.935, 0.72, 0.5 + hsl.l * 0.55);
      else colour.setHSL(0.27, 0.46, Math.min(0.75, hsl.l * 1.25));
    } else if (name === 'grass-tufts') {
      colour.setHSL(0.25, 0.5, hsl.l * 1.05);
    } else if (name === '') {
      if (hsl.h > 0.38 && hsl.h < 0.46) colour.setHSL(0.31, 0.42, hsl.l);
      else if (hsl.h > 0.162 && hsl.h < 0.21) colour.setHSL(0.94, 0.8, 0.86);
      else if (hsl.h > 0.14 && hsl.h < 0.162) colour.setHSL(0.27, 0.42, 0.6);
    }
  },
  *add({ kit, rng, atlas, group, london, fine, onTick }) {
    blossomTime(london);
    reflectionsOf(london, 0xffffff, 0xffe6f0);
    if (!fine) onTick(plainLake(group, london, 'sunny'));
    heartIsland(kit, rng);
    yield;
    dressBridge(kit, rng);
    picnic(kit, atlas.cell('gingham', 128, 128, gingham));
    signpost(kit, atlas.cell('sign', 500, 250, parkSign));
    yield;
    const moving = [swanFleet(group, fine), heartBalloons(group, fine), tune(group)];
    onTick((t, visitSeconds = t) => {
      for (const move of moving) move(visitSeconds);
    });
  },
};
