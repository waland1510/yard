import { type GameState, type RoleType, rulesFor, type SquadPin } from '@yard/shared-utils';
import { deductionFor } from './ai-decision-arbiter';
import { hopDistance } from './move-candidates';

/** With more stops than this left, the best guess is wrong far more often than right. */
const WORTH_SAYING = 12;
const SPEAKERS_PER_ROUND = 2;

/** Where an AI detective that has just moved would pin Mr. X, or null if it has nothing to add.
 *  Reasons from public information only. */
export function aiPin(game: GameState, role: RoleType, pins: readonly SquadPin[]): number | null {
  const squad = game.players.filter((p) => p.isAI && p.role !== 'culprit').map((p) => p.role);
  const seat = squad.indexOf(role);
  const round = game.moves.filter((move) => move.role === 'culprit').length;
  if (seat < 0 || round === 0 || rulesFor(game.channel).reveals.includes(round)) return null;
  if ((seat + round) % squad.length >= SPEAKERS_PER_ROUND) return null;

  const { possible, weights } = deductionFor(game);
  if (possible.size > WORTH_SAYING) return null;
  const pinned = new Set(pins.map(({ node }) => node));
  const here = game.players.find((p) => p.role === role)?.position ?? 0;
  const [best] = [...possible]
    .filter((node) => !pinned.has(node))
    .map((node) => ({ node, chance: weights.get(node) ?? 0, away: hopDistance(here, node) }))
    .sort((a, b) => b.chance - a.chance || a.away - b.away);
  return best?.node ?? null;
}
