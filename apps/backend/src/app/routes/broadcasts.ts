import { type Broadcast, type GameState, nextStep, Role, rulesFor } from '@yard/shared-utils';
import type { FastifyInstance } from 'fastify';
import { hasActiveGame, issueBroadcast, readBroadcastGame } from '../helpers/db-operations';

// Allow-list public facts here, before serialization. Even a finished game
// never supplies a private trail, an identity, or a code that can take a seat.
function publicFeed(game: GameState): Broadcast {
  const rules = rulesFor(game.channel);
  const reveals = new Set(rules.reveals);
  const finished = game.status === 'finished';
  // Games used to end on his last move, before the detectives had answered it.
  const result = finished ? (nextStep(game, rules).winner ?? 'culprit') : undefined;
  let round = 0;
  return {
    theme: game.theme ?? 'classic',
    length: rules.length,
    finished,
    winner: result ? (result === 'culprit' ? 'culprit' : 'detectives') : null,
    detectives: game.players.flatMap(({ role, position }) => {
      if (!Object.hasOwn(Role, role)) throw new Error('Unknown seat');
      return role === 'culprit' ? [] : [{ role, node: position }];
    }),
    moves: game.moves.map(({ role, position, type, secret, double }) => {
      if (!role || !Object.hasOwn(Role, role)) throw new Error('Unknown mover');
      if (role === 'culprit') round++;
      return {
        role,
        round,
        double: !!double,
        ticket: secret || type === 'river' ? 'secret' : type,
        node: role !== 'culprit' || reveals.has(round) ? position : null,
      };
    }),
  };
}

export default async function broadcasts(app: FastifyInstance) {
  app.post<{ Params: { channel: string } }>(
    '/games/:channel/broadcast',
    {
      schema: { params: { type: 'object', properties: { channel: { type: 'string', minLength: 1, maxLength: 50 } } } },
    },
    async (request, reply) => {
      reply.header('Cache-Control', 'no-store');
      try {
        const game = await hasActiveGame(request.params.channel);
        if (!game) return reply.code(404).send();
        return reply.code(201).send({ token: await issueBroadcast(game) });
      } catch {
        return reply.code(503).send();
      }
    }
  );

  app.get<{ Params: { token: string } }>(
    '/broadcasts/:token',
    { schema: { params: { type: 'object', properties: { token: { type: 'string', format: 'uuid' } } } } },
    async (request, reply) => {
      reply.header('Cache-Control', 'no-store');
      try {
        const game = await readBroadcastGame(request.params.token);
        if (!game) return reply.code(404).send();
        return reply.send(publicFeed(game));
      } catch {
        return reply.code(503).send();
      }
    }
  );
}
