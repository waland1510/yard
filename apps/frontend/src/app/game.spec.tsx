import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { type GameState, type Player, rulesFor } from '@yard/shared-utils';
import { MemoryRouter } from 'react-router-dom';
import * as THREE from 'three';
import { play as playSfx } from '../core/audio-bus';
import { notifications } from '../core/notification-service';
import { TOUR_LEGS } from '../core/tour-walk';
import { StreetSounds } from '../hud/journey-street';
import { wording } from '../i18n/wording';
import { getCompanionSession } from '../net/companion-session';
import { getGame, updatePlayer } from '../net/rest-client';
import { getWebSocketClient } from '../net/websocket-singleton';
import { useCallStore } from '../stores/call-store';
import { useGameStateStore } from '../stores/game-state-store';
import { useJourneyStore } from '../stores/journey-store';
import { selectActiveSurface, useRunnerStore } from '../stores/runner-store';
import { useTourStore } from '../stores/tour-store';
import { FakeAudio, installFakeAudio } from '../test/fake-audio';
import { installFakeCanvas } from '../test/fake-canvas';
import { installMatchMedia } from '../test/match-media';
import { stepInside } from '../three/boarding';
import { createPovControls } from '../three/controls';
import { drive } from '../three/drive';
import { raiseIntersection } from '../three/intersection';
import { playRide } from '../three/ride';
import type { RideStage } from '../three/ride-stage';
import { createVehicle } from '../three/vehicle-factory';
import type { VehicleHandle } from '../three/vehicle-kit';
import { createWorld, type World } from '../three/world';
import { Game } from './game';

const { prepare } = vi.hoisted(() => ({ prepare: vi.fn() }));

vi.mock('../core/audio-bus', { spy: true });
vi.mock('../three/world', () => ({
  createWorld: vi.fn(() => ({
    scene: new THREE.Scene(),
    camera: new THREE.PerspectiveCamera(),
    renderer: {},
    addTick: () => () => undefined,
    setQuality: vi.fn(),
    setRoofs: vi.fn(),
    setShelter: vi.fn(),
    setAtmosphere: vi.fn(),
    setPaused: vi.fn(),
    setCovered: vi.fn(),
    holdDetail: vi.fn(),
    setBackdrop: vi.fn(),
    setPace: vi.fn(),
    setTorch: vi.fn(),
    prepare,
    prepareHidden: vi.fn(async () => undefined),
    destroy: vi.fn(),
  })),
}));
vi.mock('../three/ride', () => ({ playRide: vi.fn() }));
vi.mock('../three/drive', () => ({ drive: vi.fn() }));
vi.mock('../three/boarding', () => ({ stepInside: vi.fn(async () => undefined) }));
vi.mock('../three/intersection', async (load) => ({
  ...(await load<object>()),
  // biome-ignore lint/correctness/useYield: the real one pauses on the way.
  raiseIntersection: vi.fn(function* () {
    return {
      group: new THREE.Group(),
      exitAnchors: {
        north: new THREE.Vector3(),
        south: new THREE.Vector3(),
        east: new THREE.Vector3(),
        west: new THREE.Vector3(),
      },
      berths: {},
      tick: vi.fn(),
      dispose: vi.fn(),
    };
  }),
}));
vi.mock('../three/vehicle-factory', { spy: true });
vi.mock('../three/controls', { spy: true });
vi.mock('../net/websocket-singleton', () => {
  const client = {
    setHandlers: vi.fn(),
    connect: vi.fn(),
    disconnect: vi.fn(),
    send: vi.fn(() => true),
    rename: vi.fn(),
    isCompanionReady: () => true,
  };
  return { getWebSocketClient: () => client };
});
vi.mock('../net/rest-client', async (load) => ({
  ...(await load<object>()),
  getGame: vi.fn(async () => null),
  updatePlayer: vi.fn(async () => true),
}));
vi.mock('../hud/map-surface', () => ({ MapSurface: () => null }));
vi.mock('../hud/hud-shell', () => ({ HudShell: () => null }));
vi.mock('../hud/journey-street', async (load) => ({ ...(await load<object>()), StreetSounds: vi.fn(() => null) }));

function play(role = 'detective1') {
  render(
    <MemoryRouter initialEntries={[`/game/mock-trafalgar-square?role=${role}&theme=classic`]}>
      <Game />
    </MemoryRouter>
  );
  const world: World = vi.mocked(createWorld).mock.results[0].value;
  for (const spy of [world.setQuality, raiseIntersection, createVehicle]) vi.mocked(spy).mockClear();
  const tiers = () => ({
    world: vi.mocked(world.setQuality).mock.calls.flat(),
    streets: vi.mocked(raiseIntersection).mock.calls.map((args) => args[7]?.quality),
    vehicles: [...new Set(vi.mocked(createVehicle).mock.calls.map((args) => args[4]))],
  });
  return { world, tiers };
}

const choose = (graphicsQuality: 'auto' | 'low' | 'high') => act(() => useRunnerStore.setState({ graphicsQuality }));
const NOTHING = { world: [], streets: [], vehicles: [] };
const ONCE = { world: ['low'], streets: ['low'], vehicles: ['low'] };

beforeEach(() => {
  installFakeCanvas();
  installMatchMedia();
  useRunnerStore.setState({ graphicsQuality: 'high', viewMode: 'map' });
  prepare.mockReset();
});

afterEach(() => {
  cleanup();
  useRunnerStore.getState().reset();
  vi.clearAllMocks();
});

it('game_smoothAtStartup_opensTheWorldAtTheSelectedQuality', () => {
  choose('low');
  play();
  expect(createWorld).toHaveBeenCalledWith(expect.any(HTMLCanvasElement), { quality: 'low' });
});

it('game_pictureQualityChanged_rebuildsTheStopOnceAndKeepsTheView', () => {
  const { world, tiers } = play();
  world.camera.rotation.set(0.2, 1.3, 0, 'YXZ');
  choose('low');
  expect(tiers()).toEqual(ONCE);
  expect(world.camera.rotation.y).toBeCloseTo(1.3);
});

it('game_pictureQualityNamedDifferently_buildsNothing', () => {
  const { tiers } = play();
  choose('auto');
  expect(tiers()).toEqual(NOTHING);
});

