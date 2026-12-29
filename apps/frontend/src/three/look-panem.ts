import type { DistrictLook, Dressing, Rng } from './district-look';
import { paintPanem } from './panem-art-sheet';
import { travertine } from './panem-art-stone';
import { court } from './panem-court';
import { MANSIONS, mansion } from './panem-houses';
import { CORNERS, cornerFace } from './panem-houses-corners';
import { marketSigns } from './panem-market';
import { capitolSkyline } from './panem-skyline';
import {
  bettingKiosk,
  delivery,
  loudspeaker,
  roseSeat,
  roseUrn,
  screenStand,
  sentryBox,
} from './panem-street-furniture';
import { torchLamp } from './panem-street-lamps';
import { overTheRoad } from './panem-street-overhead';
import { makeRng, pickInt } from './rng';
import type { StreetAtlas } from './street-atlas';
import type { StreetKit } from './street-kit';
import { wallOf } from './wall-relief';

function dress(atlas: StreetAtlas, rng: Rng): Dressing {
  const art = paintPanem(atlas, rng);
  const signs = marketSigns(atlas);
  const { shops } = art;
  let count = pickInt(rng, 0, MANSIONS.length);
  const house = (random: Rng) => {
    const n = count++;
    return mansion(art, MANSIONS[(n * 3) % MANSIONS.length], shops[n % shops.length], random);
  };
  const furniture = (kit: StreetKit, random: Rng, spot: number) => {
    const own = makeRng(pickInt(random, 1, 1_000_000));
    const place = { kit, art, rng: own };
    const luck = own();
    if (spot === 0) return roseUrn(place, 0.9);
    if (spot === 1) {
      if (luck < 0.34) return bettingKiosk(place);
      if (luck < 0.67) return screenStand(place, art.screens[own() < 0.7 ? 0 : 1]);
      return roseSeat(place);
    }
    if (luck < 0.3) return sentryBox(place);
    if (luck < 0.6) return delivery(place);
    if (luck < 0.8) return loudspeaker(place);
    roseSeat(place);
  };
  return {
    house,
    corner: (random, turn) => {
      const shop = shops[(turn * 2 + 1) % shops.length];
      const base = mansion(art, CORNERS[turn % CORNERS.length], shop, random, true);
      return {
        house: base,
        face: (kit, width, height) => cornerFace(kit, { art, shop, wall: base.wall, turn }, random, [width, height]),
      };
    },
    court: (kit, random, reach) => court(kit, random, art, signs, house, reach),
    lamp: (kit, near) => torchLamp(kit, art, near),
    globes: true,
    furniture,
    overhead: (kit, random, z) => overTheRoad(kit, art, random, z),
    skyline: (kit, random, arm) => capitolSkyline(kit, random, arm, art),
  };
}

export const PANEM: DistrictLook = {
  wall: wallOf({ kind: 'stone', seed: 74, wear: 0.14 }, travertine),
  road: 0xd6cbb8,
  paving: 0xefe5d4,
  roadKind: 'boulevard',
  pavingKind: 'paving',
  markings: 'none',
  night: false,
  shine: 0.95,
  lamps: { colour: 0xffb066, intensity: 0, reach: 9 },
  setback: 1.4,
  dress,
};

/** Around the landmarks, which keep the evening: the same streets with their lamps lit. */
export const PANEM_EVENING: DistrictLook = {
  ...PANEM,
  night: true,
  shine: 1,
  lamps: { colour: 0xffb26a, intensity: 1.1, reach: 12 },
};
