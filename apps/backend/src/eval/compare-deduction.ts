import { PossibleState } from '@yard/shared-utils';
import {
  DeductionCompute,
  computeWithTypeScript,
  deductionFor,
} from '../app/helpers/ai-decision-arbiter';
import { HeuristicDetectivePolicy } from '../app/helpers/heuristic-detective-policy';
import { buildTacticalPicture } from '../app/helpers/move-candidates';
import { decideCulprit } from './arms';
import { simulateGame } from './simulate-game';
import { wasmDeduction } from './wasm-deduction';

type Outcome = { state: PossibleState } | { error: Error };

const games = Number(process.argv[2] ?? 200);

function outcomeOf(run: () => PossibleState): Outcome {
  try {
    return { state: run() };
  } catch (error) {
    return { error: error as Error };
  }
}

function identical(a: Outcome, b: Outcome): boolean {
  if ('error' in a || 'error' in b) {
    return 'error' in a && 'error' in b && a.error.message === b.error.message;
  }
  const possibleA = [...a.state.possible];
  const possibleB = [...b.state.possible];
  const weightsA = [...a.state.weights];
  const weightsB = [...b.state.weights];
  return (
    possibleA.length === possibleB.length &&
    weightsA.length === weightsB.length &&
    possibleA.every((node, i) => node === possibleB[i]) &&
    weightsA.every(([node, weight], i) => node === weightsB[i][0] && Object.is(weight, weightsB[i][1]))
  );
}

async function main() {
  const wasm = wasmDeduction;
  if (!wasm) throw new Error('build experiments/rust-deduction first');
  console.log = () => undefined;
  console.warn = () => undefined;

  let seed = 0;
  let calls = 0;
  let errors = 0;
  const mismatches: string[] = [];

  const both: DeductionCompute = (...args) => {
    const expected = outcomeOf(() => computeWithTypeScript(...args));
    const actual = outcomeOf(() => wasm(...args));
    calls++;
    if (!identical(expected, actual)) {
      mismatches.push(`seed ${seed}, after ${args[0].length} culprit moves`);
    }
    if ('error' in expected) {
      errors++;
      throw expected.error;
    }
    return expected.state;
  };

  const policy = new HeuristicDetectivePolicy();
  for (seed = 1; seed <= games; seed++) {
    await simulateGame({
      seed,
      decideCulprit,
      decideDetective: async (gameState, detective) => {
        const { possible, weights } = deductionFor(gameState, {}, both);
        const picture = buildTacticalPicture({ gameState, detective, possible, weights });
        const result = await policy.decide(gameState, detective, picture);
        return result?.move ?? null;
      },
    });
  }

  process.stdout.write(
    `${games} games, ${calls} deduction calls (${errors} errors on both sides), ${mismatches.length} mismatches\n`
  );
  for (const line of mismatches.slice(0, 10)) process.stdout.write(`  ${line}\n`);
  if (mismatches.length > 0) process.exit(1);
}

main().catch(error => {
  process.stderr.write(`${(error as Error).stack ?? error}\n`);
  process.exit(1);
});
