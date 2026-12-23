import { GAME_GRAPH, type GameState, type RoleType, RULES } from '@yard/shared-utils';
import { at, frameOf } from '../board/geometry';
import { type MapView, zoomOf } from '../board/use-map-view';
import { buildCaseReview, type CaseReview, type CaseStep } from '../core/case-review';
import { type PointCopy, type ReviewCopy, writeReviewCopy } from '../core/case-review-copy';
import { CASE_REVIEW_DEMO, finishedState, type RecordedGame } from '../core/case-review-demo';
import { SEATS } from '../core/challenge';
import { getTheme } from '../core/theme-registry';
import { ALL_NODE_IDS } from '../game/london-coords';
import { FULL_ARREST, FULL_STRANDED, QUICK_ARREST, QUICK_CORNERED, QUICK_ESCAPE } from '../test/recorded-games';
import * as REVIEWED from '../test/reviewed-games';
import {
  barHeight,
  columnAt,
  columnOfRound,
  columnsOf,
  followsAction,
  framesFor,
  GAP_CAP,
  ghostCorner,
  LAMP_CAP,
  markFor,
  type Offset,
  PIECE_ASIDE,
  PIECE_AT,
  type ReviewColumn,
  type ReviewMark,
  type ReviewRide,
  ridesIn,
  type StageSize,
  trailTo,
  WHOLE_BOARD,
} from './case-review-layout';

const GAMES: readonly (readonly [string, RecordedGame])[] = [
  ['theDemo', CASE_REVIEW_DEMO],
  ['aQuickArrest', QUICK_ARREST],
  ['aQuickEscape', QUICK_ESCAPE],
  ['aQuickCorner', QUICK_CORNERED],
  ['aStrandedSquad', FULL_STRANDED],
  ['aLateArrest', FULL_ARREST],
];
const EVERY_GAME: readonly (readonly [string, RecordedGame])[] = [...GAMES, ...Object.entries(REVIEWED)];

const LAPTOP: StageSize = { width: 870, height: 504 };
const PHONE: StageSize = { width: 390, height: 300 };
const LAPTOPS: readonly (readonly [string, StageSize])[] = [
  ['956x354', { width: 956, height: 354 }],
  ['870x504', LAPTOP],
  ['1030x493', { width: 1030, height: 493 }],
];
const FOLLOWING: readonly (readonly [string, StageSize])[] = [
  ...LAPTOPS,
  ['768x389', { width: 768, height: 389 }],
  ['534x211', { width: 534, height: 211 }],
  ['390x300', PHONE],
  ['300x500', { width: 300, height: 500 }],
];
const ROOMY: readonly (readonly [string, StageSize])[] = [
  ['1510x654', { width: 1510, height: 654 }],
  ['820x544', { width: 820, height: 544 }],
];
const CLOSEST = 0.95;
const PIECE_WIDTH = 32;
const ROUNDING = 1e-6;

interface CaseFile {
  state: GameState;
  review: CaseReview;
  copy: ReviewCopy;
  columns: ReviewColumn[];
  marks: (ReviewMark | null)[];
}

const FILES = new Map<RecordedGame, CaseFile>();

function fileOf(game: RecordedGame): CaseFile {
  const kept = FILES.get(game);
  if (kept) return kept;
  const state = finishedState(game, 'layout');
  const review = buildCaseReview(state.moves, state.players, RULES[game.length]);
  if (!review) throw new Error('this recorded game has a review');
  const copy = writeReviewCopy(review, { channel: state.channel, players: state.players, theme: getTheme('classic') });
  const columns = columnsOf(review);
  const marks = columns.map(({ round }) => {
    const here = copy.points.filter(({ step }) => review.steps[step].round === round);
    return here.map((point) => markFor(point, review.steps)).find((mark) => mark !== null) ?? null;
  });
  const file = { state, review, copy, columns, marks };
  FILES.set(game, file);
  return file;
}

function pointOf(game: RecordedGame, kind: PointCopy['kind']): PointCopy {
  const found = fileOf(game).copy.points.find((point) => point.kind === kind);
  if (!found) throw new Error(`this game has no ${kind}`);
  return found;
}

const hisMoves = (game: RecordedGame) => fileOf(game).state.moves.filter(({ role }) => role === 'culprit');

function ridesByRound(game: RecordedGame): ReviewRide[][] {
  const stands = new Map(SEATS.map((role, seat) => [role, game.starts[seat]]));
  const rounds: ReviewRide[][] = [];
  for (const { role = 'culprit', position } of fileOf(game).state.moves) {
    if (role === 'culprit') rounds.push([]);
    rounds.at(-1)?.push({ role, from: stands.get(role) ?? 0, to: position });
    stands.set(role, position);
  }
  return rounds;
}

const oneRideApart = ({ from, to }: ReviewMark) => {
  const stop = GAME_GRAPH.get(from);
  return [...(stop?.taxi ?? []), ...(stop?.bus ?? []), ...(stop?.underground ?? [])].includes(to);
};

const showsWithin = (frame: MapView, stop: number, pad: number) =>
  Math.abs(at(stop).x - frame.x) <= frame.width / 2 - pad && Math.abs(at(stop).y - frame.y) <= frame.height / 2 - pad;
const shows = (frame: MapView, stop: number) => showsWithin(frame, stop, 0);

const wholeBoardScale = ({ width, height }: StageSize) =>
  Math.max(WHOLE_BOARD.width / width, WHOLE_BOARD.height / height);

function actionOf({ hideout, hunter, detectives, lit }: CaseStep, mark: ReviewMark | null): number[] {
  const nearest = hunter ? detectives.get(hunter) : undefined;
  return [hideout, ...(nearest === undefined ? [] : [nearest]), ...(mark ? [mark.from, mark.to] : []), ...lit];
}

