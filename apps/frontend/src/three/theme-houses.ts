import type { House } from './house-plan';
import { buildHouse } from './street-houses';
import type { Shade, StreetKit } from './street-kit';

type Rng = () => number;

export function houseRow(kit: StreetKit, rng: Rng, house: (rng: Rng) => House) {
  let x = -13;
  while (x < 13) {
    const next = house(rng);
    kit.at(x + next.width / 2, 0, 22.4, Math.PI, () => buildHouse(kit, next, rng, true));
    x += next.width;
  }
}

export function endWalls(kit: StreetKit, tone: Shade, w: number, h: number, cut: number) {
  for (const end of [-1, 1])
    kit.sheet('wall', tone, end < 0 ? [-w / 2, 0, -cut] : [w / 2, 0, 0], [0, 0, end < 0 ? cut : -cut], [0, h, 0]);
}
