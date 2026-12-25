import { type GameState, rulesFor } from '@yard/shared-utils';
import { corneredGame } from '../test/cornered-game';
import { FULL_ARREST, QUICK_ESCAPE } from '../test/recorded-games';
import { finishedState } from './case-review-demo';
import { buildChaseStory, type ChaseStory } from './chase-story';
import { drawStarChart, fillAlbum, keepsakeFor } from './keepsake';
import { deriveWinner } from './move-validator';
import { getTheme } from './theme-registry';

const DOLLS = getTheme('barbie');
const ESCAPE = finishedState(QUICK_ESCAPE, 'mock-q-escape');
const ARREST = finishedState(FULL_ARREST, 'mock-arrest');

function storyOf({ players, moves }: Pick<GameState, 'players' | 'moves'>, rules = rulesFor('mock-full')): ChaseStory {
  const story = buildChaseStory(moves, players, deriveWinner(undefined, players, moves, rules), rules);
  if (!story) throw new Error('No story in this game');
  return story;
}

describe('keepsakeFor', () => {
  it('keepsakeFor_eachWorld_makesItsOwnSouvenir', () => {
    expect(keepsakeFor('harry-potter')).toBe('chart');
    expect(keepsakeFor('barbie')).toBe('album');
    expect(keepsakeFor('hunger-games')).toBe('score');
    expect(keepsakeFor('classic')).toBeNull();
    expect(keepsakeFor('toronto')).toBeNull();
  });
});

describe('drawStarChart', () => {
  it('drawStarChart_afterAGame_putsAStarOnEveryStopAndMarksTheSightings', () => {
    const story = storyOf(ARREST);
    const { route, stars } = drawStarChart(story);
    expect(route).toEqual(ARREST.moves.filter(({ role }) => role === 'culprit').map(({ position }) => position));
    expect(new Set(stars.map(({ node }) => node))).toEqual(new Set(route));
    expect(stars.flatMap(({ rounds }) => rounds).sort((a, b) => a - b)).toEqual(route.map((_, i) => i + 1));
    expect(stars.flatMap(({ seen }) => seen).sort((a, b) => a - b)).toEqual(
      story.rules.reveals.filter((round) => round <= route.length)
    );
  });

  it('drawStarChart_theSameChaseTwice_hasOneNameThatTellsHowItEnded', () => {
    const story = storyOf(ARREST);
    const caught = drawStarChart(story).name;
    expect(drawStarChart(storyOf(ARREST)).name).toBe(caught);
    expect(caught).toMatch(/^The \w+ \w+$/);
    expect(drawStarChart({ ...story, captor: null }).name).not.toBe(caught);
  });
});

describe('fillAlbum', () => {
  it('fillAlbum_afterAnArrest_sticksTheCaptorInLast', () => {
    const story = storyOf(ARREST);
    const album = fillAlbum(story, [], DOLLS);
    expect(album).toHaveLength(12);
    expect(album.at(-1)).toMatchObject({ art: 'caught', title: 'Caught!', face: story.captor, earned: true });
  });

  it('fillAlbum_afterACornering_saysSo', () => {
    expect(fillAlbum(storyOf(corneredGame()), [], DOLLS).at(-1)).toMatchObject({ title: 'Cornered!' });
  });

  it('fillAlbum_countsEveryRideOnce_andLeavesFramesForWhatWasMissed', () => {
    const story = storyOf(ARREST);
    const rides = fillAlbum(story, [], DOLLS).slice(0, 4);
    expect(rides.map(({ title }) => title)).toEqual(['Pink Convertible', 'Dream Camper', 'Dream Slide', 'Pink Yacht']);
    for (const { id, earned, note } of rides) {
      const taken = story.legs.filter(({ transport }) => transport === id).length;
      expect(earned).toBe(taken > 0);
      expect(note).toBe(taken === 0 ? 'Not this time' : taken === 1 ? 'Once' : `${taken} times`);
    }
    const unseen = fillAlbum({ ...story, legs: story.legs.slice(0, 2) }, [], DOLLS).filter(
      ({ art }) => art === 'sighting'
    );
    expect(unseen.map(({ earned }) => earned)).toEqual([false, false, false, false, false]);
  });

  it('fillAlbum_afterAQuickEscape_showsTheFugitiveAndTheQuickRounds', () => {
    const story = storyOf(ESCAPE, rulesFor('q-escape'));
    const album = fillAlbum(story, [], DOLLS);
    expect(album).toHaveLength(12);
    expect(album.at(-1)).toMatchObject({ art: 'escaped', note: 'Dazzle', face: 'culprit' });
    expect(album.filter(({ art }) => art === 'sighting').map(({ title }) => title)).toEqual(
      story.rules.reveals.map((round) => `Seen in round ${round}`)
    );
  });
});
