import type { Player } from '@yard/shared-utils';
import fastify from 'fastify';
import games from './games';

vi.mock('../helpers/db-operations', () => ({ hasActiveGame: vi.fn(), updateGame: vi.fn() }));
vi.mock('../helpers/db-transactions', () => ({
  createGame: async (channel: string, players: Player[]) => ({ channel, players }),
  addMove: vi.fn(),
  saveIpInfo: vi.fn(),
  updatePlayer: vi.fn(),
}));

const STARTS = [13, 26, 29, 34, 50, 53];

const app = fastify();
beforeAll(async () => {
  await app.register(games);
  await app.ready();
}, 30_000);
afterAll(() => app.close());

async function create(payload: object) {
  const response = await app.inject({ method: 'POST', url: '/games', payload });
  const stops = (response.json().createdGame?.players as Player[] | undefined)?.map(
    ({ role, position }) => [role, position] as const
  );
  return { status: response.statusCode, stops: new Map(stops) };
}

describe('POST /games', () => {
  it('createGame_withStarts_dealsThemInSeatOrder', async () => {
    const { status, stops } = await create({ theme: 'classic', starts: STARTS });
    expect(status).toBe(201);
    const seats = ['culprit', 'detective1', 'detective2', 'detective3', 'detective4', 'detective5'] as const;
    expect(seats.map((seat) => stops.get(seat))).toEqual(STARTS);
  });

  it('createGame_withoutStarts_dealsSixDifferentStops', async () => {
    const { status, stops } = await create({ theme: 'classic' });
    expect(status).toBe(201);
    expect(new Set(stops.values()).size).toBe(6);
  });

  it.each([
    ['a stop twice', [13, 13, 29, 34, 50, 53]],
    ['a stop nobody starts from', [13, 26, 29, 34, 50, 54]],
    ['too few', [13, 26]],
  ])('createGame_with %s_isRefused', async (_, starts) => {
    expect((await create({ starts })).status).toBe(400);
  });
});
