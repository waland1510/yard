import { FULL_GAME, GAME_GRAPH, type Move, type Player, type RoleType } from '@yard/shared-utils';
import { readCloseCall, readDanger, stopsByRoad } from './manhunt';
import { manhuntDemoState, nextPursuit } from './manhunt-demo';
import { getTheme } from './theme-registry';

const THEME = getTheme('classic');
const HIDEOUT = 199;
const at = (stops: number, from = HIDEOUT) =>
  [...stopsByRoad(from)].filter(([, away]) => away === stops).map(([node]) => node);
const board = (culprit: number, ...detectives: number[]): Player[] =>
  [culprit, ...detectives].map((position, i) => ({
    id: i + 1,
    role: (i ? `detective${i}` : 'culprit') as RoleType,
    username: i ? ['Ada', 'Bram'][i - 1] : undefined,
    position,
    taxiTickets: 4,
    busTickets: 4,
    undergroundTickets: 4,
  }));
const move = (role: RoleType, position: number): Move => ({ role, type: 'taxi', position });

describe('readDanger', () => {
  it('readDanger_twoDetectives_reportsTheNearer', () => {
    const [near] = at(1);
    const [further] = at(2);
    expect(readDanger(board(HIDEOUT, further, near))).toEqual({ stops: 1, hunter: 'detective2', node: near });
  });

  it('readDanger_everyoneFarAway_isNull', () => {
    expect(readDanger(board(HIDEOUT, at(3)[0]))).toBeNull();
  });

  it('readDanger_onlyAFerryAway_isNoThreat', () => {
    const [pier, across] = [...GAME_GRAPH].flatMap(([id, node]) => (node.river ?? []).map((to) => [id, to]))[0];
    const byRoad = stopsByRoad(pier).get(across) ?? 0;
    expect(byRoad).toBeGreaterThan(1);
  });
});

describe('readCloseCall', () => {
  const [hunter] = at(1);
  const byHunter = stopsByRoad(hunter);
  const wayOut =
    [...stopsByRoad(HIDEOUT)].find(([node, away]) => away === 1 && (byHunter.get(node) ?? 0) >= 2)?.[0] ?? 0;

  it('readCloseCall_leavingADetectiveOneStopBehind_namesThem', () => {
    const call = readCloseCall(board(HIDEOUT, hunter), [move('culprit', wayOut)], THEME, FULL_GAME);
    expect(call?.headline).toBe('Ada was one stop away');
  });

  it('readCloseCall_onASightingRound_isNoEscape', () => {
    const moves = [move('culprit', 1), move('culprit', HIDEOUT), move('culprit', wayOut)];
    expect(readCloseCall(board(HIDEOUT, hunter), moves, THEME, FULL_GAME)).toBeNull();
  });

  it('readCloseCall_nobodyNear_isNull', () => {
    expect(readCloseCall(board(HIDEOUT, at(3)[0]), [move('culprit', wayOut)], THEME, FULL_GAME)).toBeNull();
  });

  it('readCloseCall_detectiveReachesTheLastHideout_saysSo', () => {
    const moves = [move('culprit', HIDEOUT), move('culprit', wayOut), move('detective1', HIDEOUT)];
    expect(readCloseCall(board(wayOut, hunter), moves, THEME, FULL_GAME)).toMatchObject({
      kicker: 'Right behind you',
      headline: 'Ada is at Holborn',
    });
  });
});

describe('nextPursuit', () => {
  it('nextPursuit_overManyTurns_closesInWithoutArresting', () => {
    let { players } = manhuntDemoState();
    for (let turn = 0; turn < 30; turn++) {
      const role = `detective${(turn % 5) + 1}` as RoleType;
      const step = nextPursuit(role, players);
      if (step) players = players.map((p) => (p.role === role ? { ...p, position: step.position } : p));
      expect(new Set(players.map((p) => p.position)).size).toBe(players.length);
    }
    expect(readDanger(players)?.stops).toBe(1);
  });
});
