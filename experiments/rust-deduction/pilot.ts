import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { performance } from 'node:perf_hooks';
import { computePossiblePositions, GAME_GRAPH, type PossibleState } from '../../shared-utils/src/lib/deduction-engine';
import type { Move } from '../../shared-utils/src/lib/shared-utils';
import { namedFixtures, seededFixtures, type History } from './fixtures';

interface WireState {
  possible: number[];
  weights: [number, number][];
}

type WireResult = WireState | { error: string };

interface WasmEngine {
  compute(history: string): string;
  free(): void;
}

interface PreparedHistory {
  history: History;
  detectivesByTurn: Map<number, Set<number>>;
  detectiveStarts: Set<number>;
}

type Evaluate = (prepared: PreparedHistory) => PossibleState;

function prepare(history: History): PreparedHistory {
  return {
    history,
    detectivesByTurn: new Map(history.detectivesByTurn.map((nodes, index) => [index, new Set(nodes)])),
    detectiveStarts: new Set(history.detectiveStarts),
  };
}

function computeTypeScript({ history, detectivesByTurn, detectiveStarts }: PreparedHistory): PossibleState {
  // The production engine accepts nulls from persisted or redacted histories at runtime.
  return computePossiblePositions(history.moves as Move[], GAME_GRAPH, detectivesByTurn, detectiveStarts, {
    fleePrior: history.fleePrior,
  });
}

function computeWasm(engine: WasmEngine, input: PreparedHistory): PossibleState {
  const payload: History = {
    moves: input.history.moves,
    detectivesByTurn: input.history.moves.map((_, turn) => [...(input.detectivesByTurn.get(turn) ?? [])]),
    detectiveStarts: [...input.detectiveStarts],
    fleePrior: input.history.fleePrior,
  };
  const result = JSON.parse(engine.compute(JSON.stringify(payload))) as WireResult;
  if ('error' in result) throw new Error(result.error);
  return { possible: new Set(result.possible), weights: new Map(result.weights) };
}

function resultOf(evaluate: Evaluate, input: PreparedHistory): WireResult {
  try {
    const { possible, weights } = evaluate(input);
    return { possible: [...possible], weights: [...weights] };
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
}

function withWasm<T>(run: (evaluate: Evaluate) => T): T {
  const require = createRequire(import.meta.url);
  const { DeductionEngine } = require('./pkg/yard_deduction.js') as {
    DeductionEngine: new (graph: string) => WasmEngine;
  };
  const engine = new DeductionEngine(JSON.stringify([...GAME_GRAPH.values()]));
  try {
    return run((input) => computeWasm(engine, input));
  } finally {
    engine.free();
  }
}

function verify(evaluateRust: Evaluate): void {
  const fixtures = [...namedFixtures(), ...seededFixtures()];
  let succeeded = 0;
  let expectedErrors = 0;
  let maxWeightError = 0;
  for (const { name, history } of fixtures) {
    const input = prepare(history);
    const expected = resultOf(computeTypeScript, input);
    const actual = resultOf(evaluateRust, input);
    if ('error' in expected || 'error' in actual) {
      assert.deepEqual(actual, expected, name);
      expectedErrors += 1;
      continue;
    }
    assert.deepEqual(actual.possible, expected.possible, `${name}: possible positions and order`);
    assert.deepEqual(actual.weights.map(([node]) => node), expected.weights.map(([node]) => node), `${name}: weighted nodes and order`);
    expected.weights.forEach(([node, weight], index) => {
      const error = Math.abs(actual.weights[index][1] - weight);
      assert.ok(error <= 1e-12, `${name}: node ${node}, weight error ${error}`);
      maxWeightError = Math.max(maxWeightError, error);
    });
    succeeded += 1;
  }
  write({ cases: fixtures.length, succeeded, expectedErrors, maxWeightError });
}

function timeBatch(evaluate: Evaluate, cases: PreparedHistory[], calls: number) {
  let checksum = 0;
  const start = performance.now();
  for (let index = 0; index < calls; index += 1) {
    const { possible, weights } = evaluate(cases[index % cases.length]);
    checksum += possible.size + weights.size;
  }
  return { microsecondsPerCall: ((performance.now() - start) * 1000) / calls, checksum };
}

function benchmark(evaluateRust: Evaluate): void {
  const cases = seededFixtures([2, 4, 7, 8, 11, 16, 18, 21, 23])
    .map(({ history }) => prepare(history))
    .filter((input) => !('error' in resultOf(computeTypeScript, input)));
  assert.ok(cases.length > 0, 'Expected successful game histories');
  const calls = cases.length;
  const rounds = 7;
  timeBatch(computeTypeScript, cases, calls);
  timeBatch(evaluateRust, cases, calls);
  const typescript: number[] = [];
  const rustWasm: number[] = [];
  for (let round = 0; round < rounds; round += 1) {
    const first = round % 2 === 0 ? computeTypeScript : evaluateRust;
    const second = first === computeTypeScript ? evaluateRust : computeTypeScript;
    const early = timeBatch(first, cases, calls);
    const late = timeBatch(second, cases, calls);
    assert.equal(early.checksum, late.checksum, 'The comparison must process the same results');
    const [ts, wasm] = first === computeTypeScript ? [early, late] : [late, early];
    typescript.push(ts.microsecondsPerCall);
    rustWasm.push(wasm.microsecondsPerCall);
  }
  const median = (samples: number[]) => [...samples].sort((a, b) => a - b)[Math.floor(samples.length / 2)];
  write({
    samples: cases.length,
    callsPerRound: calls,
    rounds,
    typescriptMicros: median(typescript),
    rustWasmWithJsonMicros: median(rustWasm),
  });
}

function write(value: unknown): void {
  process.stdout.write(`${JSON.stringify(value)}\n`);
}

const mode = process.argv[2];
switch (mode) {
  case 'verify':
    withWasm(verify);
    break;
  case 'bench':
    withWasm(benchmark);
    break;
  case 'fixtures':
    for (const { name, history } of namedFixtures()) write({ name, stdin: JSON.stringify(history) });
    break;
  case 'reference':
  case 'wasm': {
    const input = prepare(JSON.parse(readFileSync(0, 'utf8')) as History);
    write(mode === 'reference' ? resultOf(computeTypeScript, input) : withWasm((evaluate) => resultOf(evaluate, input)));
    break;
  }
  default:
    throw new Error('Choose verify, bench, fixtures, reference, or wasm.');
}