interface Shot {
  game: string;
  round: number;
  frame: MapView;
  action: number[];
}

function shotsOn(stage: StageSize, games = EVERY_GAME): Shot[] {
  return games.flatMap(([game, recorded]) => {
    const { review, columns, marks } = fileOf(recorded);
    const frames = framesFor(review, columns, marks, stage);
    return columns.map(({ round, step }, column) => ({
      game,
      round,
      frame: frames[column],
      action: actionOf(review.steps[step], marks[column]),
    }));
  });
}

function roomAround(from: number, corner: Offset, { hideout, detectives }: CaseStep): number {
  return Math.min(
    ...[hideout, ...detectives.values()].map((stop) =>
      Math.hypot(at(from).x + corner.x - (at(stop).x + PIECE_AT.x), at(from).y + corner.y - (at(stop).y + PIECE_AT.y))
    )
  );
}

function scene(hideout: number, lit: readonly number[], nearest: number | null = null): CaseStep {
  return {
    round: 0,
    mover: null,
    from: null,
    to: null,
    transport: null,
    ticket: null,
    double: null,
    sighting: false,
    arrest: false,
    hideout,
    detectives: new Map<RoleType, number>(nearest === null ? [] : [['detective1', nearest]]),
    away: new Map(),
    gap: null,
    hunter: nearest === null ? null : 'detective1',
    lit: new Set(lit),
    searched: false,
    blockedBy: [],
    missed: null,
  };
}

function closeUps(
  steps: readonly CaseStep[],
  { stage = PHONE, marks = [] }: { stage?: StageSize; marks?: readonly (ReviewMark | null)[] } = {}
): MapView[] {
  const columns: ReviewColumn[] = steps.map((step, index) => ({
    round: index,
    step: index,
    ticket: null,
    double: null,
    sighting: false,
    lamps: step.lit.size,
    gap: step.gap,
  }));
  return framesFor({ ...fileOf(CASE_REVIEW_DEMO).review, steps }, columns, marks, stage);
}

describe('columnsOf', () => {
  it.each(GAMES)('columnsOf_%s_putsTheLineUpFirstThenOneColumnForEveryMoveOfMrX', (_name, game) => {
    const { columns } = fileOf(game);
    expect(columns.map(({ round }) => round)).toEqual(Array.from({ length: hisMoves(game).length + 1 }, (_, i) => i));
  });

  it.each(GAMES)('columnsOf_%s_startsOnALineUpWithNoTicketAndEveryFreeStartingStopLit', (_name, game) => {
    const { columns, review } = fileOf(game);
    expect(columns[0]).toEqual({
      round: 0,
      step: 0,
      ticket: null,
      double: null,
      sighting: false,
      lamps: 13,
      gap: review.steps[0].gap,
    });
  });

  it('columnsOf_theDemoLineUp_measuresTheNearestDetectiveBeforeAnybodyMoved', () => {
    expect(fileOf(CASE_REVIEW_DEMO).columns[0].gap).toBe(3);
    expect(fileOf(QUICK_ESCAPE).columns[0].gap).toBe(5);
  });

  it.each(GAMES)('columnsOf_%s_takesTheLampsAndTheGapFromTheLastStepOfEachRound', (_name, game) => {
    const { columns, review } = fileOf(game);
    const played = columns.slice(1);
    expect(played.map(({ step }) => step)).toEqual(review.rounds.map(({ last }) => last));
    expect(played.map(({ lamps }) => lamps)).toEqual(played.map(({ step }) => review.steps[step].lit.size));
    expect(played.map(({ gap }) => gap)).toEqual(played.map(({ step }) => review.steps[step].gap));
    expect(played.at(-1)?.step).toBe(review.steps.length - 1);
  });

  it.each(GAMES)('columnsOf_%s_showsTheTicketTheSquadSawAndBothHalvesOfADouble', (_name, game) => {
    const moves = hisMoves(game);
    const played = fileOf(game).columns.slice(1);
    expect(played.map(({ ticket }) => ticket)).toEqual(
      moves.map(({ type, secret }) => (secret || type === 'river' ? 'secret' : type))
    );
    expect(played.map(({ double }) => double)).toEqual(
      moves.map(({ double }, i) => (double ? 'first' : moves[i - 1]?.double ? 'second' : null))
    );
  });

  it.each(GAMES)('columnsOf_%s_marksTheSightingsOfItsOwnLength', (_name, game) => {
    const { columns } = fileOf(game);
    expect(columns.filter(({ sighting }) => sighting).map(({ round }) => round)).toEqual(
      RULES[game.length].reveals.filter((round) => round < columns.length)
    );
  });

  it('columnsOf_theDemo_readsAsItWasPlayed', () => {
    const { columns } = fileOf(CASE_REVIEW_DEMO);
    expect(columns).toHaveLength(25);
    expect(columns[2]).toMatchObject({ ticket: 'taxi', lamps: 114, gap: 3 });
    expect(columns[7]).toMatchObject({ ticket: 'bus', double: 'first', sighting: false, lamps: 15 });
    expect(columns[8]).toMatchObject({ ticket: 'taxi', double: 'second', sighting: true, lamps: 1 });
    expect(columns[9]).toMatchObject({ ticket: 'secret', double: null, lamps: 2, gap: 1 });
  });

  it('columnsOf_aRideOnTheRiver_isShownAsTheSecretTicketItCost', () => {
    expect(hisMoves(FULL_ARREST)[6].type).toBe('river');
    expect(fileOf(FULL_ARREST).columns[7].ticket).toBe('secret');
  });

  it.each([
    ['aQuickArrest', QUICK_ARREST],
    ['aLateArrest', FULL_ARREST],
  ] as const)('columnsOf_%s_endsWithNoGapLeft', (_name, game) => {
    expect(fileOf(game).columns.at(-1)?.gap).toBe(0);
  });
});

