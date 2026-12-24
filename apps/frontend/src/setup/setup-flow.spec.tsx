// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createGame, isServerAwake } from '../net/rest-client';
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
const heading = () => screen.getByRole('heading').textContent;
const pressEnterOnFocused = () => fireEvent.click(document.activeElement as HTMLElement);

async function advanceToRoleStep() {
  fireEvent.click(button(/begin|new game/i));
  fireEvent.click(button('Next'));
  fireEvent.change(screen.getByRole('textbox', { name: 'Player name' }), { target: { value: 'Val' } });
  fireEvent.keyDown(screen.getByRole('textbox', { name: 'Player name' }), { key: 'Enter' });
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

  it('setupFlow_onNameStepWithEmptyName_blocksNextAndSaysWhy', async () => {
    await renderFlow();
    fireEvent.click(button(/begin|new game/i));
    fireEvent.click(button('Next'));
    fireEvent.change(screen.getByRole('textbox', { name: 'Player name' }), { target: { value: '   ' } });

    expect(button('Next').disabled).toBe(true);
    expect(screen.getByText('Enter a name to continue')).toBeTruthy();

    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Player name' }), { key: 'Enter' });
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

    const detective = button(/Detective 2/);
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
    fireEvent.click(button(/Detective 2/));
    fireEvent.click(button('Next'));
    fireEvent.click(button('Back'));

    expect(heading()).toBe('Pick your role');
    expect(button(/Detective 2/).getAttribute('aria-pressed')).toBe('true');
  });

  it('setupFlow_onStart_handsOffTheChosenSession', async () => {
    const { onStart } = await renderFlow();
    await advanceToRoleStep();
    fireEvent.click(button(/Detective 2/));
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
      fireEvent.click(button(/Detective 2/));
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
    fireEvent.click(button(/Detective 2/));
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
