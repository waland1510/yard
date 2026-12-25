// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import type { Move, MoveType, RoleType } from '@yard/shared-utils';
import type { ThemeName } from '../core/theme-registry';
import { hexagon, WorldTrail } from './world-trail';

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

  it.each(['classic', 'toronto'] as const)('worldTrail_inACityWithoutOne_leavesTheMapAlone in %s', (theme) => {
    expect(draw(theme, DETECTIVE_WALK).querySelectorAll('g')).toHaveLength(0);
  });

  it('worldTrail_overALongGame_keepsOnlyTheFreshestMarks', () => {
    expect(draw('harry-potter', DETECTIVE_WALK).querySelectorAll('.star-point')).toHaveLength(6);
    cleanup();
    expect(draw('barbie', DETECTIVE_WALK).querySelectorAll('.sticker-back')).toHaveLength(2);
    cleanup();
    expect(draw('hunger-games', DETECTIVE_WALK).querySelectorAll('.cell')).toHaveLength(4);
  });

  it('worldTrail_inTheArena_lightsTheNewestCellOnly', () => {
    const arena = draw('hunger-games', DETECTIVE_WALK);
    expect(arena.querySelectorAll('.cell-new')).toHaveLength(1);
    expect(arena.querySelectorAll('.star-point, .sticker-back')).toHaveLength(0);
  });

  it('hexagon_ofAnyReach_isAClosedSixSidedPath', () => {
    const corners = hexagon(24)
      .replace(/[MZ]/g, '')
      .split('L')
      .map((corner) => corner.split(/[ ,]/).map(Number));
    expect(hexagon(24)).toMatch(/^M.*Z$/);
    expect(corners).toHaveLength(6);
    for (const [x, y] of corners) expect(Math.hypot(x, y)).toBeCloseTo(24, 0);
  });

  it('worldTrail_beforeAnyDetectiveMoves_drawsNothing', () => {
    expect(draw('harry-potter', [move('culprit', 150)]).querySelectorAll('.star-point')).toHaveLength(0);
  });
});
