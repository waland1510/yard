import { isDeepStrictEqual } from 'node:util';
import type {} from '@fastify/websocket';
import type { GameState, Message, MessageType, Move, Player } from '@yard/shared-utils';
import type { FastifyInstance, FastifyServerOptions } from 'fastify';

let server: FastifyInstance;
let game: GameState;
let thinking: (() => Promise<void>) | null = null;
let stuck: Player['role'] | null = null;
let speechless = false;
let decisions = 0;
let storing: (() => Promise<void>) | null = null;
let beforeReading: (() => Promise<void>) | null = null;
let reading: (() => Promise<void>) | null = null;
let moving: (() => Promise<void>) | null = null;
type Call = 'read' | 'move' | 'seat' | 'game';
let refuses: ((call: Call) => boolean) | null = null;

const store = async (call: Call, hold: (() => Promise<void>) | null) => {
  if (refuses?.(call)) throw new Error('refused');
  await hold?.();
};

vi.mock('fastify', async () => {
  const actual = await vi.importActual<typeof import('fastify')>('fastify');
  return {
    fastify: (options: FastifyServerOptions) => {
      server = actual.fastify({ ...options, logger: false });
      server.listen = vi.fn();
      return server;
    },
  };
});
vi.mock('node:timers/promises', () => ({ setTimeout: async () => undefined }));
vi.mock('./app/app', () => ({ app: async () => undefined }));
vi.mock('./app/helpers/env', () => ({ ENV: { ALLOWED_ORIGINS: [] } }));
vi.mock('./app/helpers/ai-player', () => {
  const move = async (_game: GameState, { role }: Player) => {
    decisions += 1;
    await thinking?.();
    return speechless ? {} : { role, type: 'taxi', position: 100 + game.moves.length };
  };
  return {
    AIPlayerService: class {
      calculateMove = move;
      calculateDetectiveDecision = async (state: GameState, seat: Player) => {
        const decided = await move(state, seat);
        return seat.role === stuck ? null : { move: decided, comparison: null };
      };
    },
  };
});
vi.mock('./app/helpers/db-operations', () => ({
  hasActiveGame: async () => {
    if (refuses?.('read')) throw new Error('refused');
    await beforeReading?.();
    const read = structuredClone(game);
    await reading?.();
    return read;
  },
  addMove: async (_id: number, role: Move['role'], type: Move['type'], position: number) => {
    await store('move', moving);
    game.moves.push({ role, type, position });
    const mover = game.players.find((p) => p.role === role);
    if (mover) mover.position = position;
  },
  setSeat: async (_id: number, role: Player['role'], seat: Partial<Player>) => {
    await store('seat', storing);
    const player = game.players.find((p) => p.role === role);
    const before = { ...player };
    return !!player && !isDeepStrictEqual(Object.assign(player, seat), before);
  },
  updateGame: async (_id: number, updates: Partial<GameState>) => {
    await store('game', null);
    Object.assign(game, updates);
  },
}));

type InjectOptions = NonNullable<Parameters<FastifyInstance['injectWS']>[2]>;

const ROLES = ['culprit', 'detective1', 'detective2', 'detective3', 'detective4', 'detective5'] as const;
let round = 0;
let channel = '';

const deal = (ai: readonly Player['role'][], moves: Move[] = [], code = 'seats') => {
  channel = `${code}-${++round}`;
  game = {
    id: round,
    channel,
    status: 'active',
    currentTurn: 'culprit',
    isDoubleMove: false,
    moves,
    players: ROLES.map((role, i) => ({
      id: i + 1,
      role,
      position: 10 + i,
      isAI: ai.includes(role),
      taxiTickets: 9,
      busTickets: 9,
      undergroundTickets: 9,
    })),
  };
};
const movers = () => game.moves.map(({ role }) => role);
const isAI = (role: Player['role']) => game.players.find((p) => p.role === role)?.isAI;

interface Page {
  send: (type: MessageType, data?: Message['data']) => void;
  heard: Message[];
  loseSignal: () => void;
  leave: () => void;
}
async function join(role: Player['role'], username: string, rounds?: number, answers = true): Promise<Page> {
  const at = channel;
  const heard: Message[] = [];
  let inRange = answers;
  let hungUp = false;
  const onInit: InjectOptions['onInit'] = (page) =>
    page.on('message', (raw) => {
      const message = JSON.parse(raw.toString()) as Message;
      heard.push(message);
      if (inRange && message.type === 'stillThere') page.send(JSON.stringify({ type: 'stillHere', data: {} }));
    });
  const socket = await server.injectWS('/ws', {}, { onInit });
  socket.on('close', () => {
    hungUp = true;
  });
  const send = (type: MessageType, data: Message['data'] = {}) =>
    socket.send(JSON.stringify({ type, channel: at, data }));
  send('joinGame', { role, clientId: username, username, rounds });
  await vi.waitFor(() => expect(hungUp || heard.some(({ type }) => type !== 'stillThere')).toBe(true));
  // The way a page comes back by itself.
  if (hungUp) return join(role, username, rounds, answers);
  const loseSignal = () => {
    inRange = false;
  };
  return { send, heard, loseSignal, leave: () => socket.terminate() };
}

beforeAll(async () => {
  const signals = ['SIGINT', 'SIGTERM'] as const;
  const before = signals.map((signal) => new Set(process.listeners(signal)));
  await import('./main');
  signals.forEach((signal, i) => {
    for (const listener of process.listeners(signal)) {
      if (!before[i].has(listener)) process.removeListener(signal, listener);
    }
  });
  await server.ready();
}, 30_000);

beforeEach(() => {
  thinking = null;
  stuck = null;
  speechless = false;
  decisions = 0;
  storing = null;
  beforeReading = null;
  reading = null;
  moving = null;
  refuses = null;
});

afterEach(() => {
  vi.useRealTimers();
  for (const socket of server.websocketServer.clients) socket.terminate();
});

afterAll(async () => {
  await server.close();
});

/** Lets the sockets deliver while the clock stands still. */
const settle = async () => {
  for (let i = 0; i < 30; i++) await new Promise((resolve) => setImmediate(resolve));
};
const X_MOVED: Move = { role: 'culprit', type: 'taxi', position: 60 };
const lastState = ({ heard }: { heard: Message[] }) =>
  heard.filter(({ type }) => type === 'updateGameState').at(-1)?.data.gameState;
