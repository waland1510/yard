import {
  corneredBy,
  distanceToNearest,
  GAME_GRAPH,
  type GameRules,
  type Move,
  type MoveType,
  nextStep,
  type Player,
  type RoleType,
} from '@yard/shared-utils';
import { coordsForNode } from '../game/london-coords';
import { wording } from '../i18n/wording';
import { isRevealRound, LANDMARK_NAMES, type LandmarkScene, landmarkScene, nodeDisplayName } from './map-data';
import type { ThemeName } from './theme-registry';

export type DetectivePositions = ReadonlyMap<RoleType, number>;

export interface ChaseLeg {
  round: number;
  /** Null on the first leg: the move log never records where Mr. X started. */
  from: number | null;
  to: number;
  transport: MoveType;
  secret: boolean;
  double: boolean;
  revealed: boolean;
  before: DetectivePositions;
  after: DetectivePositions;
  /** Stops between Mr. X and the closest detective once they have all replied. */
  gap: number | null;
  hunter: RoleType | null;
}

export interface ChaseStory {
  legs: readonly ChaseLeg[];
  /** Who made the arrest, or closed the last way out. Null when he got away. */
  captor: RoleType | null;
  /** Everyone who stood in his way when he had nowhere left to go, the last to arrive first. */
  cornered: readonly RoleType[] | null;
  /** Index of the leg where a detective came nearest without catching him. */
  closeCall: number | null;
  miles: number;
  secretTickets: number;
  finalNode: number;
  rules: GameRules;
}

export type Beat =
  | { kind: 'title'; duration: number }
  | { kind: 'leg'; duration: number; leg: number; closeCall: boolean }
  | { kind: 'cutaway'; duration: number; leg: number; landmark: LandmarkScene }
  | { kind: 'finale'; duration: number };

const MAX_CUTAWAYS = 3;
const EARTH_RADIUS_MILES = 3958.8;

export function milesBetween(a: number, b: number): number {
  const from = coordsForNode(a);
  const to = coordsForNode(b);
  const rad = Math.PI / 180;
  const x = (to.lng - from.lng) * rad * Math.cos(((from.lat + to.lat) / 2) * rad);
  const y = (to.lat - from.lat) * rad;
  return Math.hypot(x, y) * EARTH_RADIUS_MILES;
}

export interface Threat {
  gap: number;
  miles: number;
  hunter: RoleType;
}

// One Tube stop can span half the map, so equal gaps are settled by real distance.
function isNearer(a: Threat, b: Threat | null): boolean {
  return !b || a.gap < b.gap || (a.gap === b.gap && a.miles <= b.miles);
}

export function closestDetective(node: number, detectives: DetectivePositions): Threat | null {
  const distance = distanceToNearest(new Set([node]), GAME_GRAPH);
  let closest: Threat | null = null;
  for (const [hunter, position] of detectives) {
    const gap = distance.get(position);
    if (gap === undefined) continue;
    const threat = { gap, hunter, miles: milesBetween(node, position) };
    if (isNearer(threat, closest)) closest = threat;
  }
  return closest;
}

