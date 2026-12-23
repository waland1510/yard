import type { Move, MoveType, RoleType } from '@yard/shared-utils';
import { detectiveTrails } from './detective-trails';

const move = (role: RoleType, position: number, type: MoveType = 'taxi'): Move => ({ role, position, type });

describe('detectiveTrails', () => {
  it('detectiveTrails_afterSeveralRounds_followsEachDetectiveInOrder', () => {
    const trails = detectiveTrails([
      move('culprit', 150),
      move('detective1', 14),
      move('detective2', 52, 'bus'),
      move('culprit', 138),
      move('detective1', 13, 'underground'),
    ]);
    expect(trails).toEqual([
      {
        role: 'detective1',
        stops: [
          { turn: 1, node: 14, ride: 'taxi' },
          { turn: 4, node: 13, ride: 'underground' },
        ],
      },
      { role: 'detective2', stops: [{ turn: 2, node: 52, ride: 'bus' }] },
    ]);
  });

  it('detectiveTrails_whereverMrXGoes_staysTheSame', () => {
    const game = (hiding: number) => detectiveTrails([move('culprit', hiding), move('detective1', 14)]).at(0)?.stops;
    expect(game(150)).toEqual(game(9));
    expect(detectiveTrails([move('culprit', 150)])).toEqual([]);
  });
});
