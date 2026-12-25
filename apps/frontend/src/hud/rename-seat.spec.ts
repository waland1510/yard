import type { Message, Player, RoleType } from '@yard/shared-utils';
import { characterPerson } from '../core/cast';
import { notifications } from '../core/notification-service';
import { getTheme } from '../core/theme-registry';
import { wording } from '../i18n/wording';
import { getWebSocketClient } from '../net/websocket-singleton';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { canRename, hearName, renameSeat } from './rename-seat';

const ADDRESS = '/game/abc12?role=detective1&name=Ada&theme=classic';
const RECONNECT_MS = 4000;
const lines: Line[] = [];

class Line {
  static readonly OPEN = 1;
  readonly readyState = Line.OPEN;
  readonly sent: Message[] = [];
  onopen?: () => void;
  onclose?: () => void;
  readonly close = vi.fn();
  constructor() {
    lines.push(this);
  }
  send(message: string) {
    this.sent.push(JSON.parse(message) as Message);
  }
}

const seat = (role: RoleType, player: Partial<Player> = {}): Player => ({
  id: 1,
  role,
  position: 1,
  taxiTickets: 1,
  busTickets: 1,
  undergroundTickets: 1,
  isAI: false,
  ...player,
});
const TABLE = [
  seat('culprit', { username: 'Sam' }),
  seat('detective1', { username: 'Ada' }),
  seat('detective2', { username: 'AI_detective2', isAI: true }),
  seat('detective3', { username: 'AI_Biscuit', isAI: true }),
  seat('detective4', { username: 'Bram' }),
  seat('detective5'),
];

const runner = () => useRunnerStore.getState();
const usernameOf = (role: RoleType) =>
  useGameStateStore.getState().players.find((player) => player.role === role)?.username;
const address = () => window.location.pathname + window.location.search;
const sent = (type: Message['type']) =>
  lines.flatMap((line) => line.sent.filter((message) => message.type === type).map(({ data }) => data));
const news = () => notifications.list().map(({ message }) => message);

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('WebSocket', Line);
  window.localStorage.clear();
  window.history.replaceState(null, '', ADDRESS);
  useGameStateStore.setState({ channel: 'abc12', theme: 'classic', players: TABLE, connection: 'connected' });
  useRunnerStore.setState({ squadNames: {}, lastGamePath: ADDRESS });
  runner().setIdentity('detective1', 'Ada');
  getWebSocketClient().connect({ channel: 'abc12', role: 'detective1', name: 'Ada' });
  lines.at(-1)?.onopen?.();
});

