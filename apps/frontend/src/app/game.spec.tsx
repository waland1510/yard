import { act, cleanup, render, screen } from '@testing-library/react';
import { type GameState, type Player, rulesFor } from '@yard/shared-utils';
import { MemoryRouter } from 'react-router-dom';
import * as THREE from 'three';
import { play as playSfx } from '../core/audio-bus';
import { notifications } from '../core/notification-service';
import { StreetSounds } from '../hud/journey-street';
import { getCompanionSession } from '../net/companion-session';
import { getGame, updatePlayer } from '../net/rest-client';
import { getWebSocketClient } from '../net/websocket-singleton';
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

vi.mock('../core/audio-bus', { spy: true });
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

    it('game_mrXsLastMove_isOverOnceTheServerSaysSo', async () => {
      const { hears, sent } = await makes('culprit', lastRound, /^Taxi to/);
      expect(useGameStateStore.getState()).toMatchObject({ status: 'active', currentTurn: 'detective1' });
      const turns: string[] = [];
      const stop = useGameStateStore.subscribe(({ currentTurn }) => turns.push(currentTurn));
      act(() => hears?.onMakeMove?.({ ...sent, role: 'culprit', currentTurn: 'culprit' }));
      stop();
      expect(useGameStateStore.getState()).toMatchObject({ status: 'finished', winner: 'culprit' });
      expect(turns).not.toContain('culprit');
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
