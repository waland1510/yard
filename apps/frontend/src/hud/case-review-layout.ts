import type { RoleType } from '@yard/shared-utils';
import { at, frameOf } from '../board/geometry';
import { type MapView, zoomOf } from '../board/use-map-view';
import type { CaseReview, CaseStep } from '../core/case-review';
import type { PointCopy } from '../core/case-review-copy';
import { ALL_NODE_IDS } from '../game/london-coords';
import type { TicketIconKind } from './icons';

export interface ReviewColumn {
  round: number;
  step: number;
  ticket: TicketIconKind | null;
  double: 'first' | 'second' | null;
  sighting: boolean;
  lamps: number;
  gap: number | null;
}

export interface ReviewRide {
  role: RoleType;
  from: number;
  to: number;
}

export interface ReviewMark {
  from: number;
  to: number;
  /** The detective the line is drawn for. */
  role: RoleType;
  /** That detective has since moved on, and is drawn faintly where the line starts. */
  ghost: boolean;
}

export interface StageSize {
  width: number;
  height: number;
}

export interface Offset {
  x: number;
  y: number;
}

export const WHOLE_BOARD = frameOf(ALL_NODE_IDS, 0);
export const LAMP_CAP = 20;
export const GAP_CAP = 5;

/** Board units per pixel that a close-up is drawn at, while the action fits in that. */
const CLOSE_UP_SCALE = 0.95;
/** A close-up has to draw the board at least this much larger than the whole of it would be, or it is not worth losing the rest. */
const WORTH_IT = 0.7;
const FRAME_PAD = 30;
const FRAME_LOOSE = 1.6;
/** A piece stands up and to the right of its stop, which leaves the stop's number in view. */
export const PIECE_AT: Offset = { x: 15, y: -17 };
export const PIECE_ASIDE: Offset = { x: -15, y: -17 };
const CORNERS: readonly Offset[] = [PIECE_ASIDE, { x: -15, y: 17 }, { x: 15, y: 17 }, PIECE_AT];
const UNTAKEN: ReadonlySet<PointCopy['kind']> = new Set(['missed-arrest', 'no-ticket']);
const MEASURED: ReadonlySet<PointCopy['kind']> = new Set(['closest-call', 'cornered', 'escaped', 'stranded']);

export function columnsOf({ steps, rounds }: CaseReview): ReviewColumn[] {
  const [lineUp] = steps;
  return [
    { round: 0, step: 0, ticket: null, double: null, sighting: false, lamps: lineUp.lit.size, gap: lineUp.gap },
    ...rounds.map(({ round, last, ticket, double, sighting, lit, gap }) => ({
      round,
      step: last,
      ticket,
      double,
      sighting,
      lamps: lit,
      gap,
    })),
  ];
}

export function columnOfRound(columns: readonly ReviewColumn[], round: number): number {
  const found = columns.findIndex((column) => column.round === round);
  return found === -1 ? columns.length - 1 : found;
}

export function columnAt(x: number, left: number, width: number, count: number): number {
  if (width <= 0 || count <= 0) return 0;
  return Math.max(0, Math.min(count - 1, Math.floor(((x - left) / width) * count)));
}

export function barHeight(value: number | null, cap: number): number {
  return value === null ? 0 : Math.min(value, cap) / cap;
}

export function trailTo({ steps, rounds }: CaseReview, column: number): number[] {
  return [steps[0].hideout, ...rounds.slice(0, column).map(({ first }) => steps[first].hideout)];
}

export function ridesIn({ steps, rounds }: CaseReview, column: number): ReviewRide[] {
  const round = rounds[column - 1];
  if (!round) return [];
  return steps
    .slice(round.first, round.last + 1)
    .flatMap(({ mover, from, to }) =>
      mover && from !== null && to !== null && from !== to ? [{ role: mover, from, to }] : []
    );
}

