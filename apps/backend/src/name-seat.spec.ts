import { EventEmitter, once } from 'node:events';
import { isDeepStrictEqual } from 'node:util';
import type {} from '@fastify/websocket';
import type { GameState, Message, MessageType, Player } from '@yard/shared-utils';
import type { FastifyInstance, FastifyServerOptions } from 'fastify';

let server: FastifyInstance;
let game: GameState;
let slowSeat: { role: Player['role']; stored: Promise<unknown> } | undefined;
let reading: (() => Promise<void>) | undefined;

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
vi.mock('./app/app', () => ({ app: async () => undefined }));
vi.mock('./app/helpers/env', () => ({ ENV: { ALLOWED_ORIGINS: [] } }));
vi.mock('./app/helpers/ai-player', () => ({ AIPlayerService: class {} }));
vi.mock('./app/helpers/db-operations', () => ({
  hasActiveGame: async () => {
    const read = structuredClone(game);
    await reading?.();
    return read;
  },
  setSeat: async (_id: number, role: Player['role'], seat: Partial<Player>, called?: string) => {
    if (slowSeat?.role === role) await slowSeat.stored;
    const player = game.players.find((p) => p.role === role);
    if (!player || (called !== undefined && player.username !== called)) return false;
    const before = { ...player };
    return !isDeepStrictEqual(Object.assign(player, seat), before);
  },
  updateGame: async (_id: number, updates: Partial<GameState>) => Object.assign(game, updates),
}));

const ROLES = ['culprit', 'detective1', 'detective2', 'detective3', 'detective4', 'detective5'] as const;
let round = 0;

const deal = (seats: Partial<Record<Player['role'], Partial<Player>>>) => {
  round += 1;
  game = {
    id: round,
    channel: `names-${round}`,
    status: 'active',
    currentTurn: 'culprit',
    isDoubleMove: false,
    moves: [],
    players: ROLES.map((role, i) => ({
      id: i + 1,
      role,
      position: 10 + i,
      taxiTickets: 9,
      busTickets: 9,
      undergroundTickets: 9,
      isAI: false,
      ...seats[role],
    })),
  };
};
const nameOf = (role: Player['role']) => game.players.find((p) => p.role === role)?.username;

const holdBack = (role: Player['role']) => {
  const gate = new EventEmitter();
  slowSeat = { role, stored: once(gate, 'open') };
  return () => gate.emit('open');
};

async function join(role: Player['role'], username: string) {
  const { channel } = game;
  const socket = await server.injectWS('/ws');
  const heard: Message[] = [];
  socket.on('message', (raw) => heard.push(JSON.parse(raw.toString()) as Message));
  const send = (type: MessageType, data: Message['data']) => socket.send(JSON.stringify({ type, channel, data }));
  const of = (type: MessageType) => heard.filter((message) => message.type === type).map(({ data }) => data);
  send('joinGame', { role, clientId: `${role}-${username}`, username });
  await vi.waitFor(() => expect(of('presence')).not.toHaveLength(0));
  return { send, of, leave: () => socket.terminate() };
}

const settle = async () => {
  for (let i = 0; i < 30; i++) await new Promise((resolve) => setImmediate(resolve));
};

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

afterEach(() => {
  slowSeat = undefined;
  reading = undefined;
  for (const socket of server.websocketServer.clients) socket.terminate();
});

afterAll(async () => {
  await server.close();
});

it('nameSeat_ofYourOwn_reachesEveryoneAndTheNextToJoin', async () => {
  deal({ detective1: { username: 'Ada' } });
  const mrX = await join('culprit', 'Val');
  const ada = await join('detective1', 'Ada');
  ada.send('nameSeat', { role: 'detective1', username: '  Ace \n of Spades ' });
  const named = { role: 'detective1', username: 'Ace of Spades' };
  await vi.waitFor(() => expect(mrX.of('nameSeat')).toEqual([named]));
  expect(ada.of('nameSeat')).toEqual([named]);
  expect(nameOf('detective1')).toBe('Ace of Spades');

  const bram = await join('detective2', 'Bram');
  expect(
    bram
      .of('presence')
      .at(-1)
      ?.members?.map(({ username }) => username)
  ).toEqual(['Val', 'Ace of Spades', 'Bram']);
});

it('nameSeat_ofAnAiDetective_isKeptApartFromPeoplesNames', async () => {
  deal({ detective2: { isAI: true, username: 'AI_detective2' }, detective3: {} });
  const mrX = await join('culprit', 'Val');
  const ada = await join('detective1', 'Ada');
  mrX.send('nameSeat', { role: 'detective2', username: 'Biscuit' });
  await vi.waitFor(() => expect(ada.of('nameSeat')).toEqual([{ role: 'detective2', username: 'AI_Biscuit' }]));
  ada.send('nameSeat', { role: 'detective3', username: 'Tea Leaf' });
  await vi.waitFor(() => expect(nameOf('detective3')).toBe('AI_Tea Leaf'));
  expect(game.players[2]).toMatchObject({ isAI: true, username: 'AI_Biscuit' });
  expect(game.players[3]).toMatchObject({ isAI: false });

  ada.send('nameSeat', { role: 'detective2', username: ' ' });
  await vi.waitFor(() => expect(mrX.of('nameSeat').at(-1)).toEqual({ role: 'detective2', username: 'AI_detective2' }));
});

