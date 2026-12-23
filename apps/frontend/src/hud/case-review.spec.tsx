import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { type GameState, type RoleType, RULES, type Status } from '@yard/shared-utils';
import { useState } from 'react';
import { at } from '../board/geometry';
import { useMapView } from '../board/use-map-view';
import { buildCaseReview, type CaseReview } from '../core/case-review';
import { CHART, REVIEW, type ReviewCopy, writeReviewCopy } from '../core/case-review-copy';
import { CASE_REVIEW_DEMO, finishedState, type RecordedGame } from '../core/case-review-demo';
import { stopLabel } from '../core/chase-story';
import { getTheme, type Theme, type ThemeName } from '../core/theme-registry';
import { ALL_NODE_IDS } from '../game/london-coords';
import { useGameStateStore } from '../stores/game-state-store';
import { installDialog } from '../test/dialog';
import { installMatchMedia } from '../test/match-media';
import { FULL_ARREST, FULL_STRANDED, QUICK_ARREST, QUICK_CORNERED, QUICK_ESCAPE } from '../test/recorded-games';
import { CaseReviewDialog } from './case-review';
import { type StageSize, WHOLE_BOARD } from './case-review-layout';
import { PLAYER_COLOR } from './tokens';

vi.mock('../board/use-map-view', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../board/use-map-view')>();
  return { ...actual, useMapView: vi.fn(actual.useMapView) };
});

const GAMES: readonly (readonly [string, RecordedGame, number])[] = [
  ['theDemo', CASE_REVIEW_DEMO, 24],
  ['aLateArrest', FULL_ARREST, 22],
  ['aStrandedSquad', FULL_STRANDED, 23],
  ['aQuickArrest', QUICK_ARREST, 9],
  ['aQuickCorner', QUICK_CORNERED, 9],
  ['aQuickEscape', QUICK_ESCAPE, 12],
];
const CAST = ['Mr. X', 'Ada', 'Bram', 'Cleo', 'Dev', 'Edie'];
const AFTER_THE_GLIDE_MS = 5_000;
const DESKTOP: StageSize = { width: 1510, height: 654 };
const LAPTOP: StageSize = { width: 900, height: 420 };
const PHONE: StageSize = { width: 390, height: 349 };
const UNMEASURED: StageSize = { width: 0, height: 0 };

interface Options {
  theme?: ThemeName;
  status?: Status;
  rewrite?: (copy: ReviewCopy, review: CaseReview) => ReviewCopy;
}

interface CaseFile {
  state: GameState;
  review: CaseReview;
  copy: ReviewCopy;
  theme: Theme;
}

const onClose = vi.fn();
const watchers = new Set<() => void>();
let stage = DESKTOP;

function resizeStage(to: StageSize) {
  stage = to;
  act(() => {
    for (const watcher of watchers) watcher();
  });
}

function fileOf(game: RecordedGame, { theme: themeId = 'classic', rewrite }: Options = {}): CaseFile {
  const state = finishedState(game, game.length === 'quick' ? 'quick-review' : 'review');
  const review = buildCaseReview(state.moves, state.players, RULES[game.length]);
  if (!review) throw new Error('this recorded game has a review');
  const theme = getTheme(themeId);
  const copy = writeReviewCopy(review, { channel: state.channel, players: state.players, theme });
  return { state, review, theme, copy: rewrite ? rewrite(copy, review) : copy };
}

function settle({ state, theme }: CaseFile, status: Status = 'finished') {
  act(() => {
    useGameStateStore.getState().reset();
    useGameStateStore.getState().applyServerState({ ...state, theme: theme.id, status });
  });
}

const sheet = ({ review, copy, state, theme }: CaseFile, close: () => void = onClose) => (
  <CaseReviewDialog review={review} copy={copy} players={state.players} theme={theme} onClose={close} />
);

function open(game: RecordedGame = CASE_REVIEW_DEMO, options: Options = {}) {
  const file = fileOf(game, options);
  settle(file, options.status);
  return { ...file, ...render(sheet(file)) };
}

function Desk({ file }: { file: CaseFile }) {
  const [reviewing, setReviewing] = useState(false);
  const close = () => {
    onClose();
    setReviewing(false);
  };
  return (
    <>
      <button type="button" onClick={() => setReviewing(true)}>
        Open the file
      </button>
      {reviewing && sheet(file, close)}
    </>
  );
}

function installMedia(matches: (query: string) => boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: matches(query),
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }),
  });
}
const wantsLessMotion = (query: string) => query.includes('prefers-reduced-motion');
const isNarrow = (query: string) => query.includes('max-width');

const slider = () => screen.getByRole<HTMLInputElement>('slider', { name: REVIEW.round });
const press = (name: string, on: HTMLElement = slider()) => fireEvent.keyDown(on, { key: name });
const goTo = (column: number) => fireEvent.change(slider(), { target: { value: String(column) } });
const button = (name: string) => screen.getByRole('button', { name });
const playing = () => screen.queryByRole('button', { name: REVIEW.pause }) !== null;
const said = () => screen.getByRole('status').textContent;
const map = () => screen.getByRole('img', { name: REVIEW.map });
const ghosts = () =>
  within(map())
    .queryAllByText(/, set out from /)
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
const cards = () => within(screen.getByRole('region', { name: REVIEW.moments })).getAllByRole('button');
const current = () => cards().map((card) => card.getAttribute('aria-current') === 'true');
const frame = () => vi.mocked(useMapView).mock.lastCall?.[1];
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

function untilItMoves(tick = 100): number {
  const from = slider().value;
  let waited = 0;
  while (waited < 20_000 && playing() && slider().value === from) {
    wait(tick);
    waited += tick;
  }
  return waited;
}

const legend = ({ truth }: ReviewCopy) => {
  const list = screen.getAllByRole('list').find((one) => within(one).queryByText(truth));
  if (!list) throw new Error('the map has a legend');
  return list;
};
const roundSaid = ({ rounds }: ReviewCopy, column: number) => `${rounds[column].name}. ${rounds[column].text}`;
const pointSaid = ({ points }: ReviewCopy, point: number) => `${points[point].title}. ${points[point].text}`;
const pieces = () =>
  within(map())
    .getAllByText(/^(Mr\. X|Ada|Bram|Cleo|Dev|Edie), /)
    .map((title) => title.textContent)
    .sort();
const standingOn = (stops: readonly number[]) =>
  CAST.map((name, seat) => `${name}, ${stopLabel(stops[seat], 'classic')}`).sort();

function shown() {
  const [left = 0, top = 0, width = 0, height = 0] = (map().getAttribute('viewBox') ?? '').split(' ').map(Number);
  const holds = (stop: number) =>
    at(stop).x >= left && at(stop).x <= left + width && at(stop).y >= top && at(stop).y <= top + height;
  return { width, height, holds };
}

