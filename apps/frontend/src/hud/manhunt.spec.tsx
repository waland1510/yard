// @vitest-environment jsdom

import { act, render, screen } from '@testing-library/react';
import type { RoleType } from '@yard/shared-utils';
import { stopsByRoad } from '../core/manhunt';
import { manhuntDemoState } from '../core/manhunt-demo';
import { createManhuntScore } from '../core/manhunt-score';
import { useCallStore } from '../stores/call-store';
import { useGameStateStore } from '../stores/game-state-store';
import { useManhuntStore } from '../stores/manhunt-store';
import { useRunnerStore } from '../stores/runner-store';
import { installMatchMedia } from '../test/match-media';
import { Manhunt } from './manhunt';

vi.mock('../core/manhunt-score', () => ({ createManhuntScore: vi.fn() }));

const { players } = manhuntDemoState();
const [{ position: hideout }, , { position: hunter }] = players;
const nearHunter = stopsByRoad(hunter);
const sit = (role: RoleType, viewingAs: RoleType | null = null) => {
  useRunnerStore.getState().setIdentity(role, 'Me');
  useRunnerStore.getState().setViewingAs(viewingAs);
};

describe('Manhunt', () => {
  beforeEach(() => {
    installMatchMedia();
    Element.prototype.animate = vi.fn();
    useGameStateStore.getState().applyServerState(manhuntDemoState());
  });
  afterEach(() => {
    act(() => {
      sit('detective1');
      useRunnerStore.setState({ pairingRole: null });
      useCallStore.setState({ othersInCall: 0 });
      useGameStateStore.getState().reset();
    });
  });

  it('manhunt_asMrX_feelsTheNearestDetective', () => {
    sit('culprit');
    render(<Manhunt />);
    expect(useManhuntStore.getState().danger).toMatchObject({ stops: 2, node: hunter });
  });

  it('manhunt_pairedPhoneJoinsCall_stopsProximitySoundsButKeepsTheVisualWarning', () => {
    sit('culprit');
    useRunnerStore.setState({ pairingRole: 'viewer' });
    const stop = vi.fn();
    vi.mocked(createManhuntScore).mockReturnValueOnce({ heartbeat: vi.fn(), siren: vi.fn(), closeCall: vi.fn(), stop });
    render(<Manhunt />);
    act(() => useCallStore.setState({ othersInCall: 1 }));
    expect(stop).toHaveBeenCalledOnce();
    expect(useManhuntStore.getState().danger).toMatchObject({ stops: 2, node: hunter });
  });

  it('manhunt_asDetective_staysEmptyAndLearnsNothing', () => {
    sit('detective1');
    const { container } = render(<Manhunt />);
    expect(container.innerHTML).toBe('');
    expect(useManhuntStore.getState().danger).toBeNull();
  });

  it('manhunt_detectiveViewingAsMrX_learnsNothing', () => {
    sit('detective1', 'culprit');
    render(<Manhunt />);
    expect(useManhuntStore.getState().danger).toBeNull();
  });

  it('manhunt_narrowEscape_isAnnouncedOnce', () => {
    sit('culprit');
    render(<Manhunt />);
    const next = [...stopsByRoad(hideout)].find(([node, away]) => away === 1 && nearHunter.get(node) === 1)?.[0] ?? 0;
    const out =
      [...stopsByRoad(next)].find(
        ([node, away]) => away === 1 && (nearHunter.get(node) ?? 0) >= 2 && node !== hideout
      )?.[0] ?? hideout;
    const go = (position: number) => {
      const store = useGameStateStore.getState();
      store.appendMove({ role: 'culprit', type: 'taxi', position });
      store.setPosition('culprit', position);
    };
    act(() => {
      useGameStateStore.getState().applyServerState({
        ...manhuntDemoState(),
        players: players.filter((p) => p.role === 'culprit' || p.position === hunter),
      });
      go(next);
    });
    expect(screen.queryByRole('status')).toBeNull();
    act(() => go(out));
    expect(screen.getByRole('status').textContent).toContain('was one stop away');
  });
});

it('manhunt_whenViewingADetective_retiresThePrivateWarningAndAlarm', () => {
  installMatchMedia(true);
  useGameStateStore.getState().applyServerState({ ...manhuntDemoState(), theme: 'barbie' });
  const score = { heartbeat: vi.fn(), siren: vi.fn(), closeCall: vi.fn(), stop: vi.fn() };
  vi.mocked(createManhuntScore).mockReturnValueOnce(score);
  sit('culprit');
  const { container } = render(<Manhunt />);
  expect(score.siren).toHaveBeenCalledWith('barbie');
  expect(score.heartbeat).toHaveBeenCalled();
  expect(container.querySelector<HTMLElement>('.manhunt-dread')?.style.opacity).toBeTruthy();
  act(() => useRunnerStore.getState().setViewingAs('detective1'));
  expect(score.stop).toHaveBeenCalledOnce();
  expect(container.innerHTML).toBe('');
  expect(useManhuntStore.getState()).toMatchObject({ danger: null, closeCall: null, alarms: 0 });
  act(() => useGameStateStore.getState().reset());
});
