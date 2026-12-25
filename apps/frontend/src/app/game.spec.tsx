import { act, cleanup, render, screen } from '@testing-library/react';
import type { Player } from '@yard/shared-utils';
import { MemoryRouter } from 'react-router-dom';
import * as THREE from 'three';
import { updatePlayer } from '../net/rest-client';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { installFakeCanvas } from '../test/fake-canvas';
import { installMatchMedia } from '../test/match-media';
import { createPovControls } from '../three/controls';
import { buildIntersection } from '../three/intersection';
import { playRide } from '../three/ride';
import { createVehicle } from '../three/vehicle-factory';
import { createWorld, type World } from '../three/world';
import { Game } from './game';

const { prepare } = vi.hoisted(() => ({ prepare: vi.fn() }));

vi.mock('../three/world', () => ({
  createWorld: vi.fn(() => ({
    scene: new THREE.Scene(),
    camera: new THREE.PerspectiveCamera(),
    renderer: {},
    addTick: () => () => undefined,
    setQuality: vi.fn(),
    setAtmosphere: vi.fn(),
    setPaused: vi.fn(),
    setCovered: vi.fn(),
    holdDetail: vi.fn(),
    prepare,
    destroy: vi.fn(),
  })),
}));
vi.mock('../three/ride', () => ({ playRide: vi.fn() }));
vi.mock('../three/intersection', async (load) => ({
  ...(await load<object>()),
  buildIntersection: vi.fn(() => ({
    group: new THREE.Group(),
    exitAnchors: {
      north: new THREE.Vector3(),
      south: new THREE.Vector3(),
      east: new THREE.Vector3(),
      west: new THREE.Vector3(),
    },
    tick: vi.fn(),
    dispose: vi.fn(),
  })),
}));
vi.mock('../three/vehicle-factory', { spy: true });
vi.mock('../three/controls', { spy: true });
vi.mock('../net/websocket-singleton', () => {
  const client = { setHandlers: vi.fn(), connect: vi.fn(), disconnect: vi.fn(), send: vi.fn(), rename: vi.fn() };
  return { getWebSocketClient: () => client };
});
vi.mock('../net/rest-client', async (load) => ({
  ...(await load<object>()),
  getGame: vi.fn(async () => null),
  updatePlayer: vi.fn(async () => true),
}));
vi.mock('../hud/map-surface', () => ({ MapSurface: () => null }));
vi.mock('../hud/hud-shell', () => ({ HudShell: () => null }));

function play(role = 'detective1') {
  render(
    <MemoryRouter initialEntries={[`/game/mock-trafalgar-square?role=${role}&theme=classic`]}>
      <Game />
    </MemoryRouter>
  );
  const world: World = vi.mocked(createWorld).mock.results[0].value;
  for (const spy of [world.setQuality, buildIntersection, createVehicle]) vi.mocked(spy).mockClear();
  const tiers = () => ({
    world: vi.mocked(world.setQuality).mock.calls.flat(),
    streets: vi.mocked(buildIntersection).mock.calls.map((args) => args[7]?.quality),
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
      vi.mocked(buildIntersection).mockClear();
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

it('game_aCopyFromBeforeYouSatDown_doesNotGiveYourSeatBackToTheAi', () => {
  const tickets = { taxiTickets: 9, busTickets: 9, undergroundTickets: 9 };
  const keptWarm: Player = { id: 7, role: 'detective2', position: 10, isAI: true, username: 'AI_Biscuit', ...tickets };
  const arrives = () => act(() => useGameStateStore.getState().applyServerState({ players: [keptWarm] }));
  render(
    <MemoryRouter initialEntries={['/game/quick-abc12?role=detective2&name=Bram&theme=classic']}>
      <Game />
    </MemoryRouter>
  );
  for (const time of ['first', 'late']) {
    arrives();
    expect(useGameStateStore.getState().players[0], time).toMatchObject({ username: 'Bram', isAI: false });
  }
  expect(vi.mocked(updatePlayer).mock.calls).toEqual([[7, { username: 'Bram', isAI: false }]]);
});
