import { type GameState, rulesFor } from '@yard/shared-utils';
import { corneredGame } from '../test/cornered-game';
import { FULL_ARREST, QUICK_ESCAPE } from '../test/recorded-games';
import { finishedState } from './case-review-demo';
import { buildChaseStory, type ChaseStory } from './chase-story';
import { liveEnding } from './live-ending';
import { deriveWinner } from './move-validator';
import { LIVE_SHOW } from './radio-lines';
import { characterFor, getTheme } from './theme-registry';

const PANEM = getTheme('hunger-games');
const ESCAPE = finishedState(QUICK_ESCAPE, 'mock-q-escape');
const ARREST = finishedState(FULL_ARREST, 'mock-arrest');

function storyOf({ players, moves }: Pick<GameState, 'players' | 'moves'>, rules = rulesFor('mock-full')): ChaseStory {
  const story = buildChaseStory(moves, players, deriveWinner(undefined, players, moves, rules), rules);
  if (!story) throw new Error('No story in this game');
  return story;
}

describe('liveEnding', () => {
  it('liveEnding_whenHeGotAway_asksTheViewersToStandBy', () => {
    const ending = liveEnding(storyOf(ESCAPE, rulesFor('q-escape')), PANEM);
    expect(ending.kind).toBe('stand-by');
    if (ending.kind !== 'stand-by') return;
    expect(ending.title).toBe(LIVE_SHOW.standBy.title);
    expect(LIVE_SHOW.standBy.notes).toContain(ending.note);
  });

  it.each([
    ['an arrest', storyOf(ARREST)],
    ['a cornering', storyOf(corneredGame())],
  ])('liveEnding_after %s_putsWhoeverCaughtHimOnTheSofa', (_, story) => {
    const ending = liveEnding(story, PANEM);
    expect(ending.kind).toBe('sofa');
    if (ending.kind !== 'sofa') return;
    expect(ending.guest).toBe(story.captor);
    expect(ending.interview).toHaveLength(2);
    expect(new Set(ending.interview.map(([question]) => question)).size).toBe(2);
    for (const line of ending.interview.flat()) {
      expect(line).not.toMatch(/[{}]|undefined/);
      expect(line.length).toBeLessThanOrEqual(80);
    }
  });

  it('liveEnding_theSameChaseTwice_isTheSameInterview', () => {
    expect(liveEnding(storyOf(ARREST), PANEM)).toEqual(liveEnding(storyOf(ARREST), PANEM));
  });

  it('liveEnding_everyQuestion_canBeAskedOfEveryDetective', () => {
    const story = storyOf(ARREST);
    const asked = new Set<string>();
    for (const captor of ['detective1', 'detective2', 'detective3', 'detective4', 'detective5'] as const) {
      for (let node = 1; node < 60; node++) {
        const legs = [...story.legs.slice(0, -1), { ...story.legs[story.legs.length - 1], to: node }];
        const ending = liveEnding({ ...story, captor, legs }, PANEM);
        if (ending.kind !== 'sofa') throw new Error('Nobody on the sofa');
        for (const [question, answer] of ending.interview) {
          asked.add(question.replace(characterFor(PANEM, captor).name, '{Mate}'));
          expect(`${question} ${answer}`).not.toMatch(/[{}]|undefined|Katniss ran|\bshe\b/i);
        }
      }
    }
    expect(asked.size).toBe(LIVE_SHOW.sofa.length);
  });
});
