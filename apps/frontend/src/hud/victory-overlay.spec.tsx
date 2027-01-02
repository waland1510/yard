import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { channelFor, type GameState, type RoleType, RULES, rulesFor } from '@yard/shared-utils';
import { buildCaseReview } from '../core/case-review';
import { writeReviewCopy } from '../core/case-review-copy';
import {
  CASE_REVIEW_DEMO,
  CASE_REVIEW_DEMO_CHANNEL,
  caseReviewDemoState,
  finishedState,
  type RecordedGame,
} from '../core/case-review-demo';
import { SEATS } from '../core/challenge';
import { type ChaseScore, createChaseScore } from '../core/chase-score';
import { getawayDemoState } from '../core/getaway-demo';
import { MIDNIGHT } from '../core/midnight';
import { getTheme, type ThemeName } from '../core/theme-registry';
import { useCareerStore } from '../stores/career-store';
import { gameNote, noteGame } from '../stores/challenge-store';
import { useGameStateStore } from '../stores/game-state-store';
import { useMedalStore } from '../stores/medal-store';
import { rememberAttempt } from '../stores/midnight-attempt';
import { useRunnerStore } from '../stores/runner-store';
import { corneredGame } from '../test/cornered-game';
import { installDialog } from '../test/dialog';
import { beforeTheLastMove, openFilm, openFrontPage, renderFrontPage, seeTheLastMove } from '../test/end-screen';
import { installMatchMedia } from '../test/match-media';
import { FULL_ARREST, FULL_STRANDED, QUICK_ARREST, QUICK_CORNERED, QUICK_ESCAPE } from '../test/recorded-games';
import { paintFrontPage } from './front-page';
import { VictoryOverlay } from './victory-overlay';

const navigate = vi.fn();
vi.mock('react-router-dom', () => ({ useNavigate: () => navigate }));
vi.mock('./front-page', () => ({ paintFrontPage: vi.fn() }));
vi.mock('../core/chase-score', () => ({ createChaseScore: vi.fn() }));
vi.mock('../three/getaway-film', () => ({
  createGetawayFilm: vi.fn(() => ({ still: () => null, dispose: vi.fn() })),
}));
vi.mock('../core/case-review', async (original) => {
  const actual = await original<typeof import('../core/case-review')>();
  return { ...actual, buildCaseReview: vi.fn(actual.buildCaseReview) };
});
vi.mock('../core/case-review-copy', async (original) => {
  const actual = await original<typeof import('../core/case-review-copy')>();
  return { ...actual, writeReviewCopy: vi.fn(actual.writeReviewCopy) };
});

const savedGames = () => JSON.parse(window.localStorage.getItem('yard-career') ?? '[]');

function finish(channel: string, role: RoleType, theme: ThemeName = 'classic') {
  act(() => {
    useGameStateStore.getState().reset();
    useGameStateStore.getState().applyServerState({ ...getawayDemoState(), channel, theme });
    useRunnerStore.setState({ myRole: role, myName: 'Val' });
  });
  return renderFrontPage();
}

