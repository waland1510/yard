// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { dailyCase, possibleHideouts } from '../core/daily-case';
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
  fireEvent.change(screen.getByRole('combobox'), { target: { value: String(node) } });
  fireEvent.click(screen.getByRole('button', { name: `Raid ${nodeDisplayName(node)}` }));
};
const openCase = () =>
  render(
    <MemoryRouter initialEntries={['/daily?case=1']}>
      <DailyPage />
    </MemoryRouter>
  );

describe('DailyPage', () => {
  beforeEach(() => {
    window.localStorage.clear();
    installMatchMedia();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = vi.fn();
        disconnect = vi.fn();
      }
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
  const followTrail = () => {
    for (const _ of file.tickets) click(/^Follow the/);
  };
  const lampsLit = () => Number(screen.getByRole('img').getAttribute('aria-label')?.match(/\d+/)?.[0]);

  it('dailyPage_onOpen_waitsForThePlayerToFollowTheTickets', () => {
    openCase();
    expect(screen.getByRole('heading').textContent).toBe('Where is Mr. X?');
    expect(lampsLit()).toBe(1);
    expect(screen.queryByRole('combobox')).toBeNull();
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
    await act(async () => raid(file.hideout));
    fireEvent.click(await screen.findByRole('button', { name: /^Film/ }));
    expect(screen.getByRole('heading').textContent).toBe('Got him in 1');
    expect(screen.getByRole('button', { name: 'Share your result' })).toBeTruthy();
    click('Play another case');
    expect(screen.getByText('Practice case')).toBeTruthy();
    expect(screen.getByRole('heading').textContent).toBe('Where is Mr. X?');
  });
});
