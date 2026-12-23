// @vitest-environment jsdom

import { act, fireEvent, render } from '@testing-library/react';
import { StrictMode } from 'react';
import { DEFAULT_MIX } from '../core/sound-levels';
import { type StreetAmbience, startStreetAmbience } from '../core/street-ambience';
import { useCallStore } from '../stores/call-store';
import { useRunnerStore } from '../stores/runner-store';
import { StreetSounds } from './journey-street';

vi.mock('../core/street-ambience', () => ({ startStreetAmbience: vi.fn() }));

const streets: StreetAmbience[] = [];
const playing = () => streets.filter(({ stop }) => vi.mocked(stop).mock.calls.length === 0).length;

function hideTab(hidden: boolean) {
  Object.defineProperty(document, 'hidden', { configurable: true, value: hidden });
  fireEvent(document, new Event('visibilitychange'));
}

describe('StreetSounds', () => {
  beforeEach(() => {
    streets.length = 0;
    vi.mocked(startStreetAmbience).mockReset();
    vi.mocked(startStreetAmbience).mockImplementation(() => {
      const street = { wake: vi.fn(), stop: vi.fn() };
      streets.push(street);
      return street;
    });
    useRunnerStore.getState().setIdentity('detective1', 'Me');
  });
  afterEach(() => {
    act(() => {
      useRunnerStore.getState().reset();
      useRunnerStore.setState({ muted: false, mix: DEFAULT_MIX, revealing: false, pairingRole: null });
      useCallStore.setState({ joined: false, joining: false, othersInCall: 0 });
    });
    hideTab(false);
  });

  it('streetSounds_mutedSightingCallOrHiddenTab_giveWayAndComeBack', () => {
    render(<StreetSounds node={42} />);
    expect(playing()).toBe(1);
    const interruptions: [() => void, () => void][] = [
      [
        () => useRunnerStore.getState().setChannel('effects', { on: false }),
        () => useRunnerStore.getState().setChannel('effects', { on: true }),
      ],
      [() => useRunnerStore.setState({ muted: true }), () => useRunnerStore.setState({ muted: false })],
      [() => useRunnerStore.setState({ revealing: true }), () => useRunnerStore.setState({ revealing: false })],
      [() => useCallStore.setState({ joined: true }), () => useCallStore.setState({ joined: false })],
      [() => hideTab(true), () => hideTab(false)],
    ];
    for (const [begin, end] of interruptions) {
      act(begin);
      expect(playing()).toBe(0);
      act(end);
      expect(playing()).toBe(1);
    }
  });

  it('streetSounds_namedPlaceOrRide_staySilent', () => {
    const { rerender } = render(<StreetSounds node={42} />);
    rerender(<StreetSounds node={null} />);
    expect(playing()).toBe(0);
  });

  it('streetSounds_nextStop_changesStreet', () => {
    const { rerender } = render(<StreetSounds node={42} />);
    rerender(<StreetSounds node={43} />);
    expect(playing()).toBe(1);
    expect(vi.mocked(startStreetAmbience).mock.lastCall?.[0]).toMatchObject({ node: 43, siren: true });
  });

  it('streetSounds_forMrX_leaveTheSirenToTheManhunt', () => {
    useRunnerStore.getState().setIdentity('culprit', 'Me');
    render(<StreetSounds node={42} />);
    expect(vi.mocked(startStreetAmbience).mock.lastCall?.[0]).toMatchObject({ siren: false });
  });

  it('streetSounds_inStrictMode_leaveOneStreetPlayingAndNoneAfter', () => {
    const { unmount } = render(<StreetSounds node={42} />, { wrapper: StrictMode });
    expect(playing()).toBe(1);
    fireEvent.click(document.body);
    expect(streets.flatMap(({ wake }) => vi.mocked(wake).mock.calls)).toHaveLength(1);
    unmount();
    expect(playing()).toBe(0);
  });
});