/** The moves a page knows of, going by what it was told. */
const toldTo = ({ heard }: { heard: Message[] }) => {
  let moves: Move[] = [];
  for (const { type, data } of heard) {
    if (type === 'updateGameState') moves = data.gameState?.moves ?? moves;
    const last = moves.at(-1);
    const isNews = type === 'makeMove' && (data.role !== last?.role || data.position !== last?.position);
    if (isNews) moves = [...moves, data as Move];
  }
  return moves.map(({ role }) => role);
};
const holdStores = () => {
  const held: (() => void)[] = [];
  storing = () => new Promise((resolve) => held.push(resolve));
  const letGo = () => {
    storing = null;
    for (const stored of held) stored();
  };
  return { held, letGo };
};

it('mixedSeats_whenAGameStartsShortOfPlayers_theAiTakesOnlyTheEmptySeats', async () => {
  deal([]);
  const ada = await join('detective1', 'Ada');
  await join('detective3', 'Bram');
  await settle();
  expect(game.moves).toEqual([]);

  ada.send('fillSeats');
  await vi.waitFor(() => expect(movers()).toEqual(['culprit']));
  expect(ROLES.filter(isAI)).toEqual(['culprit', 'detective2', 'detective4', 'detective5']);

  ada.send('makeMove', { role: 'detective1', type: 'taxi', position: 60 });
  await vi.waitFor(() => expect(movers()).toEqual(['culprit', 'detective1', 'detective2']));
  await settle();
  expect(movers()).toHaveLength(3);
});

it('mixedSeats_whenAFriendArrivesLate_theyTakeTheSeatFromTheAi', async () => {
  deal(['detective1', 'detective2', 'detective3', 'detective4', 'detective5']);
  const mrX = await join('culprit', 'Val');
  await join('detective2', 'Ada');
  await vi.waitFor(() => expect(isAI('detective2')).toBe(false));
  expect(game.players[2].username).toBe('Ada');
  await vi.waitFor(() => {
    const state = mrX.heard.filter(({ type }) => type === 'updateGameState').at(-1)?.data.gameState;
    expect(state?.players[2]).toMatchObject({ isAI: false, username: 'Ada' });
  });

  mrX.send('makeMove', { role: 'culprit', type: 'taxi', position: 60 });
  await vi.waitFor(() => expect(movers()).toEqual(['culprit', 'detective1']));
  await settle();
  expect(movers()).toHaveLength(2);
});

it('mixedSeats_whenAFriendSitsDownWhileTheAiThinks_theMoveIsTheirs', async () => {
  deal(['detective1', 'detective2', 'detective3', 'detective4', 'detective5']);
  const mrX = await join('culprit', 'Val');
  let decide: () => void = () => undefined;
  let asked = false;
  thinking = () => {
    asked = true;
    return new Promise((resolve) => {
      decide = resolve;
    });
  };
  mrX.send('makeMove', { role: 'culprit', type: 'taxi', position: 60 });
  await vi.waitFor(() => expect(asked).toBe(true));
  await join('detective1', 'Ada');
  await vi.waitFor(() => expect(isAI('detective1')).toBe(false));
  thinking = null;
  decide();
  await settle();
  expect(movers()).toEqual(['culprit']);
});

it('mixedSeats_whenAFriendSitsDownJustBeforeTheAiMoves_theMoveIsTheirs', async () => {
  deal(ROLES.slice(1), [{ role: 'culprit', type: 'taxi', position: 60 }]);
  let decide: (() => void) | undefined;
  thinking = () =>
    new Promise((resolve) => {
      decide = resolve;
    });
  await join('culprit', 'Val');
  await vi.waitFor(() => expect(decide).toBeDefined());
  let stored: (() => void) | undefined;
  storing = () =>
    new Promise((resolve) => {
      stored = resolve;
    });
  await join('detective1', 'Ada');
  thinking = null;
  decide?.();
  await settle();
  storing = null;
  stored?.();
  await settle();
  expect(movers()).toEqual(['culprit']);
});

it('mixedSeats_whenTheGameIsToldBeforeASeatIsStored_nobodyThereCountsAsAway', async () => {
  deal(['detective1'], [X_MOVED]);
  Object.assign(game.players[2], { isAI: false, username: 'Bram' });
  await join('culprit', 'Val');
  const { held, letGo } = holdStores();
  await join('detective1', 'Ada');
  await vi.waitFor(() => expect(held).toHaveLength(1));
  storing = null;
  const bram = await join('detective2', 'Bram');
  await vi.waitFor(() => expect(lastState(bram)?.players[1]).toMatchObject({ isAI: false, username: 'Ada' }));
  letGo();
});

it('mixedSeats_whenAPlayerReturnsJustAsTheAiCovers_theSeatIsTheirs', async () => {
  deal(ROLES.slice(2), [{ role: 'culprit', type: 'taxi', position: 60 }]);
  const mrX = await join('culprit', 'Val');
  const ada = await join('detective1', 'Ada');
  await settle();
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  ada.leave();
  await settle();
  let deliver: (() => void) | undefined;
  reading = () =>
    new Promise((resolve) => {
      deliver = resolve;
    });
  const back = join('detective1', 'Ada');
  await vi.waitFor(() => expect(deliver).toBeDefined());
  reading = null;
  let decide: (() => void) | undefined;
  thinking = () =>
    new Promise((resolve) => {
      decide = resolve;
    });
  await vi.advanceTimersByTimeAsync(21_000);
  await vi.waitFor(() => expect(decide).toBeDefined());
  expect(isAI('detective1')).toBe(true);

  deliver?.();
  await back;
  await settle();
  expect(isAI('detective1')).toBe(false);
  expect(lastState(mrX)?.players[1]).toMatchObject({ role: 'detective1', username: 'Ada', isAI: false });
  thinking = null;
  decide?.();
  await settle();
  expect(movers()).toEqual(['culprit']);
});

it('mixedSeats_whenAPlayerReturnsWhileTheirSeatIsGivenAway_theSeatIsTheirs', async () => {
  deal(ROLES.slice(2), [X_MOVED]);
  const mrX = await join('culprit', 'Val');
  const ada = await join('detective1', 'Ada');
  await settle();
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  ada.leave();
  await settle();
  const { held, letGo } = holdStores();
  await vi.advanceTimersByTimeAsync(21_000);
  await settle();
  expect(held).toHaveLength(1);
  storing = null;
  await join('detective1', 'Ada');
  await settle();
  letGo();
  await settle();
  expect(isAI('detective1')).toBe(false);
  expect(lastState(mrX)?.players[1]).toMatchObject({ username: 'Ada', isAI: false });
  expect(movers()).toEqual(['culprit']);
});

