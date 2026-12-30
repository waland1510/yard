import type { GameState, Player } from '@yard/shared-utils';
import type { DetectivePolicy, PolicyResult, TacticalPicture } from './detective-policy';
import { HeuristicDetectivePolicy } from './heuristic-detective-policy';

/** How often they wander off. Tuned in simulated games: see docs/decisions/2026-12-30-difficulty.md. */
const DISTRACTED = 0.25;

/** Plays like the others do, except when something in a shop window catches their eye. */
export class CarelessDetectivePolicy implements DetectivePolicy {
  readonly name = 'heuristic' as const;

  constructor(
    private readonly random: () => number = Math.random,
    private readonly usual: DetectivePolicy = new HeuristicDetectivePolicy()
  ) {}

  async decide(gameState: GameState, detective: Player, picture: TacticalPicture): Promise<PolicyResult | null> {
    const { candidates } = picture;
    if (candidates.length === 0 || this.random() >= DISTRACTED) return this.usual.decide(gameState, detective, picture);
    const { key, move } = candidates[Math.floor(this.random() * candidates.length)];
    return { move, ranked: [key] };
  }
}
