import type { GameState, RoleType, SquadPin } from '@yard/shared-utils';
import { cardDemoState } from './calling-card-demo';
import { stopsByRoad } from './manhunt';
import { HOLBORN } from './map-data';

export const PIN_DEMO_CHANNEL = 'mock-squad-pins';

export function pinDemoState(viewer: RoleType): GameState {
  return { ...cardDemoState(viewer), channel: PIN_DEMO_CHANNEL };
}

/** What two teammates pin, unprompted, around where Mr. X really is. */
export function demoPins(viewer: RoleType): SquadPin[] {
  const [near, further] = [1, 3].map(
    (away) => [...stopsByRoad(HOLBORN)].find(([, stops]) => stops === away)?.[0] ?? HOLBORN
  );
  const [first, second] = (['detective2', 'detective3', 'detective1'] as const).filter((role) => role !== viewer);
  return [
    { role: first, node: further },
    { role: second, node: near },
  ];
}
