import type {} from '@fastify/websocket';
import type { GameState, Message, MessageType, Move, Player } from '@yard/shared-utils';
import type { FastifyInstance, FastifyServerOptions } from 'fastify';

let server: FastifyInstance;
let game: GameState;
let thinking: (() => Promise<void>) | null = null;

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
    await thinking?.();
    return { role, type: 'taxi', position: 100 + game.moves.length };
  };
  return {
    AIPlayerService: class {
      calculateMove = move;
      calculateDetectiveDecision = async (state: GameState, seat: Player) => ({
        move: await move(state, seat),
        comparison: null,
      });
    },
  };
});
vi.mock('./app/helpers/db-operations', () => ({
  hasActiveGame: async () => structuredClone(game),
  addMove: async (_id: number, role: Move['role'], type: Move['type'], position: number) => {
    game.moves.push({ role, type, position });
    const mover = game.players.find((p) => p.role === role);
    if (mover) mover.position = position;
  },
  setSeat: async (_id: number, role: Player['role'], seat: Partial<Player>) => {
    const player = game.players.find((p) => p.role === role);
    if (player) Object.assign(player, seat);
  },
  updateGame: async (_id: number, updates: Partial<GameState>) => Object.assign(game, updates),
}));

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

async function join(role: Player['role'], username: string, rounds?: number) {
  const at = channel;
  const socket = await server.injectWS('/ws');
  const heard: Message[] = [];
  socket.on('message', (raw) => heard.push(JSON.parse(raw.toString()) as Message));
  const send = (type: MessageType, data: Message['data'] = {}) =>
    socket.send(JSON.stringify({ type, channel: at, data }));
  send('joinGame', { role, clientId: username, username, rounds });
  await vi.waitFor(() => expect(heard.length).toBeGreaterThan(0));
  let inRange = true;
  socket.on('message', (raw: Buffer) => {
    if (inRange && JSON.parse(raw.toString()).type === 'stillThere') send('stillHere', {});
  });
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

  await join('detective1', 'Ada');
  await vi.waitFor(() => expect(isAI('detective1')).toBe(false));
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

it('mixedSeats_whenAPageNeverAnswersTheCheck_keepsItsConnection', async () => {
  deal(['detective2', 'detective3', 'detective4', 'detective5'], [{ role: 'culprit', type: 'taxi', position: 60 }]);
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
  const ada = await join('detective1', 'Ada');
  ada.loseSignal();
  for (let i = 0; i < 10; i++) {
    await vi.advanceTimersByTimeAsync(15_000);
    await settle();
  }
  expect(ada.heard.filter(({ type }) => (type as string) === 'stillThere').length).toBe(10);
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
] as const)('lastRound_ofA %s Game_endsItForEveryoneAndStopsTheAi', async (code, rounds) => {
  const roundOver: Move = { role: 'detective5', type: 'taxi', position: 90 };
  deal(AI_SQUAD, [...played(rounds - 2), roundOver], code);
  const mrX = await join('culprit', 'Val', rounds);
  await join('detective1', 'Ada', rounds);
  mrX.send('makeMove', { role: 'culprit', type: 'taxi', position: 150 });
  await vi.waitFor(() => expect(game.moves).toHaveLength(2 * rounds - 2));
  await settle();
  expect(game.status).toBe('active');

  game.moves.push(roundOver);
  mrX.send('makeMove', { role: 'culprit', type: 'taxi', position: 151 });
  await vi.waitFor(() => expect(game.status).toBe('finished'));
  await settle();
  expect(movers().at(-1)).toBe('culprit');
  expect(mrX.heard.filter(({ type }) => type === 'endGame').map(({ data }) => data.winner)).toEqual(['culprit']);
});

it('lastRound_whenTheAiIsMrX_endsTheGameToo', async () => {
  deal(['culprit', ...AI_SQUAD], [...played(11), { role: 'detective5', type: 'taxi', position: 90 }], 'quick');
  const ada = await join('detective1', 'Ada', 12);
  await vi.waitFor(() => expect(game.status).toBe('finished'));
  await settle();
  expect(movers().filter((role) => role === 'culprit')).toHaveLength(12);
  expect(ada.heard.slice(-2).map(({ type }) => type)).toEqual(['makeMove', 'endGame']);
});

it('joinGame_fromAPageThatDoesNotKnowQuickGames_isTurnedAway', async () => {
  deal(['culprit', ...AI_SQUAD], [], 'quick');
  const old = await join('detective1', 'Ada');
  await settle();
  expect(old.heard.map(({ type }) => type as string)).toEqual(['error']);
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

it('lastRound_whenHisPageAnnouncesTheEscapeToo_everyoneStillSeesTheLastMove', async () => {
  deal(AI_SQUAD, [...played(11), { role: 'detective5', type: 'taxi', position: 90 }], 'quick');
  const mrX = await join('culprit', 'Val', 12);
  const ada = await join('detective1', 'Ada', 12);
  mrX.send('makeMove', { role: 'culprit', type: 'taxi', position: 151 });
  mrX.send('endGame', { winner: 'culprit' });
  await vi.waitFor(() => expect(game.status).toBe('finished'));
  await settle();
  expect(ada.heard.slice(-2).map(({ type, data }) => [type, data.position ?? data.winner])).toEqual([
    ['makeMove', 151],
    ['endGame', 'culprit'],
  ]);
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
