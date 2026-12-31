// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { aiUsername, type Player, type RoleType } from '@yard/shared-utils';
import { getTheme } from '../core/theme-registry';
import { ALL_NODE_IDS } from '../game/london-coords';
import { installMatchMedia } from '../test/match-media';

vi.mock('@googlemaps/js-api-loader', () => ({
  setOptions: vi.fn(),
  importLibrary: vi.fn(() => new Promise(() => undefined)),
}));

/** Stands in for the whole of google.maps: anything can be called, built or read. */
function anything(): unknown {
  const self: unknown = new Proxy(vi.fn(), {
    get: (_, key) => (key === Symbol.toPrimitive ? () => 1 : key === 'then' ? undefined : self),
    apply: () => self,
    construct: () => self as object,
  });
  return self;
}

const player = (role: RoleType, position: number): Player => ({
  id: position,
  role,
  position,
  username: aiUsername(role),
  taxiTickets: 5,
  busTickets: 5,
  undergroundTickets: 5,
});
const PLAYERS = [player('culprit', 67), player('detective1', 13)];
const runner = async () => (await import('../stores/runner-store')).useRunnerStore.getState();
const night = () => screen.queryByLabelText('Map of London at night');

async function renderMap(viewerRole: RoleType, culpritMoveCount = 1, touchTour = false) {
  const { MapSurface } = await import('./map-surface');
  return render(
    <MapSurface
      currentNodeId={13}
      touchTour={touchTour}
      connections={[{ kind: 'taxi', targetNodeId: 23, direction: 'south', slotIndex: 0 }]}
      isMyTurn
      currentTurnRole={viewerRole}
      viewerRole={viewerRole}
      players={PLAYERS}
      culpritMoveCount={culpritMoveCount}
      tickets={{ taxi: 1, bus: 1, underground: 1, secret: 0 }}
      blocked={new Map()}
      secretArmed={false}
      onConnectionClick={vi.fn()}
    />
  );
}

