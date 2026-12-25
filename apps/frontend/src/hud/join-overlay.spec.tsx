// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { aiUsername, type GameState } from '@yard/shared-utils';
import { wording } from '../i18n/wording';
import { getGame, getPresence } from '../net/rest-client';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { JoinOverlay } from './join-overlay';

const navigate = vi.fn();
vi.mock('react-router-dom', () => ({ useNavigate: () => navigate }));
vi.mock('../net/rest-client', () => ({
  isServerAwake: vi.fn().mockResolvedValue(true),
  recordVisit: vi.fn(),
  getPresence: vi.fn(),
  getGame: vi.fn().mockResolvedValue({
    theme: 'barbie',
    players: [
      { role: 'detective1', isAI: false },
      { role: 'detective2', isAI: true },
    ],
  }),
}));

const seat = (role: string, username: string) => ({ role, username });
const join = () => screen.getByRole('button', { name: 'Join the game' }) as HTMLButtonElement;

describe('JoinOverlay', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    navigate.mockClear();
    useRunnerStore.setState({ lastUsername: 'Bram' });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    useGameStateStore.getState().reset();
  });

  it('joinOverlay_onArrival_offersTheFirstFreeDetectiveSeatInTheGamesOwnWorld', async () => {
    vi.mocked(getPresence).mockResolvedValue({ members: [seat('culprit', 'Val'), seat('detective1', 'Ada')] });
    await act(async () => void render(<JoinOverlay channel="abc12" onJoin={vi.fn()} />));
    expect(screen.getByText('taken · Ada')).toBeTruthy();
    expect(screen.getAllByText('AI is playing')).toHaveLength(1);
    fireEvent.click(join());
    expect(navigate).toHaveBeenCalledWith('/game/abc12?role=detective2&name=Bram&theme=barbie', { replace: true });
  });

  it('joinOverlay_whenAPlayerHasPairedAPhone_stillSaysWhoTookTheSeat', async () => {
    vi.mocked(getPresence).mockResolvedValue({ members: [seat('detective1', 'Ada'), seat('detective1', '')] });
    await act(async () => void render(<JoinOverlay channel="abc12" onJoin={vi.fn()} />));
    expect(screen.getByText('taken · Ada')).toBeTruthy();
  });

  it('joinOverlay_inTheClassicWorld_callsEachSeatByItsCharacterAndNumber', async () => {
    vi.mocked(getPresence).mockResolvedValue({ members: [] });
    await act(async () => void render(<JoinOverlay channel="abc12" onJoin={vi.fn()} />));
    act(() => useGameStateStore.setState({ theme: 'classic' }));
    expect(screen.getByRole('button', { name: /^Pearl/ }).textContent).toBe('PearlDetective 2AI is playing');
  });

  it('joinOverlay_onRollingTheDie_fillsInANameNobodyAtTheTableHas', async () => {
    const { silly } = wording().names;
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const nicknamed = { role: 'detective3', isAI: true, username: aiUsername('detective3', silly[1]) };
    vi.mocked(getGame).mockResolvedValueOnce({ theme: 'barbie', players: [nicknamed] } as GameState);
    vi.mocked(getPresence).mockResolvedValue({ members: [seat('culprit', silly[0])] });
    await act(async () => void render(<JoinOverlay channel="abc12" onJoin={vi.fn()} />));
    expect(screen.getByText(`AI is playing · ${silly[1]}`)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Suggest a name' }));
    expect(screen.getByRole<HTMLInputElement>('textbox').value).toBe(silly[2]);

    fireEvent.click(join());
    const seatChosen = new URLSearchParams({ role: 'detective1', name: silly[2], theme: 'barbie' });
    expect(navigate).toHaveBeenCalledWith(`/game/abc12?${seatChosen}`, { replace: true });
  });

  it('joinOverlay_whileTheSquadGathers_introducesEmptySeatsByTheirNicknames', async () => {
    const empty = { role: 'detective2', isAI: false, username: 'AI_Biscuit' };
    vi.mocked(getGame).mockResolvedValueOnce({ theme: 'classic', players: [empty] } as GameState);
    vi.mocked(getPresence).mockResolvedValue({ members: [seat('culprit', 'Sam')] });
    await act(async () => void render(<JoinOverlay channel="abc12" onJoin={vi.fn()} />));
    expect(screen.getByText('Biscuit')).toBeTruthy();
  });

  it('joinOverlay_withANameNobodyCanSee_asksForAnother', async () => {
    vi.mocked(getPresence).mockResolvedValue({ members: [] });
    await act(async () => void render(<JoinOverlay channel="abc12" onJoin={vi.fn()} />));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '\u3164' } });
    expect(join()).toHaveProperty('disabled', true);
  });

  it('joinOverlay_whenSomeoneTakesTheSeatFirst_movesOnToTheNextOne', async () => {
    vi.mocked(getPresence).mockResolvedValue({ members: [] });
    await act(async () => void render(<JoinOverlay channel="abc12" onJoin={vi.fn()} />));
    vi.mocked(getPresence).mockResolvedValue({ members: [seat('detective1', 'Ada')] });
    await act(() => vi.advanceTimersByTimeAsync(4500));
    fireEvent.click(join());
    expect(navigate).toHaveBeenCalledWith(expect.stringContaining('role=detective2'), { replace: true });
  });
});
