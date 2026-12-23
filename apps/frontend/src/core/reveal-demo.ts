import { FULL_GAME, type GameState, type Move } from '@yard/shared-utils';
import { getawayDemoState } from './getaway-demo';
import { isRevealRound } from './map-data';

export const REVEAL_DEMO_CHANNEL = 'mock-reveal';

export interface RevealDemo {
  /** The board one move before Mr. X surfaces. */
  state: GameState;
  sighting: Move;
}

/** The getaway demo game, stopped just before each of its sightings but the last. */
export function revealDemos(): RevealDemo[] {
  const game = getawayDemoState();
  const demos: RevealDemo[] = [];
  let round = 0;
  game.moves.forEach((move, i) => {
    if (move.role !== 'culprit') return;
    round += 1;
    if (!isRevealRound(round, FULL_GAME) || i === game.moves.length - 1) return;
    const moves = game.moves.slice(0, i);
    demos.push({
      sighting: move,
      state: {
        ...game,
        channel: REVEAL_DEMO_CHANNEL,
        moves,
        status: 'active',
        currentTurn: 'culprit',
        players: game.players.map((p) => ({
          ...p,
          position: moves.filter((m) => m.role === p.role).at(-1)?.position ?? p.position,
          taxiTickets: 4,
          busTickets: 3,
          undergroundTickets: 2,
        })),
      },
    });
  });
  return demos;
}
