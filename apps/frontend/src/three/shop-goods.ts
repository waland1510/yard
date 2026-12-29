import { cafe, cakes, cheese, pub, tea } from './goods-to-eat';
import { books, clocks, flowers, records, washing } from './goods-to-keep';
import { hats, shoes, spectacles } from './goods-to-wear';
import { inParts, partsOf } from './near-front';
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

const BUSY: ReadonlySet<Goods> = new Set(['books', 'cakes', 'shoes', 'tea', 'flowers', 'spectacles']);

export function display(kit: StreetKit, goods: Goods, size: Omit<Stand, 'kit' | 'rng'>): void {
  inParts(kit, BUSY.has(goods) ? partsOf(size.width) : 1, (own) =>
    DISPLAYS[goods]({ kit: own, rng: own.extra, ...size })
  );
}
