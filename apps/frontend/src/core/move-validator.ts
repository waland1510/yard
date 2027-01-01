// Pure rules engine. Given a proposed move + game state, decide if it's legal and why.
// No React, no I/O, no Three.js. Synchronous. Deterministic.
//
// Locked decision from PRD: detective-detective collision is enforced here, client-side.
// (Per the trust-the-client posture, this is the authoritative rule check at the client level.)

import {
  canMove,
  type GameRules,
  type Move,
  type MoveType,
  nextStep,
  type Player,
  type RoleType,
} from '@yard/shared-utils';
import { getNode } from './map-data';

export type ValidationVerdict = { ok: true } | { ok: false; reason: ValidationReason };

export type ValidationReason =
  | 'not-your-turn'
  | 'no-such-node'
  | 'invalid-connection'
  | 'no-ticket'
  | 'detective-collision'
  | 'node-occupied'
  | 'river-not-allowed'
  | 'secret-not-allowed'
  | 'double-not-allowed'
  | 'no-double-tickets'
  | 'no-second-half'
  | 'no-secret-tickets';

export interface ValidationContext {
  currentTurn: RoleType;
  players: Player[];
}

export interface ProposedMove {
  role: RoleType;
  targetNodeId: number;
  transport: MoveType;
  secret?: boolean;
  double?: boolean;
}

export type MoveTicketKind = Exclude<MoveType, 'river'> | 'secret';
export type MoveTicketInventory = Record<MoveTicketKind, number>;

/** Every ferry ride costs a secret ticket. An armed secret ticket pays for any other transport. */
export function moveTicketKind(transport: MoveType, secret: boolean | undefined): MoveTicketKind {
  return transport === 'river' || secret ? 'secret' : transport;
}

export function spendsSecretTicket(transport: MoveType, secret: boolean | undefined): boolean {
  return moveTicketKind(transport, secret) === 'secret';
}

export type BlockedStops = ReadonlyMap<number, RoleType>;

/** Stops where `role` may not end a move, each with the detective standing there. */
export function blockedStops(role: RoleType, players: readonly Player[]): BlockedStops {
  return new Map(
    players.filter((p) => p.role !== 'culprit' && p.role !== role).map((p) => [p.position, p.role] as const)
  );
}

export function validateMove(move: ProposedMove, ctx: ValidationContext): ValidationVerdict {
  // 1. Turn ownership
  if (move.role !== ctx.currentTurn) {
    return { ok: false, reason: 'not-your-turn' };
  }

  // 2. Player exists
  const me = ctx.players.find((p) => p.role === move.role);
  if (!me) return { ok: false, reason: 'not-your-turn' };

  // 3. Nodes exist
  const node = getNode(me.position);
  const target = getNode(move.targetNodeId);
  if (!node || !target) return { ok: false, reason: 'no-such-node' };

  const isCulprit = move.role === 'culprit';

  // 4. Detective-only restrictions on special moves
  if (!isCulprit) {
    if (move.transport === 'river') return { ok: false, reason: 'river-not-allowed' };
    if (move.secret) return { ok: false, reason: 'secret-not-allowed' };
    if (move.double) return { ok: false, reason: 'double-not-allowed' };
  }

  // 5. Connection existence
  if (move.secret) {
    // Secret ticket lets culprit use any edge type
    const reachable =
      (node.taxi?.includes(move.targetNodeId) ?? false) ||
      (node.bus?.includes(move.targetNodeId) ?? false) ||
      (node.underground?.includes(move.targetNodeId) ?? false) ||
      (node.river?.includes(move.targetNodeId) ?? false);
    if (!reachable) return { ok: false, reason: 'invalid-connection' };
  } else {
    const neighbors = node[move.transport] ?? [];
    if (!neighbors.includes(move.targetNodeId)) {
      return { ok: false, reason: 'invalid-connection' };
    }
  }

  // 6. Nobody may end a move on a detective's node. For a detective that is the
  //    locked PRD collision rule; for Mr. X it is what stops him walking into a
  //    detective and having the server score it as a capture.
  if (blockedStops(move.role, ctx.players).has(move.targetNodeId)) {
    return { ok: false, reason: isCulprit ? 'node-occupied' : 'detective-collision' };
  }

  // 7. Ticket availability
  if (spendsSecretTicket(move.transport, move.secret)) {
    if ((me.secretTickets ?? 0) <= 0) return { ok: false, reason: 'no-secret-tickets' };
  } else if (move.transport === 'taxi') {
    if (me.taxiTickets <= 0) return { ok: false, reason: 'no-ticket' };
  } else if (move.transport === 'bus') {
    if (me.busTickets <= 0) return { ok: false, reason: 'no-ticket' };
  } else if (move.transport === 'underground') {
    if (me.undergroundTickets <= 0) return { ok: false, reason: 'no-ticket' };
  }

  // 8. Double-move resource
  if (move.double) {
    if ((me.doubleTickets ?? 0) <= 0) return { ok: false, reason: 'no-double-tickets' };
    const paid = moveTicketKind(move.transport, move.secret);
    const landed: Player = {
      ...me,
      position: move.targetNodeId,
      taxiTickets: me.taxiTickets - (paid === 'taxi' ? 1 : 0),
      busTickets: me.busTickets - (paid === 'bus' ? 1 : 0),
      undergroundTickets: me.undergroundTickets - (paid === 'underground' ? 1 : 0),
      secretTickets: (me.secretTickets ?? 0) - (paid === 'secret' ? 1 : 0),
    };
    // Stuck between the two halves, he would have cornered himself.
    if (!canMove(landed, ctx.players)) return { ok: false, reason: 'no-second-half' };
  }

  return { ok: true };
}