it.each(['before', 'after'] as const)(
  'game_pictureQualityChanged_%sTheStreetsAreSwapped_rebuildsOutsideTheRide',
  async (when) => {
    const { tiers } = play();
    act(() => useGameStateStore.getState().setCurrentTurn('detective1'));
    let arrive: () => void = () => undefined;
    vi.mocked(playRide).mockImplementation(async (_world, _vehicle, _overlay, _mode, swapScene) => {
      if (when === 'before') choose('low');
      expect(tiers()).toEqual(NOTHING);
      swapScene();
      if (when === 'before') return;
      vi.mocked(raiseIntersection).mockClear();
      vi.mocked(createVehicle).mockClear();
      choose('low');
      expect(tiers()).toEqual(NOTHING);
      await new Promise<void>((resolve) => {
        arrive = resolve;
      });
    });
    const [move] = screen.getAllByRole('button', { name: /^Taxi to/ });
    await act(async () => move.click());
    await act(async () => arrive());
    expect(tiers()).toEqual(ONCE);
  }
);

it('game_pictureQualityChangedUnderAFilm_waitsUntilTheStreetIsSeenAgain', () => {
  const { tiers } = play();
  act(() => useRunnerStore.getState().setRevealing(true));
  choose('low');
  expect(tiers()).toEqual(NOTHING);
  act(() => useRunnerStore.getState().setRevealing(false));
  expect(tiers()).toEqual(ONCE);
});

describe('footsteps during a call', () => {
  beforeEach(() => {
    installFakeAudio();
    useRunnerStore.setState({ pairingRole: null });
  });

  afterEach(() => {
    useCallStore.setState({ joined: false, joining: false, othersInCall: 0 });
    vi.unstubAllGlobals();
  });

  it('game_joiningMidStride_cutsTheTailAndResumesOnlyAfterLeaving', () => {
    play('culprit');
    const [{ onFootfall }] = vi.mocked(createPovControls).mock.calls[0];
    onFootfall?.('step', 1);
    const before = FakeAudio.last;
    const played = before.sources.length;
    expect(played).toBeGreaterThan(0);
    act(() => useCallStore.setState({ joining: true }));
    expect(before.limiter.disconnect).toHaveBeenCalledOnce();
    onFootfall?.('step', 1);
    act(() => useCallStore.setState({ joining: false, joined: true }));
    onFootfall?.('land', 1);
    expect(before.sources).toHaveLength(played);
    expect(FakeAudio.last).toBe(before);
    act(() => useCallStore.setState({ joined: false }));
    onFootfall?.('step', 1);
    expect(FakeAudio.last).not.toBe(before);
    expect(FakeAudio.last.sources.length).toBeGreaterThan(0);
  });

  it.each(['viewer', 'controller'] as const)('game_aCallOnThePaired%s_blocksTheFirstFootstep', (pairingRole) => {
    play('culprit');
    act(() => {
      useRunnerStore.setState({ pairingRole });
      useCallStore.setState({ othersInCall: 1 });
    });
    const [{ onFootfall }] = vi.mocked(createPovControls).mock.calls[0];
    const count = FakeAudio.all.length;
    onFootfall?.('land', 1);
    expect(FakeAudio.all).toHaveLength(count);
    act(() => useCallStore.setState({ othersInCall: 0 }));
    onFootfall?.('step', 1);
    expect(FakeAudio.all).toHaveLength(count + 1);
  });

  it('game_detectiveOnCall_keepsFootstepsUntilViewingAsTheFugitive', () => {
    play();
    act(() => useCallStore.setState({ joined: true }));
    const [{ onFootfall }] = vi.mocked(createPovControls).mock.calls[0];
    onFootfall?.('step', 1);
    const before = FakeAudio.last;
    expect(before.sources.length).toBeGreaterThan(0);
    act(() => useRunnerStore.setState({ viewingAs: 'culprit' }));
    expect(before.limiter.disconnect).toHaveBeenCalledOnce();
    onFootfall?.('land', 1);
    expect(FakeAudio.last).toBe(before);
  });
});

it('game_streetOutOfSight_takesNoKeys', () => {
  useRunnerStore.setState({ viewMode: 'fpv' });
  play();
  const [{ isCovered }] = vi.mocked(createPovControls).mock.calls[0];
  expect(isCovered?.()).toBe(false);
  act(() => useRunnerStore.getState().setRevealing(true));
  expect(isCovered?.()).toBe(true);
  act(() => useRunnerStore.setState({ revealing: false, viewMode: 'map' }));
  expect(isCovered?.()).toBe(true);
});

it('game_secondInARowAsMrX_hasPoliceLights', () => {
  useRunnerStore.setState({ myRole: 'culprit' });
  const { world } = play('culprit');
  const beams: THREE.Object3D[] = [];
  world.scene.traverse((object) => {
    if (object instanceof THREE.SpotLight) beams.push(object);
  });
  expect(beams).toHaveLength(2);
});

it('game_streetStillBehindTheFog_offersNoVehicleToClick', async () => {
  let lift: () => void = () => undefined;
  prepare.mockReturnValueOnce(
    new Promise<void>((resolve) => {
      lift = resolve;
    })
  );
  play();
  const [{ getVehicles }] = vi.mocked(createPovControls).mock.calls[0];
  expect(getVehicles()).toEqual([]);
  await act(async () => lift());
  expect(getVehicles()).not.toEqual([]);
});

it('game_rideFromTheMapBeforeTheFirstStreetIsReady_passesThroughTheFog', async () => {
  const never = new Promise<void>(() => undefined);
  prepare.mockReturnValue(never);
  vi.mocked(playRide).mockReturnValueOnce(never);
  play();
  act(() => useGameStateStore.getState().setCurrentTurn('detective1'));
  const [move] = screen.getAllByRole('button', { name: /^Taxi to/ });
  await act(async () => move.click());
  expect((await screen.findByText('The fog is lifting…')).textContent).toBeTruthy();
});