it('mixedSeats_whenAFriendSitsDownAsTheGameStarts_theSeatIsTheirs', async () => {
  deal([]);
  const mrX = await join('culprit', 'Val');
  await settle();
  const { held, letGo } = holdStores();
  mrX.send('fillSeats');
  await settle();
  expect(held).toHaveLength(5);
  storing = null;
  await join('detective3', 'Ada');
  await settle();
  letGo();
  await settle();
  expect(ROLES.filter(isAI)).toEqual(['detective1', 'detective2', 'detective4', 'detective5']);
  expect(lastState(mrX)?.players[3]).toMatchObject({ username: 'Ada', isAI: false });
});

it('mixedSeats_whenAFriendSitsDownAndLeavesWhileTheAiThinks_theTableWaitsForThem', async () => {
  deal(ROLES.slice(1), [X_MOVED]);
  let decide: (() => void) | undefined;
  thinking = () =>
    new Promise((resolve) => {
      decide = resolve;
    });
  await join('culprit', 'Val');
  await vi.waitFor(() => expect(decide).toBeDefined());
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const ada = await join('detective1', 'Ada');
  await settle();
  ada.leave();
  await settle();
  thinking = null;
  decide?.();
  await settle();
  expect(movers()).toEqual(['culprit']);
  await vi.advanceTimersByTimeAsync(21_000);
  await settle();
  expect(movers()).toContain('detective1');
});

it('mixedSeats_whenAFriendLeavesBeforeTheirSeatIsStored_theAiStillCovers', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  deal(ROLES.slice(1), [X_MOVED]);
  let decide: (() => void) | undefined;
  thinking = () =>
    new Promise((resolve) => {
      decide = resolve;
    });
  await join('culprit', 'Val');
  await vi.waitFor(() => expect(decide).toBeDefined());
  await settle();
  const { letGo } = holdStores();
  const ada = await join('detective1', 'Ada');
  await settle();
  ada.leave();
  await settle();
  letGo();
  await settle();
  thinking = null;
  decide?.();
  await settle();
  expect(movers()).toEqual(['culprit']);
  await vi.advanceTimersByTimeAsync(21_000);
  await settle();
  expect(movers()).toContain('detective1');
});

it('mixedSeats_whenTheirSeatCouldNotBeStored_theAiStillCoversThem', async () => {
  deal(ROLES.slice(1), [X_MOVED]);
  await settle();
  thinking = () => new Promise(() => undefined);
  await join('culprit', 'Val');
  await settle();
  thinking = null;
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  let calls = 0;
  refuses = () => calls++ > 0;
  const ada = await join('detective2', 'Ada');
  await settle();
  refuses = null;
  expect(isAI('detective2')).toBe(true);
  ada.send('makeMove', { role: 'detective1', type: 'taxi', position: 61 });
  await settle();
  expect(movers()).toEqual(['culprit', 'detective1']);
  ada.leave();
  await settle();
  await vi.advanceTimersByTimeAsync(21_000);
  await settle();
  expect(movers()).toContain('detective2');
});

it('mixedSeats_whenAPlayerLeavesOnTheirTurn_theAiCoversUntilTheyReturn', async () => {
  deal(['detective2', 'detective3', 'detective4', 'detective5']);
  const mrX = await join('culprit', 'Val');
  const ada = await join('detective1', 'Ada');
  mrX.send('makeMove', { role: 'culprit', type: 'taxi', position: 60 });
  await vi.waitFor(() => expect(movers()).toEqual(['culprit']));
  await settle();

  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  ada.leave();
  await settle();
  await vi.advanceTimersByTimeAsync(15_000);
  await settle();
  expect(movers()).toEqual(['culprit']);
  await vi.advanceTimersByTimeAsync(6000);
  await settle();
  vi.useRealTimers();
  await vi.waitFor(() => expect(movers()).toHaveLength(6));
  expect(isAI('detective1')).toBe(true);
  expect(lastState(mrX)?.players[1].isAI).toBe(true);

  await join('detective1', 'Ada');
  await vi.waitFor(() => expect(isAI('detective1')).toBe(false));
});

it('mixedSeats_whenOthersComeAndGoWhileAPlayerIsAway_theAiCoversInTime', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  deal(['detective3', 'detective4', 'detective5'], [X_MOVED]);
  await join('culprit', 'Val');
  const ada = await join('detective1', 'Ada');
  await settle();
  ada.leave();
  await seconds(15);
  const bram = await join('detective2', 'Bram');
  await settle();
  bram.leave();
  await seconds(5);
  expect(movers()).toEqual(['culprit', 'detective1']);
});

it('mixedSeats_whenAPlayerIsBackInTime_theAiLeavesTheirTurnAlone', async () => {
  deal(['detective2', 'detective3', 'detective4', 'detective5'], [{ role: 'culprit', type: 'taxi', position: 60 }]);
  await join('culprit', 'Val');
  const ada = await join('detective1', 'Ada');
  await settle();
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  ada.leave();
  await settle();
  await vi.advanceTimersByTimeAsync(10_000);
  await join('detective1', 'Ada');
  await vi.advanceTimersByTimeAsync(60_000);
  await settle();
  expect(movers()).toEqual(['culprit']);
  expect(isAI('detective1')).toBe(false);
});

it('mixedSeats_whenSomeoneElseLeavesSoonAfter_theyAreCoveredToo', async () => {
  deal(['detective3', 'detective4', 'detective5'], [{ role: 'culprit', type: 'taxi', position: 60 }]);
  await join('culprit', 'Val');
  const ada = await join('detective1', 'Ada');
  const bram = await join('detective2', 'Bram');
  await settle();
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  ada.leave();
  await settle();
  await vi.advanceTimersByTimeAsync(5000);
  const back = await join('detective1', 'Ada');
  back.send('makeMove', { role: 'detective1', type: 'taxi', position: 61 });
  await settle();
  bram.leave();
  await settle();
  await vi.advanceTimersByTimeAsync(21_000);
  await settle();
  expect(isAI('detective1')).toBe(false);
  expect(isAI('detective2')).toBe(true);
  expect(movers()).toContain('detective2');
});

