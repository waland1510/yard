import type { GameLength } from './game-rules';
import type { MoveType, RoleType } from './shared-utils';

/** The complete input for both live coverage and replays. Never send a player snapshot to a viewer. */
export interface BroadcastMove {
  role: RoleType;
  round: number;
  ticket: MoveType | 'secret';
  double: boolean;
  /** Null for every unscheduled fugitive stop, including after the game. */
  node: number | null;
}

export interface Broadcast {
  theme: string;
  length: GameLength;
  detectives: { role: Exclude<RoleType, 'culprit'>; node: number }[];
  moves: BroadcastMove[];
  finished: boolean;
  winner: 'detectives' | 'culprit' | null;
}
