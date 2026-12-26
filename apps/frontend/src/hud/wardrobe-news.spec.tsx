import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { RoleType } from '@yard/shared-utils';
import { getawayDemoState } from '../core/getaway-demo';
import type { ThemeName } from '../core/theme-registry';
import { STANDARD_WARDROBE, standardLook } from '../core/wardrobe';
import { useCareerStore } from '../stores/career-store';
import { useGameStateStore } from '../stores/game-state-store';
import { useMedalStore } from '../stores/medal-store';
import { useRunnerStore } from '../stores/runner-store';
import { useWardrobeStore } from '../stores/wardrobe-store';
import { openFilm, openFrontPage } from '../test/end-screen';
import { installMatchMedia } from '../test/match-media';
import { createGetawayFilm } from '../three/getaway-film';
import { VictoryOverlay } from './victory-overlay';

vi.mock('react-router-dom', () => ({ useNavigate: () => vi.fn() }));
vi.mock('./front-page', () => ({ paintFrontPage: vi.fn() }));
vi.mock('../core/career-sound', () => ({ playClothes: vi.fn(), playPromotion: vi.fn() }));
vi.mock('../three/getaway-film', () => ({
  createGetawayFilm: vi.fn(() => ({ still: () => null, dispose: vi.fn() })),
}));

function finish(channel: string, role: RoleType, theme: ThemeName = 'classic', open = openFrontPage) {
  act(() => {
    useGameStateStore.getState().reset();
    useGameStateStore.getState().applyServerState({ ...getawayDemoState(), channel, theme });
    useRunnerStore.setState({ myRole: role, myName: 'Val' });
  });
  const view = render(<VictoryOverlay />);
  open();
  return view;
}
const news = () => within(screen.getByRole('list', { name: 'New in your wardrobe' }));

describe('WardrobeNews', () => {
  beforeEach(() => {
    installMatchMedia(true);
    window.localStorage.clear();
    useCareerStore.setState({ games: [] });
    useMedalStore.setState({ won: [] });
    useWardrobeStore.setState({ worn: STANDARD_WARDROBE });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('wardrobeNews_afterAFirstEscape_handsOverWhatTheRankAndMedalOpened', () => {
    finish('real1', 'culprit');
    expect(
      news()
        .getAllByRole('listitem')
        .map((item) => item.querySelector('strong')?.textContent)
    ).toEqual(['Midnight JoggerNew disguise', 'City GentNew disguise']);
  });

  it('wardrobeNews_afterAFirstEscapeInAnotherWorld_addsItsOwnDisguiseAndNamesLondons', () => {
    finish('real1', 'culprit', 'barbie');
    expect(
      news()
        .getAllByRole('listitem')
        .map((item) => item.querySelector('strong')?.textContent)
    ).toEqual(['Midnight JoggerNew disguise · London', 'City GentNew disguise · London', 'Roller DiscoNew disguise']);
  });

  it('wardrobeNews_wearIt_putsItOnThereAndThen', () => {
    finish('real1', 'culprit');
    fireEvent.click(news().getAllByRole('button', { name: 'Wear it' })[1]);
    expect(useWardrobeStore.getState().worn.outfits.classic).toBe('gent');
    expect(news().getByRole('button', { name: 'On' })).toBeTruthy();
  });

  it('wardrobeNews_whenNothingNewWasEarned_staysAway', () => {
    finish('real1', 'detective4');
    expect(screen.queryByRole('list', { name: 'New in your wardrobe' })).toBeNull();
  });

  it('wardrobeNews_onADetectivesPromotion_offersTheStationForHisNextEscape', () => {
    finish('real1', 'detective4').unmount();
    finish('real2', 'detective4');
    fireEvent.click(news().getByRole('button', { name: 'Use it' }));
    expect(useWardrobeStore.getState().worn.vehicles.underground).toBe('steam');
    expect(news().getByText('Yours the next time you’re Mr. X.')).toBeTruthy();
  });

  it('wardrobeNews_onADemoGame_showsTheNewsWithoutGivingAnything', () => {
    finish('mock-getaway', 'culprit');
    expect(news().getByText(/Midnight Jogger/)).toBeTruthy();
    expect(news().queryByRole('button')).toBeNull();
  });
});

describe('GetawayFilm outfits', () => {
  const DRESSED = {
    outfits: { ...STANDARD_WARDROBE.outfits, classic: 'gent' as const },
    vehicles: STANDARD_WARDROBE.vehicles,
  };
  beforeEach(() => {
    installMatchMedia(false);
    window.localStorage.clear();
    vi.mocked(createGetawayFilm).mockClear();
    useWardrobeStore.setState({ worn: { ...DRESSED, vehicles: { ...DRESSED.vehicles, bus: 'christmas' } } });
  });

  it.each(['detective1', 'detective5'] as const)('getawayFilm_watchedBy_%s_showsTheTrenchCoat', async (role) => {
    finish('mock-getaway', role, 'classic', openFilm);
    await waitFor(() => expect(createGetawayFilm).toHaveBeenCalled());
    expect(vi.mocked(createGetawayFilm).mock.calls[0][0].look).toEqual(standardLook('classic'));
  });

  it('getawayFilm_watchedByMrX_showsWhatHeWore', async () => {
    finish('mock-getaway', 'culprit', 'classic', openFilm);
    await waitFor(() => expect(createGetawayFilm).toHaveBeenCalled());
    expect(vi.mocked(createGetawayFilm).mock.calls[0][0].look).toMatchObject({
      outfit: 'gent',
      vehicles: { bus: 'christmas' },
    });
  });
});