it('mixedSeats_whenAPlayerMovesBeforeTheirSeatIsStored_theAiStillCoversTheNext', async () => {
  deal(['detective1', 'detective3', 'detective4', 'detective5'], [{ role: 'culprit', type: 'taxi', position: 60 }]);
  let stored: (() => void) | undefined;
  storing = () =>
    new Promise((resolve) => {
      stored = resolve;
    });
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const ada = await join('detective1', 'Ada');
  ada.send('makeMove', { role: 'detective1', type: 'taxi', position: 61 });
  await settle();
  expect(movers()).toEqual(['culprit', 'detective1']);
  storing = null;
  stored?.();
  await settle();
  await vi.advanceTimersByTimeAsync(21_000);
  await settle();
  expect(movers()).toContain('detective2');
});

it('mixedSeats_whenAPlayerMovesJustAsAnotherLeaves_theAiStillCoversTheNext', async () => {
  deal(['detective4', 'detective5'], [{ role: 'culprit', type: 'taxi', position: 60 }]);
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const ada = await join('detective1', 'Ada');
  const eve = await join('detective3', 'Eve');
  await settle();
  let deliver: (() => void) | undefined;
  reading = () =>
    new Promise((resolve) => {
      deliver = resolve;
    });
  eve.leave();
  await settle();
  reading = null;
  ada.send('makeMove', { role: 'detective1', type: 'taxi', position: 61 });
  await settle();
  expect(movers()).toEqual(['culprit', 'detective1']);
  expect(deliver).toBeDefined();
  deliver?.();
  await settle();
  await vi.advanceTimersByTimeAsync(21_000);
  await settle();
  expect(movers()).toContain('detective2');
});

it('mixedSeats_whenAPlayerMovesAndLeavesAtOnce_theAiStillCoversTheNext', async () => {
  deal(['detective3', 'detective4', 'detective5'], [X_MOVED]);
  await join('culprit', 'Val');
  const ada = await join('detective1', 'Ada');
  await settle();
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  let moved: (() => void) | undefined;
  moving = () =>
    new Promise((resolve) => {
      moved = resolve;
    });
  ada.send('makeMove', { role: 'detective1', type: 'taxi', position: 61 });
  await settle();
  let deliver: (() => void) | undefined;
  reading = () =>
    new Promise((resolve) => {
      deliver = resolve;
    });
  ada.leave();
  await settle();
  reading = null;
  moving = null;
  moved?.();
  await settle();
  expect(movers()).toEqual(['culprit', 'detective1']);
  deliver?.();
  await settle();
  await vi.advanceTimersByTimeAsync(21_000);
  await settle();
  expect(movers()).toContain('detective2');
});

/** Plays the same scene again and again, and each time the database refuses another call. */
async function refusingEachCallOnce(scene: (begin: () => void, hint: string) => Promise<void>) {
  const complaints = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const play = async (refused: number) => {
    let calls = 0;
    const begin = () => {
      refuses = () => calls++ === refused;
    };
    await scene(begin, `call ${refused} refused`);
    refuses = null;
    for (const socket of server.websocketServer.clients) socket.terminate();
    vi.useRealTimers();
    return calls;
  };
  const calls = await play(-1);
  expect(calls).toBeGreaterThan(1);
  for (let refused = 0; refused < calls; refused++) await play(refused);
  complaints.mockRestore();
}
const seconds = async (count: number) => {
  for (let i = 0; i < count; i += 5) {
    await settle();
    await vi.advanceTimersByTimeAsync(5000);
  }
  await settle();
};

it(
  'mixedSeats_whenTheDatabaseRefusesACall_theGameGoesOn',
  () =>
    refusingEachCallOnce(async (begin, hint) => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      deal(ROLES.slice(1));
      const mrX = await join('culprit', 'Val');
      await settle();
      begin();
      for (let i = 0; i < 4; i++) {
        if (game.moves.length === 0) mrX.send('makeMove', X_MOVED as Message['data']);
        await seconds(5);
      }
      expect(movers(), hint).toEqual(ROLES);
      expect(toldTo(mrX), hint).toEqual(ROLES);
    }),
  30_000
);

it(
  'mixedSeats_whenTheDatabaseRefusesACallWhileAPlayerIsAway_theAiStillCovers',
  () =>
    refusingEachCallOnce(async (begin, hint) => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      deal(ROLES.slice(2), [X_MOVED]);
      await join('culprit', 'Val');
      const ada = await join('detective1', 'Ada');
      await settle();
      begin();
      ada.leave();
      await seconds(60);
      expect(movers(), hint).toEqual(ROLES);
    }),
  30_000
);

it(
  'mixedSeats_whenTheDatabaseRefusesACallAsAFriendChangesSeats_theSeatIsTheirs',
  () =>
    refusingEachCallOnce(async (begin, hint) => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      deal(ROLES.slice(1));
      Object.assign(game.players[1], { isAI: false, username: 'Ada' });
      const mrX = await join('culprit', 'Val');
      await settle();
      begin();
      await join('detective2', 'Ada');
      await seconds(5);
      const adas = { isAI: false, username: 'Ada' };
      expect(game.players[2], hint).toMatchObject(adas);
      expect(lastState(mrX)?.players[2], hint).toMatchObject(adas);
      expect(game.players[1].username, hint).not.toBe('Ada');
    }),
  30_000
);

it('mixedSeats_whenAMoveIsStoredButCannotBeReadBack_thePageSoonKnowsTheTurnIsOver', async () => {
  const complaints = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  deal(ROLES.slice(2));
  const mrX = await join('culprit', 'Val');
  await join('detective1', 'Ada');
  await settle();
  const { length } = mrX.heard;
  let calls = 0;
  refuses = () => calls++ === 2;
  mrX.send('makeMove', X_MOVED as Message['data']);
  await settle();
  expect(movers()).toEqual(['culprit']);
  expect(mrX.heard).toHaveLength(length);
  await vi.advanceTimersByTimeAsync(1000);
  await settle();
  expect(lastState(mrX)).toMatchObject({ currentTurn: 'detective1', moves: [X_MOVED] });
  complaints.mockRestore();
});