export function buildChaseStory(
  moves: readonly Move[],
  players: readonly Player[],
  winner: RoleType | null,
  rules: GameRules
): ChaseStory | null {
  const culprit = players.find((p) => p.role === 'culprit');
  if (!culprit) return null;

  const captor = winner && winner !== 'culprit' ? winner : null;
  const hasMoved = new Set(moves.map((m) => m.role));
  const positions = new Map<RoleType, number>(
    players.filter((p) => p.role !== 'culprit' && !hasMoved.has(p.role)).map((p) => [p.role, p.position])
  );

  const legs: ChaseLeg[] = [];
  for (const move of moves) {
    if (!move.role) continue;
    const current = legs.at(-1);
    if (move.role !== 'culprit') {
      positions.set(move.role, move.position);
      if (current) current.after = new Map(positions);
      continue;
    }
    const round = legs.length + 1;
    legs.push({
      round,
      from: current?.to ?? null,
      to: move.position,
      transport: move.type,
      secret: !!move.secret || move.type === 'river',
      double: !!move.double,
      revealed: isRevealRound(round, rules),
      before: new Map(positions),
      after: new Map(positions),
      gap: null,
      hunter: null,
    });
  }

  const last = legs.at(-1);
  const boxedIn = captor !== null && nextStep({ players, moves }, rules).ending === 'cornered';
  const cornered = boxedIn ? corneredBy(players, moves) : null;
  // The server announces a capture instead of broadcasting the move that made it, so
  // everyone but the captor is missing the final step.
  if (last && captor && !cornered) last.after = new Map(last.after).set(captor, last.to);

  let closeCall: number | null = null;
  let closest: Threat | null = null;
  for (const [i, leg] of legs.entries()) {
    const threat = closestDetective(leg.to, leg.after);
    if (!threat) continue;
    leg.gap = threat.gap;
    leg.hunter = threat.hunter;
    const arrest = threat.gap === 0 || (cornered !== null && leg === last);
    if (arrest || !isNearer(threat, closest)) continue;
    closest = threat;
    closeCall = i;
  }

  return {
    legs,
    captor,
    cornered,
    closeCall,
    miles: legs.reduce((sum, leg) => sum + (leg.from === null ? 0 : milesBetween(leg.from, leg.to)), 0),
    secretTickets: legs.filter((leg) => leg.secret).length,
    finalNode: last?.to ?? culprit.position,
    rules,
  };
}

function pickCutaways(story: ChaseStory, themeId: string): Map<number, LandmarkScene> {
  const best = new Map<LandmarkScene, { leg: number; score: number }>();
  story.legs.forEach((leg, i) => {
    const landmark = landmarkScene(leg.to, themeId);
    if (!landmark) return;
    const score =
      (i === story.closeCall ? 4 : 0) + (i === story.legs.length - 1 ? 3 : 0) + (leg.revealed ? 1 : 0) + i / 100;
    if (score > (best.get(landmark)?.score ?? -1)) best.set(landmark, { leg: i, score });
  });
  return new Map(
    [...best]
      .sort(([, a], [, b]) => b.score - a.score)
      .slice(0, MAX_CUTAWAYS)
      .map(([landmark, { leg }]) => [leg, landmark])
  );
}

export function buildStoryboard(story: ChaseStory, themeId: string): Beat[] {
  const cutaways = pickCutaways(story, themeId);
  const pace = Math.min(1.7, Math.max(0.95, 25 / Math.max(1, story.legs.length)));
  const beats: Beat[] = [{ kind: 'title', duration: 4 }];
  story.legs.forEach((leg, i) => {
    const closeCall = i === story.closeCall && leg.gap !== null && leg.gap <= 2;
    beats.push({ kind: 'leg', leg: i, closeCall, duration: closeCall ? 4.2 : pace });
    const landmark = cutaways.get(i);
    if (landmark) beats.push({ kind: 'cutaway', leg: i, landmark, duration: 3.4 });
  });
  beats.push({ kind: 'finale', duration: 5.5 });
  return beats;
}

export interface Place {
  name: string;
  /** A street's name needs its number beside it, or nobody could find it on the board. */
  label: string;
  /** "at Baker Street", "on Pickpocket Lane". */
  where: string;
  /** The nearest landmark, unless this is one. */
  near: string | null;
}

/** The famous place nearest to a stop, or null when it is one itself. */
export function landmarkNear(nodeId: number): number | null {
  if (LANDMARK_NAMES[nodeId]) return null;
  let near: number | null = null;
  let nearest = Number.POSITIVE_INFINITY;
  for (const landmark of Object.keys(LANDMARK_NAMES).map(Number)) {
    const distance = milesBetween(nodeId, landmark);
    if (distance < nearest) {
      nearest = distance;
      near = landmark;
    }
  }
  return near;
}

export function placeOf(nodeId: number, theme: ThemeName): Place {
  const { places } = wording();
  const stop = { node: nodeId, theme };
  const near = landmarkNear(nodeId);
  return {
    name: nodeDisplayName(nodeId, theme),
    label: places.labelOf(stop),
    where: places.whereIs(stop),
    near: near === null ? null : LANDMARK_NAMES[near],
  };
}

export const stopLabel = (nodeId: number, theme: ThemeName) => placeOf(nodeId, theme).label;
