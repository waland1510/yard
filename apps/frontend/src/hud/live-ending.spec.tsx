// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { type GameState, rulesFor } from '@yard/shared-utils';
import { finishedState } from '../core/case-review-demo';
import { buildChaseStory, type ChaseStory } from '../core/chase-story';
import { deriveWinner } from '../core/move-validator';
import { LIVE_SHOW } from '../core/radio-lines';
import { characterFor, getTheme } from '../core/theme-registry';
import { FULL_ARREST, QUICK_ESCAPE } from '../test/recorded-games';
import { LiveEnding } from './live-ending';

const PANEM = getTheme('hunger-games');

function storyOf({ players, moves }: Pick<GameState, 'players' | 'moves'>, rules = rulesFor('mock-full')): ChaseStory {
  const story = buildChaseStory(moves, players, deriveWinner(undefined, players, moves, rules), rules);
  if (!story) throw new Error('No story in this game');
  return story;
}

describe('LiveEnding', () => {
  afterEach(cleanup);

  it('liveEnding_afterAnArrest_seatsTheCaptorOnTheSofaWithCaesar', () => {
    const story = storyOf(finishedState(FULL_ARREST, 'mock-arrest'));
    const { container } = render(<LiveEnding story={story} theme={PANEM} />);
    const sofa = within(screen.getByRole('region', { name: LIVE_SHOW.channel }));
    const guest = characterFor(PANEM, story.captor ?? 'culprit');
    expect(sofa.getByText(LIVE_SHOW.sofaTitle)).toBeTruthy();
    expect(sofa.getAllByRole('term')).toHaveLength(2);
    expect(sofa.getAllByRole('definition')).toHaveLength(2);
    for (const question of sofa.getAllByRole('term')) expect(question.textContent).toContain(LIVE_SHOW.caesar);
    for (const answer of sofa.getAllByRole('definition')) expect(answer.textContent).toContain(`${guest.name}: `);
    expect(guest.name).not.toBe(PANEM.characters.culprit.name);
    expect([...container.querySelectorAll('img')].map((face) => face.getAttribute('src'))).toEqual([
      guest.image,
      guest.image,
    ]);
  });

  it('liveEnding_afterAnEscape_showsTheStandByCard', () => {
    const story = storyOf(finishedState(QUICK_ESCAPE, 'mock-q-escape'), rulesFor('q-escape'));
    render(<LiveEnding story={story} theme={PANEM} />);
    const card = within(screen.getByRole('region', { name: LIVE_SHOW.channel }));
    expect(card.getByText(LIVE_SHOW.standBy.title)).toBeTruthy();
    expect(LIVE_SHOW.standBy.notes.filter((note) => card.queryByText(note))).toHaveLength(1);
    expect(card.queryByText(LIVE_SHOW.sofaTitle)).toBeNull();
  });
});
