import type { IpInfo, Player } from '@yard/shared-utils';
import { asc, eq } from 'drizzle-orm';
import { gamesTable, ipInfoTable, playersTable } from '../helpers/pg-tables';
import { ENV } from './env';
import { openDatabase } from './open-database';

const db = openDatabase(ENV.DATABASE_URL);

export async function createGame(channel: string, players: Player[], currentTurn: string, theme = 'classic') {
  try {
    return await db.transaction(async (trx) => {
      const [game] = await trx
        .insert(gamesTable)
        .values({
          channel,
          currentTurn,
          players: [],
          moves: [],
          status: 'active',
          theme,
        })
        .returning()
        .execute();

      const gameId = game.id;

      await trx
        .insert(playersTable)
        .values(
          players.map((player) => ({
            ...player,
            id: undefined,
            gameId,
          }))
        )
        .execute();

      const insertedPlayers = await trx
        .select()
        .from(playersTable)
        .where(eq(playersTable.gameId, gameId))
        .orderBy(asc(playersTable.id))
        .execute();

      return { ...game, players: insertedPlayers };
    });
  } catch (error) {
    console.error('Failed to create game:', error);
    throw new Error('Failed to create game');
  }
}

export async function updatePlayer(id: number, updates: Partial<typeof playersTable.$inferInsert>) {
  try {
    await db.update(playersTable).set(updates).where(eq(playersTable.id, id)).execute();
  } catch (error) {
    console.error('Failed to update player:', error);
    throw new Error('Failed to update player');
  }
}

export async function saveIpInfo(ipInfo: Omit<IpInfo, 'id' | 'createdAt'> & Partial<Pick<IpInfo, 'id' | 'createdAt'>>) {
  const { postal } = ipInfo;
  try {
    const records = await db.select().from(ipInfoTable).where(eq(ipInfoTable.postal, postal));
    if (records.length > 0) {
      return null;
    }

    const { id, createdAt, loc, ...ipInfoValues } = ipInfo;

    // `loc` is a Postgres point column: accept either "lat,lng" or an already-parsed tuple.
    const coords = (Array.isArray(loc) ? loc : String(loc).split(',').map(Number)) as [number, number];

    const [savedIpInfo] = await db.transaction(async (trx) => {
      return await trx
        .insert(ipInfoTable)
        .values({ ...ipInfoValues, loc: coords })
        .returning();
    });

    return savedIpInfo;
  } catch (error) {
    console.error('Failed to save IP info:', error);
    throw new Error('Failed to save IP info');
  }
}