describe('a ride in the street', () => {
  const myPosition = () => useGameStateStore.getState().players.find(({ role }) => role === 'detective1')?.position;

  async function board() {
    act(() => useGameStateStore.getState().setCurrentTurn('detective1'));
    const [move] = screen.getAllByRole('button', { name: /^Taxi to/ });
    await act(async () => move.click());
  }

  it('game_afterARide_standsThePlayerBesideTheVehicleThatLeadsBack', async () => {
    const { world } = play();
    const from = myPosition();
    vi.mocked(playRide).mockImplementationOnce(async (_world, _vehicle, _overlay, _mode, swapScene) => {
      swapScene();
    });
    await board();
    expect(myPosition()).not.toBe(from);
    const [{ getVehicles }] = vi.mocked(createPovControls).mock.calls[0];
    const back = getVehicles().filter(({ targetNodeId }) => targetNodeId === from);
    const gaps = back.map(({ hitMesh }) =>
      new THREE.Box3().setFromObject(hitMesh).distanceToPoint(world.camera.position)
    );
    expect(Math.min(...gaps)).toBeLessThan(1.5);
    expect(Math.hypot(world.camera.position.x, world.camera.position.z)).toBeGreaterThan(5);
  });

  function holdTheMouse() {
    const canvas = document.querySelector('canvas');
    Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => canvas });
    document.exitPointerLock = vi.fn();
    onTestFinished(() => void Reflect.deleteProperty(document, 'pointerLockElement'));
  }

  it.each([
    ['cinematic', drive],
    ['quick', playRide],
  ] as const)('game_tabDuringA%sRide_doesNotOpenTheMap', async (journeyMode, trip) => {
    useRunnerStore.setState({ viewMode: 'fpv', journeyMode });
    let arrive: () => void = () => undefined;
    vi.mocked(trip).mockReturnValueOnce(
      new Promise<void>((resolve) => {
        arrive = resolve;
      })
    );
    play();
    holdTheMouse();
    const { viewMode } = useRunnerStore.getState();
    await board();
    fireEvent.keyDown(document.body, { key: 'Tab' });
    expect(useRunnerStore.getState().viewMode).toBe(viewMode);
    await act(async () => arrive());
    fireEvent.keyDown(document.body, { key: 'Tab' });
    expect(useRunnerStore.getState().viewMode).toBe('map');
  });

  it('game_tabWhileRunning_opensTheMap', () => {
    useRunnerStore.setState({ viewMode: 'fpv' });
    play();
    holdTheMouse();
    fireEvent.keyDown(document.body, { key: 'Tab', shiftKey: true });
    expect(useRunnerStore.getState().viewMode).toBe('map');
  });
});

