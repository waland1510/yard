import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type { RoleType } from '@yard/shared-utils';
import { SEATS } from '../core/challenge';
import { getawayDemoState } from '../core/getaway-demo';
import type { ThemeName } from '../core/theme-registry';
import { useCareerStore } from '../stores/career-store';
import { gameNote, noteGame } from '../stores/challenge-store';
import { useGameStateStore } from '../stores/game-state-store';
import { useMedalStore } from '../stores/medal-store';
import { useRunnerStore } from '../stores/runner-store';
import { corneredGame } from '../test/cornered-game';
import { installMatchMedia } from '../test/match-media';
import { VictoryOverlay } from './victory-overlay';

const navigate = vi.fn();
vi.mock('react-router-dom', () => ({ useNavigate: () => navigate }));
vi.mock('./front-page', () => ({ paintFrontPage: vi.fn() }));

const savedGames = () => JSON.parse(window.localStorage.getItem('yard-career') ?? '[]');

function finish(channel: string, role: RoleType, theme: ThemeName = 'classic') {
  act(() => {
    useGameStateStore.getState().reset();
    useGameStateStore.getState().applyServerState({ ...getawayDemoState(), channel, theme });
    useRunnerStore.setState({ myRole: role, myName: 'Val' });
  });
  return render(<VictoryOverlay />);
}

describe('VictoryOverlay career', () => {
  beforeEach(() => {
    installMatchMedia(true);
    window.localStorage.clear();
    useCareerStore.setState({ games: [] });
    useMedalStore.setState({ won: [] });
  });

  it('victoryOverlay_onAPromotionAsTheFugitive_showsThePosterAndItsReward', () => {
    finish('real1', 'culprit');
    const promotion = within(screen.getByRole('region', { name: 'Promotion' }));
    expect(promotion.getByText('Fare Dodger')).toBeTruthy();
    expect(promotion.getAllByText('£50').length).toBeGreaterThan(0);
    expect(savedGames()).toHaveLength(1);
  });

  it('victoryOverlay_whenAGameLiftsADetective_stampsTheWarrantCard', () => {
    finish('real1', 'detective4').unmount();
    finish('real2', 'detective4');
    const promotion = within(screen.getByRole('region', { name: 'Promotion' }));
    expect(promotion.getByText('Detective Constable')).toBeTruthy();
    expect(promotion.getByText('Val')).toBeTruthy();
    expect(promotion.getByText('Promoted')).toBeTruthy();
  });

  it('victoryOverlay_withoutAPromotion_showsTheWayToTheNextRank', () => {
    finish('real1', 'detective4');
    const career = within(screen.getByRole('region', { name: 'Your career' }));
    expect(career.getByText('Constable')).toBeTruthy();
    expect(career.getByText(/to Detective Constable$/)).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Promotion' })).toBeNull();
  });

  it('victoryOverlay_shownAgainForTheSameGame_repeatsThePromotionButCountsOnce', () => {
    finish('real1', 'culprit').unmount();
    const once = savedGames();
    finish('real1', 'culprit');
    expect(screen.getByText('Fare Dodger')).toBeTruthy();
    expect(savedGames()).toEqual(once);
  });

  it('victoryOverlay_onADemoGame_showsTheResultButSavesNothing', () => {
    finish('mock-getaway', 'culprit');
    expect(screen.getByText('Fare Dodger')).toBeTruthy();
    expect(window.localStorage.getItem('yard-career')).toBeNull();
    expect(window.localStorage.getItem('yard-medals')).toBeNull();
    expect(useCareerStore.getState().games).toEqual([]);
  });

  it('victoryOverlay_withDamagedCareerData_stillShowsTheEnding', () => {
    window.localStorage.setItem('yard-career', '{"broken"');
    finish('real1', 'culprit');
    expect(screen.getByText('Fare Dodger')).toBeTruthy();
    expect(savedGames()).toHaveLength(1);
  });

  it('victoryOverlay_inAnotherWorld_usesItsOwnTitles', () => {
    finish('real1', 'culprit', 'harry-potter');
    expect(screen.getByText('Broom Thief')).toBeTruthy();
    expect(screen.getAllByText('50 Galleons').length).toBeGreaterThan(0);
  });
});

