import {
  FULL_GAME,
  type GameRules,
  type GameState,
  nextStep,
  placePin,
  QUICK_GAME,
  type RoleType,
  rulesFor,
  type SquadPin,
} from '@yard/shared-utils';
import { decideCulprit, heuristicArm } from '../../eval/arms';
import { culpritMoveCount, simulateGame } from '../../eval/simulate-game';
import { deductionFor } from './ai-decision-arbiter';
import { aiPin } from './ai-pin';

const position = (game: GameState, role: RoleType) => game.players.find((p) => p.role === role)?.position;

/** Mr. X's position wiped wherever the detectives were never shown it. */
function masked(game: GameState): GameState {
  let round = 0;
  return {
    ...game,
    players: game.players.map((p) => (p.role === 'culprit' ? { ...p, position: -1 } : p)),
    moves: game.moves.map((move) =>
      move.role === 'culprit' && !rulesFor(game.channel).reveals.includes(++round) ? { ...move, position: -1 } : move
    ),
  };
}

type OnTurn = (game: GameState, role: RoleType, pins: SquadPin[]) => number | null;

async function playGames(count: number, onTurn: OnTurn, rules?: GameRules) {
  for (let seed = 1; seed <= count; seed++) {
    let pins: SquadPin[] = [];
    await simulateGame({
      seed,
      rules,
      decideDetective: heuristicArm().decideDetective,
      decideCulprit,
      onMove: (game, { role }) => {
        if (!role) return;
        if (role === 'culprit') pins = [];
        const node = onTurn(game, role, pins);
        if (node !== null) pins = placePin(pins, role, node);
      },
    });
  }
}

describe('aiPin', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });
  afterEach(() => vi.restoreAllMocks());

  it('aiPin_overWholeGames_isOftenRightButNotAlways', async () => {
    let [placed, right] = [0, 0];
    await playGames(12, (game, role, pins) => {
      const node = aiPin(game, role, pins);
      if (node === null) return null;
      placed++;
      if (node === position(game, 'culprit')) right++;
      expect(pins.length).toBeLessThan(2);
      expect(pins.map((pin) => pin.node)).not.toContain(node);
      expect(FULL_GAME.reveals).not.toContain(culpritMoveCount(game));
      return node;
    });
    expect(placed).toBeGreaterThan(60);
    expect(right / placed).toBeGreaterThan(0.15);
    expect(right / placed).toBeLessThan(0.7);
  }, 20_000);

  it.each([FULL_GAME, QUICK_GAME])('aiPin_whenHiddenPositionsAreWiped_guessesTheSame', async (rules) => {
    const guess: OnTurn = (game, role, pins) => {
      const node = aiPin(game, role, pins);
      expect(aiPin(masked(game), role, pins)).toBe(node);
      return node;
    };
    await playGames(3, guess, rules);
  });

  it.each([FULL_GAME, QUICK_GAME])(
    'deductionFor_inEitherLength_learnsWhereHeIsOnSightingRoundsOnly',
    async (rules) => {
      const sightings = new Set<number>();
      const learn: OnTurn = (game, role) => {
        if (nextStep(game, rules).ending === 'caught') return null;
        expect(deductionFor(masked(game))).toEqual(deductionFor(game));
        const round = culpritMoveCount(game);
        if (role !== 'culprit' || !rules.reveals.includes(round)) return null;
        expect([...deductionFor(game).possible]).toEqual([position(game, 'culprit')]);
        sightings.add(round);
        return null;
      };
      await playGames(10, learn, rules);
      expect([...sightings].sort((a, b) => a - b)).toEqual(rules.reveals);
      expect(console.warn).not.toHaveBeenCalled();
    },
    20_000
  );

  it('aiPin_forMrXOrAHumanSeat_staysQuiet', async () => {
    await playGames(3, (game, role, pins) => {
      const humans = { ...game, players: game.players.map((p) => ({ ...p, isAI: p.role === 'culprit' })) };
      expect(aiPin(humans, role, pins)).toBeNull();
      expect(aiPin(game, 'culprit', pins)).toBeNull();
      return null;
    });
  });
});