describe('a ride on foot', () => {
  const FLOOR = { ready: true, survey: () => undefined, floorAt: () => 0, crowding: () => 0, headroom: () => 9 };
  const myPosition = () => useGameStateStore.getState().players.find(({ role }) => role === 'detective1')?.position;

  async function takeTheBus(script: (stage: RideStage) => Promise<void>) {
    useRunnerStore.setState({ viewMode: 'fpv', journeyMode: 'cinematic' });
    vi.mocked(drive).mockImplementationOnce(script);
    const { world } = play();
    const from = myPosition();
    act(() => useGameStateStore.getState().setCurrentTurn('detective1'));
    const [move] = screen.getAllByRole('button', { name: /^Bus to/ });
    await act(async () => move.click());
    const over = () => vi.waitFor(() => expect(useJourneyStore.getState().journey).toBeNull(), 8000);
    return { world, from, over };
  }

  it('game_busRiddenOnFoot_leavesThePlayerInItAtTheNextStop', async () => {
    const seen: string[] = [];
    let bus: VehicleHandle | undefined;
    let back: VehicleHandle | undefined;
    const { world, from, over } = await takeTheBus(async (stage) => {
      bus = stage.vehicle;
      stage.walkIn(stage.vehicle.group, FLOOR);
      stage.setPhase('riding');
      const next = await stage.changeStreets();
      back = next.back;
      const street = back?.group.parent;
      seen.push(`before: ${street?.visible}, the old bus ${bus.group.parent ? 'here' : 'gone'}`);
      next.reveal();
      seen.push(`after: ${street?.visible}, the old bus ${bus.group.parent ? 'here' : 'gone'}`);
      stage.world.camera.position.set(3, 2, 1);
      stage.world.setRoofs([]);
    });
    expect(bus?.kind).toBe('bus');
    await act(over);
    expect(playRide).not.toHaveBeenCalled();
    expect(seen).toEqual(['before: false, the old bus here', 'after: true, the old bus gone']);
    expect(myPosition()).toBe(bus?.targetNodeId);
    expect(back?.targetNodeId).toBe(from);
    expect(world.camera.position.toArray()).toEqual([3, 2, 1]);
    const [{ getVehicles }] = vi.mocked(createPovControls).mock.calls[0];
    expect(getVehicles()).toContain(back);
    const roofed = getVehicles().filter(({ entrance }) => entrance?.roof);
    expect(roofed.length).toBeGreaterThan(1);
    expect(vi.mocked(world.setRoofs).mock.lastCall?.[0]).toHaveLength(roofed.length);
  });

  it('game_busRiddenOnFoot_mayBeWalkedAboutIn', async () => {
    let walks = false;
    const { over } = await takeTheBus(async (stage) => {
      const [{ getFooting, getVehicles }] = vi.mocked(createPovControls).mock.calls[0];
      const controls = vi.mocked(createPovControls).mock.results[0].value;
      const goAboard = vi.spyOn(controls, 'goAboard');
      stage.walkIn(stage.vehicle.group, FLOOR);
      walks = getFooting() === FLOOR && goAboard.mock.lastCall?.[0] === stage.vehicle.group;
      expect(getVehicles()).toEqual([]);
      (await stage.changeStreets()).reveal();
    });
    await act(over);
    expect(walks).toBe(true);
    const [{ getFooting }] = vi.mocked(createPovControls).mock.calls[0];
    expect(getFooting?.()).not.toBe(FLOOR);
  });

  it.each(['before', 'after'] as const)(
    'game_skipped_%sTheStreetsAreSwapped_standsBesideTheBusThatLeadsBack',
    async (when) => {
      const { world, from, over } = await takeTheBus(async (stage) => {
        stage.walkIn(stage.vehicle.group, FLOOR);
        if (when === 'after') (await stage.changeStreets()).reveal();
        useJourneyStore.getState().journey?.controller.abort();
      });
      await act(over);
      expect(myPosition()).not.toBe(from);
      const [{ getVehicles }] = vi.mocked(createPovControls).mock.calls[0];
      const gaps = getVehicles()
        .filter(({ targetNodeId }) => targetNodeId === from)
        .map(({ hitMesh }) => new THREE.Box3().setFromObject(hitMesh).distanceToPoint(world.camera.position));
      expect(Math.min(...gaps)).toBeLessThan(1.5);
    }
  );

  function buildSlowly(watch = () => undefined as unknown) {
    const usual = vi.mocked(raiseIntersection).getMockImplementation();
    vi.mocked(raiseIntersection).mockImplementationOnce(function* (...args) {
      for (let i = 0; i < 40; i++) {
        const until = performance.now() + 3;
        while (performance.now() < until);
        watch();
        yield;
      }
      if (!usual) throw new Error('no street');
      return yield* usual(...args);
    });
  }

  it('game_skippedWhileTheNextStreetGoesUp_hasOneStreetAndItsVehicles', async () => {
    const { world, over } = await takeTheBus(async (stage) => {
      stage.walkIn(stage.vehicle.group, FLOOR);
      buildSlowly();
      void stage.changeStreets();
      await new Promise((resolve) => setTimeout(resolve, 60));
      useJourneyStore.getState().journey?.controller.abort();
    });
    await act(over);
    const streets = world.scene.children.filter(({ name }) => name.startsWith('street-'));
    expect(streets.map(({ name, visible }) => [name, visible])).toEqual([[`street-${myPosition()}`, true]]);
    const [{ getVehicles }] = vi.mocked(createPovControls).mock.calls[0];
    expect(getVehicles().length).toBeGreaterThan(1);
    expect(getVehicles().filter(({ group }) => group.parent !== streets[0])).toEqual([]);
  });

  const isDark = () => screen.getByTestId('fade').style.background === 'rgb(8, 6, 4)';

  it.each(['before', 'after'] as const)(
    'game_skipped_%sTheStreetsAreSwapped_staysDarkUntilTheNextStreetIsReady',
    async (when) => {
      let ready: () => void = () => undefined;
      const { world, from, over } = await takeTheBus(async (stage) => {
        stage.walkIn(stage.vehicle.group, FLOOR);
        if (when === 'after') await stage.changeStreets();
        prepare.mockReturnValue(
          new Promise<void>((resolve) => {
            ready = resolve;
          })
        );
        useJourneyStore.getState().journey?.controller.abort();
      });
      const street = () => world.scene.children.find(({ name, visible }) => visible && name !== `street-${from}`);
      await act(() => vi.waitFor(() => expect(street()?.name).toMatch(/^street-/)));
      await act(() => new Promise((resolve) => setTimeout(resolve, 120)));
      expect(isDark()).toBe(true);
      prepare.mockReset();
      ready();
      await act(over);
      expect(isDark()).toBe(false);
    }
  );

  it('game_skippedAndTheNextStreetCannotBeBuilt_doesNotStayDark', async () => {
    const watchers = process.listeners('unhandledRejection');
    process.removeAllListeners('unhandledRejection');
    onTestFinished(() => {
      process.removeAllListeners('unhandledRejection');
      for (const watcher of watchers) process.on('unhandledRejection', watcher);
    });
    const failure = new Promise((resolve) => process.once('unhandledRejection', resolve));
    const { over } = await takeTheBus(async (stage) => {
      stage.walkIn(stage.vehicle.group, FLOOR);
      vi.mocked(raiseIntersection).mockImplementationOnce(() => {
        throw new Error('no canvas');
      });
      useJourneyStore.getState().journey?.controller.abort();
    });
    await act(over);
    expect(await failure).toEqual(new Error('no canvas'));
    expect(isDark()).toBe(false);
  });

  it('game_skippedWhileTheNextStreetGoesUp_goesDarkFirstAndLightAgain', async () => {
    const dark: boolean[] = [];
    const { over } = await takeTheBus(async (stage) => {
      stage.walkIn(stage.vehicle.group, FLOOR);
      buildSlowly(() => dark.push(isDark()));
      void stage.changeStreets();
      await new Promise((resolve) => setTimeout(resolve, 60));
      useJourneyStore.getState().journey?.controller.abort();
    });
    await act(over);
    expect(dark).toHaveLength(40);
    expect(dark[0]).toBe(false);
    expect(dark.lastIndexOf(false)).toBeLessThan(30);
    expect(isDark()).toBe(false);
  });

  it('game_ticketTakenOutOnTheWayToTheVehicle_counts', async () => {
    useRunnerStore.setState({ viewMode: 'fpv', journeyMode: 'cinematic' });
    vi.mocked(stepInside).mockImplementationOnce(async () => useRunnerStore.getState().setPendingSecret(true));
    vi.mocked(drive).mockImplementationOnce(async (stage) => {
      stage.walkIn(stage.vehicle.group, FLOOR);
      (await stage.changeStreets()).reveal();
    });
    play('culprit');
    const [move] = screen.getAllByRole('button', { name: /^Bus to/ });
    await act(async () => move.click());
    expect(useJourneyStore.getState().journey?.hushed).toBe(true);
    await act(() => vi.waitFor(() => expect(useJourneyStore.getState().journey).toBeNull(), 8000));
    expect(useGameStateStore.getState().moves.at(-1)).toMatchObject({ role: 'culprit', type: 'bus', secret: true });
    expect(useRunnerStore.getState().pendingSecret).toBe(false);
  });

  it('game_clickInAVehicle_setsOff_butNotByAccidentOnArrival', async () => {
    const { world, from, over } = await takeTheBus(async (stage) => {
      stage.walkIn(stage.vehicle.group, FLOOR);
      (await stage.changeStreets()).reveal();
    });
    await act(over);
    act(() => useGameStateStore.getState().setCurrentTurn('detective1'));
    const [{ getVehicles, onVehicleClick }] = vi.mocked(createPovControls).mock.calls[0];
    const back = getVehicles().find(({ kind, targetNodeId }) => kind === 'bus' && targetNodeId === from);
    if (!back) throw new Error('no bus back');
    back.hitMesh.getWorldPosition(world.camera.position);
    const clickedAfter = (seconds: number) => {
      const now = performance.now();
      const clock = vi.spyOn(performance, 'now').mockReturnValue(now + seconds * 1000);
      act(() => onVehicleClick(back));
      clock.mockRestore();
      return useJourneyStore.getState().journey !== null;
    };
    vi.mocked(drive).mockReturnValue(new Promise(() => undefined));
    onTestFinished(() => void vi.mocked(drive).mockReset());
    expect(clickedAfter(0)).toBe(false);
    clickedAfter(3);
    await vi.waitFor(() => expect(useJourneyStore.getState().journey?.destination).toBe(from));
  });

  it('game_sameRideFromTheMap_isFilmed', async () => {
    useRunnerStore.setState({ journeyMode: 'cinematic' });
    play();
    act(() => useGameStateStore.getState().setCurrentTurn('detective1'));
    const [move] = screen.getAllByRole('button', { name: /^Bus to/ });
    await act(async () => move.click());
    expect(drive).not.toHaveBeenCalled();
    expect(playRide).toHaveBeenCalledTimes(1);
  });

  it.each(['before', 'while'] as const)(
    'game_leftOnFoot_%sTheNextStreetGoesUp_endsQuietlyAndBuildsNoMore',
    async (when) => {
      let left: Promise<unknown> = Promise.resolve();
      const { world } = await takeTheBus(async (stage) => {
        stage.walkIn(stage.vehicle.group, FLOOR);
        if (when === 'before') {
          left = new Promise<unknown>((resolve) => stage.signal.addEventListener('abort', resolve));
          await left;
          return;
        }
        buildSlowly();
        const next = stage.changeStreets();
        left = next.catch(() => undefined);
        await next;
      });
      await new Promise((resolve) => setTimeout(resolve, 60));
      const appendMove = vi.spyOn(useGameStateStore.getState(), 'appendMove');
      cleanup();
      for (const build of [raiseIntersection, createVehicle]) vi.mocked(build).mockClear();
      await left;
      await new Promise((resolve) => setTimeout(resolve, 100));
      expect(raiseIntersection).not.toHaveBeenCalled();
      expect(createVehicle).not.toHaveBeenCalled();
      expect(world.scene.children.filter(({ name }) => name.startsWith('street-'))).toEqual([]);
      expect(appendMove).not.toHaveBeenCalled();
    }
  );
});