afterEach(() => {
  getWebSocketClient().suspend();
  lines.length = 0;
  notifications.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('canRename', () => {
  const nobody = new Set<string>();

  it.each([
    ['yourself', true, seat('detective1', { username: 'Ada' }), nobody],
    ['an AI detective', true, seat('detective2', { username: 'AI_Biscuit', isAI: true }), nobody],
    ['a detective nobody has joined as yet', true, seat('detective2'), nobody],
    ['a detective whose player has stepped out', true, seat('detective2', { username: 'Bram', isAI: true }), nobody],
    ['an AI detective somebody has just joined as', false, seat('detective2', { isAI: true }), new Set(['detective2'])],
    ['another player', false, seat('detective2', { username: 'Bram' }), nobody],
    ['Mr. X when the AI plays him', false, seat('culprit', { username: 'AI_culprit', isAI: true }), nobody],
  ])('canRename_asADetective_renaming %s: %s', (_, allowed, other, seated) => {
    expect(canRename(other, 'detective1', seated)).toBe(allowed);
    expect(canRename(other, null, seated)).toBe(false);
  });

  it('canRename_asMrX_includesHimselfAndTheDetectivesNobodyPlays', () => {
    const allowed = TABLE.filter((other) => canRename(other, 'culprit', new Set(['culprit', 'detective1'])));
    expect(allowed.map(({ role }) => role)).toEqual(['culprit', 'detective2', 'detective3', 'detective5']);
  });
});

describe('renameSeat', () => {
  it('renameSeat_yourself_leavesTheOldNameNowhere', () => {
    expect(renameSeat('detective1', '  Ace \n of Spades ')).toBeNull();
    expect(usernameOf('detective1')).toBe('Ace of Spades');
    expect(runner()).toMatchObject({ myName: 'Ace of Spades', lastUsername: 'Ace of Spades' });
    expect(runner().squadNames).toEqual({});
    expect(address()).toBe('/game/abc12?role=detective1&name=Ace+of+Spades&theme=classic');
    expect(runner().lastGamePath).toBe(address());
    expect(sent('nameSeat')).toEqual([{ role: 'detective1', username: 'Ace of Spades' }]);

    lines.at(-1)?.onclose?.();
    vi.advanceTimersByTime(RECONNECT_MS);
    lines.at(-1)?.onopen?.();
    expect(sent('joinGame').map((data) => data.username)).toEqual(['Ada', 'Ace of Spades']);
  });

  it('renameSeat_yourself_leavesOtherGamesAndAnAddressWithoutANameAlone', () => {
    const elsewhere = '/game/other?role=culprit&name=Ada&theme=classic';
    useRunnerStore.setState({ lastGamePath: elsewhere });
    renameSeat('detective1', 'Ace');
    expect(runner().lastGamePath).toBe(elsewhere);

    window.history.replaceState(null, '', '/game/abc12?role=detective1');
    renameSeat('detective1', 'Zoe');
    expect(address()).toBe('/game/abc12?role=detective1');
  });

  it('renameSeat_yourselfOnAPairedPhone_keepsThePairingCodeOutOfContinueGame', () => {
    window.history.replaceState(null, '', `${ADDRESS}&pair=FTESBK`);
    renameSeat('detective1', 'Ace');
    expect(address()).toBe('/game/abc12?role=detective1&name=Ace&theme=classic&pair=FTESBK');
    expect(runner().lastGamePath).toBe('/game/abc12?role=detective1&name=Ace&theme=classic');
  });

  it('renameSeat_yourselfOnAPhoneThatLostItsDesktop_changesNothingNobodyWouldHearOf', () => {
    getWebSocketClient().connect({ channel: 'abc12', name: 'Ada', clientId: 'phone', pairCode: 'FTESBK' });
    expect(renameSeat('detective1', 'Ace')).toBe('offline');
    expect(useGameStateStore.getState().players).toBe(TABLE);
    expect(runner()).toMatchObject({ myName: 'Ada', lastGamePath: ADDRESS });
    expect(sent('nameSeat')).toEqual([]);
  });

  it('renameSeat_anAiDetective_isRememberedForTheNextGameInThisWorld', () => {
    useRunnerStore.setState({ squadNames: { barbie: { detective2: 'Kipper' } } });
    expect(renameSeat('detective2', ' Tea  Leaf ')).toBeNull();
    expect(usernameOf('detective2')).toBe('AI_Tea Leaf');
    expect(runner().squadNames).toEqual({ barbie: { detective2: 'Kipper' }, classic: { detective2: 'Tea Leaf' } });
    expect(sent('nameSeat')).toEqual([{ role: 'detective2', username: 'Tea Leaf' }]);
    expect(runner()).toMatchObject({ myName: 'Ada', lastGamePath: ADDRESS });
    expect(address()).toBe(ADDRESS);
  });

  it.each([
    ['nothing', ' \u200b '],
    ['the name they came with', getTheme('classic').characters.detectives[2].name.toUpperCase()],
  ])('renameSeat_anAiDetectiveGiven %s_isThemselvesAgain', (_, typed) => {
    runner().nameSquad('classic', { detective3: 'Biscuit' });
    expect(renameSeat('detective3', typed)).toBeNull();
    expect(usernameOf('detective3')).toBe('AI_detective3');
    expect(runner().squadNames.classic).toEqual({});
    expect(sent('nameSeat')).toEqual([{ role: 'detective3', username: '' }]);
  });

  it.each(['connecting', 'disconnected'] as const)(
    'renameSeat_anAiDetectiveWhile %s_changesNothingNobodyWouldHearOf',
    (connection) => {
      useGameStateStore.setState({ connection });
      expect(renameSeat('detective2', 'Kipper')).toBe('offline');
      expect(useGameStateStore.getState().players).toBe(TABLE);
      expect(runner().squadNames).toEqual({});
      expect(sent('nameSeat')).toEqual([]);

      expect(renameSeat('detective1', 'Ace')).toBeNull();
      expect(usernameOf('detective1')).toBe('Ace');
    }
  );

  it.each([
    ['yourself', 'nothing', 'empty', 'detective1', ' \u200b '],
    ['yourself', 'Mr. X', 'fugitive', 'detective1', 'mr x'],
    ['yourself', 'after a friend', 'taken', 'detective1', 'BRAM'],
    ['a detective', 'after another', 'taken', 'detective2', 'biscuit'],
    ['a detective', 'Mr. X', 'fugitive', 'detective2', 'mr x'],
  ] as const)('renameSeat_calling %s %s_isRefusedAs %sAndChangesNothing', (_who, _what, problem, role, typed) => {
    expect(renameSeat(role, typed)).toBe(problem);
    expect(useGameStateStore.getState().players).toBe(TABLE);
    expect(runner()).toMatchObject({ myName: 'Ada', lastUsername: 'Ada' });
    expect(runner().squadNames).toEqual({});
    expect(address()).toBe(ADDRESS);
    expect(sent('nameSeat')).toEqual([]);
  });
});

describe('hearName', () => {
  const renamed = (role: RoleType, name: string) =>
    wording().chase.feed.renamed(characterPerson(getTheme('classic'), role), name);

  it('hearName_ofSomebodyElse_isTakenInAndAnnouncedOnce', () => {
    hearName('detective2', 'AI_Kipper');
    hearName('detective2', 'AI_Kipper');
    expect(usernameOf('detective2')).toBe('AI_Kipper');
    expect(news()).toEqual([renamed('detective2', 'Kipper')]);
    expect(runner().myName).toBe('Ada');
    expect(runner().squadNames).toEqual({});
  });

  it.each([
    ['yourself', 'detective1', 'Ace', 'Ace'],
    ['an AI detective', 'detective2', 'Kipper', 'AI_Kipper'],
  ] as const)('hearName_whenYouHaveJustRenamed %s_isSilent', (_, role, typed, username) => {
    renameSeat(role, typed);
    hearName(role, username);
    expect(news()).toEqual([]);
    expect(sent('nameSeat')).toHaveLength(1);
  });

  it('hearName_ofYourselfFromAnotherDevice_isAdoptedAndNotSentBack', () => {
    hearName('detective1', 'Ace');
    expect(usernameOf('detective1')).toBe('Ace');
    expect(runner()).toMatchObject({ myName: 'Ace', lastUsername: 'Ace' });
    expect(address()).toBe(ADDRESS.replace('Ada', 'Ace'));
    expect(sent('nameSeat')).toEqual([]);
  });

  it('hearName_ofAnAiInYourSeat_leavesYouYourName', () => {
    hearName('detective1', 'AI_detective1');
    expect(runner()).toMatchObject({ myName: 'Ada', lastUsername: 'Ada' });
    expect(address()).toBe(ADDRESS);
  });
});
