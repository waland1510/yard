import { readdirSync } from 'node:fs';
import fastify, { type FastifyPluginAsync } from 'fastify';

vi.mock('../helpers/db-operations', () => ({}));
vi.mock('../helpers/db-transactions', () => ({}));

// The server serves every file in this folder, so a route left behind here is open to anybody.
it('routes_inThisFolder_areTheseAndNoOthers', async () => {
  const app = fastify();
  const offered = new Set<string>();
  app.addHook('onRoute', ({ method, url }) => {
    if (method !== 'HEAD') offered.add(`${method} ${url}`);
  });
  for (const file of readdirSync(__dirname).filter((name) => !name.endsWith('.spec.ts'))) {
    const { default: routes } = (await import(`./${file}`)) as { default: FastifyPluginAsync };
    await app.register(routes, { prefix: '/api' });
  }
  await app.ready();
  expect([...offered].sort()).toEqual([
    'GET /api',
    'GET /api/broadcasts/:token',
    'GET /api/games/:channel',
    'GET /api/geo',
    'GET /api/health',
    'PATCH /api/players/:id',
    'POST /api/games',
    'POST /api/games/:channel/broadcast',
    'POST /api/geo',
  ]);
  await app.close();
}, 30_000);
