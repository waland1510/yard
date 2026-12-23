import { distanceToNearest, expand, GAME_GRAPH, type MoveType } from '@yard/shared-utils';
import {
  BAKER_STREET,
  BANK,
  BOND_STREET,
  getNode,
  HOLBORN,
  KINGS_CROSS,
  LEICESTER_SQUARE,
  LIVERPOOL_STREET,
  MARYLEBONE,
  MILE_END,
  nodeDisplayName,
  OXFORD_CIRCUS,
  PICCADILLY_CIRCUS,
  REGENTS_PARK,
  ST_PAULS,
  TOWER_BRIDGE,
  TOWER_HILL,
  WATERLOO,
  WESTMINSTER,
} from './map-data';

export type Ticket = Exclude<MoveType, 'river'> | 'secret';

export interface Witness {
  says: string;
  /** Whether a stop fits what they saw. */
  fits: (node: number) => boolean;
}

export interface DailyCase {
  number: number;
  start: number;
  tickets: readonly Ticket[];
  /** The stops he really passed through, ending where he is hiding. */
  route: readonly number[];
  hideout: number;
  /** One is heard at the start and one more after each miss. */
  witnesses: readonly Witness[];
}

export const RAIDS = 3;
/** Practice cases are numbered from here, far beyond any day the daily will reach. */
export const PRACTICE_FROM = 1_000_000;
export const PRACTICE_CASES = 100_000;
const DAY_MS = 86_400_000;
const FIRST_DAY = Date.UTC(2026, 11, 21);

// Everything below decides which case the whole world gets on a given day. Players on an old
// and a new build must agree, so changing any of it changes puzzles that are already out.
export const LANDMARKS: readonly number[] = [
  TOWER_BRIDGE,
  REGENTS_PARK,
  MARYLEBONE,
  BAKER_STREET,
  KINGS_CROSS,
  OXFORD_CIRCUS,
  PICCADILLY_CIRCUS,
  LEICESTER_SQUARE,
  MILE_END,
  WESTMINSTER,
  TOWER_HILL,
  ST_PAULS,
  BANK,
  LIVERPOOL_STREET,
  WATERLOO,
  BOND_STREET,
  HOLBORN,
] as const;

/** The Thames in board units, threading the four piers. */
export const RIVER_PATH: readonly (readonly [number, number])[] = [
  [-150, 1035],
  [250, 885],
  [450, 800],
  [630, 715],
  [750, 650],
  [755, 540],
  [750, 450],
  [860, 425],
  [1000, 450],
  [1350, 435],
];

interface Difficulty {
  tickets: number;
  secrets: number;
  /** How many places he could be on the tickets alone. */
  lamps: readonly [number, number];
}

const EASY: Difficulty = { tickets: 3, secrets: 0, lamps: [18, 34] };
const MEDIUM: Difficulty = { tickets: 4, secrets: 0, lamps: [30, 54] };
const HARD: Difficulty = { tickets: 4, secrets: 1, lamps: [48, 84] };
/** Sunday first: gentle on Monday, hardest at the weekend. */
const WEEK: readonly Difficulty[] = [HARD, EASY, EASY, MEDIUM, MEDIUM, MEDIUM, HARD];

