import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { RULES } from '@yard/shared-utils';
import { createRef } from 'react';
import { buildCaseReview } from '../core/case-review';
import { CHART, REVIEW, writeReviewCopy } from '../core/case-review-copy';
import { CASE_REVIEW_DEMO, finishedState, type RecordedGame } from '../core/case-review-demo';
import { getTheme, type ThemeName } from '../core/theme-registry';
import { FULL_ARREST, FULL_STRANDED, QUICK_ARREST, QUICK_CORNERED, QUICK_ESCAPE } from '../test/recorded-games';
import { columnOfRound, columnsOf } from './case-review-layout';
import { CaseReviewTimeline } from './case-review-timeline';

const GAMES: readonly (readonly [string, RecordedGame, number])[] = [
  ['theDemo', CASE_REVIEW_DEMO, 24],
  ['aLateArrest', FULL_ARREST, 22],
  ['aStrandedSquad', FULL_STRANDED, 23],
  ['aQuickArrest', QUICK_ARREST, 9],
  ['aQuickCorner', QUICK_CORNERED, 9],
  ['aQuickEscape', QUICK_ESCAPE, 12],
];
const TRACK = { left: 100, width: 250 };

const onSeek = vi.fn();

function strip(
  game: RecordedGame = CASE_REVIEW_DEMO,
  at = 20,
  themeId: ThemeName = 'classic',
  flagged?: readonly number[]
) {
  const state = finishedState(game, game.length === 'quick' ? 'quick-review' : 'review');
  const review = buildCaseReview(state.moves, state.players, RULES[game.length]);
  if (!review) throw new Error('this recorded game has a review');
  const theme = getTheme(themeId);
  const copy = writeReviewCopy(review, { channel: state.channel, players: state.players, theme });
  const columns = columnsOf(review);
  const spots = flagged ?? copy.points.map(({ step }) => columnOfRound(columns, review.steps[step].round));
  const sliderRef = createRef<HTMLInputElement>();
  const timeline = (column: number, playing = false) => (
    <CaseReviewTimeline
      columns={columns}
      at={column}
      spots={spots}
      theme={theme}
      copy={copy}
      playing={playing}
      sliderRef={sliderRef}
      onSeek={onSeek}
    />
  );
  const { rerender } = render(timeline(at));
  return { copy, columns, sliderRef, show: (column: number, playing?: boolean) => rerender(timeline(column, playing)) };
}

const slider = () => screen.getByRole<HTMLInputElement>('slider', { name: REVIEW.round });
const net = () => within(screen.getByRole('region', { name: CHART.title }));
const readout = () => net().getAllByRole('paragraph')[0].textContent;
const peeking = () => net().getAllByRole('paragraph')[0].getAttribute('data-peeking');
const ticks = () => net().getAllByRole('listitem', { hidden: true });
const ticksWith = (attribute: string, value = 'true') =>
  ticks().flatMap((tick, column) => (tick.getAttribute(attribute) === value ? [column] : []));
const table = () => within(screen.getByRole('table', { name: CHART.title }));
const rows = () =>
  table()
    .getAllByRole('row')
    .slice(1)
    .map((row) => [
      within(row).getByRole('rowheader').textContent,
      ...within(row)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ]);
const pointer = (clientX: number, more: PointerEventInit = {}) => ({ pointerId: 1, button: 0, clientX, ...more });

