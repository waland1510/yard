import { GameState } from '@yard/shared-utils';
import { deductionFor } from '../app/helpers/ai-decision-arbiter';
import { decideCulprit, heuristicArm } from './arms';
import { simulateGame } from './simulate-game';
import { wasmDeduction } from './wasm-deduction';

async function statesOf(seed: number): Promise<GameState[]> {
  const states: GameState[] = [];
  const arm = heuristicArm();
  await simulateGame({
    seed,
    decideCulprit,
    decideDetective: async (gameState, detective) => {
      states.push(structuredClone(gameState));
      return arm.decideDetective(gameState, detective);
    },
  });
  return states;
}

describe('wasmDeduction', () => {
  beforeAll(() => {
    jest.spyOn(console, 'log').mockImplementation(() => undefined);
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterAll(() => {
    jest.restoreAllMocks();
  });

  const whenBuilt = wasmDeduction ? it : it.skip;

  whenBuilt('wasmDeduction_onSeededGames_matchesTypeScriptExactly', async () => {
    const wasm = wasmDeduction;
    if (!wasm) throw new Error('wasm engine not built');

    for (const seed of [1, 2, 3]) {
      const states = await statesOf(seed);
      expect(states.length).toBeGreaterThan(20);

      for (const state of states) {
        const expected = deductionFor(state);
        const actual = deductionFor(state, {}, wasm);

        expect([...actual.possible]).toEqual([...expected.possible]);
        expect([...actual.weights]).toEqual([...expected.weights]);
      }
    }
  });

  whenBuilt('wasmDeduction_withCustomFleePrior_matchesTypeScriptExactly', async () => {
    const wasm = wasmDeduction;
    if (!wasm) throw new Error('wasm engine not built');
    const options = { fleePrior: [0, 0.17, 0.9, 1.15] };

    for (const state of await statesOf(4)) {
      const expected = deductionFor(state, options);
      const actual = deductionFor(state, options, wasm);

      expect([...actual.weights]).toEqual([...expected.weights]);
    }
  });
});
