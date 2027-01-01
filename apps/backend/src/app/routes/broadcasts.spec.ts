import { type Broadcast, type Move, RULES } from '@yard/shared-utils';
import fastify from 'fastify';
import { createGameState } from '../helpers/create-game';
import { hasActiveGame, issueBroadcast, readBroadcastGame, type StoredGame } from '../helpers/db-operations';
import broadcasts from './broadcasts';

vi.mock('../helpers/db-operations', () => ({
  hasActiveGame: vi.fn(),
  issueBroadcast: vi.fn(),
  readBroadcastGame: vi.fn(),
}));

const token = '6da040bc-141f-4f6e-97f1-f4a907d6a5cd';
const url = `/broadcasts/${token}`;
const app = fastify();
beforeAll(async () => {
  await app.register(broadcasts);
  await app.ready();
});
afterAll(() => app.close());

function table(): StoredGame {
  return { ...createGameState(), id: 345, theme: 'toronto', channel: 'private' };
}

it('issues only a watch token for an existing table', async () => {
  vi.mocked(hasActiveGame).mockResolvedValueOnce(null).mockResolvedValueOnce(table());
  vi.mocked(issueBroadcast).mockResolvedValueOnce(token);
  const create = () => app.inject({ method: 'POST', url: '/games/private/broadcast' });
  expect((await create()).statusCode).toBe(404);
  const response = await create();
  expect(response.json()).toEqual({ token });
  expect(response.headers['cache-control']).toBe('no-store');
  expect(issueBroadcast).toHaveBeenCalledTimes(1);
});

it('does not accept player codes or fall back to the game endpoint on expiry', async () => {
  expect((await app.inject('/broadcasts/private')).statusCode).toBe(400);
  vi.mocked(readBroadcastGame).mockResolvedValueOnce(null);
  expect((await app.inject(url)).statusCode).toBe(404);
});

it.each(['quick', 'full'] as const)(
  'admits only scheduled sightings across double moves in %s games',
  async (length) => {
    const game = table();
    game.channel = `${length}-private`;
    const { rounds, reveals } = RULES[length];
    game.moves = Array.from(
      { length: rounds },
      (_, i): Move => ({ role: 'culprit', type: 'river', secret: true, position: i + 1, double: i === reveals[0] - 2 })
    );
    game.moves.splice(2, 0, { role: 'detective1', type: 'bus', position: 17 });
    game.status = 'finished';
    vi.mocked(readBroadcastGame).mockResolvedValueOnce(game);
    const response = await app.inject(`${url}?role=culprit&rounds=1`);
    const feed = response.json<Broadcast>();
    expect(response.headers['cache-control']).toBe('no-store');
    expect(feed.moves.filter((m) => m.role === 'culprit' && m.node !== null).map((m) => m.node)).toEqual(reveals);
    expect(feed.moves[2]).toEqual({ role: 'detective1', round: 2, ticket: 'bus', double: false, node: 17 });
    expect(feed.moves[0].ticket).toBe('secret');
    expect(feed.finished).toBe(true);
  }
);

it('is byte identical across different hidden journeys, identities and ticket balances', async () => {
  const game = table();
  game.moves = [{ role: 'culprit', position: 144, type: 'underground', secret: true }];
  vi.mocked(readBroadcastGame).mockResolvedValue(game);
  const first = await app.inject(url);
  expect(first.json()).toEqual({
    theme: 'toronto',
    length: 'full',
    finished: false,
    winner: null,
    detectives: game.players.filter((p) => p.role !== 'culprit').map((p) => ({ role: p.role, node: p.position })),
    moves: [{ role: 'culprit', round: 1, ticket: 'secret', node: null, double: false }],
  });
  for (const player of game.players) {
    player.username = 'private';
    player.previousPosition = 56;
    player.busTickets = 3;
    if (player.role === 'culprit') player.position = 167;
  }
  game.moves[0] = { role: 'culprit', position: 167, type: 'taxi', secret: true };
  expect((await app.inject(url)).body).toBe(first.body);
  delete game.moves[0].role;
  expect((await app.inject(url)).statusCode).toBe(503);
});

it('says that he escaped in an old game, which ended on his last move', async () => {
  const game = table();
  const hisLast: Move = { role: 'culprit', position: 144, type: 'taxi' };
  game.moves = Array.from({ length: RULES.full.rounds }, () => hisLast);
  game.status = 'finished';
  vi.mocked(readBroadcastGame).mockResolvedValue(game);
  expect((await app.inject(url)).json<Broadcast>()).toMatchObject({ finished: true, winner: 'culprit' });
});
