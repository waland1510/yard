import { DRUM, within } from './front-shapes';
import { lathed } from './lathe';
import { onApproach } from './near-front';
import { BRONZE, GOLD, METAL, type PanemArt } from './panem-houses-parts';
import { COLUMN } from './panem-houses-shapes';
import { blaze } from './panem-street-pieces';
import { FOOT_TOP, torchFoot } from './panem-torch-foot';
import { lit, type StreetKit } from './street-kit';

const DISH = lathed(
  [
    [0.05, 0],
    [0.1, 0.08],
    [0.2, 0.2],
    [0.34, 0.34],
    [0.38, 0.36],
    [0.36, 0.39],
    [0.28, 0.33],
    [0, 0.29],
  ],
  14
);
const COLLAR = lathed(
  [
    [0.07, 0],
    [0.15, 0.03],
    [0.15, 0.07],
    [0.08, 0.1],
  ],
  12
);

const ROUGH_DISH = lathed(
  [
    [0.05, 0],
    [0.36, 0.35],
    [0.3, 0.33],
    [0, 0.29],
  ],
  7
);

const TOP = 3.32;

const WROUGHT = 26;

/** A bronze torch taller than two Peacekeepers. Stands at the kerb: z points at the road. */
export function torchLamp(kit: StreetKit, art: PanemArt, near: boolean) {
  if (near) torchFoot(kit);
  if (!near || within(kit, WROUGHT)) torch(kit, art, near, kit.fine);
  else onApproach(kit, (own, close) => torch(own, art, near, close));
}

function torch(kit: StreetKit, art: PanemArt, near: boolean, close: boolean) {
  if (!near) {
    kit.box(METAL, BRONZE, [0, 0, 0], [0.16, 3.4, 0.16]);
    kit.box(METAL, GOLD, [0, 3.4, 0], [0.5, 0.14, 0.5]);
    blaze(kit, art.fire, [0, 3.5, 0], 0.62, false);
    return;
  }
  if (close) {
    kit.shape(COLUMN, METAL, BRONZE, [0, FOOT_TOP, 0], [0.088, TOP - FOOT_TOP, 0.088]);
  } else kit.rod(METAL, BRONZE, [0, 0.43, 0], [0, TOP, 0], 0.075);
  if (kit.fine)
    kit.shape(close ? COLLAR : DRUM, METAL, GOLD, [0, TOP - 0.78, 0], close ? [0.9, 0.8, 0.9] : [0.12, 0.07, 0.12]);
  kit.shape(kit.fine ? DISH : ROUGH_DISH, METAL, GOLD, [0, TOP - 0.06, 0], [1, 1, 1]);
  if (close) {
    for (const side of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const tall = 0.2 + i * 0.085;
        kit.slab(
          METAL,
          GOLD,
          [side * (0.12 + i * 0.075), TOP - 0.52 + tall * 0.42, 0],
          [0.066, tall, 0.045],
          [0, 0, -side * (0.08 + i * 0.1)]
        );
      }
    kit.ball(METAL, GOLD, [0, TOP - 0.44, 0.03], [0.075, 0.12, 0.09]);
  }
  if (kit.fine) kit.shape(DRUM, 'glow', lit(0xff9a3c, 1.5), [0, TOP + 0.24, 0], [0.27, 0.03, 0.27]);
  blaze(kit, art.fire, [0, TOP + 0.24, 0], 0.74);
}
