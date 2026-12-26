import { isDeepStrictEqual } from 'node:util';
import type {} from '@fastify/websocket';
import type { GameState, Message, Move, Player } from '@yard/shared-utils';
import type { FastifyInstance, FastifyServerOptions } from 'fastify';

type MoveParts = [Move['role'], Move['type'], number, boolean | undefined, boolean | undefined];

let server: FastifyInstance;
let game: GameState;
let reading: () => Promise<void> | undefined;
let writing: () => Promise<void> | undefined;
let answerReads: () => void;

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
const { ENV } = vi.hoisted(() => ({ ENV: { ALLOWED_ORIGINS: [], AI_DEBUG_BROADCAST: false } }));
vi.mock('./app/app', () => ({
  app: async (routes: FastifyInstance) => {
    routes.post('/breaks', async () => {
      throw new Error('connect ECONNREFUSED 10.0.0.7:5432');
    });
  },
}));
vi.mock('./app/helpers/env', () => ({ ENV }));
vi.mock('./app/helpers/ai-player', () => {
  const move = async (_game: GameState, { role }: Player) => ({
    role,
    type: 'taxi',
    position: 100 + game.moves.length,
  });
  return {
    AIPlayerService: class {
      calculateMove = move;
      calculateDetectiveDecision = async (state: GameState, seat: Player) => ({
        move: await move(state, seat),
        comparison: { role: seat.role, chosen: 'heuristic' },
      });
    },
  };
});
vi.mock('./app/helpers/db-operations', () => ({
  hasActiveGame: (channel: string) => {
    const read = Promise.resolve(reading());
    return read.then(() => (channel === game.channel ? structuredClone(game) : null));
  },
  addMove: async (_id: number, ...[role, type, position, secret, double]: MoveParts) => {
    await writing();
    game.moves.push({ role, type, position, secret, double });
    const mover = game.players.find((p) => p.role === role);
    if (mover) mover.position = position;
  },
  setSeat: async (_id: number, role: Player['role'], seat: Partial<Player>) => {
    const player = game.players.find((p) => p.role === role);
    const before = { ...player };
    return !!player && !isDeepStrictEqual(Object.assign(player, seat), before);
  },
  updateGame: async (_id: number, updates: Partial<GameState>) => Object.assign(game, updates),
}));

const ROLES = ['culprit', 'detective1', 'detective2', 'detective3', 'detective4', 'detective5'] as const;
const AI_SQUAD = ROLES.slice(2);
let round = 0;

const movers = () => game.moves.map(({ role }) => role);
const crash = vi.fn();

async function connect() {
  const socket = await server.injectWS('/ws');
  const heard: Message[] = [];
  socket.on('message', (raw) => heard.push(JSON.parse(raw.toString()) as Message));
  const send = (type: string, data: unknown = {}, channel: unknown = game.channel) =>
    socket.send(JSON.stringify({ type, channel, data }));
  const hears = (type: string) => vi.waitFor(() => expect(heard.map((message) => message.type)).toContain(type));
  return { socket, heard, send, hears };
}
async function join(role: unknown, more: object = {}) {
  const page = await connect();
  page.send('joinGame', { role, clientId: String(role), username: String(role), ...more });
  await page.hears('joinGame');
  return page;
}
const presence = async (channel = game.channel) =>
  (await server.inject({ url: `/api/presence/${channel}` })).json().members as { role: string }[];
