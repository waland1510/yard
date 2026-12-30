import {
  channelFor,
  type Difficulty,
  FULL_GAME,
  GAME_GRAPH,
  type GameState,
  type Player,
  QUICK_GAME,
} from '@yard/shared-utils';
import { culpritOf, decideCulprit, heuristicArm } from '../../eval/arms';
import { initialGameState, simulateGame } from '../../eval/simulate-game';
import { AIPlayerService } from './ai-player';
import { decideCraftyMove } from './crafty-culprit';

const seat = (role: Player['role'], position: number, extra: Partial<Player> = {}) =>
  ({ role, position, taxiTickets: 20, busTickets: 20, undergroundTickets: 20, ...extra }) as Player;
const table = (culprit: Player, detectives: Player[], moves: GameState['moves'] = []): GameState => ({
  ...initialGameState(1),
  players: [culprit, ...detectives],
  moves,
});

describe('craftyCulprit', () => {
  it.each([FULL_GAME, QUICK_GAME])(
    'craftyCulprit_overWhole $length Games_playsByTheRulesAndEscapesSome',
    async (rules) => {
      vi.spyOn(console, 'log').mockImplementation(() => undefined);
      let [escapes, secrets, doubles] = [0, 0, 0];
      const games = 12;
      for (let seed = 501; seed < 501 + games; seed++) {
        let before = initialGameState(seed, rules);
        const { winner } = await simulateGame({
          seed,
          rules,
          decideDetective: heuristicArm().decideDetective,
          decideCulprit: async (game, culprit) => {
            before = game;
            return decideCulprit(game, culprit);
          },
          onMove: (_, move) => {
            if (move.role !== 'culprit') return;
            const me = before.players.find((p) => p.role === 'culprit');
            expect(GAME_GRAPH.get(me?.position ?? 0)?.[move.type]).toContain(move.position);
            if (move.type === 'river') expect(move.secret).toBe(true);
            if (move.secret) expect(me?.secretTickets).toBeGreaterThan(0);
            if (move.double) {
              expect(me?.doubleTickets).toBeGreaterThan(0);
              expect(before.moves.at(-1)?.double ?? false).toBe(false);
            }
            secrets += Number(move.secret);
            doubles += Number(move.double);
          },
        });
        escapes += Number(winner === 'culprit');
      }
      expect(escapes / games).toBeGreaterThan(0.1);
      expect(escapes / games).toBeLessThan(0.8);
      expect(secrets).toBeGreaterThanOrEqual(games);
      expect(doubles).toBeGreaterThan(games / 3);
      vi.restoreAllMocks();
    },
    60_000
  );

  it.each([FULL_GAME, QUICK_GAME])('craftyCulprit_onAMoveThatShowsHim_wastesNoSecretTicket', (rules) => {
    const moves = Array.from({ length: rules.reveals[0] - 1 }, (_, i) => {
      return { role: 'culprit', type: 'taxi', position: 65 + i } as const;
    });
    const culprit = seat('culprit', 66, { secretTickets: 5 });
    for (let i = 0; i < 20; i++) {
      const game = { ...table(culprit, [seat('detective1', 150)], moves), channel: channelFor('game', rules) };
      const move = decideCraftyMove(game, culprit, () => i / 20);
      expect(move?.secret).toBe(false);
    }
  });

  it.each([true, false])(
    'craftyCulprit_rookie_usesASecretOnlyWhenNecessary (ordinary tickets %s)',
    async (ordinary) => {
      const culprit = seat('culprit', 1, {
        taxiTickets: ordinary ? 1 : 0,
        busTickets: 0,
        undergroundTickets: 0,
        secretTickets: 2,
        doubleTickets: 1,
      });
      const game = { ...table(culprit, [seat('detective1', 8)]), channel: 'quick-rookie-abc' };
      const move = await new AIPlayerService().calculateMove(game, culprit);
      expect(move.secret).toBe(!ordinary);
      if (ordinary) expect(move.double).toBe(false);
    }
  );

  it('craftyCulprit_theHarderTheGame_escapesMoreOften', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const escapes = async (difficulty: Difficulty) => {
      let count = 0;
      for (let seed = 1; seed <= 60; seed++) {
        const { decideDetective } = heuristicArm();
        const game = { seed, rules: QUICK_GAME, decideDetective, decideCulprit: culpritOf(difficulty) };
        count += Number((await simulateGame(game)).winner === 'culprit');
      }
      return count;
    };
    const [easy, normal, hard] = [await escapes('easy'), await escapes('normal'), await escapes('hard')];
    expect(easy).toBeLessThan(normal);
    expect(normal).toBeLessThan(hard);
    vi.restoreAllMocks();
  }, 60_000);

  it('craftyCulprit_inAGameOfTheComputers_playsAtTheDifficultyInTheCode', async () => {
    const culprit = seat('culprit', 105);
    const movesIn = async (channel: string) => {
      const game = { ...table(culprit, [seat('detective1', 89), seat('detective2', 72)]), channel };
      const chosen = new Set<number>();
      for (let i = 0; i < 40; i++) {
        const roll = vi.spyOn(Math, 'random').mockReturnValue(i / 40);
        chosen.add((await new AIPlayerService().calculateMove(game, culprit)).position);
        roll.mockRestore();
      }
      return chosen.size;
    };
    expect(await movesIn('hard-abc12')).toBeLessThan(await movesIn('easy-abc12'));
  });

  it('craftyCulprit_withEveryWayOutBlocked_givesHimselfUp', async () => {
    const exits = [...new Set(GAME_GRAPH.get(3)?.taxi), ...(GAME_GRAPH.get(3)?.bus ?? [])];
    const culprit = seat('culprit', 3);
    const detectives = exits.map((position, i) => seat(`detective${i + 1}` as Player['role'], position));
    expect(decideCraftyMove(table(culprit, detectives), culprit)).toBeNull();
    const move = await new AIPlayerService().calculateMove(table(culprit, detectives), culprit);
    expect(move.role).toBe('culprit');
    expect(exits).toContain(move.position);
  });
});
