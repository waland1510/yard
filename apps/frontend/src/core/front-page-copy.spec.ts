import { FULL_GAME } from '@yard/shared-utils';
import { buildChaseStory } from './chase-story';
import { castName, writeFrontPage } from './front-page-copy';
import { getawayDemoState } from './getaway-demo';
import { getTheme } from './theme-registry';

const demo = getawayDemoState();
const classic = getTheme('classic');

function storyFor(winner: 'culprit' | 'detective2') {
  const story = buildChaseStory(demo.moves, demo.players, winner, FULL_GAME);
  if (!story) throw new Error('no story');
  return story;
}

describe('writeFrontPage', () => {
  it('writeFrontPage_escape_namesTheFinalLandmark', () => {
    expect(writeFrontPage(storyFor('culprit'), demo.players, classic).headline).toBe('Mr. X vanishes at Marylebone!');
  });

  it('writeFrontPage_capture_creditsTheCaptorByName', () => {
    const players = demo.players.map((p) => (p.role === 'detective2' ? { ...p, username: 'Ada' } : p));
    const copy = writeFrontPage(storyFor('detective2'), players, classic);
    expect(copy.headline).toBe('Gotcha! Mr. X nabbed at Marylebone');
    expect(copy.standfirst).toContain('Ada makes the arrest');
  });

  it('writeFrontPage_theme_changesPaperAndFugitive', () => {
    const copy = writeFrontPage(storyFor('culprit'), demo.players, getTheme('barbie'));
    expect(copy.masthead).toBe('The Dream Gazette');
    expect(copy.headline).toContain('Barbie');
  });

  it('castName_aiSeat_usesTheCharacterName', () => {
    const players = demo.players.map((p) => ({ ...p, username: `AI_${p.role}` }));
    expect(castName('detective1', players, classic)).toBe('Detective 1');
  });
});
