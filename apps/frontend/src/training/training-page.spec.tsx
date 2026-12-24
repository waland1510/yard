// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { RulesButton } from '../hud/rules-panel';
import { createGame, updatePlayer } from '../net/rest-client';
import { useRunnerStore } from '../stores/runner-store';
import { installDialog } from '../test/dialog';
import { installMatchMedia } from '../test/match-media';
import { BRIEFING, PRAISE, TIP_OFFS } from './chief-lines';
import { FirstCaseLink } from './first-case-link';
import { closeFirstCase, hasClosedFirstCase, isNewcomer } from './first-case-record';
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
const says = () => screen.getByRole('status').textContent;
const lampsLit = () =>
  Number(
    screen
      .getByRole('group')
      .getAttribute('aria-label')
      ?.match(/(\d+) lamps/)?.[1]
  );

const open = () => {
  render(
    <MemoryRouter>
      <TrainingPage />
    </MemoryRouter>
  );
  click('Report for duty');
};
const ANSWERS = [
  /^Taxi or Bus to Cliffhanger Hill #23$/,
  /^Piccadilly/,
  /to Oxford Circus/,
  /to Piccadilly/,
  /to Doily Street #78/,
];
const playTo = (answers: readonly RegExp[]) => {
  for (const answer of answers) {
    click(answer);
    wait();
  }
};

describe('TrainingPage', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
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
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('trainingPage_playedByKeyboard_reachesTheArrestAndRemembersIt', () => {
    open();
    for (const [i, answer] of ANSWERS.entries()) {
      if (i === 1) click(answer);
      else fireEvent.keyDown(button(answer), { key: 'Enter' });
      wait();
    }
    expect(says()).toBe(BRIEFING.arrest.says);
    expect(hasClosedFirstCase()).toBe(false);
    fireEvent.keyDown(button(/to King’s Cross/), { key: ' ' });
    wait();
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'You nicked him!' }));
    expect(hasClosedFirstCase()).toBe(true);
  });

  it('trainingPage_onWrongMoves_nudgesThenPointsToTheAnswerAndStaysPlayable', () => {
    open();
    click(/to Overdue Book Row #4$/);
    expect(says()).not.toContain('ring round');
    click(/^Bus to Encore Street #52$/);
    expect(says()).toContain('ring round stop 23');
    click(ANSWERS[0]);
    expect(says()).toBe(PRAISE.taxi);
    expect(screen.queryByRole('button', { name: / to / })).toBeNull();
    wait();
    expect(says()).toBe(BRIEFING.tip.says);
  });

  it('trainingPage_onTheRightTip_lightsEveryLampThatFits', () => {
    open();
    playTo(ANSWERS.slice(0, 1));
    click(/^Camden Market/);
    expect(says()).toBe(TIP_OFFS[14].nudge);
    expect(lampsLit()).toBe(0);
    playTo(ANSWERS.slice(1, 2));
    expect(lampsLit()).toBe(6);
    expect(says()).toBe(BRIEFING.bus.says);
  });

  it.each([
    [/^Play a real game/, 'detective1', 6],
    [/^Be Mr\. X/, 'culprit', 1],
  ])('trainingPage_atTheEnd_opensARealGameInTheChosenSeat (%s)', async (choice, role, ai) => {
    open();
    playTo([...ANSWERS, /to King’s Cross/]);
    await act(async () => click(choice));
    expect(createGame).toHaveBeenCalledWith({ theme: 'classic', withAI: true, length: 'quick' });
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
