import { createRequire } from 'node:module';
import { HeuristicInput, HeuristicOutput } from '../app/helpers/heuristic-core';

export interface RustHeuristic {
  rankDetectiveMoves(input: HeuristicInput): HeuristicOutput;
}

interface NativeModule {
  rankDetectiveMoves(json: string): string;
}

/** The native module exists only after `rust-anything build apps/backend/rust/heuristic-rs`;
 *  null when it has not been built for this machine.
 *
 *  This talks JSON to the `.node` file directly instead of going through the generated
 *  `index.cjs`: its binary wire fails under Bun 1.2.1 ("wire data ended early"). Plain JSON
 *  cannot carry NaN, Infinity or -0, which finite deduction weights never produce. */
function loadRustHeuristic(): RustHeuristic | null {
  try {
    const native = createRequire(__filename)(
      '../../rust/heuristic-rs/heuristic_rs.node'
    ) as NativeModule;
    return {
      rankDetectiveMoves: input =>
        JSON.parse(native.rankDetectiveMoves(JSON.stringify(input))) as HeuristicOutput,
    };
  } catch {
    return null;
  }
}

export const rustHeuristic = loadRustHeuristic();
