import type { GameState, Move, Player, RoleType } from '@yard/shared-utils';
import { getConnections } from '../game/connections';
import { stopsByRoad } from './manhunt';
import { HOLBORN } from './map-data';

export const MANHUNT_DEMO_CHANNEL = 'mock-manhunt';

const HUNTERS: readonly RoleType[] = ['detective1', 'detective2'];
const PATROL_STOPS = 3;
const NAMES = ['Ada', 'Bram', 'Cleo', 'Dev', 'Edie'];

/** Mr. X at Holborn with two detectives on his heels and three keeping their distance. */
export function manhuntDemoState(): GameState {
  const stops = stopsByRoad(HOLBORN);
  const free = [...stops].sort(([a], [b]) => a - b);
  const taken = new Set<number>();
  const standAt = (away: number) => {
    const spot = free.find(([node, distance]) => distance === away && !taken.has(node))?.[0] ?? HOLBORN + 1;
    taken.add(spot);
    return spot;
  };
  const tickets = { taxiTickets: 20, busTickets: 16, undergroundTickets: 8 };
  const players: Player[] = [
    { id: 1, role: 'culprit', position: HOLBORN, ...tickets, secretTickets: 5, doubleTickets: 2 },
    ...[3, 2, 4, 5, 5].map((away, i) => ({
      id: i + 2,
      role: `detective${i + 1}` as RoleType,
      username: NAMES[i],
      position: standAt(away),
      ...tickets,
    })),
  ];
  return {
    channel: MANHUNT_DEMO_CHANNEL,
    players,
    moves: [],
    currentTurn: 'detective1',
    status: 'active',
    isDoubleMove: false,
  };
}

/** One step nearer to Mr. X, but never on top of him: the demo is all chase and no arrest. */
export function nextPursuit(role: RoleType, players: readonly Player[]): Move | null {
  const culprit = players.find((p) => p.role === 'culprit');
  const me = players.find((p) => p.role === role);
  if (!culprit || !me) return null;
  const stops = stopsByRoad(culprit.position);
  const away = (node: number) => stops.get(node) ?? Number.POSITIVE_INFINITY;
  if (!HUNTERS.includes(role) && away(me.position) <= PATROL_STOPS) return null;
  const taken = new Set(players.map((p) => p.position));
  const step = getConnections(me.position, false)
    .filter(({ targetNodeId }) => !taken.has(targetNodeId))
    .sort((a, b) => away(a.targetNodeId) - away(b.targetNodeId))[0];
  if (!step || away(step.targetNodeId) > away(me.position)) return null;
  return { role, type: step.kind, position: step.targetNodeId };
}
