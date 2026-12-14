import { createRequire } from 'node:module';
import { GAME_GRAPH } from '@yard/shared-utils';
import { DeductionCompute } from '../app/helpers/ai-decision-arbiter';

interface WasmEngine {
  compute(history: string): string;
}

interface WasmModule {
  DeductionEngine: new (graph: string) => WasmEngine;
}

type WireResult = { possible: number[]; weights: Array<[number, number]> } | { error: string };

/** The Rust/Wasm deduction engine from `experiments/rust-deduction`; null until its `pkg/`
 *  has been built (see that directory's README). */
function loadWasmDeduction(): DeductionCompute | null {
  try {
    const { DeductionEngine } = createRequire(__filename)(
      '../../../../experiments/rust-deduction/pkg/yard_deduction.js'
    ) as WasmModule;
    const engine = new DeductionEngine(JSON.stringify([...GAME_GRAPH.values()]));

    return (culpritMoves, detectivesByTurn, detectiveStartPositions, options) => {
      const history = {
        moves: culpritMoves,
        detectivesByTurn: culpritMoves.map((_, turn) => [...(detectivesByTurn.get(turn) ?? [])]),
        detectiveStarts: [...detectiveStartPositions],
        fleePrior: options.fleePrior,
      };
      const result = JSON.parse(engine.compute(JSON.stringify(history))) as WireResult;
      if ('error' in result) throw new Error(result.error);
      return { possible: new Set(result.possible), weights: new Map(result.weights) };
    };
  } catch {
    return null;
  }
}

export const wasmDeduction = loadWasmDeduction();
