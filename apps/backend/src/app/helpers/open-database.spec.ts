import { EventEmitter } from 'node:events';
import { type AddressInfo, createServer, type Socket } from 'node:net';
import { sql } from 'drizzle-orm';
import type { PoolClient } from 'pg';
import { openDatabase } from './open-database';

it('openDatabase_whenAConnectionDrops_staysUpAndSaysSoOnce', () => {
  const reported = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const { $client: pool } = openDatabase('postgres://nowhere');
  const connection = new EventEmitter();
  pool.emit('connect', connection);
  // What `pg` does when the connection was idle. A busy one only tells itself.
  for (const listener of [connection, pool]) listener.emit('error', new Error('read ECONNRESET'));
  expect(reported.mock.calls).toEqual([['Database connection lost:', 'read ECONNRESET']]);
  reported.mockRestore();
});

describe('transaction', () => {
  const open = (refused?: string) => {
    const db = openDatabase('postgres://nowhere');
    const asked: string[] = [];
    const release = vi.fn();
    const query = async ({ text }: { text: string }) => {
      asked.push(text.trim());
      if (refused && text.startsWith(refused)) throw new Error('Connection terminated');
      return { rows: [] };
    };
    vi.spyOn(db.$client, 'connect').mockImplementation(async () => ({ query, release }) as unknown as PoolClient);
    return { db, asked, release };
  };

  it('transaction_onceItIsDone_handsTheConnectionBack', async () => {
    const { db, asked, release } = open();
    await expect(db.transaction(async () => 'done', { accessMode: 'read only' })).resolves.toBe('done');
    expect(asked).toEqual(['begin read only', 'commit']);
    expect(release.mock.calls).toEqual([[]]);
  });

  it.each(['begin', 'commit'])('transaction_whenTheConnectionDropsAt_%s_makesRoomForANewOne', async (step) => {
    const { db, release } = open(step);
    await expect(db.transaction(async () => 'done')).rejects.toThrow();
    expect(release.mock.calls).toEqual([[true]]);
  });
});

describe('a database that says nothing', () => {
  // The first messages of a server that lets everybody in, as Postgres would send them.
  const WELCOME = Buffer.from([0x52, 0, 0, 0, 8, 0, 0, 0, 0, 0x5a, 0, 0, 0, 5, 0x49]);
  const lines = new Set<Socket>();
  const listen = async (welcome: boolean) => {
    const server = createServer((line) => {
      lines.add(line);
      line.on('error', () => undefined);
      if (welcome) line.once('data', () => line.write(WELCOME));
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const db = openDatabase(`postgres://nobody@127.0.0.1:${(server.address() as AddressInfo).port}/none`, 50);
    const close = async () => {
      for (const line of lines) line.destroy();
      await new Promise((resolve) => server.close(resolve));
    };
    return { db, close };
  };

  it.each([
    ['whenItIsCalled', false],
    ['onceItHasAnswered', true],
  ])('openDatabase_%s_countsSilenceAsARefusal', async (_, welcome) => {
    const reported = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { db, close } = await listen(welcome);
    await expect(db.execute(sql`select 1`)).rejects.toThrow();
    await expect(db.transaction(async () => 'done')).rejects.toThrow();
    expect(db.$client.totalCount).toBe(0);
    await close();
    reported.mockRestore();
  });
});