describe('VictoryOverlay when Mr. X is cornered', () => {
  const corner = (channel: string, role: RoleType, still = true) => {
    installMatchMedia(still);
    window.localStorage.clear();
    useCareerStore.setState({ games: [] });
    useMedalStore.setState({ won: [] });
    act(() => {
      useGameStateStore.getState().reset();
      const demo = getawayDemoState();
      const game = corneredGame({ detective4: 'Ada', detective2: 'Bram' });
      useGameStateStore.getState().applyServerState({ ...demo, ...game, channel, currentTurn: 'culprit' });
      useRunnerStore.setState({ myRole: role, myName: 'Val' });
    });
    return render(<VictoryOverlay />);
  };

  it.each(['real1', 'quick-1'])('victoryOverlay_forMrXIn %s _isALossWithItsOwnHeadline', (channel) => {
    corner(channel, 'culprit');
    expect(screen.getByRole('dialog', { name: 'Cornered! Mr. X has nowhere to run' })).toBeTruthy();
    expect(screen.getByText('Cornered!')).toBeTruthy();
    expect(savedGames()).toMatchObject([{ side: 'fugitive', won: false, rounds: 2 }]);
  });

  it('victoryOverlay_forAnyDetective_isAnArrest', () => {
    corner('real1', 'detective5');
    expect(savedGames()).toMatchObject([{ side: 'detective', won: true, rounds: 2 }]);
    expect(useMedalStore.getState().won).toContain('team-effort');
    expect(useMedalStore.getState().won).not.toContain('gotcha');
  });
});

describe('VictoryOverlay challenge', () => {
  const STARTS = [13, 26, 29, 34, 50, 53];
  const writeText = vi.fn();
  beforeEach(() => {
    installMatchMedia(true);
    window.localStorage.clear();
    writeText.mockReset().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { ...window.navigator, share: undefined, clipboard: { writeText } });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('victoryOverlay_beforeTheFirstMove_notesWhereEveryoneStarts', () => {
    const demo = getawayDemoState();
    const players = SEATS.map((role, i) => ({ ...demo.players[0], id: i + 1, role, position: STARTS[i] }));
    act(() => {
      useGameStateStore.getState().reset();
      useGameStateStore
        .getState()
        .applyServerState({ ...demo, channel: 'real1', players, moves: [], status: 'active' });
    });
    render(<VictoryOverlay />);
    expect(gameNote('real1').starts).toEqual(STARTS);
  });

  it('victoryOverlay_asMrX_copiesALinkToTheSameStart', async () => {
    noteGame('real1', { starts: STARTS });
    finish('real1', 'culprit');
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Challenge a friend' })));
    expect(writeText.mock.calls[0][0]).toMatch(/got clean away.*\/challenge\?from=Val&rounds=24&at=13-26-29-34-50-53$/);
    expect(screen.getByRole('status').textContent).toContain('copied');
  });

  it('victoryOverlay_afterAQuickGame_keepsTheLengthInTheLinkAndTheNextGame', async () => {
    const demo = getawayDemoState();
    noteGame('quick-1', { starts: STARTS });
    act(() => {
      useGameStateStore.getState().reset();
      const moves = demo.moves.slice(0, 11 * 6 + 1);
      useGameStateStore.getState().applyServerState({ ...demo, moves, channel: 'quick-1' });
      useRunnerStore.setState({ myRole: 'culprit', myName: 'Val' });
    });
    render(<VictoryOverlay />);
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Challenge a friend' })));
    expect(writeText.mock.calls[0][0]).toMatch(/clean away.*rounds=12&at=13-26-29-34-50-53&length=quick$/);
    fireEvent.click(screen.getByRole('button', { name: 'New game' }));
    expect(navigate).toHaveBeenCalledWith('/', { state: { length: 'quick' } });
  });

  it('victoryOverlay_afterAChallenge_comparesBothEscapes', () => {
    noteGame('real1', { starts: STARTS, rival: { from: 'Ada', rounds: 12 } });
    finish('real1', 'culprit');
    expect(screen.getByText('You outlasted Ada by 12 rounds')).toBeTruthy();
    expect(screen.getByRole('img', { name: /Ada caught in round 12/ })).toBeTruthy();
  });

  it.each([
    ['a detective', 'detective4', true],
    ['Mr. X when the start is unknown', 'culprit', false],
  ] as const)('victoryOverlay_for %s_offersNoChallenge', (_, role, known) => {
    if (known) noteGame('real1', { starts: STARTS });
    finish('real1', role);
    expect(screen.queryByRole('button', { name: 'Challenge a friend' })).toBeNull();
  });
});
