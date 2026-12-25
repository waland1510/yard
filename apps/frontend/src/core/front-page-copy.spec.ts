import { FULL_GAME } from '@yard/shared-utils';
import { corneredGame } from '../test/cornered-game';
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

  it('writeFrontPage_cornered_creditsEveryoneWhoStoodInHisWay', () => {
    const { players, moves } = corneredGame({ detective4: 'Ada', detective2: 'Bram', detective5: 'Zoe' });
    const story = buildChaseStory(moves, players, 'detective4', FULL_GAME);
    if (!story) throw new Error('no story');
    const copy = writeFrontPage(story, players, classic);
    expect(copy.headline).toBe('Cornered! Mr. X has nowhere to run');
    expect(copy.standfirst).toMatch(/^Ada and Bram block every way out (at|on|near) /);
    expect(copy.article[1]).toContain('Ada closed the last way out');
    expect(JSON.stringify(copy)).not.toContain('Zoe');
  });

  it('writeFrontPage_theme_changesPaperAndFugitive', () => {
    const copy = writeFrontPage(storyFor('culprit'), demo.players, getTheme('barbie'));
    expect(copy.masthead).toBe('The Dream Gazette');
    expect(copy.headline).toContain('Dazzle');
  });

  it('castName_aiSeat_usesTheCharacterName', () => {
    const players = demo.players.map((p) => ({ ...p, username: `AI_${p.role}` }));
    expect(castName('detective1', players, classic)).toBe(classic.characters.detectives[0].name);
  });
});
