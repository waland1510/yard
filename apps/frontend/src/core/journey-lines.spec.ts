import type { Move, RoleType } from '@yard/shared-utils';
import { journeyLine, linesFor, type Trip } from './journey-lines';
import { ALIGHT_MS, CAPTION_LEAD_MS, journeyMs } from './journey-timing';
import { BAKER_STREET, LANDMARK_NAMES, NATURAL_HISTORY_MUSEUM, nodeDisplayName, type TransportKind } from './map-data';
import { THEME_NAMES } from './theme-registry';

const RIDES: readonly TransportKind[] = ['taxi', 'bus', 'underground', 'river'];
const ROLES: readonly RoleType[] = ['culprit', 'detective1'];
/** What subtitlers allow adults. */
const CHARACTERS_PER_SECOND = 17;

const everyTrip: Trip[] = THEME_NAMES.flatMap((theme) =>
  RIDES.flatMap((ride) =>
    ROLES.flatMap((role) =>
      [false, true].map((hushed) => ({ theme, ride, role, hushed, destination: NATURAL_HISTORY_MUSEUM }))
    )
  )
);
const trip = (over: Partial<Trip> = {}): Trip => ({
  ride: 'underground',
  theme: 'classic',
  role: 'detective1',
  destination: BAKER_STREET,
  hushed: false,
  ...over,
});
const ridden = (count: number, over: Partial<Move> = {}): Move[] =>
  Array.from({ length: count }, () => ({ role: 'detective1', type: 'underground', position: 1, ...over }));

describe('journey lines', () => {
  it('journeyLines_withTheLongestName_canBeReadBeforeTheRideEnds', () => {
    const longest = Math.max(...Object.values(LANDMARK_NAMES).map((name) => name.length));
    expect(nodeDisplayName(NATURAL_HISTORY_MUSEUM, 'classic')).toHaveLength(longest);
    for (const each of everyTrip) {
      const seconds = (journeyMs(each.ride) - CAPTION_LEAD_MS - ALIGHT_MS * 0.4) / 1000;
      for (const line of linesFor(each)) {
        const text = line.replace('{place}', nodeDisplayName(each.destination, each.theme));
        expect(text.length / seconds, text).toBeLessThanOrEqual(CHARACTERS_PER_SECOND);
      }
    }
  });

  it('journeyLine_underground_alwaysNamesTheRealStation', () => {
    for (let count = 0; count < 8; count++) {
      expect(journeyLine(trip(), 'game', ridden(count)).text).toContain('Baker Street');
    }
  });

  it('journeyLine_toAStreet_saysItsNameWithoutANumber', () => {
    const { text } = journeyLine(trip({ destination: 74 }), 'game', []);
    expect(text).toContain('Monocle Road');
    expect(text).not.toContain('74');
  });

  it('journeyLine_everyTrip_leavesNoBlankUnfilled', () => {
    for (const each of everyTrip) {
      for (let count = 0; count < 8; count++) {
        const moves = ridden(count, { role: each.role, type: each.ride, secret: each.hushed });
        expect(journeyLine(each, 'game', moves).text).not.toMatch(/[{}]|undefined/);
      }
    }
  });

  it('journeyLine_sameKindOfRide_repeatsNothingUntilAllAreHeard', () => {
    const taxi = trip({ ride: 'taxi' });
    const { length } = linesFor(taxi);
    const heard = Array.from({ length }, (_, i) => journeyLine(taxi, 'game', ridden(i, { type: 'taxi' })).text);
    expect(new Set(heard).size).toBe(length);
  });

  it('journeyLine_someoneElseRode_doesNotMoveOn', () => {
    const others = ridden(1, { role: 'detective2' });
    expect(journeyLine(trip(), 'game', others)).toEqual(journeyLine(trip(), 'game', []));
  });

  it('linesFor_hiddenTicket_areDiscreetAndSharedWithNoOpenRide', () => {
    for (const each of everyTrip.filter(({ hushed, ride }) => hushed && ride !== 'river')) {
      const open = linesFor({ ...each, hushed: false });
      expect(linesFor(each).some((line) => open.includes(line))).toBe(false);
    }
  });

  it('linesFor_detective_neverHearsWhatIsSaidToMrX', () => {
    const his = linesFor(trip({ ride: 'taxi', role: 'culprit' }));
    const hers = linesFor(trip({ ride: 'taxi' }));
    expect(his.some((line) => line.includes('posters'))).toBe(true);
    expect(hers.some((line) => line.includes('posters'))).toBe(false);
  });
});
