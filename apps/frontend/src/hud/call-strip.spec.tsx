import { act, render, screen } from '@testing-library/react';
import type { CallPeer } from '../net/call-mesh';
import { useCallStore } from '../stores/call-store';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { CallStrip } from './call-strip';

const caller = (clientId: string, role: string, username: string): CallPeer => ({
  clientId,
  role,
  username,
  mic: true,
  cam: false,
  stream: null,
  connection: 'connected',
});

it.each([
  ['classic', 'Mr. X', 'Pearl'],
  ['barbie', 'Dazzle', 'Juno'],
] as const)('callStrip_in %s_saysWhomEverybodyPlays', (theme, fugitive, rookie) => {
  useGameStateStore.setState({ theme });
  useRunnerStore.setState({ myRole: 'detective2', myName: 'Ada' });
  useCallStore.setState({
    available: true,
    joined: true,
    peers: [caller('a', 'culprit', 'Sam'), caller('b', 'detective2', ''), caller('c', '', 'Val')],
  });
  render(<CallStrip />);
  expect(screen.getByRole('region', { name: 'Call participants' }).textContent).toBe(
    ['A', `You · ${rookie}`, 'S', `Sam · ${fugitive}`, rookie[0], rookie, 'V', 'Val'].join('')
  );
  act(() => useGameStateStore.getState().reset());
});

it('callStrip_forANameStartingWithAnEmoji_neverCutsItInHalf', () => {
  useCallStore.setState({ available: true, joined: true, peers: [caller('a', '', '🦊 fox')] });
  render(<CallStrip />);
  expect(screen.getByText('🦊F')).toBeTruthy();
});