describe('an answer on its way while the table goes on', () => {
  const tickets = { taxiTickets: 9, busTickets: 9, undergroundTickets: 9 };
  const seats: Player[] = [
    { id: 1, role: 'culprit', position: 13, username: 'Val', doubleTickets: 2, ...tickets },
    { id: 2, role: 'detective1', position: 26, username: 'Ada', ...tickets },
    { id: 3, role: 'detective2', position: 29, isAI: true, username: 'AI_Biscuit', ...tickets },
  ];
  const before: GameState = {
    id: 1,
    channel: 'quick-abc12',
    theme: 'classic',
    status: 'active',
    currentTurn: 'culprit',
    isDoubleMove: false,
    moves: [],
    players: seats,
  };
  const move = { role: 'culprit', type: 'taxi', position: 14 } as const;
  const after: GameState = { ...before, moves: [move], currentTurn: 'detective1' };
  const yourTurn = { currentTurn: 'detective1', moves: [move] };
  const at = (stops: Partial<Record<string, number>>) =>
    seats.map((seat) => ({ ...seat, position: stops[seat.role] ?? seat.position }));
  const found: GameState = {
    ...after,
    moves: [{ ...move, position: 15 }],
    players: at({ culprit: 15 }),
  };
  const lastRoundOf = (channel: string): GameState => ({
    ...before,
    channel,
    moves: Array.from({ length: rulesFor(channel).rounds - 1 }, () => [
      move,
      { role: 'detective5', type: 'taxi', position: 26 } as const,
    ]).flat(),
  });
  const lastRound = lastRoundOf(before.channel);
  type Answer = Awaited<ReturnType<typeof getGame>>;
  const answers: ((game: Answer) => void)[] = [];
  const answer = (game: Answer) => act(async () => answers.shift()?.(game));
  const open = (role = 'detective1', address = `role=${role}&name=Ada`) => {
    render(
      <MemoryRouter initialEntries={[`/game/quick-abc12?${address}&theme=classic`]}>
        <Game />
      </MemoryRouter>
    );
    const hears = vi.mocked(getWebSocketClient().setHandlers).mock.lastCall?.[0];
    act(() => hears?.onConnectionStatus?.('connected'));
    return hears;
  };

  beforeEach(() => {
    answers.length = 0;
    vi.mocked(getGame).mockImplementation(() => new Promise((resolve) => answers.push(resolve)));
  });
  afterEach(() => {
    vi.mocked(getGame).mockImplementation(async () => null);
  });

  it('game_answerFromBeforeTheLastMove_leavesYouYourTurn', async () => {
    const hears = open();
    act(() => hears?.onMakeMove?.({ ...move, currentTurn: 'detective1' }));
    await answer(before);
    expect(useGameStateStore.getState()).toMatchObject(yourTurn);
    await answer(after);
    expect(useGameStateStore.getState()).toMatchObject({ ...yourTurn, players: [{ username: 'Val' }, {}, {}] });
  });

  it('game_answerFromBeforeTheLastCopy_isNotNeededAnyMore', async () => {
    const hears = open();
    act(() => hears?.onUpdateGameState?.(after));
    await answer(before);
    expect(useGameStateStore.getState()).toMatchObject(yourTurn);
    expect(answers).toEqual([]);
  });

  const makes = async (role: string, state: GameState, button: RegExp) => {
    vi.mocked(playRide).mockImplementationOnce(async () => undefined);
    const hears = open(role);
    await answer(state);
    await act(async () => screen.getAllByRole('button', { name: button })[0].click());
    const [, sent] = vi.mocked(getWebSocketClient().send).mock.lastCall ?? [];
    return { hears, sent: { role, type: 'taxi', position: Number(sent?.position) } as const };
  };

  it.each([after.moves.length, undefined])(
    'game_yourMoveComesBackAs%s_countsOnceAndTheServerSaysWhoIsNext',
    async (place) => {
      const { hears, sent } = await makes('detective1', after, /^Taxi to/);
      const { moves, players, currentTurn } = useGameStateStore.getState();
      expect(currentTurn).toBe('detective2');
      act(() => hears?.onMakeMove?.({ ...sent, role: 'detective1', after: place, currentTurn: 'culprit' }));
      expect(useGameStateStore.getState()).toMatchObject({ moves, players, currentTurn: 'culprit' });
    }
  );

  it('game_severalOfYourMovesAreOnTheirWay_countOnceEach', async () => {
    const hears = open();
    const seated = ['detective1', 'detective2', 'detective3'] as const;
    const yours = seated.map((role) => ({ ...move, role }));
    await answer({ ...after, moves: [move, ...yours], currentTurn: 'detective4' });
    const { moves, players } = useGameStateStore.getState();
    for (const [i, each] of yours.entries()) {
      act(() => hears?.onMakeMove?.({ ...each, after: i + 1, currentTurn: seated[i + 1] ?? 'detective4' }));
      expect(useGameStateStore.getState()).toMatchObject({ moves, players, currentTurn: 'detective4' });
    }
  });

  it.each([
    ['anotherMoveIsThere', 0],
    ['aMoveIsMissing', 2],
  ])('game_moveDoesNotFitBecause%s_looksAtTheTableAgain', async (_why, place) => {
    const hears = open();
    await answer(after);
    act(() => hears?.onMakeMove?.({ ...move, position: 15, after: place, currentTurn: 'detective1' }));
    expect(useGameStateStore.getState().moves).toEqual(after.moves);
    await answer(found);
    expect(useGameStateStore.getState()).toMatchObject({ moves: found.moves, players: found.players });
  });

  it('game_bothHalvesOfADoubleAreSentBeforeTheFirstAnswer_countOnceEach', async () => {
    const hears = open('culprit');
    await answer(before);
    act(() => useRunnerStore.getState().setPendingDouble(true));
    for (const _half of ['first', 'second']) {
      vi.mocked(playRide).mockImplementationOnce(async () => undefined);
      await act(async () => screen.getAllByRole('button', { name: /^Taxi to/ })[0].click());
    }
    const { moves, players } = useGameStateStore.getState();
    expect(moves.map(({ double }) => !!double)).toEqual([true, false]);
    for (const [half, currentTurn] of (['culprit', 'detective1'] as const).entries()) {
      act(() => hears?.onMakeMove?.({ ...moves[half], role: 'culprit', after: half, currentTurn }));
      expect(useGameStateStore.getState()).toMatchObject({ moves, players, currentTurn: 'detective1' });
      expect(useGameStateStore.getState().isDoubleMove).toBe(false);
    }
  });

  it('game_lastWordOfAPhoneJustUnpaired_doesNotPairItAgain', async () => {
    const hears = open();
    const { send } = getWebSocketClient();
    const paired = () => useRunnerStore.getState().peerConnected;
    const goesQuiet = () => useRunnerStore.getState().setPeerConnected(false);
    act(() => {
      hears?.onPairing?.('paired', { peerClientId: 'phone', peerSurface: 'fpv-companion' });
      goesQuiet();
      hears?.onCompanionPing?.();
    });
    expect(paired()).toBe(true);
    expect(send).toHaveBeenLastCalledWith('companionPong', {});
    getCompanionSession()?.unpair();
    vi.mocked(send).mockClear();
    act(() => {
      goesQuiet();
      hears?.onCompanionPing?.();
      hears?.onCompanionPong?.();
      hears?.onCompanionRelay?.({ kind: 'viewingAs', payload: null });
    });
    expect(paired()).toBe(false);
    expect(send).not.toHaveBeenCalled();
  });

  it.each([
    ['detective1', false, 'detective2'],
    ['culprit', false, 'detective1'],
    ['culprit', true, 'culprit'],
  ] as const)('game_%sHasMoved_double%s_theTurnGoesOnAtOnce', async (role, double, next) => {
    vi.mocked(playRide).mockImplementationOnce(async () => undefined);
    open(role);
    const state = role === 'culprit' ? before : after;
    await answer(state);
    act(() => useRunnerStore.getState().setPendingDouble(double));
    const [move] = screen.getAllByRole('button', { name: /^Taxi to/ });
    await act(async () => move.click());
    const { send } = getWebSocketClient();
    const start = state.players.find((player) => player.role === role)?.position;
    const sent = { role, double, after: state.moves.length, start };
    expect(send).toHaveBeenCalledWith('makeMove', expect.objectContaining(sent));
    expect(useGameStateStore.getState()).toMatchObject({ currentTurn: next, isDoubleMove: double });
  });

  describe('the move that ends the game', () => {
    it('game_yourMoveCatchesMrX_isOverOnceTheServerSaysSo', async () => {
      const { hears } = await makes('detective1', found, /^Taxi to.*15/);
      expect(playSfx).toHaveBeenCalledWith('capture');
      expect(useGameStateStore.getState()).toMatchObject({ status: 'active', players: [{}, { position: 15 }, {}] });
      expect(useGameStateStore.getState().currentTurn).not.toBe('detective1');
      act(() => hears?.onMakeMove?.({ role: 'detective1', type: 'taxi', position: 15, currentTurn: 'culprit' }));
      act(() => hears?.onEndGame?.({ winner: 'detectives' }));
      expect(useGameStateStore.getState()).toMatchObject({ status: 'finished', winner: 'detective1' });
    });

    it('game_mrXsLastMove_isOverOnceTheDetectivesHaveAnsweredIt', async () => {
      const { hears, sent } = await makes('culprit', lastRound, /^Taxi to/);
      expect(useGameStateStore.getState()).toMatchObject({ status: 'active', currentTurn: 'detective1' });
      const turns: string[] = [];
      const stop = useGameStateStore.subscribe(({ currentTurn }) => turns.push(currentTurn));
      act(() => hears?.onMakeMove?.({ ...sent, role: 'culprit', currentTurn: 'detective1' }));
      stop();
      expect(turns).not.toContain('culprit');
      expect(useGameStateStore.getState()).toMatchObject({ status: 'active', currentTurn: 'detective1' });
      act(() => hears?.onMakeMove?.({ role: 'detective5', type: 'taxi', position: 27, currentTurn: 'culprit' }));
      act(() => hears?.onEndGame?.({ winner: 'culprit' }));
      expect(useGameStateStore.getState()).toMatchObject({ status: 'finished', winner: 'culprit' });
    });

    it('game_mrXIsFoundInTheLastRound_isAnArrest', async () => {
      const { hears, sent } = await makes('culprit', lastRound, /^Taxi to/);
      act(() => hears?.onMakeMove?.({ ...sent, role: 'culprit', currentTurn: 'detective1' }));
      const arrest = { role: 'detective1', type: 'taxi', position: sent.position } as const;
      act(() => hears?.onMakeMove?.({ ...arrest, currentTurn: 'culprit' }));
      act(() => hears?.onEndGame?.({ winner: 'detectives' }));
      expect(useGameStateStore.getState()).toMatchObject({ status: 'finished', winner: 'detective1' });
    });

    const catching = { role: 'detective1', type: 'taxi', position: 15 } as const;
    const caught: GameState = {
      ...found,
      moves: [...found.moves, catching],
      players: at({ culprit: 15, detective1: 15 }),
    };

    it('game_lastMoveIsStoredButNotYetTheEnd_isOver', async () => {
      open();
      await answer(caught);
      expect(useGameStateStore.getState()).toMatchObject({ status: 'finished', winner: 'detective1' });
    });

    it('game_endsBeforeTheWholeBoardIsThere_waitsForTheBoard', async () => {
      const hears = open();
      act(() => hears?.onMakeMove?.({ ...catching, currentTurn: 'culprit' }));
      act(() => hears?.onEndGame?.({ winner: 'detectives' }));
      act(() => hears?.onUpdateGameState?.(before));
      await answer(before);
      await answer(before);
      expect(useGameStateStore.getState()).toMatchObject({ status: 'active', winner: null });
      await answer(caught);
      const { moves, players } = caught;
      expect(useGameStateStore.getState()).toMatchObject({ status: 'finished', winner: 'detective1', moves, players });
    });

    it('game_endsInAWayTheBoardDoesNotShow_takesTheServersWordOnce', async () => {
      notifications.clear();
      const hears = open();
      await answer(after);
      act(() => hears?.onEndGame?.({ winner: 'detective2' }));
      await answer(after);
      act(() => hears?.onConnectionStatus?.('connected'));
      await answer(after);
      expect(useGameStateStore.getState()).toMatchObject({ status: 'finished', winner: 'detective2' });
      expect(notifications.list().filter(({ kind }) => kind === 'capture')).toHaveLength(1);
    });

    it('game_yourMoveCatchesMrX_theStreetFallsSilent', async () => {
      HTMLElement.prototype.requestPointerLock = vi.fn();
      const heardAt = () => vi.mocked(StreetSounds).mock.lastCall?.[0].node;
      act(() => useRunnerStore.getState().setViewMode('fpv'));
      open();
      await answer(found);
      act(() => screen.getByRole('button', { name: 'Enter street view' }).click());
      expect(heardAt()).toBe(26);
      vi.mocked(playRide).mockImplementationOnce(async () => undefined);
      await act(async () => screen.getAllByRole('button', { name: /^Taxi to.*15/ })[0].click());
      expect(useGameStateStore.getState()).toMatchObject({ status: 'active', players: [{}, { position: 15 }, {}] });
      expect(heardAt()).toBeNull();
    });

    it('game_phoneCannotGetBackToItsComputer_stillHearsOfTheEnd', async () => {
      const hears = open('', 'pair=ABCD23');
      act(() => hears?.onConnectionStatus?.('disconnected'));
      expect(getGame).not.toHaveBeenCalled();
      act(() => hears?.onPairing?.('paired', { gameState: after }));
      act(() => hears?.onConnectionStatus?.('disconnected'));
      await answer(caught);
      expect(useGameStateStore.getState()).toMatchObject({ status: 'finished', winner: 'detective1' });
      act(() => hears?.onConnectionStatus?.('disconnected'));
      expect(getGame).toHaveBeenCalledTimes(1);
    });

    it.each([
      ['detective1', found, /^Taxi to.*15/],
      ['culprit', lastRound, /^Taxi to/],
    ] as const)('game_%sLastMoveIsNeverStored_isTheirsToMakeAgain', async (role, state, button) => {
      const { hears } = await makes(role, state, button);
      act(() => hears?.onUpdateGameState?.({ ...state, currentTurn: role }));
      expect(useGameStateStore.getState()).toMatchObject({ status: 'active', winner: null, currentTurn: role });
      expect(useGameStateStore.getState().moves).toHaveLength(state.moves.length);
    });
  });

  describe('a demo game', () => {
    const channel = 'mock-trafalgar-square';
    const goes = async (stop: RegExp) => {
      vi.mocked(playRide).mockImplementationOnce(async () => undefined);
      await act(async () => screen.getAllByRole('button', { name: stop })[0].click());
    };
    const demo = (role: string, state: GameState) => {
      play(role);
      act(() => useGameStateStore.getState().applyServerState({ ...state, channel }));
    };

    it.each([
      ['detective1', found, /^Taxi to.*15/],
      ['culprit', lastRoundOf(channel), /^Taxi to/],
    ] as const)('game_%sEndsADemoGame_isOverAtOnce', async (role, state, stop) => {
      demo(role, state);
      await goes(stop);
      expect(useGameStateStore.getState()).toMatchObject({ status: 'finished', winner: role });
    });

    it('game_doubleMoveInADemoGame_isOneTurn', async () => {
      demo('culprit', before);
      act(() => useRunnerStore.getState().setPendingDouble(true));
      await goes(/^Taxi to/);
      expect(useGameStateStore.getState()).toMatchObject({ currentTurn: 'culprit', isDoubleMove: true });
      await goes(/^Taxi to/);
      expect(useGameStateStore.getState()).toMatchObject({ currentTurn: 'detective1', isDoubleMove: false });
    });
  });

  describe('a request that gets lost', () => {
    beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }));
    afterEach(() => void vi.useRealTimers());
    const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

    it('game_nobodyCouldSay_isAskedForAgainUntilSomebodyCan', async () => {
      open();
      await answer(undefined);
      await wait(5000);
      await answer(undefined);
      await wait(5000);
      await answer({ ...after, status: 'finished' });
      expect(useGameStateStore.getState()).toMatchObject({ status: 'finished', moves: [move] });
      await wait(60_000);
      expect(getGame).toHaveBeenCalledTimes(3);
    });

    it('game_thatDoesNotExist_isAskedForOnce', async () => {
      open();
      await answer(null);
      await wait(60_000);
      expect(getGame).toHaveBeenCalledTimes(1);
    });

    it.each([
      ['theTableSaysIt', (hears: ReturnType<typeof open>) => hears?.onUpdateGameState?.(after)],
      ['theConnectionIsLost', (hears: ReturnType<typeof open>) => hears?.onConnectionStatus?.('disconnected')],
      ['youLeave', () => cleanup()],
    ])('game_%s_isNotAskedForAgain', async (_, happens) => {
      const hears = open();
      await answer(undefined);
      act(() => happens(hears));
      await wait(60_000);
      expect(getGame).toHaveBeenCalledTimes(1);
    });
  });
});