it(
  'nameSeat_whenTheDatabaseRefusesACall_theNewNameStays',
  () =>
    refusingEachCallOnce(async (begin, hint) => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      deal(ROLES.slice(2));
      const mrX = await join('culprit', 'Val');
      const ada = await join('detective1', 'Ada');
      await settle();
      begin();
      ada.send('nameSeat', { role: 'detective1', username: 'Adele' });
      await seconds(5);
      expect(game.players[1].username, hint).toBe('Adele');
      const presence = mrX.heard.filter(({ type }) => type === 'presence').at(-1);
      expect(presence?.data.members?.find(({ role }) => role === 'detective1')?.username, hint).toBe('Adele');
      const names = mrX.heard.flatMap(({ type, data }) => {
        if (type === 'nameSeat') return data.username;
        return type === 'updateGameState' ? data.gameState?.players[1].username : [];
      });
      expect(names.at(-1), hint).toBe('Adele');
    }),
  30_000
);

it('mixedSeats_whileTheDatabaseIsAway_theTableKeepsTrying', async () => {
  const complaints = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  deal(ROLES.slice(1), [X_MOVED]);
  let decide: () => void = () => undefined;
  thinking = () =>
    new Promise((resolve) => {
      decide = resolve;
    });
  await join('culprit', 'Val');
  await settle();
  refuses = () => true;
  thinking = null;
  decide();
  await seconds(5);
  expect(movers()).toEqual(['culprit']);
  refuses = null;
  await seconds(5);
  expect(movers()).toEqual(ROLES);
  complaints.mockRestore();
});

it('mixedSeats_whileNoMoveCanBeStored_theAiIsAskedLessAndLess', async () => {
  const complaints = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  deal(ROLES.slice(1), [X_MOVED]);
  refuses = (call) => call === 'move';
  const mrX = await join('culprit', 'Val');
  await seconds(600);
  expect(decisions).toBeLessThan(50);
  refuses = null;
  await seconds(60);
  expect(movers()).toEqual(ROLES);

  let calls = 0;
  refuses = () => calls++ === 2;
  mrX.send('makeMove', { ...X_MOVED, position: 61 } as Message['data']);
  await settle();
  await vi.advanceTimersByTimeAsync(1000);
  await settle();
  expect(lastState(mrX)?.moves, 'the next failure starts afresh').toHaveLength(7);
  complaints.mockRestore();
});

it('mixedSeats_whenTheDatabaseRefusesACallAfterTheEnd_nothingMoreIsSaid', async () => {
  deal([]);
  const mrX = await join('culprit', 'Val');
  await settle();
  game.status = 'finished';
  const { length } = mrX.heard;
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  let calls = 0;
  refuses = () => calls++ === 0;
  mrX.send('fillSeats');
  await seconds(5);
  expect(calls).toBeGreaterThan(1);
  expect(mrX.heard).toHaveLength(length);
});

it('mixedSeats_whenTheAiComesUpWithNothing_itIsAskedAgain', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  deal(ROLES.slice(1), [X_MOVED]);
  speechless = true;
  await join('culprit', 'Val');
  await settle();
  speechless = false;
  expect(movers()).toEqual(['culprit']);
  await seconds(20);
  expect(movers()).toEqual(ROLES);
});

it('mixedSeats_whenAFriendSitsDownWhileTheAiMoves_itMovesOnce', async () => {
  deal(['detective1', 'detective3', 'detective4', 'detective5'], [{ role: 'culprit', type: 'taxi', position: 60 }]);
  let decide: (() => void) | undefined;
  thinking = () =>
    new Promise((resolve) => {
      decide = resolve;
    });
  await join('culprit', 'Val');
  await vi.waitFor(() => expect(decide).toBeDefined());
  let stored: (() => void) | undefined;
  storing = () =>
    new Promise((resolve) => {
      stored = resolve;
    });
  await join('detective3', 'Ada');
  thinking = null;
  decide?.();
  await vi.waitFor(() => expect(movers()).toEqual(['culprit', 'detective1']));
  storing = null;
  stored?.();
  await settle();
  expect(movers()).toEqual(['culprit', 'detective1']);
});

it('mixedSeats_whenAColleagueMovesForAnAiThatStillThinks_itDoesNotMoveToo', async () => {
  deal(['detective1', 'detective3', 'detective4', 'detective5'], [X_MOVED]);
  let decide: (() => void) | undefined;
  thinking = () =>
    new Promise((resolve) => {
      decide = resolve;
    });
  const ada = await join('detective2', 'Ada');
  await vi.waitFor(() => expect(decide).toBeDefined());
  ada.send('makeMove', { role: 'detective1', type: 'taxi', position: 61 });
  await vi.waitFor(() => expect(movers()).toEqual(['culprit', 'detective1']));
  thinking = null;
  decide?.();
  await settle();
  expect(movers()).toEqual(['culprit', 'detective1']);
});

it('mixedSeats_whenMrXMovesTwiceWhileTheAiThinks_theGameGoesOn', async () => {
  const squad = ROLES.slice(1);
  deal(squad);
  const mrX = await join('culprit', 'Val');
  let decide: (() => void) | undefined;
  thinking = () =>
    new Promise((resolve) => {
      decide = resolve;
    });
  mrX.send('makeMove', { role: 'culprit', type: 'taxi', position: 60 });
  await vi.waitFor(() => expect(decide).toBeDefined());
  mrX.send('makeMove', { role: 'culprit', type: 'taxi', position: 61 });
  await vi.waitFor(() => expect(movers()).toEqual(['culprit', 'culprit']));
  await settle();
  thinking = null;
  decide?.();
  await vi.waitFor(() => expect(movers()).toEqual(['culprit', 'culprit', ...squad]));
});

it('mixedSeats_whenMrXMovesTwiceBeforeTheAiLooks_theGameGoesOn', async () => {
  const squad = ROLES.slice(1);
  deal(squad);
  const mrX = await join('culprit', 'Val');
  let look: (() => void) | undefined;
  beforeReading = async () => {
    if (game.currentTurn !== 'detective1') return;
    beforeReading = null;
    await new Promise<void>((resolve) => {
      look = resolve;
    });
  };
  mrX.send('makeMove', { role: 'culprit', type: 'taxi', position: 60 });
  await vi.waitFor(() => expect(look).toBeDefined());
  mrX.send('makeMove', { role: 'culprit', type: 'taxi', position: 61 });
  await vi.waitFor(() => expect(movers()).toEqual(['culprit', 'culprit']));
  await settle();
  look?.();
  await vi.waitFor(() => expect(movers()).toEqual(['culprit', 'culprit', ...squad]));
});

