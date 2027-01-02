// @vitest-environment jsdom

import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type { Move, Player, RoleType } from '@yard/shared-utils';
import { wording } from '../i18n/wording';
import { useCareerStore } from '../stores/career-store';
import { useGameStateStore } from '../stores/game-state-store';
import { useJourneyStore } from '../stores/journey-store';
import { useRunnerStore } from '../stores/runner-store';
import { Dock } from './dock';

const PLAYER = {
  role: 'detective1',
  position: 1,
  taxiTickets: 9,
  busTickets: 0,
  undergroundTickets: 4,
} as Player;

const MOVES = [
  { role: 'culprit', type: 'bus', position: null },
  { role: 'culprit', type: 'taxi', secret: true, double: true, position: null },
] as unknown as Move[];

describe('Dock', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useGameStateStore.setState({
      status: 'active',
      players: [PLAYER],
      moves: MOVES,
      theme: 'classic',
      currentTurn: 'detective1',
    });
    useRunnerStore.setState({ myRole: 'detective1', viewingAs: null });
  });

  it('dock_withAnEquippedPin_decoratesOnlyTheLocalSeat', () => {
    useCareerStore.setState({ pin: 'toronto' });
    onTestFinished(() => useCareerStore.setState({ pin: null }));
    useGameStateStore.setState({ players: [PLAYER, { ...PLAYER, role: 'detective2' }] });
    const { container } = render(<Dock />);
    expect(container.querySelectorAll('.career-pin')).toHaveLength(1);
    expect(container.querySelector('.squad-card[data-mine="true"] .career-pin')).toBeTruthy();
    act(() => useRunnerStore.setState({ myRole: null }));
    expect(container.querySelector('.career-pin')).toBeNull();
  });

  it('dock_ticketChips_nameTheTicketBehindEachIcon', () => {
    render(<Dock />);
    expect(screen.getAllByRole('img', { name: 'Taxi: 9' })).not.toHaveLength(0);
    expect(screen.getAllByRole('img', { name: 'Bus: 0' })).not.toHaveLength(0);
  });

  it.each(['eszmuq', 'quick-eszmuq'])('dock_inTheGame_%s_namesTheCaseShortly', (channel) => {
    useGameStateStore.setState({ channel });
    onTestFinished(() => useGameStateStore.setState({ channel: '' }));
    render(<Dock />);
    expect(screen.getByText(/^Case ESZMUQ · Round/)).toBeTruthy();
  });

  it('dock_duringARide_letsTheTopBarStandInTheMiddle', () => {
    const shift = () => document.documentElement.style.getPropertyValue('--hud-shift');
    render(<Dock />);
    expect(parseFloat(shift())).toBeGreaterThan(0);
    const trip = { role: 'detective1', destination: 9, ride: 'taxi', secret: false } as const;
    act(() => useJourneyStore.getState().board(trip, new AbortController()));
    expect(parseFloat(shift())).toBe(0);
    act(() => useJourneyStore.getState().finish());
    expect(parseFloat(shift())).toBeGreaterThan(0);
  });

  it('dock_whileTheDetectivesAnswer_agreesWithTheTopOfTheScreen', () => {
    render(<Dock />);
    expect(screen.getByText(/Round 2 of 24/)).toBeTruthy();
    expect(screen.getByText('on the next move')).toBeTruthy();
    act(() => useGameStateStore.setState({ currentTurn: 'culprit' }));
    expect(screen.getByText(/Round 3 of 24/)).toBeTruthy();
    expect(screen.getByText('this round')).toBeTruthy();
  });

  it('dock_trail_namesEachTicketAndHidesTheTransportOfASecretMove', () => {
    render(<Dock />);
    expect(screen.getByRole('img', { name: 'Round 2: Secret, Double' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Trail/ }));
    expect(screen.getByRole('img', { name: 'Bus' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Secret, Double' })).toBeTruthy();
  });
});

describe('Dock squad', () => {
  const seat = (role: RoleType, player: Partial<Player> = {}): Player => ({ ...PLAYER, role, isAI: false, ...player });
  const TABLE = [
    seat('culprit', { username: 'Sam' }),
    seat('detective1', { username: 'Ada' }),
    seat('detective2', { username: 'AI_detective2', isAI: true }),
    seat('detective3', { username: 'AI_Biscuit', isAI: true }),
    seat('detective4', { username: 'Bram' }),
    seat('detective5'),
  ];
  const HERE: readonly RoleType[] = ['culprit', 'detective1', 'detective4'];

  const card = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}`) });
  const pencil = (name: string) => screen.getByRole('button', { name });
  const pencils = () =>
    screen.queryAllByRole('button', { name: /^(Rename|Change your name)/ }).map((button) => button.ariaLabel);
  const field = () => screen.getByRole<HTMLInputElement>('textbox');
  const write = (value: string) => fireEvent.change(field(), { target: { value } });
  const save = (value: string) => {
    write(value);
    fireEvent.submit(field());
  };
  const seatPlayers = (...here: readonly RoleType[]) =>
    act(() => useGameStateStore.setState({ occupiedRoles: new Set(here) }));

  beforeEach(() => {
    window.localStorage.clear();
    useGameStateStore.setState({
      status: 'active',
      connection: 'idle',
      players: TABLE,
      occupiedRoles: new Set(HERE),
      moves: [],
      theme: 'classic',
      currentTurn: 'detective1',
    });
    useRunnerStore.setState({ myRole: 'detective1', myName: 'Ada', viewingAs: null, squadNames: {} });
  });

  it.each([
    ['the character somebody plays', 'Bram', 'Docket'],
    ['the character behind a nickname', 'Biscuit', 'Bailey'],
    ['the player behind Mr. X', 'Mr. X', 'Sam'],
    ['the temper of a detective nobody plays', 'Pearl', 'first week'],
  ])('squad_underTheName_adds %s', (_, name, small) => {
    render(<Dock />);
    expect(within(card(name)).getByText(small)).toBeTruthy();
  });

  it('squad_underTheName_neverRepeatsItOrShowsARawUsername', () => {
    const players = [
      seat('culprit', { username: 'AI_culprit', isAI: true }),
      seat('detective1'),
      seat('detective2', { username: 'Bram' }),
      seat('detective3', { username: 'AI_Biscuit', isAI: true }),
      seat('detective4', { username: 'bram' }),
    ];
    useGameStateStore.setState({ players });
    const { container } = render(<Dock />);
    expect(within(card('Mr. X')).getAllByText('Mr. X')).toHaveLength(1);
    expect(within(card('Hunch')).getByText('Detective 1')).toBeTruthy();
    expect(within(card('Pearl')).getByText('Bram')).toBeTruthy();
    expect(within(card('Docket')).getByText('bram')).toBeTruthy();
    expect(container.innerHTML).not.toContain('AI_');
  });

  it('squad_whileTheGameLasts_letsYouRenameYourselfAndTheDetectivesNobodyPlays', () => {
    render(<Dock />);
    expect(pencils()).toEqual(['Change your name', 'Rename Pearl', 'Rename Biscuit', 'Rename Trifle']);
    seatPlayers(...HERE, 'detective5');
    expect(pencils()).toEqual(['Change your name', 'Rename Pearl', 'Rename Biscuit']);
    act(() => useGameStateStore.setState({ status: 'finished' }));
    expect(pencils()).toEqual([]);
  });

  it('squad_renamingADetective_putsTheNewNameOnTheCardAndReturnsToThePencil', () => {
    render(<Dock />);
    fireEvent.click(pencil('Rename Pearl'));
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'A new name for Pearl' }));
    expect(field().value).toBe('Pearl');
    expect(screen.getByText('Clear it to go back to Pearl')).toBeTruthy();
    save('Kipper');
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(within(card('Kipper')).getByText('Pearl')).toBeTruthy();
    expect(document.activeElement).toBe(pencil('Rename Kipper'));
    expect(useRunnerStore.getState()).toMatchObject({
      viewingAs: null,
      squadNames: { classic: { detective2: 'Kipper' } },
    });
  });

  it('squad_enterStillHeldAfterSaving_doesNotOpenTheEditorAgain', () => {
    render(<Dock />);
    const goesThrough = (key: string) => fireEvent.keyDown(pencil('Rename Pearl'), { key, repeat: true });
    expect(goesThrough('Enter')).toBe(false);
    expect(goesThrough('Tab')).toBe(true);
  });

  it('squad_clearingANickname_bringsTheCharacterBack', () => {
    render(<Dock />);
    fireEvent.click(pencil('Rename Biscuit'));
    expect(screen.getByText('Clear it to go back to Bailey')).toBeTruthy();
    save('');
    expect(within(card('Bailey')).getByText('thirty years in')).toBeTruthy();
    expect(screen.queryByText('Biscuit')).toBeNull();
  });

  it('squad_typingTheCharactersOwnName_bringsThemBackEvenIfAPlayerHasItToo', () => {
    useGameStateStore.setState({
      players: TABLE.map((p) => (p.role === 'detective4' ? { ...p, username: 'Bailey' } : p)),
    });
    render(<Dock />);
    fireEvent.click(pencil('Rename Biscuit'));
    save('bailey');
    expect(within(card('Bailey')).getByText('thirty years in')).toBeTruthy();
  });

  it('squad_renamingYourself_refusesNamesThatWouldConfuseTheTable', () => {
    render(<Dock />);
    fireEvent.click(pencil('Change your name'));
    expect(screen.getByRole('textbox', { name: 'Your new name' })).toBe(field());
    expect(field().value).toBe('Ada');
    expect(screen.queryByText(/Clear it/)).toBeNull();
    for (const [name, refusal] of [
      ['', 'You need a name. It needn’t be your own.'],
      ['mr x', 'There’s only one Mr. X'],
      ['biscuit', 'Somebody already goes by that'],
    ]) {
      save(name);
      expect(screen.getByRole('alert').textContent).toBe(refusal);
      expect(document.activeElement).toBe(field());
    }
    expect(within(card('Ada')).getByText('Hunch')).toBeTruthy();
    save('Zoe');
    expect(within(card('Zoe')).getByText('Hunch')).toBeTruthy();
    expect(useRunnerStore.getState().myName).toBe('Zoe');
    expect(document.activeElement).toBe(pencil('Change your name'));
  });

  it('squad_mrXRenamingHimself_keepsHisAliasOnTheCard', () => {
    useRunnerStore.setState({ myRole: 'culprit', myName: 'Sam' });
    render(<Dock />);
    fireEvent.click(pencil('Change your name'));
    expect(field().value).toBe('Sam');
    save('Nell');
    expect(within(card('Mr. X')).getByText('Nell')).toBeTruthy();
  });

  it('squad_sharingYourNameWithSomebody_stillEditsTheNameYouTyped', () => {
    useGameStateStore.setState({
      players: TABLE.map((p) => (p.role === 'detective4' ? { ...p, username: 'Ada' } : p)),
    });
    render(<Dock />);
    expect(card('Hunch')).toBeTruthy();
    fireEvent.click(pencil('Change your name'));
    expect(field().value).toBe('Ada');
  });

  it('squad_whileTheLineIsDown_saysWhyADetectiveCannotBeRenamedUntilItIsBack', () => {
    render(<Dock />);
    fireEvent.click(pencil('Rename Pearl'));
    write('Kipper');
    act(() => useGameStateStore.setState({ connection: 'disconnected' }));
    expect(screen.getByRole('alert').textContent).toBe('Trouble on the line to the Yard. Hold on…');
    fireEvent.submit(field());
    act(() => useGameStateStore.setState({ connection: 'connected' }));
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.submit(field());
    expect(card('Kipper')).toBeTruthy();
  });

  it('squad_behindTheWaitingRoom_leavesThePencilsToTheRoom', () => {
    render(<Dock />);
    expect(pencils()).not.toHaveLength(0);
    act(() => useGameStateStore.setState({ connection: 'connected' }));
    expect(pencils()).toEqual([]);
  });

  it('squad_rollingTheDie_onlyFillsInTheField', () => {
    render(<Dock />);
    fireEvent.click(pencil('Rename Pearl'));
    fireEvent.click(screen.getByRole('button', { name: 'Suggest a name' }));
    expect(wording().names.silly).toContain(field().value);
    expect(card('Pearl')).toBeTruthy();
  });

  it('squad_whileANameIsBeingTyped_theGameGoesOnAroundIt', () => {
    render(<Dock />);
    fireEvent.click(pencil('Rename Pearl'));
    const typing = field();
    write('Kip');
    act(() => {
      const { appendMove, patchPlayer, setCurrentTurn } = useGameStateStore.getState();
      appendMove({ role: 'detective2', type: 'taxi', position: 9 });
      patchPlayer('detective2', { position: 9, taxiTickets: 8 });
      patchPlayer('detective3', { username: 'AI_Crumpet' });
      setCurrentTurn('detective3');
    });
    expect(field()).toBe(typing);
    expect(typing.value).toBe('Kip');
    expect(document.activeElement).toBe(typing);
    expect(pencil('Rename Crumpet')).toBeTruthy();
  });

  it('squad_onceAFriendTakesTheSeat_dropsTheEditorForGood', () => {
    render(<Dock />);
    fireEvent.click(pencil('Rename Pearl'));
    seatPlayers(...HERE, 'detective2');
    expect(screen.queryByRole('textbox')).toBeNull();
    seatPlayers(...HERE);
    expect(pencil('Rename Pearl')).toBeTruthy();
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('squad_openingAnotherEditor_closesTheFirst', () => {
    render(<Dock />);
    fireEvent.click(pencil('Rename Pearl'));
    fireEvent.click(pencil('Rename Trifle'));
    expect(field().value).toBe('Trifle');
    expect(pencil('Rename Pearl').ariaExpanded).toBe('false');
    expect(pencil('Rename Trifle').ariaExpanded).toBe('true');
    fireEvent.click(pencil('Rename Trifle'));
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(document.activeElement).toBe(pencil('Rename Trifle'));
  });

  it('squad_escapeInTheEditor_leavesThePanelAndTheViewAsTheyWere', () => {
    render(<Dock />);
    fireEvent.click(card('Biscuit'));
    expect(useRunnerStore.getState().viewingAs).toBe('detective3');
    fireEvent.click(pencil('Rename Pearl'));
    write('Kipper');
    fireEvent.keyDown(field(), { key: 'Escape' });
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(document.activeElement).toBe(pencil('Rename Pearl'));
    expect(useRunnerStore.getState().viewingAs).toBe('detective3');
  });

  it('squad_foldedOrNot_callsEverybodyByTheSameName', () => {
    render(<Dock />);
    expect(card('Biscuit').title).toBe('View the board as Biscuit');
    fireEvent.click(screen.getByRole('button', { name: 'Collapse panel' }));
    const portraits = screen.getAllByRole('img').map((portrait) => portrait.getAttribute('alt'));
    expect(portraits.sort()).toEqual(['Ada', 'Biscuit', 'Bram', 'Mr. X', 'Pearl', 'Trifle']);
  });
});
