import { act, render, screen, within } from '@testing-library/react';
import type { RoleType } from '@yard/shared-utils';
import { getawayDemoState } from '../core/getaway-demo';
import type { ThemeName } from '../core/theme-registry';
import { useCareerStore } from '../stores/career-store';
import { useGameStateStore } from '../stores/game-state-store';
import { useMedalStore } from '../stores/medal-store';
import { useRunnerStore } from '../stores/runner-store';
import { installMatchMedia } from '../test/match-media';
import { VictoryOverlay } from './victory-overlay';

vi.mock('react-router-dom', () => ({ useNavigate: () => vi.fn() }));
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