const rolesAt = async (channel?: string) => (await presence(channel)).map(({ role }) => role);
const slowDatabase = () => {
  const waiting: (() => void)[] = [];
  reading = () => new Promise((resolve) => waiting.push(resolve));
  answerReads = () => {
    reading = () => undefined;
    for (const read of waiting) read();
  };
};
const serverCatchesUp = async () => {
  const page = await connect();
  page.socket.terminate();
  await new Promise((resolve) => setTimeout(resolve, 60));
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

beforeEach(() => {
  reading = writing = () => undefined;
  ENV.AI_DEBUG_BROADCAST = false;
  crash.mockClear();
  process.prependListener('uncaughtException', crash);
  game = {
    id: ++round,
    channel: `connections-${round}`,
    status: 'active',
    currentTurn: 'culprit',
    isDoubleMove: false,
    moves: [],
    players: ROLES.map((role, i) => ({
      id: i + 1,
      role,
      position: 10 + i,
      isAI: AI_SQUAD.some((ai) => ai === role),
      taxiTickets: 9,
      busTickets: 9,
      undergroundTickets: 9,
    })),
  };
});

afterEach(() => {
  process.removeListener('uncaughtException', crash);
  for (const socket of server.websocketServer.clients) socket.terminate();
});

afterAll(async () => {
  await server.close();
});

describe('server', () => {
  it.each(['__proto__', 'constructor', 'toString'])(
    'server_whenAChannelIsCalled%s_survivesTheGoodbye',
    async (name) => {
      const page = await connect();
      page.send('joinGame', { role: 'detective1', username: 'Eve' }, name);
      await page.hears('error');
      page.socket.terminate();
      await serverCatchesUp();
      expect(crash).not.toHaveBeenCalled();
      expect(await presence(name)).toEqual([]);
    }
  );

  it('server_whenLeavingATableFails_goesOn', async () => {
    await join('culprit');
    const mrX = [...server.websocketServer.clients].at(-1);
    const ada = await join('detective1');
    if (mrX) {
      mrX.send = () => {
        throw new Error('gone');
      };
    }
    ada.socket.terminate();
    await serverCatchesUp();
    expect(crash).not.toHaveBeenCalled();
    expect(await rolesAt()).toEqual(['culprit']);
  });

  it('server_whileTheDatabaseIsAway_hangsUpSoThatThePageComesBack', async () => {
    const page = await connect();
    const hungUp = new Promise((resolve) => page.socket.on('close', resolve));
    reading = () => Promise.reject(new Error('no database'));
    page.send('joinGame', { role: 'culprit', username: 'Val' });
    await hungUp;
    expect(page.heard.filter(({ type }) => type !== 'stillThere')).toEqual([]);
    reading = () => undefined;
    await join('culprit');
    expect(await rolesAt()).toEqual(['culprit']);
  });

  it('server_whenAMessageIsFarTooLong_hangsUpOnThatPageOnly', async () => {
    const [mrX, stranger] = [await join('culprit'), await connect()];
    const hungUp = new Promise((resolve) => stranger.socket.on('close', resolve));
    stranger.send('joinGame', { role: 'detective1', username: 'x'.repeat(300_000) });
    expect(await hungUp).toBe(1009);
    expect(mrX.socket.readyState).toBe(mrX.socket.OPEN);
  });

  it('server_whenTheOfferOfACallIsLong_passesItOn', async () => {
    const [mrX, ada] = [await join('culprit'), await join('detective1')];
    ada.send('callSignal', { to: 'culprit', signal: { type: 'offer', sdp: 'x'.repeat(50_000) } });
    await mrX.hears('callSignal');
  });

  it('server_whenAStrangerAsksWhoIsThere_tellsSeatsAndNamesAlone', async () => {
    await join('detective1', { deviceType: 'phone' });
    expect(await presence()).toEqual([{ role: 'detective1', username: 'detective1' }]);
  });

  it('server_whenARouteFails_keepsTheReasonToItself', async () => {
    const answer = await server.inject({ method: 'POST', url: '/breaks' });
    expect(answer.statusCode).toBe(500);
    expect(answer.json()).toEqual({ success: false, error: 'Internal Server Error' });
  });

  it('server_whenARequestCannotBeRead_saysWhy', async () => {
    const headers = { 'content-type': 'application/json' };
    const answer = await server.inject({ method: 'POST', url: '/breaks', headers, payload: '{' });
    expect(answer.statusCode).toBe(400);
    expect(answer.json().message).toContain('JSON');
  });
});

describe('table', () => {
  it('table_whenSomebodyJoinsAsNobodyInParticular_tellsThemNothingAndPlaysOn', async () => {
    const [mrX, ada] = [await join('culprit'), await join('detective1')];
    const nobody = await connect();
    nobody.send('joinGame', { role: 5, clientId: 5, username: { first: 'Eve' }, deviceType: [] });
    await nobody.hears('error');
    ada.send('pinStop', { position: 13 });
    await ada.hears('squadPins');
    mrX.send('makeMove', { role: 'culprit', type: 'taxi', position: 60 });
    await ada.hears('makeMove');
    ada.send('makeMove', { role: 'detective1', type: 'taxi', position: 61 });
    await vi.waitFor(() => expect(movers()).toEqual(ROLES));
    expect(await rolesAt()).toEqual(['culprit', 'detective1']);
    expect(nobody.heard.map(({ type }) => type as string).filter((type) => type !== 'stillThere')).toEqual(['error']);
  });

  it('table_whenAPageSaysTheGameStarts_losesNobody', async () => {
    const [mrX, ada] = [await join('culprit'), await join('detective1')];
    const stranger = await connect();
    stranger.send('startGame', { ch: game.channel });
    await serverCatchesUp();
    mrX.send('makeMove', { role: 'culprit', type: 'taxi', position: 60 });
    await ada.hears('makeMove');
  });

  it('table_whenAConnectionAsksForASecondOne_keepsItWhereItIs', async () => {
    const eve = await join('detective1');
    const first = game.channel;
    game = { ...structuredClone(game), id: ++round, channel: `connections-${round}` };
    eve.send('joinGame', { role: 'detective1', clientId: 'eve', username: 'Eve' });
    await serverCatchesUp();
    expect(await rolesAt()).toEqual([]);
    expect(await rolesAt(first)).toEqual(['detective1']);
    eve.socket.terminate();
    await serverCatchesUp();
    expect(await rolesAt(first)).toEqual([]);
  });

  it('table_whenASeatedPageForgetsTheRules_stillNoticesItLeaving', async () => {
    game.channel = `quick-${round}`;
    const eve = await join('detective1', { rounds: 12 });
    eve.send('joinGame', { role: 'detective1', clientId: 'eve', username: 'Eve' });
    await eve.hears('error');
    expect(await rolesAt()).toEqual(['detective1']);
    eve.socket.terminate();
    await serverCatchesUp();
    expect(await rolesAt()).toEqual([]);
  });

  it('table_whenAPageAskedForAGameThatIsNotThere_stillTakesIt', async () => {
    const ada = await connect();
    ada.send('joinGame', { role: 'detective1' }, 'no-such-game');
    await ada.hears('error');
    ada.send('joinGame', { role: 'detective1' });
    await ada.hears('joinGame');
    expect(await rolesAt()).toEqual(['detective1']);
  });

  it('table_whenAPageComesInAfterTheEnd_isToldTheGame', async () => {
    const ada = await join('detective1');
    game.status = 'finished';
    const late = await join('culprit');
    await late.hears('updateGameState');
    const told = late.heard.find(({ type }) => type === 'updateGameState');
    expect(told?.data.gameState).toMatchObject({ status: 'finished', moves: [] });
    for (const { socket } of [ada, late]) socket.terminate();
  });

  it('table_whenAPageLeavesWhileItIsSittingDown_keepsNoSeatForIt', async () => {
    await join('culprit');
    slowDatabase();
    const ada = await connect();
    ada.send('joinGame', { role: 'detective1', clientId: 'ada', username: 'Ada' });
    await serverCatchesUp();
    ada.socket.terminate();
    await serverCatchesUp();
    answerReads();
    await serverCatchesUp();
    expect(await rolesAt()).toEqual(['culprit']);
  });

  it('table_whenAPageSpeaksWhileItIsSittingDown_hearsItOnceSeated', async () => {
    const mrX = await join('culprit');
    mrX.send('makeMove', { role: 'culprit', type: 'taxi', position: 60 });
    await mrX.hears('makeMove');
    slowDatabase();
    const ada = await connect();
    ada.send('joinGame', { role: 'detective1', clientId: 'ada', username: 'Ada' });
    ada.send('pinStop', { position: 13 });
    ada.send('makeMove', { role: 'detective1', type: 'bus', position: 61 });
    await serverCatchesUp();
    expect(movers()).toEqual(['culprit']);
    answerReads();
    await vi.waitFor(() => expect(movers()).toEqual(ROLES));
    expect(ada.heard.find(({ type, data }) => type === 'squadPins' && data.pinnedBy)?.data.pins).toEqual([
      expect.objectContaining({ role: 'detective1' }),
    ]);
  });

  it.each([
    ['toAStopThatIsNotThere', { role: 'culprit', type: 'taxi', position: 1_000_000 }],
    ['bySomethingThatDoesNotRun', { role: 'culprit', type: 'broom', position: 60 }],
    ['bySomebodyWhoDoesNotPlay', { role: 'detective9', type: 'taxi', position: 60 }],
  ])('table_whenAMoveIs%s_doesNotPlayIt', async (_case, move) => {
    const mrX = await join('culprit');
    mrX.send('makeMove', move);
    await serverCatchesUp();
    expect(game.moves).toEqual([]);
  });

  it.each([
    ['full', 144],
    ['quick', 72],
  ])('table_ofA %s Game_storesNoMoreThan %i Moves', async (code, most) => {
    game.channel = `${code}-${round}`;
    const mrX = await join('culprit', { rounds: 12 });
    game.moves = Array.from({ length: most - 1 }, () => ({ role: 'detective1', type: 'taxi', position: 61 }));
    mrX.send('makeMove', { role: 'culprit', type: 'taxi', position: 60 });
    mrX.send('makeMove', { role: 'culprit', type: 'taxi', position: 62 });
    await serverCatchesUp();
    expect(game.moves).toHaveLength(most);
    expect(game.moves.at(-1)?.position).toBe(60);
  });

  it.each([
    [false, []],
    [true, AI_SQUAD],
  ])('table_whenTheAiMovesWithDebugging %s_explainsTheMovesOf %j', async (on, explained) => {
    ENV.AI_DEBUG_BROADCAST = on;
    const [mrX, ada] = [await join('culprit'), await join('detective1')];
    mrX.send('makeMove', { role: 'culprit', type: 'taxi', position: 60 });
    await ada.hears('makeMove');
    ada.send('makeMove', { role: 'detective1', type: 'taxi', position: 61 });
    const moves = () => ada.heard.filter(({ type }) => type === 'makeMove');
    await vi.waitFor(() => expect(moves()).toHaveLength(ROLES.length));
    expect(moves().flatMap(({ data }) => data.aiDecision?.role ?? [])).toEqual(explained);
  });

  it('table_whenTwoMovesComeRightAfterEachOther_keepsThemInOrder', async () => {
    const page = await join('culprit');
    const waiting: (() => void)[] = [];
    reading = () => {
      reading = () => undefined;
      return new Promise((resolve) => waiting.push(resolve));
    };
    page.send('makeMove', { role: 'culprit', type: 'taxi', position: 21, double: true, after: 0 });
    page.send('makeMove', { role: 'culprit', type: 'taxi', position: 22, after: 1 });
    await serverCatchesUp();
    waiting[0]();
    const heard = () => page.heard.flatMap(({ type, data }) => (type === 'makeMove' ? [data.position] : []));
    await vi.waitFor(() => expect(heard()).toHaveLength(2));
    expect(heard()).toEqual([21, 22]);
    expect(game.moves.map(({ position }) => position)).toEqual([21, 22]);
    page.socket.terminate();
  });

  it('table_whenTheFirstHalfOfADoubleIsNotStored_dropsTheSecondToo', async () => {
    const page = await join('culprit');
    reading = () => {
      reading = () => undefined;
      return Promise.reject(new Error('refused'));
    };
    page.send('makeMove', { role: 'culprit', type: 'taxi', position: 21, double: true, after: 0 });
    page.send('makeMove', { role: 'culprit', type: 'taxi', position: 22, after: 1 });
    await serverCatchesUp();
    expect(game.moves).toEqual([]);
    page.send('makeMove', { role: 'culprit', type: 'taxi', position: 23, after: 0 });
    await page.hears('makeMove');
    expect(game.moves[0].position).toBe(23);
  });

  it('table_whenAMoveWasMadeOnAnotherBoard_showsThatPageItsOwn', async () => {
    const [mrX, ada] = [await join('culprit'), await join('detective1')];
    mrX.send('makeMove', { role: 'culprit', type: 'taxi', position: 60, after: 0 });
    await ada.hears('makeMove');
    ada.heard.length = mrX.heard.length = 0;
    ada.send('makeMove', { role: 'detective1', type: 'taxi', position: 61, after: 0 });
    await ada.hears('updateGameState');
    expect(ada.heard[0].data.gameState?.moves).toMatchObject([{ role: 'culprit', position: 60 }]);
    expect(movers()).toEqual(['culprit']);
    expect(mrX.heard).toEqual([]);
  });

  it('table_whenAnotherDeviceMovesJustBeforeADouble_takesNeitherHalf', async () => {
    const [phone, computer] = [await join('culprit'), await join('culprit', { clientId: 'computer' })];
    phone.send('makeMove', { role: 'culprit', type: 'taxi', position: 60, after: 0 });
    await computer.hears('makeMove');
    computer.send('makeMove', { role: 'culprit', type: 'taxi', position: 61, double: true, after: 0 });
    computer.send('makeMove', { role: 'culprit', type: 'taxi', position: 62, after: 1 });
    await serverCatchesUp();
    expect(game.moves.map(({ position }) => position)).toEqual([60]);
  });

  it('table_whenHalfADoubleStartsFromAnotherStop_isNotTaken', async () => {
    const [page, ada] = [await join('culprit'), await join('detective1')];
    page.send('makeMove', { role: 'culprit', type: 'taxi', position: 60, double: true, after: 0, start: 10 });
    page.send('makeMove', { role: 'culprit', type: 'taxi', position: 61, double: true, after: 0, start: 10 });
    page.send('makeMove', { role: 'culprit', type: 'taxi', position: 62, after: 1, start: 61 });
    await serverCatchesUp();
    expect(game.moves.map(({ position }) => position)).toEqual([60]);
    page.send('makeMove', { role: 'culprit', type: 'taxi', position: 63, after: 1, start: 60 });
    await vi.waitFor(() => expect(game.moves.map(({ position }) => position)).toEqual([60, 63]));
    await vi.waitFor(() => expect(ada.heard.filter(({ type }) => type === 'makeMove')).toHaveLength(2));
    const turns = ada.heard.flatMap(({ type, data }) => (type === 'makeMove' ? [data.currentTurn] : []));
    expect(turns).toEqual([undefined, 'detective1']);
  });

  it.each(['refused', 'lost'])('table_whenAMoveWithACardIs%s_saysHowManyCardsAreLeft', async (why) => {
    const page = await join('culprit');
    page.heard.length = 0;
    const lost = () => {
      reading = () => undefined;
      return Promise.reject(new Error('refused'));
    };
    if (why === 'lost') reading = lost;
    const taunt = 'Too slow!';
    page.send('makeMove', { role: 'culprit', type: 'taxi', position: 60, after: why === 'lost' ? 0 : 1, taunt });
    await page.hears('cardHand');
    expect(page.heard.find(({ type }) => type === 'cardHand')?.data).toEqual({ cardsLeft: 3 });
    expect(game.moves).toEqual([]);
  });

  it('table_whenAPlayerMovesJustAsTheAiDoes_countsTheFirstMoveAlone', async () => {
    const [mrX, ada] = [await join('culprit'), await join('detective1')];
    const waiting: (() => void)[] = [];
    mrX.send('makeMove', { role: 'culprit', type: 'taxi', position: 60, after: 0 });
    await ada.hears('makeMove');
    writing = () => {
      writing = () => {
        writing = () => undefined;
        return new Promise((resolve) => waiting.push(resolve));
      };
      return undefined;
    };
    ada.send('makeMove', { role: 'detective1', type: 'taxi', position: 61, after: 1 });
    await vi.waitFor(() => expect(waiting).toHaveLength(1));
    const bram = await join('detective2');
    bram.heard.length = 0;
    bram.send('makeMove', { role: 'detective2', type: 'taxi', position: 62, after: 2 });
    await serverCatchesUp();
    waiting[0]();
    await vi.waitFor(() => expect(movers()).toHaveLength(6));
    expect(movers()).toEqual(ROLES);
    const [ais] = bram.heard.filter(({ type }) => type === 'makeMove');
    expect(ais.data).toMatchObject({ role: 'detective2', position: 102, after: 2 });
    await bram.hears('updateGameState');
  });

  it('table_whenAMoveBringsMoreThanAMove_passesOnTheMoveAlone', async () => {
    const [mrX, ada] = [await join('culprit'), await join('detective1')];
    mrX.send('makeMove', { role: 'culprit', type: 'taxi', position: 60, secret: true, winner: 'culprit', nest: [[]] });
    await ada.hears('makeMove');
    expect(ada.heard.find(({ type }) => type === 'makeMove')?.data).toEqual({
      role: 'culprit',
      type: 'taxi',
      position: 60,
      secret: true,
      double: false,
      after: 0,
      currentTurn: 'detective1',
    });
    expect(game.moves[0]).toMatchObject({ position: 60, secret: true });
  });

  it('table_whenAPageSpeaksForAnotherRole_passesNothingOn', async () => {
    const [mrX, ada] = [await join('culprit'), await join('detective1')];
    mrX.send('impersonate', { role: 'detective2' });
    mrX.send('makeMove', { role: 'culprit', type: 'taxi', position: 60 });
    await ada.hears('makeMove');
    expect(ada.heard.map(({ type }) => type)).not.toContain('impersonate');
  });

  it('table_whenAPageFindsItsGameAtTheSecondAttempt_hearsWhatItSaidMeanwhile', async () => {
    const page = await connect();
    page.send('joinGame', { role: 'culprit', username: 'Val' }, 'nowhere');
    page.send('joinGame', { role: 'culprit', username: 'Val' });
    page.send('makeMove', { role: 'culprit', type: 'taxi', position: 60 });
    await page.hears('makeMove');
    expect(movers()[0]).toBe('culprit');
  });
});

describe('pairCodes', () => {
  type Page = Awaited<ReturnType<typeof connect>>;
  const codesOf = ({ heard }: Page) => heard.filter(({ type }) => type === 'pairCode').map(({ data }) => data.code);
  const askFor = async (count: number, page: Page) => {
    for (let i = 0; i < count; i++) page.send('pairRequest', { clientId: 'detective1' });
    await vi.waitFor(() => expect(codesOf(page)).toHaveLength(count));
    return codesOf(page);
  };
  const phoneWith = async (code: string | undefined) => {
    const phone = await connect();
    phone.send('pairRedeem', { code, clientId: `phone-${code}`, deviceType: 'phone' });
    await vi.waitFor(() => expect(phone.heard).not.toHaveLength(0));
    return phone.heard.some(({ type }) => type === 'paired');
  };

  it('pairRequest_askedTenTimesInARow_firstCodeStillWorks', async () => {
    const [first] = await askFor(10, await join('detective1'));
    expect(await phoneWith(first)).toBe(true);
  });

  it('pairRequest_askedAgainAndAgain_onlyTheLatestCodesWork', async () => {
    const codes = await askFor(12, await join('detective1'));
    expect(await phoneWith(codes[1])).toBe(false);
    expect(await phoneWith(codes[11])).toBe(true);
  });

  it('pairRedeem_whenThePhoneIsGoneBeforeItsTurn_seatsNobody', async () => {
    const [code] = await askFor(1, await join('detective1'));
    slowDatabase();
    const phone = await connect();
    phone.send('joinGame', { role: 'detective1', clientId: 'phone' }, 'no-such-game');
    phone.send('pairRedeem', { code, clientId: 'phone', deviceType: 'phone' });
    await serverCatchesUp();
    phone.socket.terminate();
    await serverCatchesUp();
    answerReads();
    await serverCatchesUp();
    expect(await rolesAt()).toEqual(['detective1']);
  });

  it('pairRequest_inSomebodyElsesName_getsNoCode', async () => {
    const ada = await join('detective1');
    const eve = await join('detective1', { clientId: 'eve' });
    eve.send('pairRequest', { clientId: 'detective1' });
    await serverCatchesUp();
    expect(codesOf(eve)).toEqual([]);
    const [code] = await askFor(1, ada);
    expect(await phoneWith(code)).toBe(true);
  });
});
