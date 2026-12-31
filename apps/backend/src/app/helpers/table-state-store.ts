import { and, eq, lt, sql } from 'drizzle-orm';
import type { CallingCardDeck, CallingCardRegistry } from './calling-card-registry';
import type { CompanionResumeRecord, CompanionResumeRegistry } from './companion-resume-registry';
import { openDatabase } from './open-database';
import { tableStateTable } from './pg-tables';
import type { SquadPinBoard, SquadPinRegistry } from './squad-pin-registry';

const STATE_LIFETIME_MS = 24 * 60 * 60_000;

export type TableStateKind = 'calling_cards' | 'squad_pins' | 'companion_resumes';

export interface TableStateRegistries {
  callingCards: CallingCardRegistry;
  squadPins: SquadPinRegistry;
  companionResumes: CompanionResumeRegistry;
}

export interface TableStateStore {
  hydrate(registries: TableStateRegistries, now?: number): Promise<void>;
  save(channel: string, kind: TableStateKind, payload: unknown): Promise<void>;
}

const noopStore: TableStateStore = {
  hydrate: async () => undefined,
  save: async () => undefined,
};

function isCallingCardDeck(value: unknown): value is CallingCardDeck {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.left === 'number' && typeof candidate.touchedAt === 'number' && Array.isArray(candidate.hidden)
  );
}

function isSquadPinBoard(value: unknown): value is SquadPinBoard {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return typeof candidate.touchedAt === 'number' && Array.isArray(candidate.pins);
}

function isResumeList(value: unknown): value is CompanionResumeRecord[] {
  return Array.isArray(value);
}

function shouldDelete(payload: unknown): boolean {
  return payload === null || payload === undefined || (Array.isArray(payload) && payload.length === 0);
}

export function createTableStateStore(databaseUrl: string | undefined): TableStateStore {
  if (!databaseUrl) return noopStore;

  const db = openDatabase(databaseUrl);
  let schemaReady = false;
  const writeQueues = new Map<string, Promise<void>>();

  const ensureSchema = async () => {
    if (schemaReady) return;
    // Keeps startup resilient even before a manual schema push has run on an existing database.
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "table_state" (
        "channel" varchar(255) NOT NULL,
        "kind" varchar(32) NOT NULL,
        "payload" jsonb NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL,
        PRIMARY KEY ("channel", "kind")
      )
    `);
    schemaReady = true;
  };

  const hydrate = async (registries: TableStateRegistries, now = Date.now()) => {
    try {
      await ensureSchema();
      const cutoff = new Date(now - STATE_LIFETIME_MS);
      await db.delete(tableStateTable).where(lt(tableStateTable.updatedAt, cutoff));
      const rows = await db.select().from(tableStateTable);
      for (const row of rows) {
        if (row.kind === 'calling_cards' && isCallingCardDeck(row.payload)) {
          registries.callingCards.restore(row.channel, row.payload);
        } else if (row.kind === 'squad_pins' && isSquadPinBoard(row.payload)) {
          registries.squadPins.restore(row.channel, row.payload);
        } else if (row.kind === 'companion_resumes' && isResumeList(row.payload)) {
          registries.companionResumes.restore(row.payload, now);
        }
      }
    } catch (error) {
      console.error('Failed to restore table state:', error);
    }
  };

  const save = (channel: string, kind: TableStateKind, payload: unknown): Promise<void> => {
    const key = `${channel}:${kind}`;
    const previous = writeQueues.get(key) ?? Promise.resolve();
    const next = previous
      .then(async () => {
        await ensureSchema();
        if (shouldDelete(payload)) {
          await db
            .delete(tableStateTable)
            .where(and(eq(tableStateTable.channel, channel), eq(tableStateTable.kind, kind)));
          return;
        }
        await db
          .insert(tableStateTable)
          .values({ channel, kind, payload, updatedAt: new Date() })
          .onConflictDoUpdate({
            target: [tableStateTable.channel, tableStateTable.kind],
            set: { payload, updatedAt: new Date() },
          });
      })
      .catch((error) => {
        console.error(`Failed to persist ${kind} for ${channel}:`, error);
      })
      .finally(() => {
        if (writeQueues.get(key) === next) writeQueues.delete(key);
      });
    writeQueues.set(key, next);
    return next;
  };

  return { hydrate, save };
}

export const tableStateStore = createTableStateStore(process.env.DATABASE_URL);
