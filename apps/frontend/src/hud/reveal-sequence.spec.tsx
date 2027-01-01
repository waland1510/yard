import { act, fireEvent, render, screen } from '@testing-library/react';
import { FULL_GAME } from '@yard/shared-utils';
import { KINGS_CROSS } from '../core/map-data';
import { revealDemos } from '../core/reveal-demo';
import { STANDARD_WARDROBE } from '../core/wardrobe';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { useWardrobeStore } from '../stores/wardrobe-store';
import { createCctv } from '../three/cctv';
import { RevealSequence } from './reveal-sequence';

vi.mock('../three/cctv', () => ({ createCctv: vi.fn(() => ({ freeze: vi.fn(), dispose: vi.fn() })) }));
vi.mock('./tracking-map', () => ({ runTrackingMap: () => () => undefined }));

const [{ state }] = revealDemos();
const surface = () =>
  act(() => useGameStateStore.getState().appendMove({ role: 'culprit', type: 'taxi', position: KINGS_CROSS }));

describe('RevealSequence', () => {
  beforeEach(() => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: false });
    useGameStateStore.getState().reset();
    useGameStateStore.getState().applyServerState(state);
    useRunnerStore.setState({ myRole: null });
    useWardrobeStore.setState({ worn: STANDARD_WARDROBE });
  });
  afterEach(() => vi.useRealTimers());

  it('revealSequence_culpritSurfaces_playsAndQuietensTheStreet', () => {
    render(<RevealSequence />);
    expect(screen.queryByRole('region', { name: 'Sighting' })).toBeNull();
    surface();
    expect(screen.getByRole('region', { name: 'Sighting' })).toBeTruthy();
    expect(screen.queryByRole('figure')).toBeNull();
    expect(useRunnerStore.getState().revealing).toBe(true);
  });

  it('revealSequence_click_skipsAndRestoresTheStreet', () => {
    render(<RevealSequence />);
    surface();
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    expect(screen.queryByRole('region', { name: 'Sighting' })).toBeNull();
    expect(useRunnerStore.getState().revealing).toBe(false);
  });

  it.each(['Enter', ' ', 'Escape'])('revealSequence_key "%s"_skipsUnlessItIsTypedIntoAField', (key) => {
    render(
      <>
        <input />
        <RevealSequence />
      </>
    );
    surface();
    expect(fireEvent.keyDown(screen.getByRole('textbox'), { key })).toBe(true);
    expect(screen.getByRole('region', { name: 'Sighting' })).toBeTruthy();
    expect(fireEvent.keyDown(document.body, { key })).toBe(false);
    expect(screen.queryByRole('region', { name: 'Sighting' })).toBeNull();
  });

  it('revealSequence_formSentWithEnter_playsOn', () => {
    render(
      <>
        <form>
          <input />
          <button type="button">Save</button>
        </form>
        <RevealSequence />
      </>
    );
    surface();
    screen.getByRole('textbox').focus();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }), { detail: 0 });
    expect(screen.getByRole('region', { name: 'Sighting' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }), { detail: 1 });
    expect(screen.queryByRole('region', { name: 'Sighting' })).toBeNull();
  });

  it.each([
    ['detective1', 'trench', 'standard'],
    [null, 'trench', 'standard'],
    ['culprit', 'pearly', 'jack'],
  ] as const)('revealSequence_watchedBy_%s_showsHimIn_%s', (myRole, outfit, taxi) => {
    vi.useFakeTimers();
    vi.mocked(createCctv).mockClear();
    useRunnerStore.setState({ myRole });
    useWardrobeStore.setState({
      worn: {
        outfits: { ...STANDARD_WARDROBE.outfits, classic: 'pearly' },
        vehicles: { ...STANDARD_WARDROBE.vehicles, taxi: 'jack' },
      },
    });
    render(<RevealSequence />);
    surface();
    act(() => vi.advanceTimersByTime(100));
    expect(vi.mocked(createCctv).mock.calls[0][0].look).toMatchObject({ outfit, vehicles: { taxi } });
  });

  it('revealSequence_joiningMidGame_staysOut', () => {
    useGameStateStore.getState().reset();
    render(<RevealSequence />);
    act(() =>
      useGameStateStore.getState().applyServerState({ ...state, moves: [...state.moves, revealDemos()[0].sighting] })
    );
    expect(screen.queryByRole('region', { name: 'Sighting' })).toBeNull();
  });

  it('revealSequence_gameEnds_givesWayToTheEnding', () => {
    render(<RevealSequence />);
    surface();
    act(() => useGameStateStore.getState().setFinished('detective1'));
    expect(screen.queryByRole('region', { name: 'Sighting' })).toBeNull();
    expect(useRunnerStore.getState().revealing).toBe(false);
  });

  it('revealSequence_hisLastMove_isShownBecauseTheDetectivesStillAnswerIt', () => {
    const his = state.moves.filter(({ role }) => role === 'culprit');
    act(() =>
      useGameStateStore.setState({ moves: Array.from({ length: FULL_GAME.rounds - 1 }, (_, i) => his[i % his.length]) })
    );
    render(<RevealSequence />);
    surface();
    expect(useGameStateStore.getState().status).toBe('active');
    expect(screen.getByRole('region', { name: 'Sighting' })).toBeTruthy();
  });

  it('revealSequence_noPicture_stillReportsThenCloses', () => {
    vi.useFakeTimers();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.mocked(createCctv).mockImplementationOnce(() => {
      throw new Error('no WebGL');
    });
    render(<RevealSequence />);
    surface();
    act(() => vi.advanceTimersByTime(7100));
    expect(screen.getByRole('heading', { name: 'King’s Cross' })).toBeTruthy();
    expect(screen.getByRole('figure').textContent).toBe('Mr. XWanted by the Yard');
    act(() => vi.advanceTimersByTime(3800));
    expect(screen.queryByRole('region', { name: 'Sighting' })).toBeNull();
  });
});
