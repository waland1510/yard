import { cleanTaunt, TAUNT_MAX_LENGTH } from '@yard/shared-utils';
import { CallingCardRegistry } from './calling-card-registry';

const DAY_MS = 24 * 60 * 60_000;
const card = (node: number, round = 1) => ({ text: 'Too slow', node, round });

describe('callingCardRegistry', () => {
  it('leave_beyondTheLimit_isRefused', () => {
    const registry = new CallingCardRegistry();
    expect([1, 2, 3, 4].map((node) => registry.leave('game', card(node), 0))).toEqual([true, true, true, false]);
    expect(registry.left('game')).toBe(0);
    expect(registry.left('another')).toBe(3);
  });

  it('pickUp_atTheRightStop_handsTheCardOverOnce', () => {
    const registry = new CallingCardRegistry();
    registry.leave('game', card(67, 4), 0);
    expect(registry.pickUp('game', 13, 'detective1')).toEqual([]);
    expect(registry.pickUp('another', 67, 'detective1')).toEqual([]);
    expect(registry.pickUp('game', 67, 'detective1')).toEqual([
      { text: 'Too slow', node: 67, round: 4, finder: 'detective1' },
    ]);
    expect(registry.pickUp('game', 67, 'detective2')).toEqual([]);
  });

  it('leave_withNothingToSay_keepsTheCard', () => {
    const registry = new CallingCardRegistry();
    expect(registry.leave('game', { text: '   ', node: 1, round: 1 }, 0)).toBe(false);
    expect(registry.leave('game', { text: { evil: true }, node: 1, round: 1 }, 0)).toBe(false);
    expect(registry.left('game')).toBe(3);
  });

  it('leave_aDayLater_forgetsAbandonedGames', () => {
    const registry = new CallingCardRegistry();
    registry.leave('old', card(1), 0);
    registry.leave('new', card(1), DAY_MS + 1);
    expect(registry.pickUp('old', 1, 'detective1')).toEqual([]);
  });

  it('snapshotAndRestore_rebuildsHiddenCardsAndRemainingCount', () => {
    const before = new CallingCardRegistry();
    before.leave('game', card(67, 4), 100);
    const saved = before.snapshot('game');
    expect(saved).toEqual({ left: 2, touchedAt: 100, hidden: [{ text: 'Too slow', node: 67, round: 4 }] });

    const after = new CallingCardRegistry();
    if (saved) after.restore('game', saved);
    expect(after.left('game')).toBe(2);
    expect(after.pickUp('game', 67, 'detective2')).toEqual([
      { text: 'Too slow', node: 67, round: 4, finder: 'detective2' },
    ]);
  });
});

describe('cleanTaunt', () => {
  it('cleanTaunt_withUntidyOrLongText_returnsOneShortLine', () => {
    expect(cleanTaunt('  Mind\n the   gap ')).toBe('Mind the gap');
    expect(cleanTaunt('x'.repeat(500))).toHaveLength(TAUNT_MAX_LENGTH);
  });
});
