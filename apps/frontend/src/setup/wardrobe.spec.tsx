import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { STANDARD_WARDROBE } from '../core/wardrobe';
import { useCareerStore } from '../stores/career-store';
import { useMedalStore } from '../stores/medal-store';
import { useWardrobeStore } from '../stores/wardrobe-store';
import { installDialog } from '../test/dialog';
import { installMatchMedia } from '../test/match-media';
import { createTitleScene } from '../three/title-scene';
import { createWardrobeStage } from '../three/wardrobe-stage';
import { MedalCabinet } from './medal-cabinet';
import { TitleBackdrop } from './title-backdrop';

vi.mock('../core/career-sound', () => ({ playClothes: vi.fn() }));
vi.mock('../three/wardrobe-stage', () => ({ createWardrobeStage: vi.fn() }));
vi.mock('../three/title-scene', () => ({ createTitleScene: vi.fn() }));

const stage = { show: vi.fn(), portray: vi.fn(), dispose: vi.fn() };
const wardrobe = () => within(screen.getByRole('dialog', { name: 'Wardrobe' }));
const worn = () => useWardrobeStore.getState().worn;

async function openWardrobe() {
  render(<MedalCabinet />);
  fireEvent.click(screen.getByRole('button', { name: 'Your file' }));
  fireEvent.click(screen.getByRole('button', { name: /^Open the wardrobe/ }));
  await waitFor(() => expect(stage.show).toHaveBeenCalled());
}

