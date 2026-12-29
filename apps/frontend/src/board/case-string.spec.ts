import { FULL_GAME, type Move, QUICK_GAME } from '@yard/shared-utils';
import { landmarkNames } from '../core/map-data';
import { sightings } from '../core/sightings';
import { THEME_NAMES } from '../core/theme-registry';
import { ALL_NODE_IDS } from '../game/london-coords';
import { threadPath } from './case-string';
import { at } from './geometry';
import { nameSpot, pinSpot } from './stop-names';

const CULPRIT_PATH = [67, 52, 86, 116, 127, 133, 140, 82, 67];
const moves = CULPRIT_PATH.flatMap((position, i) => [
  { role: 'culprit', position, type: 'taxi' },
  { role: 'detective1', position: 13 + i, type: 'taxi' },
]) as unknown as Move[];

describe('case string', () => {
  it('sightings_fromTheMoveLog_holdOnlyTheRevealRounds', () => {
    expect(sightings(moves, 9, FULL_GAME)).toEqual([
      { node: 86, round: 3 },
      { node: 82, round: 8 },
    ]);
  });

  it('sightings_inAQuickGame_holdItsOwnRounds', () => {
    expect(sightings(moves, 9, QUICK_GAME)).toEqual([
      { node: 52, round: 2 },
      { node: 116, round: 4 },
      { node: 140, round: 7 },
    ]);
  });

  it('sightings_duringAReplay_doNotRunAhead', () => {
    expect(sightings(moves, 5, FULL_GAME)).toEqual([{ node: 86, round: 3 }]);
    expect(sightings(moves, 0, FULL_GAME)).toEqual([]);
  });

  it('threadPath_betweenSightings_joinsEachToTheNext', () => {
    expect(threadPath([{ node: 86, round: 3 }], 'classic')).toBe('');
    const three = [86, 82, 62].map((node, i) => ({ node, round: i }));
    expect(threadPath(three, 'classic').match(/M/g)).toHaveLength(2);
  });

  it.each(THEME_NAMES)('nameSpot_ofTwoLandmarksSideBySideIn_%s_leavesAGapBetweenTheNames', (theme) => {
    const names = Object.entries(landmarkNames(theme)).map(([id, name]) => {
      const [x, y] = nameSpot(Number(id), theme);
      const half = name.length * 3.2;
      return { x, y, half, name };
    });
    for (const one of names)
      for (const other of names)
        if (one.x < other.x && Math.abs(one.y - other.y) <= 8)
          expect(other.x - other.half - one.x - one.half, `${one.name} | ${other.name}`).toBeGreaterThan(4);
  });

  it.each(THEME_NAMES)('pinSpot_anywhereOnTheBoardIn_%s_leavesNamesReadable', (theme) => {
    const names = Object.entries(landmarkNames(theme)).map(([id, name]) => ({
      spot: nameSpot(Number(id), theme),
      name,
    }));
    const covering = ALL_NODE_IDS.filter((node) => {
      const { pin, tag } = pinSpot(node, theme);
      if (!tag) return false;
      const [x, y] = [at(node).x + pin[0] + tag[0], at(node).y + pin[1] + tag[1]];
      return names.some(
        ({ spot, name }) => Math.abs(spot[0] - x) < name.length * 2.8 + 21 && Math.abs(spot[1] - 4 - y) < 10
      );
    });
    expect(covering).toEqual([]);
    expect(ALL_NODE_IDS.filter((node) => !pinSpot(node, theme).tag).length).toBeLessThan(10);
  });
});
