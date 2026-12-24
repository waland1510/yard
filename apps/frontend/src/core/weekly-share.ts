import { wording } from '../i18n/wording';
import type { Order, OrderSide } from './weekly-orders';

const SIDE_ICON: Record<OrderSide, string> = { fugitive: '🎩', detective: '🚨', either: '🎲' };

/** Says what was asked, not how it was done: the same orders are waiting for whoever reads it. */
export function sealText(week: number, orders: readonly Order[], url: string): string {
  const { share } = wording().orders;
  return [
    share.title(week, orders.length),
    ...orders.map(({ side, name }) => `${SIDE_ICON[side]} ${name} ✅`),
    share.dare,
    url,
  ].join('\n');
}
