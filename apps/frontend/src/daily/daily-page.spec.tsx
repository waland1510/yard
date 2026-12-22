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

  it('dailyPage_onOpen_showsTheTrailAndFirstWitness', () => {
    openCase();
    expect(screen.getByRole('heading').textContent).toBe('Where is Mr. X?');
    expect(screen.getAllByRole('button', { name: /^Ticket/ })).toHaveLength(file.tickets.length);
    expect(screen.getByText(`“${file.witnesses[0].says}”`)).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Pick a lit lamp' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('dailyPage_onMiss_saysHowFarAndBringsAnotherWitness', () => {
    openCase();
    raid(miss);
    expect(screen.getByText(/was empty\. He’s/)).toBeTruthy();
    expect(screen.getByText(`“${file.witnesses[1].says}”`)).toBeTruthy();
    expect(screen.getByText(/4 raids left/)).toBeTruthy();
  });

  it('dailyPage_onCatch_playsTheFilmThenTheVerdict', async () => {
    openCase();
    await act(async () => raid(file.hideout));
    fireEvent.click(await screen.findByRole('button', { name: /^Film/ }));
    expect(screen.getByRole('heading').textContent).toBe('Got him in 1');
    expect(screen.getByRole('button', { name: 'Share your result' })).toBeTruthy();
  });
});
