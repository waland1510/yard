import { act, fireEvent, render, screen } from '@testing-library/react';
import type { Move, Player, RoleType } from '@yard/shared-utils';
import { getTheme } from '../core/theme-registry';
import { useCallingCardStore } from '../stores/calling-card-store';
import { useGameStateStore } from '../stores/game-state-store';
import { useJourneyStore } from '../stores/journey-store';
import { useManhuntStore } from '../stores/manhunt-store';
import { useRunnerStore } from '../stores/runner-store';
import { RadioBanter } from './radio-banter';

const ROLES: readonly RoleType[] = ['culprit', 'detective1', 'detective2', 'detective3', 'detective4', 'detective5'];
const LEAD_MS = 1800;
const { culprit, detectives } = getTheme('classic').characters;
const game = () => useGameStateStore.getState();

const roster = (isAI: boolean): Player[] =>
  ROLES.map((role, id) => ({
    id,
    role,
    position: 10 + id,
    taxiTickets: 10,
    busTickets: 8,
    undergroundTickets: 4,
    isAI: isAI && role !== 'detective1',
    username: isAI ? undefined : `Player ${id}`,
  }));

const FIRST_MOVE: Move = { role: 'culprit', type: 'taxi', position: 40 };
const play = (move: Move = FIRST_MOVE) => act(() => game().appendMove(move));
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const onAir = () => screen.getByRole('status').textContent ?? '';
const speaker = () => onAir().split(', ')[0];

function join(isAI = true) {
  game().applyServerState({ channel: 'abc', players: roster(isAI), moves: [], status: 'active' });
  render(<RadioBanter />);
}

beforeEach(() => {
  vi.useFakeTimers();
  window.localStorage.clear();
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
  game().reset();
  useCallingCardStore.getState().enter('elsewhere');
  useCallingCardStore.getState().enter('abc');
  useManhuntStore.setState({ closeCall: null });
  useRunnerStore.setState({ myRole: 'detective1', revealing: false, radioOn: true });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('RadioBanter', () => {
  it('radioBanter_afterAMove_speaksOnceThenFallsSilent', () => {
    join();
    play();
    expect(onAir()).toBe('');
    wait(LEAD_MS);
    expect([culprit, ...detectives.slice(1)].map(({ name }) => name)).toContain(speaker());
    wait(8000);
    expect(onAir()).toBe('');
  });

  it('radioBanter_whileSpeaking_letsTapsThroughToTheBoard', () => {
    join();
    play();
    wait(LEAD_MS);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('radioBanter_duringASighting_waitsUntilItIsOver', () => {
    join();
    play();
    act(() => useRunnerStore.setState({ revealing: true }));
    wait(9000);
    expect(onAir()).toBe('');
    act(() => useRunnerStore.setState({ revealing: false }));
    wait(LEAD_MS);
    expect(onAir()).not.toBe('');
  });

  it('radioBanter_whenACallingCardTurnsUp_givesWayToIt', () => {
    join();
    play();
    wait(LEAD_MS);
    act(() => useCallingCardStore.getState().discover({ text: 'Boo', node: 67, round: 1, finder: 'detective2' }));
    expect(onAir()).toBe('');
  });

  it('radioBanter_duringACloseCall_staysOffTheAir', () => {
    join();
    play();
    act(() => useManhuntStore.setState({ closeCall: { round: 1, kicker: '', headline: '', line: '' } as never }));
    wait(LEAD_MS * 2);
    expect(onAir()).toBe('');
  });

  it('radioBanter_whileThePlayerIsTravelling_waitsForTheArrival', () => {
    join();
    play();
    act(() => useJourneyStore.getState().board({ ride: 'taxi', role: 'detective1', destination: 13, secret: false }));
    wait(LEAD_MS * 2);
    expect(onAir()).toBe('');
    act(() => useJourneyStore.getState().finish());
    wait(LEAD_MS);
    expect(onAir()).not.toBe('');
  });

  it('radioBanter_afterTooLongAWait_dropsTheStaleRemark', () => {
    join();
    act(() => useRunnerStore.setState({ revealing: true }));
    play();
    wait(30_000);
    act(() => useRunnerStore.setState({ revealing: false }));
    wait(LEAD_MS);
    expect(onAir()).toBe('');
  });

  it('radioBanter_whenTheGameEnds_isGone', () => {
    join();
    play();
    wait(LEAD_MS);
    act(() => game().setFinished('culprit'));
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('radioBanter_switchedOff_isSilentAndRemembered', () => {
    join();
    act(() => useRunnerStore.getState().setRadioOn(false));
    expect(window.localStorage.getItem('yard-fpv-runner-prefs')).toContain('"radioOn":false');
    play();
    wait(LEAD_MS);
    expect(onAir()).toBe('');
  });

  it('radioBanter_withOnlyPeopleAtTheTable_offersNoRadio', () => {
    join(false);
    play();
    wait(LEAD_MS);
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('radioBanter_whereTheChaseIsTelevised_putsThePresentersOnInsteadOfTheSquad', () => {
    join();
    act(() => game().setTheme('hunger-games'));
    play();
    wait(LEAD_MS);
    const [caesar, claudius] = screen.getAllByRole('paragraph').map((line) => line.textContent ?? '');
    expect(onAir()).toMatch(/^LIVE/);
    expect(caesar).toMatch(/^Caesar Flickerman \S/);
    expect(claudius).toMatch(/^Claudius Templesmith \S/);
    expect(document.querySelector('img')).toBeNull();
    wait(8000);
    expect(onAir()).toBe('');
  });

  it('radioBanter_inToronto_putsTheStationSpeakerAndGordOn', () => {
    join();
    act(() => game().setTheme('toronto'));
    play();
    wait(LEAD_MS);
    const [speaker, gord] = screen.getAllByRole('paragraph').map((line) => line.textContent ?? '');
    expect(onAir()).toMatch(/^ALERT/);
    expect(speaker).toMatch(/^Station speaker \S/);
    expect(gord).toMatch(/^Gord \S/);
  });

  it('radioBanter_whereTheChaseIsTelevised_isOnTheAirWithOnlyPeopleAtTheTable', () => {
    join(false);
    act(() => game().setTheme('hunger-games'));
    play();
    wait(LEAD_MS);
    expect(onAir()).toContain('Claudius Templesmith');
  });

  it('radioBanter_whenAPersonTookAnAiSeatAndDroppedOut_neverSpeaksForThem', () => {
    join();
    act(() => game().setOccupiedRoles(new Set(ROLES.filter((role) => role !== 'detective4'))));
    act(() => game().setOccupiedRoles(new Set(['detective1'])));
    play();
    wait(LEAD_MS);
    expect(speaker()).toBe(detectives[3].name);
  });

  it('radioBanter_whenAPortraitIsMissing_showsAnInitial', () => {
    join();
    play();
    wait(LEAD_MS);
    const name = speaker();
    const portrait = document.querySelector('img');
    expect(portrait).not.toBeNull();
    if (portrait) fireEvent.error(portrait);
    expect(document.querySelector('img')).toBeNull();
    expect(speaker()).toBe(`${name.charAt(0)}${name}`);
  });
});
