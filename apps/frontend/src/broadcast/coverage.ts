import {
  type Broadcast,
  type BroadcastMove,
  distanceToNearest,
  GAME_GRAPH,
  type RoleType,
  RULES,
} from '@yard/shared-utils';
import { characterPerson } from '../core/cast';
import { allNeighbors, nodeDisplayName } from '../core/map-data';
import { getTheme } from '../core/theme-registry';
import { wording } from '../i18n/wording';

export interface Shot {
  pins: { role: RoleType; node: number }[];
  focus: { role: RoleType; node: number; from: number | null } | null;
  /** Historical clue only. Never a second moving pin. */
  trail: { node: number; round: number } | null;
  replay: boolean;
}

function highlight(move: BroadcastMove, lastSeen: number | null): 'sighting' | 'near' | 'trail' | null {
  if (move.node === null) return null;
  if (move.role === 'culprit') return 'sighting';
  if (lastSeen === null) return null;
  if (lastSeen === move.node) return 'trail';
  if (Object.values(allNeighbors(move.node)).some((stops) => stops.includes(lastSeen))) return 'near';
  return null;
}

/** Fast AI turns can bring several moves in one update. Prefer a sighting over the follow-up. */
export function highlightSince(feed: Broadcast, previous: number): number | null {
  let sighting: number | null = null;
  let pursuit: number | null = null;
  let lastSeen: number | null = null;
  for (const [i, move] of feed.moves.entries()) {
    if (move.role === 'culprit' && move.node !== null) {
      lastSeen = move.node;
      if (i > previous) sighting = i;
    } else if (i > previous && highlight(move, lastSeen)) pursuit = i;
  }
  return sighting ?? pursuit;
}

/** When we tune in, only detectives who haven't moved are still at their starts.
 * Keep these public stops for their first leg, including when several moves arrive at once. */
export function openingPositions(feed: Broadcast) {
  const moved = new Set(feed.moves.map((move) => move.role));
  return feed.detectives.filter(({ role }) => !moved.has(role));
}

/** A replay knows only the public record up to its cut. No interpolation between sightings. */
export function coverage(feed: Broadcast, replayIndex: number | null, starts: Broadcast['detectives'] = []) {
  const theme = getTheme(feed.theme);
  const t = wording().settings.atTheTable.broadcast;
  const replay = replayIndex !== null;
  const history = replay ? feed.moves.slice(0, replayIndex + 1) : feed.moves;
  const move = history.at(-1);
  const positions = new Map<RoleType, number>();
  for (const detective of replay ? starts : feed.detectives) positions.set(detective.role, detective.node);
  let sighting: Shot['trail'] = null;
  let from: number | null = starts.find(({ role }) => role === move?.role)?.node ?? null;
  for (const past of history.slice(0, -1)) {
    if (past.node === null) continue;
    if (past.role === 'culprit') sighting = { node: past.node, round: past.round };
    else {
      positions.set(past.role, past.node);
      if (past.role === move?.role) from = past.node;
    }
  }
  const focus = move?.node != null ? { role: move.role, node: move.node, from } : null;
  if (focus) positions.set(focus.role, focus.node);
  const trail = focus && focus.role !== 'culprit' ? sighting : null;
  const shot: Shot = { pins: Array.from(positions, ([role, node]) => ({ role, node })), focus, replay, trail };
  const moment = move ? highlight(move, sighting?.node ?? null) : null;
  if (move?.role === 'culprit' && move.node !== null) sighting = { node: move.node, round: move.round };
  const nextReveal = RULES[feed.length].reveals.find((round) => round > (move?.round ?? 0));
  const origin = from !== null && focus && from !== focus.node ? nodeDisplayName(from, theme.id) : null;
  const result = !replay && feed.finished && feed.winner ? (feed.winner === 'culprit' ? t.escaped : t.squad) : null;
  const title = result ?? (focus ? nodeDisplayName(focus.node, theme.id) : move ? t.hidden : theme.name);
  const line = move ? describe(theme, move) : t.waiting;
  const gap = trail && focus ? distanceToNearest(new Set([trail.node]), GAME_GRAPH).get(focus.node) : undefined;
  const context = moment ? t[moment] : gap !== undefined ? t.gap(gap) : null;
  const extra = result ?? (moment === 'sighting' ? null : context);
  return {
    shot,
    move,
    moment,
    sighting,
    nextReveal,
    origin: result ? null : origin,
    context: result ? null : context,
    title,
    line,
    commentary: extra ? `${line}. ${extra}.` : line,
    theme,
  };
}

function describe(theme: ReturnType<typeof getTheme>, move: BroadcastMove) {
  const { feed, hails, sightings } = wording().chase;
  const person = characterPerson(theme, move.role);
  if (move.node === null) {
    if (move.ticket === 'secret' && !move.double) return wording().settings.atTheTable.broadcast.lost(person.name);
    return feed.used(person, move.ticket, move.double);
  }
  const stop = { node: move.node, theme: theme.id };
  if (move.role !== 'culprit') return feed.moved(person, move.ticket, stop);
  const calls = hails[theme.id];
  const lines = sightings(person, stop, null);
  return `${calls[move.round % calls.length]} ${lines[(move.round + move.node) % lines.length]}`;
}