describe('MapSurface', () => {
  // The first import compiles the whole map, which can outlast a test's own time limit.
  beforeAll(async () => void (await import('./map-surface')), 30_000);
  beforeEach(async () => {
    vi.resetModules();
    await import('../test/english');
    vi.useFakeTimers();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    window.localStorage.clear();
    installMatchMedia();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = vi.fn();
        disconnect = vi.fn();
      }
    );
  });
  afterEach(async () => {
    cleanup();
    vi.useRealTimers();
    // The scenery loads lazily, and would otherwise arrive in the next test before its wording does.
    await vi.dynamicImportSettled();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('mapSurface_onTheTouchTour_usesTheLocalMapWithoutChangingTheSavedChoice', async () => {
    vi.stubEnv('VITE_GOOGLE_MAPS_API_KEY', 'key');
    (await runner()).setMapChoice('google');
    await renderMap('detective1', 1, true);
    expect(night()).toBeTruthy();
    expect(document.querySelector('.tour-search')).toBeTruthy();
    expect((await runner()).mapChoice).toBe('google');
    expect((await runner()).googleFailed).toBe(false);
  });

  it('mapSurface_withoutAGoogleKey_showsTheNightMap', async () => {
    vi.stubEnv('VITE_GOOGLE_MAPS_API_KEY', '');
    await renderMap('detective1');
    expect(night()).toBeTruthy();
    expect((await runner()).googleFailed).toBe(true);
  });

  it('mapSurface_whenGoogleRefusesTheKey_switchesToTheNightMap', async () => {
    vi.stubEnv('VITE_GOOGLE_MAPS_API_KEY', 'key');
    await renderMap('detective1');
    expect(night()).toBeNull();
    act(() => (window as unknown as { gm_authFailure: () => void }).gm_authFailure());
    expect(night()).toBeTruthy();
  });

  it('mapSurface_whenGoogleNeverArrives_switchesToTheNightMap', async () => {
    vi.stubEnv('VITE_GOOGLE_MAPS_API_KEY', 'key');
    await renderMap('detective1');
    act(() => void vi.advanceTimersByTime(7900));
    expect(night()).toBeNull();
    act(() => void vi.advanceTimersByTime(200));
    expect(night()).toBeTruthy();
  });

  it('mapSurface_whenGoogleLoads_staysUntilThePlayerSwitches', async () => {
    vi.stubEnv('VITE_GOOGLE_MAPS_API_KEY', 'key');
    const maps = anything() as typeof google.maps;
    vi.stubGlobal('google', { maps });
    const { importLibrary } = await import('@googlemaps/js-api-loader');
    vi.mocked(importLibrary).mockResolvedValue(maps as never);
    await renderMap('detective1');
    await act(async () => void (await vi.advanceTimersByTimeAsync(20_000)));
    expect(importLibrary).toHaveBeenCalledWith('maps');
    expect(night()).toBeNull();
    expect(screen.getByRole('button', { name: 'Look around' })).toBeTruthy();

    const { setMapChoice } = await runner();
    act(() => setMapChoice('night'));
    expect(night()).toBeTruthy();
    expect(screen.queryByText(/isn’t loading/)).toBeNull();
    expect(window.localStorage.getItem('yard-fpv-runner-prefs')).toContain('"mapChoice":"night"');

    act(() => setMapChoice('google'));
    expect(night()).toBeNull();
  });

  it.each([
    ['phone', {}, true],
    ['phone', { mapChoice: 'google' }, false],
    ['desktop', {}, false],
    ['desktop', { mapChoice: 'night' }, true],
    ['desktop', { nightMap: true }, true],
    ['phone', { nightMap: false }, true],
  ] as const)('mapSurface_on%s_withSaved%o_startsOnTheNightMap: %s', async (deviceType, saved, expected) => {
    vi.stubEnv('VITE_GOOGLE_MAPS_API_KEY', 'key');
    const { importLibrary } = await import('@googlemaps/js-api-loader');
    vi.mocked(importLibrary).mockReturnValue(new Promise(() => undefined));
    window.localStorage.setItem('yard-fpv-runner-prefs', JSON.stringify(saved));
    vi.resetModules();
    await import('../test/english');
    const { useRunnerStore } = await import('../stores/runner-store');
    useRunnerStore.getState().setDeviceType(deviceType);
    await renderMap('detective1');
    expect(night() !== null).toBe(expected);
  });

  it('squadPins_onTheGoogleMap_areDrawnAndPlacedByTappingAStop', async () => {
    vi.stubEnv('VITE_GOOGLE_MAPS_API_KEY', 'key');
    const drawn: { title?: string; cursor?: string; map: unknown; tap?: () => void }[] = [];
    class Marker {
      private readonly self: (typeof drawn)[number];
      constructor(options: (typeof drawn)[number]) {
        this.self = { ...options };
        drawn.push(this.self);
      }
      addListener(event: string, tap: () => void) {
        if (event === 'click') this.self.tap = tap;
        return { remove: vi.fn() };
      }
      setMap(map: unknown) {
        this.self.map = map;
      }
      setIcon = vi.fn();
    }
    const rest = anything() as Record<string, unknown>;
    const maps = new Proxy(rest, { get: (target, key) => (key === 'Marker' ? Marker : Reflect.get(target, key)) });
    vi.stubGlobal('google', { maps });
    const { importLibrary } = await import('@googlemaps/js-api-loader');
    vi.mocked(importLibrary).mockResolvedValue(rest as never);
    const { useSquadPinStore } = await import('../stores/squad-pin-store');
    const { useRunnerStore } = await import('../stores/runner-store');
    useRunnerStore.getState().setIdentity('detective1', 'Ada');
    useSquadPinStore.getState().share([{ role: 'detective2', node: 46 }]);
    await renderMap('detective1');
    await act(async () => void (await vi.advanceTimersByTimeAsync(100)));
    const showing = () => drawn.filter(({ map }) => map);
    expect(showing().filter(({ title }) => title?.includes('thinks Mr. X is at King’s Cross'))).toHaveLength(1);

    const portrait = showing().find(({ title }) => title?.endsWith(', Baker Street'));
    act(() => portrait?.tap?.());
    expect(document.querySelectorAll('.player-card .player-fares span')).toHaveLength(3);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(document.querySelector('.player-card')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Pin a stop/ }));
    const targets = showing().filter(({ cursor }) => cursor === 'crosshair');
    expect(targets).toHaveLength(ALL_NODE_IDS.length);
    act(() => targets[ALL_NODE_IDS.indexOf(67)].tap?.());
    expect(useSquadPinStore.getState().pins).toContainEqual({ role: 'detective1', node: 67 });
    expect(showing().filter(({ cursor }) => cursor === 'crosshair')).toHaveLength(0);
    expect(showing().filter(({ title }) => title?.includes('thinks'))).toHaveLength(2);
  });

  it('suspectLamps_whenADetectiveAsks_lightEveryPossibleStop', async () => {
    vi.stubEnv('VITE_GOOGLE_MAPS_API_KEY', '');
    const view = await renderMap('detective1');
    const lit = () => view.container.querySelectorAll('.suspect-lamp[data-lit="true"]').length;
    const ask = screen.getByRole('button', { name: /Where is Mr\. X\?/ });
    expect(lit()).toBe(0);

    fireEvent.click(ask);
    // Eighteen starting stops, less the one this detective is standing on.
    expect(lit()).toBe(17);
    expect(ask.textContent).toContain('17 stops');

    fireEvent.click(ask);
    expect(lit()).toBe(0);
  });

  it('suspectLamps_forMrX_areNotOffered', async () => {
    vi.stubEnv('VITE_GOOGLE_MAPS_API_KEY', '');
    await renderMap('culprit');
    expect(screen.queryByRole('button', { name: /Where is/ })).toBeNull();
  });

  it.each([
    ['detective1', 1, false],
    ['detective1', 3, true],
    ['culprit', 1, true],
  ] as const)('nightMap_seenBy%s_afterMove%i_showsMrX: %s', async (viewer, moves, shown) => {
    vi.stubEnv('VITE_GOOGLE_MAPS_API_KEY', '');
    const { useGameStateStore } = await import('../stores/game-state-store');
    useGameStateStore.setState({
      moves: Array.from({ length: moves }, () => ({ role: 'culprit', type: 'taxi', position: 67 })),
    });
    await renderMap(viewer, moves);
    expect(screen.queryByText(/^Mr\. X, /) !== null).toBe(shown);
    expect(document.body.innerHTML.includes(getTheme('classic').characters.culprit.image)).toBe(shown);
    if (!shown) expect(document.body.innerHTML).not.toContain('culprit');
    expect(screen.getByText(`${getTheme('classic').characters.detectives[0].name}, Baker Street`)).toBeTruthy();
  });
});
