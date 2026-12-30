import { FULL_GAME, GAME_GRAPH, type GameState, type Player, QUICK_GAME } from '@yard/shared-utils';
import { type ArmName, buildArm, decideCulprit } from '../../eval/arms';
import { initialGameState, simulateGame } from '../../eval/simulate-game';
import { defined } from '../../test-utils/defined';
import { deductionFor } from './ai-decision-arbiter';
import { CarelessDetectivePolicy } from './careless-detective-policy';
import type { DetectivePolicy } from './detective-policy';
import { HeuristicDetectivePolicy } from './heuristic-detective-policy';
import { buildTacticalPicture } from './move-candidates';
import { SharpDetectivePolicy } from './sharp-detective-policy';

const seatedAt = (stops: Partial<Record<Player['role'], number>>): GameState => {
  const game = initialGameState(1);
  return { ...game, players: game.players.map((p) => ({ ...p, position: stops[p.role] ?? p.position })) };
};
const first = (game: GameState) =>
  defined(
    game.players.find(({ role }) => role === 'detective1'),
    'detective1'
  );
function choose(policy: DetectivePolicy, game: GameState, odds: [number, number][], detective = first(game)) {
  const weights = new Map(odds);
  const possible = new Set(weights.keys());
  return policy.decide(game, detective, buildTacticalPicture({ gameState: game, detective, possible, weights }));
}

async function captures(name: ArmName, games: number) {
  const { decideDetective } = buildArm(name);
  let caught = 0;
  for (let seed = 1; seed <= games; seed++) {
    const { winner } = await simulateGame({ seed, rules: QUICK_GAME, decideDetective, decideCulprit });
    caught += Number(winner === 'detectives');
  }
  return caught;
}

it('detectives_theHarderTheGame_catchMrXMoreOften', async () => {
  const [easy, normal, hard] = [
    await captures('easy', 60),
    await captures('heuristic', 60),
    await captures('hard', 60),
  ];
  expect(easy).toBeLessThan(normal);
  expect(normal).toBeLessThan(hard);
}, 60_000);

it.each(['easy', 'hard'] as const)(
  'detectives_in %s Games_keepToTheRules',
  async (name) => {
    const { decideDetective } = buildArm(name);
    for (let seed = 1; seed <= 6; seed++) {
      await simulateGame({
        seed,
        rules: FULL_GAME,
        decideCulprit,
        decideDetective: async (game, detective) => {
          const move = await decideDetective(game, detective);
          if (!move) return move;
          const { taxiTickets: taxi, busTickets: bus, undergroundTickets: underground } = detective;
          expect({ taxi, bus, underground, river: 0 }[move.type]).toBeGreaterThan(0);
          expect(GAME_GRAPH.get(detective.position)?.[move.type]).toContain(move.position);
          const squad = game.players.filter(({ role }) => role !== 'culprit' && role !== detective.role);
          expect(squad.map(({ position }) => position)).not.toContain(move.position);
          return move;
        },
      });
    }
  },
  60_000
);

describe('SharpDetectivePolicy', () => {
  const policy = new SharpDetectivePolicy();

  it('sharpDetective_nextToMrX_catchesHim', async () => {
    const [stop] = defined(GAME_GRAPH.get(67)?.taxi, 'taxi stops');
    expect((await choose(policy, seatedAt({ detective1: 67 }), [[stop, 1]]))?.move.position).toBe(stop);
  });

  it('sharpDetective_whereAColleagueIsEnough_goesWhereNobodyIs', async () => {
    const game = seatedAt({ detective1: 67 });
    const { weights } = deductionFor(game);
    const alone = await choose(policy, game, [...weights]);
    const target = defined(alone?.move.position, 'move');
    const crowd = game.players.map((p) =>
      p.role === 'culprit' || p.role === 'detective1' ? p : { ...p, position: target }
    );
    const helped = await choose(policy, { ...game, players: crowd }, [...weights]);
    expect(helped?.move.position).not.toBe(target);
  });

  it('sharpDetective_withoutAnyTicket_staysWhereTheyAre', async () => {
    const game = seatedAt({ detective1: 67 });
    const broke = { ...first(game), taxiTickets: 0, busTickets: 0, undergroundTickets: 0 };
    expect(await choose(policy, game, [[66, 1]], broke)).toBeNull();
  });
});

describe('CarelessDetectivePolicy', () => {
  const game = seatedAt({ detective1: 67 });
  const odds: [number, number][] = [[66, 1]];

  it('carelessDetective_mostOfTheTime_playsLikeTheOthers', async () => {
    const usual = await choose(new HeuristicDetectivePolicy(), game, odds);
    expect(await choose(new CarelessDetectivePolicy(() => 0.5), game, odds)).toEqual(usual);
  });

  it('carelessDetective_distracted_goesAnywhereTheyMay', async () => {
    const went = new Set<number>();
    for (let i = 0; i < 40; i++) {
      const rolls = [0, i / 40];
      const result = await choose(new CarelessDetectivePolicy(() => rolls.shift() ?? 0), game, odds);
      went.add(defined(result, 'result').move.position);
    }
    expect(went.size).toBeGreaterThan(4);
  });
});
