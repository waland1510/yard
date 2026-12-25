// @vitest-environment jsdom

import { act, fireEvent, render, screen } from '@testing-library/react';
import type { Player, RoleType } from '@yard/shared-utils';
import { describeCover } from '../core/move-feed';
import { getTheme } from '../core/theme-registry';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { SquadLobby } from './squad-lobby';

const ROLES: readonly RoleType[] = ['culprit', 'detective1', 'detective2'];
const seats = (ai: readonly RoleType[] = [], names: Partial<Record<RoleType, string>> = {}): Player[] =>
  ROLES.map((role, id) => ({
    id,
    role,
    position: id + 10,
    isAI: ai.includes(role),
    username: names[role],
    taxiTickets: 9,
    busTickets: 9,
    undergroundTickets: 9,
  }));

function open({ players = seats(), seated = ['detective1'] as RoleType[], onStart = vi.fn(() => true) } = {}) {
  useRunnerStore.setState({ myRole: 'detective1' });
  useGameStateStore.setState({
    channel: 'abc12',
    status: 'active',
    moves: [],
    connection: 'connected',
    occupiedRoles: new Set(seated),
    players,
  });
  render(<SquadLobby onStart={onStart} />);
  return onStart;
}
const title = () => screen.queryByRole('heading', { name: 'Who’s coming?' });
const seatsShown = () =>
  screen.getAllByRole('listitem').map((item) => [...item.querySelectorAll('strong, span')].map((el) => el.textContent));
const pencils = () =>
  screen.queryAllByRole('button', { name: /^(Rename|Change your name)/ }).map((button) => button.ariaLabel);

describe('SquadLobby', () => {
  afterEach(() => act(() => useGameStateStore.getState().reset()));

  it('squadLobby_withEmptySeats_waitsForFriendsAndSaysWhatTheAiWillPlay', () => {
    const onStart = open({ seated: ['detective1', 'detective2'], players: seats([], { detective2: 'Ada' }) });
    expect(screen.getByText('Ada')).toBeTruthy();
    expect(screen.getAllByText('Empty seat')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: /Start now.*AI plays the empty seat/ }));
    expect(onStart).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: /Starting/ })).toHaveProperty('disabled', true);
  });

  it('squadLobby_startingWithANameHalfTyped_keepsThatNameFirst', () => {
    const named: (string | undefined)[] = [];
    open({
      onStart: vi.fn(() => {
        named.push(useGameStateStore.getState().players[2].username);
        return true;
      }),
    });
    fireEvent.click(screen.getByRole('button', { name: 'Rename Pearl' }));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Biscuit' } });
    fireEvent.click(screen.getByRole('button', { name: /Start now/ }));
    expect(named).toEqual(['AI_Biscuit']);
  });

  it('squadLobby_whileItCoversTheTable_keepsTheShortcutsOfTheGameQuiet', () => {
    open();
    expect(screen.getByRole('dialog', { name: 'Who’s coming?' }).getAttribute('aria-modal')).toBe('true');
  });

  it('squadLobby_seatsNobodyHasTaken_goByTheirNicknames', () => {
    open({
      seated: ['culprit', 'detective1'],
      players: seats([], { culprit: 'Sam', detective1: 'Ada', detective2: 'AI_Biscuit' }),
    });
    expect(seatsShown()).toEqual([
      ['Mr. X', 'Sam'],
      ['Hunch', 'You · Ada'],
      ['Biscuit', 'Empty seat'],
    ]);
    expect(pencils()).toEqual(['Change your name', 'Rename Biscuit']);
  });

  it('squadLobby_aFriendOnANicknamedSeat_isNeverCalledByItsUsername', () => {
    open({ seated: ['detective1', 'detective2'], players: seats([], { detective2: 'AI_Biscuit' }) });
    expect(seatsShown().at(-1)).toEqual(['Pearl', 'Ready']);
  });

  it('squadLobby_renamingYourself_showsTheNewNameOnYourSeat', () => {
    open();
    expect(seatsShown()[1]).toEqual(['Hunch', 'You']);
    fireEvent.click(screen.getByRole('button', { name: 'Change your name' }));
    const field = screen.getByRole('textbox', { name: 'Your new name' });
    fireEvent.change(field, { target: { value: 'Ace' } });
    fireEvent.submit(field);
    expect(seatsShown()[1]).toEqual(['Hunch', 'You · Ace']);
  });

  it('squadLobby_renamingADetective_changesTheSeatUntilAFriendTakesIt', () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Rename Pearl' }));
    const field = screen.getByRole('textbox', { name: 'A new name for Pearl' });
    fireEvent.change(field, { target: { value: 'Hunch' } });
    fireEvent.submit(field);
    expect(screen.getByRole('alert').textContent).toBe('Somebody already goes by that');
    fireEvent.change(field, { target: { value: 'Biscuit' } });
    fireEvent.submit(field);
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(seatsShown().at(-1)).toEqual(['Biscuit', 'Empty seat']);
    const pencil = screen.getByRole('button', { name: 'Rename Biscuit' });
    expect(document.activeElement).toBe(pencil);

    fireEvent.click(pencil);
    expect(screen.getByRole('textbox', { name: 'A new name for Biscuit' })).toBeTruthy();
    act(() => useGameStateStore.setState({ occupiedRoles: new Set(['detective1', 'detective2']) }));
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(pencils()).toEqual(['Change your name']);
  });

  it('squadLobby_onceTheAiOrFriendsFillEverySeat_getsOutOfTheWay', () => {
    open();
    expect(title()).toBeTruthy();
    act(() => useGameStateStore.setState({ players: seats(['culprit', 'detective2']) }));
    expect(title()).toBeNull();
    act(() => useGameStateStore.setState({ players: seats(), occupiedRoles: new Set(ROLES) }));
    expect(title()).toBeNull();
  });

  it('squadLobby_onceTheGameIsMoving_neverComesBack', () => {
    open();
    act(() => useGameStateStore.setState({ moves: [{ role: 'culprit', type: 'taxi', position: 20 }] }));
    expect(title()).toBeNull();
  });
});

describe('describeCover', () => {
  it('describeCover_whenAPlayerLeaves_namesThemButStaysQuietAboutSeatsNobodyHad', () => {
    const before = seats([], { detective1: 'Ada' });
    const after = seats(['culprit', 'detective1'], { detective1: 'Ada' });
    const lines = describeCover(before, after, getTheme('classic')).map(({ message }) => message);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/^Ada stepped out, so the AI is playing /);
    expect(describeCover(after, after, getTheme('classic'))).toEqual([]);
  });
});
