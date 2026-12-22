import type {} from '@fastify/websocket';
import type { GameState, Message, MessageType, Move, Player } from '@yard/shared-utils';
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
vi.mock('./app/helpers/ai-player', () => ({ AIPlayerService: vi.fn() }));
vi.mock('./app/helpers/move-candidates', () => ({ hasLegalMove: () => true }));
vi.mock('./app/helpers/db-operations', () => ({
  hasActiveGame: async () => structuredClone(game),
  addMove: async (_id: number, role: Move['role'], type: Move['type'], position: number) => {
    game.moves.push({ role, type, position });
    const mover = game.players.find((p) => p.role === role);
    if (mover) mover.position = position;
  },
  updateGame: async (_id: number, updates: Partial<GameState>) => Object.assign(game, updates),
}));

const CHANNEL = 'cards-test';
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

it('callingCard_leftByMrX_staysSecretUntilADetectiveArrives', async () => {
  game = {
    id: 1,
    channel: CHANNEL,
    status: 'active',
    currentTurn: 'culprit',
    isDoubleMove: false,
    players: [player(1, 'culprit', 50), player(2, 'detective1', 10), player(3, 'detective2', 90)],
    moves: [{ role: 'culprit', type: 'taxi', position: 50 }],
  };
  const mrX = await join('culprit');
  const ada = await join('detective1');
  expect(mrX.of('cardHand')).toEqual([{ cardsLeft: 3 }]);

  mrX.send('makeMove', { role: 'culprit', type: 'taxi', position: 51, taunt: ' Do try  the scones. ' });
  await vi.waitFor(() => expect(ada.of('makeMove')).toHaveLength(1));
  expect(mrX.of('cardHand').at(-1)).toEqual({ cardsLeft: 2 });

  ada.send('makeMove', { role: 'detective1', type: 'taxi', position: 11, taunt: 'Forged' });
  await vi.waitFor(() => expect(ada.of('makeMove')).toHaveLength(2));
  expect(JSON.stringify(ada.heard)).not.toMatch(/scones|Forged|cardHand|taunt/);
  expect(mrX.of('cardHand').at(-1)).toEqual({ cardsLeft: 2 });

  ada.send('makeMove', { role: 'detective1', type: 'taxi', position: 50 });
  const foundCard = { text: 'Do try the scones.', node: 50, round: 1, finder: 'detective1' };
  await vi.waitFor(() => expect(ada.of('cardFound')).toEqual([{ foundCard }]));
  await vi.waitFor(() => expect(mrX.of('cardFound')).toEqual([{ foundCard }]));
});
