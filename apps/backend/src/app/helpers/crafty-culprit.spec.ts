import { GAME_GRAPH, type GameState, type Player, showCulpritAtMoves } from '@yard/shared-utils';
import { decideCulprit, heuristicArm } from '../../eval/arms';
import { initialGameState, simulateGame } from '../../eval/simulate-game';
import { decideCraftyMove } from './crafty-culprit';

const seat = (role: Player['role'], position: number, extra: Partial<Player> = {}) =>
  ({ role, position, taxiTickets: 20, busTickets: 20, undergroundTickets: 20, ...extra }) as Player;
const table = (culprit: Player, detectives: Player[], moves: GameState['moves'] = []): GameState => ({
  ...initialGameState(1),
  players: [culprit, ...detectives],
  moves,
});

describe('craftyCulprit', () => {
  it('craftyCulprit_overWholeGames_playsByTheRulesAndEscapesSomeOfThem', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    let [escapes, secrets, doubles] = [0, 0, 0];
    const games = 12;
    for (let seed = 501; seed < 501 + games; seed++) {
      let before = initialGameState(seed);
      const { winner } = await simulateGame({
        seed,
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
    expect(secrets).toBeGreaterThan(games);
    expect(doubles).toBeGreaterThan(games / 2);
    vi.restoreAllMocks();
  }, 60_000);

  it('craftyCulprit_onAMoveThatShowsHim_wastesNoSecretTicket', () => {
    const moves: GameState['moves'] = [
      { role: 'culprit', type: 'taxi', position: 65 },
      { role: 'culprit', type: 'taxi', position: 66 },
    ];
    expect(showCulpritAtMoves).toContain(moves.length + 1);
    const culprit = seat('culprit', 66, { secretTickets: 5 });
    for (let i = 0; i < 20; i++) {
      const move = decideCraftyMove(table(culprit, [seat('detective1', 150)], moves), culprit, () => i / 20);
      expect(move?.secret).toBe(false);
    }
  });

  it('craftyCulprit_withEveryWayOutBlocked_hasNoMove', () => {
    const exits = [...new Set(GAME_GRAPH.get(3)?.taxi), ...(GAME_GRAPH.get(3)?.bus ?? [])];
    const culprit = seat('culprit', 3);
    const detectives = exits.map((position, i) => seat(`detective${i + 1}` as Player['role'], position));
    expect(decideCraftyMove(table(culprit, detectives), culprit)).toBeNull();
  });
});