it.each([
  ['a colleague', 'detective2', 'Slowcoach', 'Bram'],
  ['a colleague who has only stepped out', 'detective3', 'Slowcoach', 'Cleo'],
  ['Mr. X', 'culprit', 'Gotcha', 'AI_culprit'],
  ['themselves nothing', 'detective1', '\u200b', 'Ada'],
] as const)('nameSeat_whenSomebodyCalls %s_isTakenBackForThemAlone', async (_, role, username, kept) => {
  deal({
    culprit: { isAI: true, username: 'AI_culprit' },
    detective1: { username: 'Ada' },
    detective2: { username: 'Bram' },
    detective3: { username: 'Cleo' },
  });
  game.moves = [{ role: 'culprit', type: 'taxi', position: 60 }];
  const ada = await join('detective1', 'Ada');
  const bram = await join('detective2', 'Bram');
  ada.send('nameSeat', { role, username });
  await vi.waitFor(() => expect(ada.of('nameSeat')).toEqual([{ role, username: kept }]));
  await settle();
  expect(nameOf(role)).toBe(kept);
  expect(bram.of('nameSeat')).toEqual([]);
});

it.each([
  ['theCharacters', 'culprit', 'Gotcha', 'AI_culprit'],
  ['theOneTheyJoinedWith', 'detective1', ' ', 'Ada'],
] as const)('nameSeat_whenNoNameWasEverSaved_isTakenBackTo_%s', async (_, role, username, kept) => {
  deal({});
  const ada = await join('detective1', 'Ada');
  ada.send('nameSeat', { role, username });
  await vi.waitFor(() => expect(ada.of('nameSeat')).toEqual([{ role, username: kept }]));
});

it('nameSeat_ofANicknamedSeat_givesWayWhenAFriendSitsDown', async () => {
  deal({ detective2: { isAI: true, username: 'AI_Biscuit' } });
  await join('culprit', 'Val');
  await join('detective2', 'Bram');
  await vi.waitFor(() => expect(game.players[2]).toMatchObject({ isAI: false, username: 'Bram' }));
});

it('nameSeat_whileAFriendSitsDownThere_leavesThemTheirName', async () => {
  deal({ detective2: { isAI: true, username: 'AI_detective2' } });
  const mrX = await join('culprit', 'Val');
  const letGo = holdBack('detective2');
  mrX.send('nameSeat', { role: 'detective2', username: 'Biscuit' });
  await settle();
  await join('detective2', 'Bram');
  letGo();
  await vi.waitFor(() => expect(nameOf('detective2')).toBe('Bram'));
  await settle();
  expect(mrX.of('nameSeat')).toEqual([]);
});

it('nameSeat_whileTheTableHearsWhoSatDown_isNotUndone', async () => {
  deal({
    detective1: { isAI: true, username: 'AI_detective1' },
    detective2: { isAI: true, username: 'AI_detective2' },
  });
  const mrX = await join('culprit', 'Val');
  const store = holdBack('detective1');
  await join('detective1', 'Ada');
  let deliver: (() => void) | undefined;
  reading = () =>
    new Promise((resolve) => {
      deliver = resolve;
    });
  store();
  await vi.waitFor(() => expect(deliver).toBeDefined());
  reading = undefined;
  mrX.send('nameSeat', { role: 'detective2', username: 'Biscuit' });
  await vi.waitFor(() => expect(mrX.of('nameSeat')).toEqual([{ role: 'detective2', username: 'AI_Biscuit' }]));
  deliver?.();
  await vi.waitFor(() => {
    const seats = mrX.of('updateGameState').at(-1)?.gameState?.players;
    expect(seats?.[1]).toMatchObject({ isAI: false, username: 'Ada' });
    expect(seats?.[2].username).toBe('AI_Biscuit');
  });
});

it('nameSeat_withoutASeatOrForNoSeat_isIgnored', async () => {
  deal({ detective2: { isAI: true, username: 'AI_detective2' } });
  const ada = await join('detective1', 'Ada');
  const stranger = await server.injectWS('/ws');
  stranger.send(
    JSON.stringify({ type: 'nameSeat', channel: game.channel, data: { role: 'detective2', username: 'Eve' } })
  );
  ada.send('nameSeat', { username: 'Nobody' });
  ada.send('nameSeat', { role: 'detective9' as Player['role'], username: 'Nobody' });
  await settle();
  expect(nameOf('detective2')).toBe('AI_detective2');
  expect(ada.of('nameSeat')).toEqual([]);
});

it('joinGame_withAnUntidyName_isTidiedBeforeAnyoneHearsIt', async () => {
  deal({ detective1: { isAI: true, username: 'AI_detective1' } });
  const mrX = await join('culprit', 'Val');
  const ada = await join('detective1', 'AI_\u202e Ada \u0000');
  expect(mrX.of('joinGame').at(-1)).toEqual({ role: 'detective1', username: 'Ada' });
  expect(ada.of('presence').at(-1)?.members?.at(-1)?.username).toBe('Ada');
  await vi.waitFor(() => expect(game.players[1]).toMatchObject({ isAI: false, username: 'Ada' }));
});

