import { act, render, screen, within } from '@testing-library/react';
import type { RoleType } from '@yard/shared-utils';
import { getawayDemoState } from '../core/getaway-demo';
import { ordersFor } from '../core/weekly-orders';
import { useCallingCardStore } from '../stores/calling-card-store';
import { useCareerStore } from '../stores/career-store';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { useWeeklyStore, weekFile } from '../stores/weekly-store';
import { openFrontPage, renderFrontPage, seeTheLastMove } from '../test/end-screen';
import { installMatchMedia } from '../test/match-media';
import { VictoryOverlay } from './victory-overlay';

vi.mock('react-router-dom', () => ({ useNavigate: () => vi.fn() }));
vi.mock('./front-page', () => ({ paintFrontPage: vi.fn() }));

const ORDERS = ordersFor(1);
const doneIn = (week: number) => weekFile(useWeeklyStore.getState(), week).done;
const news = () => screen.queryByRole('region', { name: 'Sealed orders' });

function play(channel: string, status: 'active' | 'finished', role: RoleType = 'culprit') {
  const over = getawayDemoState();
  const fresh = { ...over, moves: [], players: over.players.map((player) => ({ ...player, taxiTickets: 9 })) };
  act(() => {
    if (status === 'active') useGameStateStore.getState().reset();
    useGameStateStore.getState().applyServerState({ ...(status === 'active' ? fresh : over), channel, status });
    useRunnerStore.setState({ myRole: role, myName: 'Val' });
  });
}
function finish(channel: string, role?: RoleType) {
  act(() => useGameStateStore.getState().reset());
  play(channel, 'finished', role);
  return renderFrontPage();
}

describe('OrderComplete', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(2026, 11, 27, 23, 50), toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    installMatchMedia(true);
    window.localStorage.clear();
    useCareerStore.setState({ games: [] });
    useWeeklyStore.setState({ weeks: {}, games: [] });
    useCallingCardStore.setState({ channel: null, left: null, armed: null, found: [] });
  });
  afterEach(() => vi.useRealTimers());

  it('orderComplete_afterSeenAtWestminsterAndAway_stampsTheOrder', () => {
    finish('real1');
    const region = within(news() as HTMLElement);
    expect(region.getByText('Smile, Please')).toBeTruthy();
    expect(region.getByText('1 of 3 orders done')).toBeTruthy();
    expect(doneIn(1)).toEqual({ 'smile-please': 'real1' });
  });

  it('orderComplete_onTheLastOfThree_namesTheSealAndOffersToShare', () => {
    useWeeklyStore.setState({
      weeks: { 1: { opened: true, done: { [ORDERS[1].id]: 'real0', [ORDERS[2].id]: 'real0' } } },
    });
    finish('real1');
    expect(screen.getByText('3 of 3 orders done')).toBeTruthy();
    expect(screen.getByText(/The Umbrella/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Share your seal' })).toBeTruthy();
  });

  it('orderComplete_shownAgain_repeatsTheNewsButCountsOnce', () => {
    finish('real1').unmount();
    finish('real1');
    expect(screen.getByText('1 of 3 orders done')).toBeTruthy();
    expect(doneIn(1)).toEqual({ 'smile-please': 'real1' });
  });

  it('orderComplete_whenAnotherGameAlreadyDidIt_saysNothing', () => {
    finish('real1').unmount();
    finish('real2');
    expect(news()).toBeNull();
  });

  it('orderComplete_forAGameFiledBeforeThisWeek_countsNothing', () => {
    const record = { channel: 'real1', side: 'fugitive', won: true, rounds: 24, points: 100 };
    window.localStorage.setItem('yard-career', JSON.stringify([record]));
    finish('real1');
    expect(news()).toBeNull();
    expect(doneIn(1)).toEqual({});
  });

  it('orderComplete_onADemoGame_isShownButNotSaved', () => {
    finish('mock-getaway');
    expect(news()).toBeTruthy();
    expect(window.localStorage.getItem('yard-weekly-orders')).toBeNull();
  });

  it('orderComplete_forTheSideThatLost_saysNothing', () => {
    finish('real1', 'detective1');
    expect(news()).toBeNull();
  });

  it('orderComplete_forAGameBegunOnSunday_countsForThatWeek', async () => {
    play('real1', 'active');
    const { unmount } = render(<VictoryOverlay />);
    vi.setSystemTime(new Date(2026, 11, 28, 0, 10));
    play('real1', 'finished');
    await seeTheLastMove();
    openFrontPage();
    expect(news()).toBeTruthy();
    expect(Object.keys(doneIn(1))).toEqual(['smile-please']);
    expect(doneIn(2)).toEqual({});
    unmount();
  });

  it('orderComplete_withCardsFoundDuringTheGame_remembersThemForTheEnd', async () => {
    vi.setSystemTime(new Date(2027, 0, 12, 12));
    play('real1', 'active');
    render(<VictoryOverlay />);
    act(() => {
      const cards = useCallingCardStore.getState();
      cards.enter('real1');
      cards.deal(0);
      for (const node of [34, 46]) {
        cards.discover({ text: 'Boo', node, round: 2, finder: 'detective1' });
        cards.dismiss();
      }
    });
    play('real1', 'finished');
    await seeTheLastMove();
    openFrontPage();
    expect(screen.getByText('Yours Sincerely')).toBeTruthy();
    expect(Object.keys(doneIn(4))).toEqual(['yours-sincerely']);
  });
});
