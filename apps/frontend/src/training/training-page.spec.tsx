// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { notifications } from '../core/notification-service';
import { RulesButton } from '../hud/rules-panel';
import { wording } from '../i18n/wording';
import { createGame, updatePlayer } from '../net/rest-client';
import { useRunnerStore } from '../stores/runner-store';
import { installDialog } from '../test/dialog';
import { installMatchMedia } from '../test/match-media';
import { FirstCaseLink } from './first-case-link';
import { closeFirstCase, hasClosedFirstCase, isNewcomer } from './first-case-record';
import { FirstGameTips } from './first-game-tips';
import { TrainingPage } from './training-page';

const navigate = vi.fn();
vi.mock('react-router-dom', async (original) => ({ ...(await original<object>()), useNavigate: () => navigate }));
vi.mock('../net/rest-client', () => ({
  isServerAwake: vi.fn().mockResolvedValue(true),
  createGame: vi.fn().mockResolvedValue({
    channel: 'abc123',
    players: [
      { id: 1, role: 'detective1' },
      { id: 6, role: 'culprit' },
    ],
  }),
  makeMockChannel: () => 'mock-test',
  recordVisit: vi.fn(),
  updatePlayer: vi.fn().mockResolvedValue(true),
}));

const button = (name: RegExp | string) => screen.getByRole('button', { name });
const click = (name: RegExp | string) => fireEvent.click(button(name));
const wait = () => act(() => vi.advanceTimersByTime(6000));

const t = wording().training;
const open = () =>
  render(
    <MemoryRouter>
      <TrainingPage />
    </MemoryRouter>
  );
const complete = () => {
  for (const action of [t.chase, t.clue, t.arrest]) {
    click(action.action);
    wait();
  }
};

describe('TrainingPage', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    window.localStorage.clear();
    installMatchMedia();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('firstGameTips_onTheFirstThreeTurns_showsEachHintOnceAndClearsItAfterMoving', () => {
    const { rerender } = render(<FirstGameTips ready={false} turn={0} />);
    wait();
    expect(notifications.list()).toHaveLength(0);
    for (const [turn, message] of t.tips.entries()) {
      rerender(<FirstGameTips ready turn={turn} />);
      wait();
      expect(notifications.list().map((notice) => notice.message)).toEqual([message]);
      rerender(<FirstGameTips ready={false} turn={turn} />);
      expect(notifications.list()).toHaveLength(0);
      rerender(<FirstGameTips ready turn={turn} />);
      wait();
      expect(notifications.list()).toHaveLength(0);
    }
    rerender(<FirstGameTips ready turn={3} />);
    wait();
    expect(notifications.list()).toHaveLength(0);
  });

  it('trainingPage_threeActions_closesTheCaseAndRemembersIt', () => {
    open();
    expect(screen.getByRole('heading').textContent).toBe('The Chase');
    click('Follow by taxi');
    wait();
    expect(screen.getByRole('heading').textContent).toBe('The Clue');
    expect(document.querySelectorAll('.case-glow')).toHaveLength(3);
    expect(document.querySelector('.case-ticket')?.textContent).toContain('115 → ?');
    click('Send the squad');
    act(() => vi.advanceTimersByTime(1500));
    expect(document.querySelectorAll('.case-glow')).toHaveLength(2);
    wait();
    expect(screen.getByRole('heading').textContent).toBe('The Arrest');
    expect(document.querySelectorAll('.case-glow')).toHaveLength(1);
    expect(document.querySelector('.case-ticket')?.textContent).toContain('115 → 102');
    expect(hasClosedFirstCase()).toBe(false);
    click('Buckingham Palace');
    wait();
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'You nicked him!' }));
    expect(hasClosedFirstCase()).toBe(true);
    click(t.ending.again);
    expect(button(t.chase.action)).toBeTruthy();
  });

  it('trainingPage_skipEveryFilm_neverLetsAnOldTimerChangeTheScene', () => {
    open();
    for (const step of [t.chase, t.clue, t.arrest]) {
      click(step.action);
      click(t.skipScene);
    }
    wait();
    expect(screen.getByRole('heading').textContent).toBe(t.ending.title);
  });
  it('trainingPage_reducedMotion_shortensTheWait', () => {
    installMatchMedia(true);
    open();
    click(t.chase.action);
    act(() => vi.advanceTimersByTime(350));
    expect(button(t.clue.action)).toBeTruthy();
  });
  it('trainingPage_optOut_stillOpensAnEasyGameWithoutTips', async () => {
    open();
    complete();
    fireEvent.click(screen.getByRole('checkbox'));
    await act(async () => click(/^Play a real game/));
    expect(navigate.mock.calls[0][0]).not.toContain('guide=');
    expect(createGame).toHaveBeenCalledWith(expect.objectContaining({ rookie: true }));
  });
  it.each([
    [/^Play a real game/, 'detective1', 6],
    [/^Be Mr\. X/, 'culprit', 1],
  ])('trainingPage_atTheEnd_opensARealGameInTheChosenSeat (%s)', async (choice, role, ai) => {
    open();
    complete();
    await act(async () => click(choice));
    expect(createGame).toHaveBeenCalledWith({
      theme: 'classic',
      withAI: true,
      length: 'quick',
      ...(role === 'detective1' && { rookie: true }),
    });
    expect(navigate.mock.calls[0][0].includes('guide=1')).toBe(role === 'detective1');
    expect(updatePlayer).toHaveBeenCalledTimes(1);
    expect(updatePlayer).toHaveBeenCalledWith(ai, expect.objectContaining({ isAI: true }));
    expect(navigate).toHaveBeenCalledWith(expect.stringContaining(`/game/abc123?role=${role}`));
  });
});

describe('FirstCaseLink', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useRunnerStore.setState({ lastUsername: '' });
  });

  it('firstCaseLink_forANewcomer_standsOutUntilTheyHavePlayed', () => {
    render(<FirstCaseLink onOpen={vi.fn()} />);
    expect(button(/^Never played/).getAttribute('data-fresh')).toBe('true');
    useRunnerStore.setState({ lastUsername: 'Rookie' });
    expect(isNewcomer()).toBe(false);
  });

  it('firstCaseLink_onceTheCaseIsClosed_stepsBackButStillOpens', () => {
    closeFirstCase();
    const onOpen = vi.fn();
    render(<FirstCaseLink onOpen={onOpen} />);
    click('Replay the training case');
    expect(onOpen).toHaveBeenCalledOnce();
  });
});

describe('RulesButton', () => {
  it('rulesPanel_whenOpened_offersTheFirstCase', () => {
    installDialog();
    render(
      <RulesButton
        themeId="classic"
        renderTrigger={(open) => (
          <button type="button" onClick={open}>
            Rules
          </button>
        )}
      />
    );
    click('Rules');
    expect(screen.getByRole('link', { name: /first case/ }).getAttribute('href')).toBe('/training');
  });
});
