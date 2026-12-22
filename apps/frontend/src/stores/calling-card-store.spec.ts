import type { FoundCard } from '@yard/shared-utils';
import { useCallingCardStore } from './calling-card-store';

const CARD: FoundCard = { text: 'Too slow', node: 67, round: 4, finder: 'detective2' };
const store = () => useCallingCardStore.getState();

beforeEach(() => {
  store().enter('elsewhere');
  store().enter('game');
});

describe('callingCardStore', () => {
  it('callingCardStore_whenPlayed_spendsOneCardAndDisarms', () => {
    store().deal(3);
    store().arm('Too slow');
    store().played();
    expect(store()).toMatchObject({ left: 2, armed: null });
  });

  it('callingCardStore_whenPlayedWithNothingArmed_spendsNothing', () => {
    store().deal(3);
    store().played();
    expect(store().left).toBe(3);
  });

  it('callingCardStore_withTwoFinds_showsThemInOrder', () => {
    store().discover(CARD);
    store().discover({ ...CARD, node: 13 });
    expect(store().found[0].node).toBe(67);
    store().dismiss();
    expect(store().found.map((card) => card.node)).toEqual([13]);
  });

  it('callingCardStore_onReenteringTheSameGame_keepsTheHand', () => {
    store().deal(2);
    store().enter('game');
    expect(store().left).toBe(2);
    store().enter('another');
    expect(store().left).toBeNull();
  });
});
