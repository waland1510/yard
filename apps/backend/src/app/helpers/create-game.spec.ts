import { VALID_STARTING_NODES } from '@yard/shared-utils';
import { makeRng } from '../../eval/simulate-game';
import { getStartingPositions, readStarts } from './create-game';

describe('getStartingPositions', () => {
  it('getStartingPositions_overManyDeals_givesEverySeatEveryStopEquallyOften', () => {
    const random = makeRng(1);
    const each = 1000;
    const dealt = new Map<string, number>();
    for (let i = 0; i < each * VALID_STARTING_NODES.length; i++) {
      for (const [seat, stop] of Object.entries(getStartingPositions(random))) {
        const key = `${seat} at ${stop}`;
        dealt.set(key, (dealt.get(key) ?? 0) + 1);
      }
    }
    expect(dealt.size).toBe(6 * VALID_STARTING_NODES.length);
    expect([...dealt].filter(([, times]) => Math.abs(times - each) > each * 0.15)).toEqual([]);
  });

  it('getStartingPositions_everyDeal_isOneARealGameCouldHave', () => {
    const random = makeRng(2);
    for (let i = 0; i < 1000; i++) {
      const starts = getStartingPositions(random);
      expect(readStarts(Object.values(starts))).toEqual(starts);
    }
  });
});