it.each([
  ['aSeatKeptOpenForThem', 'AI_Biscuit'],
  ['theirOwnSeatAfterAChangeOfName', 'Ace'],
])('joinGame_on_%s_putsTheirNameOnIt', async (_, before) => {
  deal({ detective2: { username: before } });
  const mrX = await join('culprit', 'Val');
  await join('detective2', 'Bram');
  await vi.waitFor(() => expect(mrX.of('updateGameState').at(-1)?.gameState?.players[2].username).toBe('Bram'));
  expect(nameOf('detective2')).toBe('Bram');
});

describe('changingSeats', () => {
  type Page = Awaited<ReturnType<typeof join>>;
  const ai = (username: string) => ({ isAI: true, username });
  const lastNamesHeardBy = (page: Page) =>
    page
      .of('updateGameState')
      .at(-1)
      ?.gameState?.players.slice(1, 4)
      .map(({ username }) => username);
  const leave = async (page: Page, witness: Page) => {
    const before = witness.of('presence').length;
    page.leave();
    await vi.waitFor(() => expect(witness.of('presence').length).toBeGreaterThan(before));
  };
  let mrX: Page;
  let cleo: Page;

  beforeEach(async () => {
    deal({ detective1: { username: 'Ada' }, detective2: ai('AI_Biscuit'), detective3: ai('AI_detective3') });
    mrX = await join('culprit', 'Val');
    cleo = await join('detective2', 'Cleo');
    await vi.waitFor(() => expect(nameOf('detective2')).toBe('Cleo'));
  });

  it('changingSeats_afterLeavingTheOldOne_takesTheirNameAlong', async () => {
    await leave(cleo, mrX);
    await join('detective3', 'Cleo');
    await vi.waitFor(() => expect(lastNamesHeardBy(mrX)).toEqual(['Ada', 'AI_detective2', 'Cleo']));
  });

  it('changingSeats_withTheOldPageStillOpen_takesTheirNameAlongWhenItCloses', async () => {
    await join('detective3', 'Cleo');
    await vi.waitFor(() => expect(lastNamesHeardBy(mrX)).toEqual(['Ada', 'Cleo', 'Cleo']));
    await leave(cleo, mrX);
    await vi.waitFor(() => expect(lastNamesHeardBy(mrX)).toEqual(['Ada', 'AI_detective2', 'Cleo']));
  });

  it('changingSeats_whileSomebodyElseTakesTheOldOne_leavesThemTheirName', async () => {
    await leave(cleo, mrX);
    const letGo = holdBack('detective2');
    await join('detective3', 'Cleo');
    slowSeat = undefined;
    await join('detective2', 'Dana');
    await vi.waitFor(() => expect(nameOf('detective2')).toBe('Dana'));
    letGo();
    await settle();
    expect(nameOf('detective2')).toBe('Dana');
  });

  it('leaving_withoutSittingDownElsewhere_keepsTheirNameOnTheSeat', async () => {
    await leave(cleo, mrX);
    await settle();
    expect(nameOf('detective2')).toBe('Cleo');
    expect(nameOf('detective1')).toBe('Ada');
  });
});

it('joinGame_underAColleaguesName_leavesTheColleagueTheirs', async () => {
  deal({ culprit: { username: 'Val' }, detective2: { username: 'Cleo' }, detective3: { username: 'AI_detective3' } });
  await join('culprit', 'Val');
  await join('detective2', 'Cleo');
  await join('detective3', 'Cleo');
  await vi.waitFor(() => expect(nameOf('detective3')).toBe('Cleo'));
  expect(nameOf('detective2')).toBe('Cleo');
});

it('joinGame_underTheNameTheyAlreadyHad_isNoNewsToTheOthers', async () => {
  deal({ culprit: { username: 'Val' }, detective2: { username: 'Bram' } });
  const mrX = await join('culprit', 'Val');
  await settle();
  const before = mrX.of('updateGameState').length;
  const bram = await join('detective2', 'Bram');
  await vi.waitFor(() => expect(bram.of('updateGameState')).toHaveLength(1));
  expect(mrX.of('updateGameState')).toHaveLength(before);
});

it('fillSeats_beforeANewcomersNameIsStored_alreadyCallsThemByIt', async () => {
  deal({ culprit: { username: 'Val' }, detective2: { username: 'AI_Biscuit' } });
  const mrX = await join('culprit', 'Val');
  await settle();
  const letGo = holdBack('detective2');
  await join('detective2', 'Bram');
  const before = mrX.of('updateGameState').length;
  mrX.send('fillSeats', {});
  await vi.waitFor(() => expect(mrX.of('updateGameState').length).toBeGreaterThan(before));
  expect(mrX.of('updateGameState').at(-1)?.gameState?.players[2].username).toBe('Bram');
  letGo();
});