describe('VictoryOverlay career', () => {
  beforeEach(() => {
    useGameStateStore.getState().reset();
    installMatchMedia(true);
    window.localStorage.clear();
    useCareerStore.setState({ games: [], pin: null });
    useMedalStore.setState({ won: [] });
  });

  it('victoryOverlay_duringTheCampaign_checksTheObjectiveAndResumesAfterAReload', () => {
    const start = (i: number, channel: string, game: RecordedGame) => {
      rememberAttempt(MIDNIGHT[i], channel);
      useGameStateStore.getState().reset();
      useGameStateStore.getState().applyServerState({ ...finishedState(game, channel), theme: 'classic' });
      useRunnerStore.setState({ myRole: 'detective1', myName: 'Ada' });
      return render(<VictoryOverlay />);
    };
    const first = start(0, 'quick-easy-first', QUICK_ARREST);
    expect(savedGames()).toMatchObject([{ midnight: 1 }]);
    expect(screen.getByText(/locker 13/)).toBeTruthy();
    openFrontPage();
    fireEvent.click(screen.getByRole('button', { name: 'Next chapter' }));
    expect(navigate).toHaveBeenCalledWith('/', { state: { campaign: 2 } });
    first.unmount();
    const failed = start(1, 'quick-easy-tube', QUICK_ARREST);
    expect(screen.getByText(/Ticket limit exceeded/)).toBeTruthy();
    expect(savedGames()[1].won).toBe(true);
    expect(savedGames()[1].midnight).toBeUndefined();
    fireEvent.click(screen.getByRole('button', { name: 'Retry chapter' }));
    expect(navigate).toHaveBeenLastCalledWith('/', { state: { campaign: 2 } });
    failed.unmount();
    const passed = start(1, 'quick-easy-clean', QUICK_CORNERED);
    expect(screen.getByRole('button', { name: /Wear pin · The Lamplighter/ })).toBeTruthy();
    expect(savedGames()[2].midnight).toBe(2);
    passed.unmount();
    start(1, 'quick-easy-clean', QUICK_CORNERED);
    expect(screen.getByText(/brass key/)).toBeTruthy();
    expect(screen.queryByText(/Pin unlocked/)).toBeNull();
    expect(savedGames()).toHaveLength(3);
  });

  it('victoryOverlay_atTowerBridge_awardsTheCoatOnlyForTheFinalArrest', () => {
    const prior = MIDNIGHT.slice(0, -1).map((c) => ({
      channel: channelFor(String(c.number), RULES[c.length], c.difficulty),
      side: c.role === 'culprit' ? 'fugitive' : 'detective',
      won: true,
      rounds: 12,
      points: 50,
      theme: 'classic',
      midnight: c.number,
    }));
    window.localStorage.setItem('yard-career', JSON.stringify(prior));
    const channel = 'hard-tower';
    rememberAttempt(MIDNIGHT[7], channel);
    useGameStateStore.getState().applyServerState({ ...finishedState(FULL_ARREST, channel), theme: 'classic' });
    useRunnerStore.setState({ myRole: 'detective1', myName: 'Ada' });
    render(<VictoryOverlay />);
    expect(savedGames().at(-1)).toMatchObject({ midnight: 8, won: true });
    expect(screen.getByText(/Case closed/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /The Clockmaker · Wear it/ }));
    expect(screen.getByRole('button', { name: /The Clockmaker · In use/ })).toBeTruthy();
  });

  it('victoryOverlay_afterAFirstWorldWin_offersThePinBeforeTheFilmAndOnlyOnce', () => {
    useGameStateStore.getState().applyServerState({ ...getawayDemoState(), channel: 'first', theme: 'toronto' });
    useRunnerStore.setState({ myRole: 'culprit', myName: 'Val' });
    const view = render(<VictoryOverlay />);
    expect(savedGames()).toMatchObject([{ theme: 'toronto', side: 'fugitive', won: true }]);
    fireEvent.click(screen.getByRole('button', { name: 'Wear pin · Toronto' }));
    openFrontPage();
    expect(screen.getByRole('button', { name: 'Remove pin · Toronto' })).toBeTruthy();
    view.unmount();
    finish('first', 'culprit', 'toronto');
    expect(screen.queryByText(/Pin unlocked/)).toBeNull();
    expect(savedGames()).toHaveLength(1);
  });

  it('victoryOverlay_whenWatching_doesNotCreditTheSpectator', () => {
    useGameStateStore.getState().applyServerState({ ...getawayDemoState(), channel: 'view', theme: 'toronto' });
    useRunnerStore.setState({ myRole: null });
    render(<VictoryOverlay />);
    expect(screen.queryByText(/Pin unlocked/)).toBeNull();
    expect(savedGames()).toEqual([]);
  });

  it('victoryOverlay_onAPromotionAsTheFugitive_showsThePosterAndItsReward', () => {
    finish('real1', 'culprit');
    const promotion = within(screen.getByRole('region', { name: 'Promotion' }));
    expect(promotion.getByText('Fare Dodger')).toBeTruthy();
    expect(promotion.getAllByText('£50').length).toBeGreaterThan(0);
    expect(savedGames()).toHaveLength(1);
  });

  it('victoryOverlay_whenAGameLiftsADetective_stampsTheWarrantCard', () => {
    finish('real1', 'detective4').unmount();
    finish('real2', 'detective4');
    const promotion = within(screen.getByRole('region', { name: 'Promotion' }));
    expect(promotion.getByText('Detective Constable')).toBeTruthy();
    expect(promotion.getByText('Val')).toBeTruthy();
    expect(promotion.getByText('Promoted')).toBeTruthy();
  });

  it('victoryOverlay_withoutAPromotion_showsTheWayToTheNextRank', () => {
    finish('real1', 'detective4');
    const career = within(screen.getByRole('region', { name: 'Your career' }));
    expect(career.getByText('Constable')).toBeTruthy();
    expect(career.getByText(/to Detective Constable$/)).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Promotion' })).toBeNull();
  });

  it('victoryOverlay_shownAgainForTheSameGame_repeatsThePromotionButCountsOnce', () => {
    finish('real1', 'culprit').unmount();
    const once = savedGames();
    finish('real1', 'culprit');
    expect(screen.getByText('Fare Dodger')).toBeTruthy();
    expect(savedGames()).toEqual(once);
  });

  it('victoryOverlay_onTheCaseReviewDemoAsMrX_knowsTheStartsAndSavesNothing', () => {
    act(() => {
      useGameStateStore.getState().reset();
      useGameStateStore.getState().applyServerState(caseReviewDemoState());
      useRunnerStore.setState({ myRole: 'culprit', myName: 'Val' });
    });
    renderFrontPage();
    expect(screen.getByRole('dialog', { name: /^Mr\. X vanishes/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Challenge a friend' })).toBeTruthy();
    expect(window.localStorage.getItem('yard-career')).toBeNull();
    expect(window.localStorage.getItem('yard-challenges')).toBeNull();
  });

  it('victoryOverlay_onADemoGame_showsTheResultButSavesNothing', () => {
    finish('mock-getaway', 'culprit');
    expect(screen.getByText('Fare Dodger')).toBeTruthy();
    expect(window.localStorage.getItem('yard-career')).toBeNull();
    expect(window.localStorage.getItem('yard-medals')).toBeNull();
    expect(useCareerStore.getState().games).toEqual([]);
  });

  it('victoryOverlay_withDamagedCareerData_stillShowsTheEnding', () => {
    window.localStorage.setItem('yard-career', '{"broken"');
    finish('real1', 'culprit');
    expect(screen.getByText('Fare Dodger')).toBeTruthy();
    expect(savedGames()).toHaveLength(1);
  });

  it('victoryOverlay_inAnotherWorld_usesItsOwnTitles', () => {
    finish('real1', 'culprit', 'harry-potter');
    expect(screen.getByText('Broom Thief')).toBeTruthy();
    expect(screen.getAllByText('50 Galleons').length).toBeGreaterThan(0);
  });
});

describe('VictoryOverlay when Mr. X is cornered', () => {
  const corner = (channel: string, role: RoleType) => {
    installMatchMedia(true);
    window.localStorage.clear();
    useCareerStore.setState({ games: [] });
    useMedalStore.setState({ won: [] });
    act(() => {
      useGameStateStore.getState().reset();
      const demo = getawayDemoState();
      const game = corneredGame({ detective4: 'Ada', detective2: 'Bram' });
      useGameStateStore.getState().applyServerState({ ...demo, ...game, channel, currentTurn: 'culprit' });
      useRunnerStore.setState({ myRole: role, myName: 'Val' });
    });
    return renderFrontPage();
  };

  it.each(['real1', 'quick-1'])('victoryOverlay_forMrXIn %s _isALossWithItsOwnHeadline', (channel) => {
    corner(channel, 'culprit');
    expect(screen.getByRole('dialog', { name: 'Cornered! Mr. X has nowhere to run' })).toBeTruthy();
    expect(screen.getByText('Cornered!')).toBeTruthy();
    expect(savedGames()).toMatchObject([{ side: 'fugitive', won: false, rounds: 2 }]);
  });

  it('victoryOverlay_forAnyDetective_isAnArrest', () => {
    corner('real1', 'detective5');
    expect(savedGames()).toMatchObject([{ side: 'detective', won: true, rounds: 2 }]);
    expect(useMedalStore.getState().won).toContain('team-effort');
    expect(useMedalStore.getState().won).not.toContain('gotcha');
  });
});

describe('VictoryOverlay challenge', () => {
  const STARTS = [13, 26, 29, 34, 50, 53];
  const writeText = vi.fn();
  beforeEach(() => {
    installMatchMedia(true);
    window.localStorage.clear();
    writeText.mockReset().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { ...window.navigator, share: undefined, clipboard: { writeText } });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('victoryOverlay_beforeTheFirstMove_notesWhereEveryoneStarts', () => {
    const demo = getawayDemoState();
    const dealt = { ...demo.players[0], taxiTickets: 9 };
    const players = SEATS.map((role, i) => ({ ...dealt, id: i + 1, role, position: STARTS[i] }));
    act(() => {
      useGameStateStore.getState().reset();
      useGameStateStore
        .getState()
        .applyServerState({ ...demo, channel: 'real1', players, moves: [], status: 'active' });
    });
    render(<VictoryOverlay />);
    expect(gameNote('real1').starts).toEqual(STARTS);
  });

  it('victoryOverlay_asMrX_copiesALinkToTheSameStart', async () => {
    noteGame('real1', { starts: STARTS });
    finish('real1', 'culprit');
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Challenge a friend' })));
    expect(writeText.mock.calls[0][0]).toMatch(/got clean away.*\/challenge\?from=Val&rounds=24&at=13-26-29-34-50-53$/);
    expect(screen.getByRole('status').textContent).toContain('copied');
  });

  it('victoryOverlay_afterAQuickGame_keepsTheLengthInTheLinkAndTheNextGame', async () => {
    const demo = getawayDemoState();
    noteGame('quick-1', { starts: STARTS });
    act(() => {
      useGameStateStore.getState().reset();
      const moves = demo.moves.slice(0, 11 * 6 + 1);
      useGameStateStore.getState().applyServerState({ ...demo, moves, channel: 'quick-1' });
      useRunnerStore.setState({ myRole: 'culprit', myName: 'Val' });
    });
    renderFrontPage();
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Challenge a friend' })));
    expect(writeText.mock.calls[0][0]).toMatch(/clean away.*rounds=12&at=13-26-29-34-50-53&length=quick$/);
    fireEvent.click(screen.getByRole('button', { name: 'New game' }));
    expect(navigate).toHaveBeenCalledWith('/', {
      state: { action: 'setup', theme: 'classic', role: 'culprit', length: 'quick', difficulty: 'normal' },
    });
  });

  it('victoryOverlay_afterAHardGame_offersTheSameDifficultyNext', () => {
    act(() => {
      useGameStateStore.getState().reset();
      useGameStateStore.getState().applyServerState({ ...getawayDemoState(), channel: 'hard-abc12' });
      useRunnerStore.setState({ myRole: 'culprit', myName: 'Val' });
    });
    renderFrontPage();
    fireEvent.click(screen.getByRole('button', { name: 'New game' }));
    expect(navigate).toHaveBeenCalledWith('/', {
      state: { action: 'setup', theme: 'classic', role: 'culprit', length: 'full', difficulty: 'hard' },
    });
  });

  it('victoryOverlay_afterAChallenge_comparesBothEscapes', () => {
    noteGame('real1', { starts: STARTS, rival: { from: 'Ada', rounds: 12 } });
    finish('real1', 'culprit');
    expect(screen.getByText('You outlasted Ada by 12 rounds')).toBeTruthy();
    expect(screen.getByRole('img', { name: /Ada caught in round 12/ })).toBeTruthy();
  });

  it.each([
    ['a detective', 'detective4', true],
    ['Mr. X when the start is unknown', 'culprit', false],
  ] as const)('victoryOverlay_for %s_offersNoChallenge', (_, role, known) => {
    if (known) noteGame('real1', { starts: STARTS });
    finish('real1', role);
    expect(screen.queryByRole('button', { name: 'Challenge a friend' })).toBeNull();
  });
});

describe('VictoryOverlay reconstruction', () => {
  const ACTIONS = [
    'Share the front page',
    'Challenge a friend',
    'Reconstruct the chase',
    'Watch the getaway',
    'New game',
  ];
  const WITHOUT_A_CHALLENGE = ACTIONS.filter((name) => name !== 'Challenge a friend');
  const DEMO_HOOK = 'Round 20: there for the taking';
  const LINE_UP = [26, 29, 50, 53, 91, 94];
  const CAUGHT_IN_ROUND_ONE = '0t15 1b15';
  const CAUGHT_IN_ROUND_TWO = '0t15 1t16 2t37 3t69 4t105 5t93 0t5 1t5';
  const SET_OUT = 'set out from ';
  const WIDE_STAGE = { width: 1000, height: 700 };
  const PHONE_STAGE = { width: 360, height: 300 };
  const WHOLE_BOARD = { width: 1230, height: 880 };
  const CLOSE_UP = 0.95;
  const scores: ChaseScore[] = [];
  const stage = { ...WIDE_STAGE };
  const watchers = new Set<StageWatcher>();

  class StageWatcher implements ResizeObserver {
    constructor(private readonly changed: ResizeObserverCallback) {}
    observe() {
      watchers.add(this);
    }
    unobserve() {
      watchers.delete(this);
    }
    disconnect() {
      watchers.delete(this);
    }
    report() {
      this.changed([], this);
    }
  }
  const resizeStage = (to: typeof stage) => {
    Object.assign(stage, to);
    act(() => {
      for (const watcher of [...watchers]) watcher.report();
    });
  };
  const unitsPerPixel = (map: HTMLElement) => Number(map.getAttribute('viewBox')?.split(' ')[2]) / stage.width;
  const wholeBoardOn = ({ width, height }: typeof stage) =>
    Math.max(WHOLE_BOARD.width / width, WHOLE_BOARD.height / height);

  const seat = (game: GameState, role: RoleType, theme: ThemeName = 'classic') => {
    act(() => {
      useGameStateStore.getState().reset();
      useGameStateStore.getState().applyServerState({ ...game, theme });
      useRunnerStore.setState({ myRole: role, myName: 'Val' });
    });
  };
  const show = (...game: Parameters<typeof seat>) => {
    seat(...game);
    return renderFrontPage();
  };
  const showTheFilm = (...game: Parameters<typeof seat>) => {
    seat(...game);
    const view = render(<VictoryOverlay />);
    openFilm();
    return view;
  };
  const reviewOf = ({ moves, players, channel }: GameState) => buildCaseReview(moves, players, rulesFor(channel));
  const rewritten = (game: RecordedGame, ride: string, as: string): RecordedGame => ({
    ...game,
    log: game.log.replace(ride, as),
  });
  const calledOffAfter = (rounds: number, game: RecordedGame): RecordedGame => ({
    ...game,
    log: game.log.trim().split('\n').slice(0, rounds).join('\n'),
  });
  const actions = () =>
    screen
      .getAllByRole('button', { name: new RegExp(`^(${ACTIONS.join('|')})$`) })
      .map(({ textContent }) => ACTIONS.find((name) => textContent?.startsWith(name)));
  const opener = () => screen.getByRole('button', { name: 'Reconstruct the chase' });
  const hook = () => within(opener()).getByText(/^Round \d+: \S/).textContent ?? '';
  const reconstruction = () => screen.queryByRole('dialog', { name: 'The Reconstruction' });
  const slider = () => screen.getByRole('slider', { name: 'Round' });
  const reading = () => slider().getAttribute('aria-valuetext');
  const turningPoints = (which?: { current: true }) =>
    within(screen.getByRole('region', { name: 'Turning points' })).getAllByRole('button', which);
  const strong = (part: HTMLElement) => within(part).getByRole('strong').textContent;
  const openFile = () => {
    const promised = hook();
    fireEvent.click(opener());
    const pieces = within(screen.getByRole('img', { name: 'Map of the chase' }))
      .getAllByText(/^[^,]+, \S/)
      .map(({ textContent }) => (textContent ?? '').split(', '));
    return {
      hook: promised,
      titles: turningPoints().map(strong),
      credited: within(screen.getByRole('region', { name: 'For the record' }))
        .getAllByRole('listitem')
        .map(strong),
      onTheMap: pieces.filter(([, where]) => !where.startsWith(SET_OUT)).map(([name]) => name),
      setOut: pieces.filter(([, where]) => where.startsWith(SET_OUT)).map(([name]) => name),
      text: screen.getByRole('dialog', { name: 'The Reconstruction' }).textContent,
    };
  };
  const fileRead = (role: RoleType, theme: ThemeName, game = caseReviewDemoState()) => {
    const { unmount } = show(game, role, theme);
    const file = openFile();
    unmount();
    return file;
  };
  const leaveByBack = () => fireEvent.click(screen.getByRole('button', { name: 'Back to the front page' }));
  // jsdom does not close a dialog on Escape: a browser sends `cancel` unless the key was handled, then closes.
  const leaveByEscape = () => {
    const dialog = screen.getByRole<HTMLDialogElement>('dialog', { name: 'The Reconstruction' });
    const unhandled = fireEvent.keyDown(document.activeElement ?? dialog, { key: 'Escape' });
    if (unhandled && fireEvent(dialog, new Event('cancel', { cancelable: true }))) act(() => dialog.close());
  };

  beforeEach(() => {
    installMatchMedia(true);
    installDialog();
    window.localStorage.clear();
    useCareerStore.setState({ games: [] });
    useMedalStore.setState({ won: [] });
    navigate.mockClear();
    vi.mocked(paintFrontPage).mockClear();
    scores.length = 0;
    vi.mocked(createChaseScore).mockImplementation(() => {
      const score = { setMood: vi.fn(), setTension: vi.fn(), shutter: vi.fn(), slam: vi.fn(), stop: vi.fn() };
      scores.push(score);
      return score;
    });
    vi.mocked(buildCaseReview).mockReset();
    vi.mocked(writeReviewCopy).mockReset();
    Object.assign(stage, WIDE_STAGE);
    watchers.clear();
    vi.stubGlobal('ResizeObserver', StageWatcher);
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(() => stage.width);
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockImplementation(() => stage.height);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it.each([
    ['culprit', ACTIONS],
    ['detective2', WITHOUT_A_CHALLENGE],
  ] as const)('victoryOverlay_for %s_offersTheReconstructionAfterSharingAndBeforeTheFilm', (role, offered) => {
    show(caseReviewDemoState(), role);
    expect(actions()).toEqual(offered);
    expect(screen.getByRole('button', { name: 'Reconstruct the chase', description: DEMO_HOOK })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Share the front page' }));
    expect(reconstruction()).toBeNull();
  });

  it.each([
    ['theDemoEscape', CASE_REVIEW_DEMO, CASE_REVIEW_DEMO_CHANNEL, 'detective1'],
    ['aQuickArrest', QUICK_ARREST, 'quick-1', 'detective3'],
    ['aQuickEscape', QUICK_ESCAPE, 'quick-2', 'culprit'],
    ['aQuickCorner', QUICK_CORNERED, 'quick-3', 'culprit'],
    ['aStrandedSquad', FULL_STRANDED, 'real1', 'detective4'],
    ['aLateArrest', FULL_ARREST, 'real2', 'detective5'],
  ] as const)('victoryOverlay_after %s_opensOnTheRoundAndTurningPointItsHookNames', (_name, game, channel, role) => {
    show(finishedState(game, channel), role);
    const promised = hook();
    const [, round, title] = /^Round (\d+): (.+)$/.exec(promised) ?? [];
    expect(screen.getByRole('button', { name: 'Reconstruct the chase', description: promised })).toBeTruthy();
    fireEvent.click(opener());
    expect(reading()).toMatch(new RegExp(`^Round ${round} of \\d+[.,]`));
    expect(turningPoints({ current: true }).map((point) => strong(point)?.toLowerCase())).toContain(
      title.toLowerCase()
    );
  });

  it('victoryOverlay_afterAChaseTooShortToFilm_offersNoReconstructionOfIt', () => {
    const game = finishedState({ length: 'full', starts: LINE_UP, log: CAUGHT_IN_ROUND_ONE }, 'real1');
    expect(reviewOf(game)).not.toBeNull();
    show(game, 'detective1');
    expect(actions()).toEqual(['Share the front page', 'New game']);
  });

  it('victoryOverlay_afterAChaseTooShortToFilm_neverBuildsTheReview', () => {
    show(finishedState({ length: 'full', starts: LINE_UP, log: CAUGHT_IN_ROUND_ONE }, 'real1'), 'detective1');
    expect(actions()).toEqual(['Share the front page', 'New game']);
    expect(buildCaseReview).not.toHaveBeenCalled();
    expect(writeReviewCopy).not.toHaveBeenCalled();
  });

  it('victoryOverlay_afterAChaseOfTwoRounds_offersTheReconstructionWithTheFilm', () => {
    show(finishedState({ length: 'full', starts: LINE_UP, log: CAUGHT_IN_ROUND_TWO }, 'real1'), 'detective1');
    expect(actions()).toEqual(WITHOUT_A_CHALLENGE);
  });

  it.each([
    ['aChaseCalledOffAfterFiveRounds', calledOffAfter(5, CASE_REVIEW_DEMO), 'real1'],
    ['aFirstRideFromNoStartingStop', rewritten(QUICK_ESCAPE, '0t154', '0u154'), 'quick-1'],
    ['aHiddenRideTheLampsCannotFollow', rewritten(QUICK_ESCAPE, '0t168', '0b168'), 'quick-1'],
  ] as const)('victoryOverlay_after %s_offersTheFilmButNoReconstruction', (_name, played, channel) => {
    const game = finishedState(played, channel);
    expect(reviewOf(game)).toBeNull();
    show(game, 'detective1');
    expect(actions()).toEqual(['Share the front page', 'Watch the getaway', 'New game']);
  });

  it('victoryOverlay_whileTheChaseIsStillOn_offersNoReconstructionUntilItIsOver', async () => {
    vi.useFakeTimers();
    const over = caseReviewDemoState();
    seat(beforeTheLastMove(CASE_REVIEW_DEMO, over.channel), 'culprit');
    render(<VictoryOverlay />);
    expect(screen.queryByRole('button', { name: 'Reconstruct the chase' })).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
    act(() => useGameStateStore.getState().applyServerState(over));
    await seeTheLastMove();
    openFrontPage();
    vi.useRealTimers();
    expect(opener()).toBeTruthy();
  });

  it('victoryOverlay_openingTheReconstruction_showsAModalDialogOverTheFrontPageWithTheSliderInFocus', () => {
    const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal');
    show(caseReviewDemoState(), 'detective2');
    const share = screen.getByRole('button', { name: 'Share the front page' });
    fireEvent.click(opener());
    const dialog = screen.getByRole('dialog', { name: 'The Reconstruction' });
    expect(showModal).toHaveBeenCalledOnce();
    expect(showModal.mock.contexts[0]).toBe(dialog);
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(document.activeElement).toBe(slider());
    expect(screen.getByRole('button', { name: 'Share the front page' })).toBe(share);
    expect(paintFrontPage).toHaveBeenCalledOnce();
  });

  it('victoryOverlay_openingTheReconstructionWhileTheFilmScorePlaysOut_stopsTheScore', () => {
    showTheFilm(caseReviewDemoState(), 'detective2');
    openFrontPage();
    expect(scores).toHaveLength(1);
    expect(scores[0].stop).not.toHaveBeenCalled();
    fireEvent.click(opener());
    expect(scores[0].stop).toHaveBeenCalledOnce();
    expect(reconstruction()).toBeTruthy();
  });

  it('victoryOverlay_unmountedWhileTheFilmScorePlaysOut_cancelsTheTailTimer', async () => {
    vi.useFakeTimers();
    try {
      const { unmount } = showTheFilm(caseReviewDemoState(), 'detective2');
      openFrontPage();
      expect(scores).toHaveLength(1);
      expect(scores[0].stop).not.toHaveBeenCalled();
      unmount();
      expect(scores[0].stop).toHaveBeenCalledOnce();
      await act(() => vi.advanceTimersByTimeAsync(10_000));
      expect(scores[0].stop).toHaveBeenCalledOnce();
    } finally {
      vi.useRealTimers();
    }
  });

  it.each([
    ['itsBackButton', leaveByBack],
    ['theEscapeKey', leaveByEscape],
  ] as const)('victoryOverlay_leavingTheReconstructionBy %s_returnsToTheButtonThatOpenedIt', (_way, leave) => {
    show(caseReviewDemoState(), 'detective2');
    const button = opener();
    fireEvent.click(button);
    leave();
    expect(reconstruction()).toBeNull();
    expect(screen.queryByRole('slider')).toBeNull();
    expect(document.activeElement).toBe(button);
    expect(paintFrontPage).toHaveBeenCalledOnce();
  });

  it('victoryOverlay_openedAgainAfterScrubbingAway_opensOnTheRoundItsHookNames', () => {
    show(caseReviewDemoState(), 'culprit');
    fireEvent.click(opener());
    const openedOn = reading();
    fireEvent.change(slider(), { target: { value: '3' } });
    expect(reading()).toMatch(/^Round 3 of 24/);
    leaveByBack();
    fireEvent.click(opener());
    expect(reading()).toBe(openedOn);
    expect(openedOn).toMatch(/^Round 20 of 24\./);
    expect(document.activeElement).toBe(slider());
  });

  it('victoryOverlay_whenTheNextGameGoesLiveUnderTheOpenReconstruction_takesItAway', () => {
    show(caseReviewDemoState(), 'detective2');
    fireEvent.click(opener());
    expect(screen.getByRole('img', { name: 'Map of the chase' })).toBeTruthy();
    act(() => {
      useGameStateStore.getState().reset();
      const next = finishedState({ ...CASE_REVIEW_DEMO, log: '0t116' }, 'real2');
      useGameStateStore.getState().applyServerState({ ...next, status: 'active' });
    });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('slider')).toBeNull();
    expect(screen.queryByRole('img', { name: 'Map of the chase' })).toBeNull();
  });

  it('victoryOverlay_onALateSyncOfTheSameFinishedGame_keepsTheReconstructionOnTheRoundBeingRead', () => {
    show(caseReviewDemoState(), 'detective2');
    fireEvent.click(opener());
    const held = slider();
    fireEvent.change(held, { target: { value: '0' } });
    act(() => {
      useGameStateStore.getState().applyServerState(caseReviewDemoState());
      useGameStateStore.getState().applyServerState({ ...caseReviewDemoState(), status: 'active' });
    });
    expect(slider()).toBe(held);
    expect(reading()).toMatch(/^The line-up\./);
    expect(document.activeElement).toBe(held);
    expect(paintFrontPage).toHaveBeenCalledOnce();
  });

  it('victoryOverlay_whenTheStageShrinksToAPhoneUnderTheOpenReconstruction_keepsTheRoundBeingRead', () => {
    show(caseReviewDemoState(), 'detective2');
    fireEvent.click(opener());
    const held = slider();
    fireEvent.change(held, { target: { value: '14' } });
    const read = reading();
    const map = screen.getByRole('img', { name: 'Map of the chase' });
    expect(unitsPerPixel(map)).toBeCloseTo(wholeBoardOn(WIDE_STAGE));

    resizeStage(PHONE_STAGE);
    expect(slider()).toBe(held);
    expect(reading()).toBe(read);
    expect(read).toMatch(/^Round 14 of 24/);
    expect(document.activeElement).toBe(held);
    expect(screen.getByRole('img', { name: 'Map of the chase' })).toBe(map);
    expect(unitsPerPixel(map)).toBeCloseTo(CLOSE_UP);
    expect(CLOSE_UP).toBeLessThan(0.7 * wholeBoardOn(PHONE_STAGE));

    resizeStage(WIDE_STAGE);
    expect(slider()).toBe(held);
    expect(reading()).toBe(read);
    expect(document.activeElement).toBe(held);
    expect(unitsPerPixel(map)).toBeCloseTo(wholeBoardOn(WIDE_STAGE));
    expect(paintFrontPage).toHaveBeenCalledOnce();
  });

  it.each([
    ['classic', 'Mr. X'],
    ['harry-potter', 'Bellatrix'],
    ['barbie', 'Dazzle'],
  ] as const)('victoryOverlay_theReconstructionIn %s_readsTheSameToMrXAndToADetective', (theme, fugitive) => {
    const toMrX = fileRead('culprit', theme);
    expect(fileRead('detective3', theme)).toEqual(toMrX);
    expect(toMrX.hook).toBe(DEMO_HOOK);
    expect(toMrX.titles.length).toBeGreaterThanOrEqual(3);
    expect(toMrX.titles.length).toBeLessThanOrEqual(5);
    expect(toMrX.credited).toEqual([fugitive, ...(CASE_REVIEW_DEMO.squad ?? [])]);
    expect(toMrX.onTheMap).toHaveLength(toMrX.credited.length);
    expect(toMrX.onTheMap).toEqual(expect.arrayContaining(toMrX.credited));
    expect(toMrX.setOut).toEqual(['Ada']);
  });

  it('victoryOverlay_inAThemedGame_tellsTheSameTurningPointsWithItsOwnCast', () => {
    const classic = fileRead('detective4', 'classic', getawayDemoState());
    const themed = fileRead('detective4', 'harry-potter', getawayDemoState());
    const { culprit, detectives } = getTheme('classic').characters;
    const classicCast = [culprit, ...detectives].map(({ name }) => name);
    expect(themed.titles).toEqual(classic.titles);
    expect(classic.credited).toEqual(classicCast);
    expect(themed.credited).toEqual(['Bellatrix', 'Harry', 'Hermione', 'Ron', 'Mad-Eye', 'Tonks']);
    expect(themed.onTheMap).toEqual(expect.arrayContaining(themed.credited));
    expect(themed.onTheMap).toHaveLength(themed.credited.length);
    expect(classic.setOut).toEqual([detectives[1].name]);
    expect(themed.setOut).toEqual(['Hermione']);
    expect(classicCast.filter((name) => themed.text.includes(name))).toEqual([]);
  });

  it('victoryOverlay_theSameChaseUnderAnotherGameCode_keepsItsTurningPointsButNotItsWording', () => {
    const one = fileRead('detective1', 'classic', finishedState(QUICK_ESCAPE, 'quick-1'));
    const other = fileRead('detective1', 'classic', finishedState(QUICK_ESCAPE, 'quick-2'));
    expect(other.hook).toBe(one.hook);
    expect(other.titles).toEqual(one.titles);
    expect(other.text).not.toBe(one.text);
  });

  it('victoryOverlay_watchingTheGetawayAgain_putsTheReconstructionAwayUntilTheFilmEnds', () => {
    show(caseReviewDemoState(), 'detective2');
    fireEvent.click(screen.getByRole('button', { name: 'Watch the getaway' }));
    expect(screen.getByRole('region', { name: 'The getaway film' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Reconstruct the chase' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Skip to the front page' }));
    expect(actions()).toEqual(WITHOUT_A_CHALLENGE);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Share the front page' }));
    expect(reconstruction()).toBeNull();
  });

  it('victoryOverlay_whileTheFirstFilmIsStillPlaying_buildsNoReviewUntilThePageIsReached', () => {
    showTheFilm(caseReviewDemoState(), 'detective2');
    expect(screen.getByRole('region', { name: 'The getaway film' })).toBeTruthy();
    expect(buildCaseReview).not.toHaveBeenCalled();
    expect(writeReviewCopy).not.toHaveBeenCalled();
    openFrontPage();
    expect(buildCaseReview).toHaveBeenCalledOnce();
    expect(writeReviewCopy).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: 'Reconstruct the chase', description: DEMO_HOOK })).toBeTruthy();
  });

  it.each([
    ['afterTheFirstFilm', true],
    ['afterGoingStraightToThePage', false],
  ] as const)('victoryOverlay_watchingTheGetawayAgain %s_keepsTheReviewItBuiltOnce', (_name, filmed) => {
    if (filmed) {
      showTheFilm(caseReviewDemoState(), 'detective2');
      openFrontPage();
    } else show(caseReviewDemoState(), 'detective2');
    const before = openFile();
    leaveByBack();
    expect(buildCaseReview).toHaveBeenCalledOnce();
    expect(writeReviewCopy).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole('button', { name: 'Watch the getaway' }));
    expect(screen.getByRole('region', { name: 'The getaway film' })).toBeTruthy();
    openFrontPage();
    expect(screen.getByRole('button', { name: 'Reconstruct the chase', description: before.hook })).toBeTruthy();
    expect(openFile()).toEqual(before);
    expect(before.hook).toBe(DEMO_HOOK);
    expect(buildCaseReview).toHaveBeenCalledOnce();
    expect(writeReviewCopy).toHaveBeenCalledOnce();
    expect(vi.mocked(writeReviewCopy).mock.calls[0][0]).toBe(vi.mocked(buildCaseReview).mock.results[0].value);
  });

  it.each([
    ['theReviewCannotBeBuiltOnThePage', vi.mocked(buildCaseReview), false],
    ['theReviewCannotBeBuiltAfterTheFilm', vi.mocked(buildCaseReview), true],
    ['itsWordsCannotBeWrittenOnThePage', vi.mocked(writeReviewCopy), false],
    ['itsWordsCannotBeWrittenAfterTheFilm', vi.mocked(writeReviewCopy), true],
  ] as const)('victoryOverlay_when %s_stillShowsTheFrontPageAndFilesTheCareerAndMedals', (_name, broken, filmed) => {
    const game = finishedState(CASE_REVIEW_DEMO, 'real1');
    show(game, 'culprit').unmount();
    const sound = { career: savedGames(), medals: useMedalStore.getState().won };
    expect(sound.career).toMatchObject([{ channel: 'real1', side: 'fugitive', won: true, rounds: 24 }]);
    expect(sound.medals.length).toBeGreaterThan(0);
    window.localStorage.clear();
    useCareerStore.setState({ games: [] });
    useMedalStore.setState({ won: [] });
    vi.mocked(buildCaseReview).mockClear();
    vi.mocked(writeReviewCopy).mockClear();
    broken.mockImplementation(() => {
      throw new Error('no reconstruction');
    });

    if (filmed) {
      showTheFilm(game, 'culprit');
      openFrontPage();
    } else show(game, 'culprit');
    expect(broken.mock.results.map(({ type }) => type)).toEqual(['throw']);
    expect(screen.getByRole('dialog', { name: /^Mr\. X vanishes/ })).toBeTruthy();
    expect(actions()).toEqual(['Share the front page', 'Watch the getaway', 'New game']);
    expect(reconstruction()).toBeNull();
    expect(savedGames()).toEqual(sound.career);
    expect(useCareerStore.getState().games).toEqual(sound.career);
    expect(useMedalStore.getState().won).toEqual(sound.medals);
  });

  it('victoryOverlay_backFromTheReconstruction_sharesThePageThatWasPainted', async () => {
    const toBlob = vi
      .spyOn(HTMLCanvasElement.prototype, 'toBlob')
      .mockImplementation((done) => done(new Blob(['page'], { type: 'image/png' })));
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { ...window.navigator, canShare: () => true, share });
    show(caseReviewDemoState(), 'detective2');
    fireEvent.click(opener());
    leaveByBack();
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Share the front page' })));
    expect(paintFrontPage).toHaveBeenCalledOnce();
    expect(toBlob.mock.contexts[0]).toBe(vi.mocked(paintFrontPage).mock.calls[0][0]);
    expect(share).toHaveBeenCalledWith(expect.objectContaining({ files: [expect.any(File)] }));
  });

  it('victoryOverlay_backFromTheReconstruction_stillChallengesAFriendAndStartsANewGame', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { ...window.navigator, share: undefined, clipboard: { writeText } });
    show(caseReviewDemoState(), 'culprit');
    fireEvent.click(opener());
    leaveByBack();
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Challenge a friend' })));
    expect(writeText.mock.calls[0][0]).toMatch(
      new RegExp(`/challenge\\?from=Val&rounds=24&at=${CASE_REVIEW_DEMO.starts.join('-')}$`)
    );
    expect(screen.getByRole('status').textContent).toContain('copied');
    fireEvent.click(screen.getByRole('button', { name: 'New game' }));
    expect(navigate).toHaveBeenCalledWith('/', {
      state: { action: 'setup', theme: 'classic', role: 'culprit', length: 'full', difficulty: 'normal' },
    });
  });
});

