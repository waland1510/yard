import { FULL_GAME, type Move, QUICK_GAME } from '@yard/shared-utils';
import { LANDMARK_NAMES } from '../core/map-data';
import { sightings } from '../core/sightings';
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
    expect(threadPath([{ node: 86, round: 3 }])).toBe('');
    const three = [86, 82, 62].map((node, i) => ({ node, round: i }));
    expect(threadPath(three).match(/M/g)).toHaveLength(2);
  });

  it('pinSpot_anywhereOnTheBoard_leavesNamesReadable', () => {
    const names = Object.entries(LANDMARK_NAMES).map(([id, name]) => ({ spot: nameSpot(Number(id)), name }));
    const covering = ALL_NODE_IDS.filter((node) => {
      const { pin, tag } = pinSpot(node);
      if (!tag) return false;
      const [x, y] = [at(node).x + pin[0] + tag[0], at(node).y + pin[1] + tag[1]];
      return names.some(
        ({ spot, name }) => Math.abs(spot[0] - x) < name.length * 2.8 + 21 && Math.abs(spot[1] - 4 - y) < 10
      );
    });
    expect(covering).toEqual([]);
    expect(ALL_NODE_IDS.filter((node) => !pinSpot(node).tag).length).toBeLessThan(10);
  });
});
