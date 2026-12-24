import type { Ride } from '../i18n/en/table';
import { characterPerson } from './cast';
import type { TransportKind } from './map-data';
import { type BlockedStops, type MoveTicketInventory, moveTicketKind } from './move-validator';
import type { Theme } from './theme-registry';

interface Means {
  tickets: MoveTicketInventory;
  blocked: BlockedStops;
  secretArmed: boolean;
}

/** One way out of a stop, for a language to put into words. */
export function rideOf(
  { kind, targetNodeId }: { kind: TransportKind; targetNodeId: number },
  { tickets, blocked, secretArmed }: Means,
  theme: Theme
): Ride {
  const paying = moveTicketKind(kind, secretArmed);
  const guard = blocked.get(targetNodeId);
  return {
    by: kind,
    paying,
    left: tickets[paying],
    to: { node: targetNodeId, theme: theme.id },
    guard: guard ? characterPerson(theme, guard) : null,
  };
}
