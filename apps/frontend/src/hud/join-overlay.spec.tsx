// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { getPresence } from '../net/rest-client';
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

  it('joinOverlay_whenSomeoneTakesTheSeatFirst_movesOnToTheNextOne', async () => {
    vi.mocked(getPresence).mockResolvedValue({ members: [] });
    await act(async () => void render(<JoinOverlay channel="abc12" onJoin={vi.fn()} />));
    vi.mocked(getPresence).mockResolvedValue({ members: [seat('detective1', 'Ada')] });
    await act(() => vi.advanceTimersByTimeAsync(4500));
    fireEvent.click(join());
    expect(navigate).toHaveBeenCalledWith(expect.stringContaining('role=detective2'), { replace: true });
  });
});
