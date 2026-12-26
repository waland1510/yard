import { act, render, screen, within } from '@testing-library/react';
import type { RoleType } from '@yard/shared-utils';
import { getawayDemoState } from '../core/getaway-demo';
import { useCareerStore } from '../stores/career-store';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { useSeasonStore } from '../stores/season-store';
import { openFrontPage, renderFrontPage, seeTheLastMove } from '../test/end-screen';
import { installMatchMedia } from '../test/match-media';
import { VictoryOverlay } from './victory-overlay';

vi.mock('react-router-dom', () => ({ useNavigate: () => vi.fn() }));
vi.mock('./front-page', () => ({ paintFrontPage: vi.fn() }));

const news = () => screen.queryByRole('region', { name: 'The season’s mission' });
const runs = () => useSeasonStore.getState().runs;

/** The demo's Mr. X gets away after stopping at Tower Hill and St Paul's, which is all London's autumn asks for. */
function play(channel: string, status: 'active' | 'finished', theme = 'classic', role: RoleType = 'culprit') {
  const over = { ...getawayDemoState(), theme };
  const fresh = { ...over, moves: [], players: over.players.map((player) => ({ ...player, taxiTickets: 9 })) };
  act(() => {
    if (status === 'active') useGameStateStore.getState().reset();
    useGameStateStore.getState().applyServerState({ ...(status === 'active' ? fresh : over), channel, status });
    useRunnerStore.setState({ myRole: role, myName: 'Val' });
  });
}
function finish(channel: string, theme?: string, role?: RoleType) {
  act(() => useGameStateStore.getState().reset());
  play(channel, 'finished', theme, role);
  return renderFrontPage();
}

describe('SeasonDone', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(2027, 10, 6, 23, 50), toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    installMatchMedia(true);
    window.localStorage.clear();
    useCareerStore.setState({ games: [] });
    useSeasonStore.setState({ runs: {}, games: [] });
  });
  afterEach(() => vi.useRealTimers());

  it('seasonDone_afterTheMission_saysSoAndOpensTheDisguise', () => {
    finish('real1');
    const region = within(news() as HTMLElement);
    expect(region.getByText('The Ghost Walk')).toBeTruthy();
    expect(region.getByText(/One more in the other city/)).toBeTruthy();
    expect(screen.getByText(/Hotel Ghost/)).toBeTruthy();
    expect(runs()).toEqual({ 'autumn-2027': { classic: 'real1' } });
  });

  it('seasonDone_withTheOtherWorldDone_givesTheSeal', () => {
    useSeasonStore.setState({ runs: { 'autumn-2027': { toronto: 'real0' } } });
    finish('real1');
    expect(within(news() as HTMLElement).getByText(/The Maple Leaf/)).toBeTruthy();
  });

  it('seasonDone_shownAgain_repeatsTheNewsAndTheDisguise', () => {
    finish('real1').unmount();
    finish('real1');
    expect(news()).toBeTruthy();
    expect(screen.getByText(/Hotel Ghost/)).toBeTruthy();
  });

  it('seasonDone_inALaterYear_doesNotOpenTheDisguiseTwice', () => {
    useSeasonStore.setState({ runs: { 'autumn-2026': { classic: 'real0' } } });
    finish('real1');
    expect(news()).toBeTruthy();
    expect(screen.queryByText(/Hotel Ghost/)).toBeNull();
  });

  it('seasonDone_whenAnotherGameAlreadyDidIt_saysNothing', () => {
    finish('real1').unmount();
    finish('real2');
    expect(news()).toBeNull();
  });

  it.each([
    ['another world', 'barbie', 'culprit'],
    ['the side that lost', 'classic', 'detective1'],
  ] as const)('seasonDone_for %s_saysNothing', (_, theme, role) => {
    finish('real1', theme, role);
    expect(news()).toBeNull();
    expect(runs()).toEqual({});
  });

  it('seasonDone_forAGameBegunOnTheLastEvening_stillCounts', async () => {
    play('real1', 'active');
    render(<VictoryOverlay />);
    vi.setSystemTime(new Date(2027, 10, 7, 0, 10));
    play('real1', 'finished');
    await seeTheLastMove();
    openFrontPage();
    expect(news()).toBeTruthy();
    expect(runs()).toEqual({ 'autumn-2027': { classic: 'real1' } });
  });

  it('seasonDone_betweenSeasons_saysNothing', () => {
    vi.setSystemTime(new Date(2027, 4, 5, 12));
    finish('real1');
    expect(news()).toBeNull();
  });

  it('seasonDone_onADemoGame_isShownButNotSaved', () => {
    finish('mock-getaway');
    expect(news()).toBeTruthy();
    expect(window.localStorage.getItem('yard-seasons')).toBeNull();
  });
});
