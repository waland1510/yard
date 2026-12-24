// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { dailyCase, possibleHideouts } from '../core/daily-case';
import { verdictLine } from '../core/daily-verdict';
import { nodeDisplayName } from '../core/map-data';
import { installMatchMedia } from '../test/match-media';
import { DailyPage } from './daily-page';

vi.mock('../hud/sighting-film', () => ({
  SightingFilm: ({ headline, onDone }: { headline: string; onDone: () => void }) => (
    <button type="button" onClick={onDone}>
      Film: {headline}
    </button>
  ),
}));

const file = dailyCase(1);
const [miss] = [...possibleHideouts(file, [])].filter((node) => node !== file.hideout);
const raid = (node: number) => {
  fireEvent.change(screen.getByRole('combobox', { name: /^Choose a stop/ }), { target: { value: String(node) } });
  fireEvent.click(screen.getByRole('button', { name: `Raid ${nodeDisplayName(node, 'classic')}` }));
};
const openCase = (at = '/daily?case=1') =>
  render(
    <MemoryRouter initialEntries={[at]}>
      <DailyPage />
    </MemoryRouter>
  );

describe('DailyPage', () => {
  beforeEach(() => {
    window.localStorage.clear();
    installMatchMedia();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done) => done(new Blob(['picture'])));
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:picture', revokeObjectURL: vi.fn() }));
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = vi.fn();
        disconnect = vi.fn();
      }
    );
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
  const followTrail = () => {
    for (const _ of file.tickets) click(/^Follow the/);
  };
  const lampsLit = () => Number(screen.getByRole('img').getAttribute('aria-label')?.match(/\d+/)?.[0]);

  it('dailyPage_onOpen_waitsForThePlayerToFollowTheTickets', () => {
    openCase();
    expect(screen.getByRole('heading').textContent).toBe('Where is Mr. X?');
    expect(lampsLit()).toBe(1);
    expect(screen.queryByRole('combobox', { name: /^Choose a stop/ })).toBeNull();
    followTrail();
    expect(lampsLit()).toBe(possibleHideouts(file, []).size);
    expect(screen.getByRole('button', { name: 'Question a witness' })).toBeTruthy();
  });

  it('dailyPage_onWitness_putsOutTheLampsThatDoNotFit', () => {
    openCase();
    followTrail();
    click('Question a witness');
    const fitting = [...possibleHideouts(file, [])].filter(file.witnesses[0].fits).length;
    expect(screen.getByText(`“${file.witnesses[0].says}”`)).toBeTruthy();
    expect(lampsLit()).toBe(fitting);
    expect((screen.getByRole('button', { name: /^Tap a lit lamp/ }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('dailyPage_onMiss_saysHowFarAndOffersAnotherWitness', () => {
    openCase();
    followTrail();
    raid(miss);
    expect(screen.getByText(/was empty\. He’s/)).toBeTruthy();
    expect(screen.getByText(/2 raids left/)).toBeTruthy();
    click('Question a witness');
    click('Question another witness');
    expect(screen.getByText(`“${file.witnesses[1].says}”`)).toBeTruthy();
  });

  it('dailyPage_onCatch_playsTheFilmThenTheVerdict', async () => {
    openCase();
    followTrail();
    const panel = screen.getByRole('region', { name: 'Case file' });
    panel.scrollTop = 300;
    await act(async () => raid(file.hideout));
    fireEvent.click(await screen.findByRole('button', { name: /^Film/ }));
    expect(screen.getByRole('heading').textContent).toBe('Got him in 1');
    expect(panel.scrollTop).toBe(0);
    expect(screen.getByRole('button', { name: 'Share your result' })).toBeTruthy();
    click('Play another case');
    expect(screen.getByText('Practice case')).toBeTruthy();
    expect(screen.getByRole('heading').textContent).toBe('Where is Mr. X?');
  });

  const fileCase = (raids: number[]) =>
    window.localStorage.setItem(
      'yard-daily-casebook',
      JSON.stringify({ files: { 1: { caught: raids.includes(file.hideout), raids, late: true } }, unfiledTo: 0 })
    );

  it('dailyPage_filedCase_opensOnItsVerdictWithTheWittyLine', () => {
    fileCase([miss, file.hideout]);
    openCase();
    expect(screen.getByRole('heading').textContent).toBe('Got him in 2');
    expect(screen.getByText(verdictLine(1, true, 2))).toBeTruthy();
    expect(screen.queryByRole('combobox', { name: /^Choose a stop/ })).toBeNull();
  });

  it('dailyPage_pictureOnAPhone_opensTheShareMenuWithTheFile', async () => {
    installMatchMedia(true);
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { ...navigator, share, canShare: () => true });
    fileCase([file.hideout]);
    openCase();
    await act(async () => click('Share the picture'));
    const [{ files, text }] = share.mock.calls[0];
    expect(files[0]).toMatchObject({ name: 'daily-mr-x-1.png', type: 'image/png' });
    expect(text).toContain('/daily?case=1');
  });

  it('dailyPage_pictureWithoutAShareMenu_isDownloaded', async () => {
    const saved: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      saved.push(this.download);
    });
    fileCase([file.hideout]);
    openCase();
    await act(async () => click('Save the picture'));
    expect(saved).toEqual(['daily-mr-x-1.png']);
    expect(screen.getByText(/^Picture saved/)).toBeTruthy();
  });

  it('casebook_onUnsolvedPastDay_opensThatCase', () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 23, 12), toFake: ['Date'] });
    fileCase([miss, file.hideout]);
    openCase('/daily?casebook');
    expect(screen.getByRole('link', { name: /^Case 1, Monday.*: caught in 2 raids\.$/ })).toBeTruthy();
    expect(screen.getByRole('link', { name: /^Case 3, .*: open\. Play it$/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('link', { name: /^Case 2, .*: unsolved\. Play it$/ }));
    expect(screen.getByText('Case No. 2')).toBeTruthy();
    expect(screen.getByRole('heading').textContent).toBe('Where is Mr. X?');
  });

  it('casebook_withDamagedSaves_stillOpens', () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 23, 12), toFake: ['Date'] });
    window.localStorage.setItem('yard-daily-casebook', '{"files":[null,7],"unfiledTo":{}}');
    window.localStorage.setItem('yard-daily-mr-x', '{"raids":{},"streak":"long","caseNumber":1e99}');
    openCase('/daily?casebook');
    expect(screen.getByRole('heading', { name: 'Casebook' })).toBeTruthy();
    expect(screen.getAllByRole('link', { name: /^Case \d/ })).toHaveLength(3);
  });
});
