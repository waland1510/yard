import { FULL_GAME, type Move, type Player } from '@yard/shared-utils';
import { corneredGame } from '../test/cornered-game';
import {
  blockedStops,
  culpritEscaped,
  deriveWinner,
  legalDestinations,
  spendsSecretTicket,
  validateMove,
} from './move-validator';

// Node 115 has river edges (to 108 and 157) plus taxi edges; 108 is also taxi-reachable
// from 115. Node 1 is taxi-linked to 8 and 9.
function player(role: Player['role'], position: number, extra: Partial<Player> = {}): Player {
  return {
    id: 1,
    role,
    position,
    taxiTickets: 10,
    busTickets: 8,
    undergroundTickets: 4,
    secretTickets: 5,
    doubleTickets: 2,
    ...extra,
  };
}

describe('validateMove', () => {
  it('validateMove_culpritRiverWithNoSecretTickets_returnsNoSecretTickets', () => {
    const culprit = player('culprit', 115, { secretTickets: 0 });
    const verdict = validateMove(
      { role: 'culprit', targetNodeId: 157, transport: 'river' },
      { currentTurn: 'culprit', players: [culprit] }
    );
    expect(verdict).toEqual({ ok: false, reason: 'no-secret-tickets' });
  });

  it('validateMove_culpritRiverWithSecretTickets_returnsOk', () => {
    const culprit = player('culprit', 115, { secretTickets: 1 });
    const verdict = validateMove(
      { role: 'culprit', targetNodeId: 157, transport: 'river' },
      { currentTurn: 'culprit', players: [culprit] }
    );
    expect(verdict).toEqual({ ok: true });
  });

  it('blockedStops_whoeverAsks_listsTheOtherDetectivesAndNeverMrX', () => {
    const players = [player('culprit', 9), player('detective1', 8), player('detective2', 18)];
    expect([...blockedStops('culprit', players)]).toEqual([
      [8, 'detective1'],
      [18, 'detective2'],
    ]);
    expect([...blockedStops('detective1', players)]).toEqual([[18, 'detective2']]);
  });

  it('validateMove_culpritOntoDetectiveNode_returnsNodeOccupied', () => {
    const culprit = player('culprit', 1);
    const detective = player('detective1', 8);
    const verdict = validateMove(
      { role: 'culprit', targetNodeId: 8, transport: 'taxi' },
      { currentTurn: 'culprit', players: [culprit, detective] }
    );
    expect(verdict).toEqual({ ok: false, reason: 'node-occupied' });
  });

  it('validateMove_detectiveOntoCulpritNode_returnsOk', () => {
    const culprit = player('culprit', 8);
    const detective = player('detective1', 1);
    const verdict = validateMove(
      { role: 'detective1', targetNodeId: 8, transport: 'taxi' },
      { currentTurn: 'detective1', players: [culprit, detective] }
    );
    expect(verdict).toEqual({ ok: true });
  });
});

describe('legalDestinations', () => {
  it('legalDestinations_culpritTaxi_excludesDetectiveOccupiedNodes', () => {
    const culprit = player('culprit', 1);
    const detective = player('detective1', 8);
    const dests = legalDestinations('culprit', 'taxi', {
      currentTurn: 'culprit',
      players: [culprit, detective],
    });
    expect(dests).not.toContain(8);
    expect(dests).toContain(9);
  });
});

describe('a double move', () => {
  const him = (tickets: Partial<Player>): Player => ({
    ...player('culprit', 91),
    secretTickets: 0,
    doubleTickets: 1,
    ...tickets,
  });
  const intoTheDeadEnd = (players: Player[]) =>
    validateMove(
      { role: 'culprit', targetNodeId: 56, transport: 'taxi', double: true },
      { currentTurn: 'culprit', players }
    );

  it('validateMove_doubleWithNowhereToGoNext_isRefused', () => {
    const guard = player('detective1', 42);
    expect(intoTheDeadEnd([him({ taxiTickets: 1 }), guard])).toEqual({ ok: false, reason: 'no-second-half' });
    expect(intoTheDeadEnd([him({ taxiTickets: 2 }), guard])).toEqual({ ok: true });
    expect(intoTheDeadEnd([him({ taxiTickets: 1, secretTickets: 1 }), guard])).toEqual({ ok: true });
  });
});

describe('spendsSecretTicket', () => {
  it('spendsSecretTicket_river_returnsTrue', () => {
    expect(spendsSecretTicket('river', false)).toBe(true);
  });

  it('spendsSecretTicket_taxiWithoutSecret_returnsFalse', () => {
    expect(spendsSecretTicket('taxi', false)).toBe(false);
  });
});

describe('culpritEscaped', () => {
  const culpritMoves = (n: number): Move[] =>
    Array.from({ length: n }, (_, i) => ({ role: 'culprit', type: 'taxi', position: i + 1 }));

  it('culpritEscaped_fewerThanTotalRounds_returnsFalse', () => {
    expect(culpritEscaped(culpritMoves(FULL_GAME.rounds - 1), FULL_GAME)).toBe(false);
  });

  it('culpritEscaped_totalRoundsReached_returnsTrue', () => {
    expect(culpritEscaped(culpritMoves(FULL_GAME.rounds), FULL_GAME)).toBe(true);
  });

  it('culpritEscaped_detectiveMovesOnly_returnsFalse', () => {
    const moves: Move[] = Array.from({ length: 30 }, () => ({
      role: 'detective1',
      type: 'taxi',
      position: 1,
    }));
    expect(culpritEscaped(moves, FULL_GAME)).toBe(false);
  });
});

describe('deriveWinner', () => {
  it('deriveWinner_serverSaysDetectives_returnsCapturingDetective', () => {
    const players = [player('culprit', 8), player('detective1', 1), player('detective2', 8)];
    expect(deriveWinner('detectives', players, [], FULL_GAME)).toBe('detective2');
  });

  it('deriveWinner_serverSaysCulprit_returnsCulprit', () => {
    const players = [player('culprit', 8), player('detective1', 1)];
    expect(deriveWinner('culprit', players, [], FULL_GAME)).toBe('culprit');
  });

  it('deriveWinner_noHintAndCulpritEscaped_returnsCulprit', () => {
    const players = [player('culprit', 8), player('detective1', 1)];
    const moves: Move[] = Array.from({ length: FULL_GAME.rounds }, () => ({
      role: 'culprit',
      type: 'taxi',
      position: 8,
    }));
    expect(deriveWinner(undefined, players, moves, FULL_GAME)).toBe('culprit');
  });

  it('deriveWinner_whenHeIsCornered_creditsWhoeverShutTheLastWayOut', () => {
    const { players, moves } = corneredGame();
    for (const hint of [undefined, 'detectives', 'detective4']) {
      expect(deriveWinner(hint, players, moves, FULL_GAME)).toBe('detective4');
    }
    expect(deriveWinner(undefined, players, moves.slice(0, -1), FULL_GAME)).toBeNull();
  });

  it('deriveWinner_noHintNoCaptureNoEscape_returnsNull', () => {
    const players = [player('culprit', 8), player('detective1', 1)];
    expect(deriveWinner(undefined, players, [], FULL_GAME)).toBeNull();
  });
});
