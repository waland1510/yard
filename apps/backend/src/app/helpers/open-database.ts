import type { EventEmitter } from 'node:events';
import { drizzle } from 'drizzle-orm/node-postgres';

const OPTIONS = { casing: 'snake_case' } as const;

/** After this long without an answer a call counts as refused. By default `pg` waits for ever. */
const PATIENCE_MS = 10_000;

export function openDatabase(url: string, patienceMs = PATIENCE_MS) {
  const connection = { connectionString: url, connectionTimeoutMillis: patienceMs, query_timeout: patienceMs };
  const db = drizzle({ ...OPTIONS, connection });

  // A connection that drops is an error event in `pg`, also on the pool if it was idle. Node exits when nobody listens.
  const report = (error: Error) => console.error('Database connection lost:', error.message);
  db.$client.on('connect', (client: EventEmitter) => client.on('error', report));
  db.$client.on('error', () => undefined);

  // Drizzle's own keeps a connection that drops as the transaction begins. After ten of those the pool waits for ever.
  const transaction: typeof db.transaction = async (work, config) => {
    const client = await db.$client.connect();
    try {
      const result = await drizzle(client, OPTIONS).transaction(work, config);
      client.release();
      return result;
    } catch (error) {
      client.release(true);
      throw error;
    }
  };
  return Object.assign(db, { transaction });
}
