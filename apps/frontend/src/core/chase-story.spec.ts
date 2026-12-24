import { FULL_GAME, type Move, type Player, type RoleType } from '@yard/shared-utils';
import { corneredGame } from '../test/cornered-game';
import { buildChaseStory, buildStoryboard, placeOf, stopLabel } from './chase-story';
import { getawayDemoState } from './getaway-demo';
import { BANK, getNode, TOWER_HILL } from './map-data';

function player(role: RoleType, position: number): Player {
  return { id: 1, role, position, taxiTickets: 0, busTickets: 0, undergroundTickets: 0 };
}

const taxi = (role: RoleType, position: number): Move => ({ role, type: 'taxi', position });

describe('buildChaseStory', () => {
  it('buildChaseStory_withoutCulprit_returnsNull', () => {
    expect(buildChaseStory([], [player('detective1', 8)], null, FULL_GAME)).toBeNull();
  });

  it('buildChaseStory_beforeAnyMove_hasNoLegsAndUsesCurrentPosition', () => {
    const story = buildChaseStory([], [player('culprit', 1)], 'detective1', FULL_GAME);
    expect(story?.legs).toHaveLength(0);
    expect(story?.finalNode).toBe(1);
  });

  it('buildChaseStory_tracksDetectivesAroundEachLeg', () => {
    const moves = [taxi('culprit', 9), taxi('detective1', 20), taxi('culprit', 1)];
    const story = buildChaseStory(moves, [player('culprit', 1), player('detective1', 20)], 'culprit', FULL_GAME);
    expect(story?.legs[0].from).toBeNull();
    expect(story?.legs[0].before.size).toBe(0);
    expect(story?.legs[0].after.get('detective1')).toBe(20);
    expect(story?.legs[1]).toMatchObject({ from: 9, to: 1, round: 2 });
  });

  it('buildChaseStory_detectiveWhoNeverMoved_staysOnTheBoard', () => {
    const story = buildChaseStory(
      [taxi('culprit', 9)],
      [player('culprit', 9), player('detective3', 50)],
      'culprit',
      FULL_GAME
    );
    expect(story?.legs[0].after.get('detective3')).toBe(50);
  });

  it('buildChaseStory_captureMoveMissingFromLog_putsCaptorOnMrX', () => {
    const moves = [taxi('culprit', 9), taxi('detective1', 20)];
    const story = buildChaseStory(moves, [player('culprit', 9), player('detective1', 20)], 'detective1', FULL_GAME);
    expect(story?.captor).toBe('detective1');
    expect(story?.legs[0].after.get('detective1')).toBe(9);
    expect(story?.closeCall).toBeNull();
    expect(story?.cornered).toBeNull();
  });

  it('buildChaseStory_cornered_namesTheWallAndLeavesEveryoneWhereTheyStood', () => {
    const { players, moves } = corneredGame();
    const story = buildChaseStory(moves, players, 'detective4', FULL_GAME);
    expect(story).toMatchObject({ captor: 'detective4', cornered: ['detective4', 'detective2'], finalNode: 56 });
    expect(story?.legs[1].after.get('detective4')).toBe(91);
    expect(story?.closeCall).toBe(0);
    expect(buildChaseStory(moves, players, 'culprit', FULL_GAME)?.cornered).toBeNull();
  });

  it('buildChaseStory_equalGaps_picksThePhysicallyNearestDetective', () => {
    const moves: Move[] = [
      { role: 'culprit', type: 'bus', position: 1 },
      { role: 'detective1', type: 'underground', position: 46 },
      { role: 'detective2', type: 'taxi', position: 8 },
    ];
    const players = [player('culprit', 1), player('detective1', 46), player('detective2', 8)];
    expect(buildChaseStory(moves, players, 'culprit', FULL_GAME)?.legs[0]).toMatchObject({
      gap: 1,
      hunter: 'detective2',
    });
  });

  it('buildChaseStory_ferry_countsAsSecretTicket', () => {
    const moves: Move[] = [{ role: 'culprit', type: 'river', position: 115 }];
    expect(buildChaseStory(moves, [player('culprit', 115)], 'culprit', FULL_GAME)?.secretTickets).toBe(1);
  });
});

describe('getaway demo', () => {
  const demo = getawayDemoState();

  it('getawayDemo_everyMove_followsARealConnection', () => {
    const at = new Map<string, number>();
    for (const { role = 'culprit', type, position } of demo.moves) {
      const from = at.get(role);
      if (from !== undefined) expect(getNode(from)?.[type]).toContain(position);
      at.set(role, position);
      const nodes = [...at.values()];
      expect(new Set(nodes).size).toBe(nodes.length);
    }
  });

  it('buildStoryboard_fullGame_showsEveryRoundAndThreeCutaways', () => {
    const story = buildChaseStory(demo.moves, demo.players, 'culprit', FULL_GAME);
    if (!story) throw new Error('no story');
    const beats = buildStoryboard(story, 'classic');
    expect(beats[0].kind).toBe('title');
    expect(beats.at(-1)?.kind).toBe('finale');
    expect(beats.filter((b) => b.kind === 'leg')).toHaveLength(24);
    expect(beats.filter((b) => b.kind === 'cutaway')).toHaveLength(3);
    expect(beats.filter((b) => b.kind === 'leg' && b.closeCall)).toHaveLength(1);
    expect(beats.reduce((sum, b) => sum + b.duration, 0)).toBeLessThan(60);
  });

  it('buildStoryboard_otherThemes_haveNoLandmarkCutaways', () => {
    const story = buildChaseStory(demo.moves, demo.players, 'culprit', FULL_GAME);
    if (!story) throw new Error('no story');
    expect(buildStoryboard(story, 'barbie').some((b) => b.kind === 'cutaway')).toBe(false);
  });
});

describe('places', () => {
  it('placeOf_landmark_needsNeitherNumberNorNeighbour', () => {
    expect(placeOf(BANK, 'classic')).toEqual({ name: 'Bank', label: 'Bank', where: 'at Bank', near: null });
    expect(stopLabel(TOWER_HILL, 'barbie')).toBe('Tower Hill');
  });

  it('placeOf_street_keepsItsNumberAndTheNearestLandmark', () => {
    expect(placeOf(84, 'classic')).toEqual({
      name: 'Pickpocket Lane',
      label: 'Pickpocket Lane #84',
      where: 'on Pickpocket Lane',
      near: 'Oxford Circus',
    });
    expect(placeOf(184, 'classic')).toMatchObject({ where: 'at Custard Row', label: 'Custard Row #184' });
  });
});
