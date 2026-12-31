// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { RoleType } from '@yard/shared-utils';
import { StrictMode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { nextGames } from '../core/rematch';
import { getTheme, type ThemeName } from '../core/theme-registry';
import { openGame } from '../net/open-game';
import { SetupFlow } from '../setup/setup-flow';
import { useRunnerStore } from '../stores/runner-store';
import { installDialog } from '../test/dialog';
import { installMatchMedia } from '../test/match-media';
import { Rematch } from './rematch';

vi.mock('../net/open-game', () => ({ openGame: vi.fn() }));
vi.mock('../net/rest-client', () => ({ recordVisit: vi.fn(), getGame: vi.fn() }));

function finish(theme: ThemeName, role: RoleType | null, channel: string) {
  const onStart = vi.fn();
  render(
    <StrictMode>
      <MemoryRouter initialEntries={['/end']}>
        <Routes>
          <Route path="/end" element={<Rematch theme={getTheme(theme)} role={role} channel={channel} />} />
          <Route path="/" element={<SetupFlow onStart={onStart} />} />
        </Routes>
      </MemoryRouter>
    </StrictMode>
  );
  return onStart;
}

const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });

describe('Rematch', () => {
  beforeEach(() => {
    installDialog();
    installMatchMedia(false);
    useRunnerStore.setState({ lastUsername: 'Ada', lastGamePath: '' });
    vi.mocked(openGame).mockReset().mockResolvedValue({ channel: 'fresh' });
  });

  it.each([
    ['classic', 'detective4', 'quick-hard-old', 'Play again', 'detective4', 'quick', 'hard'],
    ['toronto', 'culprit', 'easy-old', 'Play again', 'culprit', 'full', 'easy'],
    ['barbie', 'culprit', 'quick-old', 'Switch sides', 'detective1', 'quick', 'normal'],
    ['harry-potter', 'detective5', 'hard-old', 'Switch sides', 'culprit', 'full', 'hard'],
    ['hunger-games', 'culprit', 'quick-easy-old', 'Raise the stakes', 'culprit', 'quick', 'normal'],
    ['classic', 'detective2', 'old', 'Raise the stakes', 'detective2', 'full', 'hard'],
    ['classic', 'detective1', 'quick-rookie-old', 'Raise the stakes', 'detective1', 'quick', 'easy'],
  ] as const)(
    'rematch_in %s as %s on %s_%s opens one fresh game',
    async (theme, role, channel, action, seat, length, difficulty) => {
      const onStart = finish(theme, role, channel);
      fireEvent.click(button(action));
      await waitFor(() => expect(onStart).toHaveBeenCalledTimes(1));
      expect(openGame).toHaveBeenCalledTimes(1);
      expect(openGame).toHaveBeenCalledWith(
        { theme, withAI: true, length, difficulty },
        seat,
        expect.any(AbortSignal),
        useRunnerStore.getState().squadNames[theme]
      );
      expect(onStart).toHaveBeenCalledWith({ theme, role: seat, channel: 'fresh', name: 'Ada' });
    }
  );

  it('rematch_onHard_explainsTheLimit', () => {
    finish('toronto', 'detective3', 'quick-hard-old');
    expect(button('Raise the stakes').disabled).toBe(true);
    expect(button('Raise the stakes').textContent).toContain('Already on Hard');
    expect(button('Play again').disabled).toBe(false);
  });

  it('rematch_forASpectator_offersOnlySetup', () => {
    finish('barbie', null, 'old');
    expect(screen.getAllByRole('button')).toEqual([button('New game')]);
  });

  it('rematch_newGame_letsThePlayerChangeThePreviousChoices', async () => {
    const onStart = finish('toronto', 'detective3', 'quick-hard-old');
    fireEvent.click(button('New game'));
    expect(openGame).not.toHaveBeenCalled();
    fireEvent.change(screen.getByRole('textbox', { name: 'What’s your name?' }), { target: { value: 'Pat' } });
    fireEvent.click(button('Start game'));
    await waitFor(() =>
      expect(onStart).toHaveBeenCalledWith({ theme: 'toronto', role: 'detective3', channel: 'fresh', name: 'Pat' })
    );
    expect(vi.mocked(openGame).mock.calls[0][0]).toEqual({
      theme: 'toronto',
      withAI: true,
      length: 'quick',
      difficulty: 'hard',
    });
  });

  it('rematch_afterRefusal_retriesWithTheSameBeginnerOpponent', async () => {
    vi.mocked(openGame).mockResolvedValueOnce(null);
    const onStart = finish('classic', 'detective1', 'quick-rookie-old');
    fireEvent.click(button('Play again'));
    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(onStart).toHaveBeenCalledTimes(1));
    expect(vi.mocked(openGame).mock.calls.map(([request]) => request.rookie)).toEqual([true, true]);
  });

  it('rematch_fromHistory_showsSetupWithoutStartingAnotherGame', () => {
    const state = nextGames('quick-old', 'barbie', 'culprit').again;
    render(
      <MemoryRouter initialEntries={[{ pathname: '/', state }]}>
        <SetupFlow onStart={vi.fn()} />
      </MemoryRouter>
    );
    expect(button('Start game')).toBeTruthy();
    expect(openGame).not.toHaveBeenCalled();
  });
});