it('mixedSeats_whenAnAiFindsNoMove_theNextOnePlays', async () => {
  deal(ROLES.slice(1));
  stuck = 'detective1';
  const mrX = await join('culprit', 'Val');
  mrX.send('makeMove', { role: 'culprit', type: 'taxi', position: 60 });
  await vi.waitFor(() => expect(movers()).toEqual(['culprit', ...ROLES.slice(2)]));
});

it('mixedSeats_whenMrXMovesTwiceWhileAnAiFindsNoMove_theGameGoesOn', async () => {
  deal(ROLES.slice(1));
  stuck = 'detective1';
  const mrX = await join('culprit', 'Val');
  let decide: (() => void) | undefined;
  thinking = () =>
    new Promise((resolve) => {
      decide = resolve;
    });
  mrX.send('makeMove', { role: 'culprit', type: 'taxi', position: 60 });
  await vi.waitFor(() => expect(decide).toBeDefined());
  mrX.send('makeMove', { role: 'culprit', type: 'taxi', position: 61 });
  await vi.waitFor(() => expect(movers()).toEqual(['culprit', 'culprit']));
  await settle();
  thinking = null;
  decide?.();
  await vi.waitFor(() => expect(movers()).toEqual(['culprit', 'culprit', ...ROLES.slice(2)]));
});

it('joinGame_whileAColleagueMoves_bringsThePageUpToDate', async () => {
  deal(['detective3', 'detective4', 'detective5'], [X_MOVED]);
  game.players[2].username = 'Bram';
  await join('culprit', 'Val');
  const ada = await join('detective1', 'Ada');
  await settle();
  let deliver: (() => void) | undefined;
  reading = () =>
    new Promise((resolve) => {
      deliver = resolve;
    });
  const coming = join('detective2', 'Bram');
  await vi.waitFor(() => expect(deliver).toBeDefined());
  reading = null;
  ada.send('makeMove', { role: 'detective1', type: 'taxi', position: 61 });
  await settle();
  deliver?.();
  const bram = await coming;
  await settle();
  expect(lastState(bram)?.moves.map(({ role }) => role)).toEqual(['culprit', 'detective1']);
  expect(lastState(bram)?.currentTurn).toBe('detective2');
});

it('fillSeats_whenNoSeatIsEmptyAnyMore_tellsThePageSo', async () => {
  deal(ROLES.slice(1));
  const mrX = await join('culprit', 'Val');
  await settle();
  const before = mrX.heard.length;
  mrX.send('fillSeats');
  await settle();
  expect(mrX.heard.slice(before).map(({ type }) => type)).toContain('updateGameState');
});

it('fillSeats_onceTheGameHasBegun_leavesAbsentPlayersTheirSeats', async () => {
  deal(ROLES.slice(2), [X_MOVED]);
  const mrX = await join('culprit', 'Val');
  await settle();
  mrX.send('fillSeats');
  await settle();
  expect(isAI('detective1')).toBe(false);
  expect(movers()).toEqual(['culprit']);
});

it('mixedSeats_whenEverybodyLeavesWhileTheAiThinks_theGameWaitsForThem', async () => {
  deal(ROLES.slice(1), [X_MOVED]);
  let decide: (() => void) | undefined;
  thinking = () =>
    new Promise((resolve) => {
      decide = resolve;
    });
  const mrX = await join('culprit', 'Val');
  await vi.waitFor(() => expect(decide).toBeDefined());
  mrX.leave();
  await settle();
  thinking = null;
  decide?.();
  await settle();
  expect(movers()).toEqual(['culprit']);

  await join('culprit', 'Val');
  await vi.waitFor(() => expect(movers()).toEqual(ROLES));
});

it('mixedSeats_whenEverybodyLeavesAsTheAiMoves_theNextOneIsNotAsked', async () => {
  deal(ROLES.slice(1), [X_MOVED]);
  let stored: (() => void) | undefined;
  moving = () =>
    new Promise((resolve) => {
      stored = resolve;
    });
  const mrX = await join('culprit', 'Val');
  await vi.waitFor(() => expect(stored).toBeDefined());
  mrX.leave();
  await settle();
  moving = null;
  stored?.();
  await settle();
  expect(movers()).toEqual(['culprit', 'detective1']);
  expect(decisions).toBe(1);

  await join('culprit', 'Val');
  await vi.waitFor(() => expect(movers()).toEqual(ROLES));
});

it('mixedSeats_whenAPhoneLosesItsSignal_theAiStillCovers', async () => {
  deal(['detective2', 'detective3', 'detective4', 'detective5'], [{ role: 'culprit', type: 'taxi', position: 60 }]);
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
  await join('culprit', 'Val');
  const ada = await join('detective1', 'Ada');
  const pass = async (ms: number) => {
    await vi.advanceTimersByTimeAsync(ms);
    await settle();
  };
  for (let i = 0; i < 8; i++) await pass(15_000);
  expect(isAI('detective1')).toBe(false);

  ada.loseSignal();
  await pass(15_000);
  await pass(15_000);
  await pass(15_000);
  await pass(21_000);
  expect(isAI('detective1')).toBe(true);
  expect(isAI('culprit')).toBe(false);
});

it('mixedSeats_whenAPhoneLosesItsSignalRightAfterJoining_theAiStillCovers', async () => {
  deal(['detective2', 'detective3', 'detective4', 'detective5'], [{ role: 'culprit', type: 'taxi', position: 60 }]);
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
  await join('culprit', 'Val');
  const ada = await join('detective1', 'Ada');
  ada.loseSignal();
  for (const ms of [15_000, 15_000, 15_000, 21_000]) {
    await vi.advanceTimersByTimeAsync(ms);
    await settle();
  }
  expect(isAI('detective1')).toBe(true);
  expect(isAI('culprit')).toBe(false);
});

it('mixedSeats_whenAPageNeverAnswersTheCheck_keepsItsConnection', async () => {
  deal(['detective2', 'detective3', 'detective4', 'detective5'], [{ role: 'culprit', type: 'taxi', position: 60 }]);
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
  const ada = await join('detective1', 'Ada', undefined, false);
  for (let i = 0; i < 10; i++) {
    await vi.advanceTimersByTimeAsync(15_000);
    await settle();
  }
  expect(ada.heard.filter(({ type }) => type === 'stillThere').length).toBe(11);
  expect(isAI('detective1')).toBe(false);
});

