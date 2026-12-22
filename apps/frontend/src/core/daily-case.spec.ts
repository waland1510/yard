import { caseNumberOn, dailyCase, dateOfCase, possibleHideouts, searchAreas, stopsBetween } from './daily-case';
import { shareText } from './daily-share';

const CASES = Array.from({ length: 120 }, (_, i) => dailyCase(i + 1));

describe('dailyCase', () => {
  // A failure here means people mid-puzzle would find a different case after the next deploy.
  it('dailyCase_firstTwoWeeks_neverChange', () => {
    const filed = CASES.slice(0, 14).map(
      ({ start, tickets, hideout }) => `${start} ${tickets.map((t) => t[0]).join('')} ${hideout}`
    );
    expect(filed).toEqual([
      '165 btt 148',
      '165 bbt 189',
      '46 bttt 3',
      '140 uubb 123',
      '118 bbtt 54',
      '13 bbst 29',
      '185 bstt 156',
      '159 btt 136',
      '46 ubb 15',
      '79 bttt 47',
      '185 tbtt 194',
      '111 bbtt 148',
      '115 ttts 88',
      '115 ttst 166',
    ]);
  });

  it('dailyCase_everyCase_endsWhereItsTicketsCanReach', () => {
    for (const file of CASES) {
      expect(searchAreas(file.start, file.tickets).at(-1)?.has(file.hideout)).toBe(true);
      expect(file.route.at(-1)).toBe(file.hideout);
    }
  });

  it('dailyCase_everyWitness_tellsTheTruth', () => {
    for (const { witnesses, hideout } of CASES) {
      expect(witnesses.length).toBeGreaterThanOrEqual(4);
      for (const witness of witnesses) expect(witness.fits(hideout), witness.says).toBe(true);
    }
  });

  it('dailyCase_weekend_hasMoreLampsThanMonday', () => {
    const lamps = (day: number) => {
      const sizes = CASES.filter(({ number }) => dateOfCase(number).getUTCDay() === day).map(
        (file) => possibleHideouts(file, []).size
      );
      return sizes.reduce((a, b) => a + b, 0) / sizes.length;
    };
    expect(lamps(6)).toBeGreaterThan(lamps(1) * 1.5);
  });
});

describe('possibleHideouts', () => {
  it('possibleHideouts_afterAMiss_keepsOnlyTheRightDistance', () => {
    const [file] = CASES;
    const miss = [...possibleHideouts(file, [])].find((node) => node !== file.hideout) as number;
    const left = possibleHideouts(file, [miss]);
    expect(left.has(file.hideout)).toBe(true);
    expect(left.has(miss)).toBe(false);
    const distance = stopsBetween(miss, file.hideout);
    for (const node of left) expect(stopsBetween(miss, node)).toBe(distance);
  });
});

describe('caseNumberOn', () => {
  it('caseNumberOn_launchDay_isOneFromMidnightToMidnight', () => {
    expect(caseNumberOn(new Date(2026, 11, 21, 0, 0))).toBe(1);
    expect(caseNumberOn(new Date(2026, 11, 21, 23, 59))).toBe(1);
    expect(caseNumberOn(new Date(2026, 11, 22, 0, 0))).toBe(2);
  });

  it('caseNumberOn_acrossClockChange_countsWholeDays', () => {
    expect(caseNumberOn(new Date(2027, 6, 1)) - caseNumberOn(new Date(2027, 5, 30))).toBe(1);
    expect(caseNumberOn(new Date(2027, 2, 29)) - caseNumberOn(new Date(2027, 2, 13))).toBe(16);
  });
});

describe('shareText', () => {
  const [file] = CASES;
  const miss = [...possibleHideouts(file, [])].find((node) => node !== file.hideout) as number;

  it('shareText_caught_countsRaidsWithoutNamingThePlace', () => {
    const text = shareText(file, [miss, file.hideout], 3, 'https://yard.test/daily');
    expect(text).toContain('No. 1: caught him in 2/3');
    expect(text).toContain('🎯');
    expect(text).toContain('3 days running');
    expect(text).not.toContain(String(file.hideout));
  });

  it('shareText_lost_hasNoBullseyeOrStreak', () => {
    const text = shareText(file, [miss, miss, miss, miss, miss], 0, 'https://yard.test/daily');
    expect(text).toContain('he got away');
    expect(text).not.toMatch(/🎯|running/);
  });
});
