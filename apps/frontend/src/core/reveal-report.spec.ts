import { FULL_GAME, type Move, type Player, QUICK_GAME, type RoleType } from '@yard/shared-utils';
import { KINGS_CROSS } from './map-data';
import { revealDemos } from './reveal-demo';
import { freshSighting, writeRevealReport } from './reveal-report';
import { getTheme } from './theme-registry';

const culpritMoves = (count: number, last: Partial<Move> = {}): Move[] =>
  Array.from({ length: count }, (_, i) => ({
    role: 'culprit',
    type: 'taxi',
    position: 10 + i,
    ...(i === count - 1 ? last : {}),
  }));

const player = (role: RoleType, position: number, username?: string): Player => ({
  id: 1,
  role,
  position,
  username,
  taxiTickets: 1,
  busTickets: 1,
  undergroundTickets: 1,
});

describe('freshSighting', () => {
  it('freshSighting_thirdCulpritMove_returnsRound', () => {
    expect(freshSighting(culpritMoves(2), culpritMoves(3), FULL_GAME)).toBe(3);
  });

  it('freshSighting_ordinaryRound_returnsNull', () => {
    expect(freshSighting(culpritMoves(3), culpritMoves(4), FULL_GAME)).toBeNull();
  });

  it('freshSighting_detectiveMovesDuringRevealRound_returnsNull', () => {
    const before = culpritMoves(3);
    expect(freshSighting(before, [...before, { role: 'detective1', type: 'bus', position: 5 }], FULL_GAME)).toBeNull();
  });

  it('freshSighting_joiningMidGame_returnsNull', () => {
    expect(freshSighting([], culpritMoves(8), FULL_GAME)).toBeNull();
  });
});

describe('writeRevealReport', () => {
  const classic = getTheme('classic');

  it.each([FULL_GAME, QUICK_GAME])('writeRevealReport_inA$lengthGame_variesTheCallsAndKeepsTheFacts', (rules) => {
    const players = [player('detective1', KINGS_CROSS + 1)];
    const calls = rules.reveals.map((round) => {
      const moves = culpritMoves(round, { position: KINGS_CROSS, type: 'taxi', secret: true });
      const report = writeRevealReport(moves, players, classic, rules, 'case');
      const other = moves.map((move) => ({ ...move, type: 'bus' as const }));
      expect(report?.dispatch).toEqual(writeRevealReport(other, players, classic, rules, 'case')?.dispatch);
      expect(report?.dispatch[1]).toMatch(/Mr\. X.*at King’s Cross/);
      return report?.dispatch;
    });
    expect(new Set(calls.map((call) => call?.[0])).size).toBe(calls.length);
    expect(new Set(calls.map((call) => call?.[1])).size).toBe(calls.length);
    expect(new Set(calls.map((call) => call?.[2])).size).toBe(calls.length);
  });

  it('writeRevealReport_atLandmark_namesItExactly', () => {
    const report = writeRevealReport(culpritMoves(3, { position: KINGS_CROSS, type: 'bus' }), [], classic, FULL_GAME);
    expect(report).toMatchObject({ round: 3, transport: 'bus', nextIn: 5, nearest: null });
    expect(report?.dispatch).toContain('Mr. X spotted at King’s Cross.');
  });

  it('writeRevealReport_onAStreet_addsTheNearestLandmark', () => {
    const report = writeRevealReport(culpritMoves(3, { position: 84 }), [], classic, FULL_GAME);
    expect(report?.dispatch).toContain('Mr. X spotted on Pickpocket Lane, near Oxford Circus.');
  });

  it('writeRevealReport_secretTicket_hidesTransport', () => {
    const report = writeRevealReport(culpritMoves(3, { type: 'bus', secret: true }), [], classic, FULL_GAME);
    expect(report?.transport).toBeNull();
    expect(report?.arrival).toBe('Secret');
  });

  it('writeRevealReport_ferry_hidesTransport', () => {
    expect(writeRevealReport(culpritMoves(3, { type: 'river' }), [], classic, FULL_GAME)?.transport).toBeNull();
  });

  it('writeRevealReport_detectiveNextDoor_callsOneStop', () => {
    const { state, sighting } = revealDemos()[0];
    const report = writeRevealReport([...state.moves, sighting], state.players, classic, FULL_GAME);
    expect(report?.nearest?.stops).toBeGreaterThan(0);
    expect(report?.dispatch.at(-1)).toMatch(/^Nearest unit/);
  });

  it('writeRevealReport_namedPlayer_usesTheirName', () => {
    const players = [player('culprit', 1, 'Sam'), player('detective1', KINGS_CROSS, 'Ada')];
    const report = writeRevealReport(culpritMoves(3, { position: KINGS_CROSS + 1 }), players, classic, FULL_GAME);
    expect(report?.nearest?.name).toBe('Ada');
  });

  it('writeRevealReport_lastSighting_hasNoNext', () => {
    expect(writeRevealReport(culpritMoves(24), [], classic, FULL_GAME)?.nextIn).toBeNull();
  });

  it('writeRevealReport_noCulpritMove_returnsNull', () => {
    expect(writeRevealReport([], [], classic, FULL_GAME)).toBeNull();
  });
});

describe('revealDemos', () => {
  it('revealDemos_everyDemo_isOneMoveBeforeASighting', () => {
    const demos = revealDemos();
    expect(
      demos.map(({ state, sighting }) => freshSighting(state.moves, [...state.moves, sighting], FULL_GAME))
    ).toEqual([3, 8, 13, 18]);
  });
});
