import { act, fireEvent, render, screen } from '@testing-library/react';
import type { Player } from '@yard/shared-utils';
import { MemoryRouter } from 'react-router-dom';
import { challengeUrl, SEATS } from '../core/challenge';
import { wording } from '../i18n/wording';
import { createGame, updatePlayer } from '../net/rest-client';
import { gameNote } from '../stores/challenge-store';
import { useRunnerStore } from '../stores/runner-store';
import { ChallengePage } from './challenge-page';

const navigate = vi.fn();
vi.mock('react-router-dom', async (load) => ({ ...(await load<object>()), useNavigate: () => navigate }));
vi.mock('../net/rest-client', () => ({
  isServerAwake: vi.fn().mockResolvedValue(true),
  createGame: vi.fn(),
  updatePlayer: vi.fn().mockResolvedValue(true),
  recordVisit: vi.fn(),
}));

const STARTS = [13, 26, 29, 34, 50, 53];
const LINK = challengeUrl('', { from: 'Ada', rounds: 12, starts: STARTS, theme: 'classic', length: 'full' });
const dealt = (stops: number[]) => ({
  channel: 'abc12',
  players: SEATS.map((role, i) => ({ id: i + 1, role, position: stops[i] }) as Player),
});

async function accept(name: string) {
  fireEvent.change(screen.getByRole('textbox', { name: 'Your name' }), { target: { value: name } });
  await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Start running' })));
}

function open(link: string) {
  render(
    <MemoryRouter initialEntries={[link]}>
      <ChallengePage />
    </MemoryRouter>
  );
}

describe('ChallengePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    useRunnerStore.setState({ lastUsername: '', squadNames: {} });
  });
  afterEach(() => vi.restoreAllMocks());

  it('challengePage_whenAccepted_startsMrXFromTheSameStops', async () => {
    vi.mocked(createGame).mockResolvedValue(dealt(STARTS));
    open(LINK);
    expect(screen.getByRole('heading', { name: 'Ada' })).toBeTruthy();
    await accept('Val');
    expect(createGame).toHaveBeenCalledWith({ theme: 'classic', withAI: true, starts: STARTS, length: 'full' });
    expect(vi.mocked(updatePlayer).mock.calls.map(([id]) => id)).toEqual([2, 3, 4, 5, 6]);
    expect(navigate).toHaveBeenCalledWith('/game/abc12?role=culprit&name=Val&theme=classic');
    expect(gameNote('abc12').rival).toEqual({ from: 'Ada', rounds: 12 });
  });

  it('challengePage_withNicknames_isChasedByThem', async () => {
    useRunnerStore.setState({ squadNames: { classic: { detective2: 'Biscuit' }, barbie: { detective3: 'Kipper' } } });
    vi.mocked(createGame).mockResolvedValue(dealt(STARTS));
    open(LINK);
    await accept('Val');
    const usernames = vi.mocked(updatePlayer).mock.calls.map(([, { username }]) => username);
    expect(usernames).toEqual(['AI_detective1', 'AI_Biscuit', 'AI_detective3', 'AI_detective4', 'AI_detective5']);
  });

  it('challengePage_onRollingTheDie_fillsInANameNoneOfThePursuersHas', () => {
    const { silly } = wording().names;
    vi.spyOn(Math, 'random').mockReturnValue(0);
    useRunnerStore.setState({ squadNames: { classic: { detective2: silly[0] } } });
    open(LINK);
    fireEvent.click(screen.getByRole('button', { name: 'Suggest a name' }));
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Your name' }).value).toBe(silly[1]);
    expect(createGame).not.toHaveBeenCalled();
  });

  it('challengePage_toAQuickGame_saysSoAndDealsOne', async () => {
    vi.mocked(createGame).mockResolvedValue({ ...dealt(STARTS), channel: 'quick-abc12' });
    open(`${LINK}&length=quick`);
    expect(screen.getByText(/Got clean away after/)).toBeTruthy();
    expect(screen.getByText(/^Quick game: 12 rounds/)).toBeTruthy();
    await accept('Val');
    expect(createGame).toHaveBeenCalledWith({ theme: 'classic', withAI: true, starts: STARTS, length: 'quick' });
    expect(navigate).toHaveBeenCalledWith('/game/quick-abc12?role=culprit&name=Val&theme=classic');
  });

  it('challengePage_withoutAName_isStillOneTapFromPlaying', async () => {
    vi.mocked(createGame).mockResolvedValue(dealt(STARTS));
    open(LINK);
    await accept('');
    expect(navigate).toHaveBeenCalledWith('/game/abc12?role=culprit&name=Rookie&theme=classic');
  });

  it.each([
    ['the server keeps refusing', null],
    ['the server deals another start', dealt([...STARTS].reverse())],
    ['an older server deals a full game', { link: `${LINK}&length=quick`, ...dealt(STARTS) }],
  ])('challengePage_when %s_saysSoAndStaysPut', async (_, answer) => {
    vi.useFakeTimers();
    try {
      vi.mocked(createGame).mockResolvedValue(answer);
      open(answer && 'link' in answer ? answer.link : LINK);
      await accept('Val');
      await act(() => vi.advanceTimersByTimeAsync(5000));
      expect(screen.getByRole('status').textContent).toContain('try again');
      expect(navigate).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it('challengePage_withABrokenLink_offersTheMainMenu', () => {
    open('/challenge?from=Ada');
    fireEvent.click(screen.getByRole('button', { name: 'Main menu' }));
    expect(navigate).toHaveBeenCalledWith('/');
  });
});
