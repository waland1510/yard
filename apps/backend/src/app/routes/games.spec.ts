import { difficultyOf, type Player, QUICK_GAME, rulesFor, themes } from '@yard/shared-utils';
import fastify from 'fastify';
import { hasActiveGame, type StoredGame } from '../helpers/db-operations';
import { updatePlayer } from '../helpers/db-transactions';
import games from './games';

vi.mock('../helpers/db-operations', () => ({ hasActiveGame: vi.fn() }));
vi.mock('../helpers/db-transactions', () => ({
  createGame: async (channel: string, players: Player[]) => ({ channel, players }),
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
    [{ length: 'quick', withAI: true, rookie: true }, true],
    [{ length: 'quick', withAI: true }, false],
    [{ length: 'quick', rookie: true }, false],
    [{ length: 'full', withAI: true, rookie: true }, false],
  ])('createGame_onlyTheFirstQuickAIGame_getsAnEasierOpponent %j', async (payload, easier) => {
    const response = await app.inject({ method: 'POST', url: '/games', payload });
    const { channel } = response.json().createdGame;
    expect(channel.startsWith('quick-rookie-')).toBe(easier);
    expect(rulesFor(channel).length).toBe(payload.length);
  });

  it.each([
    [{ length: 'quick', difficulty: 'hard' }, 'hard'],
    [{ length: 'full', difficulty: 'easy' }, 'easy'],
    [{ length: 'full' }, 'normal'],
  ])('createGame_withADifficulty_marksTheCode %j', async (payload, difficulty) => {
    const response = await app.inject({ method: 'POST', url: '/games', payload });
    const { channel } = response.json().createdGame;
    expect(difficultyOf(channel)).toBe(difficulty);
    expect(rulesFor(channel).length).toBe(payload.length);
  });

  it('createGame_withADifficultyNobodyOffers_isRefused', async () => {
    expect((await create({ difficulty: 'impossible' })).status).toBe(400);
  });

  it('createGame_quick_marksTheCodeAndDealsFewerTickets', async () => {
    const response = await app.inject({ method: 'POST', url: '/games', payload: { length: 'quick' } });
    const { channel, players } = response.json().createdGame as { channel: string; players: Player[] };
    expect(rulesFor(channel)).toBe(QUICK_GAME);
    expect(players[0]).toMatchObject(QUICK_GAME.tickets.detective);
    expect(players[5]).toMatchObject({ role: 'culprit', ...QUICK_GAME.tickets.culprit });
  });

  it('createGame_fromAPageThatNamesNoLength_dealsAFullGame', async () => {
    const response = await app.inject({ method: 'POST', url: '/games', payload: { theme: 'classic' } });
    const { channel, players } = response.json().createdGame as { channel: string; players: Player[] };
    expect(rulesFor(channel).length).toBe('full');
    expect(players[5]).toMatchObject({ taxiTickets: 24, secretTickets: 5, doubleTickets: 2 });
  });

  it('createGame_withALengthNobodyOffers_isRefused', async () => {
    expect((await create({ length: 'endless' })).status).toBe(400);
  });

  it.each(Object.keys(themes))('createGame_in "%s"_isAGame', async (theme) => {
    expect((await create({ theme })).status).toBe(201);
  });

  it.each(['atlantis', 'constructor', ''])('createGame_inAWorldCalled "%s"_isRefused', async (theme) => {
    expect((await create({ theme })).status).toBe(400);
  });

  it.each([
    ['a stop twice', [13, 13, 29, 34, 50, 53]],
    ['a stop nobody starts from', [13, 26, 29, 34, 50, 54]],
    ['too few', [13, 26]],
  ])('createGame_with %s_isRefused', async (_, starts) => {
    expect((await create({ starts })).status).toBe(400);
  });
});

describe('GET /games/:channel', () => {
  it.each([
    ['quick-ab12c', '', 409],
    ['quick-ab12c', '?rounds=24', 409],
    ['quick-ab12c', '?rounds=12', 200],
    ['ab12c', '', 200],
    ['ab12c', '?rounds=24', 200],
  ])('getGame_%s%s_answers %i', async (channel, query, status) => {
    vi.mocked(hasActiveGame).mockResolvedValue({ channel } as StoredGame);
    expect((await app.inject(`/games/${channel}${query}`)).statusCode).toBe(status);
  });
});

describe('PATCH /players/:id', () => {
  it.each([
    [
      { username: ' Ada\u0000  Lovelace ', isAI: false },
      { username: 'Ada Lovelace', isAI: false },
    ],
    [
      { username: 'AI_ Tea Leaf ', isAI: true },
      { username: 'AI_Tea Leaf', isAI: true },
    ],
    [
      { username: 'AI_detective2', isAI: true },
      { username: 'AI_detective2', isAI: true },
    ],
    [{ isAI: true }, { isAI: true }],
  ])('updatePlayer_with %o_savesATidyName', async (payload, saved) => {
    const { statusCode } = await app.inject({ method: 'PATCH', url: '/players/7', payload });
    expect(statusCode).toBe(200);
    expect(updatePlayer).toHaveBeenLastCalledWith(7, saved);
  });

  it('updatePlayer_withNothingToChange_isRefused', async () => {
    expect((await app.inject({ method: 'PATCH', url: '/players/7', payload: {} })).statusCode).toBe(400);
  });

  it('updatePlayer_withAStopOrTickets_changesNeither', async () => {
    const patch = async (payload: object) =>
      (await app.inject({ method: 'PATCH', url: '/players/7', payload })).statusCode;
    const cheat = { position: 13, taxiTickets: 99, secretTickets: 99, doubleTickets: 99 };
    expect(await patch(cheat)).toBe(400);
    expect(await patch({ ...cheat, isAI: true })).toBe(200);
    expect(updatePlayer).toHaveBeenLastCalledWith(7, { isAI: true });
  });
});