describe('Wardrobe', () => {
  beforeEach(() => {
    installDialog();
    installMatchMedia(false);
    window.localStorage.clear();
    vi.clearAllMocks();
    vi.mocked(createWardrobeStage).mockReturnValue(stage);
    useCareerStore.setState({ games: [] });
    useMedalStore.setState({ won: [] });
    useWardrobeStore.setState({ worn: STANDARD_WARDROBE, browsing: false });
  });

  it('wardrobe_forANewPlayer_offersTwoDisguisesAndTellsHowToEarnTheRest', async () => {
    await openWardrobe();
    const disguises = within(wardrobe().getByRole('region', { name: 'Disguises' }));
    expect(disguises.getAllByRole('button')).toHaveLength(13);
    expect(disguises.getByRole('button', { name: /The Clockmaker.*Finish The Midnight Conspiracy/ })).toBeTruthy();
    expect(disguises.getByRole('button', { name: 'The Trench Coat' }).getAttribute('aria-pressed')).toBe('true');
    expect(disguises.getByRole('button', { name: 'Lost Tourist' })).toBeTruthy();
    expect(disguises.getByRole('button', { name: /^Beefeater\s?Become Crown Jeweller/ })).toBeTruthy();
    expect(createWardrobeStage).toHaveBeenCalledOnce();
  });

  it('wardrobe_choosingSomethingOwned_wearsItAtOnce', async () => {
    await openWardrobe();
    fireEvent.click(wardrobe().getByRole('button', { name: 'Lost Tourist' }));
    fireEvent.click(wardrobe().getByRole('button', { name: 'Black cab' }));
    expect(worn().outfits.classic).toBe('tourist');
    expect(worn().vehicles.taxi).toBe('black');
    expect(wardrobe().getByText('In use')).toBeTruthy();
  });

  it('wardrobe_choosingSomethingNotOwned_onlyShowsItsOutline', async () => {
    await openWardrobe();
    fireEvent.click(wardrobe().getByRole('button', { name: /^Phone Box/ }));
    expect(worn()).toEqual(STANDARD_WARDROBE);
    expect(wardrobe().getByText('Not yet yours')).toBeTruthy();
    expect(stage.show).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'phone-box' }), false);
  });

  it('wardrobe_withASavedCareer_ownsWhatItEarned', async () => {
    useCareerStore.setState({ games: [{ channel: 'a', side: 'fugitive', won: true, rounds: 24, points: 160 }] });
    useMedalStore.setState({ won: ['ghost'] });
    await openWardrobe();
    fireEvent.click(wardrobe().getByRole('button', { name: 'Chimney Sweep' }));
    expect(worn().outfits.classic).toBe('sweep');
    expect(wardrobe().getByRole('button', { name: 'Phone Box' })).toBeTruthy();
    expect(wardrobe().getByRole('button', { name: /^Beefeater\s?Become/ })).toBeTruthy();
  });

  it('wardrobe_inAnotherWorld_showsItsOwnRailAndNoVehicles', async () => {
    await openWardrobe();
    fireEvent.click(wardrobe().getByRole('button', { name: 'Barbie World' }));
    const disguises = within(wardrobe().getByRole('region', { name: 'Disguises' }));
    expect(disguises.getAllByRole('button')).toHaveLength(5);
    expect(disguises.getByRole('button', { name: 'The Encore' })).toBeTruthy();
    expect(wardrobe().queryByRole('region', { name: 'Vehicles' })).toBeNull();
    fireEvent.click(disguises.getByRole('button', { name: 'Hot Pink Getaway' }));
    expect(worn().outfits).toEqual({ ...STANDARD_WARDROBE.outfits, barbie: 'pink' });
  });

  it('wardrobe_closing_freesThePictureAndLeavesTheFileOpen', async () => {
    await openWardrobe();
    fireEvent.click(wardrobe().getByRole('button', { name: 'Close the wardrobe' }));
    expect(screen.queryByRole('dialog', { name: 'Wardrobe' })).toBeNull();
    expect(screen.getByRole('dialog', { name: 'Your file' })).toBeTruthy();
    expect(stage.dispose).toHaveBeenCalledOnce();
  });

  it('wardrobe_onEscape_goesBackToTheFileAndLetsTheTitleSceneReturn', async () => {
    await openWardrobe();
    expect(useWardrobeStore.getState().browsing).toBe(true);
    fireEvent(screen.getByRole('dialog', { name: 'Wardrobe' }), new Event('close'));
    expect(screen.queryByRole('dialog', { name: 'Wardrobe' })).toBeNull();
    expect(screen.getByRole('dialog', { name: 'Your file' })).toBeTruthy();
    expect(useWardrobeStore.getState().browsing).toBe(false);
  });

  it('wardrobe_opened_isAModalDialogSoFocusStaysInside', async () => {
    const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal');
    await openWardrobe();
    expect(showModal.mock.contexts).toContain(screen.getByRole('dialog', { name: 'Wardrobe' }));
  });

  it('wardrobe_withoutWebGL_stillLetsHimChange', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.mocked(createWardrobeStage).mockImplementation(() => {
      throw new Error('no WebGL');
    });
    render(<MedalCabinet />);
    fireEvent.click(screen.getByRole('button', { name: 'Your file' }));
    fireEvent.click(screen.getByRole('button', { name: /^Open the wardrobe/ }));
    await waitFor(() => expect(console.error).toHaveBeenCalled());
    fireEvent.click(wardrobe().getByRole('button', { name: 'Lost Tourist' }));
    expect(worn().outfits.classic).toBe('tourist');
  });
});

describe('TitleBackdrop', () => {
  it('titleBackdrop_whileTheWardrobeIsOpen_letsGoOfItsPictureThenReturnsInTheNewOutfit', async () => {
    vi.stubGlobal('WebGL2RenderingContext', class {});
    installMatchMedia(false);
    useWardrobeStore.setState({ worn: STANDARD_WARDROBE, browsing: false });
    const title = { setPlaying: vi.fn(), dispose: vi.fn() };
    vi.mocked(createTitleScene).mockReset().mockReturnValue(title);
    render(<TitleBackdrop playing onSound={vi.fn()} />);
    await waitFor(() => expect(createTitleScene).toHaveBeenCalledOnce());
    act(() => useWardrobeStore.getState().setBrowsing(true));
    expect(title.dispose).toHaveBeenCalledOnce();
    act(() =>
      useWardrobeStore.setState({
        worn: { ...STANDARD_WARDROBE, outfits: { ...STANDARD_WARDROBE.outfits, classic: 'tourist' } },
        browsing: false,
      })
    );
    await waitFor(() => expect(createTitleScene).toHaveBeenCalledTimes(2));
    expect(createTitleScene).toHaveBeenLastCalledWith(expect.objectContaining({ outfit: 'tourist' }));
    vi.unstubAllGlobals();
  });
});
