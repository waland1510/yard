// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type { GameState, Player } from '@yard/shared-utils';
import { SEATS } from '../core/challenge';
import { wording } from '../i18n/wording';
import { createGame, getGame, isServerAwake, updatePlayer } from '../net/rest-client';
import { useCareerStore } from '../stores/career-store';
import { currentChapter } from '../stores/midnight-attempt';
import { useRunnerStore } from '../stores/runner-store';
import { installDialog } from '../test/dialog';
import { installMatchMedia } from '../test/match-media';
import { SetupFlow } from './setup-flow';

let arrivedWith: { length: 'quick' | 'full'; difficulty?: 'hard' } | null = null;
const navigate = vi.hoisted(() => vi.fn());
vi.mock('react-router-dom', () => ({
  useNavigate: () => navigate,
  useLocation: () => ({ state: arrivedWith }),
  useNavigationType: () => 'POP',
}));

vi.mock('../net/rest-client', () => ({
  isServerAwake: vi.fn().mockResolvedValue(true),
  createGame: vi.fn().mockResolvedValue({ channel: 'abc123', players: [] }),
  getGame: vi.fn().mockResolvedValue(null),
  makeMockChannel: () => 'mock-test',
  recordVisit: vi.fn(),
  updatePlayer: vi.fn().mockResolvedValue(true),
}));

async function renderFlow() {
  const onStart = vi.fn();
  await act(async () => {
    render(<SetupFlow onStart={onStart} />);
  });
  return { onStart };
}

const button = (name: RegExp | string) => screen.getByRole('button', { name }) as HTMLButtonElement;
const heading = () => screen.getAllByRole('heading')[0].textContent;
const nameField = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'What’s your name?' });
const chosen = (name: RegExp | string) => button(name).getAttribute('aria-pressed') === 'true';

async function openNewGame() {
  const flow = await renderFlow();
  fireEvent.click(button('New game'));
  return flow;
}
const start = () => act(async () => void fireEvent.click(button('Start game')));

describe('SetupFlow new game', () => {
  afterEach(() => {
    useRunnerStore.setState({ lastUsername: '' });
  });

  it('setupFlow_openingTheCampaign_hidesSpoilersAndBindsOnlyTheLaunchedGame', async () => {
    useCareerStore.setState({ games: [] });
    vi.mocked(createGame).mockResolvedValueOnce({ channel: 'quick-easy-start', players: [] });
    const { onStart } = await renderFlow();
    fireEvent.click(button(/The Midnight Conspiracy/));
    expect(screen.getByText('The Last Post')).toBeTruthy();
    expect(button('Chapter 2 · Locked').disabled).toBe(true);
    expect(screen.queryByText(/locker 13/)).toBeNull();
    await act(async () => void fireEvent.click(button('Start mission')));
    expect(createGame).toHaveBeenLastCalledWith({
      theme: 'classic',
      withAI: true,
      length: 'quick',
      difficulty: 'easy',
    });
    expect(onStart).toHaveBeenCalledWith(expect.objectContaining({ channel: 'quick-easy-start', role: 'detective1' }));
    expect(currentChapter('quick-easy-start', 'detective1', 'classic')?.number).toBe(1);
    expect(currentChapter('quick-easy-start', null, 'classic')).toBeUndefined();
    expect(currentChapter('quick-easy-start', 'detective2', 'classic')).toBeUndefined();
    expect(currentChapter('quick-easy-start', 'detective1', 'toronto')).toBeUndefined();
    expect(currentChapter('quick-easy-other', 'detective1', 'classic')).toBeUndefined();
  });

  it('setupFlow_onANewGame_isReadyToStartStraightAway', async () => {
    const { onStart } = await openNewGame();
    expect(heading()).toBe('New game');
    expect(document.activeElement).toBe(button('Start game'));
    await start();
    expect(createGame).toHaveBeenLastCalledWith({
      theme: 'classic',
      withAI: true,
      length: 'full',
      difficulty: 'normal',
    });
    expect(onStart).toHaveBeenCalledWith({ channel: 'abc123', role: 'detective1', name: 'Rookie', theme: 'classic' });
  });

  it('setupFlow_withEverythingChosen_handsOffTheChosenSession', async () => {
    const { onStart } = await openNewGame();
    fireEvent.click(button('Barbie World'));
    expect(chosen('Barbie World')).toBe(true);
    expect(chosen('Classic')).toBe(false);
    const fugitive = button(/Mr\. X/);
    fireEvent.click(fugitive);
    expect(fugitive.getAttribute('aria-pressed')).toBe('true');
    fireEvent.change(nameField(), { target: { value: 'Val' } });
    await start();
    expect(onStart).toHaveBeenCalledWith({ channel: 'abc123', role: 'culprit', name: 'Val', theme: 'barbie' });
  });

  it.each(['   ', '\u3164', 'AI_'])('setupFlow_startingWithoutAName (%j)_playsAsARookie', async (name) => {
    const { onStart } = await openNewGame();
    fireEvent.change(nameField(), { target: { value: name } });
    await start();
    expect(onStart).toHaveBeenCalledWith(expect.objectContaining({ name: 'Rookie' }));
  });

  it('setupFlow_forAReturningPlayer_remembersTheirName', async () => {
    useRunnerStore.setState({ lastUsername: 'Val' });
    await openNewGame();
    expect(nameField().value).toBe('Val');
  });

  it('setupFlow_onEnterInTheNameField_goesToStartWithoutPressingIt', async () => {
    const { onStart } = await openNewGame();
    nameField().focus();
    const goesOn = fireEvent.keyDown(nameField(), { key: 'Enter' });
    expect(goesOn).toBe(false);
    expect(document.activeElement).toBe(button('Start game'));
    expect(onStart).not.toHaveBeenCalled();
  });

  it('setupFlow_goingBackToTheMenu_keepsWhatWasChosen', async () => {
    await openNewGame();
    fireEvent.click(button(/^Pearl/));
    fireEvent.click(button('Quick game'));
    fireEvent.click(button('Back'));
    expect(heading()).toBe('Scotland Yard');
    fireEvent.click(button('New game'));
    expect(chosen(/^Pearl/)).toBe(true);
    expect(chosen('Quick game')).toBe(true);
  });
});

