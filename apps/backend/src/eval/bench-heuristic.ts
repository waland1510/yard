import { GameState, Move, Player } from '@yard/shared-utils';
import { deductionFor } from '../app/helpers/ai-decision-arbiter';
import { HeuristicDetectivePolicy } from '../app/helpers/heuristic-detective-policy';
import { buildTacticalPicture } from '../app/helpers/move-candidates';
import { decideCulprit } from './arms';
import { simulateGame } from './simulate-game';
import { wasmDeduction } from './wasm-deduction';

const games = Number(process.argv[2] ?? 200);
const engine = process.argv[3] ?? 'typescript';
const phases = { deduction: 0, picture: 0, rank: 0, culprit: 0 };
let detectiveDecisions = 0;

function timed<T>(phase: keyof typeof phases, fn: () => T): T {
  const started = performance.now();
  const result = fn();
  phases[phase] += performance.now() - started;
  return result;
}

async function main() {
  console.log = () => undefined;
  console.warn = () => undefined;
  const policy = new HeuristicDetectivePolicy();
  if (engine === 'wasm' && !wasmDeduction) throw new Error('build experiments/rust-deduction first');
  const compute = engine === 'wasm' ? wasmDeduction ?? undefined : undefined;

  const decideDetective = async (gameState: GameState, detective: Player): Promise<Move | null> => {
    detectiveDecisions++;
    const { possible, weights } = timed('deduction', () => deductionFor(gameState, {}, compute));
    const picture = timed('picture', () =>
      buildTacticalPicture({ gameState, detective, possible, weights })
    );
    const started = performance.now();
    const result = await policy.decide(gameState, detective, picture);
    phases.rank += performance.now() - started;
    return result?.move ?? null;
  };

  const timedCulprit = async (gameState: GameState, culprit: Player): Promise<Move> => {
    const started = performance.now();
    const move = await decideCulprit(gameState, culprit);
    phases.culprit += performance.now() - started;
    return move;
  };

  const started = performance.now();
  for (let seed = 1; seed <= games; seed++) {
    await simulateGame({ seed, decideDetective, decideCulprit: timedCulprit });
  }
  const total = performance.now() - started;

  const line = (label: string, ms: number) =>
    `${label.padEnd(12)} ${ms.toFixed(0).padStart(7)} ms  ${((ms / total) * 100).toFixed(1).padStart(5)}%\n`;
  process.stdout.write(`${games} games, ${detectiveDecisions} detective decisions, ${engine} deduction\n`);
  for (const [phase, ms] of Object.entries(phases)) process.stdout.write(line(phase, ms));
  process.stdout.write(line('total', total));
  process.stdout.write(
    `deduction per decision: ${((phases.deduction / detectiveDecisions) * 1000).toFixed(0)} µs\n`
  );
  process.stdout.write(
    `picture+rank per decision: ${(((phases.picture + phases.rank) / detectiveDecisions) * 1000).toFixed(0)} µs\n`
  );
}

main().catch(error => {
  process.stderr.write(`${(error as Error).stack ?? error}\n`);
  process.exit(1);
});
