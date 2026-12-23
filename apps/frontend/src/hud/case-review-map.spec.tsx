import { act, cleanup, render, screen, within } from '@testing-library/react';
import { type RoleType, RULES } from '@yard/shared-utils';
import { at } from '../board/geometry';
import type { MapView } from '../board/use-map-view';
import { buildCaseReview } from '../core/case-review';
import { CASE_REVIEW_DEMO, finishedState, type RecordedGame } from '../core/case-review-demo';
import { SEATS } from '../core/challenge';
import { stopLabel } from '../core/chase-story';
import { castName } from '../core/front-page-copy';
import { getTheme, type ThemeName } from '../core/theme-registry';
import { ALL_NODE_IDS } from '../game/london-coords';
import { installMatchMedia } from '../test/match-media';
import { FULL_ARREST, QUICK_ESCAPE } from '../test/recorded-games';
import {
  columnsOf,
  type Offset,
  PIECE_ASIDE,
  PIECE_AT,
  type ReviewMark,
  ridesIn,
  trailTo,
  WHOLE_BOARD,
} from './case-review-layout';
import { CaseReviewMap } from './case-review-map';
import { PLAYER_COLOR } from './tokens';

vi.mock('./suspect-lamps', async () => {
  const { createElement } = await import('react');
  return {
    SuspectLamps: ({ possible }: { possible: ReadonlySet<number> | null }) =>
      createElement('g', { 'data-testid': 'review-lamps', 'data-lit': [...(possible ?? [])].join(' ') }),
  };
});

const LABEL = 'Map of the chase';
const CAPTION = 'What happened in this round.';
const AROUND_146: MapView = { x: 150, y: 675, width: 330, height: 330 };
const AROUND_118: MapView = { x: 1000, y: 500, width: 330, height: 330 };
const AFTER_THE_GLIDE_MS = 5_000;
const EDIE_IS_NEAR: ReviewMark = { from: 163, to: 146, role: 'detective5', ghost: false };
const ADA_COULD_HAVE: ReviewMark = { from: 122, to: 146, role: 'detective1', ghost: true };

interface Sheet {
  game?: RecordedGame;
  column?: number;
  theme?: ThemeName;
  named?: boolean;
  fugitive?: string;
  mark?: ReviewMark | null;
  frame?: MapView;
}

function chart({
  game = CASE_REVIEW_DEMO,
  column = 20,
  theme: themeId = 'classic',
  named = true,
  fugitive,
  mark = null,
  frame = WHOLE_BOARD,
}: Sheet = {}) {
  const state = finishedState(game, 'review');
  const review = buildCaseReview(state.moves, state.players, RULES[game.length]);
  if (!review) throw new Error('this recorded game has a review');
  const theme = getTheme(themeId);
  const names = new Map<RoleType, string>(
    named ? SEATS.map((role) => [role, castName(role, state.players, theme)]) : []
  );
  if (fugitive) names.set('culprit', fugitive);
  const step = review.steps[columnsOf(review)[column].step];
  const trail = trailTo(review, column);
  const rides = ridesIn(review, column);
  const draw = (to: { mark: ReviewMark | null; frame: MapView }) => (
    <>
      <CaseReviewMap
        theme={theme}
        names={names}
        step={step}
        trail={trail}
        rides={rides}
        mark={to.mark}
        frame={to.frame}
        label={LABEL}
        describedBy="caption"
      />
      <p id="caption">{CAPTION}</p>
    </>
  );
  const { rerender } = render(draw({ mark, frame }));
  return { redraw: (to: { mark?: ReviewMark | null; frame?: MapView }) => rerender(draw({ mark, frame, ...to })) };
}

const map = () => screen.getByRole('img', { name: LABEL });
const drawn = () =>
  within(map())
    .getAllByText(/^[^,]+, .+$/)
    .map((title) => title.textContent);
const titles = () => drawn().sort();
const pieceOf = (title: string) => within(map()).getByText(title).parentElement;
const cornerOf = (title: string) =>
  within(map()).getByText(title).nextElementSibling?.firstElementChild?.getAttribute('transform');
const moved = ({ x, y }: Offset) => `translate(${x} ${y})`;
const ghosts = () =>
  within(map())
    .getAllByText(/^[^,]+, .+$/)
    .filter((title) => title.parentElement?.hasAttribute('data-ghost'))
    .map((title) => title.textContent);
