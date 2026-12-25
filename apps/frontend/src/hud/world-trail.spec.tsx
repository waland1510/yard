// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import type { Move, MoveType, RoleType } from '@yard/shared-utils';
import type { ThemeName } from '../core/theme-registry';
import { WorldTrail } from './world-trail';

const move = (role: RoleType, position: number, type: MoveType = 'taxi'): Move => ({ role, position, type });
const DETECTIVE_WALK = [14, 13, 23, 13, 14, 15, 28, 41].map((node) => move('detective1', node));

const draw = (theme: ThemeName, moves: readonly Move[]) =>
  render(
    <svg>
      <title>Map</title>
      <WorldTrail moves={moves} theme={theme} />
    </svg>
  ).container;

describe('WorldTrail', () => {
  afterEach(cleanup);

  it.each(['harry-potter', 'barbie', 'hunger-games'] as const)(
    'worldTrail_whereverMrXHides_looksTheSame in %s',
    (theme) => {
      const game = (hiding: readonly number[]) => [
        move('culprit', hiding[0]),
        move('detective1', 14),
        move('culprit', hiding[1], hiding[1] > 100 ? 'bus' : 'taxi'),
        move('detective1', 13, 'underground'),
      ];
      const before = draw(theme, game([150, 138])).innerHTML;
      cleanup();
      expect(draw(theme, game([9, 20])).innerHTML).toBe(before);
      expect(before).toContain('data-role="detective1"');
      expect(before).not.toContain('culprit');
    }
  );

  it('worldTrail_inLondon_leavesTheMapAlone', () => {
    expect(draw('classic', DETECTIVE_WALK).querySelectorAll('g')).toHaveLength(0);
  });

  it('worldTrail_overALongGame_keepsOnlyTheFreshestMarks', () => {
    expect(draw('harry-potter', DETECTIVE_WALK).querySelectorAll('.star-point')).toHaveLength(6);
    cleanup();
    expect(draw('barbie', DETECTIVE_WALK).querySelectorAll('.sticker-back')).toHaveLength(2);
  });

  it('worldTrail_beforeAnyDetectiveMoves_drawsNothing', () => {
    expect(draw('harry-potter', [move('culprit', 150)]).querySelectorAll('.star-point')).toHaveLength(0);
  });
});