describe('a copy from before you sat down', () => {
  const tickets = { taxiTickets: 9, busTickets: 9, undergroundTickets: 9 };
  const keptWarm: Player = { id: 7, role: 'detective2', position: 10, isAI: true, username: 'AI_Biscuit', ...tickets };
  const arrives = () => act(() => useGameStateStore.getState().applyServerState({ players: [keptWarm] }));
  const open = (address: string) =>
    render(
      <MemoryRouter initialEntries={[address]}>
        <Game />
      </MemoryRouter>
    );

  it('game_aCopyFromBeforeYouSatDown_doesNotGiveYourSeatBackToTheAi', () => {
    open('/game/quick-abc12?role=detective2&name=Bram&theme=classic');
    for (const time of ['first', 'late']) {
      arrives();
      expect(useGameStateStore.getState().players[0], time).toMatchObject({ username: 'Bram', isAI: false });
    }
    expect(updatePlayer).not.toHaveBeenCalled();
  });

  it.each([
    ['aPairedPhone', '/game/quick-abc12?pair=ABCD23&theme=classic'],
    ['theDemoGame', '/game/mock-trafalgar-square?role=detective2&theme=classic'],
  ])('game_aCopyOn_%s_isTakenAsItIs', (_, address) => {
    open(address);
    act(() => useRunnerStore.setState({ myRole: 'detective2', myName: 'Bram' }));
    arrives();
    expect(useGameStateStore.getState().players[0]).toMatchObject({ username: 'AI_Biscuit', isAI: true });
  });
});