const played = (rounds: number): Move[] =>
  Array.from({ length: rounds }, (_, i) => [
    { role: 'culprit' as const, type: 'taxi' as const, position: 60 + i },
    { role: 'detective1' as const, type: 'taxi' as const, position: 20 + i },
  ]).flat();
const AI_SQUAD = ['detective2', 'detective3', 'detective4', 'detective5'] as const;

it.each([
  ['quick', 12],
  ['seats', 24],
] as const)('lastRound_ofA %s Game_endsOnceTheDetectivesHaveAnswered', async (code, rounds) => {
  const roundOver: Move = { role: 'detective5', type: 'taxi', position: 90 };
  deal(AI_SQUAD, [...played(rounds - 2), roundOver], code);
  const mrX = await join('culprit', 'Val', rounds);
  const ada = await join('detective1', 'Ada', rounds);
  mrX.send('makeMove', { role: 'culprit', type: 'taxi', position: 150 });
  await vi.waitFor(() => expect(game.moves).toHaveLength(2 * rounds - 2));
  await settle();
  expect(game.status).toBe('active');

  game.moves.push(roundOver);
  mrX.send('makeMove', { role: 'culprit', type: 'taxi', position: 199 });
  await vi.waitFor(() => expect(ada.heard.at(-1)?.data).toMatchObject({ position: 199, currentTurn: 'detective1' }));
  await settle();
  expect(game.status).toBe('active');

  ada.send('makeMove', { role: 'detective1', type: 'taxi', position: 77 });
  await vi.waitFor(() => expect(game.status).toBe('finished'));
  await settle();
  expect(movers().slice(-6)).toEqual(['culprit', 'detective1', ...AI_SQUAD]);
  expect(mrX.heard.filter(({ type }) => type === 'endGame').map(({ data }) => data.winner)).toEqual(['culprit']);
});

it('lastRound_whenADetectiveLandsOnHim_isAnArrest', async () => {
  deal(AI_SQUAD, [...played(11), { role: 'detective5', type: 'taxi', position: 90 }], 'quick');
  const mrX = await join('culprit', 'Val', 12);
  const ada = await join('detective1', 'Ada', 12);
  mrX.send('makeMove', { role: 'culprit', type: 'taxi', position: 151 });
  await vi.waitFor(() => expect(ada.heard.at(-1)?.data.currentTurn).toBe('detective1'));
  ada.send('makeMove', { role: 'detective1', type: 'taxi', position: 151 });
  await vi.waitFor(() => expect(game.status).toBe('finished'));
  await settle();
  expect(movers().at(-1)).toBe('detective1');
  expect(mrX.heard.filter(({ type }) => type === 'endGame').map(({ data }) => data.winner)).toEqual(['detectives']);
});

it('lastRound_withADoubleTicket_tellsTheDetectivesThatItIsTheirTurn', async () => {
  deal(AI_SQUAD, [...played(11), { role: 'detective5', type: 'taxi', position: 90 }], 'quick');
  const mrX = await join('culprit', 'Val', 12);
  const ada = await join('detective1', 'Ada', 12);
  mrX.send('makeMove', { role: 'culprit', type: 'taxi', position: 151, double: true });
  await vi.waitFor(() => expect(ada.heard.at(-1)?.data).toMatchObject({ position: 151, currentTurn: 'detective1' }));
});

it('lastRound_whenTheAiIsMrX_endsTheGameToo', async () => {
  deal(['culprit', ...AI_SQUAD], [...played(11), { role: 'detective5', type: 'taxi', position: 90 }], 'quick');
  const ada = await join('detective1', 'Ada', 12);
  await vi.waitFor(() => expect(movers().at(-1)).toBe('culprit'));
  ada.send('makeMove', { role: 'detective1', type: 'taxi', position: 77 });
  await vi.waitFor(() => expect(game.status).toBe('finished'));
  await settle();
  expect(movers().filter((role) => role === 'culprit')).toHaveLength(12);
  expect(ada.heard.slice(-2).map(({ type }) => type)).toEqual(['makeMove', 'endGame']);
});

it('joinGame_fromAPageThatDoesNotKnowQuickGames_isTurnedAway', async () => {
  deal(['culprit', ...AI_SQUAD], [], 'quick');
  const old = await join('detective1', 'Ada');
  await settle();
  expect(old.heard.map(({ type }) => type as string)).toEqual(['stillThere', 'error']);
  old.send('makeMove', { role: 'detective1', type: 'taxi', position: 60 });
  old.send('endGame', { winner: 'culprit' });
  await settle();
  expect(game).toMatchObject({ moves: [], status: 'active' });
});

it('capture_byTheAi_tellsEveryPageTheLastMoveBeforeTheEnding', async () => {
  deal(AI_SQUAD, [{ role: 'detective1', type: 'taxi', position: 60 }], 'quick');
  for (const player of game.players) if (player.role === 'culprit') player.position = 101;
  const mrX = await join('culprit', 'Val', 12);
  await vi.waitFor(() => expect(game.status).toBe('finished'));
  await settle();
  const last = mrX.heard.filter(({ type }) => type === 'makeMove' || type === 'endGame').slice(-2);
  expect(last.map(({ type }) => type)).toEqual(['makeMove', 'endGame']);
  expect(last[0].data).toMatchObject({ role: movers().at(-1), position: 101 });
  expect(last[1].data.winner).toBe('detectives');
});

it('capture_fromTheSeatOfAnAiStillThinking_endsTheGameOnce', async () => {
  deal(['detective1', ...AI_SQUAD], [{ role: 'culprit', type: 'taxi', position: 60 }]);
  for (const player of game.players) if (player.role === 'culprit') player.position = 60;
  let decide: (() => void) | undefined;
  thinking = () =>
    new Promise((resolve) => {
      decide = resolve;
    });
  const mrX = await join('culprit', 'Val');
  await vi.waitFor(() => expect(decide).toBeDefined());
  const ada = await join('detective1', 'Ada');
  await settle();
  let deliver: (() => void) | undefined;
  reading = async () => {
    if (game.moves.length < 2) return;
    reading = null;
    await new Promise<void>((resolve) => {
      deliver = resolve;
    });
  };
  ada.send('makeMove', { role: 'detective1', type: 'taxi', position: 60 });
  await vi.waitFor(() => expect(deliver).toBeDefined());
  decide?.();
  await settle();
  deliver?.();
  await vi.waitFor(() => expect(game.status).toBe('finished'));
  await settle();
  const told = mrX.heard.map(({ type }) => type).filter((type) => type === 'makeMove' || type === 'endGame');
  expect(told).toEqual(['makeMove', 'endGame']);
});

