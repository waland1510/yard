import type { NodePgClient } from 'drizzle-orm/node-postgres';

const { transaction, query } = vi.hoisted(() => {
  process.env.DATABASE_URL = 'postgres://nowhere';
  return { transaction: vi.fn(), query: vi.fn() };
});
vi.mock('./open-database', async () => {
  const { drizzle } = await import('drizzle-orm/node-postgres');
  const db = drizzle({ query } as unknown as NodePgClient, { casing: 'snake_case' });
  return { openDatabase: () => Object.assign(db, { transaction }) };
});

import { hasActiveGame, setSeat } from './db-operations';

it('hasActiveGame_whileAMoveIsBeingStored_seesAllOfItOrNothing', async () => {
  const inside = vi.fn().mockResolvedValue({ rows: [[7]] });
  const { drizzle } = await import('drizzle-orm/node-postgres');
  transaction.mockImplementation((read) => read(drizzle({ query: inside } as unknown as NodePgClient)));
  await expect(hasActiveGame('abc12')).resolves.toMatchObject({ id: 7 });
  const tables = inside.mock.calls.map(([{ text }]) => text.match(/ from "(\w+)"/)?.[1]);
  expect(tables).toEqual(['games', 'players', 'moves']);
  expect(query).not.toHaveBeenCalled();
  expect(transaction).toHaveBeenCalledWith(expect.any(Function), {
    isolationLevel: 'repeatable read',
    accessMode: 'read only',
  });
});

it('hasActiveGame_whenTheDatabaseRefuses_doesNotSayThereIsNone', async () => {
  transaction.mockRejectedValue(new Error('refused'));
  await expect(hasActiveGame('abc12')).rejects.toThrow('refused');
});

describe('setSeat', () => {
  const question = () => query.mock.lastCall?.[0].text;

  it.each([
    [[[3]], true],
    [[], false],
  ])('setSeat_whenTheDatabaseAnswers_%j_saysItWasNews_%s', async (rows, wasNews) => {
    query.mockResolvedValue({ rows });
    await expect(setSeat(7, 'detective1', { isAI: false, username: 'Ada' })).resolves.toBe(wasNews);
  });

  it('setSeat_onASeatThatIsLikeThatAlready_changesNothing', async () => {
    query.mockResolvedValue({ rows: [] });
    await setSeat(7, 'detective1', { isAI: false, username: 'Ada' });
    expect(question()).toContain('"players"."is_ai" is null or "players"."is_ai" <> $5');
    expect(question()).toContain('"players"."username" is null or "players"."username" <> $6');
  });

  it('setSeat_givenWhatItWasCalled_leavesAnyOtherNameAlone', async () => {
    query.mockResolvedValue({ rows: [] });
    await setSeat(7, 'detective1', { username: 'AI_detective1' }, 'Ada');
    expect(question()).toContain('"players"."username" = $4');
    expect(query.mock.lastCall?.[1]).toEqual(['AI_detective1', 7, 'detective1', 'Ada', 'AI_detective1']);
  });
});