describe('CaseReviewTimeline', () => {
  beforeEach(() => {
    onSeek.mockReset();
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(TRACK as DOMRect);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  describe('the slider', () => {
    it.each(GAMES)('caseReviewTimeline_%s_runsFromTheLineUpToTheLastRound', (_name, game, rounds) => {
      strip(game, 1);
      expect(slider().type).toBe('range');
      expect(slider().min).toBe('0');
      expect(slider().max).toBe(String(rounds));
      expect(slider().step).toBe('1');
      expect(slider().value).toBe('1');
    });

    it('caseReviewTimeline_theSlider_sitsOnTheRoundOnShowAndSaysWhatHappenedInIt', () => {
      const { copy, show } = strip(CASE_REVIEW_DEMO, 9);
      expect(slider().value).toBe('9');
      expect(slider().getAttribute('aria-valuetext')).toBe(`${copy.rounds[9].name}. ${copy.rounds[9].text}`);
      expect(slider().getAttribute('aria-valuetext')).toMatch(
        /^Round 9 of 24\. Mr\. X showed the Secret ticket and took the Taxi to Bank\./
      );
      show(0);
      expect(slider().value).toBe('0');
      expect(slider().getAttribute('aria-valuetext')).toBe(`${REVIEW.lineUp}. ${copy.rounds[0].text}`);
    });

    it('caseReviewTimeline_theSliderWhilePlaying_saysTheRoundsNameAloneAndTheRestOncePaused', () => {
      const { copy, show } = strip(CASE_REVIEW_DEMO, 9);
      show(10, true);
      expect(slider().getAttribute('aria-valuetext')).toBe('Round 10 of 24');
      show(11, true);
      expect(slider().getAttribute('aria-valuetext')).toBe('Round 11 of 24');
      show(11, false);
      expect(slider().getAttribute('aria-valuetext')).toBe(`Round 11 of 24. ${copy.rounds[11].text}`);
    });

    it('caseReviewTimeline_theSlider_isDescribedByTheSummaryOfTheChase', () => {
      const { copy } = strip();
      expect(screen.getByRole('slider', { name: REVIEW.round, description: copy.timeline })).toBe(slider());
    });

    it('caseReviewTimeline_theSlider_isTheOneItsOwnerWasPromised', () => {
      const { sliderRef } = strip();
      expect(sliderRef.current).toBe(slider());
    });

    it('caseReviewTimeline_aSliderMovedByAScreenReader_asksForThatRoundAsANumber', () => {
      strip();
      fireEvent.change(slider(), { target: { value: '18' } });
      expect(onSeek.mock.calls).toEqual([[18]]);
    });

    it('caseReviewTimeline_untilSomebodyMovesIt_asksForNothing', () => {
      const { show } = strip();
      show(3);
      expect(onSeek).not.toHaveBeenCalled();
    });
  });

  describe('the readout', () => {
    it('caseReviewTimeline_theReadout_showsTheRoundItsLampsAndTheNearestDetective', () => {
      const { show } = strip(CASE_REVIEW_DEMO, 20);
      expect(readout()).toBe('Round 20 of 24Lamps lit 1Nearest detective one stop');
      show(12);
      expect(readout()).toBe('Round 12 of 24Lamps lit 61Nearest detective 3 stops');
      show(0);
      expect(readout()).toBe('The line-upLamps lit 13Nearest detective 3 stops');
    });

    it('caseReviewTimeline_theReadoutOfAnArrest_saysSoInsteadOfADistance', () => {
      strip(FULL_ARREST, 22);
      expect(readout()).toBe(`Round 22 of 22${CHART.lamps} 1${CHART.gap} ${REVIEW.arrest}`);
    });

    it('caseReviewTimeline_aMouseOverTheTrack_readsOutThatRoundWithoutAskingForIt', () => {
      strip(CASE_REVIEW_DEMO, 20);
      fireEvent.pointerMove(slider(), pointer(155, { pointerType: 'mouse' }));
      expect(readout()).toBe('Round 5 of 24Lamps lit 10Nearest detective one stop');
      expect(slider().value).toBe('20');
      expect(onSeek).not.toHaveBeenCalled();
    });

    it('caseReviewTimeline_aMouseMovingAlongTheTrack_readsOutEachRoundItPasses', () => {
      strip(CASE_REVIEW_DEMO, 20);
      const passed = [105, 125, 345].map((clientX) => {
        fireEvent.pointerMove(slider(), pointer(clientX, { pointerType: 'mouse' }));
        return readout();
      });
      expect(passed).toEqual([
        'The line-upLamps lit 13Nearest detective 3 stops',
        'Round 2 of 24Lamps lit 114Nearest detective 3 stops',
        'Round 24 of 24, a sightingLamps lit 1Nearest detective 2 stops',
      ]);
    });

    it('caseReviewTimeline_whenTheMouseLeaves_goesBackToTheRoundOnShow', () => {
      strip(CASE_REVIEW_DEMO, 20);
      fireEvent.pointerMove(slider(), pointer(155, { pointerType: 'mouse' }));
      fireEvent.pointerLeave(slider(), pointer(155, { pointerType: 'mouse' }));
      expect(readout()).toBe('Round 20 of 24Lamps lit 1Nearest detective one stop');
    });

    it('caseReviewTimeline_aPenOrFingerOverTheTrackWithoutPressing_readsOutNothingElse', () => {
      strip(CASE_REVIEW_DEMO, 20);
      fireEvent.pointerMove(slider(), pointer(155, { pointerType: 'touch' }));
      fireEvent.pointerMove(slider(), pointer(155, { pointerType: 'pen' }));
      expect(readout()).toBe('Round 20 of 24Lamps lit 1Nearest detective one stop');
      expect(onSeek).not.toHaveBeenCalled();
    });
  });

  describe('looking around with the mouse', () => {
    const hover = (clientX: number) => fireEvent.pointerMove(slider(), pointer(clientX, { pointerType: 'mouse' }));

    it('caseReviewTimeline_aMouseOverTheTrack_marksTheTickItReadsOut', () => {
      strip(CASE_REVIEW_DEMO, 20);
      expect(peeking()).toBe('false');
      expect(ticksWith('data-peeked')).toEqual([]);
      hover(155);
      expect(peeking()).toBe('true');
      expect(ticksWith('data-peeked')).toEqual([5]);
      hover(225);
      expect(ticksWith('data-peeked')).toEqual([12]);
      fireEvent.pointerLeave(slider(), pointer(225, { pointerType: 'mouse' }));
      expect(peeking()).toBe('false');
      expect(ticksWith('data-peeked')).toEqual([]);
    });

    it('caseReviewTimeline_aStepWhileTheMouseRestsOnAnotherRound_readsOutTheRoundOnShow', () => {
      const { show } = strip(CASE_REVIEW_DEMO, 20);
      hover(155);
      expect(readout()).toMatch(/^Round 5 of 24/);
      show(21);
      expect(readout()).toMatch(/^Round 21 of 24/);
      expect(peeking()).toBe('false');
      expect(ticksWith('data-peeked')).toEqual([]);
    });

    it('caseReviewTimeline_theMouseMovingAgainAfterAStep_readsOutTheRoundUnderItAgain', () => {
      const { show } = strip(CASE_REVIEW_DEMO, 20);
      hover(155);
      show(21);
      hover(156);
      expect(readout()).toMatch(/^Round 5 of 24/);
      expect(peeking()).toBe('true');
      expect(ticksWith('data-peeked')).toEqual([5]);
    });

    it('caseReviewTimeline_aStepAwayAndBackWhileTheMouseRests_readsOutTheRoundOnShow', () => {
      const { show } = strip(CASE_REVIEW_DEMO, 20);
      hover(155);
      show(21);
      show(20);
      expect(readout()).toMatch(/^Round 20 of 24/);
    });
  });

  describe('scrubbing', () => {
    it('caseReviewTimeline_aPressOnTheTrack_asksForTheRoundUnderThePointer', () => {
      strip();
      expect(fireEvent.pointerDown(slider(), pointer(145))).toBe(false);
      expect(onSeek.mock.calls).toEqual([[4]]);
    });

    it('caseReviewTimeline_aPressOnTheTrack_keepsThePointerSoTheDragCanLeaveTheTrack', () => {
      const capture = vi.spyOn(Element.prototype, 'setPointerCapture');
      strip();
      fireEvent.pointerDown(slider(), pointer(145));
      expect(capture.mock.calls).toEqual([[1]]);
    });

    it('caseReviewTimeline_aPressOnTheTrack_givesTheSliderTheKeyboard', () => {
      strip();
      expect(document.activeElement).not.toBe(slider());
      fireEvent.pointerDown(slider(), pointer(145));
      expect(document.activeElement).toBe(slider());
    });

    it('caseReviewTimeline_aDragAlongTheTrack_asksForEveryRoundItPassesUntilItIsLetGo', () => {
      strip();
      fireEvent.pointerDown(slider(), pointer(145));
      fireEvent.pointerMove(slider(), pointer(225));
      fireEvent.pointerMove(slider(), pointer(305));
      fireEvent.pointerUp(slider(), pointer(305));
      fireEvent.pointerMove(slider(), pointer(115));
      expect(onSeek.mock.calls).toEqual([[4], [12], [20]]);
    });

    it('caseReviewTimeline_aDragPastEitherEndOfTheTrack_staysOnTheLineUpOrTheLastRound', () => {
      strip();
      fireEvent.pointerDown(slider(), pointer(145));
      fireEvent.pointerMove(slider(), pointer(-500));
      fireEvent.pointerMove(slider(), pointer(5000));
      expect(onSeek.mock.calls).toEqual([[4], [0], [24]]);
    });

    it('caseReviewTimeline_aDragTheBrowserCancels_isOver', () => {
      strip();
      fireEvent.pointerDown(slider(), pointer(145));
      fireEvent.pointerCancel(slider(), pointer(145));
      fireEvent.pointerMove(slider(), pointer(305));
      expect(onSeek.mock.calls).toEqual([[4]]);
    });

    it('caseReviewTimeline_aPressWithAnotherMouseButton_isIgnored', () => {
      strip();
      const capture = vi.spyOn(Element.prototype, 'setPointerCapture');
      expect(fireEvent.pointerDown(slider(), pointer(145, { button: 2 }))).toBe(true);
      fireEvent.pointerMove(slider(), pointer(305));
      expect(onSeek).not.toHaveBeenCalled();
      expect(capture).not.toHaveBeenCalled();
      expect(document.activeElement).not.toBe(slider());
    });

    it('caseReviewTimeline_aPressAfterLookingAround_putsTheReadoutBackOnTheRoundOnShow', () => {
      strip(CASE_REVIEW_DEMO, 20);
      fireEvent.pointerMove(slider(), pointer(155, { pointerType: 'mouse' }));
      fireEvent.pointerDown(slider(), pointer(155, { pointerType: 'mouse' }));
      expect(readout()).toBe('Round 20 of 24Lamps lit 1Nearest detective one stop');
      fireEvent.pointerMove(slider(), pointer(165, { pointerType: 'mouse' }));
      expect(readout()).toBe('Round 20 of 24Lamps lit 1Nearest detective one stop');
      expect(onSeek.mock.calls).toEqual([[5], [6]]);
    });

    it('caseReviewTimeline_aShortGame_spreadsItsFewerRoundsOverTheSameTrack', () => {
      strip(QUICK_ARREST, 1);
      fireEvent.pointerDown(slider(), pointer(100));
      fireEvent.pointerMove(slider(), pointer(224));
      fireEvent.pointerMove(slider(), pointer(226));
      fireEvent.pointerMove(slider(), pointer(349));
      expect(onSeek.mock.calls).toEqual([[0], [4], [5], [9]]);
    });
  });

  describe('the table', () => {
    it('caseReviewTimeline_theTable_isNamedLikeTheChartAndHeadedByWhatItCounts', () => {
      strip();
      expect(
        table()
          .getAllByRole('columnheader')
          .map((header) => header.textContent)
      ).toEqual([REVIEW.round, REVIEW.ticket, CHART.lamps, CHART.gap]);
    });

    it('caseReviewTimeline_theTable_isHiddenByAWrapperAndNotByAClassOfItsOwn', () => {
      strip();
      const hidden = screen.getByRole('table', { name: CHART.title });
      expect(hidden.hasAttribute('class')).toBe(false);
      expect(hidden.parentElement?.tagName).toBe('DIV');
      expect(hidden.parentElement?.className).toBe('visually-hidden');
    });

    it.each(GAMES)('caseReviewTimeline_%s_hasARowForTheLineUpAndForEveryRound', (_name, game, rounds) => {
      const { copy } = strip(game, 0);
      expect(rows()).toHaveLength(rounds + 1);
      expect(rows().map(([name, , lamps, gap]) => [name, lamps, gap])).toEqual(
        copy.rounds.map(({ name, lamps, gap }) => [name, lamps, gap])
      );
    });

    it('caseReviewTimeline_theDemo_tabulatesTheTicketTheLampsAndTheGapOfEachRound', () => {
      strip();
      const told = rows();
      expect(told[0]).toEqual(['The line-up', '', '13', '3 stops']);
      expect(told[1]).toEqual(['Round 1 of 24', 'Secret', '63', '3 stops']);
      expect(told[2]).toEqual(['Round 2 of 24', 'Taxi', '114', '3 stops']);
      expect(told[3]).toEqual(['Round 3 of 24, a sighting', 'Taxi', '1', 'one stop']);
      expect(told[6]).toEqual(['Round 6 of 24', 'Bus', '6', 'one stop']);
      expect(told[7]).toEqual(['Round 7 of 24', 'Bus, Double', '15', 'one stop']);
      expect(told[8]).toEqual(['Round 8 of 24, a sighting', 'Taxi, Double', '1', 'one stop']);
      expect(told[10]).toEqual(['Round 10 of 24', 'Secret', '8', '2 stops']);
      expect(told[24]).toEqual(['Round 24 of 24, a sighting', 'Taxi', '1', '2 stops']);
    });

    it('caseReviewTimeline_theTable_doesNotDependOnTheRoundOnShow', () => {
      const { show } = strip(CASE_REVIEW_DEMO, 20);
      const before = rows();
      show(3);
      expect(rows()).toEqual(before);
    });

    it.each([
      ['ALateArrest', FULL_ARREST, ['Round 22 of 22', 'Taxi', '1', REVIEW.arrest]],
      ['AQuickArrest', QUICK_ARREST, ['Round 9 of 9', 'Bus', '2', REVIEW.arrest]],
    ] as const)('caseReviewTimeline_theLastRowOf%s_saysSoInsteadOfADistance', (_name, game, row) => {
      strip(game, 0);
      expect(rows().at(-1)).toEqual(row);
      expect(rows().filter(([, , , gap]) => gap === REVIEW.arrest)).toHaveLength(1);
    });

    it('caseReviewTimeline_aRideOnTheRiver_isTabulatedAsTheSecretTicketTheSquadSaw', () => {
      strip(FULL_ARREST);
      expect(rows()[7]).toEqual(['Round 7 of 22', 'Secret', '35', '2 stops']);
    });

    it.each([
      ['theClassicTheme', 'classic', 'Secret', 'Taxi', 'Bus', 'Double'],
      ['aWizardingTheme', 'harry-potter', 'Invisibility Cloak', 'Apparition', 'Knight Bus', 'Time-Turner'],
      ['aDollTheme', 'barbie', 'Disguise', 'Pink Convertible', 'Dream Camper', 'Glam Dash'],
    ] as const)('caseReviewTimeline_%s_namesTheTicketsItsOwnWay', (_name, theme, secret, taxi, bus, double) => {
      strip(CASE_REVIEW_DEMO, 20, theme);
      const tickets = rows().map(([, ticket]) => ticket);
      expect(tickets.slice(0, 10)).toEqual([
        '',
        secret,
        taxi,
        taxi,
        secret,
        taxi,
        bus,
        `${bus}, ${double}`,
        `${taxi}, ${double}`,
        secret,
      ]);
      expect(new Set(tickets)).toEqual(new Set(['', secret, taxi, bus, `${bus}, ${double}`, `${taxi}, ${double}`]));
    });
  });

  describe('the drawn chart', () => {
    const inked = () =>
      ticks().map((tick) =>
        within(tick)
          .queryAllByText(/./)
          .map((part) => part.textContent)
      );

    it('caseReviewTimeline_theDrawnChart_isLeftOutForAReaderWhoHasTheTable', () => {
      strip();
      expect(net().queryAllByRole('list')).toEqual([]);
      expect(net().queryAllByRole('listitem')).toEqual([]);
      expect(net().getAllByRole('table')).toHaveLength(1);
    });

    it.each(GAMES)('caseReviewTimeline_%s_drawsATickForTheLineUpAndForEveryRound', (_name, game, rounds) => {
      strip(game, 0);
      expect(ticks()).toHaveLength(rounds + 1);
    });

    it('caseReviewTimeline_theTicks_areNumberedByRoundAndTheLineUpIsNot', () => {
      strip();
      const drawn = inked();
      expect(drawn[0]).toEqual([]);
      expect(drawn.slice(1).map((parts) => parts.at(-1))).toEqual(
        Array.from({ length: 24 }, (_, round) => String(round + 1))
      );
    });

    it('caseReviewTimeline_aTurningPoint_isFlaggedWithItsNumberOnTheTickOfItsRound', () => {
      strip();
      const drawn = inked();
      expect([drawn[9], drawn[12], drawn[20], drawn[21], drawn[24]]).toEqual([
        ['1', '9'],
        ['2', '12'],
        ['3', '20'],
        ['4', '21'],
        ['5', '24'],
      ]);
      expect([drawn[1], drawn[10], drawn[13], drawn[22], drawn[23]]).toEqual([['1'], ['10'], ['13'], ['22'], ['23']]);
    });

    it('caseReviewTimeline_twoTurningPointsInOneRound_areBothFlaggedOnItsTick', () => {
      strip(CASE_REVIEW_DEMO, 20, 'classic', [9, 12, 20, 24, 24]);
      const drawn = inked();
      expect(drawn[24]).toEqual(['4', '5', '24']);
      expect(drawn[21]).toEqual(['21']);
    });

    it('caseReviewTimeline_theFirstHalfOfADouble_isDrawnAsTwoMovesOnOneTicket', () => {
      strip();
      const drawn = inked();
      expect([drawn[7], drawn[8]]).toEqual([['×2', '7'], ['8']]);
      expect([drawn[19], drawn[20]]).toEqual([
        ['×2', '19'],
        ['3', '20'],
      ]);
      expect(drawn.filter((parts) => parts.includes('×2'))).toHaveLength(2);
      expect(ticksWith('data-double', 'first')).toEqual([7, 19]);
      expect(ticksWith('data-double', 'second')).toEqual([8, 20]);
    });

    it.each([
      ['theDemo', CASE_REVIEW_DEMO, [3, 8, 13, 18, 24]],
      ['aQuickEscape', QUICK_ESCAPE, [2, 4, 7, 10, 12]],
    ] as const)('caseReviewTimeline_%s_marksTheRoundsInWhichMrXWasSeen', (_name, game, rounds) => {
      strip(game, 0);
      expect(ticksWith('data-sighting')).toEqual(rounds);
    });

    it('caseReviewTimeline_theTickOfTheRoundOnShow_isCurrentAndTheLaterOnesAreStillAhead', () => {
      const { show } = strip(CASE_REVIEW_DEMO, 20);
      expect(ticksWith('data-current')).toEqual([20]);
      expect(ticksWith('data-ahead')).toEqual([21, 22, 23, 24]);
      show(0);
      expect(ticksWith('data-current')).toEqual([0]);
      expect(ticksWith('data-ahead')).toEqual(Array.from({ length: 24 }, (_, round) => round + 1));
      show(24);
      expect(ticksWith('data-current')).toEqual([24]);
      expect(ticksWith('data-ahead')).toEqual([]);
    });

    it('caseReviewTimeline_aMouseOverTheTrack_doesNotMoveTheCurrentTick', () => {
      strip(CASE_REVIEW_DEMO, 20);
      fireEvent.pointerMove(slider(), pointer(155, { pointerType: 'mouse' }));
      expect(ticksWith('data-current')).toEqual([20]);
    });
  });
});