function randomFrom(seed: number) {
  let state = (seed * 0x9e3779b1) | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** Case number for a player's own calendar day, so everyone turns the page at midnight. */
export function caseNumberOn(date: Date): number {
  return Math.round((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - FIRST_DAY) / DAY_MS) + 1;
}

export function dateOfCase(number: number): Date {
  return new Date(FIRST_DAY + (number - 1) * DAY_MS);
}

/** Everywhere he could be after each ticket; index 0 is where he was last seen. */
export function searchAreas(start: number, tickets: readonly Ticket[]): Set<number>[] {
  const areas = [new Set([start])];
  for (const ticket of tickets) areas.push(expand(areas[areas.length - 1], ticket, GAME_GRAPH));
  return areas;
}

export function stopsBetween(a: number, b: number): number {
  return distanceToNearest(new Set([a]), GAME_GRAPH).get(b) ?? Number.POSITIVE_INFINITY;
}

/** The lamps still burning: reachable on the tickets, and at the right distance from every miss. */
export function possibleHideouts(dailyCase: DailyCase, raids: readonly number[]): Set<number> {
  const rings = raids.map((raid) => distanceToNearest(new Set([raid]), GAME_GRAPH));
  const area = searchAreas(dailyCase.start, dailyCase.tickets)[dailyCase.tickets.length];
  return new Set([...area].filter((node) => rings.every((ring) => ring.get(node) === ring.get(dailyCase.hideout))));
}

const at = (node: number) => getNode(node) ?? { x: 0, y: 0 };

function milesish(a: number, b: number): number {
  return Math.hypot(at(a).x - at(b).x, at(a).y - at(b).y);
}

function toRiver(node: number): number {
  const { x, y } = at(node);
  let nearest = Number.POSITIVE_INFINITY;
  for (let i = 1; i < RIVER_PATH.length; i++) {
    const [ax, ay] = RIVER_PATH[i - 1];
    const [dx, dy] = [RIVER_PATH[i][0] - ax, RIVER_PATH[i][1] - ay];
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    nearest = Math.min(nearest, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  }
  return nearest;
}

function nearestLandmark(node: number): number {
  return LANDMARKS.reduce((best, landmark) => (milesish(node, landmark) < milesish(node, best) ? landmark : best));
}

const hasStop = (node: number, kind: 'bus' | 'underground') => (GAME_GRAPH.get(node)?.[kind]?.length ?? 0) > 0;

/** Every true statement on file about this hideout. The one naming a landmark says most, so it comes last. */
function statements(start: number, hideout: number, random: () => number): Witness[] {
  const from = at(start);
  const name = nodeDisplayName(start, 'classic');
  const [dx, dy] = [at(hideout).x - from.x, at(hideout).y - from.y];
  const filed: Witness[] = [];
  if (Math.abs(dy) >= 50) {
    const south = dy > 0;
    filed.push({
      says: `He’s ${south ? 'south' : 'north'} of ${name}. I’d swear to it.`,
      fits: (n) => (south ? at(n).y > from.y : at(n).y < from.y),
    });
  }
  if (Math.abs(dx) >= 50) {
    const east = dx > 0;
    filed.push({
      says: `He ended up ${east ? 'east' : 'west'} of ${name}.`,
      fits: (n) => (east ? at(n).x > from.x : at(n).x < from.x),
    });
  }
  const river = toRiver(hideout);
  if (river <= 90) filed.push({ says: 'You could smell the river from there.', fits: (n) => toRiver(n) <= 90 });
  else if (river >= 260) filed.push({ says: 'Nowhere near the river, that one.', fits: (n) => toRiver(n) >= 260 });
  if (hasStop(hideout, 'underground')) {
    filed.push({
      says: 'I heard a train under the pavement. It’s an Underground stop.',
      fits: (n) => hasStop(n, 'underground'),
    });
  } else if (hasStop(hideout, 'bus')) {
    filed.push({ says: 'He was stood right by a bus stop.', fits: (n) => hasStop(n, 'bus') });
  } else {
    filed.push({ says: 'No buses down that street. Taxis only.', fits: (n) => !hasStop(n, 'bus') });
  }
  for (let i = filed.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [filed[i], filed[j]] = [filed[j], filed[i]];
  }
  const landmark = nearestLandmark(hideout);
  filed.push({
    says: `The nearest place you’d know is ${nodeDisplayName(landmark, 'classic')}.`,
    fits: (n) => nearestLandmark(n) === landmark,
  });
  return filed;
}

const MIN_WITNESSES = 4;

export function dailyCase(number: number): DailyCase {
  const random = randomFrom(number);
  const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)];
  const { tickets: length, secrets, lamps } = WEEK[dateOfCase(number).getUTCDay()];

  for (;;) {
    const start = pick(LANDMARKS);
    const secretAt = secrets > 0 ? 1 + Math.floor(random() * (length - 1)) : -1;
    const route = [start as number];
    const tickets: Ticket[] = [];
    while (tickets.length < length) {
      const here = GAME_GRAPH.get(route[route.length - 1]);
      const kinds = (['taxi', 'bus', 'underground'] as const).filter((kind) =>
        here?.[kind]?.some((n) => !route.includes(n))
      );
      if (kinds.length === 0) break;
      const kind = pick(kinds);
      route.push(pick((here?.[kind] ?? []).filter((n) => !route.includes(n))));
      tickets.push(tickets.length === secretAt ? 'secret' : kind);
    }
    if (tickets.length < length || new Set(tickets).size < 2) continue;

    const hideout = route[route.length - 1];
    const area = searchAreas(start, tickets)[length];
    if (area.size < lamps[0] || area.size > lamps[1] || stopsBetween(start, hideout) < 2) continue;
    // A statement true of nearly every lamp is no help, and one true of a single lamp is the answer.
    const witnesses = statements(start, hideout, random).filter(({ fits }) => {
      const left = [...area].filter(fits).length;
      return left > 1 && left <= area.size * 0.8;
    });
    if (witnesses.length < MIN_WITNESSES) continue;
    return { number, start, tickets, route, hideout, witnesses };
  }
}
