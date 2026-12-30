// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { Move, Player, RoleType } from '@yard/shared-utils';
import { characterFor, getTheme } from '../core/theme-registry';
import { getConnections } from '../game/connections';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { useSquadPinStore } from '../stores/squad-pin-store';
import { type MinimapHandle, StreetMinimap } from './street-minimap';

const player = (role: RoleType, position: number): Player => ({
  role,
  position,
  id: position,
  username: role,
  taxiTickets: 5,
  busTickets: 3,
  undergroundTickets: 2,
});
const moves = (hidden: number): Move[] =>
  [hidden, 52, 13, hidden].map((position) => ({ role: 'culprit', type: 'taxi', position }));
const handle: { current: MinimapHandle | null } = { current: null };
const street = (hidden: number, viewerRole: RoleType = 'detective1', secretArmed = false) => (
  <StreetMinimap
    ref={handle}
    currentNodeId={13}
    players={[player('culprit', hidden), player('detective1', 13), player('detective2', 23), player('detective3', 199)]}
    viewerRole={viewerRole}
    connections={getConnections(13)}
    tickets={{ taxi: 1, bus: 0, underground: 0, secret: 1 }}
    blocked={new Map([[23, 'detective2']])}
    secretArmed={secretArmed}
  />
);

beforeEach(() => {
  useGameStateStore.setState({ status: 'active', theme: 'classic', moves: moves(14), channel: 'test' });
  useSquadPinStore.setState({ pins: [{ role: 'detective2', node: 67 }] });
  useRunnerStore.setState({ heatmapEnabled: true, viewMode: 'fpv' });
});
afterEach(cleanup);

it.each(['classic', 'barbie', 'toronto', 'harry-potter', 'hunger-games'] as const)(
  'streetMinimap_%s_changesToHiddenStopsCannotAffectTheRenderedMapOrItsLabels',
  (theme) => {
    useGameStateStore.setState({ theme });
    const view = render(street(14));
    const button = screen.getByRole('button', { name: 'Open the map' });
    expect(button.dataset.theme).toBe(theme);
    expect(button.querySelectorAll('image')).toHaveLength(1);
    expect(button.querySelector('image')?.getAttribute('href')).toBe(characterFor(getTheme(theme), 'detective2').image);
    expect(button.querySelector('.mini-sighting')).toBeTruthy();
    expect(button.title).toMatch(/1 round ago/);
    expect(button.querySelector('.mini-possible')).toBeTruthy();
    expect(button.querySelector('.mini-pin')).toBeTruthy();
    const before = view.container.innerHTML;
    act(() => useGameStateStore.setState({ moves: moves(199) }));
    view.rerender(street(199));
    expect(view.container.innerHTML).toBe(before);
    act(() => useRunnerStore.setState({ heatmapEnabled: false }));
    expect(button.querySelector('.mini-possible')).toBeNull();
    expect(button.querySelector('.mini-sighting')).toBeTruthy();
    fireEvent.click(button);
    expect(useRunnerStore.getState().viewMode).toBe('map');
  }
);

it('streetMinimap_beforeFirstRevealHasNoSightingAndShowsOnlyUnblockedAffordableRoutes', () => {
  useGameStateStore.setState({ moves: moves(14).slice(0, 2) });
  const view = render(street(14));
  expect(document.querySelector('.mini-sighting')).toBeNull();
  expect(document.querySelectorAll('.mini-route')).toHaveLength(3);
  view.rerender(street(13, 'culprit', true));
  expect(document.querySelectorAll('.mini-route')).toHaveLength(
    getConnections(13).filter((c) => c.targetNodeId !== 23).length
  );
  expect(document.querySelector('.mini-pin')).toBeNull();
});

it('streetMinimap_walkingFadesUntilThePlayerRests', () => {
  vi.useFakeTimers();
  try {
    render(street(14));
    const button = screen.getByRole('button', { name: 'Open the map' });
    act(() => handle.current?.footstep());
    act(() => void vi.advanceTimersByTime(600));
    act(() => handle.current?.footstep());
    act(() => void vi.advanceTimersByTime(600));
    expect(button.dataset.walking).toBe('true');
    act(() => void vi.advanceTimersByTime(300));
    expect(button.dataset.walking).toBe('false');
  } finally {
    vi.useRealTimers();
  }
});
