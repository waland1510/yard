// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { rulesFor } from '@yard/shared-utils';
import { caseReviewDemoState } from '../core/case-review-demo';
import { buildChaseStory } from '../core/chase-story';
import type { KeepsakeKind } from '../core/keepsake';
import { getTheme } from '../core/theme-registry';
import { useGameStateStore } from '../stores/game-state-store';
import { installDialog } from '../test/dialog';
import { KeepsakeDialog } from './keepsake';
import { photograph, savePicture } from './save-picture';

vi.mock('./save-picture', () => ({ photograph: vi.fn(), savePicture: vi.fn() }));

const { players, moves, channel } = caseReviewDemoState();
const story = buildChaseStory(moves, players, 'culprit', rulesFor(channel));
const onClose = vi.fn();
const WORLD = { chart: 'harry-potter', album: 'barbie', score: 'hunger-games' } as const;

function open(kind: KeepsakeKind, status: 'active' | 'finished' = 'finished') {
  if (!story) throw new Error('No story in the demo');
  useGameStateStore.setState({ status });
  return render(
    <KeepsakeDialog kind={kind} story={story} players={players} theme={getTheme(WORLD[kind])} onClose={onClose} />
  );
}
const save = () => act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Save the picture' })));

describe('KeepsakeDialog', () => {
  beforeEach(() => {
    installDialog();
    onClose.mockReset();
    vi.mocked(photograph)
      .mockReset()
      .mockResolvedValue(new Blob(['picture']));
    vi.mocked(savePicture).mockReset().mockResolvedValue('saved');
  });
  afterEach(cleanup);

  it('keepsake_whileTheGameIsOn_givesNothingAway', () => {
    expect(open('chart', 'active').container.innerHTML).toBe('');
  });

  it('keepsake_asAStarChart_namesTheConstellationAndTheEnding', () => {
    open('chart');
    expect(screen.getByRole('dialog', { name: 'Star chart' })).toBeTruthy();
    expect(
      screen.getByRole('img', { name: /^The \w+ \w+: .* 24 rounds · .* never caught · \d+ \w+ \d{4}\.$/ })
    ).toBeTruthy();
    expect(screen.getByText(/Gone$/)).toBeTruthy();
  });

  it('keepsake_asAnAlbum_readsOutWhatWasCollected', () => {
    open('album');
    expect(
      screen.getByRole('img', { name: /^Dazzle’s sticker album, \d+ of 12: .*Got away!, Dazzle\.$/ })
    ).toBeTruthy();
  });

  it('keepsake_asAScorecard_readsOutTheScoreAndNamesThreeJudges', () => {
    open('score');
    expect(screen.getByRole('dialog', { name: 'Gamemakers’ scorecard' })).toBeTruthy();
    const card = screen.getByRole('img', {
      name: /^The Gamemakers give Snow \d+ out of 12\. .* never caught · \d+ \w+ \d{4}\.$/,
    });
    expect(card.textContent).toContain('President of Panem, at large');
    for (const judge of ['Seneca', 'Effie', 'Claudius']) expect(card.textContent).toContain(judge);
    expect(card.textContent).not.toMatch(/[{}]|undefined/);
  });

  it('keepsake_asAScorecard_savesUnderItsOwnName', async () => {
    open('score');
    await save();
    expect(savePicture).toHaveBeenCalledWith(expect.any(Blob), 'scorecard.png', { title: 'Gamemakers’ scorecard' });
  });

  it('keepsake_saved_handsOverThePictureOfThatPage', async () => {
    open('album');
    await save();
    expect(vi.mocked(photograph).mock.calls[0][0]).toBe(screen.getByRole('img', { name: /sticker album/ }));
    expect(savePicture).toHaveBeenCalledWith(expect.any(Blob), 'sticker-album.png', { title: 'Sticker album' });
    expect(screen.getByRole('status').textContent).toBe('Picture saved');
  });

  it('keepsake_whenThePictureFails_saysSoAndCanTryAgain', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.mocked(photograph).mockRejectedValueOnce(new Error('no canvas'));
    open('chart');
    await save();
    expect(screen.getByRole('status').textContent).toBe('Could not save the picture');
    await save();
    expect(screen.getByRole('status').textContent).toBe('Picture saved');
  });

  it('keepsake_closed_tellsTheEnding', () => {
    open('chart');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
