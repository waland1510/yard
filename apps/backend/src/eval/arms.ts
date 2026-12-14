import { DeductionOptions, GameState, Move, Player } from '@yard/shared-utils';
import { AIPlayerService, calculateDetectiveMove } from '../app/helpers/ai-player';
import { DeductionCompute, deductionFor } from '../app/helpers/ai-decision-arbiter';
import { HeuristicDetectivePolicy } from '../app/helpers/heuristic-detective-policy';
import { JevDetectivePolicy } from '../app/helpers/jev-detective-policy';
import { jevEnabled } from '../app/helpers/jev-client';
import { buildTacticalPicture } from '../app/helpers/move-candidates';
import { rustHeuristic } from './rust-heuristic';
import { CulpritDecider, DetectiveDecider } from './simulate-game';
import { wasmDeduction } from './wasm-deduction';

export type ArmName = 'legacy' | 'heuristic' | 'jev' | 'rust' | 'wasm' | 'rust-wasm';
export const ALL_ARMS: ArmName[] = ['legacy', 'heuristic', 'jev'];

export interface JevStats {
  calls: number;
  fallbacks: number;
  errors: number;
  totalLatencyMs: number;
  inputTokens: number;
  outputTokens: number;
  agreedWithHeuristic: number;
}

export interface Arm {
  name: ArmName;
  decideDetective: DetectiveDecider;
  jevStats?: JevStats;
  /** The deduction engine this arm plays with; omitted = the TypeScript engine. */
  deduction?: DeductionCompute;
}

const culpritService = new AIPlayerService();

/** Mr. X is always the existing culprit heuristic, so arms differ only in detective play. */
export const decideCulprit: CulpritDecider = (gameState, culprit) =>
  culpritService.calculateMove(gameState, culprit);

function pictureFor(
  gameState: GameState,
  detective: Player,
  options: DeductionOptions,
  deduction?: DeductionCompute
) {
  const { possible, weights } = deductionFor(gameState, options, deduction);
  return buildTacticalPicture({ gameState, detective, possible, weights });
}

export function legacyArm(): Arm {
  return {
    name: 'legacy',
    decideDetective: async (gameState, detective) => {
      try {
        return calculateDetectiveMove(gameState, detective);
      } catch {
        return null;
      }
    },
  };
}

function heuristicWith(name: ArmName, options: DeductionOptions, deduction?: DeductionCompute): Arm {
  const policy = new HeuristicDetectivePolicy();
  return {
    name,
    deduction,
    decideDetective: async (gameState, detective) => {
      const picture = pictureFor(gameState, detective, options, deduction);
      const result = await policy.decide(gameState, detective, picture);
      return result?.move ?? null;
    },
  };
}

export function heuristicArm(options: DeductionOptions = {}): Arm {
  return heuristicWith('heuristic', options);
}

function requireWasmDeduction(arm: ArmName): DeductionCompute {
  if (!wasmDeduction) throw new Error(`${arm} arm: build experiments/rust-deduction first`);
  return wasmDeduction;
}

/** The heuristic arm with Mr. X's possible positions computed by the Rust/Wasm engine. */
export function wasmArm(options: DeductionOptions = {}): Arm {
  return heuristicWith('wasm', options, requireWasmDeduction('wasm'));
}

/** The heuristic arm with candidate building and ranking done by the Rust port. Opt-in:
 *  it is not in ALL_ARMS, so default runs do not need a Rust toolchain. */
function rustWith(name: ArmName, options: DeductionOptions, deduction?: DeductionCompute): Arm {
  const native = rustHeuristic;
  if (!native) throw new Error(`${name} arm: build apps/backend/rust/heuristic-rs first`);
  const stranded = new HeuristicDetectivePolicy();
  return {
    name,
    deduction,
    decideDetective: async (gameState, detective) => {
      const { possible, weights } = deductionFor(gameState, options, deduction);
      const { candidates, ranked } = native.rankDetectiveMoves({
        players: gameState.players,
        detective,
        possible: [...possible],
        weights: [...weights.entries()],
      });
      const best = candidates.find(c => c.key === ranked[0]);
      if (best) return best.move;
      const picture = pictureFor(gameState, detective, options, deduction);
      const result = await stranded.decide(gameState, detective, picture);
      return result?.move ?? null;
    },
  };
}

export function rustArm(options: DeductionOptions = {}): Arm {
  return rustWith('rust', options);
}

/** Both ports together: Rust/Wasm deduction feeding the Rust candidate ranking. */
export function rustWasmArm(options: DeductionOptions = {}): Arm {
  return rustWith('rust-wasm', options, requireWasmDeduction('rust-wasm'));
}

export function jevArm(options: DeductionOptions = {}): Arm {
  const jev = new JevDetectivePolicy();
  const heuristic = new HeuristicDetectivePolicy();
  const jevStats: JevStats = {
    calls: 0,
    fallbacks: 0,
    errors: 0,
    totalLatencyMs: 0,
    inputTokens: 0,
    outputTokens: 0,
    agreedWithHeuristic: 0,
  };

  const decideDetective: DetectiveDecider = async (gameState, detective) => {
    const picture = pictureFor(gameState, detective, options);
    if (picture.candidates.length === 0) return null;

    const heuristicResult = await heuristic.decide(gameState, detective, picture);
    jevStats.calls++;

    let jevMove: Move | null = null;
    try {
      const result = await jev.decide(gameState, detective, picture);
      if (result) {
        jevMove = result.move;
        jevStats.totalLatencyMs += result.details.latencyMs;
        jevStats.inputTokens += result.details.usage.inputTokens;
        jevStats.outputTokens += result.details.usage.outputTokens;
      }
    } catch {
      jevStats.errors++;
    }

    if (!jevMove) {
      jevStats.fallbacks++;
      return heuristicResult?.move ?? null;
    }
    if (
      heuristicResult &&
      heuristicResult.move.position === jevMove.position &&
      heuristicResult.move.type === jevMove.type
    ) {
      jevStats.agreedWithHeuristic++;
    }
    return jevMove;
  };

  return { name: 'jev', decideDetective, jevStats };
}

export function buildArm(name: ArmName, options: DeductionOptions = {}): Arm {
  if (name === 'legacy') return legacyArm();
  if (name === 'heuristic') return heuristicArm(options);
  if (name === 'rust') return rustArm(options);
  if (name === 'wasm') return wasmArm(options);
  if (name === 'rust-wasm') return rustWasmArm(options);
  return jevArm(options);
}

export function armAvailable(name: ArmName): boolean {
  if (name === 'rust') return rustHeuristic !== null;
  if (name === 'wasm') return wasmDeduction !== null;
  if (name === 'rust-wasm') return rustHeuristic !== null && wasmDeduction !== null;
  return name !== 'jev' || jevEnabled();
}