describe('SetupFlow names', () => {
  const { silly } = wording().names;
  const toName = () => screen.getAllByRole('button', { name: /^Rename /, hidden: true });
  afterEach(() => {
    vi.restoreAllMocks();
    useRunnerStore.setState({ squadNames: {} });
  });

  it('setupFlow_onRollingTheDie_fillsInANameNobodyInTheSquadHas', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    useRunnerStore.setState({ squadNames: { classic: { detective3: silly[0] } } });
    await openNewGame();
    fireEvent.click(button('Suggest a name'));
    expect(nameField().value).toBe(silly[1]);
    fireEvent.click(button('Suggest a name'));
    expect(nameField().value).toBe(silly[2]);
  });

  it.each([
    ['theAi', 'Play now', { isAI: true, username: 'AI_Biscuit' }, 5],
    ['friends', 'Gather friends first', { username: 'AI_Biscuit' }, 1],
  ])('setupFlow_startingWith %s_givesTheSeatItsNickname', async (_, choice, update, updates) => {
    const players = SEATS.map((role, i) => ({ id: i + 1, role }) as Player);
    vi.mocked(createGame).mockResolvedValueOnce({ channel: 'abc123', players });
    vi.mocked(updatePlayer).mockClear();
    await openNewGame();
    fireEvent.click(button(/^Pearl/));
    fireEvent.click(button(choice));
    fireEvent.click(screen.getByText('Rename the detectives'));
    fireEvent.click(button('Rename Bailey'));
    fireEvent.change(screen.getByRole('textbox', { name: /Bailey/ }), { target: { value: 'Biscuit' } });
    fireEvent.click(button('Save the name'));
    await start();

    expect(updatePlayer).toHaveBeenCalledTimes(updates);
    expect(updatePlayer).toHaveBeenCalledWith(SEATS.indexOf('detective3') + 1, update);
  });

  it('setupFlow_amongTheRoles_callsEverybodyByTheNameTheyWillHave', async () => {
    useRunnerStore.setState({ squadNames: { classic: { detective2: 'Biscuit', detective3: 'Val' } } });
    await openNewGame();
    fireEvent.change(nameField(), { target: { value: 'Val' } });
    expect(button(/^Biscuit/).textContent).toContain('Detective 2');
    expect(button(/^Bailey/).textContent).toContain('Detective 3');

    fireEvent.click(button(/^Biscuit/));
    expect(button(/^Pearl/).textContent).toContain('You');
  });

  it('setupFlow_onChoosingAnotherRole_offersTheOthersToName', async () => {
    await openNewGame();
    fireEvent.click(button(/^Mr\. X/));
    expect(toName()).toHaveLength(5);
    fireEvent.click(button(/^Pearl/));
    expect(toName()).toHaveLength(4);
    expect(toName().map((face) => face.getAttribute('aria-label'))).not.toContain('Rename Pearl');
  });
});

