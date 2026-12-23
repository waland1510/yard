import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { ordersFor } from '../core/weekly-orders';
import { useCareerStore } from '../stores/career-store';
import { useRunnerStore } from '../stores/runner-store';
import { useWeeklyStore } from '../stores/weekly-store';
import { installDialog } from '../test/dialog';
import { installMatchMedia } from '../test/match-media';
import { SealShelf } from './seal-shelf';
import { SealedOrders } from './sealed-orders';

const ORDERS = ordersFor(1);
const doneBy = (count: number) => ({
  1: { opened: true, done: Object.fromEntries(ORDERS.slice(0, count).map(({ id }) => [id, 'real1'])) },
});
const envelope = () => screen.getByRole('button', { name: /^Sealed orders/ });

describe('SealedOrders', () => {
  const onPlay = vi.fn();
  const show = () => render(<SealedOrders onPlay={onPlay} />);

  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(2026, 11, 23, 12) });
    onPlay.mockReset();
    installDialog();
    installMatchMedia(false);
    window.localStorage.clear();
    useWeeklyStore.setState({ weeks: {}, games: [] });
    useCareerStore.setState({ games: [] });
    useRunnerStore.setState({ lastUsername: 'Val' });
  });
  afterEach(() => vi.useRealTimers());

  it('sealedOrders_forANewcomer_waitUntilTheyHavePlayed', () => {
    useRunnerStore.setState({ lastUsername: '' });
    show();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('sealedOrders_onceTheSealIsBroken_showTheLetterAndStayOpen', () => {
    show();
    expect(envelope().textContent).toContain('New this week');
    fireEvent.click(envelope());
    fireEvent.click(screen.getByRole('button', { name: 'Break the seal' }));
    expect(screen.queryByRole('heading', { name: 'Your orders' })).toBeNull();
    act(() => void vi.advanceTimersByTime(2000));
    expect(screen.getByRole('heading', { name: 'Your orders' })).toBe(document.activeElement);
    for (const { task } of ORDERS) expect(screen.getByText(task)).toBeTruthy();
    expect(screen.getByText('5 days left')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Put the letter away' }));
    expect(envelope().textContent).toContain('0 of 3 done');
    fireEvent.click(envelope());
    expect(screen.getByRole('heading', { name: 'Your orders' })).toBeTruthy();
  });

  it('sealedOrders_withReducedMotion_openAtOnce', () => {
    installMatchMedia(true);
    show();
    fireEvent.click(envelope());
    fireEvent.click(screen.getByRole('button', { name: 'Break the seal' }));
    expect(screen.getByRole('heading', { name: 'Your orders' })).toBeTruthy();
  });

  it('sealedOrders_leftForLater_staySealed', () => {
    show();
    fireEvent.click(envelope());
    fireEvent.click(screen.getByRole('button', { name: 'Leave it for later' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(envelope().textContent).toContain('New this week');
  });

  it('sealedOrders_playingAnOrder_takesTheSideItAsksFor', () => {
    useWeeklyStore.setState({ weeks: doneBy(0) });
    show();
    fireEvent.click(envelope());
    fireEvent.click(screen.getByRole('button', { name: /^Play as Mr\. X/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Play as a detective/ }));
    expect(onPlay.mock.calls.map(([role]) => role)).toEqual(['culprit', 'detective1']);
  });

  it('sealedOrders_anOrderTooLongForAQuickGame_opensAFullOne', () => {
    installMatchMedia(true);
    let week = 1;
    while (!ordersFor(week).some(({ length }) => length === 'full')) week += 1;
    vi.setSystemTime(new Date(2026, 11, 23 + (week - 1) * 7, 12));
    show();
    fireEvent.click(envelope());
    fireEvent.click(screen.getByRole('button', { name: 'Break the seal' }));
    const line = screen.getByText(/^In a full game/).closest('li');
    if (!line) throw new Error('the order is not in the letter');
    fireEvent.click(within(line).getByRole('button', { name: /^Play/ }));
    expect(onPlay).toHaveBeenCalledWith('culprit', undefined, 'full');
  });

  it('sealedOrders_partlyDone_offerOnlyWhatIsLeft', () => {
    useWeeklyStore.setState({ weeks: doneBy(1) });
    show();
    expect(envelope().textContent).toContain('1 of 3 done');
    fireEvent.click(envelope());
    expect(screen.getAllByRole('button', { name: /^Play/ })).toHaveLength(2);
    expect(within(screen.getAllByRole('listitem')[0]).getByText(ORDERS[0].praise)).toBeTruthy();
  });

  it('sealedOrders_allDone_giveTheSealAndSomethingToShare', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { ...window.navigator, share: undefined, clipboard: { writeText } });
    useWeeklyStore.setState({ weeks: doneBy(3) });
    show();
    expect(envelope().textContent).toContain('All done');
    fireEvent.click(envelope());
    expect(screen.getByText('The Umbrella')).toBeTruthy();
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Share your seal' })));
    expect(writeText.mock.calls[0][0]).toContain(window.location.origin);
    expect(screen.getByRole('status').textContent).toContain('Copied');
    vi.unstubAllGlobals();
  });

  it('sealedOrders_whenMondayComes_arriveSealedAgain', () => {
    useWeeklyStore.setState({ weeks: doneBy(3) });
    show();
    vi.setSystemTime(new Date(2026, 11, 28, 0, 1));
    act(() => void vi.advanceTimersByTime(31_000));
    expect(envelope().textContent).toContain('New this week');
  });
});

describe('SealShelf', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(2027, 0, 5, 12), toFake: ['Date'] });
  });
  afterEach(() => vi.useRealTimers());

  it('sealShelf_withOneWeekFinished_showsItBesideTheOneToEarn', () => {
    useWeeklyStore.setState({ weeks: doneBy(3) });
    render(<SealShelf />);
    expect(screen.getByRole('heading').textContent).toContain('1');
    const [waiting, earned] = screen.getAllByRole('listitem');
    expect(waiting.textContent).toContain('to earn it');
    expect(earned.textContent).toContain('Week 1');
  });
});
