import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { missionsOf } from '../core/season-missions';
import { useCareerStore } from '../stores/career-store';
import { useRunnerStore } from '../stores/runner-store';
import { useSeasonStore } from '../stores/season-store';
import { installDialog } from '../test/dialog';
import { SeasonShelf } from './seal-shelf';
import { SeasonCard } from './season-card';

const [LONDON, TORONTO] = missionsOf('winter');
const button = () => screen.queryByRole('button', { name: /^Winter is here/ });

describe('SeasonCard', () => {
  const onPlay = vi.fn();
  const show = () => render(<SeasonCard onPlay={onPlay} />);

  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(2026, 11, 25, 12) });
    onPlay.mockReset();
    installDialog();
    window.localStorage.clear();
    useSeasonStore.setState({ runs: {}, games: [] });
    useCareerStore.setState({ games: [] });
    useRunnerStore.setState({ lastUsername: 'Val' });
  });
  afterEach(() => vi.useRealTimers());

  it('seasonCard_forANewcomer_waitsUntilTheyHavePlayed', () => {
    useRunnerStore.setState({ lastUsername: '' });
    show();
    expect(button()).toBeNull();
  });

  it('seasonCard_betweenSeasons_isNotThere', () => {
    vi.setSystemTime(new Date(2027, 1, 1, 0, 1));
    show();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('seasonCard_opened_showsBothMissionsAndWhatTheyGive', () => {
    show();
    expect(button()?.textContent).toContain('38 days left');
    fireEvent.click(button() as HTMLElement);
    const [london, toronto] = screen.getAllByRole('listitem');
    expect(within(london).getByText(LONDON.task)).toBeTruthy();
    expect(within(london).getByText('Disguise: Snowman')).toBeTruthy();
    expect(within(toronto).getByText(TORONTO.task)).toBeTruthy();
    expect(within(toronto).getByText('Disguise: Four Coats')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Put the letter away' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('seasonCard_playingAMission_opensItsWorldForAFullGame', () => {
    show();
    fireEvent.click(button() as HTMLElement);
    fireEvent.click(screen.getByRole('button', { name: `Play: ${LONDON.name}` }));
    fireEvent.click(screen.getByRole('button', { name: `Play: ${TORONTO.name}` }));
    expect(onPlay.mock.calls.map(([, ...rest]) => rest)).toEqual([
      ['classic', 'full'],
      ['toronto', 'full'],
    ]);
  });

  it('seasonCard_withOneDone_offersOnlyTheOther', () => {
    useSeasonStore.setState({ runs: { 'winter-2026': { classic: 'real1' } } });
    show();
    fireEvent.click(button() as HTMLElement);
    expect(screen.getAllByRole('button', { name: /^Play/ })).toHaveLength(1);
    expect(within(screen.getAllByRole('listitem')[0]).getByText(LONDON.praise)).toBeTruthy();
  });

  it('seasonCard_doneLastYear_startsAfresh', () => {
    useSeasonStore.setState({ runs: { 'winter-2025': { classic: 'real1', toronto: 'real2' } } });
    show();
    fireEvent.click(button() as HTMLElement);
    expect(screen.getAllByRole('button', { name: /^Play/ })).toHaveLength(2);
  });

  it('seasonCard_whenItsLastDayEnds_goesAway', () => {
    vi.setSystemTime(new Date(2027, 0, 31, 23, 59));
    show();
    expect(button()?.textContent).toContain('Last day');
    vi.setSystemTime(new Date(2027, 1, 1, 0, 1));
    act(() => void vi.advanceTimersByTime(31_000));
    expect(button()).toBeNull();
  });
});

describe('SeasonShelf', () => {
  const BOTH = { classic: 'real1', toronto: 'real2' };
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(2027, 2, 25, 12), toFake: ['Date'] });
  });
  afterEach(() => vi.useRealTimers());

  it('seasonShelf_withLastWinterSealed_showsItsYearBesideTheOneToEarn', () => {
    useSeasonStore.setState({ runs: { 'winter-2026': BOTH } });
    render(<SeasonShelf />);
    expect(screen.getByRole('heading').textContent).toBe('Season seals: 1');
    const [waiting, earned] = screen.getAllByRole('listitem');
    expect(waiting.textContent).toContain('The Blossom');
    expect(earned.textContent).toContain('The SnowflakeWinter 2026');
  });

  it('seasonShelf_betweenSeasonsWithNothingEarned_isNotThere', () => {
    vi.setSystemTime(new Date(2027, 4, 5, 12));
    useSeasonStore.setState({ runs: { 'winter-2026': { classic: 'real1' } } });
    render(<SeasonShelf />);
    expect(screen.queryByRole('heading')).toBeNull();
  });
});
