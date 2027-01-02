import { channelFor, type Move, RULES } from '@yard/shared-utils';
import { wording } from '../i18n/wording';
import type { CaseRecord } from './career';
import { achievements } from './career-awards';
import { landmarkScene } from './map-data';
import { chaptersCleared, MIDNIGHT, missionCount, withinLimit } from './midnight';
import { isEarned, OUTFITS, progressFrom } from './wardrobe';

const records: CaseRecord[] = MIDNIGHT.map((c) => ({
  channel: channelFor(String(c.number), RULES[c.length], c.difficulty),
  side: c.role === 'culprit' ? 'fugitive' : 'detective',
  won: true,
  rounds: 8,
  points: 30,
  midnight: c.number,
  theme: 'classic',
}));
const ride: Move = { role: 'detective1', type: 'taxi', position: 12 };
const flee: Move = { ...ride, role: 'culprit' };

describe('The Midnight Conspiracy', () => {
  it('midnight_forEachOfEightChapters_hasALocationAndAnAccurateBriefing', () => {
    expect(MIDNIGHT).toHaveLength(8);
    expect(wording().midnight.chapters).toHaveLength(8);
    for (const [i, chapter] of MIDNIGHT.entries()) {
      expect(chapter.number).toBe(i + 1);
      expect(landmarkScene(chapter.node)).toBeTruthy();
      expect(Boolean(wording().midnight.chapters[i].limit)).toBe(Boolean(chapter.limit));
    }
  });
  it('chaptersCleared_forOrdinaryGamesInvalidSavesAndReplays_onlyCountsContiguousWins', () => {
    const [first, second] = records;
    expect(chaptersCleared([second, ...records.slice(2)])).toBe(0);
    expect(
      chaptersCleared([
        { ...first, theme: 'toronto' },
        { ...first, side: 'fugitive' },
        { ...first, won: false },
        { ...first, midnight: undefined },
        { ...first, channel: 'quick-hard-a' },
        second,
      ])
    ).toBe(0);
    expect(chaptersCleared([first, first, second, ...records])).toBe(8);
  });
  it('withinLimit_duringDetectiveMissions_ignoresSquadMatesAndChecksExactBudgets', () => {
    const tube: Move = { ...ride, type: 'underground' };
    expect(withinLimit(MIDNIGHT[1], [{ ...tube, role: 'detective2' }, ride])).toBe(true);
    expect(withinLimit(MIDNIGHT[1], [tube])).toBe(false);
    const bus: Move = { ...ride, type: 'bus' };
    expect(withinLimit(MIDNIGHT[2], [bus, bus])).toBe(true);
    expect(withinLimit(MIDNIGHT[2], [bus, bus, bus])).toBe(false);
    expect(withinLimit(MIDNIGHT[6], Array(5).fill(ride))).toBe(true);
    expect(withinLimit(MIDNIGHT[6], Array(6).fill(ride))).toBe(false);
  });
  it('withinLimit_undercover_checksDoublesAndCountsAFerryAsOneSecret', () => {
    expect(withinLimit(MIDNIGHT[3], [{ ...flee, double: true }])).toBe(false);
    const river: Move = { ...flee, type: 'river', secret: true };
    expect(missionCount(MIDNIGHT[5], [river])).toBe(1);
    expect(
      withinLimit(MIDNIGHT[5], [
        { ...river, secret: false },
        { ...flee, secret: true },
      ])
    ).toBe(false);
  });
  it('withinLimit_atTheBank_countsBothLegsAndAcceptsTheDeadlineItself', () => {
    const moves = [...Array(16).fill(flee), ride, { ...flee, double: true }, flee];
    expect(withinLimit(MIDNIGHT[4], moves)).toBe(true);
    expect(withinLimit(MIDNIGHT[4], [...moves, flee])).toBe(false);
  });
  it('midnight_afterEachWin_opensOnlyTheRewardsEarnedSoFar', () => {
    const coat = OUTFITS.find((o) => o.id === 'midnight');
    if (!coat) throw Error('Missing disguise');
    for (let i = 0; i <= 8; i++) {
      const games = records.slice(0, i);
      const earned = achievements(games)
        .filter((pin) => pin.earned)
        .map((pin) => pin.id);
      expect(earned.includes('key')).toBe(i >= 2);
      expect(earned.includes('dial')).toBe(i >= 5);
      expect(isEarned(coat, progressFrom(games, []))).toBe(i === 8);
    }
  });
});