describe('CaseReviewDialog', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    installMatchMedia();
    installDialog();
    onClose.mockReset();
    stage = DESKTOP;
    watchers.clear();
    vi.mocked(useMapView).mockClear();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(private readonly tell: () => void) {}
        observe = () => void watchers.add(this.tell);
        disconnect = () => void watchers.delete(this.tell);
      }
    );
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(() => stage.width);
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockImplementation(() => stage.height);
  });
  afterEach(() => {
    cleanup();
    act(() => useGameStateStore.getState().reset());
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe('opening', () => {
    it('caseReviewDialog_whileTheGameIsLive_rendersNothing', () => {
      const { container } = open(CASE_REVIEW_DEMO, { status: 'active' });
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(container.innerHTML).toBe('');
    });

    it('caseReviewDialog_ifTheGameGoesLiveAgain_takesTheFileAway', () => {
      const { container } = open();
      expect(screen.getByRole('dialog')).toBeTruthy();
      act(() => useGameStateStore.getState().reset());
      expect(container.innerHTML).toBe('');
    });

    it('caseReviewDialog_onAFinishedGame_isAModalDialogNamedByItsHeading', () => {
      const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal');
      open();
      const dialog = screen.getByRole<HTMLDialogElement>('dialog', { name: REVIEW.name });
      const heading = screen.getByRole('heading', { level: 2, name: REVIEW.name });
      expect(showModal).toHaveBeenCalledTimes(1);
      expect(dialog.open).toBe(true);
      expect(dialog.getAttribute('aria-modal')).toBe('true');
      expect(dialog.getAttribute('aria-labelledby')).toBe(heading.id);
    });

    it('caseReviewDialog_onOpen_putsFocusOnTheRoundSlider', () => {
      open();
      expect(document.activeElement).toBe(slider());
    });

    it('caseReviewDialog_theDemo_opensOnTheArrestThatWasThereForTheTaking', () => {
      const { copy } = open();
      expect(slider().value).toBe('20');
      expect(copy.points[copy.opening].kind).toBe('missed-arrest');
      expect(current()).toEqual([false, false, true, false, false]);
    });

    it.each(GAMES)('caseReviewDialog_%s_opensOnTheRoundOfItsOpeningPoint', (_name, game) => {
      const { copy, review } = open(game);
      expect(slider().value).toBe(String(review.steps[copy.points[copy.opening].step].round));
      expect(current()).toEqual(copy.points.map((_, point) => point === copy.opening));
    });

    it('caseReviewDialog_toldToOpenOnAnotherPoint_opensOnThatOne', () => {
      open(CASE_REVIEW_DEMO, { rewrite: (copy) => ({ ...copy, opening: 0 }) });
      expect(slider().value).toBe('9');
      expect(current()).toEqual([true, false, false, false, false]);
    });

    it('caseReviewDialog_withNoTurningPoints_opensOnTheLastRound', () => {
      open(CASE_REVIEW_DEMO, { rewrite: (copy) => ({ ...copy, points: [], opening: 0 }) });
      expect(slider().value).toBe('24');
      expect(within(screen.getByRole('region', { name: REVIEW.moments })).queryAllByRole('button')).toEqual([]);
      press('PageDown');
      expect(slider().value).toBe('0');
      press('PageUp');
      expect(slider().value).toBe('24');
    });
  });

  describe('the round slider', () => {
    it.each(GAMES)('caseReviewDialog_%s_hasASliderFromTheLineUpToItsLastRound', (_name, game, rounds) => {
      open(game);
      expect(slider().type).toBe('range');
      expect(slider().min).toBe('0');
      expect(slider().max).toBe(String(rounds));
      expect(slider().step).toBe('1');
    });

    it('caseReviewDialog_theSlider_saysTheRoundAndWhatHappenedInIt', () => {
      const { copy } = open();
      expect(slider().getAttribute('aria-valuetext')).toBe(roundSaid(copy, 20));
      expect(slider().getAttribute('aria-valuetext')).toMatch(
        /^Round 20 of 24\. Mr\. X took the Taxi to Puddle Street #146\. It was the second move on the Double ticket\./
      );
      press('Home');
      expect(slider().getAttribute('aria-valuetext')).toBe(roundSaid(copy, 0));
      expect(slider().getAttribute('aria-valuetext')).toMatch(/^The line-up\. Nobody had moved yet\./);
    });

    it('caseReviewDialog_theSlider_isDescribedByASummaryOfTheWholeChase', () => {
      const { copy } = open();
      expect(copy.timeline).toMatch(/^A chase of 24 rounds\./);
      expect(screen.getByRole('slider', { name: REVIEW.round, description: copy.timeline })).toBe(slider());
    });

    it.each(GAMES)('caseReviewDialog_%s_stopsPageUpOnEveryRoundTheSummarySaysHoldsATurningPoint', (_name, game) => {
      const { copy } = open(game);
      const summary = new RegExp(`${REVIEW.moment}s? in rounds? ([^.]*)\\.`);
      const named = copy.timeline.match(summary)?.[1].match(/\d+/g) ?? [];
      press('Home');
      const stops = named.map(() => {
        press('PageUp');
        return slider().value;
      });
      expect(named.length).toBeGreaterThanOrEqual(3);
      expect(stops).toEqual(named);
      press('PageUp');
      expect(slider().value).toBe(slider().max);
    });

    it('caseReviewDialog_arrowKeysOnTheSlider_moveOneRound', () => {
      open();
      press('ArrowRight');
      expect(slider().value).toBe('21');
      press('ArrowLeft');
      press('ArrowLeft');
      expect(slider().value).toBe('19');
      press('ArrowUp');
      expect(slider().value).toBe('20');
      press('ArrowDown');
      expect(slider().value).toBe('19');
    });

    it('caseReviewDialog_homeAndEndOnTheSlider_goToTheLineUpAndTheLastRound', () => {
      open();
      press('Home');
      expect(slider().value).toBe('0');
      press('End');
      expect(slider().value).toBe('24');
    });

    it('caseReviewDialog_arrowKeysAtEitherEnd_stayThere', () => {
      open();
      press('Home');
      press('ArrowLeft');
      press('ArrowDown');
      expect(slider().value).toBe('0');
      press('End');
      press('ArrowRight');
      press('ArrowUp');
      expect(slider().value).toBe('24');
    });

    it('caseReviewDialog_pageUpOnTheSlider_jumpsToTheNextTurningPointAndThenTheLastRound', () => {
      open();
      press('Home');
      const stops = [9, 12, 20, 21, 24, 24].map(() => {
        press('PageUp');
        return slider().value;
      });
      expect(stops).toEqual(['9', '12', '20', '21', '24', '24']);
    });

    it('caseReviewDialog_pageDownOnTheSlider_jumpsToThePreviousTurningPointAndThenTheLineUp', () => {
      open();
      press('End');
      const stops = [21, 20, 12, 9, 0, 0].map(() => {
        press('PageDown');
        return slider().value;
      });
      expect(stops).toEqual(['21', '20', '12', '9', '0', '0']);
    });

    it('caseReviewDialog_pageKeysBetweenTurningPoints_findTheNearestOnEitherSide', () => {
      open();
      goTo(15);
      press('PageUp');
      expect(slider().value).toBe('20');
      goTo(15);
      press('PageDown');
      expect(slider().value).toBe('12');
    });

    it('caseReviewDialog_aSliderMovedByAScreenReader_goesToThatRound', () => {
      const { copy } = open();
      goTo(18);
      expect(slider().value).toBe('18');
      expect(slider().getAttribute('aria-valuetext')).toBe(roundSaid(copy, 18));
      expect(slider().getAttribute('aria-valuetext')).toMatch(/^Round 18 of 24, a sighting\./);
    });

    it.each([
      ['arrowRight', 'ArrowRight'],
      ['arrowLeft', 'ArrowLeft'],
      ['arrowUp', 'ArrowUp'],
      ['arrowDown', 'ArrowDown'],
      ['home', 'Home'],
      ['end', 'End'],
      ['pageUp', 'PageUp'],
      ['pageDown', 'PageDown'],
      ['space', ' '],
    ])('caseReviewDialog_%sOnTheSlider_isNotLeftToTheBrowserAsWell', (_name, key) => {
      open();
      expect(press(key)).toBe(false);
    });

    it.each([
      ['tab', 'Tab'],
      ['escape', 'Escape'],
      ['enter', 'Enter'],
      ['aLetter', 'a'],
    ])('caseReviewDialog_%sOnTheSlider_isLeftToTheBrowser', (_name, key) => {
      open();
      expect(press(key)).toBe(true);
      expect(slider().value).toBe('20');
      expect(playing()).toBe(false);
    });
  });

  describe('keys that belong to the browser', () => {
    const HELD = [
      ['Alt', { altKey: true }],
      ['Ctrl', { ctrlKey: true }],
      ['Meta', { metaKey: true }],
    ] as const;
    const COMBINATIONS = HELD.flatMap(([held, modifier]) =>
      ['ArrowLeft', 'ArrowRight', 'Home', 'End'].map((key) => [held, key, modifier] as const)
    );

    it.each(COMBINATIONS)('caseReviewDialog_%s%s_isLeftToTheBrowser', (_held, key, modifier) => {
      open();
      expect(fireEvent.keyDown(slider(), { key, ...modifier })).toBe(true);
      expect(fireEvent.keyDown(button(REVIEW.next), { key, ...modifier })).toBe(true);
      expect(slider().value).toBe('20');
      expect(said()).toBe('');
    });

    it.each(HELD)('caseReviewDialog_%sSpace_doesNotStartThePlayback', (_held, modifier) => {
      open();
      expect(fireEvent.keyDown(slider(), { key: ' ', ...modifier })).toBe(true);
      expect(playing()).toBe(false);
    });
  });

  describe('the step buttons', () => {
    it('caseReviewDialog_theNextAndPreviousButtons_stepOneRound', () => {
      open();
      fireEvent.click(button(REVIEW.next));
      expect(slider().value).toBe('21');
      fireEvent.click(button(REVIEW.previous));
      fireEvent.click(button(REVIEW.previous));
      expect(slider().value).toBe('19');
    });

    it('caseReviewDialog_inTheMiddleOfTheChase_offersBothSteps', () => {
      open();
      expect(button(REVIEW.previous).getAttribute('aria-disabled')).toBe('false');
      expect(button(REVIEW.next).getAttribute('aria-disabled')).toBe('false');
    });

    it('caseReviewDialog_onTheLineUp_marksThePreviousButtonDisabledAndStaysPut', () => {
      const { copy } = open();
      press('Home');
      expect(button(REVIEW.previous).getAttribute('aria-disabled')).toBe('true');
      expect(button(REVIEW.next).getAttribute('aria-disabled')).toBe('false');
      fireEvent.click(button(REVIEW.previous));
      expect(slider().value).toBe('0');
      expect(said()).toBe(roundSaid(copy, 0));
    });

    it('caseReviewDialog_onTheLastRound_marksTheNextButtonDisabledAndStaysPut', () => {
      open();
      press('End');
      expect(button(REVIEW.next).getAttribute('aria-disabled')).toBe('true');
      expect(button(REVIEW.previous).getAttribute('aria-disabled')).toBe('false');
      fireEvent.click(button(REVIEW.next));
      expect(slider().value).toBe('24');
    });

    it('caseReviewDialog_arrowKeysOnAButton_stepRoundsFromThereToo', () => {
      const { copy } = open();
      expect(press('ArrowRight', button(REVIEW.next))).toBe(false);
      expect(slider().value).toBe('21');
      expect(said()).toBe(`${roundSaid(copy, 21)} ${pointSaid(copy, 3)}`);
      press('ArrowLeft', cards()[0]);
      expect(slider().value).toBe('20');
    });

    it.each([
      ['home', 'Home'],
      ['end', 'End'],
      ['pageUp', 'PageUp'],
      ['pageDown', 'PageDown'],
      ['arrowUp', 'ArrowUp'],
      ['arrowDown', 'ArrowDown'],
    ])('caseReviewDialog_%sAwayFromTheSlider_isLeftForScrollingTheFile', (_name, key) => {
      open();
      expect(press(key, button(REVIEW.next))).toBe(true);
      expect(press(key, cards()[0])).toBe(true);
      expect(slider().value).toBe('20');
    });
  });

  describe('the turning points', () => {
    it.each(GAMES)('caseReviewDialog_%s_listsEveryTurningPointWithItsRoundTitleAndText', (_name, game) => {
      const { copy, review } = open(game);
      const round = (step: number) => `Round ${review.steps[step].round} of ${review.rounds.length}`;
      expect(copy.points.length).toBeGreaterThanOrEqual(3);
      expect(cards()).toHaveLength(copy.points.length);
      expect(
        cards().map((card, point) => {
          const { step, title, text } = copy.points[point];
          return [round(step), title, text].filter((part) => !card.textContent?.includes(part));
        })
      ).toEqual(copy.points.map(() => []));
    });

    it('caseReviewDialog_pickingATurningPoint_goesToItsRoundAndMarksItCurrent', () => {
      open();
      fireEvent.click(cards()[0]);
      expect(slider().value).toBe('9');
      expect(current()).toEqual([true, false, false, false, false]);
      fireEvent.click(cards()[4]);
      expect(slider().value).toBe('24');
      expect(current()).toEqual([false, false, false, false, true]);
    });

    it('caseReviewDialog_onARoundThatIsNoTurningPoint_marksNoCardCurrent', () => {
      open();
      press('ArrowLeft');
      expect(current()).toEqual([false, false, false, false, false]);
      expect(cards().map((card) => card.hasAttribute('aria-current'))).toEqual([false, false, false, false, false]);
    });

    it('caseReviewDialog_steppingOntoATurningPoint_marksItsCardCurrent', () => {
      open();
      fireEvent.click(button(REVIEW.next));
      expect(current()).toEqual([false, false, false, true, false]);
    });

    it('caseReviewDialog_twoTurningPointsInOneRound_areBothCurrentAndBothSaid', () => {
      const { copy } = open(CASE_REVIEW_DEMO, {
        rewrite: (copy) => ({
          ...copy,
          points: [...copy.points.slice(0, 3), { ...copy.points[3], step: copy.points[4].step }, copy.points[4]],
        }),
      });
      press('End');
      expect(current()).toEqual([false, false, false, true, true]);
      expect(said()).toBe(`${pointSaid(copy, 3)} ${pointSaid(copy, 4)}`);
      expect(marked()).toBe(true);
      press('PageDown');
      expect(slider().value).toBe('20');
    });
  });

  describe('the round in words', () => {
    it('caseReviewDialog_theRoundHeadingAndCaption_followTheSlider', () => {
      const { copy } = open();
      expect(screen.getByRole('heading', { level: 3, name: /^Round 20 of 24/ })).toBeTruthy();
      expect(screen.getByText(copy.rounds[20].text)).toBeTruthy();
      press('ArrowRight');
      expect(screen.getByRole('heading', { level: 3, name: /^Round 21 of 24/ })).toBeTruthy();
      expect(screen.queryByRole('heading', { level: 3, name: /^Round 20 of 24/ })).toBeNull();
      expect(screen.getByText(copy.rounds[21].text)).toBeTruthy();
      expect(screen.queryByText(copy.rounds[20].text)).toBeNull();
    });

    it('caseReviewDialog_theLineUp_hasItsOwnHeadingAndNoTicket', () => {
      const { copy } = open();
      press('Home');
      expect(screen.getByRole('heading', { level: 3, name: REVIEW.lineUp })).toBeTruthy();
      expect(screen.getByText(copy.rounds[0].text)).toBeTruthy();
    });

    it.each([
      [2, 'Taxi'],
      [6, 'Bus'],
      [7, 'Bus, Double'],
      [9, 'Secret'],
      [20, 'Taxi, Double'],
    ] as const)('caseReviewDialog_round%iOfTheDemo_showsTheTicketTheSquadSaw', (round, ticket) => {
      open();
      goTo(round);
      const heading = screen.getByRole('heading', { level: 3, name: new RegExp(`^Round ${round} of 24`) });
      expect(within(heading).getByText(ticket)).toBeTruthy();
    });

    it('caseReviewDialog_theHeader_showsTheKickerTheHeadingAndTheStandfirst', () => {
      const { copy } = open();
      expect(screen.getByText(copy.kicker)).toBeTruthy();
      expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(copy.heading);
      expect(screen.getByText(copy.standfirst)).toBeTruthy();
    });

    it('caseReviewDialog_theLegend_namesTheFourThingsDrawnInOrder', () => {
      const { copy } = open();
      const entries = within(legend(copy))
        .getAllByRole('listitem')
        .map((item) => item.textContent);
      expect(entries).toEqual([copy.belief, copy.truth, CHART.gap, REVIEW.reach]);
      expect(entries).toEqual([
        'Lamps: where Mr. X could have been',
        'Where Mr. X really was',
        'Nearest detective',
        'How near the squad came',
      ]);
    });

    it('caseReviewDialog_theLegend_standsOutsideTheMapSoItCoversNoStop', () => {
      const { copy } = open();
      const view = map().parentElement;
      expect(view?.contains(legend(copy))).toBe(false);
      expect(view?.nextElementSibling).toBe(legend(copy));
    });
  });

  describe('what is said aloud', () => {
    it('caseReviewDialog_onOpen_saysNothingYet', () => {
      open();
      expect(said()).toBe('');
    });

    it('caseReviewDialog_aButtonStepOntoAPlainRound_saysTheRound', () => {
      const { copy } = open();
      fireEvent.click(button(REVIEW.previous));
      expect(said()).toBe(roundSaid(copy, 19));
      expect(said()).toMatch(/^Round 19 of 24\. Mr\. X took the Taxi to /);
    });

    it('caseReviewDialog_aButtonStepOntoATurningPoint_saysTheRoundThenThePoint', () => {
      const { copy } = open();
      fireEvent.click(button(REVIEW.next));
      expect(said()).toBe(`${roundSaid(copy, 21)} ${pointSaid(copy, 3)}`);
    });

    it('caseReviewDialog_pickingATurningPoint_saysItsRoundThenThePoint', () => {
      const { copy } = open();
      fireEvent.click(cards()[1]);
      expect(said()).toBe(`${roundSaid(copy, 12)} ${pointSaid(copy, 1)}`);
    });

    it('caseReviewDialog_aSliderMoveOntoAPlainRound_leavesTheReadingToTheSlider', () => {
      open();
      fireEvent.click(button(REVIEW.next));
      press('ArrowRight');
      expect(slider().value).toBe('22');
      expect(said()).toBe('');
    });

    it('caseReviewDialog_aSliderMovedByAScreenReader_addsOnlyThePointToo', () => {
      const { copy } = open();
      fireEvent.click(button(REVIEW.previous));
      expect(said()).toBe(roundSaid(copy, 19));
      goTo(22);
      expect(said()).toBe('');
      goTo(21);
      expect(said()).toBe(pointSaid(copy, 3));
    });

    it('caseReviewDialog_aSliderMoveOntoATurningPoint_addsOnlyThePoint', () => {
      const { copy } = open();
      press('ArrowRight');
      expect(said()).toBe(pointSaid(copy, 3));
      press('PageUp');
      expect(said()).toBe(pointSaid(copy, 4));
    });
  });

  describe('playback', () => {
    it('caseReviewDialog_play_stepsOnAtOnceAndThenARoundAtATime', () => {
      open();
      press('Home');
      fireEvent.click(button(REVIEW.play));
      expect(playing()).toBe(true);
      expect(screen.queryByRole('button', { name: REVIEW.play })).toBeNull();
      expect(slider().value).toBe('1');
      expect(untilItMoves()).toBeGreaterThanOrEqual(1000);
      expect(slider().value).toBe('2');
      untilItMoves();
      expect(slider().value).toBe('3');
    });

    it('caseReviewDialog_play_saysNothingWhileItRuns', () => {
      const { copy } = open();
      fireEvent.click(button(REVIEW.previous));
      expect(said()).toBe(roundSaid(copy, 19));
      fireEvent.click(button(REVIEW.play));
      expect(said()).toBe('');
      untilItMoves();
      expect(slider().value).toBe('21');
      expect(said()).toBe('');
    });

    it('caseReviewDialog_theSliderWhilePlaying_saysTheRoundsNameAloneUntilItIsPaused', () => {
      const { copy } = open();
      press('Home');
      fireEvent.click(button(REVIEW.play));
      expect(slider().getAttribute('aria-valuetext')).toBe('Round 1 of 24');
      untilItMoves();
      expect(slider().getAttribute('aria-valuetext')).toBe('Round 2 of 24');
      fireEvent.click(button(REVIEW.pause));
      expect(slider().getAttribute('aria-valuetext')).toBe(roundSaid(copy, 2));
    });

    it('caseReviewDialog_playingOntoATurningPoint_lingersThere', () => {
      open();
      goTo(6);
      fireEvent.click(button(REVIEW.play));
      const plain = untilItMoves();
      expect(slider().value).toBe('8');
      expect(untilItMoves()).toBe(plain);
      expect(slider().value).toBe('9');
      expect(untilItMoves()).toBeGreaterThan(plain);
      expect(slider().value).toBe('10');
      expect(untilItMoves()).toBe(plain);
      expect(slider().value).toBe('11');
    });

    it('caseReviewDialog_playingToTheEnd_stopsOnTheLastRoundAndSaysIt', () => {
      const { copy } = open();
      goTo(22);
      fireEvent.click(button(REVIEW.play));
      untilItMoves();
      expect(slider().value).toBe('24');
      expect(playing()).toBe(true);
      expect(said()).toBe('');
      untilItMoves();
      expect(playing()).toBe(false);
      expect(button(REVIEW.play)).toBeTruthy();
      expect(slider().value).toBe('24');
      expect(said()).toBe(roundSaid(copy, 24));
      wait(60_000);
      expect(slider().value).toBe('24');
    });

    it('caseReviewDialog_playFromTheLastRound_startsAgainFromTheLineUp', () => {
      open();
      press('End');
      fireEvent.click(button(REVIEW.play));
      expect(slider().value).toBe('0');
      expect(playing()).toBe(true);
      untilItMoves();
      expect(slider().value).toBe('1');
    });

    it('caseReviewDialog_aWholePlayThrough_visitsEveryRoundOnceAndEndsOnTheLast', () => {
      open();
      press('End');
      fireEvent.click(button(REVIEW.play));
      const seen = [slider().value];
      for (let turn = 0; turn < 60 && playing(); turn += 1) {
        untilItMoves(1_000);
        if (slider().value !== seen.at(-1)) seen.push(slider().value);
      }
      expect(seen).toEqual(Array.from({ length: 25 }, (_, column) => String(column)));
      expect(playing()).toBe(false);
    });

    it('caseReviewDialog_pause_staysOnTheRoundItIsOnAndSaysIt', () => {
      const { copy } = open();
      press('Home');
      fireEvent.click(button(REVIEW.play));
      untilItMoves();
      fireEvent.click(button(REVIEW.pause));
      expect(playing()).toBe(false);
      expect(slider().value).toBe('2');
      expect(said()).toBe(roundSaid(copy, 2));
      wait(60_000);
      expect(slider().value).toBe('2');
    });

    it('caseReviewDialog_spaceOnTheSlider_playsAndPauses', () => {
      open();
      press('Home');
      press(' ');
      expect(playing()).toBe(true);
      expect(slider().value).toBe('1');
      untilItMoves();
      expect(slider().value).toBe('2');
      press(' ');
      expect(playing()).toBe(false);
      wait(60_000);
      expect(slider().value).toBe('2');
    });

    it('caseReviewDialog_spaceOnAButton_isLeftToThatButton', () => {
      open();
      const buttons = [button(REVIEW.next), button(REVIEW.previous), button(REVIEW.back), cards()[0]];
      expect(buttons.map((on) => press(' ', on))).toEqual([true, true, true, true]);
      expect(playing()).toBe(false);
      expect(slider().value).toBe('20');
    });

    it('caseReviewDialog_spaceOnThePlayButton_isNotCountedTwice', () => {
      open();
      expect(press(' ', button(REVIEW.play))).toBe(true);
      expect(playing()).toBe(false);
    });

    it.each([
      ['anArrowKeyOnTheSlider', () => press('ArrowRight'), '2'],
      ['aPageKeyOnTheSlider', () => press('PageUp'), '9'],
      ['theNextButton', () => fireEvent.click(button(REVIEW.next)), '2'],
      ['thePreviousButton', () => fireEvent.click(button(REVIEW.previous)), '0'],
      ['aTurningPoint', () => fireEvent.click(cards()[1]), '12'],
      ['aSliderMovedByAScreenReader', () => goTo(5), '5'],
      ['aPressOnTheTimeline', () => fireEvent.pointerDown(slider(), { pointerId: 1, button: 0 }), '0'],
    ] as const)('caseReviewDialog_%sWhilePlaying_stopsThePlayback', (_name, move, lands) => {
      open();
      press('Home');
      fireEvent.click(button(REVIEW.play));
      expect(slider().value).toBe('1');
      move();
      expect(playing()).toBe(false);
      expect(slider().value).toBe(lands);
      wait(60_000);
      expect(slider().value).toBe(lands);
    });

    it('caseReviewDialog_withReducedMotion_holdsEachPlainRoundLonger', () => {
      open();
      press('Home');
      fireEvent.click(button(REVIEW.play));
      const moving = untilItMoves();
      cleanup();
      installMedia(wantsLessMotion);
      open();
      press('Home');
      fireEvent.click(button(REVIEW.play));
      expect(slider().value).toBe('1');
      expect(untilItMoves()).toBeGreaterThan(moving);
      expect(slider().value).toBe('2');
    });

    it('caseReviewDialog_withReducedMotion_stillLingersLongestOnATurningPoint', () => {
      installMedia(wantsLessMotion);
      open();
      goTo(7);
      fireEvent.click(button(REVIEW.play));
      const plain = untilItMoves();
      expect(slider().value).toBe('9');
      expect(untilItMoves()).toBeGreaterThan(plain);
      expect(slider().value).toBe('10');
    });
  });

  describe('closing', () => {
    it('caseReviewDialog_theBackButton_closesTheDialogAndTellsItsOwnerOnce', () => {
      open();
      const dialog = screen.getByRole<HTMLDialogElement>('dialog');
      const back = button(REVIEW.back);
      expect(back.textContent).toBe(REVIEW.page);
      fireEvent.click(back);
      expect(dialog.open).toBe(false);
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('caseReviewDialog_closedByTheBrowser_tellsItsOwnerOnce', () => {
      open();
      const dialog = screen.getByRole<HTMLDialogElement>('dialog');
      act(() => dialog.close());
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('caseReviewDialog_untilItIsClosed_doesNotTellItsOwner', () => {
      open();
      press('End');
      fireEvent.click(button(REVIEW.play));
      wait(60_000);
      fireEvent.click(cards()[0]);
      expect(onClose).not.toHaveBeenCalled();
    });

    it('caseReviewDialog_insideAnotherDialog_keepsItsCloseToItself', () => {
      const outer = vi.fn();
      const file = fileOf(CASE_REVIEW_DEMO);
      settle(file);
      render(
        <dialog open onClose={outer}>
          {sheet(file)}
        </dialog>
      );
      fireEvent.click(button(REVIEW.back));
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(outer).not.toHaveBeenCalled();
    });

    it('caseReviewDialog_onceClosed_givesFocusBackToWhatOpenedIt', () => {
      const file = fileOf(CASE_REVIEW_DEMO);
      settle(file);
      render(<Desk file={file} />);
      const opener = button('Open the file');
      opener.focus();
      fireEvent.click(opener);
      expect(document.activeElement).toBe(slider());
      fireEvent.click(button(REVIEW.back));
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(document.activeElement).toBe(opener);
    });

    it('caseReviewDialog_takenAwayAfterTheFocusMoved_stillGivesFocusBackToWhatOpenedIt', () => {
      const file = fileOf(CASE_REVIEW_DEMO);
      settle(file);
      render(<Desk file={file} />);
      const opener = button('Open the file');
      opener.focus();
      fireEvent.click(opener);
      cards()[2].focus();
      act(() => screen.getByRole<HTMLDialogElement>('dialog').close());
      expect(document.activeElement).toBe(opener);
    });
  });

  describe('the net', () => {
    const net = () => within(screen.getByRole('region', { name: CHART.title }));
    const readout = () => net().getAllByRole('paragraph')[0].textContent;

    it('caseReviewDialog_theReadout_followsTheRoundOnShow', () => {
      open();
      expect(readout()).toBe(`Round 20 of 24${CHART.lamps} 1${CHART.gap} one stop`);
      press('Home');
      expect(readout()).toBe(`${REVIEW.lineUp}${CHART.lamps} 13${CHART.gap} 3 stops`);
      goTo(2);
      expect(readout()).toBe(`Round 2 of 24${CHART.lamps} 114${CHART.gap} 3 stops`);
    });

    it('caseReviewDialog_steppingByKeyboardWhileTheMouseRestsOnTheTimeline_readsOutTheRoundOnShow', () => {
      vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 100, width: 250 } as DOMRect);
      open();
      fireEvent.pointerMove(slider(), { pointerId: 1, pointerType: 'mouse', clientX: 155 });
      expect(readout()).toMatch(/^Round 5 of 24/);
      press('ArrowRight');
      expect(slider().value).toBe('21');
      expect(readout()).toMatch(/^Round 21 of 24/);
    });

    it.each(GAMES)('caseReviewDialog_%s_tabulatesEveryRoundForAReaderWhoCannotSeeTheChart', (_name, game, rounds) => {
      const { copy } = open(game);
      const table = within(screen.getByRole('table', { name: CHART.title }));
      const rows = table.getAllByRole('row').slice(1);
      expect(rows).toHaveLength(rounds + 1);
      expect(rows.map((row) => within(row).getByRole('rowheader').textContent)).toEqual(
        copy.rounds.map(({ name }) => name)
      );
      expect(rows.map((row) => within(row).getAllByRole('cell').length)).toEqual(rows.map(() => 3));
    });

    it('caseReviewDialog_draggingAlongTheTimeline_goesToTheRoundUnderThePointer', () => {
      vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 100, width: 250 } as DOMRect);
      const { copy } = open();
      fireEvent.pointerDown(slider(), { pointerId: 1, button: 0, clientX: 145 });
      expect(slider().value).toBe('4');
      fireEvent.pointerMove(slider(), { pointerId: 1, clientX: 225 });
      expect(slider().value).toBe('12');
      expect(current()).toEqual([false, true, false, false, false]);
      expect(said()).toBe(pointSaid(copy, 1));
      fireEvent.pointerUp(slider(), { pointerId: 1, clientX: 225 });
      fireEvent.pointerMove(slider(), { pointerId: 1, clientX: 115 });
      expect(slider().value).toBe('12');
    });
  });

  describe('for the record', () => {
    const credits = () => within(screen.getByRole('region', { name: REVIEW.credits })).getAllByRole('listitem');

    it.each(GAMES)('caseReviewDialog_%s_creditsEveryPlayerWithATitleAndALine', (_name, game) => {
      const { copy } = open(game);
      expect(copy.record.map(({ name }) => name)).toEqual(CAST);
      expect(credits().map((credit) => credit.textContent)).toEqual(
        copy.record.map(({ title, name, text }) => `${title}${name}${text}`)
      );
    });

    it('caseReviewDialog_aCredit_setsTheNameApartFromItsTitleAndLine', () => {
      const { copy } = open();
      const [fugitive, first] = credits();
      expect(within(fugitive).getByText('Mr. X')).toBeTruthy();
      expect(within(fugitive).getByText(copy.record[0].title)).toBeTruthy();
      expect(within(fugitive).getByText(copy.record[0].text)).toBeTruthy();
      expect(within(first).getByText('Ada')).toBeTruthy();
      expect(within(first).getByText(copy.record[1].title)).toBeTruthy();
      expect(within(first).getByText(copy.record[1].text)).toBeTruthy();
    });

    it('caseReviewDialog_theCreditsAndTurningPoints_areLandmarksOfTheirOwn', () => {
      open();
      expect(screen.getByRole('heading', { level: 3, name: REVIEW.credits })).toBeTruthy();
      expect(screen.getByRole('heading', { level: 3, name: REVIEW.moments })).toBeTruthy();
    });
  });

  describe('in another world', () => {
    it.each([
      ['aWizardingTheme', 'harry-potter', 'Apparition, Time-Turner', 'Invisibility Cloak', 'Bellatrix'],
      ['aDollTheme', 'barbie', 'Pink Convertible, Glam Dash', 'Disguise', 'Dazzle'],
    ] as const)(
      'caseReviewDialog_%s_usesItsNamesForTicketsAndTheFugitive',
      (_name, theme, double, secret, fugitive) => {
        const { copy } = open(CASE_REVIEW_DEMO, { theme });
        const heading = () => screen.getByRole('heading', { level: 3, name: /^Round \d+ of 24/ });
        expect(within(heading()).getByText(double)).toBeTruthy();
        goTo(9);
        expect(within(heading()).getByText(secret)).toBeTruthy();
        expect(within(map()).getByText(new RegExp(`^${fugitive}, `))).toBeTruthy();
        expect(within(map()).getByText(/^Ada, /)).toBeTruthy();
        expect(screen.getByText(`Where ${fugitive} really was`)).toBeTruthy();
        expect(screen.getByText(copy.belief).textContent).toContain(fugitive);
        expect(slider().getAttribute('aria-valuetext')).toContain(`${fugitive} showed the ${secret} ticket`);
        expect(within(screen.getByRole('table', { name: CHART.title })).getAllByText(secret)).toHaveLength(5);
        expect(screen.queryByText(/Mr\. X/)).toBeNull();
      }
    );
  });

  describe('the map', () => {
    it('caseReviewDialog_theMap_isOnePictureDescribedByTheRoundOnShow', () => {
      const { copy } = open();
      expect(screen.getByRole('img', { name: REVIEW.map, description: copy.rounds[20].text })).toBeTruthy();
      press('ArrowRight');
      expect(screen.getByRole('img', { name: REVIEW.map, description: copy.rounds[21].text })).toBeTruthy();
      expect(screen.queryByRole('img', { name: REVIEW.map, description: copy.rounds[20].text })).toBeNull();
    });

    it('caseReviewDialog_theMap_namesEveryPieceAndTheStopItStandsOn', () => {
      open();
      expect(pieces()).toEqual(
        [...standingOn([146, 121, 122, 124, 123, 163]), `Ada, set out from ${stopLabel(122, 'classic')}`].sort()
      );
      expect(within(map()).getByText('Mr. X, Puddle Street #146').tagName).toBe('title');
      expect(within(map()).getByText('Ada, Topiary Row #121').tagName).toBe('title');
    });

    it.each(GAMES)('caseReviewDialog_%s_linesEveryoneUpWhereTheySetOutAndEndsWhereTheyStopped', (_name, game) => {
      const { state } = open(game);
      press('Home');
      expect(pieces()).toEqual(standingOn(game.starts));
      press('End');
      expect(pieces()).toEqual(standingOn(state.players.map(({ position }) => position)));
    });

    it.each([
      ['theDemo', CASE_REVIEW_DEMO, [9, 20, 24]],
      ['aLateArrest', FULL_ARREST, [14, 20]],
      ['aStrandedSquad', FULL_STRANDED, [5, 11, 23]],
      ['aQuickArrest', QUICK_ARREST, [8]],
      ['aQuickCorner', QUICK_CORNERED, [4, 9]],
      ['aQuickEscape', QUICK_ESCAPE, [6, 7, 9, 12]],
    ] as const)('caseReviewDialog_%s_drawsAMarkOnlyOnTheRoundsWhoseTurningPointHasOne', (_name, game, rounds) => {
      const { review } = open(game);
      const columns = Array.from({ length: review.rounds.length + 1 }, (_, column) => column);
      const withMark = columns.filter((column) => {
        goTo(column);
        return marked();
      });
      expect(withMark).toEqual(rounds);
    });

    it('caseReviewDialog_onAWideScreen_showsTheWholeBoardInEveryRound', () => {
      open();
      expect(frame()).toBe(WHOLE_BOARD);
      expect(ALL_NODE_IDS.filter((stop) => !shown().holds(stop))).toEqual([]);
      press('Home');
      wait(AFTER_THE_GLIDE_MS);
      expect(ALL_NODE_IDS.filter((stop) => !shown().holds(stop))).toEqual([]);
    });

    it('caseReviewDialog_onAPhone_closesInOnTheRoundOnShow', () => {
      stage = PHONE;
      open();
      expect([146, 163, 122].filter((stop) => !shown().holds(stop))).toEqual([]);
      expect(shown().holds(117)).toBe(false);
      expect(shown().width).toBeLessThan(600);
    });

    it('caseReviewDialog_onAPhone_followsTheChaseFromRoundToRound', () => {
      stage = PHONE;
      open();
      goTo(3);
      wait(AFTER_THE_GLIDE_MS);
      expect(shown().holds(118)).toBe(true);
      expect(shown().holds(146)).toBe(false);
      goTo(2);
      wait(AFTER_THE_GLIDE_MS);
      expect(ALL_NODE_IDS.filter((stop) => !shown().holds(stop))).toEqual([]);
    });

    it('caseReviewDialog_onAPhone_makesRoomForTheFarEndOfAMark', () => {
      stage = PHONE;
      open(CASE_REVIEW_DEMO, { rewrite: (copy) => ({ ...copy, opening: 0 }) });
      expect(slider().value).toBe('9');
      expect(shown().holds(153)).toBe(true);
      expect(shown().holds(159)).toBe(false);
      cleanup();
      open(CASE_REVIEW_DEMO, {
        rewrite: (copy, { steps }) => {
          const step = steps.findIndex(
            ({ round, mover, from }) => round === 9 && mover === 'detective3' && from === 159
          );
          return { ...copy, opening: 0, points: [{ ...copy.points[0], step }, ...copy.points.slice(1)] };
        },
      });
      expect(slider().value).toBe('9');
      expect(marked()).toBe(true);
      expect([153, 159].filter((stop) => !shown().holds(stop))).toEqual([]);
    });

    it('caseReviewDialog_aLargeStageInANarrowWindow_stillShowsTheWholeBoard', () => {
      installMedia(isNarrow);
      open();
      expect(frame()).toBe(WHOLE_BOARD);
    });

    it('caseReviewDialog_onALaptop_followsTheActionToo', () => {
      stage = LAPTOP;
      open();
      expect(frame()).not.toBe(WHOLE_BOARD);
      goTo(3);
      wait(AFTER_THE_GLIDE_MS);
      expect([118, 117].filter((stop) => !shown().holds(stop))).toEqual([]);
      expect(shown().holds(146)).toBe(false);
      expect(shown().width / shown().height).toBeCloseTo(LAPTOP.width / LAPTOP.height);
    });

    it('caseReviewDialog_beforeTheStageHasASize_drawsNoMapYet', () => {
      stage = UNMEASURED;
      open();
      expect(screen.queryByRole('img', { name: REVIEW.map })).toBeNull();
      expect(slider().value).toBe('20');
      resizeStage(PHONE);
      expect([146, 163, 122].filter((stop) => !shown().holds(stop))).toEqual([]);
      expect(shown().holds(117)).toBe(false);
    });

    it('caseReviewDialog_whenTheStageChangesSize_framesTheSameRoundAnew', () => {
      open();
      goTo(3);
      expect(frame()).toBe(WHOLE_BOARD);
      resizeStage(LAPTOP);
      const onALaptop = frame();
      expect(onALaptop).not.toBe(WHOLE_BOARD);
      expect(slider().value).toBe('3');
      resizeStage(PHONE);
      expect(frame()?.width).toBeLessThan(onALaptop?.width ?? 0);
      expect(slider().value).toBe('3');
      wait(AFTER_THE_GLIDE_MS);
      expect(shown().holds(118)).toBe(true);
      expect(shown().holds(146)).toBe(false);
      resizeStage(DESKTOP);
      expect(frame()).toBe(WHOLE_BOARD);
      expect(slider().value).toBe('3');
    });

    it('caseReviewDialog_whenTheStageIsHiddenOrKeepsItsSize_leavesTheFrameAlone', () => {
      stage = PHONE;
      open();
      const before = frame();
      resizeStage(PHONE);
      expect(frame()).toBe(before);
      resizeStage(UNMEASURED);
      expect(frame()).toBe(before);
      expect(map()).toBeTruthy();
    });

    it('caseReviewDialog_aRideNotTaken_showsAGhostWhereThatDetectiveSetOutAndInksTheMarkInTheirColour', () => {
      open();
      expect(slider().value).toBe('20');
      const ghost = within(map()).getByText(`Ada, set out from ${stopLabel(122, 'classic')}`).parentElement;
      expect(ghost?.getAttribute('data-ghost')).toBe('true');
      expect(ghost?.getAttribute('data-seat')).toBe('detective1');
      expect(inks()).toEqual(['', inkOf('detective1')]);
      press('Home');
      press('PageUp');
      expect(slider().value).toBe('9');
      expect(ghosts()).toEqual([`Bram, set out from ${stopLabel(140, 'classic')}`]);
      expect(inks()).toEqual(['', inkOf('detective2')]);
    });

    it('caseReviewDialog_aMeasuredGap_hasAMarkInTheDetectivesColourAndNoGhost', () => {
      open();
      press('End');
      expect(ghosts()).toEqual([]);
      expect(inks()).toEqual(['', inkOf('detective2')]);
      press('ArrowLeft');
      expect(marked()).toBe(false);
      expect(ghosts()).toEqual([]);
    });
  });

  describe('moving the map', () => {
    const recentre = () => screen.queryByRole('button', { name: REVIEW.recentre });
    const finger = (clientX: number, clientY: number) => ({ pointerId: 1, button: 0, clientX, clientY });
    const drag = (dx: number, dy = 0) => {
      fireEvent.pointerDown(map(), finger(100, 100));
      fireEvent.pointerMove(map(), finger(100 + dx, 100 + dy));
      fireEvent.pointerUp(map(), finger(100 + dx, 100 + dy));
    };

    beforeEach(() => {
      stage = PHONE;
    });

    it('caseReviewDialog_untilTheMapIsMoved_offersNoWayBack', () => {
      open();
      expect(recentre()).toBeNull();
      fireEvent.pointerMove(map(), finger(300, 300));
      expect(recentre()).toBeNull();
    });

    it.each([
      ['aPressThatStaysPut', 0, 0, false],
      ['aPressThatSlipsALittle', 7, 0, false],
      ['aDragOfEightPixelsAcross', 8, 0, true],
      ['aDragOfEightPixelsUp', 0, -8, true],
      ['aLongDrag', 60, 80, true],
    ])('caseReviewDialog_%s_offersAWayBackOnlyIfTheMapMoved', (_name, dx, dy, offered) => {
      open();
      drag(dx, dy);
      expect(recentre() !== null).toBe(offered);
    });

    it('caseReviewDialog_aPointerPassingOverAfterAPress_doesNotCountAsADrag', () => {
      open();
      drag(0);
      fireEvent.pointerMove(map(), finger(300, 300));
      expect(recentre()).toBeNull();
    });

    it('caseReviewDialog_aWheelOnTheMap_offersAWayBack', () => {
      open();
      fireEvent.wheel(map(), { deltaY: 120 });
      expect(recentre()).toBeTruthy();
    });

    it('caseReviewDialog_recentring_glidesBackToTheRoundAndTakesTheButtonAway', () => {
      open();
      const before = map().getAttribute('viewBox');
      const given = frame();
      fireEvent.wheel(map(), { deltaY: 300 });
      wait(AFTER_THE_GLIDE_MS);
      expect(map().getAttribute('viewBox')).not.toBe(before);
      button(REVIEW.recentre).focus();
      fireEvent.click(button(REVIEW.recentre));
      expect(recentre()).toBeNull();
      expect(document.activeElement).toBe(slider());
      expect(frame()).toEqual(given);
      expect(frame()).not.toBe(given);
      wait(AFTER_THE_GLIDE_MS);
      expect(map().getAttribute('viewBox')).toBe(before);
      expect(slider().value).toBe('20');
    });

    it('caseReviewDialog_movingTheMapAgainAfterRecentring_canBeUndoneAgain', () => {
      open();
      drag(60);
      fireEvent.click(button(REVIEW.recentre));
      const second = frame();
      drag(60);
      fireEvent.click(button(REVIEW.recentre));
      expect(recentre()).toBeNull();
      expect(frame()).toEqual(second);
      expect(frame()).not.toBe(second);
    });

    it.each([
      ['lettingGoOfTheMap', fireEvent.pointerUp],
      ['aPressTheBrowserCancels', fireEvent.pointerCancel],
    ] as const)('caseReviewDialog_%s_givesTheSliderTheKeyboardBack', (_name, end) => {
      open();
      button(REVIEW.next).focus();
      fireEvent.pointerDown(map(), finger(100, 100));
      expect(document.activeElement).not.toBe(slider());
      end(map(), finger(100, 100));
      expect(document.activeElement).toBe(slider());
    });

    it('caseReviewDialog_lettingGoOfTheRecentreButton_leavesTheFocusOnIt', () => {
      open();
      drag(60);
      const back = button(REVIEW.recentre);
      back.focus();
      fireEvent.pointerDown(back, finger(100, 100));
      fireEvent.pointerUp(back, finger(100, 100));
      expect(document.activeElement).toBe(back);
    });

    it('caseReviewDialog_steppingToARoundWithAnotherFrame_takesTheButtonAway', () => {
      open();
      drag(60);
      const given = frame();
      press('ArrowRight');
      expect(frame()).toBe(given);
      expect(recentre()).toBeTruthy();
      press('ArrowRight');
      expect(frame()).not.toBe(given);
      expect(recentre()).toBeNull();
    });

    it('caseReviewDialog_steppingAwayAndBackAfterMovingTheMap_centresTheMapAgain', () => {
      open();
      const before = map().getAttribute('viewBox');
      drag(60);
      goTo(3);
      wait(AFTER_THE_GLIDE_MS);
      goTo(20);
      wait(AFTER_THE_GLIDE_MS);
      expect(map().getAttribute('viewBox')).toBe(before);
      expect(map().style.transform).toBe('');
    });

    it('caseReviewDialog_steppingAwayAndBackAfterMovingTheMap_offersNoWayBack', () => {
      open();
      drag(60);
      goTo(3);
      goTo(20);
      expect(recentre()).toBeNull();
    });

    it('caseReviewDialog_aResizeAfterMovingTheWholeBoard_centresTheMapAgain', () => {
      stage = DESKTOP;
      open();
      drag(60);
      expect(map().style.transform).not.toBe('');
      resizeStage({ width: DESKTOP.width - 100, height: DESKTOP.height });
      expect(frame()).toBe(WHOLE_BOARD);
      expect(map().style.transform).toBe('');
      expect(ALL_NODE_IDS.filter((stop) => !shown().holds(stop))).toEqual([]);
    });

    it('caseReviewDialog_aResizeAfterMovingTheWholeBoard_offersNoWayBack', () => {
      stage = DESKTOP;
      open();
      drag(60);
      resizeStage({ width: DESKTOP.width - 100, height: DESKTOP.height });
      expect(recentre()).toBeNull();
    });
  });

  describe('bringing the current card into view', () => {
    const PANEL = { top: 40, height: 300 };
    const PINNED_HEIGHT = 110;
    const FIRST_CARD = 200;
    const CARD_PITCH = 120;
    const NOWHERE = { top: 0, bottom: 0, height: 0 };

    const panel = () => screen.getByRole('article');
    const cardBox = (card: number) => cards()[card].parentElement?.getBoundingClientRect() ?? NOWHERE;
    const box = (top: number, height: number) => ({ top, bottom: top + height, height }) as DOMRect;

    /** A closed dialog lays nothing out, so a card measured before showModal would be nowhere. */
    function layOut({ sticky, cardHeight = 100 }: { sticky: boolean; cardHeight?: number }) {
      const style = document.createElement('style');
      style.textContent = `.review-round { position: ${sticky ? 'sticky' : 'static'} }`;
      document.head.append(style);
      onTestFinished(() => style.remove());
      const laidOut = (element: Element) => element.closest('dialog')?.open === true;
      vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
        if (!laidOut(this)) return box(0, 0);
        if (this.tagName === 'ARTICLE') return box(PANEL.top, PANEL.height);
        const scrolled = this.closest('article')?.scrollTop ?? 0;
        const index = [...(this.parentElement?.children ?? [])].indexOf(this);
        return box(PANEL.top + FIRST_CARD + index * CARD_PITCH - scrolled, cardHeight);
      });
      vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
        return laidOut(this) ? PINNED_HEIGHT : 0;
      });
    }

    it.each([
      ['UnderThePinnedRound', true, PANEL.top + PINNED_HEIGHT],
      ['InThePanel', false, PANEL.top],
    ] as const)('caseReviewDialog_theCardItOpensOn_isWhollyInView%s', (_name, sticky, limit) => {
      layOut({ sticky });
      open();
      expect(current()).toEqual([false, false, true, false, false]);
      expect(panel().scrollTop).toBe(240);
      expect(cardBox(2).bottom).toBe(PANEL.top + PANEL.height);
      expect(cardBox(2).top).toBeGreaterThanOrEqual(limit);
    });

    it.each([
      ['UnderThePinnedRound', true, PANEL.top + PINNED_HEIGHT],
      ['InThePanel', false, PANEL.top],
    ] as const)('caseReviewDialog_aCardAboveTheView_isScrolledDownToItsTop%s', (_name, sticky, limit) => {
      layOut({ sticky });
      open();
      fireEvent.click(cards()[0]);
      expect(cardBox(0).top).toBe(limit);
    });

    it.each([
      ['UnderThePinnedRound', true],
      ['InThePanel', false],
    ] as const)('caseReviewDialog_aCardBelowTheView_isScrolledUpToItsBottom%s', (_name, sticky) => {
      layOut({ sticky });
      open();
      fireEvent.click(cards()[4]);
      expect(cardBox(4).bottom).toBe(PANEL.top + PANEL.height);
    });

    it('caseReviewDialog_aCardBehindThePinnedRound_countsAsOutOfView', () => {
      layOut({ sticky: true });
      open();
      expect(cardBox(1).top).toBe(120);
      fireEvent.click(cards()[1]);
      expect(cardBox(1).top).toBe(PANEL.top + PINNED_HEIGHT);
    });

    it('caseReviewDialog_aCardAlreadyInView_leavesThePanelWhereItIs', () => {
      layOut({ sticky: false });
      open();
      fireEvent.click(cards()[1]);
      expect(panel().scrollTop).toBe(240);
    });

    it.each([
      ['UnderThePinnedRound', true, PANEL.top + PINNED_HEIGHT],
      ['InThePanel', false, PANEL.top],
    ] as const)('caseReviewDialog_aCardTallerThanTheRoom_isShownFromItsTop%s', (_name, sticky, limit) => {
      layOut({ sticky, cardHeight: 320 });
      open();
      expect(cardBox(2).top).toBe(limit);
    });

    it.each([
      ['returnsThePanelToItsTop', false, 0],
      ['leavesThePanelUnderThePinnedRoundAlone', true, 240],
    ] as const)('caseReviewDialog_aRoundWithoutACard_%s', (_name, sticky, scrollTop) => {
      layOut({ sticky });
      open();
      expect(panel().scrollTop).toBe(240);
      press('ArrowLeft');
      expect(current()).not.toContain(true);
      expect(panel().scrollTop).toBe(scrollTop);
    });

    it('caseReviewDialog_theCurrentCard_isCentredInARowOfCards', () => {
      stage = PHONE;
      vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(250);
      vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (this: HTMLElement) {
        return [...(this.parentElement?.children ?? [])].indexOf(this) * 260;
      });
      open();
      const row = within(screen.getByRole('region', { name: REVIEW.moments })).getByRole('list');
      expect(row.scrollLeft).toBe(2 * 260 - (PHONE.width - 250) / 2);
      fireEvent.click(cards()[4]);
      expect(row.scrollLeft).toBe(4 * 260 - (PHONE.width - 250) / 2);
    });
  });

  describe('other endings', () => {
    it('caseReviewDialog_whenMrXWasCaught_endsOnTheArrestWithTheCaptorOnHisStop', () => {
      const { copy } = open(FULL_ARREST);
      press('End');
      expect(slider().getAttribute('aria-valuetext')).toMatch(/Edie made the arrest\.$/);
      expect(within(map()).getByText('Edie, Puddle Street #146')).toBeTruthy();
      expect(within(map()).getByText('Mr. X, Puddle Street #146')).toBeTruthy();
      expect(marked()).toBe(false);
      expect(copy.points.at(-1)?.kind).toBe('caught');
      expect(current().at(-1)).toBe(true);
    });

    it('caseReviewDialog_whenMrXWasCaught_readsTheLastGapAsTheArrest', () => {
      open(QUICK_ARREST);
      press('End');
      const table = within(screen.getByRole('table', { name: CHART.title }));
      const last = table.getAllByRole('row').at(-1);
      expect(last?.textContent).toBe(`Round 9 of 9Bus2${REVIEW.arrest}`);
    });

    it('caseReviewDialog_afterAQuickGame_marksItsOwnSightings', () => {
      open(QUICK_ESCAPE);
      const table = within(screen.getByRole('table', { name: CHART.title }));
      expect(table.getAllByRole('rowheader', { name: /, a sighting$/ }).map((header) => header.textContent)).toEqual([
        'Round 2 of 12, a sighting',
        'Round 4 of 12, a sighting',
        'Round 7 of 12, a sighting',
        'Round 10 of 12, a sighting',
        'Round 12 of 12, a sighting',
      ]);
    });
  });
});