const inkOf = (role: RoleType) => {
  const swatch = document.createElement('i');
  swatch.style.stroke = PLAYER_COLOR[role];
  return swatch.style.stroke;
};
const inks = () =>
  [...within(map()).getByTestId('review-mark').children]
    .filter((part): part is SVGElement => part instanceof SVGElement)
    .map((part) => part.style.stroke);
const marked = () => within(map()).queryByTestId('review-mark') !== null;
const lamps = () =>
  (within(map()).getByTestId('review-lamps').getAttribute('data-lit') ?? '')
    .split(' ')
    .filter(Boolean)
    .map(Number)
    .sort((a, b) => a - b);
const stroke = (from: number, to: number) => `M${at(from).x} ${at(from).y}L${at(to).x} ${at(to).y}`;
const ringed = () =>
  within(map())
    .getAllByText(/^[^,]+, .+$/)
    .filter((title) => title.parentElement?.getAttribute('data-nearest') === 'true')
    .map((title) => title.textContent);
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

function shown() {
  const [left = 0, top = 0, width = 0, height = 0] = (map().getAttribute('viewBox') ?? '').split(' ').map(Number);
  const holds = (stop: number) =>
    at(stop).x >= left && at(stop).x <= left + width && at(stop).y >= top && at(stop).y <= top + height;
  return { width, height, holds };
}

