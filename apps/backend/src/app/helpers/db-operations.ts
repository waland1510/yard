import type { GameState, RoleType } from '@yard/shared-utils';
import { and, asc, eq, gt, isNull, ne, or, sql } from 'drizzle-orm';
import { gamesTable, movesTable, playersTable, tableStateTable } from '../helpers/pg-tables';
import { openDatabase } from './open-database';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL environment variable is not set');
}

const db = openDatabase(databaseUrl);

export type StoredGame = GameState & { id: number };

/** Reads in one piece: a move changes two tables, and half of it could look like the end of the game. */
export async function hasActiveGame(channel: string): Promise<StoredGame | null> {
  const read = async (reader: Pick<typeof db, 'select'>): Promise<StoredGame | null> => {
    const [game] = (await reader
      .select()
      .from(gamesTable)
      .where(eq(gamesTable.channel, channel))
      .execute()) as StoredGame[];

    if (!game) return null;

    const gameId = game.id;

    const players = (await reader
      .select()
      .from(playersTable)
      .where(eq(playersTable.gameId, gameId))
      .orderBy(asc(playersTable.id))
      .execute()) as GameState['players'];

    // The deduction engine replays this log positionally, so chronological order is a
    // correctness requirement, not a nicety. Postgres gives no order without ORDER BY.
    const moves = (await reader
      .select()
      .from(movesTable)
      .where(eq(movesTable.gameId, gameId))
      .orderBy(asc(movesTable.id))
      .execute()) as GameState['moves'];

    return { ...game, players, moves };
  };

  return db.transaction(read, { isolationLevel: 'repeatable read', accessMode: 'read only' });
}

export async function addMove(
  gameId: number,
  role: string,
  type: string,
  position: number,
  secret = false,
  double = false
) {
  // A secret ticket pays instead of the ordinary one, not as well.
  const paidOpenly = !secret;
  try {
    await db.transaction(async (trx) => {
      await trx
        .insert(movesTable)
        .values({
          gameId,
          role,
          type,
          secret,
          double,
          position,
        })
        .execute();

      await trx
        .update(playersTable)
        .set({
          taxiTickets: sql`${playersTable.taxiTickets} - ${paidOpenly && type === 'taxi' ? 1 : 0}`,
          busTickets: sql`${playersTable.busTickets} - ${paidOpenly && type === 'bus' ? 1 : 0}`,
          undergroundTickets: sql`${playersTable.undergroundTickets} - ${paidOpenly && type === 'underground' ? 1 : 0}`,
          secretTickets: sql`${playersTable.secretTickets} - ${secret ? 1 : 0}`,
          doubleTickets: sql`${playersTable.doubleTickets} - ${double ? 1 : 0}`,
          position,
          previousPosition: sql`${playersTable.position}`,
        })
        .where(sql`${playersTable.gameId} = ${gameId} AND ${playersTable.role} = ${role}`)
        .execute();
    });
  } catch (error) {
    console.error('Failed to add move:', error);
    throw new Error('Failed to add move');
  }
}

export async function updateGame(gameId: number, updates: Partial<GameState>) {
  if (Object.keys(updates).length === 0) {
    throw new Error('No fields to update');
  }

  try {
    await db.update(gamesTable).set(updates).where(eq(gamesTable.id, gameId));

    const [updatedGame] = await db.select().from(gamesTable).where(eq(gamesTable.id, gameId)).execute();

    return updatedGame;
  } catch (error) {
    console.error('Failed to update game:', error);
    throw new Error('Failed to update game');
  }
}

/**
 * Given what the seat was `called`, does nothing once somebody has put another name on it.
 * @returns whether that changed anything
 */
export async function setSeat(
  gameId: number,
  role: RoleType,
  { isAI, username }: { isAI?: boolean; username?: string },
  called?: string
): Promise<boolean> {
  const stillCalledSo = called === undefined ? undefined : eq(playersTable.username, called);
  const isNews = or(
    isAI === undefined ? undefined : or(isNull(playersTable.isAI), ne(playersTable.isAI, isAI)),
    username === undefined ? undefined : or(isNull(playersTable.username), ne(playersTable.username, username))
  );
  const changed = await db
    .update(playersTable)
    .set({ isAI, username })
    .where(and(eq(playersTable.gameId, gameId), eq(playersTable.role, role), stillCalledSo, isNews))
    .returning({ id: playersTable.id });
  return changed.length > 0;
}

export async function pingDatabase(): Promise<void> {
  await db.execute(sql`select 1`);
}

// Use an independent capability, never the player invite code. The table_state
// primary key gives every viewer an indexed lookup and startup prunes old rows.
const LINK_LIFETIME = 24 * 60 * 60_000;

export async function issueBroadcast(game: StoredGame): Promise<string> {
  const token = crypto.randomUUID();
  await db.insert(tableStateTable).values({
    kind: 'broadcast',
    channel: token,
    payload: { channel: game.channel, id: game.id },
    updatedAt: new Date(),
  });
  return token;
}

export async function readBroadcastGame(token: string): Promise<StoredGame | null> {
  const [row] = await db
    .select({ payload: tableStateTable.payload })
    .from(tableStateTable)
    .where(
      and(
        eq(tableStateTable.channel, token),
        eq(tableStateTable.kind, 'broadcast'),
        gt(tableStateTable.updatedAt, new Date(Date.now() - LINK_LIFETIME))
      )
    );
  const link = row?.payload as { channel?: string; id?: number } | undefined;
  if (!link?.channel || !link.id) return null;
  const game = await hasActiveGame(link.channel);
  return game?.id === link.id ? game : null;
}
