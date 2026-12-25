// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { GameState, Player } from '@yard/shared-utils';
import { SEATS } from '../core/challenge';
import { wording } from '../i18n/wording';
import { createGame, getGame, isServerAwake, updatePlayer } from '../net/rest-client';
import { useRunnerStore } from '../stores/runner-store';
import { installDialog } from '../test/dialog';
import { installMatchMedia } from '../test/match-media';
import { SetupFlow } from './setup-flow';

let arrivedWith: { length: 'quick' | 'full' } | null = null;
vi.mock('react-router-dom', () => ({ useNavigate: () => vi.fn(), useLocation: () => ({ state: arrivedWith }) }));

vi.mock('../net/rest-client', () => ({
  isServerAwake: vi.fn().mockResolvedValue(true),
  createGame: vi.fn().mockResolvedValue({ channel: 'abc123', players: [] }),
  getGame: vi.fn().mockResolvedValue(null),
  getGeo: vi.fn().mockResolvedValue(null),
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
const nameField = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Player name' });
const pressEnterOnFocused = () => fireEvent.click(document.activeElement as HTMLElement);

async function advanceToRoleStep() {
  fireEvent.click(button(/begin|new game/i));
  fireEvent.click(button('Next'));
  fireEvent.change(nameField(), { target: { value: 'Val' } });
  fireEvent.keyDown(nameField(), { key: 'Enter' });
}

describe('SetupFlow', () => {
  it('setupFlow_onThemePicked_marksItSelectedAndMovesFocusToNext', async () => {
    await renderFlow();
    fireEvent.click(button(/begin|new game/i));
    expect(heading()).toBe('Choose your world');

    const barbie = button(/Barbie World/);
    expect(barbie.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(barbie);

    expect(barbie.getAttribute('aria-pressed')).toBe('true');
    expect(button(/^Classic/).getAttribute('aria-pressed')).toBe('false');
    expect(document.activeElement).toBe(button('Next'));
  });

  it.each(['   ', '\u3164', 'AI_'])('setupFlow_onNameStepWithEmptyName (%j)_blocksNextAndSaysWhy', async (name) => {
    await renderFlow();
    fireEvent.click(button(/begin|new game/i));
    fireEvent.click(button('Next'));
    fireEvent.change(nameField(), { target: { value: name } });

    expect(button('Next').disabled).toBe(true);
    expect(screen.getByText('Enter a name to continue')).toBeTruthy();

    fireEvent.keyDown(nameField(), { key: 'Enter' });
    expect(heading()).toBe('What’s your name?');
  });

  it('setupFlow_onEnterInNameField_advancesToRoleStep', async () => {
    await renderFlow();
    await advanceToRoleStep();
    expect(heading()).toBe('Pick your role');
  });

  it('setupFlow_onRoleStepBeforePicking_blocksNextAndSaysWhy', async () => {
    await renderFlow();
    await advanceToRoleStep();
    expect(button('Next').disabled).toBe(true);
    expect(screen.getByText('Pick a role to continue')).toBeTruthy();
  });

  it('setupFlow_onRolePicked_selectsItAndLetsEnterContinue', async () => {
    await renderFlow();
    await advanceToRoleStep();

    const detective = button(/^Pearl/);
    fireEvent.click(detective);

    expect(detective.getAttribute('aria-pressed')).toBe('true');
    expect(button(/Mr\. X/).getAttribute('aria-pressed')).toBe('false');
    await waitFor(() => expect(document.activeElement).toBe(button('Next')));

    pressEnterOnFocused();
    expect(heading()).toBe('Assemble your squad');
  });

  it('setupFlow_onBack_returnsToPreviousStepKeepingTheSelection', async () => {
    await renderFlow();
    await advanceToRoleStep();
    fireEvent.click(button(/^Pearl/));
    fireEvent.click(button('Next'));
    fireEvent.click(button('Back'));

    expect(heading()).toBe('Pick your role');
    expect(button(/^Pearl/).getAttribute('aria-pressed')).toBe('true');
  });

  it('setupFlow_onStart_handsOffTheChosenSession', async () => {
    const { onStart } = await renderFlow();
    await advanceToRoleStep();
    fireEvent.click(button(/^Pearl/));
    fireEvent.click(button('Next'));

    expect(document.activeElement).toBe(button('Start game'));
    await act(async () => {
      pressEnterOnFocused();
    });

    await waitFor(() =>
      expect(onStart).toHaveBeenCalledWith({
        channel: 'abc123',
        role: 'detective2',
        name: 'Val',
        theme: 'classic',
      })
    );
  });
});

describe('SetupFlow names', () => {
  const { silly } = wording().names;
  const toName = () => screen.getAllByRole('button', { name: /^Rename / });
  afterEach(() => {
    vi.restoreAllMocks();
    useRunnerStore.setState({ squadNames: {} });
  });

  it('setupFlow_onRollingTheDie_fillsInANameNobodyInTheSquadHas', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    useRunnerStore.setState({ squadNames: { classic: { detective3: silly[0] } } });
    await renderFlow();
    fireEvent.click(button(/new game/i));
    fireEvent.click(button('Next'));
    fireEvent.change(nameField(), { target: { value: '' } });
    fireEvent.click(button('Suggest a name'));
    expect(nameField().value).toBe(silly[1]);
    fireEvent.click(button('Suggest a name'));
    expect(nameField().value).toBe(silly[2]);
    fireEvent.click(button('Next'));
    expect(heading()).toBe('Pick your role');
  });

  it.each([
    ['theAi', 'Play now', { isAI: true, username: 'AI_Biscuit' }, 5],
    ['friends', 'Gather friends first', { username: 'AI_Biscuit' }, 1],
  ])('setupFlow_startingWith %s_givesTheSeatItsNickname', async (_, choice, update, updates) => {
    const players = SEATS.map((role, i) => ({ id: i + 1, role }) as Player);
    vi.mocked(createGame).mockResolvedValueOnce({ channel: 'abc123', players });
    vi.mocked(updatePlayer).mockClear();
    await renderFlow();
    await advanceToRoleStep();
    fireEvent.click(button(/^Pearl/));
    fireEvent.click(button('Next'));
    fireEvent.click(button(new RegExp(choice)));
    fireEvent.click(button('Rename Bailey'));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Biscuit' } });
    fireEvent.click(button('Save the name'));
    await act(async () => void fireEvent.click(button('Start game')));

    expect(updatePlayer).toHaveBeenCalledTimes(updates);
    expect(updatePlayer).toHaveBeenCalledWith(SEATS.indexOf('detective3') + 1, update);
  });

  it('setupFlow_onRoleStep_callsEverybodyByTheNameTheyWillHave', async () => {
    useRunnerStore.setState({ squadNames: { classic: { detective2: 'Biscuit', detective3: 'Val' } } });
    await renderFlow();
    await advanceToRoleStep();
    expect(button(/^Biscuit/).textContent).toContain('Detective 2');
    expect(button(/^Bailey/).textContent).toContain('Detective 3');

    fireEvent.click(button(/^Biscuit/));
    expect(button(/^Pearl/).textContent).toContain('You · Val');

    fireEvent.click(button(/^Bailey/));
    expect(button(/^Biscuit/).textContent).toContain('Detective 2');
    expect(button(/^Bailey/).textContent).toContain('You · Val');
  });

  it('setupFlow_onChoosingAnotherRole_offersTheOthersToName', async () => {
    await renderFlow();
    await advanceToRoleStep();
    fireEvent.click(button(/^Mr\. X/));
    fireEvent.click(button('Next'));
    expect(toName()).toHaveLength(5);

    fireEvent.click(button('Back'));
    fireEvent.click(button(/^Pearl/));
    fireEvent.click(button('Next'));
    expect(toName()).toHaveLength(4);
    expect(screen.queryByRole('button', { name: 'Rename Pearl' })).toBeNull();
  });
});

describe('SetupFlow progress', () => {
  it('setupFlow_onEachStep_marksTheCurrentStepAndCompletedOnes', async () => {
    await renderFlow();
    const current = () => document.querySelector('[aria-current="step"]')?.getAttribute('aria-label');
    expect(current()).toBe('Briefing');

    fireEvent.click(button(/new game/i));
    expect(current()).toBe('World');
    expect(screen.getByRole('listitem', { name: 'Briefing, done' })).toBeTruthy();
  });
});

describe('SetupFlow title screen', () => {
  it('setupFlow_withoutWebGl_stillShowsTheTitleAndAWorkingMenu', async () => {
    await renderFlow();
    expect(heading()).toBe('Scotland Yard');
    expect(document.querySelector('.title-backdrop')?.getAttribute('data-ready')).toBe('false');
    fireEvent.click(button(/new game/i));
    expect(heading()).toBe('Choose your world');
    expect(document.querySelector('.title-backdrop')?.getAttribute('data-playing')).toBe('false');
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
    expect(createGame).toHaveBeenLastCalledWith({ theme: 'classic', withAI: true, length: 'quick' });
    expect(onStart).toHaveBeenCalledWith({ channel: 'abc123', role, name: 'Rookie', theme: 'classic' });
  });

  it('setupFlow_onTheTitle_tellsHowLongItTakesAndOffersTheFullGame', async () => {
    await renderFlow();
    expect(screen.getByText(/^Quick play: 12 rounds, about \d+ minutes/)).toBeTruthy();
    await act(async () => {
      fireEvent.click(button(/Play the full 24 rounds/));
    });
    expect(createGame).toHaveBeenLastCalledWith({ theme: 'classic', withAI: true, length: 'full' });
  });

  it.each(['quick', 'full'] as const)('setupFlow_afterA %s Game_offersTheSameLengthAgain', async (length) => {
    arrivedWith = { length };
    try {
      await renderFlow();
      expect(button(length === 'quick' ? 'Quick play' : 'Full game')).toBeTruthy();
      await advanceToRoleStep();
      fireEvent.click(button(/^Pearl/));
      fireEvent.click(button('Next'));
      const offered = button(new RegExp(`^.?${length} game`, 'i'));
      expect(offered.getAttribute('aria-pressed')).toBe('true');
    } finally {
      arrivedWith = null;
    }
  });

  it('setupFlow_choosingAQuickGameWithFriends_opensOne', async () => {
    await renderFlow();
    await advanceToRoleStep();
    fireEvent.click(button(/^Pearl/));
    fireEvent.click(button('Next'));
    fireEvent.click(button(/Gather friends first/));
    fireEvent.click(button(/Quick game/));
    await act(async () => {
      fireEvent.click(button('Start game'));
    });
    expect(createGame).toHaveBeenLastCalledWith({ theme: 'classic', withAI: false, length: 'quick' });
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