describe('CaseReviewMap', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    installMatchMedia();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = () => undefined;
        disconnect = () => undefined;
      }
    );
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(390);
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(300);
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('caseReviewMap_always_isOnePictureWithTheLabelAndTheCaptionItIsGiven', () => {
    chart();
    expect(screen.getAllByRole('img')).toHaveLength(1);
    expect(screen.getByRole('img', { name: LABEL, description: CAPTION })).toBe(map());
  });

  it('caseReviewMap_aRound_namesEveryPieceAndTheStopItStandsOn', () => {
    chart({ column: 20 });
    expect(titles()).toEqual(
      [
        `Ada, ${stopLabel(121, 'classic')}`,
        `Bram, ${stopLabel(122, 'classic')}`,
        `Cleo, ${stopLabel(124, 'classic')}`,
        `Dev, ${stopLabel(123, 'classic')}`,
        `Edie, ${stopLabel(163, 'classic')}`,
        `Mr. X, ${stopLabel(146, 'classic')}`,
      ].sort()
    );
    expect(within(map()).getByText('Mr. X, Puddle Street #146').tagName).toBe('title');
  });

  it('caseReviewMap_aPieceOnALandmark_isNamedByTheLandmarkAlone', () => {
    chart({ column: 9 });
    expect(within(map()).getByText('Mr. X, Bank')).toBeTruthy();
  });

  it('caseReviewMap_theLineUp_standsEveryoneOnTheirStartingStop', () => {
    chart({ column: 0 });
    expect(titles()).toEqual(
      ['Mr. X', 'Ada', 'Bram', 'Cleo', 'Dev', 'Edie']
        .map((name, seat) => `${name}, ${stopLabel(CASE_REVIEW_DEMO.starts[seat], 'classic')}`)
        .sort()
    );
  });

  it.each([
    [
      'TheClassicTheme',
      'classic',
      ['Detective 1', 'Detective 2', 'Detective 3', 'Detective 4', 'Detective 5', 'Mr. X'],
    ],
    ['AWizardingTheme', 'harry-potter', ['Bellatrix', 'Harry', 'Hermione', 'Mad-Eye', 'Ron', 'Tonks']],
    ['ADollTheme', 'barbie', ['Allan', 'Barbie', 'Ken', 'Midge', 'Skipper', 'Teresa']],
  ] as const)('caseReviewMap_seatsNobodyNamedIn%s_areCalledByTheirCharacters', (_name, theme, characters) => {
    chart({ theme, named: false });
    expect(titles().map((title) => title?.split(', ')[0])).toEqual(characters);
  });

  it('caseReviewMap_aFugitiveWhoGaveAName_isCalledByIt', () => {
    chart({ fugitive: 'Moriarty' });
    expect(within(map()).getByText('Moriarty, Puddle Street #146')).toBeTruthy();
    expect(within(map()).queryByText(/^Mr\. X, /)).toBeNull();
  });

  it('caseReviewMap_inAnotherWorld_namesTheStreetsItsOwnWay', () => {
    chart({ theme: 'barbie', column: 20 });
    expect(stopLabel(146, 'barbie')).not.toBe(stopLabel(146, 'classic'));
    expect(within(map()).getByText(`Barbie, ${stopLabel(146, 'barbie')}`)).toBeTruthy();
    expect(within(map()).getByText(`Ada, ${stopLabel(121, 'barbie')}`)).toBeTruthy();
  });

  it('caseReviewMap_anArrest_showsTheCaptorAndMrXOnTheSameStop', () => {
    chart({ game: FULL_ARREST, column: 22 });
    expect(titles().filter((title) => title?.endsWith(', Puddle Street #146'))).toEqual([
      'Edie, Puddle Street #146',
      'Mr. X, Puddle Street #146',
    ]);
  });

  it('caseReviewMap_theNearestDetective_isTheOnlyPieceSingledOut', () => {
    chart({ column: 20 });
    expect(ringed()).toEqual(['Edie, Delay Street #163']);
  });

  it('caseReviewMap_anArrest_singlesOutTheCaptor', () => {
    chart({ game: FULL_ARREST, column: 22 });
    expect(ringed()).toEqual(['Edie, Puddle Street #146']);
  });

  it('caseReviewMap_aRound_lightsTheStopsTheSquadCouldNotRuleOutAndNoOthers', () => {
    chart({ column: 9 });
    expect(lamps()).toEqual([130, 153]);
  });

  it('caseReviewMap_aRoundTheSquadHadWorkedOut_lightsOnlyTheStopMrXIsOn', () => {
    chart({ column: 20 });
    expect(lamps()).toEqual([146]);
  });

  it('caseReviewMap_theLineUp_lightsEveryStartingStopNoDetectiveStandsOn', () => {
    chart({ column: 0 });
    const [hideout, ...squad] = CASE_REVIEW_DEMO.starts;
    expect(lamps()).toHaveLength(13);
    expect(lamps()).toContain(hideout);
    expect(lamps().filter((stop) => squad.includes(stop))).toEqual([]);
  });

  it('caseReviewMap_aMark_runsFromItsFarEndToMrX', () => {
    chart({ mark: ADA_COULD_HAVE });
    const strokes = [...within(map()).getByTestId('review-mark').children].map((part) => part.getAttribute('d'));
    expect(strokes.length).toBeGreaterThan(0);
    expect(strokes.filter((drawn) => drawn !== stroke(122, 146))).toEqual([]);
  });

  it('caseReviewMap_withoutAMark_drawsNone', () => {
    chart({ mark: null });
    expect(marked()).toBe(false);
  });

  it('caseReviewMap_withAMark_drawsItAndTakesItAwayAgain', () => {
    const { redraw } = chart({ mark: ADA_COULD_HAVE });
    expect(marked()).toBe(true);
    expect(within(map()).getAllByTestId('review-mark')).toHaveLength(1);
    redraw({ mark: null });
    expect(marked()).toBe(false);
    redraw({ mark: EDIE_IS_NEAR });
    expect(marked()).toBe(true);
  });

  it.each([
    ['ADetectiveWhoWasNear', EDIE_IS_NEAR],
    ['ARideNotTaken', ADA_COULD_HAVE],
    ['AnotherDetective', { ...EDIE_IS_NEAR, from: 122, role: 'detective2' }],
  ] as const)('caseReviewMap_theMarkOf%s_isInkedInThatDetectivesColour', (_name, mark) => {
    chart({ mark });
    expect(inks()).toEqual(['', inkOf(mark.role)]);
  });

  it('caseReviewMap_aRideNotTaken_showsWhereThatDetectiveSetOutFromUnderTheRealPieces', () => {
    const { redraw } = chart({ column: 20, mark: ADA_COULD_HAVE });
    const ghost = `Ada, set out from ${stopLabel(122, 'classic')}`;
    expect(ghosts()).toEqual([ghost]);
    expect(pieceOf(ghost)?.getAttribute('data-ghost')).toBe('true');
    expect(pieceOf(ghost)?.getAttribute('data-seat')).toBe('detective1');
    expect(drawn()).toEqual([
      ghost,
      `Ada, ${stopLabel(121, 'classic')}`,
      `Bram, ${stopLabel(122, 'classic')}`,
      `Cleo, ${stopLabel(124, 'classic')}`,
      `Dev, ${stopLabel(123, 'classic')}`,
      `Edie, ${stopLabel(163, 'classic')}`,
      `Mr. X, ${stopLabel(146, 'classic')}`,
    ]);
    redraw({ mark: null });
    expect(ghosts()).toEqual([]);
    expect(drawn()).toHaveLength(6);
  });

  it('caseReviewMap_aDetectiveWhoWasNear_leavesNoGhost', () => {
    chart({ column: 20, mark: EDIE_IS_NEAR });
    expect(ghosts()).toEqual([]);
    expect(drawn()).toHaveLength(6);
  });

  it.each([
    ['BelowAndLeft', CASE_REVIEW_DEMO, 20, ADA_COULD_HAVE, 'Ada', { x: -15, y: 17 }],
    [
      'BelowAndRight',
      QUICK_ESCAPE,
      6,
      { from: 153, to: 139, role: 'detective3', ghost: true },
      'Cleo',
      { x: 15, y: 17 },
    ],
  ] as const)('caseReviewMap_aGhostWithTheMostRoom%s_standsThere', (_name, game, column, mark, name, corner) => {
    chart({ game, column, mark });
    expect(cornerOf(`${name}, set out from ${stopLabel(mark.from, 'classic')}`)).toBe(moved(corner));
  });

  it('caseReviewMap_aRoundWithoutAnArrest_standsEveryPieceUpAndRightOfItsStop', () => {
    chart({ column: 20 });
    expect(PIECE_AT).toEqual({ x: 15, y: -17 });
    expect(drawn().map((title) => cornerOf(title ?? ''))).toEqual(Array.from({ length: 6 }, () => moved(PIECE_AT)));
  });

  it('caseReviewMap_anArrest_standsMrXAsideFromHisCaptor', () => {
    chart({ game: FULL_ARREST, column: 22 });
    expect(PIECE_ASIDE).toEqual({ x: -15, y: -17 });
    expect(cornerOf('Mr. X, Puddle Street #146')).toBe(moved(PIECE_ASIDE));
    expect(cornerOf('Edie, Puddle Street #146')).toBe(moved(PIECE_AT));
  });

  it('caseReviewMap_theRoundBeforeAnArrest_standsMrXWhereHeAlwaysStands', () => {
    chart({ game: FULL_ARREST, column: 21 });
    const fugitive = drawn().find((title) => title?.startsWith('Mr. X, ')) ?? '';
    expect(cornerOf(fugitive)).toBe(moved(PIECE_AT));
  });

  it('caseReviewMap_framedOnTheWholeBoard_showsEveryStop', () => {
    chart({ frame: WHOLE_BOARD });
    expect(ALL_NODE_IDS.filter((stop) => !shown().holds(stop))).toEqual([]);
  });

  it('caseReviewMap_framedOnACloseUp_showsThatPartOfTheBoardFromTheStart', () => {
    chart({ frame: AROUND_146 });
    expect([146, 163, 164].filter((stop) => !shown().holds(stop))).toEqual([]);
    expect(shown().holds(117)).toBe(false);
    expect(shown().width).toBeLessThan(WHOLE_BOARD.width / 2);
    expect(shown().width / shown().height).toBeCloseTo(390 / 300);
  });

  it('caseReviewMap_givenAnotherFrame_glidesThere', () => {
    const { redraw } = chart({ frame: AROUND_146 });
    redraw({ frame: AROUND_118 });
    wait(AFTER_THE_GLIDE_MS);
    expect(shown().holds(118)).toBe(true);
    expect(shown().holds(146)).toBe(false);
    redraw({ frame: WHOLE_BOARD });
    wait(AFTER_THE_GLIDE_MS);
    expect(ALL_NODE_IDS.filter((stop) => !shown().holds(stop))).toEqual([]);
  });

  it('caseReviewMap_givenAnotherFrameWithReducedMotion_cutsThereAtOnce', () => {
    installMatchMedia(true);
    const { redraw } = chart({ frame: AROUND_146 });
    redraw({ frame: AROUND_118 });
    expect(shown().holds(118)).toBe(true);
    expect(shown().holds(146)).toBe(false);
  });

  it('caseReviewMap_givenTheSameFrameAgain_staysWhereItIs', () => {
    const { redraw } = chart({ frame: AROUND_146 });
    const before = map().getAttribute('viewBox');
    redraw({ mark: ADA_COULD_HAVE });
    wait(AFTER_THE_GLIDE_MS);
    expect(map().getAttribute('viewBox')).toBe(before);
  });
});