describe('columnOfRound', () => {
  it('columnOfRound_forARoundThatWasPlayed_isItsOwnColumn', () => {
    const { columns } = fileOf(FULL_ARREST);
    expect(columnOfRound(columns, 0)).toBe(0);
    expect(columnOfRound(columns, 14)).toBe(14);
    expect(columnOfRound(columns, 22)).toBe(22);
  });

  it('columnOfRound_forARoundThatWasNeverPlayed_isTheLastColumn', () => {
    const { columns } = fileOf(FULL_ARREST);
    expect(columnOfRound(columns, 23)).toBe(22);
    expect(columnOfRound(columns, 24)).toBe(22);
    expect(columnOfRound(columns, -1)).toBe(22);
  });

  it.each(GAMES)('columnOfRound_%s_findsAColumnForEveryTurningPoint', (_name, game) => {
    const { columns, copy, review } = fileOf(game);
    const spots = copy.points.map(({ step }) => columnOfRound(columns, review.steps[step].round));
    expect(spots.map((spot) => columns[spot].round)).toEqual(copy.points.map(({ step }) => review.steps[step].round));
    expect(spots.at(-1)).toBe(columns.length - 1);
  });
});

describe('columnAt', () => {
  it('columnAt_alongTheTrack_isTheColumnUnderThePointer', () => {
    expect(columnAt(0, 0, 250, 25)).toBe(0);
    expect(columnAt(9.9, 0, 250, 25)).toBe(0);
    expect(columnAt(10, 0, 250, 25)).toBe(1);
    expect(columnAt(95, 0, 250, 25)).toBe(9);
    expect(columnAt(249, 0, 250, 25)).toBe(24);
  });

  it('columnAt_onATrackThatDoesNotStartAtTheEdgeOfTheScreen_measuresFromItsLeft', () => {
    expect(columnAt(100, 100, 250, 25)).toBe(0);
    expect(columnAt(145, 100, 250, 25)).toBe(4);
    expect(columnAt(349, 100, 250, 25)).toBe(24);
  });

  it('columnAt_pastEitherEndOfTheTrack_staysOnIt', () => {
    expect(columnAt(-40, 0, 250, 25)).toBe(0);
    expect(columnAt(60, 100, 250, 25)).toBe(0);
    expect(columnAt(250, 0, 250, 25)).toBe(24);
    expect(columnAt(900, 0, 250, 25)).toBe(24);
  });

  it('columnAt_onATrackWithNoWidthOrNoColumns_isTheFirstColumn', () => {
    expect(columnAt(10, 0, 0, 25)).toBe(0);
    expect(columnAt(10, 0, -5, 25)).toBe(0);
    expect(columnAt(10, 0, 250, 0)).toBe(0);
  });

  it('columnAt_withASingleColumn_isAlwaysThatOne', () => {
    expect(columnAt(0, 0, 250, 1)).toBe(0);
    expect(columnAt(249, 0, 250, 1)).toBe(0);
  });
});

describe('barHeight', () => {
  it('barHeight_underTheCap_isTheShareOfTheBand', () => {
    expect(barHeight(0, LAMP_CAP)).toBe(0);
    expect(barHeight(LAMP_CAP / 2, LAMP_CAP)).toBe(0.5);
    expect(barHeight(2, 5)).toBeCloseTo(0.4);
    expect(barHeight(1, GAP_CAP)).toBeGreaterThan(0);
  });

  it('barHeight_atOrOverTheCap_fillsTheBandAndNoMore', () => {
    expect(barHeight(LAMP_CAP, LAMP_CAP)).toBe(1);
    expect(barHeight(LAMP_CAP * 6, LAMP_CAP)).toBe(1);
    expect(barHeight(GAP_CAP + 1, GAP_CAP)).toBe(1);
  });

  it('barHeight_withNothingToMeasure_isEmpty', () => {
    expect(barHeight(null, GAP_CAP)).toBe(0);
  });

  it.each(GAMES)('barHeight_%s_keepsEveryBarOfTheChartInsideItsBand', (_name, game) => {
    const heights = fileOf(game).columns.flatMap(({ lamps, gap }) => [
      barHeight(lamps, LAMP_CAP),
      barHeight(gap, GAP_CAP),
    ]);
    expect(heights.filter((height) => !(height >= 0 && height <= 1))).toEqual([]);
  });
});

describe('trailTo', () => {
  it('trailTo_theLineUp_isOnlyWhereMrXSetOut', () => {
    expect(trailTo(fileOf(CASE_REVIEW_DEMO).review, 0)).toEqual([117]);
  });

  it('trailTo_aRound_runsFromWhereMrXSetOutToWhereHeStoodThen', () => {
    const { review } = fileOf(CASE_REVIEW_DEMO);
    expect(trailTo(review, 3)).toEqual([117, 88, 117, 118]);
    expect(trailTo(review, 8)).toEqual([117, 88, 117, 118, 116, 127, 133, 140, 139]);
  });

  it.each(GAMES)('trailTo_%s_followsEveryMoveOfMrXInTheLog', (_name, game) => {
    const { review, columns } = fileOf(game);
    const path = [game.starts[0], ...hisMoves(game).map(({ position }) => position)];
    expect(columns.map((_, column) => trailTo(review, column))).toEqual(
      columns.map((_, column) => path.slice(0, column + 1))
    );
  });

  it.each(GAMES)('trailTo_%s_endsOnTheStopTheMapShowsHimOn', (_name, game) => {
    const { review, columns } = fileOf(game);
    expect(columns.map((_, column) => trailTo(review, column).at(-1))).toEqual(
      columns.map(({ step }) => review.steps[step].hideout)
    );
  });
});

