import type { Move, MoveType, RoleType } from '@yard/shared-utils';

export interface TrailStop {
  /** Where the move stands in the whole log, so a stop visited twice is still two stops. */
  turn: number;
  node: number;
  ride: MoveType;
}

export interface DetectiveTrail {
  role: RoleType;
  stops: readonly TrailStop[];
}

/** Where each detective has been, oldest first. Mr. X's moves never get in: this is drawn for everyone. */
export function detectiveTrails(moves: readonly Move[]): DetectiveTrail[] {
  const trails = new Map<RoleType, TrailStop[]>();
  moves.forEach(({ role, position, type }, turn) => {
    if (!role || role === 'culprit') return;
    const stops = trails.get(role) ?? [];
    stops.push({ turn, node: position, ride: type });
    trails.set(role, stops);
  });
  return [...trails].map(([role, stops]) => ({ role, stops }));
}