describe('the tour on foot', () => {
  const [taxi] = TOUR_LEGS;
  const visit = () =>
    render(
      <MemoryRouter initialEntries={['/tour']}>
        <Game />
      </MemoryRouter>
    );
  const vehicles = () => vi.mocked(createPovControls).mock.calls[0][0];

  it('game_theTour_opensInTheStreetAndForgetsEverythingAfterwards', () => {
    useRunnerStore.setState({ lastUsername: 'Ada', viewMode: 'map' });
    const { unmount } = visit();
    expect(selectActiveSurface(useRunnerStore.getState())).toBe('fpv');
    expect(useTourStore.getState().step).toBe('look');
    expect(screen.getByRole('button', { name: wording().tour.walk.begin })).toBeTruthy();
    unmount();
    expect(useTourStore.getState().step).toBeNull();
    expect(useRunnerStore.getState()).toMatchObject({ stagedSurface: null, viewMode: 'map', lastUsername: 'Ada' });
  });

  it('game_theTourForSomebodyNew_leavesNoMadeUpNameBehind', () => {
    useRunnerStore.setState({ lastUsername: '' });
    visit();
    expect(useRunnerStore.getState().lastUsername).toBe('');
  });

  it('game_theTourWhenWebGLFails_offersPictures', async () => {
    const onNoWebGL = vi.fn();
    vi.mocked(createWorld).mockImplementationOnce(() => {
      throw new Error('WebGL context unavailable');
    });
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValueOnce(null);
    await act(async () => {
      render(
        <MemoryRouter initialEntries={['/tour']}>
          <Game onNoWebGL={onNoWebGL} />
        </MemoryRouter>
      );
    });
    expect(onNoWebGL).toHaveBeenCalledOnce();
  });

  it('game_touchTour_canTakeTheNextRideImmediatelyWithoutWaitingForAnotherPlayer', async () => {
    installMatchMedia(true);
    vi.stubGlobal('ontouchstart', null);
    onTestFinished(() => void vi.unstubAllGlobals());
    const previous = useRunnerStore.getState().journeyMode;
    useRunnerStore.setState({ journeyMode: 'instant' });
    onTestFinished(() => useRunnerStore.setState({ journeyMode: previous }));
    for (const _ of TOUR_LEGS) {
      vi.mocked(playRide).mockImplementationOnce(async (_world, _vehicle, _overlay, _mode, swapScene) => {
        swapScene();
      });
    }
    await act(async () => {
      visit();
    });
    const t = wording().tour.walk;
    const tap = (name: string | RegExp) => act(async () => screen.getByRole('button', { name }).click());
    await tap(t.begin);
    expect(screen.getByText(t.touch.look)).toBeTruthy();
    await tap(t.skip);
    await tap(t.skip);
    await tap(/Buckingham Palace/);
    expect(useGameStateStore.getState().currentTurn).toBe('detective1');
    await tap(/Oxford Circus/);
    await tap(/Piccadilly Circus/);
    expect(useTourStore.getState().step).toBe('map');
    expect(
      useGameStateStore
        .getState()
        .moves.slice(-3)
        .map((move) => move.position)
    ).toEqual(TOUR_LEGS.map((leg) => leg.to));
  });

  it('game_theTour_boardsOnlyTheVehicleTheGuideMeans', async () => {
    const said = vi.spyOn(notifications, 'push').mockImplementation(() => undefined as never);
    visit();
    const { getVehicles, onVehicleClick } = vehicles();
    await vi.waitFor(() => expect(getVehicles()).not.toHaveLength(0));
    const other = getVehicles().find(({ targetNodeId }) => targetNodeId !== taxi.to) as VehicleHandle;
    await act(async () => onVehicleClick(other));
    expect(said).toHaveBeenCalledWith('info', expect.stringContaining('Buckingham Palace'));
    expect([playRide, drive].some((ride) => vi.mocked(ride).mock.calls.length > 0)).toBe(false);
    said.mockRestore();
  });
});