describe('ridesIn', () => {
  it('ridesIn_theLineUp_hasNone', () => {
    expect(ridesIn(fileOf(CASE_REVIEW_DEMO).review, 0)).toEqual([]);
  });

  it('ridesIn_aRound_listsEverybodyWhoMovedInTheOrderTheyMoved', () => {
    expect(ridesIn(fileOf(CASE_REVIEW_DEMO).review, 9)).toEqual([
      { role: 'culprit', from: 139, to: 153 },
      { role: 'detective1', from: 133, to: 127 },
      { role: 'detective2', from: 140, to: 154 },
      { role: 'detective3', from: 159, to: 140 },
      { role: 'detective4', from: 161, to: 159 },
      { role: 'detective5', from: 157, to: 185 },
    ]);
  });

  it('ridesIn_theFirstHalfOfADouble_isMrXAlone', () => {
    const { review } = fileOf(CASE_REVIEW_DEMO);
    expect(ridesIn(review, 7)).toEqual([{ role: 'culprit', from: 133, to: 140 }]);
    expect(ridesIn(review, 8).map(({ role }) => role)).toEqual(SEATS);
  });

  it('ridesIn_aRoundSomeDetectivesSatOut_listsOnlyThoseWhoMoved', () => {
    const { review, columns } = fileOf(FULL_STRANDED);
    expect(ridesIn(review, columns.length - 1)).toEqual([
      { role: 'culprit', from: 80, to: 63 },
      { role: 'detective4', from: 100, to: 80 },
    ]);
  });

  it('ridesIn_theRoundOfAnArrest_endsWithTheRideThatMadeIt', () => {
    const { review, columns } = fileOf(QUICK_ARREST);
    expect(ridesIn(review, columns.length - 1).at(-1)).toEqual({ role: 'detective3', from: 142, to: 157 });
  });

  it('ridesIn_anArrestThatNeverReachedTheLog_stillEndsWithTheRideThatMadeIt', () => {
    const { state } = fileOf(QUICK_ARREST);
    const review = buildCaseReview(state.moves.slice(0, -1), state.players, RULES.quick);
    if (!review) throw new Error('an arrest without its last log entry still has a review');
    const columns = columnsOf(review);
    expect(columns).toHaveLength(10);
    expect(columns.at(-1)).toMatchObject({ round: 9, gap: 0 });
    expect(ridesIn(review, 9).at(-1)).toEqual({ role: 'detective3', from: 142, to: 157 });
    expect(trailTo(review, 9).at(-1)).toBe(157);
  });

  it.each(GAMES)('ridesIn_%s_matchesTheLogRoundForRound', (_name, game) => {
    const { review, columns } = fileOf(game);
    expect(columns.slice(1).map((_, played) => ridesIn(review, played + 1))).toEqual(ridesByRound(game));
  });

  it('ridesIn_pastTheLastRound_hasNone', () => {
    const { review, columns } = fileOf(QUICK_ESCAPE);
    expect(ridesIn(review, columns.length)).toEqual([]);
    expect(ridesIn(review, -1)).toEqual([]);
  });

  it('ridesIn_aStepThatWentNowhere_isNotARide', () => {
    const { review } = fileOf(QUICK_ESCAPE);
    const [lineUp, fled, ...rest] = review.steps;
    const stayed: CaseStep = { ...rest[0], from: rest[0].to };
    const unplaced: CaseStep = { ...rest[1], from: null };
    const steps = [lineUp, fled, stayed, unplaced, ...rest.slice(2)];
    expect(ridesIn({ ...review, steps }, 1).map(({ role }) => role)).toEqual([
      'culprit',
      'detective3',
      'detective4',
      'detective5',
    ]);
  });
});

