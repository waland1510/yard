import type { Order, OrderSide } from './weekly-orders';

const SIDE_ICON: Record<OrderSide, string> = { fugitive: '🎩', detective: '🚨', either: '🎲' };

/** Says what was asked, not how it was done: the same orders are waiting for whoever reads it. */
export function sealText(week: number, orders: readonly Order[], url: string): string {
  return [
    `Sealed orders, week ${week}: all ${orders.length} done 🏅`,
    ...orders.map(({ side, name }) => `${SIDE_ICON[side]} ${name} ✅`),
    'Can you follow orders?',
    url,
  ].join('\n');
}
