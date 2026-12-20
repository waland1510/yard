import { GAME_GRAPH, type GameState, type Move, type Player, Role } from '@yard/shared-utils';

vi.mock('./jev-client', () => ({
  jevEnabled: () => false,
  getJevClient: () => null,
  resetJevClient: () => undefined,
}));

import { AIPlayerService } from './ai-player';
import { DetectiveDecisionArbiter } from './ai-decision-arbiter';
import { defined } from '../../test-utils/defined';

const TICKETED_TRANSPORTS = ['taxi', 'bus', 'underground'] as const;
const DETECTIVE_NODE = 67;
const CULPRIT_NODE = 89;
const UNKNOWN_NODE = 0;

function makeDetective(overrides: Partial<Player> = {}): Player {
  return {
    id: 1,
    role: Role.detective1,
    position: DETECTIVE_NODE,
    taxiTickets: 10,
    busTickets: 8,
    undergroundTickets: 4,
    isAI: true,
    ...overrides,
  };
}

function makeCulprit(overrides: Partial<Player> = {}): Player {
  return {
    id: 2,
    role: Role.culprit,
    position: CULPRIT_NODE,
    taxiTickets: 4,
    busTickets: 3,
    undergroundTickets: 3,
    secretTickets: 2,
    doubleTickets: 2,
    isAI: true,
    ...overrides,
  };
}

function makeGameState(players: Player[], moves: Move[] = []): GameState {
  return {
    channel: 'test-channel',
    players,
    currentTurn: Role.detective1,
    moves,
    isDoubleMove: false,
    status: 'active',
  };
}

function expectLegalMove(move: Move, mover: Player) {
  const node = defined(
    GAME_GRAPH.get(mover.position),
    `node ${mover.position}`
  );
  const transport = defined(
    TICKETED_TRANSPORTS.find((candidate) => candidate === move.type),
    'a ticketed transport'
  );
  expect(node[transport] ?? []).toContain(move.position);
  expect(move.role).toBe(mover.role);
}

describe('AIPlayerService', () => {
  let service: AIPlayerService;

  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    service = new AIPlayerService();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('aiPlayerService_detectiveTurn_returnsLegalMove', async () => {
    const detective = makeDetective();

    const move = await service.calculateMove(
      makeGameState([detective, makeCulprit()]),
      detective
    );

    expectLegalMove(move, detective);
    expect(move.secret).toBe(false);
    expect(move.double).toBe(false);
    expect(console.error).not.toHaveBeenCalled();
  });

  it('aiPlayerService_detectiveWithOnlyBusTickets_movesByBus', async () => {
    const detective = makeDetective({
      taxiTickets: 0,
      busTickets: 1,
      undergroundTickets: 0,
    });

    const move = await service.calculateMove(
      makeGameState([detective, makeCulprit()]),
      detective
    );

    expect(move.type).toBe('bus');
    expectLegalMove(move, detective);
  });

  it('aiPlayerService_detectiveAfterCulpritMoved_returnsLegalMove', async () => {
    const detective = makeDetective();
    const culpritMove: Move = {
      role: Role.culprit,
      type: 'taxi',
      position: CULPRIT_NODE,
      secret: false,
      double: false,
    };

    const move = await service.calculateMove(
      makeGameState([detective, makeCulprit()], [culpritMove]),
      detective
    );

    expectLegalMove(move, detective);
    expect(console.error).not.toHaveBeenCalled();
  });

  it('aiPlayerService_culpritTurn_returnsLegalMove', async () => {
    const culprit = makeCulprit();

    const move = await service.calculateMove(
      makeGameState([makeDetective(), culprit]),
      culprit
    );

    expectLegalMove(move, culprit);
  });

  it('aiPlayerService_arbiterThrows_fallsBackToLegacyMoveAndRecordsError', async () => {
    const arbiter = new DetectiveDecisionArbiter();
    vi
      .spyOn(arbiter, 'decide')
      .mockRejectedValue(new Error('jev unreachable'));
    const detective = makeDetective();

    const decision = defined(
      await new AIPlayerService(arbiter).calculateDetectiveDecision(
        makeGameState([detective, makeCulprit()]),
        detective
      ),
      'decision'
    );

    expect(decision.source).toBe('heuristic');
    expect(decision.comparison.jevError).toBe('jev unreachable');
    expectLegalMove(decision.move, detective);
  });

  it('aiPlayerService_gameStateWithoutPlayers_returnsLegalMove', async () => {
    const detective = makeDetective();

    const move = await service.calculateMove(makeGameState([]), detective);

    expectLegalMove(move, detective);
  });

  it('aiPlayerService_detectiveOnUnknownNode_decisionIsNull', async () => {
    const detective = makeDetective({ position: UNKNOWN_NODE });

    const decision = await service.calculateDetectiveDecision(
      makeGameState([detective, makeCulprit()]),
      detective
    );

    expect(decision).toBeNull();
  });

  it('aiPlayerService_playerOnUnknownNode_calculateMoveRejects', async () => {
    const detective = makeDetective({ position: UNKNOWN_NODE });

    await expect(
      service.calculateMove(
        makeGameState([detective, makeCulprit()]),
        detective
      )
    ).rejects.toThrow('Current node not found in map data');
  });
});