describe('markFor', () => {
  it('markFor_anArrestThatWasNotMade_isTheRideTheDetectiveDidNotTake', () => {
    const { review } = fileOf(CASE_REVIEW_DEMO);
    const missed = pointOf(CASE_REVIEW_DEMO, 'missed-arrest');
    expect(markFor(missed, review.steps)).toEqual({
      from: 122,
      to: 146,
      role: 'detective1',
      ghost: true,
    });
    expect(review.steps[missed.step]).toMatchObject({ mover: 'detective1', from: 122, to: 121, hideout: 146 });
    expect(GAME_GRAPH.get(122)?.taxi).toContain(146);
  });

  it('markFor_aDetectiveWithoutTheTicket_isTheRideThatWasOutOfReach', () => {
    const { review } = fileOf(CASE_REVIEW_DEMO);
    expect(markFor(pointOf(CASE_REVIEW_DEMO, 'no-ticket'), review.steps)).toEqual({
      from: 140,
      to: 153,
      role: 'detective2',
      ghost: true,
    });
    expect(GAME_GRAPH.get(140)?.underground).toContain(153);
  });

  it.each(GAMES)('markFor_%s_drawsEveryUntakenRideOverOneRideOfTheBoard', (_name, game) => {
    const { copy, review } = fileOf(game);
    const untaken = copy.points.filter(({ kind }) => kind === 'missed-arrest' || kind === 'no-ticket');
    const marks = untaken.map((point) => markFor(point, review.steps));
    expect(marks.map((mark) => mark !== null && oneRideApart(mark))).toEqual(untaken.map(() => true));
    expect(marks.map((mark) => mark?.to)).toEqual(untaken.map(({ step }) => review.steps[step].hideout));
    expect(marks.map((mark) => mark?.from)).toEqual(untaken.map(({ step }) => review.steps[step].from));
  });

  it.each([
    ['theDemoMissedArrest', CASE_REVIEW_DEMO, 'missed-arrest'],
    ['theDemoWithoutATicket', CASE_REVIEW_DEMO, 'no-ticket'],
    ['aLateArrestMissedBefore', FULL_ARREST, 'missed-arrest'],
    ['aStrandedSquadMissedArrest', FULL_STRANDED, 'missed-arrest'],
    ['aQuickEscapeMissedArrest', QUICK_ESCAPE, 'missed-arrest'],
    ['aQuickEscapeWithoutATicket', QUICK_ESCAPE, 'no-ticket'],
  ] as const)('markFor_%s_isTheGhostOfTheMoverWhereTheyStoodBeforeMoving', (_name, game, kind) => {
    const { review } = fileOf(game);
    const point = pointOf(game, kind);
    const { mover, detectives } = review.steps[point.step];
    if (!mover) throw new Error('somebody moved in this step');
    const mark = markFor(point, review.steps);
    expect(mark).toMatchObject({ role: mover, ghost: true });
    expect(mark?.from).toBe(review.steps[point.step - 1].detectives.get(mover));
    expect(mark?.from).not.toBe(detectives.get(mover));
  });

  it('markFor_aStepWithBothAMoverAndAHunter_takesTheOneTheMomentIsAbout', () => {
    const step: CaseStep = {
      ...scene(146, [146], 163),
      mover: 'detective2',
      from: 122,
      to: 121,
      detectives: new Map<RoleType, number>([
        ['detective1', 163],
        ['detective2', 121],
      ]),
    };
    expect(markFor({ kind: 'missed-arrest', step: 0 }, [step])).toEqual({
      from: 122,
      to: 146,
      role: 'detective2',
      ghost: true,
    });
    expect(markFor({ kind: 'closest-call', step: 0 }, [step])).toEqual({
      from: 163,
      to: 146,
      role: 'detective1',
      ghost: false,
    });
  });

  it('markFor_theClosestCall_measuresFromTheNearestDetectiveToMrX', () => {
    expect(markFor(pointOf(FULL_ARREST, 'closest-call'), fileOf(FULL_ARREST).review.steps)).toEqual({
      from: 163,
      to: 146,
      role: 'detective2',
      ghost: false,
    });
    expect(markFor(pointOf(QUICK_ESCAPE, 'closest-call'), fileOf(QUICK_ESCAPE).review.steps)).toEqual({
      from: 124,
      to: 109,
      role: 'detective1',
      ghost: false,
    });
  });

  it('markFor_anEscape_measuresWhatWasLeftBetweenMrXAndTheNearestDetective', () => {
    expect(markFor(pointOf(CASE_REVIEW_DEMO, 'escaped'), fileOf(CASE_REVIEW_DEMO).review.steps)).toEqual({
      from: 177,
      to: 164,
      role: 'detective2',
      ghost: false,
    });
    expect(markFor(pointOf(QUICK_ESCAPE, 'escaped'), fileOf(QUICK_ESCAPE).review.steps)).toEqual({
      from: 111,
      to: 80,
      role: 'detective2',
      ghost: false,
    });
  });

  it('markFor_aStrandedSquad_measuresFromItsNearestDetective', () => {
    expect(markFor(pointOf(FULL_STRANDED, 'stranded'), fileOf(FULL_STRANDED).review.steps)).toEqual({
      from: 80,
      to: 63,
      role: 'detective4',
      ghost: false,
    });
  });

  it('markFor_aCorneredMrX_measuresFromTheNearestDetectiveInHisWay', () => {
    expect(markFor(pointOf(QUICK_CORNERED, 'cornered'), fileOf(QUICK_CORNERED).review.steps)).toEqual({
      from: 184,
      to: 168,
      role: 'detective2',
      ghost: false,
    });
  });

  it.each(GAMES)('markFor_%s_startsEveryMeasuredGapOnTheNearestDetective', (_name, game) => {
    const { copy, review } = fileOf(game);
    const measured = copy.points.filter(({ kind }) =>
      ['closest-call', 'cornered', 'escaped', 'stranded'].includes(kind)
    );
    const standing = measured.map(({ step }) => {
      const { hunter, detectives, hideout } = review.steps[step];
      return { from: hunter ? detectives.get(hunter) : undefined, to: hideout, role: hunter, ghost: false };
    });
    expect(measured.map((point) => markFor(point, review.steps))).toEqual(standing);
  });

  it('markFor_anArrest_isNothing', () => {
    expect(markFor(pointOf(FULL_ARREST, 'caught'), fileOf(FULL_ARREST).review.steps)).toBeNull();
    expect(markFor(pointOf(QUICK_ARREST, 'caught'), fileOf(QUICK_ARREST).review.steps)).toBeNull();
  });

  it('markFor_aMomentToldByItsLamps_isNothing', () => {
    const { review } = fileOf(FULL_ARREST);
    expect(markFor(pointOf(FULL_ARREST, 'blown-open'), review.steps)).toBeNull();
    expect(markFor(pointOf(FULL_ARREST, 'tightest-net'), review.steps)).toBeNull();
  });

  it.each([
    ['theTightestNet', 'tightest-net'],
    ['aSearchBlownOpen', 'blown-open'],
    ['theWidestSearch', 'widest-search'],
    ['anArrest', 'caught'],
  ] as const)('markFor_%sOnAStepWhereAGapCouldBeMeasured_isStillNothing', (_name, kind) => {
    const { review } = fileOf(FULL_ARREST);
    const { step } = pointOf(FULL_ARREST, 'closest-call');
    expect(markFor({ kind: 'closest-call', step }, review.steps)).not.toBeNull();
    expect(markFor({ kind, step }, review.steps)).toBeNull();
  });

  it('markFor_aGapOfNoLength_isNothing', () => {
    const { review } = fileOf(FULL_ARREST);
    const arrest = review.steps.length - 1;
    expect(review.steps[arrest]).toMatchObject({ arrest: true, gap: 0 });
    expect(markFor({ kind: 'closest-call', step: arrest }, review.steps)).toBeNull();
    expect(markFor({ kind: 'escaped', step: arrest }, review.steps)).toBeNull();
  });

  it('markFor_anUntakenRideThatLeadsNowhere_isNothing', () => {
    const moved: CaseStep = { ...scene(146, [146], 163), mover: 'detective1' };
    expect(markFor({ kind: 'missed-arrest', step: 0 }, [{ ...moved, from: 146 }])).toBeNull();
    expect(markFor({ kind: 'no-ticket', step: 0 }, [moved])).toBeNull();
    expect(markFor({ kind: 'no-ticket', step: 0 }, [{ ...moved, mover: null, from: 122 }])).toBeNull();
  });

  it('markFor_whenNoDetectiveIsNear_isNothing', () => {
    expect(markFor({ kind: 'escaped', step: 0 }, [scene(146, [146])])).toBeNull();
    expect(markFor({ kind: 'escaped', step: 0 }, [scene(146, [146], 163)])).toEqual({
      from: 163,
      to: 146,
      role: 'detective1',
      ghost: false,
    });
  });

  it('markFor_aStepThatIsNotInTheReview_isNothing', () => {
    const { review } = fileOf(QUICK_ESCAPE);
    expect(markFor({ kind: 'escaped', step: review.steps.length }, review.steps)).toBeNull();
    expect(markFor({ kind: 'missed-arrest', step: -1 }, review.steps)).toBeNull();
  });
});

