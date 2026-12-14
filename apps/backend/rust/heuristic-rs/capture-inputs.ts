import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { GAME_GRAPH, GameState, Move, Player, RoleType } from '@yard/shared-utils';
import { deductionFor } from '../../src/app/helpers/ai-decision-arbiter';
import { HeuristicInput, rankDetectiveMoves } from '../../src/app/helpers/heuristic-core';
import { decideCulprit } from '../../src/eval/arms';
import { makeRng, simulateGame } from '../../src/eval/simulate-game';

const [out, gamesArg = '40', syntheticArg = '2000'] = process.argv.slice(2);
if (!out) {
  process.stderr.write('usage: capture-inputs.ts <out.jsonl> [games] [synthetic]\n');
  process.exit(1);
}

const inputs: HeuristicInput[] = [];

async function captureGames(games: number) {
  const decideDetective = async (gameState: GameState, detective: Player): Promise<Move | null> => {
    const { possible, weights } = deductionFor(gameState);
    const input: HeuristicInput = {
      players: gameState.players,
      detective,
      possible: [...possible],
      weights: [...weights.entries()],
    };
    inputs.push(input);
    const { candidates, ranked } = rankDetectiveMoves(input);
    return candidates.find(c => c.key === ranked[0])?.move ?? null;
  };
  for (let seed = 1; seed <= games; seed++) {
    await simulateGame({ seed, decideDetective, decideCulprit });
  }
}

/** Well-typed states real games rarely reach: empty and exhausted tickets, crowded
 *  neighbourhoods, tied and duplicated weights, positions off the map. */
function captureSynthetic(count: number) {
  const rng = makeRng(20261120);
  const pick = (n: number) => Math.floor(rng() * n);
  const nodes = [...GAME_GRAPH.keys()];
  const anyNode = () => (rng() < 0.03 ? pick(260) - 30 : nodes[pick(nodes.length)]);
  const tickets = () => (rng() < 0.3 ? 0 : pick(4));
  const roles: RoleType[] = ['detective1', 'detective2', 'detective3', 'detective4', 'detective5', 'culprit'];

  for (let i = 0; i < count; i++) {
    const players: Player[] = roles.map((role, index) => ({
      id: index + 1,
      role,
      position: anyNode(),
      taxiTickets: tickets(),
      busTickets: tickets(),
      undergroundTickets: tickets(),
    }));
    const detective = players[pick(5)];
    const origin = GAME_GRAPH.get(detective.position);
    const nearby = [...(origin?.taxi ?? []), ...(origin?.bus ?? []), ...(origin?.underground ?? [])];
    if (nearby.length > 0 && rng() < 0.5) {
      for (const other of players) {
        if (other !== detective && rng() < 0.5) other.position = nearby[pick(nearby.length)];
      }
    }

    const suspectCount = rng() < 0.1 ? 0 : 1 + pick(40);
    const levels = [0, 0.05, 0.1, 0.25, 1 / 3, 0.7, 1e-12, 1e12];
    const weights: Array<[number, number]> = Array.from({ length: suspectCount }, () => [
      anyNode(),
      rng() < 0.6 ? levels[pick(levels.length)] : rng(),
    ]);
    const possible = weights.filter(() => rng() < 0.8).map(([node]) => node);
    inputs.push({ players, detective, possible, weights });
  }
}

async function main() {
  console.log = () => undefined;
  console.warn = () => undefined;
  await captureGames(Number(gamesArg));
  const fromGames = inputs.length;
  captureSynthetic(Number(syntheticArg));

  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(
    out,
    inputs.map(input => JSON.stringify({ fn: 'rankDetectiveMoves', args: [input] })).join('\n') + '\n'
  );
  process.stdout.write(`${fromGames} from games, ${inputs.length - fromGames} synthetic -> ${out}\n`);
}

main().catch(error => {
  process.stderr.write(`${(error as Error).stack ?? error}\n`);
  process.exit(1);
});
