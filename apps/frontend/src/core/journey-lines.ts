import type { Move, RoleType } from '@yard/shared-utils';
import { fill } from '../i18n/grammar';
import { wording } from '../i18n/wording';
import { gendersOf } from './cast';
import type { TransportKind } from './map-data';
import type { ThemeName } from './theme-registry';

export interface Trip {
  ride: TransportKind;
  theme: ThemeName;
  role: RoleType;
  destination: number;
  /** Paid with a hidden ticket. */
  hushed: boolean;
}

export interface JourneyLine {
  speaker: string;
  text: string;
}

export interface JourneyScript {
  speaker: string;
  lines: readonly string[];
  detective?: readonly string[];
  culprit?: readonly string[];
  hushed: readonly string[];
}

const { scripts, words } = wording().journey;

export function linesFor({ ride, theme, role, hushed }: Omit<Trip, 'destination'>): readonly string[] {
  const script = scripts[theme][ride];
  // A ferry always costs a hidden ticket, so its own lines are already discreet.
  if (hushed && script.hushed.length > 0) return script.hushed;
  return [...((role === 'culprit' ? script.culprit : script.detective) ?? []), ...script.lines];
}

function startingPoint(seed: string): number {
  let hash = 0x811c9dc5;
  for (const char of seed) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
  return (hash ^ (hash >>> 15)) >>> 0;
}

/** Works through every line for this kind of trip before any comes round again. */
export function journeyLine(trip: Trip, channel: string, moves: readonly Move[]): JourneyLine {
  const { ride, theme, role, destination, hushed } = trip;
  const lines = linesFor(trip);
  const taken = moves.filter(
    (move) => move.role === role && move.type === ride && (ride === 'river' || !!move.secret === hushed)
  ).length;
  const line = lines[(startingPoint(`${channel}:${role}:${ride}`) + taken) % lines.length];
  return {
    speaker: scripts[theme][ride].speaker,
    text: fill(line, words({ node: destination, theme }), gendersOf(theme, { you: role })),
  };
}