/**
 * Which destinations are legal for the given (role, transport) from the player's current
 * node, given the current game state? Skips ticket checks — for UX pre-highlighting only.
 * Filters out detective-occupied nodes for detective moves.
 */
export function legalDestinations(role: RoleType, transport: MoveType | 'secret', ctx: ValidationContext): number[] {
  const me = ctx.players.find((p) => p.role === role);
  if (!me) return [];
  const node = getNode(me.position);
  if (!node) return [];

  const isCulprit = role === 'culprit';
  let candidates: number[];
  if (transport === 'secret') {
    if (!isCulprit) return [];
    candidates = Array.from(
      new Set<number>([...(node.taxi ?? []), ...(node.bus ?? []), ...(node.underground ?? []), ...(node.river ?? [])])
    );
  } else if (transport === 'river') {
    if (!isCulprit) return [];
    candidates = node.river ?? [];
  } else {
    candidates = node[transport] ?? [];
  }

  const blocked = blockedStops(role, ctx.players);
  return candidates.filter((n) => !blocked.has(n));
}

export function culpritMoveCount(moves: readonly Move[]): number {
  return moves.filter((m) => m.role === 'culprit').length;
}

/** Not yet an escape: the detectives still answer his last move. */
export function madeLastMove(moves: readonly Move[], { rounds }: GameRules): boolean {
  return culpritMoveCount(moves) >= rounds;
}

/**
 * Who won a finished game. The server names the role, or says "detectives" when one of them stands
 * on Mr. X. Without a hint, or with that one, the board tells.
 */
export function deriveWinner(
  hint: string | undefined,
  players: readonly Player[],
  moves: readonly Move[],
  rules: GameRules
): RoleType | null {
  if (hint === 'culprit' || players.some((p) => p.role === hint)) return hint as RoleType;
  // Games used to end on his last move, before the detectives had answered it.
  const { winner = madeLastMove(moves, rules) ? 'culprit' : null } = nextStep({ players, moves }, rules);
  return hint === 'detectives' && winner === 'culprit' ? null : winner;
}

/** Did this just-applied move capture Mr. X? */
export function isCapture(move: ProposedMove, ctx: ValidationContext): boolean {
  if (move.role === 'culprit') return false;
  const culprit = ctx.players.find((p) => p.role === 'culprit');
  if (!culprit) return false;
  return move.targetNodeId === culprit.position;
}