describe('VictoryOverlay keepsakes', () => {
  beforeEach(() => {
    installMatchMedia(true);
    installDialog();
    window.localStorage.clear();
  });

  it.each([
    ['harry-potter', 'See your star chart', 'Star chart'],
    ['barbie', 'Open your sticker album', 'Sticker album'],
    ['hunger-games', 'See the Gamemakers’ scorecard', 'Gamemakers’ scorecard'],
  ] as const)('victoryOverlay_afterAGameIn %s_opensItsKeepsakeAndComesBack', (theme, label, title) => {
    finish('real1', 'detective4', theme);
    const opener = screen.getByRole('button', { name: label });
    fireEvent.click(opener);
    const keepsake = within(screen.getByRole('dialog', { name: title }));
    fireEvent.click(keepsake.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog', { name: title })).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('victoryOverlay_afterAGameInLondon_hasOnlyTheNewspaper', () => {
    finish('real1', 'detective4');
    expect(screen.queryByRole('button', { name: /star chart|sticker album|scorecard/ })).toBeNull();
  });

  it.each([
    ['classic', ['paper']],
    ['harry-potter', ['star']],
    ['barbie', ['heart', 'sequin']],
    ['hunger-games', ['flame', 'paper']],
    ['toronto', ['paper']],
  ] as const)('victoryOverlay_aWinIn %s_throwsItsOwnConfetti', (theme, cuts) => {
    const { container } = finish('real1', 'culprit', theme);
    const thrown = [...container.querySelectorAll<HTMLElement>('[data-cut]')].map(({ dataset }) => dataset.cut);
    expect([...new Set(thrown)]).toEqual(cuts);
  });
});

describe('VictoryOverlay live ending', () => {
  beforeEach(() => {
    installMatchMedia(true);
    installDialog();
    window.localStorage.clear();
  });

  const broadcast = (channel = 'Capitol Television, live') => screen.queryByRole('region', { name: channel });
  const show = (game: GameState, role: RoleType, theme: ThemeName) => {
    act(() => {
      useGameStateStore.getState().reset();
      useGameStateStore.getState().applyServerState({ ...game, theme });
      useRunnerStore.setState({ myRole: role, myName: 'Val' });
    });
    return renderFrontPage();
  };

  it('victoryOverlay_whenSnowGotAway_endsTheShowOnAStandByCard', () => {
    finish('real1', 'detective4', 'hunger-games');
    const card = broadcast();
    expect(card).not.toBeNull();
    expect(card?.textContent).toMatch(/^Please stand by/);
  });

  it('victoryOverlay_whenSnowWasCaught_seatsHisCaptorOnTheSofa', () => {
    show(finishedState(FULL_ARREST, 'real-arrest'), 'detective2', 'hunger-games');
    const sofa = broadcast();
    expect(sofa?.textContent).toMatch(/^On the sofa with Caesar/);
    expect(within(sofa as HTMLElement).getAllByRole('term')).toHaveLength(2);
    expect(sofa?.textContent).not.toMatch(/Snow: /);
  });

  it('victoryOverlay_whenTheRaccoonGotAway_endsOnANotInServiceSign', () => {
    finish('real1', 'detective4', 'toronto');
    expect(broadcast('Station announcements')?.textContent).toMatch(/^Not in service/);
  });

  it('victoryOverlay_whenTheRaccoonWasCaught_asksHisCaptorToFillInTheSurvey', () => {
    show(finishedState(FULL_ARREST, 'real-arrest'), 'detective2', 'toronto');
    const survey = broadcast('Station announcements');
    expect(survey?.textContent).toMatch(/^Customer satisfaction survey/);
    expect(within(survey as HTMLElement).getAllByRole('term')).toHaveLength(2);
    expect(survey?.textContent).not.toMatch(/Rocco: /);
  });

  it.each(['classic', 'harry-potter', 'barbie'] as const)('victoryOverlay_in %s_hasNoBroadcastToEnd', (theme) => {
    finish('real1', 'detective4', theme);
    expect(broadcast()).toBeNull();
  });
});
