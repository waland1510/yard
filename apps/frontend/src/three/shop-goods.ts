import { cafe, cakes, cheese, pub, tea } from './goods-to-eat';
import { books, clocks, flowers, records, washing } from './goods-to-keep';
import { hats, shoes, spectacles } from './goods-to-wear';
import type { Stand } from './shop-stand';
import type { StreetKit } from './street-kit';
import type { Goods } from './street-shops';

const DISPLAYS: Record<Goods, (stand: Stand) => void> = {
  books,
  hats,
  cakes,
  shoes,
  tea,
  flowers,
  records,
  clocks,
  spectacles,
  pub,
  cafe,
  washing,
  cheese,
};

export function display(kit: StreetKit, goods: Goods, size: Omit<Stand, 'kit' | 'rng'>): void {
  DISPLAYS[goods]({ kit, rng: kit.extra, ...size });
}
