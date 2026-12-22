import type {} from '@fastify/websocket';
import { GAME_GRAPH, type GameState, type Message, type MessageType, type Move, type Player } from '@yard/shared-utils';
import type { FastifyInstance, FastifyServerOptions } from 'fastify';

let server: FastifyInstance;
let game: GameState;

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
vi.mock('./app/helpers/ai-player', () => ({
  AIPlayerService: class {
    calculateDetectiveDecision = async () => ({
      move: { role: 'detective2', type: 'taxi', position: 88 },
      comparison: null,
    });
  },
}));
vi.mock('./app/helpers/move-candidates', async (original) => ({
  ...(await original<typeof import('./app/helpers/move-candidates')>()),
  hasLegalMove: () => true,
}));
vi.mock('./app/helpers/db-operations', () => ({
  hasActiveGame: async () => structuredClone(game),
  addMove: async (_id: number, role: Move['role'], type: Move['type'], position: number) => {
    game.moves.push({ role, type, position });
    const mover = game.players.find((p) => p.role === role);
    if (mover) mover.position = position;
  },
  updateGame: async (_id: number, updates: Partial<GameState>) => Object.assign(game, updates),
}));

const CHANNEL = 'pins-test';
const player = (id: number, role: Player['role'], position: number): Player => ({
  id,
  role,
  position,
  taxiTickets: 9,
  busTickets: 9,
  undergroundTickets: 9,
});

async function join(role: Player['role']) {
  const socket = await server.injectWS('/ws');
  const heard: Message[] = [];
  socket.on('message', (raw) => heard.push(JSON.parse(raw.toString()) as Message));
  const send = (type: MessageType, data: Message['data']) =>
    socket.send(JSON.stringify({ type, channel: CHANNEL, data }));
  const of = (type: MessageType) => heard.filter((message) => message.type === type).map(({ data }) => data);
  send('joinGame', { role, clientId: role, username: role });
  await vi.waitFor(() => expect(of('presence')).not.toHaveLength(0));
  return { send, of, heard };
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
});

afterAll(async () => {
  for (const socket of server.websocketServer.clients) socket.terminate();
  await server.close();
});

it('squadPins_placedByADetective_reachTheSquadButNeverMrX', async () => {
  game = {
    id: 1,
    channel: CHANNEL,
    status: 'active',
    currentTurn: 'culprit',
    isDoubleMove: false,
    players: [player(1, 'culprit', 50), player(2, 'detective1', 10), player(3, 'detective2', 90)],
    moves: [],
  };
  const mrX = await join('culprit');
  const ada = await join('detective1');
  expect(ada.of('squadPins')).toEqual([{ pins: [] }]);

  ada.send('pinStop', { position: 67 });
  const pin = { role: 'detective1', node: 67 };
  await vi.waitFor(() => expect(ada.of('squadPins').at(-1)).toEqual({ pins: [pin], pinnedBy: 'detective1' }));

  const bram = await join('detective2');
  expect(bram.of('squadPins')).toEqual([{ pins: [pin] }]);

  mrX.send('pinStop', { position: 13 });
  bram.send('pinStop', { position: 9999 });
  bram.send('pinStop', { position: 13 });
  const both = [pin, { role: 'detective2', node: 13 }];
  await vi.waitFor(() => expect(ada.of('squadPins').at(-1)).toEqual({ pins: both, pinnedBy: 'detective2' }));

  ada.send('pinStop', {});
  await vi.waitFor(() => expect(bram.of('squadPins').at(-1)).toEqual({ pins: [both[1]], pinnedBy: 'detective1' }));

  mrX.send('makeMove', { role: 'culprit', type: 'taxi', position: 51 });
  await vi.waitFor(() => expect(ada.of('squadPins').at(-1)).toEqual({ pins: [] }));
  expect(ada.of('squadPins')).toHaveLength(5);
  expect(mrX.heard.map(({ type }) => type)).not.toContain('squadPins');
});

it('squadPins_afterAnAIDetectiveMoves_includeItsBestGuess', async () => {
  // Sighted at 67 in round 3, then one Underground ride: only the lines out of 67 are possible.
  const ride = (type: Move['type'], position: number): Move => ({ role: 'culprit', type, position });
  game = {
    id: 1,
    channel: CHANNEL,
    status: 'active',
    currentTurn: 'detective1',
    isDoubleMove: false,
    players: [
      player(1, 'culprit', 13),
      player(2, 'detective1', 10),
      { ...player(3, 'detective2', 87), isAI: true },
      player(4, 'detective3', 120),
    ],
    moves: [ride('taxi', 65), ride('taxi', 66), ride('taxi', 67), ride('underground', 13)],
  };
  const ada = await join('detective1');
  ada.send('makeMove', { role: 'detective1', type: 'taxi', position: 11 });
  await vi.waitFor(() => expect(ada.of('squadPins').at(-1)?.pinnedBy).toBe('detective2'), 4000);
  const [pin] = ada.of('squadPins').at(-1)?.pins ?? [];
  expect(GAME_GRAPH.get(67)?.underground).toContain(pin.node);
});