describe('ghostCorner', () => {
  it('ghostCorner_theDemoArrestThatWasNotMade_standsClearOfThePiecesAroundIt', () => {
    const { review, columns, marks } = fileOf(CASE_REVIEW_DEMO);
    const step = review.steps[columns[20].step];
    expect(marks[20]).toMatchObject({ from: 122, role: 'detective1', ghost: true });
    expect([step.detectives.get('detective1'), step.detectives.get('detective2')]).toEqual([121, 122]);
    const corner = ghostCorner(122, step);
    expect(corner).not.toEqual(PIECE_ASIDE);
    expect(corner).toEqual({ x: -15, y: 17 });
    expect(roomAround(122, corner, step)).toBeGreaterThanOrEqual(PIECE_WIDTH);
    expect(roomAround(122, PIECE_ASIDE, step)).toBeLessThan(PIECE_WIDTH);
  });

  it('ghostCorner_everyGhostOfTheRecordedGames_isAPieceWidthFromEveryPiece', () => {
    const ghosts = GAMES.flatMap(([name, game]) => {
      const { review, columns, marks } = fileOf(game);
      return marks.flatMap((mark, column) => {
        if (!mark?.ghost) return [];
        const step = review.steps[columns[column].step];
        return [{ name, column, room: roomAround(mark.from, ghostCorner(mark.from, step), step) }];
      });
    });
    expect(ghosts).toHaveLength(6);
    expect(ghosts.filter(({ room }) => room < PIECE_WIDTH)).toEqual([]);
  });

  it.each([
    ['belowTheStop', 163, PIECE_ASIDE],
    ['toTheRight', 147, { x: -15, y: 17 }],
    ['toTheLeft', 145, { x: 15, y: 17 }],
    ['belowAndToTheLeft', 177, PIECE_AT],
  ] as const)('ghostCorner_withTheOnlyPiece%s_takesTheCornerFarthestFromIt', (_name, hideout, corner) => {
    expect(ghostCorner(146, scene(hideout, []))).toEqual(corner);
  });

  it('ghostCorner_withADetectiveInTheClearCorner_makesWayForThemAsWellAsForMrX', () => {
    expect(ghostCorner(146, scene(163, []))).toEqual(PIECE_ASIDE);
    expect(ghostCorner(146, scene(163, [], 145))).toEqual(PIECE_AT);
  });
});

describe('followsAction', () => {
  it.each(FOLLOWING)('followsAction_onAStageOf%s_isTrue', (_name, stage) => {
    expect(followsAction(stage)).toBe(true);
  });

  it.each(ROOMY)('followsAction_onAStageOf%s_isFalse', (_name, stage) => {
    expect(followsAction(stage)).toBe(false);
  });

  it('followsAction_whereEitherSideDrawsTheBoardFar_isTrue', () => {
    expect(followsAction({ width: 723, height: 2000 })).toBe(true);
    expect(followsAction({ width: 724, height: 2000 })).toBe(false);
    expect(followsAction({ width: 2000, height: 517 })).toBe(true);
    expect(followsAction({ width: 2000, height: 518 })).toBe(false);
  });
});

