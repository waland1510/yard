import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { DEFAULT_MIX } from '../core/sound-levels';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { installDialog } from '../test/dialog';
import { installMatchMedia } from '../test/match-media';
import { SystemBar } from './system-bar';

const navigate = vi.fn();
vi.mock('react-router-dom', async (original) => ({ ...(await original<object>()), useNavigate: () => navigate }));

const runner = () => useRunnerStore.getState();
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const settings = () => screen.queryByRole('dialog', { name: 'Settings' });

function show(channel: string) {
  useGameStateStore.getState().applyServerState({ channel, players: [], moves: [], status: 'active' });
  render(<SystemBar />, { wrapper: MemoryRouter });
}

describe('SystemBar', () => {
  beforeEach(() => {
    installDialog();
    installMatchMedia();
    navigate.mockClear();
    useGameStateStore.getState().reset();
    useRunnerStore.setState({
      muted: false,
      mix: DEFAULT_MIX,
      googleFailed: false,
      mapChoice: 'auto',
      journeyMode: 'cinematic',
      seasonLook: 'auto',
      deviceType: 'desktop',
    });
  });

  it('systemBar_inADemo_showsOnlySoundAndSettings', () => {
    show('mock-bank');
    expect(screen.getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual([
      'Mute all sound',
      'Settings',
    ]);
  });

  it('systemBar_soundKey_mutesAndUnmutes', () => {
    show('mock-bank');
    fireEvent.keyDown(window, { key: 's' });
    expect(runner().muted).toBe(true);
    expect(screen.getByRole('button', { name: 'Mute all sound' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.keyDown(window, { key: 's', metaKey: true });
    expect(runner().muted).toBe(true);
    fireEvent.keyDown(window, { key: 's' });
    expect(runner().muted).toBe(false);
  });

  it('systemBar_soundKeyOnAUkrainianKeyboard_mutesToo', () => {
    show('mock-bank');
    fireEvent.keyDown(window, { key: 'і', code: 'KeyS' });
    expect(runner().muted).toBe(true);
  });

  it.each([
    ['classic', 'Squad chatter'],
    ['hunger-games', 'Live commentary'],
    ['toronto', 'Station announcements'],
  ] as const)('settings_in %s_nameTheSwitchForWhoeverTalks', (theme, name) => {
    show('mock-bank');
    act(() => useGameStateStore.getState().setTheme(theme));
    fireEvent.keyDown(window, { key: 'o' });
    const talk = within(settings() as HTMLElement).getByRole('switch', { name });
    fireEvent.click(talk);
    expect(runner().radioOn).toBe(false);
    act(() => runner().setRadioOn(true));
  });

  it('settings_openedByKeyAndClosed_returnsFocusToTheButton', () => {
    show('mock-bank');
    fireEvent.keyDown(window, { key: 'o' });
    expect(settings()).toBeTruthy();
    click('Close settings');
    expect(settings()).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Settings' }));
  });

  it('settings_whileOpen_leavesTheLettersAlone', () => {
    show('mock-bank');
    click('Settings');
    fireEvent.keyDown(window, { key: 's' });
    expect(runner().muted).toBe(false);
  });

  it('settings_journeyChoices_selectOnePaceAtATime', () => {
    show('mock-bank');
    click('Settings');
    const choices = within(screen.getByRole('group', { name: 'Journeys' }));
    expect(choices.getByRole('radio', { name: /^Cinematic/ })).toHaveProperty('checked', true);
    for (const mode of ['Quick', 'Instant', 'Cinematic']) {
      const choice = choices.getByRole('radio', { name: new RegExp(`^${mode}`) });
      fireEvent.click(choice);
      expect(runner().journeyMode).toBe(mode.toLowerCase());
      expect(choices.getByRole('radio', { checked: true })).toBe(choice);
    }
  });

  it('settings_musicSwitch_turnsOnlyTheMusicOff', () => {
    show('mock-bank');
    click('Settings');
    fireEvent.click(screen.getByRole('switch', { name: 'Music' }));
    expect(screen.getByRole('switch', { name: 'Music' }).getAttribute('aria-checked')).toBe('false');
    expect(runner().mix.effects.on && runner().mix.voices.on).toBe(true);
  });

  it('settings_sliderMovedWhileMuted_bringsTheSoundBack', () => {
    runner().setMuted(true);
    show('mock-bank');
    click('Settings');
    expect(screen.getByText('All sound is muted.')).toBeTruthy();
    fireEvent.change(screen.getByRole('slider', { name: 'Music volume' }), { target: { value: '40' } });
    expect(runner().muted).toBe(false);
    expect(runner().mix.music).toEqual({ on: true, volume: 0.4 });
  });

  it('settings_channelTurnedBackOnFromZero_isAudible', () => {
    show('mock-bank');
    click('Settings');
    fireEvent.change(screen.getByRole('slider', { name: 'Voices volume' }), { target: { value: '0' } });
    expect(runner().mix.voices.on).toBe(false);
    fireEvent.click(screen.getByRole('switch', { name: 'Voices' }));
    expect(runner().mix.voices).toEqual({ on: true, volume: 0.5 });
  });

  it('settings_whenGoogleMapsIsDown_keepsTheNightMapAndSaysWhy', () => {
    useRunnerStore.setState({ googleFailed: true });
    show('mock-bank');
    click('Settings');
    const google = screen.getByRole<HTMLInputElement>('radio', { name: /Google map/ });
    expect(google.disabled).toBe(true);
    expect(screen.getByText('Google Maps isn’t loading right now')).toBeTruthy();
    expect(screen.getByRole<HTMLInputElement>('radio', { name: /Night map/ }).checked).toBe(true);
  });

  it('settings_pickingAPicture_isKept', () => {
    show('mock-bank');
    click('Settings');
    fireEvent.click(screen.getByRole('radio', { name: /Smooth/ }));
    expect(runner().graphicsQuality).toBe('low');
  });

  it.each(['classic', 'toronto'] as const)('settings_in %s_offerEverySeason', (theme) => {
    useGameStateStore.setState({ theme });
    show('mock-bank');
    click('Settings');
    const picker = screen.getByRole('combobox', { name: 'Season' });
    expect(
      within(picker)
        .getAllByRole('option')
        .map(({ textContent }) => textContent)
    ).toEqual(['Follow the calendar', 'Winter', 'Spring', 'Summer', 'Autumn', 'The usual streets']);
    fireEvent.change(picker, { target: { value: 'spring' } });
    expect(runner().seasonLook).toBe('spring');
    expect((picker as HTMLSelectElement).value).toBe('spring');
  });

  it('settings_inAWorldWithoutSeasons_leaveThemOut', () => {
    useGameStateStore.setState({ theme: 'barbie' });
    show('mock-bank');
    click('Settings');
    expect(screen.queryByRole('combobox', { name: 'Season' })).toBeNull();
  });

  it('settings_howToPlay_opensTheRulesInstead', () => {
    show('mock-bank');
    click('Settings');
    click('How to play');
    expect(settings()).toBeNull();
    expect(screen.getByRole('dialog', { name: 'How to play' })).toBeTruthy();
    click('Close rules');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Settings' }));
  });

  it('settings_leaving_asksFirst', () => {
    show('abc123');
    click('Settings');
    click('Leave the game');
    expect(navigate).not.toHaveBeenCalled();
    const ask = screen.getByRole('region', { name: 'Leave this game?' });
    expect(ask.textContent).toContain('Continue game');
    expect(document.activeElement).toBe(within(ask).getByRole('button', { name: 'Keep playing' }));
    click('Keep playing');
    expect(screen.queryByRole('region', { name: 'Leave this game?' })).toBeNull();
    expect(settings()?.contains(document.activeElement)).toBe(true);
    click('Leave the game');
    click('Leave');
    expect(navigate).toHaveBeenCalledWith('/');
  });

  it('invite_untilTheTableFills_staysInTheCorner', () => {
    show('abc123');
    const player = {
      id: 1,
      role: 'detective1' as const,
      position: 5,
      taxiTickets: 1,
      busTickets: 1,
      undergroundTickets: 1,
    };
    const seats = [player, { ...player, id: 2, role: 'detective2' as const }];
    act(() => useGameStateStore.setState({ players: seats, occupiedRoles: new Set(['detective1']) }));
    expect(screen.getByRole('button', { name: 'Invite a friend' })).toBeTruthy();
    act(() => useGameStateStore.setState({ occupiedRoles: new Set(['detective1', 'detective2']) }));
    expect(screen.queryByRole('button', { name: 'Invite a friend' })).toBeNull();
  });
});