export function markFor(point: Pick<PointCopy, 'kind' | 'step'>, steps: readonly CaseStep[]): ReviewMark | null {
  const step = steps[point.step];
  if (!step) return null;
  const ghost = UNTAKEN.has(point.kind);
  const role = ghost ? step.mover : MEASURED.has(point.kind) ? step.hunter : null;
  const from = ghost ? step.from : role ? (step.detectives.get(role) ?? null) : null;
  return !role || from === null || from === step.hideout ? null : { from, to: step.hideout, role, ghost };
}

/** The corner of the stop a detective set out from where the ghost stands clearest of the pieces drawn that step. */
export function ghostCorner(from: number, { hideout, detectives }: Pick<CaseStep, 'hideout' | 'detectives'>): Offset {
  const pieces = [hideout, ...detectives.values()].map((stop) => ({
    x: at(stop).x + PIECE_AT.x,
    y: at(stop).y + PIECE_AT.y,
  }));
  const room = ({ x, y }: Offset) =>
    Math.min(...pieces.map((piece) => Math.hypot(at(from).x + x - piece.x, at(from).y + y - piece.y)));
  return CORNERS.reduce((best, corner) => (room(corner) > room(best) ? corner : best));
}

const wholeBoardScale = ({ width, height }: StageSize) =>
  Math.max(WHOLE_BOARD.width / width, WHOLE_BOARD.height / height);

/** Whether the whole board would be too small to read on a stage this size, so that the map follows the action. */
export function followsAction(stage: StageSize): boolean {
  return zoomOf(wholeBoardScale(stage)) === 'far';
}

function onTheBoard(frame: MapView): MapView {
  const kept = (centre: number, middle: number, room: number) =>
    room <= 0 ? middle : Math.max(middle - room, Math.min(middle + room, centre));
  return {
    ...frame,
    x: kept(frame.x, WHOLE_BOARD.x, (WHOLE_BOARD.width - frame.width) / 2),
    y: kept(frame.y, WHOLE_BOARD.y, (WHOLE_BOARD.height - frame.height) / 2),
  };
}

/** The stage's own shape around the action, so that what the frame holds is all the stage shows. */
function wanted(step: CaseStep, mark: ReviewMark | null, stage: StageSize): { frame: MapView; stops: number[] } {
  const nearest = step.hunter ? step.detectives.get(step.hunter) : undefined;
  const stops = [step.hideout, nearest, mark?.from, mark?.to, ...step.lit].filter(
    (stop): stop is number => typeof stop === 'number'
  );
  const tight = frameOf(stops, 0);
  const scale = Math.max(CLOSE_UP_SCALE, tight.width / stage.width, tight.height / stage.height);
  return scale > WORTH_IT * wholeBoardScale(stage)
    ? { frame: WHOLE_BOARD, stops: [] }
    : { frame: onTheBoard({ ...tight, width: scale * stage.width, height: scale * stage.height }), stops };
}

function holds(held: MapView, frame: MapView, stops: readonly number[], stage: StageSize): boolean {
  if (held === WHOLE_BOARD || frame === WHOLE_BOARD) return held === frame;
  if (held.width > frame.width * FRAME_LOOSE || held.height > frame.height * FRAME_LOOSE) return false;
  if (zoomOf(held.width / stage.width) === 'far' && zoomOf(frame.width / stage.width) !== 'far') return false;
  return stops.every(
    (stop) =>
      Math.abs(at(stop).x - held.x) <= held.width / 2 - FRAME_PAD &&
      Math.abs(at(stop).y - held.y) <= held.height / 2 - FRAME_PAD
  );
}

/** One frame per column: the action, on a stage where the whole board is too small to read, and otherwise the board. */
export function framesFor(
  { steps }: CaseReview,
  columns: readonly ReviewColumn[],
  marks: readonly (ReviewMark | null)[],
  stage: StageSize
): MapView[] {
  const following = followsAction(stage);
  let held = WHOLE_BOARD;
  return columns.map(({ step }, column) => {
    if (!following) return WHOLE_BOARD;
    const { frame, stops } = wanted(steps[step], marks[column] ?? null, stage);
    if (column === 0 || !holds(held, frame, stops, stage)) held = frame;
    return held;
  });
}
