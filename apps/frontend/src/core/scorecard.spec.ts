import { type GameState, rulesFor } from '@yard/shared-utils';
import { corneredGame } from '../test/cornered-game';
import { FULL_ARREST, QUICK_ESCAPE } from '../test/recorded-games';
import { finishedState } from './case-review-demo';
import { buildChaseStory, type ChaseStory } from './chase-story';
import { deriveWinner } from './move-validator';
import { judge, scoreOf, seedOf, TOP_SCORE } from './scorecard';

const ESCAPE = finishedState(QUICK_ESCAPE, 'mock-q-escape');
const ARREST = finishedState(FULL_ARREST, 'mock-arrest');

function storyOf({ players, moves }: Pick<GameState, 'players' | 'moves'>, rules = rulesFor('mock-full')): ChaseStory {
  const story = buildChaseStory(moves, players, deriveWinner(undefined, players, moves, rules), rules);
  if (!story) throw new Error('No story in this game');
  return story;
}

describe('scoreOf', () => {
  it('scoreOf_anyChase_isFromOneToTwelve', () => {
    for (const story of [storyOf(ARREST), storyOf(ESCAPE, rulesFor('q-escape')), storyOf(corneredGame())]) {
      for (let kept = 1; kept <= story.legs.length; kept++) {
        const score = scoreOf({ ...story, legs: story.legs.slice(0, kept), closeCall: null });
        expect(score).toBeGreaterThanOrEqual(1);
        expect(score).toBeLessThanOrEqual(TOP_SCORE);
      }
    }
  });

  it('scoreOf_gettingAway_isWorthTwoMoreThanBeingCaughtAtTheSameMoment', () => {
    const story = storyOf(ARREST);
    expect(scoreOf({ ...story, captor: null }) - scoreOf(story)).toBe(2);
  });

  it('scoreOf_aChaseCutShort_scoresLessThanOneThatLasted', () => {
    const story = storyOf(ARREST);
    const brief = { ...story, legs: story.legs.slice(0, 2), closeCall: null };
    expect(scoreOf(brief)).toBeLessThan(scoreOf(story));
  });

  it('scoreOf_aPlainEscapeOnOneRide_getsNoMarksForStyle', () => {
    const story = storyOf(ESCAPE, rulesFor('q-escape'));
    const plain = story.legs.map((leg) => ({ ...leg, transport: 'taxi' as const, secret: false, double: false }));
    const lasting = Math.round((plain.length / story.rules.rounds) * 6);
    expect(story.captor).toBeNull();
    expect(scoreOf({ ...story, legs: plain, closeCall: null })).toBe(lasting + 2);
  });
});

describe('judge', () => {
  it('judge_theSameChaseTwice_getsTheSameThreeRemarks', () => {
    const story = storyOf(ARREST);
    const card = judge(story);
    expect(judge(storyOf(ARREST))).toEqual(card);
    expect(card.score).toBe(scoreOf(story));
    expect(card.judgements.map(({ judge: name }) => name)).toEqual(['Seneca', 'Effie', 'Claudius']);
    for (const { remark } of card.judgements) expect(remark.length).toBeGreaterThan(0);
  });

  it('judge_noneOfTheJudges_isInTheChase', () => {
    const cast = ['Snow', 'Katniss', 'Peeta', 'Gale', 'Finnick', 'Johanna'];
    for (const { judge: name } of judge(storyOf(ARREST)).judgements) expect(cast).not.toContain(name);
  });

  it('seedOf_anotherRoute_givesAnotherNumber', () => {
    expect(seedOf([1, 2, 3])).toBe(seedOf([1, 2, 3]));
    expect(seedOf([1, 2, 3])).not.toBe(seedOf([3, 2, 1]));
  });
});
