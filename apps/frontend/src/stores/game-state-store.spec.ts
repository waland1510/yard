import type { AiDecisionComparison, Move, Player } from '@yard/shared-utils';
import { selectPlaying, useGameStateStore } from './game-state-store';

function makeComparison(overrides: Partial<AiDecisionComparison> = {}): AiDecisionComparison {
  const move: Move = { type: 'taxi', position: 42, role: 'detective1' };
  return {
    role: 'detective1',
    moveIndex: 0,
    chosen: 'jev',
    agree: true,
    jevEnabled: true,
    heuristic: { move, rankInJev: 0 },
    jev: {
      move,
      confidence: 0.9,
      model: 'jev-1.13.0',
      latencyMs: 120,
      top: [{ key: 'taxi_42', move, probability: 0.8 }],
    },
    ...overrides,
  };
}

describe('gameStateStore ai decisions', () => {
  beforeEach(() => {
    useGameStateStore.getState().reset();
  });

  it('gameStore_onAiDecision_appendsToBuffer', () => {
    useGameStateStore.getState().recordAiDecision(makeComparison());

    const { aiDecisions } = useGameStateStore.getState();
    expect(aiDecisions).toHaveLength(1);
    expect(aiDecisions[0].chosen).toBe('jev');
  });

  it('gameStore_onManyAiDecisions_keepsOnlyLastTwenty', () => {
    for (let i = 0; i < 25; i++) {
      useGameStateStore.getState().recordAiDecision(makeComparison({ moveIndex: i }));
    }

    const { aiDecisions } = useGameStateStore.getState();
    expect(aiDecisions).toHaveLength(20);
    expect(aiDecisions[0].moveIndex).toBe(5);
    expect(aiDecisions[19].moveIndex).toBe(24);
  });

  it('gameStore_onReset_clearsAiDecisions', () => {
    useGameStateStore.getState().recordAiDecision(makeComparison());
    useGameStateStore.getState().reset();

    expect(useGameStateStore.getState().aiDecisions).toEqual([]);
  });
});

describe('gameStateStore finished games', () => {
  beforeEach(() => {
    useGameStateStore.getState().reset();
    useGameStateStore.getState().setChannel('abc');
    useGameStateStore.getState().setFinished('culprit');
  });

  it('gameStore_staleActiveSnapshotForSameGame_staysFinished', () => {
    useGameStateStore.getState().applyServerState({ channel: 'abc', status: 'active' });

    expect(useGameStateStore.getState().status).toBe('finished');
  });

  it('gameStore_activeSnapshotForDifferentGame_becomesActive', () => {
    useGameStateStore.getState().applyServerState({ channel: 'xyz', status: 'active' });

    expect(useGameStateStore.getState().status).toBe('active');
  });
});

describe('gameStateStore a board that has ended', () => {
  const board = (detective: number) => ({
    channel: 'abc',
    status: 'active' as const,
    moves: [{ role: 'detective1', type: 'taxi', position: detective }] as Move[],
    players: [
      { id: 1, role: 'culprit', position: 13, taxiTickets: 9 },
      { id: 2, role: 'detective1', position: detective, taxiTickets: 9 },
    ] as Player[],
  });
  const playing = () => selectPlaying(useGameStateStore.getState());
  beforeEach(() => useGameStateStore.getState().reset());

  it('gameStore_copyStillSaysActive_isFinishedAllTheSame', () => {
    useGameStateStore.getState().applyServerState(board(13));
    expect(useGameStateStore.getState()).toMatchObject({ status: 'finished', winner: 'detective1' });
  });

  it('gameStore_catchingMove_endsTheChaseBeforeTheServerEndsTheGame', () => {
    useGameStateStore.getState().applyServerState(board(14));
    expect(playing()).toBe(true);
    useGameStateStore.getState().setPosition('detective1', 13);
    expect(playing()).toBe(false);
    expect(useGameStateStore.getState().status).toBe('active');
  });
});

describe('gameStateStore names at the table', () => {
  const players = [
    { role: 'detective1', username: 'AI_Biscuit', isAI: false },
    { role: 'detective2', username: 'AI_Muffin', isAI: true },
  ] as Player[];
  const names = () => useGameStateStore.getState().players.map(({ username }) => username);

  beforeEach(() => {
    useGameStateStore.getState().reset();
    useGameStateStore.getState().applyServerState({ players });
    useGameStateStore.getState().nameSeats([
      { role: 'detective1', username: 'Ada' },
      { role: 'detective1', username: '', surface: 'fpv-companion' },
      { role: 'detective2', username: 'Bram' },
    ]);
  });

  it('gameStore_onPresence_namesThePeopleButNoSeatTheAiStillPlays', () => {
    expect(names()).toEqual(['Ada', 'AI_Muffin']);
  });

  it('gameStore_snapshotOlderThanTheirNames_keepsTheirNames', () => {
    useGameStateStore.getState().applyServerState({ players });

    expect(names()).toEqual(['Ada', 'AI_Muffin']);
  });

  it('gameStore_afterLeavingTheTable_forgetsWhoSatThere', () => {
    useGameStateStore.getState().reset();
    useGameStateStore.getState().applyServerState({ players });

    expect(names()).toEqual(['AI_Biscuit', 'AI_Muffin']);
  });
});