describe('SetupFlow title screen', () => {
  it('setupFlow_withoutWebGl_stillShowsTheTitleAndAWorkingMenu', async () => {
    await renderFlow();
    expect(heading()).toBe('Scotland Yard');
    expect(document.querySelector('.title-backdrop')?.getAttribute('data-ready')).toBe('false');
    fireEvent.click(button('New game'));
    expect(heading()).toBe('New game');
    expect(document.querySelector('.title-backdrop')?.getAttribute('data-playing')).toBe('false');
  });

  it('setupFlow_forANewcomer_offersTheFirstCaseAndNothingToCollectYet', async () => {
    window.localStorage.clear();
    await renderFlow();
    expect(button(/^Never played/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Today’s case' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Your file' })).toBeNull();
  });

  it('setupFlow_forAReturningPlayer_offersTheDailyCaseAndTheirFile', async () => {
    useRunnerStore.setState({ lastUsername: 'Val' });
    await renderFlow();
    expect(button('Today’s case')).toBeTruthy();
    expect(button('Your file')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Never played/ })).toBeNull();
    useRunnerStore.setState({ lastUsername: '' });
  });
});

describe('SetupFlow continue game', () => {
  const path = '/game/abc12?role=detective1';
  afterEach(() => useRunnerStore.getState().setLastGamePath(''));

  it.each([
    ['isGoingOn', { status: 'active' } as GameState, path, true],
    ['isOver', { status: 'finished' } as GameState, '', false],
    ['doesNotExist', null, '', false],
    ['mayStillBeThere', undefined, path, false],
  ] as const)('setupFlow_lastGame%s_remembersItAccordingly', async (_, game, remembered, offered) => {
    useRunnerStore.getState().setLastGamePath(path);
    vi.mocked(getGame).mockResolvedValueOnce(game);
    await renderFlow();
    expect(useRunnerStore.getState().lastGamePath).toBe(remembered);
    expect(screen.queryByRole('button', { name: /continue/i }) !== null).toBe(offered);
  });

  it('setupFlow_clickMeantForANewGame_doesNotContinueTheLastOne', async () => {
    useRunnerStore.getState().setLastGamePath(path);
    vi.mocked(getGame).mockResolvedValueOnce({ status: 'active' } as GameState);
    await renderFlow();
    navigate.mockClear();
    fireEvent.click(button(/continue/i));
    expect(navigate).not.toHaveBeenCalled();
    const now = vi.spyOn(performance, 'now').mockReturnValue(performance.now() + 600);
    onTestFinished(() => now.mockRestore());
    fireEvent.click(button(/continue/i));
    expect(navigate).toHaveBeenCalledWith(path);
  });

  it('setupFlow_onArrival_doesNotScrollDownToItsMiddle', async () => {
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    onTestFinished(() => focus.mockRestore());
    await renderFlow();
    expect(document.activeElement).toBe(screen.getByRole('main'));
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it('setupFlow_nobodyCouldSayIfTheLastGameGoesOn_asksAgainUntilSomebodyCan', async () => {
    useRunnerStore.getState().setLastGamePath(path);
    vi.mocked(getGame)
      .mockResolvedValueOnce(undefined)
      .mockResolvedValueOnce({ status: 'active' } as GameState);
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      await renderFlow();
      expect(screen.queryByRole('button', { name: /continue/i })).toBeNull();
      await act(() => vi.advanceTimersByTimeAsync(5000));
      expect(button(/continue/i)).toBeTruthy();
      expect(screen.queryByRole('button', { name: 'Quick play' })).toBeNull();
      expect(button('New game')).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('SetupFlow quick play', () => {
  beforeAll(async () => {
    installMatchMedia(false);
    installDialog();
    await import('../tour/tour');
  }, 30_000);
  afterEach(() => vi.restoreAllMocks());

  it.each([
    [0.1, 'culprit'],
    [0.9, 'detective1'],
  ])('setupFlow_onQuickPlay_startsAClassicGameInOneClick (%s)', async (roll, role) => {
    vi.spyOn(Math, 'random').mockReturnValue(roll);
    const { onStart } = await renderFlow();
    await act(async () => {
      fireEvent.click(button('Quick play'));
    });
    expect(createGame).toHaveBeenLastCalledWith({
      theme: 'classic',
      withAI: true,
      length: 'quick',
      difficulty: 'normal',
    });
    expect(onStart).toHaveBeenCalledWith({ channel: 'abc123', role, name: 'Rookie', theme: 'classic' });
  });

  it('setupFlow_onTheTitle_greetsThePlayerByNameAlone', async () => {
    useRunnerStore.setState({ lastUsername: 'Biscuit' });
    await renderFlow();
    expect(screen.getByText('Welcome back, Biscuit')).toBeTruthy();
    useRunnerStore.setState({ lastUsername: '' });
  });

  it('setupFlow_onTheTitle_tellsHowLongItTakes', async () => {
    await renderFlow();
    expect(screen.getByText(/^Quick play: 12 rounds, about \d+ minutes/)).toBeTruthy();
  });

  it.each(['quick', 'full'] as const)('setupFlow_afterA %s Game_offersTheSameLengthAgain', async (length) => {
    arrivedWith = { length };
    try {
      await renderFlow();
      expect(button(length === 'quick' ? 'Quick play' : 'Full game')).toBeTruthy();
      fireEvent.click(button('New game'));
      expect(chosen(length === 'quick' ? 'Quick game' : 'Full game')).toBe(true);
    } finally {
      arrivedWith = null;
    }
  });

  it('setupFlow_afterAHardGame_offersAnotherOneButKeepsQuickPlayAsItIs', async () => {
    arrivedWith = { length: 'quick', difficulty: 'hard' };
    try {
      await openNewGame();
      expect(chosen('Hard')).toBe(true);
      fireEvent.click(button('Back'));
      await act(async () => void fireEvent.click(button('Quick play')));
      expect(createGame).toHaveBeenLastCalledWith(expect.objectContaining({ difficulty: 'normal' }));
    } finally {
      arrivedWith = null;
    }
  });

  it('setupFlow_choosingADifficulty_saysWhatItMeansForThatSideAndSendsIt', async () => {
    await openNewGame();
    const level = within(screen.getByRole('region', { name: 'How good should the AI be?' }));
    expect(level.getAllByRole('button').map(({ textContent }) => textContent)).toEqual(['Easy', 'Normal', 'Hard']);
    expect(chosen('Normal')).toBe(true);
    fireEvent.click(button('Hard'));
    expect(level.getByText(/^Mr\. X hardly ever/)).toBeTruthy();
    fireEvent.click(button(/Mr\. X/));
    expect(level.getByText(/^The detectives work together/)).toBeTruthy();
    fireEvent.click(button('Easy'));
    await start();
    expect(createGame).toHaveBeenLastCalledWith(expect.objectContaining({ difficulty: 'easy' }));
  });

  it('setupFlow_choosingAQuickGameWithFriends_opensOne', async () => {
    await openNewGame();
    fireEvent.click(button('Gather friends first'));
    fireEvent.click(button('Quick game'));
    await start();
    expect(createGame).toHaveBeenLastCalledWith({
      theme: 'classic',
      withAI: false,
      length: 'quick',
      difficulty: 'normal',
    });
  });

  it('setupFlow_whileTheServerSleeps_waitsThenOpensTheRealGame', async () => {
    vi.stubEnv('DEV', false);
    vi.useFakeTimers();
    try {
      vi.mocked(isServerAwake).mockResolvedValue(false);
      vi.mocked(createGame).mockClear();
      const { onStart } = await renderFlow();
      await act(async () => void fireEvent.click(button('Quick play')));
      await act(() => vi.advanceTimersByTimeAsync(90_000));
      expect(screen.getByText(/Waking up Scotland Yard/)).toBeTruthy();
      expect(createGame).not.toHaveBeenCalled();
      expect(onStart).not.toHaveBeenCalled();

      vi.mocked(isServerAwake).mockResolvedValue(true);
      await act(() => vi.advanceTimersByTimeAsync(3000));
      expect(onStart).not.toHaveBeenCalled();
      fireEvent.click(button('Play now'));
      expect(onStart).toHaveBeenCalledWith(expect.objectContaining({ channel: 'abc123' }));
    } finally {
      vi.useRealTimers();
      vi.unstubAllEnvs();
      vi.mocked(isServerAwake).mockResolvedValue(true);
    }
  });

  it('setupFlow_whenThePlayerGivesUpWaiting_returnsToTheMenuAndStartsNothing', async () => {
    vi.stubEnv('DEV', false);
    vi.useFakeTimers();
    try {
      vi.mocked(isServerAwake).mockResolvedValue(false);
      const { onStart } = await renderFlow();
      await act(async () => void fireEvent.click(button('Quick play')));
      await act(() => vi.advanceTimersByTimeAsync(5000));
      fireEvent.click(button('Back to the menu'));
      vi.mocked(isServerAwake).mockResolvedValue(true);
      await act(() => vi.advanceTimersByTimeAsync(10_000));
      expect(heading()).toBe('Scotland Yard');
      expect(onStart).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
      vi.unstubAllEnvs();
    }
  });
});
