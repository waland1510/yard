import { type Move, type Player, type RoleType, VALID_STARTING_NODES } from '@yard/shared-utils';
import { decideCulprit, heuristicArm } from '../../eval/arms';
import { simulateGame } from '../../eval/simulate-game';
import { deductionFor } from './ai-decision-arbiter';

const player = (role: RoleType, position: number) => ({ role, position }) as Player;
const game = (moves: Move[], players: Player[]) =>
  ({ channel: 'starts', status: 'active', currentTurn: 'detective1', isDoubleMove: false, moves, players }) as const;

describe('deduction starting stops', () => {
  afterEach(() => vi.restoreAllMocks());

  it('deductionFor_detectiveNowStandingWhereMrXStarted_keepsThatStartPossible', () => {
    // Mr. X rode from 13 to 23; a detective has since reached 13.
    const moves: Move[] = [
      { role: 'culprit', type: 'taxi', position: 23 },
      { role: 'detective1', type: 'taxi', position: 13 },
    ];
    const { possible } = deductionFor({ ...game(moves, [player('culprit', 23), player('detective1', 13)]) });
    expect(possible).toContain(23);
  });

  it('deductionFor_detectiveYetToMove_rulesOutTheirStart', () => {
    const { possible } = deductionFor({
      ...game([{ role: 'culprit', type: 'taxi', position: 23 }], [player('culprit', 23), player('detective1', 13)]),
    });
    expect(VALID_STARTING_NODES).toContain(13);
    expect(possible).not.toContain(23);
  });

  it('deductionFor_overWholeGames_neverRulesOutWhereMrXIs', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    let checked = 0;
    for (let seed = 1; seed <= 30; seed++) {
      await simulateGame({
        seed,
        decideDetective: heuristicArm().decideDetective,
        decideCulprit,
        onMove: (state) => {
          const truth = state.players.find((p) => p.role === 'culprit')?.position ?? 0;
          if (state.players.some((p) => p.role !== 'culprit' && p.position === truth)) return;
          checked++;
          if (!deductionFor(state).possible.has(truth)) throw new Error(`game ${seed}: ${truth} was ruled out`);
        },
      });
    }
    expect(checked).toBeGreaterThan(1000);
    expect(warn).not.toHaveBeenCalled();
  }, 20_000);
});
