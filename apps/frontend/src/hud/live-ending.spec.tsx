// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { type GameState, rulesFor } from '@yard/shared-utils';
import { finishedState } from '../core/case-review-demo';
import { buildChaseStory, type ChaseStory } from '../core/chase-story';
import { deriveWinner } from '../core/move-validator';
import { SHOWS } from '../core/radio-lines';
import { characterFor, getTheme, type ThemeName } from '../core/theme-registry';
import { FULL_ARREST, QUICK_ESCAPE } from '../test/recorded-games';
import { LiveEnding } from './live-ending';

function storyOf({ players, moves }: Pick<GameState, 'players' | 'moves'>, rules = rulesFor('mock-full')): ChaseStory {
  const story = buildChaseStory(moves, players, deriveWinner(undefined, players, moves, rules), rules);
  if (!story) throw new Error('No story in this game');
  return story;
}

describe.each(['hunger-games', 'toronto'] satisfies ThemeName[])('LiveEnding in %s', (id) => {
  const theme = getTheme(id);
  const show = SHOWS[id];
  if (!show) throw new Error(`Nobody follows the chase in ${id}`);

  afterEach(cleanup);

  it('liveEnding_afterAnArrest_seatsTheCaptorOnTheSofaWithTheHost', () => {
    const story = storyOf(finishedState(FULL_ARREST, 'mock-arrest'));
    const { container } = render(<LiveEnding story={story} theme={theme} show={show} />);
    const sofa = within(screen.getByRole('region', { name: show.channel }));
    const guest = characterFor(theme, story.captor ?? 'culprit');
    expect(sofa.getByText(show.sofaTitle)).toBeTruthy();
    expect(sofa.getAllByRole('term')).toHaveLength(2);
    expect(sofa.getAllByRole('definition')).toHaveLength(2);
    for (const question of sofa.getAllByRole('term')) expect(question.textContent).toContain(show.host);
    for (const answer of sofa.getAllByRole('definition')) expect(answer.textContent).toContain(`${guest.name}: `);
    expect(guest.name).not.toBe(theme.characters.culprit.name);
    expect([...container.querySelectorAll('img')].map((face) => face.getAttribute('src'))).toEqual([
      guest.image,
      guest.image,
    ]);
  });

  it('liveEnding_afterAnEscape_showsTheStandByCard', () => {
    const story = storyOf(finishedState(QUICK_ESCAPE, 'mock-q-escape'), rulesFor('q-escape'));
    render(<LiveEnding story={story} theme={theme} show={show} />);
    const card = within(screen.getByRole('region', { name: show.channel }));
    expect(card.getByText(show.standBy.title)).toBeTruthy();
    expect(show.standBy.notes.filter((note) => card.queryByText(note))).toHaveLength(1);
    expect(card.queryByText(show.sofaTitle)).toBeNull();
  });
});