describe('framesFor', () => {
  it('wholeBoard_everyStop_isInTheFrame', () => {
    expect(WHOLE_BOARD).toEqual({ x: 600, y: 425, width: 1230, height: 880 });
    expect(ALL_NODE_IDS.filter((stop) => !shows(WHOLE_BOARD, stop))).toEqual([]);
  });

  it.each(ROOMY)('framesFor_onARoomyStageOf%s_keepsTheWholeBoardInEveryRound', (_name, stage) => {
    const shots = shotsOn(stage);
    expect(shots).toHaveLength(EVERY_GAME.reduce((sum, [, game]) => sum + fileOf(game).columns.length, 0));
    expect(shots.filter(({ frame }) => frame !== WHOLE_BOARD)).toEqual([]);
  });

  it.each(LAPTOPS)('framesFor_theDemoOnALaptopStageOf%s_closesInWhereverTheSearchIsNarrow', (_name, stage) => {
    const { review, columns, marks } = fileOf(CASE_REVIEW_DEMO);
    const frames = framesFor(review, columns, marks, stage);
    const whole = frames.flatMap((frame, column) => (frame === WHOLE_BOARD ? [column] : []));
    expect(whole).toEqual([0, 1, 2, 7, 11, 12]);
  });

  it.each(FOLLOWING)('framesFor_onAStageOf%s_givesEveryCloseUpTheShapeOfTheStage', (_name, stage) => {
    const closeUp = shotsOn(stage).filter(({ frame }) => frame !== WHOLE_BOARD);
    expect(closeUp.length).toBeGreaterThan(0);
    const misshapen = closeUp.filter(
      ({ frame }) => Math.abs(frame.width / frame.height - stage.width / stage.height) > ROUNDING
    );
    expect(misshapen).toEqual([]);
  });

  it.each([...FOLLOWING, ...ROOMY])('framesFor_onAStageOf%s_neverMagnifiesPastTheCloseUpScale', (_name, stage) => {
    const magnified = shotsOn(stage).filter(
      ({ frame }) => Math.max(frame.width / stage.width, frame.height / stage.height) < CLOSEST - ROUNDING
    );
    expect(magnified).toEqual([]);
  });

  it.each(FOLLOWING)('framesFor_onAStageOf%s_neverShowsPastTheEdgeOfTheBoard', (_name, stage) => {
    const past = (centre: number, size: number, middle: number, board: number) =>
      size < board ? Math.abs(centre - middle) > (board - size) / 2 + ROUNDING : Math.abs(centre - middle) > ROUNDING;
    const outside = shotsOn(stage).filter(
      ({ frame }) =>
        past(frame.x, frame.width, WHOLE_BOARD.x, WHOLE_BOARD.width) ||
        past(frame.y, frame.height, WHOLE_BOARD.y, WHOLE_BOARD.height)
    );
    expect(outside).toEqual([]);
  });

  it.each(FOLLOWING)('framesFor_onAStageOf%s_keepsAllTheActionWellInsideTheFrame', (_name, stage) => {
    const cropped = shotsOn(stage).flatMap(({ game, round, frame, action }) =>
      action.flatMap((stop) => (showsWithin(frame, stop, 30) ? [] : [{ game, round, stop }]))
    );
    expect(cropped).toEqual([]);
  });

  it.each(FOLLOWING)('framesFor_onAStageOf%s_showsTheWholeBoardExactlyWhenACloseUpIsNotWorthIt', (_name, stage) => {
    const wrong = shotsOn(stage).filter(({ frame, action }) => {
      const tight = frameOf(action, 0);
      const scale = Math.max(CLOSEST, tight.width / stage.width, tight.height / stage.height);
      return (frame === WHOLE_BOARD) !== scale > 0.7 * wholeBoardScale(stage);
    });
    expect(wrong).toEqual([]);
  });

  it('framesFor_theDemoOnALaptop_followsTheChaseAndStaysPutWhileItCan', () => {
    const { review, columns, marks } = fileOf(CASE_REVIEW_DEMO);
    const frames = framesFor(review, columns, marks, LAPTOP);
    const moved = frames.flatMap((frame, column) => (column === 0 || frame !== frames[column - 1] ? [column] : []));
    expect(moved).toEqual([0, 3, 7, 8, 10, 11, 13, 16, 17]);
  });

  it('framesFor_aNarrowSearch_isDrawnAtTheCloseUpScaleAroundItsMiddle', () => {
    const [frame] = closeUps([scene(140, [140, 142], 156)]);
    expect(frame).toMatchObject({ x: 750, y: 625 });
    expect(frame.width).toBeCloseTo(370.5);
    expect(frame.height).toBeCloseTo(285);
  });

  it('framesFor_aSearchTallerThanTheStageIsWide_isScaledByItsHeight', () => {
    const [frame] = closeUps([scene(126, [126, 40], 168)]);
    expect(frame).toMatchObject({ x: 725, y: 450 });
    expect(frame.width).toBeCloseTo(819);
    expect(frame.height).toBeCloseTo(630);
  });

  it('framesFor_aSearchInTheCornerOfTheBoard_slidesTheFrameBackOntoIt', () => {
    const [[topLeft], [bottomRight]] = [closeUps([scene(1, [1], 8)]), closeUps([scene(200, [200], 175)])];
    expect(topLeft.x - topLeft.width / 2).toBeCloseTo(-15);
    expect(topLeft.y - topLeft.height / 2).toBeCloseTo(-15);
    expect(bottomRight.x + bottomRight.width / 2).toBeCloseTo(1215);
    expect(bottomRight.y + bottomRight.height / 2).toBeCloseTo(865);
  });

  it('framesFor_aFrameWiderThanTheBoard_isCentredOnTheBoardThatWay', () => {
    const [frame] = closeUps([scene(146, [146, 60])], { stage: { width: 956, height: 354 } });
    expect(frame).not.toBe(WHOLE_BOARD);
    expect(frame.width).toBeGreaterThan(WHOLE_BOARD.width);
    expect(frame.height).toBeCloseTo(480);
    expect(frame).toMatchObject({ x: 600, y: 475 });
  });

  it('framesFor_whileTheNextRoundStillFits_keepsTheVeryFrame', () => {
    const [first, second, third] = closeUps([
      scene(146, [146, 163, 145], 164),
      scene(147, [147, 148], 164),
      scene(146, [146], 163),
    ]);
    expect(first).not.toBe(WHOLE_BOARD);
    expect(second).toBe(first);
    expect(third).toBe(first);
  });

  it('framesFor_whenMrXLeavesTheFrame_framesHimAgain', () => {
    const [first, second] = closeUps([scene(146, [146], 163), scene(151, [151], 163)]);
    expect(shows(first, 151)).toBe(false);
    expect(second).not.toBe(first);
    expect(second).not.toBe(WHOLE_BOARD);
    expect([151, 163].every((stop) => shows(second, stop))).toBe(true);
  });

  it('framesFor_whenMrXWouldSitOnTheVeryEdgeOfTheFrame_framesHimAgain', () => {
    const [first, second] = closeUps([scene(146, [146], 163), scene(150, [150], 163)]);
    expect(shows(first, 150)).toBe(true);
    expect(showsWithin(first, 150, 30)).toBe(false);
    expect(second).not.toBe(first);
    expect([150, 163].every((stop) => showsWithin(second, stop, 30))).toBe(true);
  });

  it('framesFor_whenALampIsLitOutsideTheFrame_movesToShowIt', () => {
    const [first, second] = closeUps([scene(146, [146], 163), scene(146, [146, 153], 163)]);
    expect(shows(first, 153)).toBe(false);
    expect(second).not.toBe(first);
    expect([146, 153, 163].every((stop) => shows(second, stop))).toBe(true);
  });

  it('framesFor_whenTheNearestDetectiveIsOutsideTheFrame_movesToShowThem', () => {
    const [first, second] = closeUps([scene(146, [146], 163), scene(146, [146], 153)]);
    expect(shows(first, 153)).toBe(false);
    expect(second).not.toBe(first);
    expect([146, 153].every((stop) => shows(second, stop))).toBe(true);
  });

  it('framesFor_aColumnWithAMark_makesRoomForBothItsEnds', () => {
    const steps = [scene(146, [146], 163), scene(146, [146], 163)];
    const [plain, marked] = closeUps(steps, {
      marks: [null, { from: 153, to: 146, role: 'detective1', ghost: true }],
    });
    expect(shows(plain, 153)).toBe(false);
    expect(marked).not.toBe(plain);
    expect([146, 153].every((stop) => shows(marked, stop))).toBe(true);
  });

  it('framesFor_whenTheSearchShrinksToAFractionOfTheFrame_closesIn', () => {
    const [wide, tight] = closeUps([scene(146, [146, 156], 163), scene(146, [146], 163)]);
    expect(zoomOf(wide.width / PHONE.width)).toBe('mid');
    expect(wide.width).toBeGreaterThan(tight.width * 1.6);
    expect(tight.width).toBeCloseTo(CLOSEST * PHONE.width);
    expect([146, 163].every((stop) => shows(tight, stop))).toBe(true);
  });

  it('framesFor_whenTheSearchShrinksALittle_doesNotMoveTheMap', () => {
    const [wide, next] = closeUps([scene(146, [146, 155], 163), scene(146, [146], 163)]);
    expect(wide.width).toBeGreaterThan(CLOSEST * PHONE.width * 1.5);
    expect(next).toBe(wide);
  });

  it('framesFor_aFrameDrawnFar_isGivenUpAsSoonAsACloserOneWouldDo', () => {
    const [far, closer] = closeUps([scene(146, [146, 157], 163), scene(146, [146, 154], 163)]);
    expect(zoomOf(far.width / PHONE.width)).toBe('far');
    expect(zoomOf(closer.width / PHONE.width)).toBe('mid');
    expect(far.width).toBeLessThan(closer.width * 1.6);
    expect(closer).not.toBe(far);
  });

  it('framesFor_aFrameDrawnFarWhileTheNextWouldBeFarToo_isKept', () => {
    const [far, next] = closeUps([scene(146, [146, 157], 163), scene(146, [146, 126], 163)]);
    const [alone] = closeUps([scene(146, [146, 126], 163)]);
    expect(zoomOf(alone.width / PHONE.width)).toBe('far');
    expect(alone.width).toBeLessThan(far.width);
    expect(next).toBe(far);
  });

  it('framesFor_aSearchTooWideForACloseUp_showsTheWholeBoardUntilItNarrows', () => {
    const [first, blown, narrowed] = closeUps([
      scene(146, [146], 163),
      scene(146, [1, 7, 146], 163),
      scene(146, [146], 163),
    ]);
    expect(first).not.toBe(WHOLE_BOARD);
    expect(blown).toBe(WHOLE_BOARD);
    expect(narrowed).toEqual(first);
  });

  it('framesFor_aSearchAtTheLimitOfACloseUp_isFramedOnlyWhileThatIsWorthIt', () => {
    const [worthIt] = closeUps([scene(146, [146, 158], 163)]);
    const [notWorthIt] = closeUps([scene(146, [146, 159], 163)]);
    expect(worthIt.width).toBeCloseTo(780);
    expect(notWorthIt).toBe(WHOLE_BOARD);
  });

  it('framesFor_theFirstColumn_isFramedOnItsOwnSearch', () => {
    const [first] = closeUps([scene(146, [146], 163)]);
    expect(first.x).toBeCloseTo(170.25);
    expect(first.y).toBeCloseTo(675);
    expect(closeUps([scene(146, [1, 7, 146], 163)])[0]).toBe(WHOLE_BOARD);
  });

  it('framesFor_withoutAnyMarks_stillFramesEveryColumn', () => {
    const { review, columns } = fileOf(QUICK_CORNERED);
    const frames = framesFor(review, columns, [], LAPTOP);
    expect(frames).toHaveLength(columns.length);
    expect(frames.some((frame) => frame !== WHOLE_BOARD)).toBe(true);
  });
});
