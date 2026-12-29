import { shutSides } from './court-kit';
import type { Reach } from './district-look';
import type { House } from './house-plan';
import { BRONZE, CREAM, type PanemArt } from './panem-houses-parts';
import { districtStall, GOODS, type MarketSigns } from './panem-market';
import { delivery, paleBench, roseUrn, screenStand, sentryBox } from './panem-street-furniture';
import { torchLamp } from './panem-street-lamps';
import { filmCamera, silverParachute, victorsWreath } from './panem-wreath';
import { makeRng, pickInt } from './rng';
import type { StreetKit } from './street-kit';
import { houseRow } from './theme-houses';

type Rng = () => number;

export function court(
  kit: StreetKit,
  rng: Rng,
  art: PanemArt,
  signs: MarketSigns,
  house: (rng: Rng) => House,
  reach?: Reach
) {
  const own = makeRng(pickInt(rng, 1, 1_000_000));
  const first = Math.floor(own() * GOODS.length);
  const turned = (x: number, z: number, yaw: number, draw: () => void) => kit.at(x, 0, z, Math.PI + yaw, draw);
  turned(0, 14.6, 0, () => victorsWreath(kit, art, own));
  turned(-1.9, 10.6, Math.PI + 0.42, () => kit.stall(filmCamera));
  turned(1.6, 18.9, 0.5, () => kit.stall(silverParachute));
  for (const side of [-1, 1]) {
    const which = (first + (side > 0 ? 2 : 0)) % GOODS.length;
    turned(side * 5.6, 11.4, side * 0.5, () => districtStall(kit, which, signs));
    turned(side * 3.5, 9, 0, () => torchLamp(kit, art, true));
    turned(side * 6.6, 17.8, side * 0.5, () =>
      side < 0 ? screenStand({ kit, art, rng: own }, art.screens[0]) : sentryBox({ kit, art, rng: () => 0.9 })
    );
    turned(side * 3.3, 17.6, side * 0.3, () => paleBench(kit));
    turned(side * 4.6, 14.7, 0, () => roseUrn({ kit, art, rng: own }, 0.95));
  }
  turned(7.1, 9.3, 0.9, () => delivery({ kit, art, rng: own }));
  houseRow(kit, rng, house);
  shutSides(
    kit,
    rng,
    22.35,
    {
      wall: 0xf3eadb,
      coping: CREAM,
      door: BRONZE,
      climber: [0xfffdf6, 0x5d7a45, 0xf4ecdc, 0x4a6a3a],
    },
    reach
  );
}
