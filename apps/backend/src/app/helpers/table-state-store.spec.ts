import type { NodePgClient } from 'drizzle-orm/node-postgres';

const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock('./open-database', async () => {
  const { drizzle } = await import('drizzle-orm/node-postgres');
  const db = drizzle({ query } as unknown as NodePgClient, { casing: 'snake_case' });
  return { openDatabase: () => db };
});

import { CallingCardRegistry } from './calling-card-registry';
import { CompanionResumeRegistry } from './companion-resume-registry';
import { SquadPinRegistry } from './squad-pin-registry';
import { createTableStateStore } from './table-state-store';

function makeRegistries() {
  return {
    callingCards: new CallingCardRegistry(),
    squadPins: new SquadPinRegistry(),
    companionResumes: new CompanionResumeRegistry(),
  };
}

describe('tableStateStore', () => {
  beforeEach(() => {
    query.mockReset();
    query.mockResolvedValue({ rows: [] });
  });

  it('createTableStateStore_withoutDatabaseUrl_isANoop', async () => {
    const store = createTableStateStore(undefined);
    const registries = makeRegistries();
    await store.hydrate(registries);
    await store.save('game-1', 'squad_pins', { pins: [], touchedAt: 1 });
    expect(query).not.toHaveBeenCalled();
  });

  it('hydrate_createsTablePrunesStaleRowsAndRestoresRegistries', async () => {
    const now = 1_000_000;
    const expiresAt = now + 10_000;
    query.mockImplementation(async (config: { text: string }) => {
      if (config.text.startsWith('select')) {
        return {
          rows: [
            [
              'game-1',
              'calling_cards',
              { left: 2, touchedAt: now, hidden: [{ text: 'Catch me', node: 13, round: 1 }] },
              new Date(now),
            ],
            ['game-1', 'squad_pins', { touchedAt: now, pins: [{ role: 'detective1', node: 26 }] }, new Date(now)],
            [
              'game-1',
              'companion_resumes',
              [
                {
                  token: 'tok-1',
                  channel: 'game-1',
                  role: 'detective1',
                  hostClientId: 'desk',
                  phoneClientId: 'phone',
                  expiresAt,
                },
              ],
              new Date(now),
            ],
          ],
        };
      }
      return { rows: [] };
    });

    const registries = makeRegistries();
    const store = createTableStateStore('postgres://test');
    await store.hydrate(registries, now);

    const statements = query.mock.calls.map(([c]) => String(c.text));
    expect(statements[0]).toContain('CREATE TABLE IF NOT EXISTS "table_state"');
    expect(statements[1]).toContain('delete from "table_state"');
    expect(statements[2]).toContain('select');

    expect(registries.callingCards.left('game-1')).toBe(2);
    expect(registries.callingCards.pickUp('game-1', 13, 'detective1')).toEqual([
      { text: 'Catch me', node: 13, round: 1, finder: 'detective1' },
    ]);
    expect(registries.squadPins.pins('game-1')).toEqual([{ role: 'detective1', node: 26 }]);
    expect(registries.companionResumes.find('tok-1', 'game-1', 'phone', now)).toMatchObject({
      role: 'detective1',
      hostClientId: 'desk',
    });
  });

  it('save_serializesWritesAndDeletesOnNullOrEmptyList', async () => {
    const store = createTableStateStore('postgres://test');
    await store.save('game-1', 'squad_pins', { touchedAt: 1, pins: [{ role: 'detective1', node: 13 }] });
    await store.save('game-1', 'squad_pins', null);
    await store.save('game-1', 'companion_resumes', []);

    const statements = query.mock.calls.map(([c]) => String(c.text));
    expect(statements[0]).toContain('CREATE TABLE IF NOT EXISTS "table_state"');
    expect(statements[1]).toContain('insert into "table_state"');
    expect(statements[2]).toContain('delete from "table_state"');
    expect(statements[3]).toContain('delete from "table_state"');
  });

  it('hydrateAndSave_whenDatabaseErrors_logAndDoNotThrow', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    query.mockRejectedValue(new Error('db down'));
    try {
      const store = createTableStateStore('postgres://test');
      await expect(store.hydrate(makeRegistries())).resolves.toBeUndefined();
      await expect(store.save('game-1', 'squad_pins', { touchedAt: 1, pins: [] })).resolves.toBeUndefined();
      expect(errorSpy).toHaveBeenCalledTimes(2);
    } finally {
      errorSpy.mockRestore();
    }
  });
});