const DEAD_END = 56;
/** Mr. X in a dead end with a detective at both ways out, and the fifth detective still to move. */
const wallIn = (ai: readonly Player['role'][], code = 'seats') => {
  const spots: Partial<Record<Player['role'], number>> = { culprit: DEAD_END, detective2: 42, detective4: 91 };
  const moves = (['culprit', 'detective1', 'detective2', 'detective3', 'detective4'] as const).map((role, i) => ({
    role,
    type: 'taxi' as const,
    position: spots[role] ?? 10 + i,
  }));
  deal(ai, moves, code);
  for (const player of game.players) player.position = spots[player.role] ?? player.position;
};
const endings = ({ heard }: { heard: Message[] }) =>
  heard.filter(({ type }) => type === 'endGame').map(({ data }) => data.winner);

it.each([
  ['quick', 12],
  ['seats', 24],
] as const)('cornered_aHumanMrXInA %s Game_isArrestedForEveryoneOnce', async (code, rounds) => {
  wallIn(['detective1', 'detective2', 'detective3', 'detective4'], code);
  const mrX = await join('culprit', 'Val', rounds);
  const eve = await join('detective5', 'Eve', rounds);
  await settle();
  expect(game.status).toBe('active');

  eve.send('makeMove', { role: 'detective5', type: 'taxi', position: 70 });
  await vi.waitFor(() => expect(game.status).toBe('finished'));
  mrX.send('endGame', { winner: 'detectives' });
  eve.send('endGame', { winner: 'culprit' });
  mrX.send('makeMove', { role: 'culprit', type: 'taxi', position: 42 });
  await settle();
  for (const page of [mrX, eve]) {
    expect(page.heard.slice(-2).map(({ type }) => type)).toEqual(['makeMove', 'endGame']);
    expect(endings(page)).toEqual(['detective4']);
  }
  expect(movers()).toHaveLength(6);
});

it.each([
  ['theAiSquad', AI_SQUAD, 'culprit'],
  ['theAiSquadAroundAnAiMrX', ['culprit', ...AI_SQUAD], 'detective1'],
] as const)('cornered_by %s _endsTheGameWithoutAskingHimToMove', async (_name, ai, seat) => {
  wallIn(ai);
  const page = await join(seat, 'Val');
  await vi.waitFor(() => expect(game.status).toBe('finished'));
  await settle();
  expect(movers().slice(5)).toEqual(['detective5']);
  expect(endings(page)).toEqual(['detective4']);
});

it('cornered_whenTheServerStoppedBeforeSayingSo_isSettledWhenSomebodyComesBack', async () => {
  wallIn(['detective1', ...AI_SQUAD]);
  game.moves.push({ role: 'detective5', type: 'taxi', position: 15 });
  const mrX = await join('culprit', 'Val');
  await vi.waitFor(() => expect(game.status).toBe('finished'));
  await settle();
  expect(endings(mrX)).toEqual(['detective4']);

  const back = await join('culprit', 'Val');
  await settle();
  expect(endings(back)).toEqual([]);
  expect(movers()).toHaveLength(6);
});

it('cornered_whileMrXIsAway_endsWithoutWaitingForHim', async () => {
  wallIn(['detective1', 'detective2', 'detective3', 'detective4']);
  const eve = await join('detective5', 'Eve');
  eve.send('makeMove', { role: 'detective5', type: 'taxi', position: 70 });
  await vi.waitFor(() => expect(game.status).toBe('finished'));
  await settle();
  expect(isAI('culprit')).toBe(false);
  expect(endings(eve)).toEqual(['detective4']);
});

it('lastRound_whenHisPageAnnouncesAnEscapeTooSoon_theDetectivesStillAnswer', async () => {
  deal(AI_SQUAD, [...played(11), { role: 'detective5', type: 'taxi', position: 90 }], 'quick');
  const mrX = await join('culprit', 'Val', 12);
  const ada = await join('detective1', 'Ada', 12);
  mrX.send('makeMove', { role: 'culprit', type: 'taxi', position: 151 });
  mrX.send('endGame', { winner: 'culprit' });
  await vi.waitFor(() => expect(movers().at(-1)).toBe('culprit'));
  await settle();
  expect(game.status).toBe('active');
  expect(ada.heard.filter(({ type }) => type === 'endGame')).toEqual([]);
  expect(ada.heard.at(-1)?.data).toMatchObject({ position: 151, currentTurn: 'detective1' });
});

it('stranded_detective_losesTheirTurnAndTheNextOnePlays', async () => {
  deal(AI_SQUAD, [{ role: 'culprit', type: 'taxi', position: 10 }]);
  for (const player of game.players) {
    if (player.role === 'detective1') Object.assign(player, { taxiTickets: 0, busTickets: 0, undergroundTickets: 0 });
  }
  const ada = await join('detective1', 'Ada');
  await vi.waitFor(() => expect(movers()).toEqual(['culprit', ...AI_SQUAD]));
  await settle();
  expect(game.currentTurn).toBe('culprit');
  expect(ada.heard.filter(({ type }) => type === 'makeMove').at(-1)?.data.currentTurn).toBe('culprit');
});
it('joinGame_whenTheLastPlayerLeavesDuringTheLookUp_theAiGoesOnFromTheMoveSinceMade', async () => {
  deal(ROLES.slice(2), [X_MOVED, { role: 'detective1', type: 'taxi', position: 61 }]);
  let stored: (() => void) | undefined;
  moving = () =>
    new Promise((resolve) => {
      stored = resolve;
    });
  const mrX = await join('culprit', 'Val');
  await vi.waitFor(() => expect(stored).toBeDefined());
  let deliver: (() => void) | undefined;
  reading = () =>
    new Promise((resolve) => {
      deliver = resolve;
    });
  const coming = join('detective1', 'Ada');
  await vi.waitFor(() => expect(deliver).toBeDefined());
  reading = null;
  mrX.leave();
  await settle();
  moving = null;
  stored?.();
  await settle();
  expect(movers()).toEqual(['culprit', 'detective1', 'detective2']);

  deliver?.();
  await coming;
  await vi.waitFor(() => expect(movers()).toEqual(ROLES));
});
