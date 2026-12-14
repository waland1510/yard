import { GameState, Move, Player } from '@yard/shared-utils';
import { deductionFor } from './ai-decision-arbiter';
import { HeuristicInput, rankDetectiveMoves } from './heuristic-core';
import { HeuristicDetectivePolicy } from './heuristic-detective-policy';
import { buildTacticalPicture } from './move-candidates';
import { decideCulprit } from '../../eval/arms';
import { rustHeuristic } from '../../eval/rust-heuristic';
import { simulateGame } from '../../eval/simulate-game';

function inputFor(gameState: GameState, detective: Player): HeuristicInput {
  const { possible, weights } = deductionFor(gameState);
  return {
    players: gameState.players,
    detective,
    possible: [...possible],
    weights: [...weights.entries()],
  };
}

async function decisionsOf(seed: number): Promise<Array<{ gameState: GameState; detective: Player }>> {
  const decisions: Array<{ gameState: GameState; detective: Player }> = [];
  const decideDetective = async (gameState: GameState, detective: Player): Promise<Move | null> => {
    decisions.push({ gameState, detective });
    const { candidates, ranked } = rankDetectiveMoves(inputFor(gameState, detective));
    return candidates.find(c => c.key === ranked[0])?.move ?? null;
  };
  await simulateGame({ seed, decideDetective, decideCulprit });
  return decisions;
}

describe('rankDetectiveMoves', () => {
  beforeAll(() => {
    jest.spyOn(console, 'log').mockImplementation(() => undefined);
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterAll(() => {
    jest.restoreAllMocks();
  });

  it.each([
    ['withAString', 'x'],
    ['withAnEmptyObject', {}],
    ['withNoDetective', { players: [], possible: [], weights: [] }],
    [
      'withAFractionalPosition',
      {
        players: [],
        detective: { role: 'detective1', position: 1.5, taxiTickets: 1, busTickets: 1, undergroundTickets: 1 },
        possible: [],
        weights: [],
      },
    ],
    [
      'withANonFiniteWeight',
      {
        players: [],
        detective: { role: 'detective1', position: 1, taxiTickets: 1, busTickets: 1, undergroundTickets: 1 },
        possible: [],
        weights: [[1, Number.POSITIVE_INFINITY]],
      },
    ],
  ])('rankDetectiveMoves_%s_throwsTypeError', (_label, input) => {
    expect(() => rankDetectiveMoves(input as unknown as HeuristicInput)).toThrow(TypeError);
  });

  it('rankDetectiveMoves_onSeededGame_matchesThePolicyRanking', async () => {
    const policy = new HeuristicDetectivePolicy();
    const decisions = await decisionsOf(3);
    expect(decisions.length).toBeGreaterThan(20);

    for (const { gameState, detective } of decisions) {
      const { possible, weights } = deductionFor(gameState);
      const picture = buildTacticalPicture({ gameState, detective, possible, weights });
      const expected = await policy.decide(gameState, detective, picture);
      const actual = rankDetectiveMoves(inputFor(gameState, detective));

      expect(actual.candidates).toEqual(picture.candidates);
      if (picture.candidates.length > 0) expect(actual.ranked).toEqual(expected?.ranked);
    }
  });

  const whenBuilt = rustHeuristic ? it : it.skip;

  whenBuilt('rustHeuristic_onSeededGames_matchesTypeScript', async () => {
    const native = rustHeuristic;
    if (!native) throw new Error('native module not built');

    for (const seed of [1, 2, 3]) {
      for (const { gameState, detective } of await decisionsOf(seed)) {
        const input = inputFor(gameState, detective);
        expect(native.rankDetectiveMoves(input)).toEqual(rankDetectiveMoves(input));
      }
    }
  });

  whenBuilt('rustHeuristic_withMalformedInput_throwsTheSameError', () => {
    const native = rustHeuristic;
    if (!native) throw new Error('native module not built');
    const input = {} as unknown as HeuristicInput;

    expect(() => native.rankDetectiveMoves(input)).toThrow('rankDetectiveMoves: malformed input');
    expect(() => rankDetectiveMoves(input)).toThrow('rankDetectiveMoves: malformed input');
  });
});
