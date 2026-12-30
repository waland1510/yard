import {
  cleanUsername,
  DIFFICULTIES,
  type Difficulty,
  type GameLength,
  knowsTheRules,
  type Player,
  RULES,
  themes,
} from '@yard/shared-utils';
import type { FastifyInstance } from 'fastify';
import { createGameState, readStarts } from '../helpers/create-game';
import { hasActiveGame } from '../helpers/db-operations';
import { createGame, updatePlayer } from '../helpers/db-transactions';

const NODE_ID = { type: 'integer', minimum: 1, maximum: 200 };
const NUMERIC_ID_PARAMS = {
  type: 'object',
  properties: { id: { type: 'string', pattern: '^[0-9]+$' } },
  required: ['id'],
};

export default async function (fastify: FastifyInstance) {
  fastify.get<{ Params: { channel: string }; Querystring: { rounds?: number } }>(
    '/games/:channel',
    {
      schema: {
        params: {
          type: 'object',
          properties: { channel: { type: 'string', minLength: 1, maxLength: 50 } },
          required: ['channel'],
        },
        querystring: { type: 'object', properties: { rounds: { type: 'integer' } } },
      },
    },
    async (request, reply) => {
      try {
        const game = await hasActiveGame(request.params.channel);
        if (!game) return reply.code(404).send({ success: false, error: 'Game not found' });
        if (!knowsTheRules(game.channel, request.query.rounds)) {
          return reply.code(409).send({ success: false, error: 'This page is older than the game. Reload it.' });
        }

        reply.send(game);
      } catch (error) {
        console.error(error);
        reply.code(500).send({ success: false, error: 'Failed to fetch game data' });
      }
    }
  );

  // Create New Game
  fastify.post<{
    Body:
      | {
          theme?: string;
          withAI?: boolean;
          starts?: number[];
          length?: GameLength;
          difficulty?: Difficulty;
          rookie?: boolean;
        }
      | undefined;
  }>(
    '/games',
    {
      schema: {
        body: {
          type: ['object', 'null'],
          properties: {
            theme: { type: 'string', enum: Object.keys(themes) },
            withAI: { type: 'boolean' },
            rookie: { type: 'boolean' },
            difficulty: { type: 'string', enum: DIFFICULTIES },
            starts: { type: 'array', items: NODE_ID, minItems: 6, maxItems: 6 },
            length: { type: 'string', enum: Object.keys(RULES) },
          },
        },
      },
    },
    async (request, reply) => {
      const { theme, starts, length = 'full', difficulty, rookie, withAI } = request.body ?? {};
      const startingPositions = starts && readStarts(starts);
      if (startingPositions === null) {
        return reply.code(400).send({ success: false, error: 'Not a possible start' });
      }
      const { channel, players, currentTurn } = createGameState(
        theme,
        startingPositions,
        RULES[length],
        rookie && withAI && length === 'quick' ? 'rookie' : difficulty
      );
      try {
        const createdGame = await createGame(channel, players, currentTurn, theme);
        reply.code(201).send({
          success: true,
          createdGame,
        });
      } catch (error) {
        console.error(error);
        reply.code(500).send({ success: false, error: 'Failed to save game' });
      }
    }
  );

  // Update a player
  fastify.patch<{ Params: { id: string }; Body: Partial<Pick<Player, 'username' | 'isAI'>> }>(
    '/players/:id',
    {
      schema: {
        params: NUMERIC_ID_PARAMS,
        body: {
          type: 'object',
          properties: {
            username: { type: 'string', maxLength: 255 },
            isAI: { type: 'boolean' },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const id = parseInt(request.params.id, 10);
      const { username, ...rest } = request.body;
      const body = username === undefined ? rest : { ...rest, username: cleanUsername(username) };

      if (Object.keys(body).length === 0) {
        return reply.code(400).send({ success: false, error: 'No fields to update' });
      }

      try {
        await updatePlayer(id, body);
        reply.code(200).send({ success: true });
      } catch (error) {
        console.error(error);
        reply.code(500).send({ success: false, error: 'Failed to update player' });
      }
    }
  );
}
