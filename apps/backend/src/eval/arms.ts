import type { DeductionOptions, Difficulty, GameState, Move, Player } from '@yard/shared-utils';
import { deductionFor } from '../app/helpers/ai-decision-arbiter';
import { AIPlayerService, calculateDetectiveMove } from '../app/helpers/ai-player';
import { CarelessDetectivePolicy } from '../app/helpers/careless-detective-policy';
import { CUNNING, decideCraftyMove } from '../app/helpers/crafty-culprit';
import type { DetectivePolicy } from '../app/helpers/detective-policy';
import { HeuristicDetectivePolicy } from '../app/helpers/heuristic-detective-policy';
import { jevEnabled } from '../app/helpers/jev-client';
import { JevDetectivePolicy } from '../app/helpers/jev-detective-policy';
import { buildTacticalPicture } from '../app/helpers/move-candidates';
import { SharpDetectivePolicy } from '../app/helpers/sharp-detective-policy';
import { type CulpritDecider, type DetectiveDecider, makeRng } from './simulate-game';

export type ArmName = 'legacy' | 'heuristic' | 'jev' | 'easy' | 'hard';
/** Those that run unless others are asked for. */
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
}

const culpritService = new AIPlayerService();

const seedOf = ({ channel, moves }: GameState) =>
  [...channel].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0), moves.length);

/** Mr. X always plays the same way, so arms differ only in detective play. His whims are seeded
 *  by the position, which keeps every run repeatable. */
export const culpritOf =
  (difficulty: Difficulty): CulpritDecider =>
  async (gameState, culprit) =>
    decideCraftyMove(gameState, culprit, makeRng(seedOf(gameState)), CUNNING[difficulty]) ??
    (await culpritService.calculateMove(gameState, culprit));

export const decideCulprit = culpritOf('normal');

function pictureFor(gameState: GameState, detective: Player, options: DeductionOptions) {
  const { possible, weights } = deductionFor(gameState, options);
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

function policyArm(
  name: ArmName,
  policyFor: (gameState: GameState) => DetectivePolicy,
  options: DeductionOptions
): Arm {
  return {
    name,
    decideDetective: async (gameState, detective) => {
      const picture = pictureFor(gameState, detective, options);
      return (await policyFor(gameState).decide(gameState, detective, picture))?.move ?? null;
    },
  };
}

export function heuristicArm(options: DeductionOptions = {}): Arm {
  const policy = new HeuristicDetectivePolicy();
  return policyArm('heuristic', () => policy, options);
}

function easyArm(options: DeductionOptions): Arm {
  return policyArm('easy', (gameState) => new CarelessDetectivePolicy(makeRng(seedOf(gameState))), options);
}

function hardArm(options: DeductionOptions): Arm {
  const policy = new SharpDetectivePolicy();
  return policyArm('hard', () => policy, options);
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
  if (name === 'easy') return easyArm(options);
  if (name === 'hard') return hardArm(options);
  return jevArm(options);
}

export function armAvailable(name: ArmName): boolean {
  return name !== 'jev' || jevEnabled();
}
