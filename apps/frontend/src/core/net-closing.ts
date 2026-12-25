import type { GameRules, Move } from '@yard/shared-utils';
import type { Reader } from '../i18n/facts';
import { wording } from '../i18n/wording';
import { characterPerson } from './cast';
import { getNode, isRevealRound } from './map-data';
import type { Theme } from './theme-registry';

export interface Ring {
  x: number;
  y: number;
  radius: number;
}

export interface NetClosing {
  id: number;
  /** The first closing of an unbroken run, which shares one caption. */
  runId: number;
  from: number;
  to: number;
  ring: { from: Ring; to: Ring };
  /** Lamps going out, each with its place in the order: 0 first, the furthest out, up to 1. */
  dying: ReadonlyMap<number, number>;
  over: boolean;
}

/** What the player last saw of the search. `lit` is null while the lamps are off. */
export interface NetWatch {
  lit: ReadonlySet<number> | null;
  moves: readonly Move[];
  closing: NetClosing | null;
}

export interface NetLine {
  title: string;
  detail?: string;
  mood: 'closing' | 'tight' | 'cornered';
}

const RING_MARGIN = 34;
const FEW = 5;

const place = (node: number) => getNode(node) ?? { x: 0, y: 0 };

function ringAround(nodes: ReadonlySet<number>): Ring {
  const points = [...nodes].map(place);
  const x = points.reduce((sum, p) => sum + p.x, 0) / points.length;
  const y = points.reduce((sum, p) => sum + p.y, 0) / points.length;
  return { x, y, radius: Math.max(...points.map((p) => Math.hypot(p.x - x, p.y - y))) + RING_MARGIN };
}

function surfacedBetween(before: readonly Move[], after: readonly Move[], rules: GameRules): boolean {
  let round = 0;
  return after.some(({ role }, i) => role === 'culprit' && isRevealRound(++round, rules) && i >= before.length);
}

/**
 * Compares what the player last saw with what is lit now. Mr. X surfacing also leaves one
 * stop, but that is his doing and has its own scene, so it never counts as the net closing.
 */
export function watchNet(
  before: NetWatch,
  lit: ReadonlySet<number> | null,
  moves: readonly Move[],
  rules: GameRules
): NetWatch {
  const quiet = { lit, moves, closing: null };
  if (!lit?.size || !before.lit?.size || moves.length < before.moves.length) return quiet;
  if (lit.size > before.lit.size || surfacedBetween(before.moves, moves, rules)) return quiet;
  if (lit.size === before.lit.size) return { lit, moves, closing: before.closing };

  const run = before.closing?.over ? null : before.closing;
  const ring = { from: ringAround(before.lit), to: ringAround(lit) };
  const away = (node: number) => Math.hypot(place(node).x - ring.to.x, place(node).y - ring.to.y);
  const out = [...before.lit].filter((node) => !lit.has(node));
  const furthest = Math.max(1, ...out.map(away));
  const id = moves.length;
  return {
    lit,
    moves,
    closing: {
      id,
      runId: run?.runId ?? id,
      from: run?.from ?? before.lit.size,
      to: lit.size,
      ring,
      dying: new Map([...(run?.dying ?? []), ...out.map((node) => [node, 1 - away(node) / furthest] as const)]),
      over: false,
    },
  };
}

export function netLine(
  { from, to }: NetClosing,
  lit: ReadonlySet<number>,
  theme: Theme,
  reader: Reader = 'squad'
): NetLine {
  const { net } = wording().chase;
  if (to === 1) {
    const [only] = lit;
    const suspect = characterPerson(theme, 'culprit');
    return { ...net.cornered(suspect, { node: only, theme: theme.id }, reader), mood: 'cornered' };
  }
  if (to <= FEW) return { ...net.tight(from, to), mood: 'tight' };
  return { title: net.closing(from, to), mood: 'closing' };
}
